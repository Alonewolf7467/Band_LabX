import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  Eye,
  Hand,
  Volume2,
} from 'lucide-react';
import { useState } from 'react';
import { VisualDemoTheater } from '../components/VisualDemoTheater';
import { INSTRUMENTS, INSTRUMENT_LIST, UNIVERSAL_HAND_GESTURES } from '../data/instruments';
import {
  DemoStep,
  SAMPLE_DEMOS,
  playInstructionSample,
  playUniversalGestureSample,
} from '../data/sampleDemos';
import { HandOSState, InstrumentId } from '../types/bandlab';

interface GestureGuideViewProps {
  instrumentId: InstrumentId;
  autoRecord: boolean;
  handOS: HandOSState;
  onStartCamera: () => Promise<boolean>;
  onLaunchStage: () => void;
  onBack: () => void;
}

export function GestureGuideView({
  instrumentId,
  autoRecord,
  handOS,
  onStartCamera,
  onLaunchStage,
  onBack,
}: GestureGuideViewProps) {
  const [inspectId, setInspectId] = useState<InstrumentId>(instrumentId);
  const [selectedDemoIdx, setSelectedDemoIdx] = useState(0);
  const [previewStep, setPreviewStep] = useState<DemoStep | null>(null);
  const [previewNonce, setPreviewNonce] = useState(0);

  const activeGuide = INSTRUMENTS[inspectId];
  const demos = SAMPLE_DEMOS[inspectId];
  const activeDemo = demos[selectedDemoIdx] ?? demos[0];
  const isCamActive = handOS.cameraStatus === 'active';
  const trackedHand = handOS.hands[0] ?? null;

  const handleSelectInstrumentTab = (id: InstrumentId) => {
    setInspectId(id);
    setSelectedDemoIdx(0);
    setPreviewStep(null);
  };

  const handleWatchInstruction = (gestureIndex: number) => {
    const step = playInstructionSample(inspectId, gestureIndex);
    setPreviewStep(step);
    setPreviewNonce((n) => n + 1);
  };

  return (
    <div className="flex flex-col gap-5 px-6 py-5 sm:px-10 lg:px-12">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 border-b border-white/12 pb-4 lg:flex-row lg:items-end">
        <div className="min-w-0">
          <div className="text-xs font-medium text-sky-300">
            Step 4 of 5 · Interactive Visual Demo & Hand Guide ·{' '}
            {autoRecord ? 'Auto-Record Armed' : 'Free Play'}
          </div>
          <h2 className="mt-1 font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Watch How to Play & Practice Slowly
          </h2>
          <p className="mt-1 text-sm text-slate-300">
            Watch the animated Left & Right Teacher Hands show every move at a slow, easy-to-follow
            tempo—or step through one beat at a time before launching the stage.
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          <button
            type="button"
            data-hand-interactive="true"
            data-hand-label="Back to Record Prompt"
            onClick={onBack}
            className="glass-button flex min-h-[40px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </button>

          <button
            type="button"
            data-hand-interactive="true"
            data-hand-label="Launch Live Stage"
            onClick={onLaunchStage}
            className="flex min-h-[40px] items-center gap-2 rounded-xl bg-white px-5 py-2 text-xs font-semibold text-[#0B1217] transition-transform hover:bg-slate-100 active:scale-[0.98] whitespace-nowrap shrink-0"
          >
            <span>Launch Stage</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Instrument Switcher + Visual Demo Theater Section */}
      <div className="glass-panel-dark flex flex-col gap-3.5 rounded-[24px] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-base font-semibold text-white">
              {activeGuide.name} · Visual Hand Demo Theater
            </h3>
            <p className="mt-0.5 text-xs text-slate-400">
              Switch between all 9 instruments and choose a guided sample lesson to watch & hear
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {INSTRUMENT_LIST.map((inst) => (
              <button
                key={inst.id}
                type="button"
                data-hand-interactive="true"
                data-hand-label={`Guide ${inst.shortName}`}
                onClick={() => handleSelectInstrumentTab(inst.id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  inspectId === inst.id
                    ? 'bg-white text-[#0B1217] font-semibold'
                    : 'border border-white/12 bg-white/6 text-slate-300 hover:bg-white/14 hover:text-white'
                }`}
              >
                {inst.shortName}
              </button>
            ))}
          </div>
        </div>

        {/* Sample Song Selector Cards (2 guided slow demos per instrument) */}
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
          {demos.map((demo, idx) => {
            const isSelected = idx === selectedDemoIdx;
            return (
              <button
                key={demo.id}
                type="button"
                data-hand-interactive="true"
                data-hand-label={`Select Demo ${demo.title}`}
                onClick={() => {
                  setSelectedDemoIdx(idx);
                  setPreviewStep(null);
                }}
                className={`flex flex-col justify-between gap-1 rounded-2xl border px-3.5 py-2.5 text-left transition-colors ${
                  isSelected
                    ? 'border-sky-400/55 bg-sky-500/12'
                    : 'border-white/10 bg-white/5 hover:border-white/25'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2 text-[11px] text-slate-400">
                  <span className="truncate">{demo.style}</span>
                  <span className="shrink-0 font-mono text-sky-300 tabular-nums">
                    {demo.steps.length} Moves · {demo.bpm} BPM
                  </span>
                </div>
                <div className="font-display text-sm font-semibold text-white">{demo.title}</div>
                <p className="line-clamp-1 text-xs text-slate-300">{demo.description}</p>
              </button>
            );
          })}
        </div>

        {/* Live Animated Visual Demo Canvas showing Left & Right Teacher Hands + Motion Arrows */}
        <VisualDemoTheater
          instrumentId={inspectId}
          demo={activeDemo}
          externalPreviewStep={previewStep}
          externalPreviewNonce={previewNonce}
        />
      </div>

      {/* Main Two-Column Gesture Instructions with Individual Watch & Hear Buttons */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Instrument-Specific Gesture Instructions */}
        <div className="glass-panel flex flex-col gap-5 rounded-[24px] p-5 sm:p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-lg font-semibold text-white">
              {activeGuide.shortName} · Step-by-Step Hand Instructions
            </h3>
            <span className="text-xs text-slate-400">
              Tap Watch & Hear to animate that exact move above
            </span>
          </div>

          <div className="space-y-3">
            {activeGuide.gestures.map((item, idx) => (
              <div
                key={item.gesture}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-base font-semibold text-white">
                      {item.gesture}
                    </span>
                    <span className="text-xs font-medium text-sky-300">· {item.hand}</span>
                  </div>
                  <p className="mt-1 text-sm text-slate-200">{item.action}</p>
                  <p className="mt-1 text-xs text-slate-400">{item.tip}</p>
                </div>

                <button
                  type="button"
                  data-hand-interactive="true"
                  data-hand-label={`Watch ${item.gesture}`}
                  onClick={() => handleWatchInstruction(idx)}
                  className="glass-button flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium text-white whitespace-nowrap"
                >
                  <Eye className="h-3.5 w-3.5 text-sky-300" />
                  <span>Watch & Hear</span>
                </button>
              </div>
            ))}
          </div>

          {/* Keyboard backup hints */}
          <div className="border-t border-white/10 pt-4">
            <div className="text-xs font-medium text-slate-400">
              Keyboard Backup ({activeGuide.shortName})
            </div>
            <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-200">
              {activeGuide.keyboardHints.map((hint) => (
                <span key={hint.key}>
                  <kbd className="mr-1.5 rounded border border-white/20 bg-white/10 px-1.5 py-0.5 font-mono text-[11px] text-white">
                    {hint.key}
                  </kbd>
                  {hint.label}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Universal Air-OS Controls & Live Hand Pose Verifier */}
        <div className="flex flex-col gap-5 lg:col-span-5">
          {/* Live Hand Verifier Card */}
          <div className="glass-panel-dark rounded-[24px] p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Hand className="h-5 w-5 text-sky-300" />
                <h3 className="font-display text-base font-semibold text-white">
                  Live Hand Readiness Check
                </h3>
              </div>
              {!isCamActive && (
                <button
                  type="button"
                  data-hand-interactive="true"
                  data-hand-label="Enable Camera Now"
                  onClick={() => void onStartCamera()}
                  className="glass-button flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-white whitespace-nowrap"
                >
                  <Camera className="h-3.5 w-3.5 text-sky-300" />
                  <span>Start Cam</span>
                </button>
              )}
            </div>

            {isCamActive ? (
              <div className="mt-4 grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-xl border border-white/10 bg-white/5 px-2.5 py-2.5">
                  <div className="text-[11px] text-slate-400">Hands</div>
                  <div className="mt-1 font-mono text-base font-semibold text-white tabular-nums">
                    {handOS.hands.length}
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 px-2.5 py-2.5">
                  <div className="text-[11px] text-slate-400">Fingers Up</div>
                  <div className="mt-1 font-mono text-base font-semibold text-sky-300 tabular-nums">
                    {trackedHand ? trackedHand.fingerCount : 0}
                  </div>
                </div>
                <div className="rounded-xl border border-white/10 bg-white/5 px-2.5 py-2.5">
                  <div className="text-[11px] text-slate-400">Posture</div>
                  <div className="mt-1 truncate text-xs font-semibold text-emerald-300">
                    {trackedHand
                      ? trackedHand.isPinching
                        ? 'Pinch'
                        : trackedHand.isFist
                          ? 'Fist'
                          : trackedHand.isOpenPalm
                            ? 'Open'
                            : 'Point'
                      : 'Waiting'}
                  </div>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-xs leading-relaxed text-slate-300">
                Enable your webcam to test pinch-clicks and verify 21-point hand tracking before
                entering the stage, or launch directly in click & keyboard mode.
              </p>
            )}
          </div>

          {/* Universal Air-OS Gestures with Sample Audio Feedback */}
          <div className="glass-panel flex-1 rounded-[24px] p-5">
            <h3 className="font-display text-base font-semibold text-white">
              Universal Hand-OS Operation Guide
            </h3>
            <div className="mt-3.5 space-y-2.5">
              {UNIVERSAL_HAND_GESTURES.map((g, idx) => (
                <div
                  key={g.gesture}
                  className="flex items-start justify-between gap-2.5 border-b border-white/8 pb-2.5 last:border-b-0 last:pb-0"
                >
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sky-300" />
                    <div>
                      <div className="text-xs font-semibold text-white">
                        {g.gesture} <span className="font-normal text-slate-400">· {g.hand}</span>
                      </div>
                      <div className="mt-0.5 text-xs text-slate-300">{g.action}</div>
                    </div>
                  </div>
                  <button
                    type="button"
                    data-hand-interactive="true"
                    data-hand-label={`Sample ${g.gesture}`}
                    onClick={() => playUniversalGestureSample(idx)}
                    aria-label={`Play sample for ${g.gesture}`}
                    className="glass-button flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sky-300"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
