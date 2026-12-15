import {
  ChevronLeft,
  ChevronRight,
  Gauge,
  Hand,
  Play,
  RotateCcw,
  Square,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  HANDPAN_NOTES,
  HARP_NOTES,
  INSTRUMENTS,
  MARIMBA_NOTES,
  PIANO_NOTES,
  SITAR_NOTES,
  THEREMIN_NOTES,
} from '../data/instruments';
import { executeDemoAudioAction } from '../data/sampleDemos';
import { audioEngine } from '../engine/audioEngine';
import { drawTeacherHand } from '../engine/teacherHandRenderer';
import { InstrumentId } from '../types/bandlab';
import {
  DEFAULT_DEMO_SPEED,
  DEMO_SPEED_OPTIONS,
  DRUM_ZONE_COORDS,
  DemoSpeed,
  DemoStep,
  DemoVisualPose,
  GUITAR_STRING_YS,
  SampleMusicDemo,
  clampStepIndex,
  computeDemoVisualPose,
  computeScaledDelayMs,
  getHandpanPetalPos,
  getHarpStringX,
  getMarimbaBarX,
  getPianoKeyX,
  getSitarFretX,
  getThereminNoteX,
} from '../utils/demoEngine';

interface VisualDemoTheaterProps {
  instrumentId: InstrumentId;
  demo: SampleMusicDemo;
  externalPreviewStep?: DemoStep | null;
  externalPreviewNonce?: number;
}

interface DemoRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
}

export function VisualDemoTheater({
  instrumentId,
  demo,
  externalPreviewStep,
  externalPreviewNonce,
}: VisualDemoTheaterProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [speed, setSpeed] = useState<DemoSpeed>(DEFAULT_DEMO_SPEED);
  const [isPlaying, setIsPlaying] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [overrideStep, setOverrideStep] = useState<DemoStep | null>(null);

  const timersRef = useRef<number[]>([]);
  const stepStartTimeRef = useRef<number>(performance.now());
  const stepDurationMsRef = useRef<number>(1100);
  const ripplesRef = useRef<DemoRipple[]>([]);
  const activePoseRef = useRef<DemoVisualPose>(
    computeDemoVisualPose(instrumentId, demo.steps[0].action)
  );
  const stringVibRef = useRef<number[]>(new Array(12).fill(0));
  const flashRef = useRef<number[]>(new Array(12).fill(0));

  const activeStep: DemoStep = overrideStep ?? demo.steps[clampStepIndex(stepIndex, demo.steps.length)];

  const clearPlaybackTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const triggerVisualForStep = useCallback(
    (step: DemoStep, durationMs: number, playAudio: boolean) => {
      const pose = computeDemoVisualPose(instrumentId, step.action);
      activePoseRef.current = pose;
      stepStartTimeRef.current = performance.now();
      stepDurationMsRef.current = Math.max(550, durationMs);

      // Visual instrument vibrations / highlights
      if (step.action.type === 'guitar-strum') {
        for (let i = 0; i < 6; i++) stringVibRef.current[i] = 1;
      } else if (step.action.type === 'guitar-string') {
        stringVibRef.current[step.action.stringIdx] = 1;
      } else if (step.action.type === 'harp-gliss') {
        const lo = Math.min(step.action.startIdx, step.action.endIdx);
        const hi = Math.max(step.action.startIdx, step.action.endIdx);
        for (let i = lo; i <= hi; i++) stringVibRef.current[i] = 0.95;
      } else if (step.action.type === 'harp-string') {
        stringVibRef.current[step.action.stringIdx] = 1;
      } else if (step.action.type === 'piano' || step.action.type === 'theremin' || step.action.type === 'sitar') {
        flashRef.current[step.action.noteIdx] = 1;
      } else if (step.action.type === 'handpan') {
        flashRef.current[step.action.petalIdx] = 1;
      } else if (step.action.type === 'marimba') {
        flashRef.current[step.action.barIdx] = 1;
        if (step.action.secondBarIdx !== undefined) {
          flashRef.current[step.action.secondBarIdx] = 1;
        }
      }

      ripplesRef.current.push({
        x: pose.targetX,
        y: pose.targetY,
        radius: 10,
        maxRadius: 95,
        color: pose.accentColor,
        alpha: 0.95,
      });

      if (playAudio) {
        void audioEngine.unlock().then(() => {
          executeDemoAudioAction(step.action);
        });
      }
    },
    [instrumentId]
  );

  // Reset theater cleanly when instrument or demo selection changes
  useEffect(() => {
    clearPlaybackTimers();
    setIsPlaying(false);
    setOverrideStep(null);
    setStepIndex(0);
    stringVibRef.current.fill(0);
    flashRef.current.fill(0);
    ripplesRef.current = [];
    const first = demo.steps[0];
    activePoseRef.current = computeDemoVisualPose(instrumentId, first.action);
    stepStartTimeRef.current = performance.now();
    stepDurationMsRef.current = 1100;
  }, [clearPlaybackTimers, demo, instrumentId]);

  // Animate single-gesture instruction preview when user clicks "Watch & Hear" on a card below
  useEffect(() => {
    if (!externalPreviewStep || !externalPreviewNonce) return;
    clearPlaybackTimers();
    setIsPlaying(false);
    setOverrideStep(externalPreviewStep);
    triggerVisualForStep(externalPreviewStep, 1200, false);
  }, [clearPlaybackTimers, externalPreviewNonce, externalPreviewStep, triggerVisualForStep]);

  useEffect(() => {
    return () => clearPlaybackTimers();
  }, [clearPlaybackTimers]);

  const stopDemo = useCallback(() => {
    clearPlaybackTimers();
    setIsPlaying(false);
  }, [clearPlaybackTimers]);

  const startDemoFrom = useCallback(
    (startIdx = 0, speedOverride?: DemoSpeed) => {
      const useSpeed = speedOverride ?? speed;
      clearPlaybackTimers();
      setOverrideStep(null);
      setIsPlaying(true);

      const baseStart = demo.steps[startIdx]?.delayMs ?? 0;
      void audioEngine.unlock().then(() => {
        let lastRelDelay = 0;
        for (let i = startIdx; i < demo.steps.length; i++) {
          const step = demo.steps[i];
          const nextStep = demo.steps[i + 1];
          const relDelay = computeScaledDelayMs(step.delayMs - baseStart, useSpeed);
          const stepDur = nextStep
            ? computeScaledDelayMs(nextStep.delayMs - step.delayMs, useSpeed)
            : computeScaledDelayMs(1150, useSpeed);
          lastRelDelay = Math.max(lastRelDelay, relDelay);

          const tid = window.setTimeout(() => {
            setStepIndex(i);
            triggerVisualForStep(step, stepDur, true);
          }, relDelay);
          timersRef.current.push(tid);
        }

        const endTid = window.setTimeout(() => {
          setIsPlaying(false);
        }, lastRelDelay + computeScaledDelayMs(1150, useSpeed));
        timersRef.current.push(endTid);
      });
    },
    [clearPlaybackTimers, demo.steps, speed, triggerVisualForStep]
  );

  const handleJumpToStep = (idx: number) => {
    stopDemo();
    const clamped = clampStepIndex(idx, demo.steps.length);
    setOverrideStep(null);
    setStepIndex(clamped);
    triggerVisualForStep(demo.steps[clamped], computeScaledDelayMs(1050, speed), true);
  };

  // Smooth 60FPS Visual Demo Canvas Renderer
  useEffect(() => {
    let rafId = 0;
    let phase = 0;

    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas) {
        rafId = requestAnimationFrame(draw);
        return;
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const targetW = Math.max(360, Math.floor(rect.width * dpr));
      const targetH = Math.max(210, Math.floor(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafId = requestAnimationFrame(draw);
        return;
      }

      const w = canvas.width;
      const h = canvas.height;
      phase += 0.045;
      const pose = activePoseRef.current;
      const elapsed = performance.now() - stepStartTimeRef.current;
      const rawProgress = Math.min(1, elapsed / Math.max(450, stepDurationMsRef.current * 0.78));

      // Background dark glass stage with subtle atmospheric glow
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#0C1722');
      bg.addColorStop(0.55, '#091119');
      bg.addColorStop(1, '#070C12');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Subtle left/right spatial zone lighting
      const glowL = ctx.createRadialGradient(w * 0.2, h * 0.5, 10, w * 0.2, h * 0.5, w * 0.35);
      glowL.addColorStop(0, 'rgba(56, 189, 248, 0.14)');
      glowL.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = glowL;
      ctx.fillRect(0, 0, w, h);

      const glowR = ctx.createRadialGradient(w * 0.8, h * 0.5, 10, w * 0.8, h * 0.5, w * 0.35);
      glowR.addColorStop(0, 'rgba(251, 113, 133, 0.12)');
      glowR.addColorStop(1, 'rgba(251, 113, 133, 0)');
      ctx.fillStyle = glowR;
      ctx.fillRect(0, 0, w, h);

      // Subtle stage grid guide
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.035)';
      ctx.lineWidth = 1 * dpr;
      for (let gx = 1; gx < 8; gx++) {
        ctx.beginPath();
        ctx.moveTo((w / 8) * gx, 0);
        ctx.lineTo((w / 8) * gx, h);
        ctx.stroke();
      }

      // Render Active Instrument Surface inside Demo Theater
      drawDemoInstrumentSurface(ctx, instrumentId, w, h, dpr, phase, pose, stringVibRef.current, flashRef.current);

      // Render Ripples
      for (let i = ripplesRef.current.length - 1; i >= 0; i--) {
        const r = ripplesRef.current[i];
        r.radius += (r.maxRadius - r.radius) * 0.14;
        r.alpha -= 0.032;
        if (r.alpha <= 0.02) {
          ripplesRef.current.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.beginPath();
        ctx.arc(r.x * w, r.y * h, r.radius * dpr, 0, Math.PI * 2);
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = r.alpha;
        ctx.lineWidth = 2.4 * dpr;
        ctx.stroke();
        ctx.restore();
      }

      // Render Both Animated Teacher Hands + Trajectory Motion Arrows!
      drawTeacherHand(ctx, 'left', pose.left, w, h, rawProgress, dpr, 1);
      drawTeacherHand(ctx, 'right', pose.right, w, h, rawProgress, dpr, 1);

      // Legend watermark at top-left
      ctx.save();
      ctx.fillStyle = 'rgba(10, 17, 24, 0.72)';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1 * dpr;
      ctx.beginPath();
      ctx.roundRect(12 * dpr, 12 * dpr, 224 * dpr, 26 * dpr, 9 * dpr);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(26 * dpr, 25 * dpr, 4.5 * dpr, 0, Math.PI * 2);
      ctx.fillStyle = '#38BDF8';
      ctx.fill();
      ctx.fillStyle = '#E2E8F0';
      ctx.font = `600 ${10 * dpr}px "Plus Jakarta Sans", sans-serif`;
      ctx.textBaseline = 'middle';
      ctx.fillText('Left Hand', 36 * dpr, 25.5 * dpr);

      ctx.beginPath();
      ctx.arc(122 * dpr, 25 * dpr, 4.5 * dpr, 0, Math.PI * 2);
      ctx.fillStyle = '#FB7185';
      ctx.fill();
      ctx.fillStyle = '#E2E8F0';
      ctx.fillText('Right Hand', 132 * dpr, 25.5 * dpr);
      ctx.restore();

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [instrumentId]);

  const inst = INSTRUMENTS[instrumentId];

  return (
    <div
      data-testid="visual-demo-theater"
      className="flex flex-col gap-4 rounded-[22px] border border-white/14 bg-[#081018]/90 p-4 sm:p-5"
    >
      {/* Top Bar: Demo Info + Speed Selector + Play/Step Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span className="font-medium text-sky-300">Visual Hand Demo</span>
            <span aria-hidden="true">·</span>
            <span>{inst.name}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-slate-300 tabular-nums">
              Step {clampStepIndex(stepIndex, demo.steps.length) + 1} of {demo.steps.length}
            </span>
          </div>
          <div className="mt-0.5 font-display text-lg font-semibold text-white">
            {overrideStep ? `Gesture Focus: ${overrideStep.label}` : demo.title}
          </div>
        </div>

        {/* Speed Selector (0.5x / 0.75x Slow / 1.0x) */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="Demo playback speed"
            className="flex items-center gap-1 rounded-xl border border-white/12 bg-white/6 p-1"
          >
            <span className="flex items-center gap-1 px-2 text-[11px] font-medium text-slate-400">
              <Gauge className="h-3.5 w-3.5 text-sky-300" />
              <span className="hidden sm:inline">Speed</span>
            </span>
            {DEMO_SPEED_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                data-hand-interactive="true"
                data-hand-label={`Demo Speed ${opt.label}`}
                onClick={() => {
                  setSpeed(opt.value);
                  if (isPlaying) {
                    startDemoFrom(stepIndex, opt.value);
                  }
                }}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  speed === opt.value
                    ? 'bg-white text-[#0B1217]'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* Step Back / Play-Stop / Step Forward */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-hand-interactive="true"
              data-hand-label="Previous Demo Step"
              aria-label="Previous demo step"
              onClick={() => handleJumpToStep(stepIndex - 1)}
              disabled={stepIndex <= 0 && !overrideStep}
              className="glass-button flex h-9 w-9 items-center justify-center rounded-xl text-white disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <button
              type="button"
              data-hand-interactive="true"
              data-hand-label={isPlaying ? 'Stop Visual Demo' : 'Play Visual Demo'}
              onClick={() => {
                if (isPlaying) stopDemo();
                else startDemoFrom(0);
              }}
              className={`flex min-h-[38px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                isPlaying
                  ? 'bg-rose-500 text-white hover:bg-rose-400'
                  : 'bg-white text-[#0B1217] hover:bg-slate-100'
              }`}
            >
              {isPlaying ? (
                <>
                  <Square className="h-3.5 w-3.5 fill-current" />
                  <span>Stop Demo</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span>Watch & Play Demo</span>
                </>
              )}
            </button>

            <button
              type="button"
              data-hand-interactive="true"
              data-hand-label="Next Demo Step"
              aria-label="Next demo step"
              onClick={() => handleJumpToStep(stepIndex + 1)}
              disabled={stepIndex >= demo.steps.length - 1 && !overrideStep}
              className="glass-button flex h-9 w-9 items-center justify-center rounded-xl text-white disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              data-hand-interactive="true"
              data-hand-label="Replay Current Step"
              aria-label="Replay current step"
              onClick={() => handleJumpToStep(stepIndex)}
              className="glass-button flex h-9 w-9 items-center justify-center rounded-xl text-sky-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Split: Animated Visual Canvas (Left) + Live Left/Right Hand Moves & Beat Timeline (Right) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-stretch">
        {/* Animated Visual Stage Canvas showing Instrument + Moving Left & Right Hands */}
        <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-white/14 bg-[#070D14] lg:col-span-8">
          <canvas
            ref={canvasRef}
            data-testid="visual-demo-canvas"
            className="h-full w-full"
          />

          {/* Subtle Bottom-Right Active Step Title */}
          <div className="pointer-events-none absolute right-3 bottom-3 rounded-xl border border-white/14 bg-[#091119]/88 px-3 py-1.5 text-xs font-semibold text-white">
            {activeStep.label}
          </div>
        </div>

        {/* Right Column: Live Left/Right Hand Instructions + Clickable Step-by-Step Timeline */}
        <div className="flex flex-col justify-between gap-3 lg:col-span-4">
          <div className="flex flex-col gap-2.5">
            <div className="flex items-start gap-2.5 rounded-xl border border-sky-400/25 bg-sky-500/[0.08] px-3.5 py-2.5">
              <Hand className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" />
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-sky-300">Left Hand Move</div>
                <div className="mt-0.5 text-xs leading-snug font-medium text-white">
                  {activeStep.leftCue}
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border border-rose-400/25 bg-rose-500/[0.08] px-3.5 py-2.5">
              <Hand className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-rose-300">Right Hand Move</div>
                <div className="mt-0.5 text-xs leading-snug font-medium text-white">
                  {activeStep.rightCue}
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Clickable Step-by-Step Timeline */}
          <div className="flex-1 rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <div className="mb-2 text-[11px] font-medium text-slate-400">
              Click any beat to watch & hear slowly:
            </div>
            <div className="flex flex-wrap gap-1.5">
              {demo.steps.map((st, idx) => {
                const isCurrent = !overrideStep && idx === stepIndex;
                return (
                  <button
                    key={`${demo.id}_${idx}`}
                    type="button"
                    data-hand-interactive="true"
                    data-hand-label={`Demo Step ${idx + 1}: ${st.label}`}
                    onClick={() => handleJumpToStep(idx)}
                    className={`rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition-colors ${
                      isCurrent
                        ? 'bg-sky-400 font-semibold text-[#0B1217]'
                        : 'border border-white/12 bg-white/5 text-slate-300 hover:bg-white/12 hover:text-white'
                    }`}
                  >
                    <span className="mr-1 font-mono opacity-75">{idx + 1}.</span>
                    {st.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Draws the instrument visual inside the Demo Theater canvas for all 9 instruments */
function drawDemoInstrumentSurface(
  ctx: CanvasRenderingContext2D,
  instrument: InstrumentId,
  w: number,
  h: number,
  dpr: number,
  phase: number,
  pose: DemoVisualPose,
  vib: number[],
  flash: number[]
): void {
  if (instrument === 'guitar') {
    ctx.save();
    ctx.beginPath();
    ctx.arc(w * 0.62, h * 0.49, Math.min(w, h) * 0.22, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.fill();
    ctx.lineWidth = 1.8 * dpr;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.stroke();

    const labels = ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'];
    for (let i = 0; i < 6; i++) {
      vib[i] *= 0.92;
      const y = h * GUITAR_STRING_YS[i];
      const isHighlight = pose.highlightIndex === i || vib[i] > 0.1;
      ctx.beginPath();
      ctx.lineWidth = (1.5 + (5 - i) * 0.3 + vib[i] * 2) * dpr;
      ctx.strokeStyle = isHighlight ? '#38BDF8' : 'rgba(248, 250, 252, 0.38)';
      const amp = vib[i] * 12 * dpr * Math.sin(phase * 14 + i);
      ctx.moveTo(w * 0.26, y);
      ctx.quadraticCurveTo(w * 0.6, y + amp, w * 0.94, y);
      ctx.stroke();

      ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
      ctx.font = `600 ${10 * dpr}px "JetBrains Mono", monospace`;
      ctx.fillText(labels[i], w * 0.22, y + 3.5 * dpr);
    }

    // Left Chord Indicator box
    ctx.fillStyle = 'rgba(15, 23, 35, 0.78)';
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 1.4 * dpr;
    ctx.beginPath();
    ctx.roundRect(w * 0.04, h * 0.26, w * 0.16, h * 0.26, 12 * dpr);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#94A3B8';
    ctx.font = `600 ${9 * dpr}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('CHORD', w * 0.065, h * 0.33);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `700 ${26 * dpr}px "Outfit", sans-serif`;
    ctx.fillText(pose.chord ?? 'Em', w * 0.065, h * 0.44);
    ctx.restore();
    return;
  }

  if (instrument === 'tabla') {
    const drawDrum = (cx: number, cy: number, r: number, label: string, accent: string, lit: boolean) => {
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = lit ? 'rgba(245, 158, 11, 0.16)' : 'rgba(15, 23, 34, 0.7)';
      ctx.fill();
      ctx.lineWidth = (lit ? 3.2 : 2) * dpr;
      ctx.strokeStyle = accent;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.68, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 1.2 * dpr;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, r * 0.35, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(7, 11, 16, 0.88)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.font = `600 ${11 * dpr}px "Outfit", sans-serif`;
      ctx.fillText(label, cx, cy + r + 18 * dpr);
      ctx.restore();
    };

    const bayanLit = pose.left.active;
    const dayanLit = pose.right.active;
    drawDrum(w * 0.33, h * 0.56, Math.min(w, h) * 0.22, 'BAYAN (Left Bass)', '#F59E0B', bayanLit);
    drawDrum(w * 0.68, h * 0.56, Math.min(w, h) * 0.18, 'DAYAN (Right Treble)', '#38BDF8', dayanLit);
    return;
  }

  if (instrument === 'drums') {
    (Object.keys(DRUM_ZONE_COORDS) as Array<keyof typeof DRUM_ZONE_COORDS>).forEach((padId) => {
      const z = DRUM_ZONE_COORDS[padId];
      const lit = pose.highlightZone === padId;
      const rad = Math.min(w, h) * 0.125;
      ctx.save();
      ctx.beginPath();
      ctx.arc(z.x * w, z.y * h, rad, 0, Math.PI * 2);
      ctx.fillStyle = lit ? `${z.color}33` : 'rgba(15, 23, 35, 0.68)';
      ctx.fill();
      ctx.lineWidth = (lit ? 3.2 : 2) * dpr;
      ctx.strokeStyle = z.color;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.font = `600 ${12 * dpr}px "Outfit", sans-serif`;
      ctx.fillText(z.label, z.x * w, z.y * h + 4 * dpr);
      ctx.restore();
    });
    return;
  }

  if (instrument === 'piano') {
    const startX = w * 0.1;
    const keyW = (w * 0.8) / PIANO_NOTES.length;
    const keyY = h * 0.46;
    const keyH = h * 0.4;
    PIANO_NOTES.forEach((n, idx) => {
      flash[idx] *= 0.9;
      const lit = pose.highlightIndex === idx || flash[idx] > 0.1;
      const kx = startX + idx * keyW + 3 * dpr;
      const kw = keyW - 6 * dpr;
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(kx, keyY, kw, keyH, 10 * dpr);
      ctx.fillStyle = lit ? 'rgba(167, 139, 250, 0.42)' : 'rgba(255, 255, 255, 0.1)';
      ctx.fill();
      ctx.strokeStyle = lit ? '#E9D5FF' : 'rgba(255, 255, 255, 0.25)';
      ctx.lineWidth = (lit ? 2.2 : 1.3) * dpr;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.font = `600 ${12 * dpr}px "Outfit", sans-serif`;
      ctx.fillText(n.note, kx + kw / 2, keyY + keyH - 18 * dpr);
      ctx.restore();
    });
    return;
  }

  if (instrument === 'handpan') {
    const cx = w * 0.5;
    const cy = h * 0.52;
    const shellR = Math.min(w, h) * 0.37;
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, shellR, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(15, 28, 34, 0.72)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.55)';
    ctx.lineWidth = 2 * dpr;
    ctx.stroke();

    HANDPAN_NOTES.forEach((n, idx) => {
      flash[idx] *= 0.9;
      const pos = getHandpanPetalPos(idx);
      const px = pos.x * w;
      const py = pos.y * h;
      const r = idx === 0 ? shellR * 0.24 : shellR * 0.16;
      const lit = pose.highlightIndex === idx || flash[idx] > 0.1;

      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fillStyle = lit ? 'rgba(52, 211, 153, 0.45)' : 'rgba(56, 189, 248, 0.12)';
      ctx.fill();
      ctx.strokeStyle = lit ? '#FFFFFF' : 'rgba(255, 255, 255, 0.34)';
      ctx.lineWidth = (lit ? 2.2 : 1.4) * dpr;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.font = `600 ${10.5 * dpr}px "JetBrains Mono", monospace`;
      ctx.fillText(n.label, px, py + 3.5 * dpr);
    });
    ctx.restore();
    return;
  }

  if (instrument === 'harp') {
    // Arched golden concert harp crown + 12 vertical strings
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(w * 0.1, h * 0.18);
    ctx.quadraticCurveTo(w * 0.48, h * 0.08, w * 0.9, h * 0.28);
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.65)';
    ctx.lineWidth = 4 * dpr;
    ctx.lineCap = 'round';
    ctx.stroke();

    HARP_NOTES.forEach((n, idx) => {
      vib[idx] *= 0.92;
      const sx = getHarpStringX(idx) * w;
      const topY = h * (0.17 + idx * 0.009);
      const botY = h * 0.85;
      const lit = pose.highlightIndex === idx || vib[idx] > 0.1;
      const amp = vib[idx] * 9 * dpr * Math.sin(phase * 15 + idx);

      ctx.beginPath();
      ctx.moveTo(sx, topY);
      ctx.quadraticCurveTo(sx + amp, (topY + botY) * 0.5, sx, botY);
      ctx.lineWidth = (n.isRoot ? 2.4 : 1.5) * dpr + vib[idx] * 1.4 * dpr;
      ctx.strokeStyle = lit
        ? '#FBBF24'
        : n.isRoot
          ? 'rgba(251, 113, 133, 0.68)'
          : 'rgba(251, 191, 36, 0.4)';
      ctx.stroke();

      ctx.fillStyle = lit ? '#FEF08A' : 'rgba(226, 232, 240, 0.68)';
      ctx.textAlign = 'center';
      ctx.font = `600 ${9.5 * dpr}px "JetBrains Mono", monospace`;
      ctx.fillText(n.note, sx, botY + 15 * dpr);
    });
    ctx.restore();
    return;
  }

  if (instrument === 'marimba') {
    const barW = (w * 0.8) / MARIMBA_NOTES.length;
    MARIMBA_NOTES.forEach((n, idx) => {
      flash[idx] *= 0.9;
      const bx = getMarimbaBarX(idx) * w - barW * 0.42;
      const bw = barW * 0.84;
      const bh = h * (0.44 - idx * 0.025);
      const by = h * 0.64 - bh / 2;
      const lit =
        pose.highlightIndex === idx ||
        pose.highlightSecondaryIndex === idx ||
        flash[idx] > 0.1;

      ctx.save();
      ctx.beginPath();
      ctx.roundRect(bx, by, bw, bh, 10 * dpr);
      ctx.fillStyle = lit ? 'rgba(249, 115, 22, 0.5)' : 'rgba(124, 45, 18, 0.48)';
      ctx.fill();
      ctx.strokeStyle = lit ? '#FDE68A' : 'rgba(251, 191, 36, 0.42)';
      ctx.lineWidth = (lit ? 2.6 : 1.5) * dpr;
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.font = `600 ${12 * dpr}px "Outfit", sans-serif`;
      ctx.fillText(n.note, bx + bw / 2, by + bh - 16 * dpr);
      ctx.restore();
    });
    return;
  }

  if (instrument === 'theremin') {
    ctx.save();
    // Left Volume Loop Antenna
    ctx.beginPath();
    ctx.ellipse(w * 0.16, h * 0.72, 34 * dpr, 14 * dpr, 0, 0, Math.PI * 2);
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 3 * dpr;
    ctx.stroke();
    ctx.fillStyle = '#94A3B8';
    ctx.textAlign = 'center';
    ctx.font = `600 ${10 * dpr}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('VOLUME FIELD', w * 0.16, h * 0.84);

    // Right Vertical Pitch Antenna
    ctx.beginPath();
    ctx.moveTo(w * 0.92, h * 0.22);
    ctx.lineTo(w * 0.92, h * 0.78);
    ctx.strokeStyle = '#C084FC';
    ctx.lineWidth = 3.5 * dpr;
    ctx.lineCap = 'round';
    ctx.stroke();

    // Glowing Pitch Ribbon across center-right
    const ribbonGrad = ctx.createLinearGradient(w * 0.28, 0, w * 0.9, 0);
    ribbonGrad.addColorStop(0, 'rgba(34, 211, 238, 0.3)');
    ribbonGrad.addColorStop(1, 'rgba(192, 132, 252, 0.5)');
    ctx.beginPath();
    ctx.roundRect(w * 0.28, h * 0.34, w * 0.62, h * 0.3, 18 * dpr);
    ctx.fillStyle = 'rgba(12, 22, 36, 0.65)';
    ctx.fill();
    ctx.strokeStyle = ribbonGrad;
    ctx.lineWidth = 1.8 * dpr;
    ctx.stroke();

    THEREMIN_NOTES.forEach((n, idx) => {
      flash[idx] *= 0.9;
      const nx = getThereminNoteX(idx) * w;
      const lit = pose.highlightIndex === idx || flash[idx] > 0.1;
      ctx.beginPath();
      ctx.moveTo(nx, h * 0.36);
      ctx.lineTo(nx, h * 0.62);
      ctx.strokeStyle = lit ? '#22D3EE' : 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = (lit ? 3 : 1.2) * dpr;
      ctx.stroke();

      ctx.fillStyle = lit ? '#67E8F9' : 'rgba(226, 232, 240, 0.7)';
      ctx.textAlign = 'center';
      ctx.font = `600 ${10 * dpr}px "JetBrains Mono", monospace`;
      ctx.fillText(n.note, nx, h * 0.7);
    });
    ctx.restore();
    return;
  }

  // Classical Sitar Neck, Frets & Tanpura Drone Pad
  ctx.save();
  // Bottom-Left Tanpura Drone Pad
  const droneLit = pose.highlightZone === 'drone';
  ctx.beginPath();
  ctx.arc(w * 0.14, h * 0.72, Math.min(w, h) * 0.12, 0, Math.PI * 2);
  ctx.fillStyle = droneLit ? 'rgba(245, 158, 11, 0.36)' : 'rgba(245, 158, 11, 0.12)';
  ctx.fill();
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = (droneLit ? 3 : 1.8) * dpr;
  ctx.stroke();
  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.font = `600 ${10 * dpr}px "Outfit", sans-serif`;
  ctx.fillText('DRONE', w * 0.14, h * 0.72 + 4 * dpr);

  // Sitar Wooden Neck Beam
  ctx.beginPath();
  ctx.roundRect(w * 0.22, h * 0.42, w * 0.72, h * 0.28, 14 * dpr);
  ctx.fillStyle = 'rgba(65, 24, 54, 0.42)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(232, 121, 249, 0.45)';
  ctx.lineWidth = 1.6 * dpr;
  ctx.stroke();

  // Horizontal Brass Strings
  for (let s = 0; s < 4; s++) {
    const sy = h * (0.48 + s * 0.055);
    ctx.beginPath();
    ctx.moveTo(w * 0.23, sy);
    ctx.lineTo(w * 0.93, sy);
    ctx.strokeStyle = s === 0 ? 'rgba(251, 191, 36, 0.8)' : 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = (s === 0 ? 2 : 1.1) * dpr;
    ctx.stroke();
  }

  // 8 Glowing Raga Yaman Frets
  SITAR_NOTES.forEach((n, idx) => {
    flash[idx] *= 0.9;
    const fx = getSitarFretX(idx) * w;
    const lit = pose.highlightIndex === idx || flash[idx] > 0.1;
    ctx.beginPath();
    ctx.moveTo(fx, h * 0.42);
    ctx.lineTo(fx, h * 0.7);
    ctx.strokeStyle = lit ? '#E879F9' : 'rgba(251, 191, 36, 0.45)';
    ctx.lineWidth = (lit ? 3.5 : 1.8) * dpr;
    ctx.stroke();

    ctx.fillStyle = lit ? '#F5D0FE' : '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.font = `600 ${11 * dpr}px "Outfit", sans-serif`;
    ctx.fillText(n.note, fx, h * 0.76);
  });
  ctx.restore();
}
