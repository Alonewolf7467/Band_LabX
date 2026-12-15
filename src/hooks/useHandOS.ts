import { useCallback, useEffect, useRef, useState } from 'react';
import { audioEngine } from '../engine/audioEngine';
import { handEngine } from '../engine/handTracker';
import { AppStep, HandOSState, TrackedHand } from '../types/bandlab';

interface UseHandOSOptions {
  activeStep: AppStep;
  isRecording: boolean;
  onStopRecordingGesture: () => void;
  onAirVolumeChange: (volumePercent: number) => void;
}

const INITIAL_STATE: HandOSState = {
  cameraStatus: 'idle',
  cameraError: null,
  modelReady: false,
  hands: [],
  cursor: {
    x: 0.5,
    y: 0.5,
    visible: false,
    isPinching: false,
    isDragging: false,
    hoveredLabel: null,
  },
  airVolumeActive: false,
  stopHoldProgress: 0,
  detectedGestureLabel: 'Camera Standby',
  fps: 0,
};

export function useHandOS({
  activeStep,
  isRecording,
  onStopRecordingGesture,
  onAirVolumeChange,
}: UseHandOSOptions) {
  const [handOS, setHandOS] = useState<HandOSState>(INITIAL_STATE);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const handsRef = useRef<TrackedHand[]>([]);

  // Mutable refs for zero-stale-closure 60fps loop
  const activeStepRef = useRef(activeStep);
  const isRecordingRef = useRef(isRecording);
  const stopRecCbRef = useRef(onStopRecordingGesture);
  const volCbRef = useRef(onAirVolumeChange);

  useEffect(() => {
    activeStepRef.current = activeStep;
  }, [activeStep]);

  useEffect(() => {
    isRecordingRef.current = isRecording;
  }, [isRecording]);

  useEffect(() => {
    stopRecCbRef.current = onStopRecordingGesture;
  }, [onStopRecordingGesture]);

  useEffect(() => {
    volCbRef.current = onAirVolumeChange;
  }, [onAirVolumeChange]);

  // Cursor & Gesture interaction state refs
  const wasPinchingRef = useRef(false);
  const lastClickTimeRef = useRef(0);
  const activeHoveredElRef = useRef<HTMLElement | null>(null);
  const draggingSliderRef = useRef<HTMLElement | null>(null);
  const fistHoldStartRef = useRef<number | null>(null);
  const stopTriggeredRef = useRef(false);
  const lastUiSyncRef = useRef(0);
  const fpsFramesRef = useRef(0);
  const fpsWindowStartRef = useRef(performance.now());
  const currentFpsRef = useRef(0);

  const clearHoverHighlight = useCallback(() => {
    if (activeHoveredElRef.current) {
      activeHoveredElRef.current.removeAttribute('data-hand-hovered');
      activeHoveredElRef.current = null;
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    handsRef.current = [];
    handEngine.resetMemory();
    clearHoverHighlight();
    draggingSliderRef.current = null;
    fistHoldStartRef.current = null;
    setHandOS((prev) => ({
      ...INITIAL_STATE,
      modelReady: prev.modelReady,
    }));
  }, [clearHoverHighlight]);

  const dispatchSliderDrag = (el: HTMLElement, clientX: number, clientY: number) => {
    const rect = el.getBoundingClientRect();
    const orientation = el.dataset.handSliderOrientation === 'vertical' ? 'vertical' : 'horizontal';
    const min = Number(el.dataset.handSliderMin ?? '0');
    const max = Number(el.dataset.handSliderMax ?? '100');
    let ratio = 0;
    if (orientation === 'vertical') {
      ratio = 1 - (clientY - rect.top) / Math.max(1, rect.height);
    } else {
      ratio = (clientX - rect.left) / Math.max(1, rect.width);
    }
    const clampedRatio = Math.max(0, Math.min(1, ratio));
    const value = min + clampedRatio * (max - min);

    el.dispatchEvent(
      new CustomEvent('hand-slider-change', {
        bubbles: true,
        detail: { value, ratio: clampedRatio },
      })
    );
  };

  const runLoop = useCallback(() => {
    const stepFrame = (now: number) => {
      const video = videoRef.current;
      if (!video || !streamRef.current) return;

      const hands = handEngine.detect(video, now);
      handsRef.current = hands;

      // FPS counter
      fpsFramesRef.current += 1;
      if (now - fpsWindowStartRef.current >= 600) {
        currentFpsRef.current = Math.round(
          (fpsFramesRef.current * 1000) / (now - fpsWindowStartRef.current)
        );
        fpsFramesRef.current = 0;
        fpsWindowStartRef.current = now;
      }

      // Primary pointer hand (prefer Right hand for UI navigation, fall back to any detected hand)
      const primaryHand =
        hands.find((h) => h.handedness === 'Right') ?? hands[0] ?? null;
      const leftHand = hands.find((h) => h.handedness === 'Left') ?? null;

      let airVolumeActive = false;
      let hoveredLabel: string | null = null;
      let isDragging = false;
      let gestureLabel = hands.length === 0 ? 'Show hand to camera' : 'Tracking Active';

      // 1. Dedicated Left-Hand Air Volume Rail Gesture (pinch near left edge of frame on Stage)
      if (
        leftHand &&
        leftHand.isPinching &&
        leftHand.indexTip.x < 0.16 &&
        activeStepRef.current === 'stage'
      ) {
        airVolumeActive = true;
        const volPct = Math.round(Math.max(0, Math.min(100, (1 - (leftHand.indexTip.y - 0.15) / 0.7) * 100)));
        volCbRef.current(volPct);
        gestureLabel = `Air Volume ${volPct}%`;
      }

      // 2. Closed Fist Hold (1.2s) to Stop Active Recording (prefer right hand so guitar left-hand chords stay free)
      let stopHoldProgress = 0;
      const stopHand =
        hands.find((h) => h.handedness === 'Right' && h.isFist) ??
        (hands.length === 1 && hands[0].isFist ? hands[0] : null);

      if (isRecordingRef.current && stopHand) {
        if (fistHoldStartRef.current === null) {
          fistHoldStartRef.current = now;
          stopTriggeredRef.current = false;
        }
        const elapsed = now - fistHoldStartRef.current;
        stopHoldProgress = Math.min(1, elapsed / 1200);
        gestureLabel = 'Hold Fist to Stop & Save';
        if (stopHoldProgress >= 1 && !stopTriggeredRef.current) {
          stopTriggeredRef.current = true;
          audioEngine.playUiTick('stop');
          stopRecCbRef.current();
          fistHoldStartRef.current = null;
          stopHoldProgress = 0;
        }
      } else {
        fistHoldStartRef.current = null;
        stopTriggeredRef.current = false;
      }

      // 3. Global Air Cursor: Point, Pinch-Click, Pinch-Drag across DOM controls
      if (primaryHand) {
        // Expand usable camera box slightly (0.08..0.92 -> 0..1) so corners are easy to reach
        const normX = Math.max(0, Math.min(1, (primaryHand.indexTip.x - 0.08) / 0.84));
        const normY = Math.max(0, Math.min(1, (primaryHand.indexTip.y - 0.08) / 0.84));
        const clientX = normX * window.innerWidth;
        const clientY = normY * window.innerHeight;

        const elements = document.elementsFromPoint(clientX, clientY);
        const interactiveEl = elements.find((el) => {
          if (!(el instanceof HTMLElement)) return false;
          if (el.dataset.handIgnore === 'true') return false;
          return (
            el.hasAttribute('data-hand-interactive') ||
            el.hasAttribute('data-hand-slider') ||
            el.tagName === 'BUTTON' ||
            el.tagName === 'A'
          );
        }) as HTMLElement | undefined;

        const sliderEl = elements.find(
          (el) => el instanceof HTMLElement && el.hasAttribute('data-hand-slider')
        ) as HTMLElement | undefined;

        if (activeHoveredElRef.current !== (interactiveEl ?? null)) {
          clearHoverHighlight();
          if (interactiveEl) {
            interactiveEl.setAttribute('data-hand-hovered', 'true');
            activeHoveredElRef.current = interactiveEl;
          }
        }

        if (interactiveEl) {
          hoveredLabel =
            interactiveEl.dataset.handLabel ||
            interactiveEl.getAttribute('aria-label') ||
            interactiveEl.textContent?.trim().slice(0, 26) ||
            null;
        }

        const isPinching = primaryHand.isPinching;
        const justPinched = isPinching && !wasPinchingRef.current;

        if (isPinching) {
          if (justPinched && sliderEl) {
            draggingSliderRef.current = sliderEl;
          }

          if (draggingSliderRef.current) {
            isDragging = true;
            gestureLabel = 'Pinch Dragging';
            dispatchSliderDrag(draggingSliderRef.current, clientX, clientY);
          } else if (justPinched && interactiveEl && now - lastClickTimeRef.current > 360) {
            lastClickTimeRef.current = now;
            audioEngine.playUiTick('click');
            interactiveEl.click();
            gestureLabel = 'Pinch Select';
          } else if (!airVolumeActive && stopHoldProgress === 0) {
            gestureLabel = 'Pinch Active';
          }
        } else {
          draggingSliderRef.current = null;
          if (!airVolumeActive && stopHoldProgress === 0) {
            gestureLabel = primaryHand.isFist
              ? 'Closed Fist'
              : primaryHand.isPeaceSign
                ? 'Peace Sign'
                : primaryHand.isOpenPalm
                  ? 'Open Palm'
                  : 'Air Cursor';
          }
        }

        wasPinchingRef.current = isPinching;

        // Sync React state at ~30fps to keep DOM smooth while stage canvas runs at full 60fps via handsRef
        if (now - lastUiSyncRef.current >= 32) {
          lastUiSyncRef.current = now;
          setHandOS({
            cameraStatus: 'active',
            cameraError: null,
            modelReady: true,
            hands,
            cursor: {
              x: normX,
              y: normY,
              visible: true,
              isPinching,
              isDragging,
              hoveredLabel,
            },
            airVolumeActive,
            stopHoldProgress,
            detectedGestureLabel: gestureLabel,
            fps: currentFpsRef.current,
          });
        }
      } else {
        wasPinchingRef.current = false;
        draggingSliderRef.current = null;
        clearHoverHighlight();
        if (now - lastUiSyncRef.current >= 80) {
          lastUiSyncRef.current = now;
          setHandOS((prev) => ({
            ...prev,
            hands: [],
            cursor: { ...prev.cursor, visible: false, isPinching: false, isDragging: false, hoveredLabel: null },
            airVolumeActive: false,
            stopHoldProgress: 0,
            detectedGestureLabel: 'Show hand to camera',
            fps: currentFpsRef.current,
          }));
        }
      }

      rafRef.current = requestAnimationFrame(stepFrame);
    };

    rafRef.current = requestAnimationFrame(stepFrame);
  }, [clearHoverHighlight]);

  const startCamera = useCallback(async () => {
    audioEngine.ensureContext();
    if (streamRef.current) return true;

    setHandOS((prev) => ({
      ...prev,
      cameraStatus: 'initializing',
      cameraError: null,
      detectedGestureLabel: 'Loading MediaPipe AI Model…',
    }));

    try {
      const [stream] = await Promise.all([
        navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 1280 },
            height: { ideal: 720 },
            facingMode: 'user',
            frameRate: { ideal: 60, min: 24 },
          },
          audio: false,
        }),
        handEngine.initialize(),
      ]);

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      setHandOS((prev) => ({
        ...prev,
        cameraStatus: 'active',
        cameraError: null,
        modelReady: true,
        detectedGestureLabel: 'Hand Control Active',
      }));

      runLoop();
      return true;
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to access webcam or load hand model.';
      const isDenied =
        message.toLowerCase().includes('denied') ||
        message.toLowerCase().includes('permission') ||
        message.toLowerCase().includes('notallowed');

      setHandOS((prev) => ({
        ...prev,
        cameraStatus: isDenied ? 'denied' : 'error',
        cameraError: isDenied
          ? 'Camera permission was declined. You can allow access or use keyboard and mouse play.'
          : message,
        detectedGestureLabel: 'Camera Unavailable',
      }));
      return false;
    }
  }, [runLoop]);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  return {
    videoRef,
    handsRef,
    handOS,
    startCamera,
    stopCamera,
  };
}
