import { ArrowLeft, ArrowRight, Volume2 } from 'lucide-react';
import { INSTRUMENT_LIST } from '../data/instruments';
import { audioEngine } from '../engine/audioEngine';
import { InstrumentId } from '../types/bandlab';

interface InstrumentPickerViewProps {
  selectedInstrument: InstrumentId;
  onSelectInstrument: (id: InstrumentId) => void;
  onBack: () => void;
}

function InstrumentArt({ id, color }: { id: InstrumentId; color: string }) {
  if (id === 'guitar') {
    return (
      <svg viewBox="0 0 120 72" className="h-14 w-24" fill="none" aria-hidden="true">
        {[14, 23, 32, 41, 50, 59].map((y, idx) => (
          <line
            key={y}
            x1="8"
            y1={y}
            x2="112"
            y2={y}
            stroke={color}
            strokeOpacity={0.35 + idx * 0.1}
            strokeWidth={1.2 + (5 - idx) * 0.22}
          />
        ))}
        <circle cx="62" cy="36" r="22" stroke="rgba(255,255,255,0.45)" strokeWidth="1.5" />
        <circle cx="62" cy="36" r="14" stroke={color} strokeOpacity="0.65" strokeWidth="1.2" />
      </svg>
    );
  }
  if (id === 'tabla') {
    return (
      <svg viewBox="0 0 120 72" className="h-14 w-24" fill="none" aria-hidden="true">
        <circle cx="40" cy="38" r="24" stroke={color} strokeOpacity="0.85" strokeWidth="2" />
        <circle cx="44" cy="34" r="10" fill={color} fillOpacity="0.28" stroke="rgba(255,255,255,0.4)" />
        <circle cx="84" cy="38" r="18" stroke="rgba(255,255,255,0.65)" strokeWidth="2" />
        <circle cx="84" cy="38" r="8" fill="rgba(255,255,255,0.2)" stroke={color} />
      </svg>
    );
  }
  if (id === 'drums') {
    return (
      <svg viewBox="0 0 120 72" className="h-14 w-24" fill="none" aria-hidden="true">
        <circle cx="32" cy="30" r="14" stroke={color} strokeOpacity="0.85" strokeWidth="1.6" />
        <circle cx="60" cy="46" r="17" stroke="rgba(255,255,255,0.65)" strokeWidth="1.8" />
        <circle cx="88" cy="28" r="14" stroke="#38BDF8" strokeOpacity="0.8" strokeWidth="1.6" />
        <line x1="20" y1="62" x2="54" y2="20" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
        <line x1="100" y1="62" x2="66" y2="20" stroke={color} strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }
  if (id === 'piano') {
    return (
      <svg viewBox="0 0 120 72" className="h-14 w-24" fill="none" aria-hidden="true">
        {[12, 26, 40, 54, 68, 82, 96].map((x, idx) => (
          <rect
            key={x}
            x={x}
            y="14"
            width="12"
            height="44"
            rx="3"
            fill={idx === 2 || idx === 4 ? color : 'rgba(255,255,255,0.12)'}
            fillOpacity={idx === 2 || idx === 4 ? 0.35 : 1}
            stroke="rgba(255,255,255,0.45)"
            strokeWidth="1.2"
          />
        ))}
      </svg>
    );
  }
  if (id === 'handpan') {
    return (
      <svg viewBox="0 0 120 72" className="h-14 w-24" fill="none" aria-hidden="true">
        <circle cx="60" cy="36" r="26" stroke={color} strokeOpacity="0.8" strokeWidth="1.8" />
        <circle cx="60" cy="36" r="8" fill={color} fillOpacity="0.3" stroke="white" strokeOpacity="0.7" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
          const rad = (deg * Math.PI) / 180;
          return (
            <circle
              key={deg}
              cx={60 + Math.cos(rad) * 18}
              cy={36 + Math.sin(rad) * 18}
              r="3.2"
              fill="rgba(255,255,255,0.55)"
            />
          );
        })}
      </svg>
    );
  }
  if (id === 'harp') {
    return (
      <svg viewBox="0 0 120 72" className="h-14 w-24" fill="none" aria-hidden="true">
        <path
          d="M22 60 L22 14 Q58 6 98 26 L98 60"
          stroke={color}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        {[30, 40, 50, 60, 70, 80, 90].map((x, idx) => (
          <line
            key={x}
            x1={x}
            y1={14 + idx * 2}
            x2={x}
            y2={60}
            stroke={idx === 0 || idx === 5 ? '#FB7185' : 'rgba(255,255,255,0.6)'}
            strokeWidth={idx === 0 || idx === 5 ? 1.7 : 1.1}
          />
        ))}
      </svg>
    );
  }
  if (id === 'marimba') {
    return (
      <svg viewBox="0 0 120 72" className="h-14 w-24" fill="none" aria-hidden="true">
        {[14, 29, 44, 59, 74, 89].map((x, idx) => {
          const bh = 44 - idx * 3.5;
          const by = 38 - bh / 2;
          return (
            <rect
              key={x}
              x={x}
              y={by}
              width="11"
              height={bh}
              rx="3"
              fill={idx === 1 || idx === 4 ? color : 'rgba(255,255,255,0.14)'}
              fillOpacity={idx === 1 || idx === 4 ? 0.45 : 1}
              stroke={color}
              strokeOpacity="0.65"
              strokeWidth="1.2"
            />
          );
        })}
        <line x1="20" y1="64" x2="48" y2="30" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
        <circle cx="48" cy="30" r="4.2" fill={color} stroke="#FFFFFF" strokeWidth="1.2" />
      </svg>
    );
  }
  if (id === 'theremin') {
    return (
      <svg viewBox="0 0 120 72" className="h-14 w-24" fill="none" aria-hidden="true">
        <ellipse cx="26" cy="52" rx="14" ry="6" stroke="#38BDF8" strokeWidth="2" />
        <line x1="98" y1="14" x2="98" y2="58" stroke="#C084FC" strokeWidth="2.4" strokeLinecap="round" />
        <path
          d="M28 36 Q46 16 62 36 T94 34"
          stroke={color}
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="62" cy="36" r="4" fill="#FFFFFF" />
      </svg>
    );
  }
  // sitar
  return (
    <svg viewBox="0 0 120 72" className="h-14 w-24" fill="none" aria-hidden="true">
      <circle cx="28" cy="48" r="14" fill={color} fillOpacity="0.18" stroke="#F59E0B" strokeWidth="1.8" />
      <line x1="36" y1="42" x2="108" y2="18" stroke={color} strokeWidth="6" strokeLinecap="round" strokeOpacity="0.4" />
      <line x1="36" y1="42" x2="108" y2="18" stroke="#FDE68A" strokeWidth="1.4" />
      {[48, 60, 72, 84, 96].map((x, idx) => {
        const y = 38 - idx * 4;
        return (
          <line
            key={x}
            x1={x - 2}
            y1={y - 6}
            x2={x + 2}
            y2={y + 6}
            stroke="#FFFFFF"
            strokeOpacity="0.72"
            strokeWidth="1.4"
          />
        );
      })}
    </svg>
  );
}

export function InstrumentPickerView({
  selectedInstrument,
  onSelectInstrument,
  onBack,
}: InstrumentPickerViewProps) {
  return (
    <div className="flex flex-col gap-6 px-6 py-7 sm:px-10 lg:px-12">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/12 pb-5">
        <div>
          <div className="text-xs font-medium text-sky-300">Step 2 of 5 · Instrument Selection</div>
          <h2 className="mt-1 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Choose Your Hand Instrument
          </h2>
          <p className="mt-1.5 text-sm text-slate-300">
            Pinch-click any virtual instrument card to configure recording and review its hand gestures.
          </p>
        </div>

        <button
          type="button"
          data-hand-interactive="true"
          data-hand-label="Back to Welcome"
          onClick={onBack}
          className="glass-button flex min-h-[42px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back</span>
        </button>
      </div>

      {/* Flexible Glass Instrument Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {INSTRUMENT_LIST.map((inst) => {
          const isSelected = inst.id === selectedInstrument;
          return (
            <div
              key={inst.id}
              className={`glass-panel flex flex-col justify-between rounded-[22px] p-5 transition-all duration-200 ${
                isSelected ? 'border-white/40 bg-white/[0.11]' : 'hover:border-white/28'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs text-slate-400">
                      {inst.category}
                      {isSelected ? ' · Selected' : ''}
                    </div>
                    <h3 className="mt-1 font-display text-xl font-semibold text-white">
                      {inst.name}
                    </h3>
                  </div>
                  <InstrumentArt id={inst.id} color={inst.accentColor} />
                </div>

                <p className="mt-3 text-sm leading-relaxed text-slate-300">{inst.description}</p>

                <div className="mt-4 space-y-1.5 border-t border-white/10 pt-3 text-xs text-slate-300">
                  <div>
                    <span className="font-medium text-white">Left Hand:</span>{' '}
                    <span className="text-slate-300">{inst.leftHandSummary}</span>
                  </div>
                  <div>
                    <span className="font-medium text-white">Right Hand:</span>{' '}
                    <span className="text-slate-300">{inst.rightHandSummary}</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center gap-2.5 pt-2">
                <button
                  type="button"
                  data-hand-interactive="true"
                  data-hand-label={`Preview ${inst.shortName}`}
                  onClick={() => {
                    void audioEngine.unlock().then(() => {
                      audioEngine.playInstrumentPreview(inst.id);
                    });
                  }}
                  className="glass-button flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0"
                >
                  <Volume2 className="h-3.5 w-3.5 text-sky-300" />
                  <span>Preview</span>
                </button>

                <button
                  type="button"
                  data-hand-interactive="true"
                  data-hand-label={`Select ${inst.name}`}
                  onClick={() => onSelectInstrument(inst.id)}
                  className="flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-[#0B1217] transition-transform hover:bg-slate-100 active:scale-[0.98] whitespace-nowrap"
                >
                  <span>Select {inst.shortName}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
