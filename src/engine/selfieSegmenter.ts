import { FilesetResolver, ImageSegmenter } from '@mediapipe/tasks-vision';

const WASM_URL = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm';
const LANDSCAPE_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter_landscape/float16/latest/selfie_segmenter_landscape.tflite';
const FALLBACK_MODEL_URL =
  'https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite';

export type SegmenterStatus = 'idle' | 'loading' | 'ready' | 'error';

/**
 * Real-time AI Person/Face Cutout engine powered by MediaPipe ImageSegmenter.
 * Separates the user's real face, body, and hands from their room background
 * so virtual Instrument Stages and Funny Boy Emoji backdrops sit cleanly behind them.
 */
class SelfieSegmenterEngine {
  private segmenter: ImageSegmenter | null = null;
  private loadingPromise: Promise<ImageSegmenter | null> | null = null;
  private status: SegmenterStatus = 'idle';
  private listeners = new Set<(status: SegmenterStatus) => void>();

  // Reusable offscreen buffers for zero-GC 60fps compositing
  private maskCanvas: HTMLCanvasElement | null = null;
  private maskCtx: CanvasRenderingContext2D | null = null;
  private maskImageData: ImageData | null = null;

  private personCanvas: HTMLCanvasElement | null = null;
  private personCtx: CanvasRenderingContext2D | null = null;

  private lastInferTime = 0;
  private hasValidMask = false;

  public getStatus(): SegmenterStatus {
    return this.status;
  }

  public onStatusChange(cb: (status: SegmenterStatus) => void): () => void {
    this.listeners.add(cb);
    cb(this.status);
    return () => {
      this.listeners.delete(cb);
    };
  }

  private setStatus(next: SegmenterStatus): void {
    this.status = next;
    this.listeners.forEach((cb) => cb(next));
  }

  public async initialize(): Promise<ImageSegmenter | null> {
    if (this.segmenter) return this.segmenter;
    if (this.loadingPromise) return this.loadingPromise;

    this.setStatus('loading');
    this.loadingPromise = (async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(WASM_URL);
        const attempts: Array<{ url: string; delegate: 'GPU' | 'CPU' }> = [
          { url: LANDSCAPE_MODEL_URL, delegate: 'GPU' },
          { url: LANDSCAPE_MODEL_URL, delegate: 'CPU' },
          { url: FALLBACK_MODEL_URL, delegate: 'CPU' },
        ];

        for (const attempt of attempts) {
          try {
            this.segmenter = await ImageSegmenter.createFromOptions(vision, {
              baseOptions: {
                modelAssetPath: attempt.url,
                delegate: attempt.delegate,
              },
              runningMode: 'VIDEO',
              outputCategoryMask: false,
              outputConfidenceMasks: true,
            });
            this.setStatus('ready');
            return this.segmenter;
          } catch {
            // Try next fallback configuration
          }
        }
        this.setStatus('error');
        return null;
      } catch {
        this.setStatus('error');
        return null;
      }
    })();

    return this.loadingPromise;
  }

  private ensureCanvases(maskW: number, maskH: number, outW: number, outH: number): void {
    if (!this.maskCanvas) {
      this.maskCanvas = document.createElement('canvas');
      this.maskCtx = this.maskCanvas.getContext('2d');
    }
    if (this.maskCanvas.width !== maskW || this.maskCanvas.height !== maskH) {
      this.maskCanvas.width = maskW;
      this.maskCanvas.height = maskH;
      this.maskImageData = this.maskCtx ? this.maskCtx.createImageData(maskW, maskH) : null;
    }

    if (!this.personCanvas) {
      this.personCanvas = document.createElement('canvas');
      this.personCtx = this.personCanvas.getContext('2d');
    }
    if (this.personCanvas.width !== outW || this.personCanvas.height !== outH) {
      this.personCanvas.width = outW;
      this.personCanvas.height = outH;
    }
  }

  /**
   * Produces a mirrored cutout canvas containing only the user's real face, body, and hands.
   * Returns null if the AI model is still loading or video is unavailable.
   */
  public getPersonCutout(
    video: HTMLVideoElement,
    timestampMs: number,
    targetW: number,
    targetH: number
  ): HTMLCanvasElement | null {
    if (!this.segmenter || video.readyState < 2 || video.videoWidth <= 0) {
      return null;
    }

    // Cap internal composite resolution for crisp 60fps performance even on HiDPI screens
    const outW = Math.min(640, Math.max(320, Math.round(targetW * 0.6)));
    const outH = Math.max(180, Math.round((outW * targetH) / Math.max(1, targetW)));

    // Run MediaPipe inference at ~30fps to preserve GPU headroom for hand tracking + 60fps canvas
    if (!this.hasValidMask || timestampMs - this.lastInferTime >= 33) {
      this.lastInferTime = timestampMs;
      try {
        const result = this.segmenter.segmentForVideo(video, timestampMs);
        const masks = result.confidenceMasks;
        if (masks && masks.length > 0) {
          // Selfie segmenter outputs either 1 mask (foreground person) or 2 masks ([background, person])
          const personMask = masks.length >= 2 ? masks[1] : masks[0];
          const mw = personMask.width;
          const mh = personMask.height;
          const floats = personMask.getAsFloat32Array();

          this.ensureCanvases(mw, mh, outW, outH);

          if (this.maskCtx && this.maskImageData) {
            const data = this.maskImageData.data;
            const len = mw * mh;
            for (let i = 0; i < len; i++) {
              // Smoothstep feathering removes jagged halo while keeping fingers & hair solid
              const p = floats[i];
              let alpha = 0;
              if (p > 0.28) {
                const t = Math.min(1, (p - 0.28) / 0.34);
                alpha = Math.round(t * t * (3 - 2 * t) * 255);
              }
              const idx = i * 4;
              data[idx] = 255;
              data[idx + 1] = 255;
              data[idx + 2] = 255;
              data[idx + 3] = alpha;
            }
            this.maskCtx.putImageData(this.maskImageData, 0, 0);
            this.hasValidMask = true;
          }
          // Release native mask memory immediately
          for (const m of masks) {
            m.close();
          }
        }
        result.close();
      } catch {
        // Keep last valid mask on transient frame hiccup
      }
    }

    if (!this.hasValidMask || !this.maskCanvas || !this.personCanvas || !this.personCtx) {
      return null;
    }

    // Ensure output aspect matches live stage canvas
    if (this.personCanvas.width !== outW || this.personCanvas.height !== outH) {
      this.personCanvas.width = outW;
      this.personCanvas.height = outH;
    }

    const pCtx = this.personCtx;
    pCtx.clearRect(0, 0, outW, outH);

    // Compute cover-fit rect identical to main stage canvas
    const vRatio = video.videoWidth / video.videoHeight;
    const cRatio = outW / outH;
    let dw = outW;
    let dh = outH;
    let dx = 0;
    let dy = 0;
    if (vRatio > cRatio) {
      dw = outH * vRatio;
      dx = (outW - dw) / 2;
    } else {
      dh = outW / vRatio;
      dy = (outH - dh) / 2;
    }

    // 1. Draw mirrored webcam frame
    pCtx.save();
    pCtx.globalCompositeOperation = 'source-over';
    pCtx.translate(outW, 0);
    pCtx.scale(-1, 1);
    pCtx.drawImage(video, dx, dy, dw, dh);

    // 2. Mask out background with feathered alpha silhouette (keeps face, hair & hands!)
    pCtx.globalCompositeOperation = 'destination-in';
    pCtx.imageSmoothingEnabled = true;
    pCtx.drawImage(this.maskCanvas, dx, dy, dw, dh);
    pCtx.restore();

    return this.personCanvas;
  }

  public reset(): void {
    this.hasValidMask = false;
  }
}

export const selfieSegmenter = new SelfieSegmenterEngine();
