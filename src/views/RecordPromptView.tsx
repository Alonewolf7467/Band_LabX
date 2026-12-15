import { ArrowLeft, Disc, PlayCircle } from 'lucide-react';
import { INSTRUMENTS } from '../data/instruments';
import { InstrumentId } from '../types/bandlab';

interface RecordPromptViewProps {
  instrumentId: InstrumentId;
  onChooseRecord: (shouldRecord: boolean) => void;
  onBack: () => void;
}

export function RecordPromptView({
  instrumentId,
  onChooseRecord,
  onBack,
}: RecordPromptViewProps) {
  const inst = INSTRUMENTS[instrumentId];

  return (
    <div className="mx-auto flex min-h-[calc(100vh-12rem)] max-w-4xl flex-col justify-center gap-6 px-6 py-8 sm:px-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-sky-300">
            Step 3 of 5 · Session Recording Preference
          </div>
          <h2 className="mt-1 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Record your {inst.name} session?
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-300">
            Choose whether BandLab_X should automatically capture lossless stereo audio while you
            play and save it when you hold the Stop hand gesture.
          </p>
        </div>

        <button
          type="button"
          data-hand-interactive="true"
          data-hand-label="Change Instrument"
          onClick={onBack}
          className="glass-button flex min-h-[42px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Instruments</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {/* Option A: Record & Auto-Save */}
        <button
          type="button"
          data-hand-interactive="true"
          data-hand-label="Yes Record Session"
          onClick={() => onChooseRecord(true)}
          className="glass-panel-dark group flex flex-col justify-between rounded-[24px] p-6 text-left transition-all hover:border-rose-400/50 hover:bg-rose-950/20"
        >
          <div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-400/35 bg-rose-500/15 text-rose-300">
              <Disc className="h-6 w-6" />
            </div>
            <h3 className="mt-5 font-display text-2xl font-semibold text-white">
              Yes, Record & Auto-Save
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Recording begins automatically when you enter the stage and keeps capturing smoothly
              until you hold a <strong className="text-white">Closed Fist (1.2s)</strong> or click
              Stop. Saved instantly as a stereo <span className="font-mono text-white">.wav</span>{' '}
              track in Files.
            </p>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4 text-xs font-semibold text-white">
            <span>Auto-Save to Music File Manager</span>
            <span className="rounded-lg bg-white px-3.5 py-1.5 text-[#0B1217] transition-transform group-hover:translate-x-0.5">
              Record Session
            </span>
          </div>
        </button>

        {/* Option B: Free Jam Only */}
        <button
          type="button"
          data-hand-interactive="true"
          data-hand-label="No Free Jam Only"
          onClick={() => onChooseRecord(false)}
          className="glass-panel group flex flex-col justify-between rounded-[24px] p-6 text-left transition-all hover:border-sky-400/45"
        >
          <div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-sky-400/35 bg-sky-500/15 text-sky-300">
              <PlayCircle className="h-6 w-6" />
            </div>
            <h3 className="mt-5 font-display text-2xl font-semibold text-white">
              No, Free Jam Mode
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-300">
              Jump straight into playing {inst.name} with the neon stereo visualizer and zero
              recording files created. You can still toggle recording on or off anytime on stage
              with a quick pinch.
            </p>
          </div>

          <div className="mt-6 flex items-center justify-between border-t border-white/10 pt-4 text-xs font-semibold text-white">
            <span>Practice & Live Performance</span>
            <span className="rounded-lg border border-white/20 bg-white/12 px-3.5 py-1.5 text-white transition-transform group-hover:translate-x-0.5">
              Free Play
            </span>
          </div>
        </button>
      </div>
    </div>
  );
}
