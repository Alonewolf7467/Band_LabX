import { HandOSState } from '../types/bandlab';

interface HandCursorOverlayProps {
  handOS: HandOSState;
  masterVolume: number;
}

export function HandCursorOverlay({ handOS, masterVolume }: HandCursorOverlayProps) {
  const { cursor, stopHoldProgress, airVolumeActive } = handOS;

  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden="true">
      {/* Air Hand Cursor */}
      {cursor.visible && (
        <div
          className="fixed top-0 left-0 will-change-transform"
          style={{
            transform: `translate3d(${cursor.x * 100}vw, ${cursor.y * 100}vh, 0)`,
          }}
        >
          <div className="relative -translate-x-1/2 -translate-y-1/2">
            {/* Outer frosted halo */}
            <div
              className={`flex items-center justify-center rounded-full border transition-transform duration-100 ${
                cursor.isDragging
                  ? 'h-12 w-12 scale-90 border-amber-300 bg-amber-400/25 shadow-[0_0_24px_rgba(245,158,11,0.55)]'
                  : cursor.isPinching
                    ? 'h-10 w-10 scale-75 border-sky-300 bg-sky-400/35 shadow-[0_0_24px_rgba(56,189,248,0.65)]'
                    : 'h-11 w-11 scale-100 border-white/75 bg-white/10 backdrop-blur-sm shadow-[0_0_18px_rgba(255,255,255,0.28)]'
              }`}
            >
              <div
                className={`h-2.5 w-2.5 rounded-full transition-colors ${
                  cursor.isDragging
                    ? 'bg-amber-300'
                    : cursor.isPinching
                      ? 'bg-sky-200'
                      : 'bg-white'
                }`}
              />
            </div>

            {/* Target Label */}
            {(cursor.hoveredLabel || cursor.isDragging) && (
              <div className="absolute top-12 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-lg border border-white/20 bg-[#0B1217]/85 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-md">
                {cursor.isDragging ? 'Dragging…' : cursor.hoveredLabel}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Left-Hand Air Volume Floating Toast */}
      {airVolumeActive && (
        <div className="glass-panel-dark fixed top-1/2 left-8 -translate-y-1/2 rounded-2xl px-4 py-3 text-center">
          <div className="text-xs font-medium text-slate-300">Air Volume</div>
          <div className="mt-1 font-mono text-xl font-semibold text-sky-300 tabular-nums">
            {masterVolume}%
          </div>
        </div>
      )}

      {/* Closed-Fist Hold Ring for Stop Recording */}
      {stopHoldProgress > 0 && (
        <div className="glass-panel-dark fixed top-1/2 left-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-3 rounded-3xl px-7 py-6">
          <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80">
            <circle
              cx="40"
              cy="40"
              r="34"
              fill="none"
              stroke="rgba(255,255,255,0.14)"
              strokeWidth="6"
            />
            <circle
              cx="40"
              cy="40"
              r="34"
              fill="none"
              stroke="#FB7185"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 34}
              strokeDashoffset={2 * Math.PI * 34 * (1 - stopHoldProgress)}
            />
          </svg>
          <div className="text-sm font-semibold text-white">Hold Fist to Stop & Save</div>
          <div className="font-mono text-xs text-rose-300 tabular-nums">
            {Math.round(stopHoldProgress * 100)}%
          </div>
        </div>
      )}
    </div>
  );
}
