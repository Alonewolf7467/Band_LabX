import { ArrowRight, Camera, FileMusic, Hand, Sparkles } from 'lucide-react';
import { GlassSlider } from '../components/GlassSlider';
import { HandOSState } from '../types/bandlab';

interface WelcomeViewProps {
  handOS: HandOSState;
  masterVolume: number;
  trackCount: number;
  onVolumeChange: (val: number) => void;
  onStartCamera: () => Promise<boolean>;
  onChooseInstruments: () => void;
  onOpenFiles: () => void;
}

export function WelcomeView({
  handOS,
  masterVolume,
  trackCount,
  onVolumeChange,
  onStartCamera,
  onChooseInstruments,
  onOpenFiles,
}: WelcomeViewProps) {
  const isCamActive = handOS.cameraStatus === 'active';
  const isLoading = handOS.cameraStatus === 'initializing';

  return (
    <div className="relative flex min-h-[calc(100vh-11rem)] flex-col justify-between gap-8 px-6 py-8 sm:px-10 sm:py-10 lg:flex-row lg:items-end lg:px-14 lg:py-12">
      {/* Left Hero Column — Inspired directly by reference layout hierarchy */}
      <div className="flex max-w-2xl flex-col justify-between gap-8">
        <div>
          <p className="mb-4 text-sm font-medium text-sky-200/85">
            AI Spatial Hand-Gesture Music Studio
          </p>
          <h1
            className="font-display text-5xl leading-[1.02] font-semibold tracking-tight text-white sm:text-6xl lg:text-[4.5rem]"
            style={{ textWrap: 'balance' }}
          >
            <span className="block text-white">Music</span>
            <span className="block text-white/55">Shaped by</span>
            <span className="block text-white">Your Hands</span>
          </h1>
          <p className="mt-6 max-w-lg text-base leading-relaxed text-slate-200/85 sm:text-lg">
            Play 9 expressive air instruments—including Guitar, Tabla, Drumsticks, Piano, Handpan,
            Harp, Marimba, Theremin, and Sitar—with guided visual hand demos and zero-delay stereo
            sound.
          </p>
        </div>

        {/* Clean unboxed footer metadata line (zero pills) */}
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2 border-t border-white/12 pt-5 text-xs text-slate-300/80 sm:text-sm">
          <span>Guitar</span>
          <span aria-hidden="true">·</span>
          <span>Tabla</span>
          <span aria-hidden="true">·</span>
          <span>Drumsticks</span>
          <span aria-hidden="true">·</span>
          <span>Piano</span>
          <span aria-hidden="true">·</span>
          <span>Handpan</span>
          <span aria-hidden="true">·</span>
          <span>Harp</span>
          <span aria-hidden="true">·</span>
          <span>Marimba</span>
          <span aria-hidden="true">·</span>
          <span>Theremin</span>
          <span aria-hidden="true">·</span>
          <span>Sitar</span>
          <span aria-hidden="true">·</span>
          <span className="text-sky-300">Visual Hand Demos</span>
        </div>
      </div>

      {/* Bottom-Right Floating Dark Frosted Action Card — Reference Glassmorphism Anchor */}
      <div className="glass-panel-dark w-full max-w-md shrink-0 rounded-[24px] p-6 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-white">
              BandLab_X Air Console
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Pinch any control in mid-air or click to launch
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/8 text-sky-300">
            <Hand className="h-5 w-5" />
          </div>
        </div>

        {/* Clean 2-column info cells */}
        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-white/10 bg-white/5 px-3.5 py-3">
            <div className="text-[11px] font-medium text-slate-400">Hand Tracking</div>
            <div className="mt-1 text-sm font-semibold text-white">
              {isCamActive
                ? 'Active'
                : isLoading
                  ? 'Loading AI…'
                  : 'Ready to Start'}
            </div>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/5 px-3.5 py-3">
            <div className="text-[11px] font-medium text-slate-400">Saved Tracks</div>
            <div className="mt-1 font-mono text-sm font-semibold text-white tabular-nums">
              {trackCount} {trackCount === 1 ? 'Recording' : 'Recordings'}
            </div>
          </div>
        </div>

        {/* Live Pinch-Draggable Master Volume Control right on Welcome */}
        <div className="mt-5">
          <GlassSlider
            label="Master Audio Volume (Pinch & Drag)"
            value={masterVolume}
            min={0}
            max={100}
            unit="%"
            accentClass="bg-gradient-to-r from-sky-400 to-cyan-300"
            onChange={onVolumeChange}
          />
        </div>

        {handOS.cameraError && (
          <div className="mt-4 rounded-xl border border-amber-400/30 bg-amber-500/12 px-3.5 py-2.5 text-xs text-amber-100">
            {handOS.cameraError}
          </div>
        )}

        {/* Primary & Secondary Actions */}
        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            data-hand-interactive="true"
            data-hand-label="Choose Instrument"
            onClick={onChooseInstruments}
            className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-[#0B1217] shadow-lg transition-transform hover:scale-[1.01] hover:bg-slate-100 active:scale-[0.99] whitespace-nowrap"
          >
            <span>Choose Instrument</span>
            <ArrowRight className="h-4 w-4" />
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              data-hand-interactive="true"
              data-hand-label={isCamActive ? 'Camera Running' : 'Enable Hand Camera'}
              onClick={() => void onStartCamera()}
              disabled={isLoading}
              className="glass-button flex min-h-[42px] items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium text-white whitespace-nowrap disabled:opacity-60"
            >
              <Camera className="h-4 w-4 text-sky-300" />
              <span>{isCamActive ? 'Camera On' : isLoading ? 'Loading…' : 'Enable Camera'}</span>
            </button>

            <button
              type="button"
              data-hand-interactive="true"
              data-hand-label="Open Saved Music"
              onClick={onOpenFiles}
              className="glass-button flex min-h-[42px] items-center justify-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium text-white whitespace-nowrap"
            >
              <FileMusic className="h-4 w-4 text-amber-300" />
              <span>Saved Files</span>
            </button>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-[11px] text-slate-400">
          <span className="flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-sky-300" />
            <span>Step 1 of 5 · Welcome</span>
          </span>
          <span className="font-mono text-slate-300">
            {isCamActive ? `${handOS.fps} FPS` : 'Mouse & Hand Ready'}
          </span>
        </div>
      </div>
    </div>
  );
}
