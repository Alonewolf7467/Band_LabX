import React, { useEffect, useRef } from 'react';

interface GlassSliderProps {
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  orientation?: 'horizontal' | 'vertical';
  accentClass?: string;
  onChange: (value: number) => void;
  className?: string;
}

export function GlassSlider({
  label,
  value,
  min = 0,
  max = 100,
  step = 1,
  unit = '',
  orientation = 'horizontal',
  accentClass = 'bg-sky-400',
  onChange,
  className = '',
}: GlassSliderProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const draggingMouseRef = useRef(false);
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const ratio = Math.max(0, Math.min(1, (value - min) / Math.max(0.0001, max - min)));

  const commitFromClientPoint = (clientX: number, clientY: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    let r = 0;
    if (orientation === 'vertical') {
      r = 1 - (clientY - rect.top) / Math.max(1, rect.height);
    } else {
      r = (clientX - rect.left) / Math.max(1, rect.width);
    }
    const clamped = Math.max(0, Math.min(1, r));
    const raw = min + clamped * (max - min);
    const snapped = Math.round(raw / step) * step;
    onChangeRef.current(Number(snapped.toFixed(4)));
  };

  // Listen for Air-Hand Pinch-Drag events dispatched by useHandOS
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    const handler = (ev: Event) => {
      const custom = ev as CustomEvent<{ value: number }>;
      if (typeof custom.detail?.value === 'number') {
        const snapped = Math.round(custom.detail.value / step) * step;
        onChangeRef.current(Number(Math.max(min, Math.min(max, snapped)).toFixed(4)));
      }
    };
    el.addEventListener('hand-slider-change', handler);
    return () => el.removeEventListener('hand-slider-change', handler);
  }, [min, max, step]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingMouseRef.current = true;
    e.currentTarget.setPointerCapture(e.pointerId);
    commitFromClientPoint(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draggingMouseRef.current) return;
    commitFromClientPoint(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    draggingMouseRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  if (orientation === 'vertical') {
    return (
      <div className={`flex flex-col items-center gap-2 select-none ${className}`}>
        <span className="font-mono text-xs font-medium text-white tabular-nums">
          {Math.round(value)}
          {unit}
        </span>
        <div
          ref={trackRef}
          role="slider"
          tabIndex={0}
          aria-label={label}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={value}
          data-hand-slider="true"
          data-hand-interactive="true"
          data-hand-label={`Drag ${label}`}
          data-hand-slider-orientation="vertical"
          data-hand-slider-min={min}
          data-hand-slider-max={max}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          className="relative flex h-36 w-9 cursor-pointer items-end justify-center rounded-full border border-white/15 bg-white/8 p-1.5 backdrop-blur-md transition-colors hover:border-white/30"
        >
          <div className="relative h-full w-2.5 overflow-hidden rounded-full bg-white/12">
            <div
              className={`absolute right-0 bottom-0 left-0 rounded-full transition-[height] duration-75 ${accentClass}`}
              style={{ height: `${ratio * 100}%` }}
            />
          </div>
          <div
            className="pointer-events-none absolute left-1/2 h-4 w-4 -translate-x-1/2 translate-y-1/2 rounded-full border-2 border-white bg-[#0B1217] shadow-md"
            style={{ bottom: `calc(${ratio * 100}% + 4px)` }}
          />
        </div>
        <span className="text-[11px] font-medium text-slate-300 whitespace-nowrap">{label}</span>
      </div>
    );
  }

  return (
    <div className={`flex flex-col gap-1.5 select-none ${className}`}>
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-slate-300">{label}</span>
        <span className="font-mono font-medium text-white tabular-nums">
          {step < 1 ? value.toFixed(1) : Math.round(value)}
          {unit}
        </span>
      </div>
      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        data-hand-slider="true"
        data-hand-interactive="true"
        data-hand-label={`Drag ${label}`}
        data-hand-slider-orientation="horizontal"
        data-hand-slider-min={min}
        data-hand-slider-max={max}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        className="relative flex h-8 w-full cursor-pointer items-center rounded-xl border border-white/12 bg-white/7 px-2.5 backdrop-blur-md transition-colors hover:border-white/25"
      >
        <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-white/14">
          <div
            className={`absolute top-0 bottom-0 left-0 rounded-full ${accentClass}`}
            style={{ width: `${ratio * 100}%` }}
          />
        </div>
        <div
          className="pointer-events-none absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#0B1217] shadow-md"
          style={{ left: `calc(${ratio * 100}% * 0.92 + 4%)` }}
        />
      </div>
    </div>
  );
}
