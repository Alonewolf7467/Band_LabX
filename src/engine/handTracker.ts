import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { HandLandmark, TrackedHand } from '../types/bandlab';

const WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm';
const MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task';

/** Adaptive One-Euro style low-pass filter for jitter-free cursor + fast strikes */
class SmoothFilter2D {
  private x = 0.5;
  private y = 0.5;
  private initialized = false;

  public update(rawX: number, rawY: number, minAlpha = 0.24, maxAlpha = 0.82): { x: number; y: number } {
    if (!this.initialized) {
      this.x = rawX;
      this.y = rawY;
      this.initialized = true;
      return { x: rawX, y: rawY };
    }
    const dist = Math.hypot(rawX - this.x, rawY - this.y);
    // Adaptive alpha: slow motion -> heavy smoothing, fast swing -> instant tracking
    const alpha = Math.min(maxAlpha, Math.max(minAlpha, minAlpha + dist * 4.5));
    this.x = this.x + alpha * (rawX - this.x);
    this.y = this.y + alpha * (rawY - this.y);
    return { x: this.x, y: this.y };
  }

  public reset(): void {
    this.initialized = false;
  }
}

interface PrevHandMemory {
  x: number;
  y: number;
  time: number;
  wasPinching: boolean;
  filter: SmoothFilter2D;
}

class MediaPipeHandEngine {
  private landmarker: HandLandmarker | null = null;
  private loadingPromise: Promise<HandLandmarker> | null = null;
  private prevHands = new Map<string, PrevHandMemory>();

  public async initialize(): Promise<HandLandmarker> {
    if (this.landmarker) return this.landmarker;
    if (this.loadingPromise) return this.loadingPromise;

    this.loadingPromise = (async () => {
      const vision = await FilesetResolver.forVisionTasks(WASM_URL);
      try {
        this.landmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: MODEL_URL,
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numHands: 2,
          minHandDetectionConfidence: 0.55,
          minHandPresenceConfidence: 0.55,
          minTrackingConfidence: 0.55,
        });
      } catch {
        // Fallback cleanly to CPU delegate if WebGL/GPU delegate is unavailable
        this.landmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: MODEL_URL,
            delegate: 'CPU',
          },
          runningMode: 'VIDEO',
          numHands: 2,
          minHandDetectionConfidence: 0.55,
          minHandPresenceConfidence: 0.55,
          minTrackingConfidence: 0.55,
        });
      }
      return this.landmarker;
    })();

    return this.loadingPromise;
  }

  public isReady(): boolean {
    return this.landmarker !== null;
  }

  public detect(video: HTMLVideoElement, timestampMs: number): TrackedHand[] {
    if (!this.landmarker || video.readyState < 2) return [];

    const result = this.landmarker.detectForVideo(video, timestampMs);
    if (!result.landmarks || result.landmarks.length === 0) {
      return [];
    }

    const tracked: TrackedHand[] = [];
    const seenKeys = new Set<string>();

    for (let i = 0; i < result.landmarks.length; i++) {
      const rawLms = result.landmarks[i];
      if (!rawLms || rawLms.length < 21) continue;

      // Mirror X coordinate so screen movement matches natural mirror view
      const landmarks: HandLandmark[] = rawLms.map((lm) => ({
        x: 1 - lm.x,
        y: lm.y,
        z: lm.z,
      }));

      // MediaPipe reports handedness assuming a mirrored selfie view
      const rawCat = result.handednesses?.[i]?.[0];
      const rawName: 'Left' | 'Right' = rawCat?.categoryName === 'Left' ? 'Left' : 'Right';
      const confidence = rawCat?.score ?? 0.9;
      const key = `${rawName}_${i}`;
      seenKeys.add(key);

      let mem = this.prevHands.get(key);
      if (!mem) {
        mem = {
          x: landmarks[8].x,
          y: landmarks[8].y,
          time: timestampMs,
          wasPinching: false,
          filter: new SmoothFilter2D(),
        };
        this.prevHands.set(key, mem);
      }

      const smoothedIndex = mem.filter.update(landmarks[8].x, landmarks[8].y);
      const dt = Math.max(0.012, (timestampMs - mem.time) / 1000);
      const velocityX = (smoothedIndex.x - mem.x) / dt;
      const velocityY = (smoothedIndex.y - mem.y) / dt;
      const speed = Math.hypot(velocityX, velocityY);

      mem.x = smoothedIndex.x;
      mem.y = smoothedIndex.y;
      mem.time = timestampMs;

      // Palm scale normalization (wrist 0 to middle MCP 9)
      const wrist = landmarks[0];
      const midMcp = landmarks[9];
      const palmScale = Math.max(0.06, Math.hypot(midMcp.x - wrist.x, midMcp.y - wrist.y));

      const thumbTip = landmarks[4];
      const indexTip = landmarks[8];
      const middleTip = landmarks[12];
      const pinchRaw = Math.hypot(thumbTip.x - indexTip.x, thumbTip.y - indexTip.y) / palmScale;

      // Hysteresis prevents flicker during pinch-drag
      const isPinching = mem.wasPinching ? pinchRaw < 0.48 : pinchRaw < 0.35;
      mem.wasPinching = isPinching;

      // Finger extension detection
      const thumbExtended = Math.hypot(landmarks[4].x - landmarks[17].x, landmarks[4].y - landmarks[17].y) > palmScale * 1.12;
      const indexExtended = landmarks[8].y < landmarks[6].y - palmScale * 0.1;
      const middleExtended = landmarks[12].y < landmarks[10].y - palmScale * 0.1;
      const ringExtended = landmarks[16].y < landmarks[14].y - palmScale * 0.08;
      const pinkyExtended = landmarks[20].y < landmarks[18].y - palmScale * 0.08;

      const extendedFingers: [boolean, boolean, boolean, boolean, boolean] = [
        thumbExtended,
        indexExtended,
        middleExtended,
        ringExtended,
        pinkyExtended,
      ];
      const fingerCount = extendedFingers.filter(Boolean).length;
      const isFist = !indexExtended && !middleExtended && !ringExtended && !pinkyExtended;
      const isOpenPalm = indexExtended && middleExtended && ringExtended && pinkyExtended;
      const isPeaceSign = indexExtended && middleExtended && !ringExtended && !pinkyExtended;

      const palmCenter = {
        x: (wrist.x + landmarks[5].x + landmarks[17].x) / 3,
        y: (wrist.y + landmarks[5].y + landmarks[17].y) / 3,
      };

      tracked.push({
        id: key,
        handedness: rawName,
        landmarks,
        indexTip: smoothedIndex,
        thumbTip: { x: thumbTip.x, y: thumbTip.y },
        middleTip: { x: middleTip.x, y: middleTip.y },
        wrist: { x: wrist.x, y: wrist.y },
        palmCenter,
        pinchDistance: pinchRaw,
        isPinching,
        isFist,
        isOpenPalm,
        isPeaceSign,
        extendedFingers,
        fingerCount,
        velocityX,
        velocityY,
        speed,
        confidence,
      });
    }

    // Prune stale hand memories
    for (const key of this.prevHands.keys()) {
      if (!seenKeys.has(key)) {
        this.prevHands.delete(key);
      }
    }

    return tracked;
  }

  public resetMemory(): void {
    this.prevHands.clear();
  }
}

export const handEngine = new MediaPipeHandEngine();
