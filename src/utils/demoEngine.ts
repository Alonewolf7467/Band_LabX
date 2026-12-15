import { DrumPadId, GuitarChord, InstrumentId, TablaStroke } from '../types/bandlab';

export type DemoSpeed = 0.5 | 0.75 | 1;

export const DEFAULT_DEMO_SPEED: DemoSpeed = 0.75;

export const DEMO_SPEED_OPTIONS: Array<{ value: DemoSpeed; label: string; desc: string }> = [
  { value: 0.5, label: '0.5x', desc: 'Ultra Slow' },
  { value: 0.75, label: '0.75x', desc: 'Slow Learn' },
  { value: 1, label: '1.0x', desc: 'Normal' },
];

export type DemoAction =
  | { type: 'guitar-string'; stringIdx: number; chord: GuitarChord; velocity?: number }
  | { type: 'guitar-strum'; chord: GuitarChord; direction: 'down' | 'up'; velocity?: number }
  | { type: 'tabla'; stroke: TablaStroke; bend?: number; velocity?: number }
  | { type: 'drum'; pad: DrumPadId; velocity?: number }
  | { type: 'piano'; noteIdx: number; velocity?: number }
  | { type: 'handpan'; petalIdx: number; velocity?: number }
  | { type: 'harp-string'; stringIdx: number; velocity?: number }
  | { type: 'harp-gliss'; startIdx: number; endIdx: number; velocity?: number }
  | { type: 'marimba'; barIdx: number; hand?: 'left' | 'right' | 'both'; secondBarIdx?: number; velocity?: number }
  | { type: 'theremin'; noteIdx: number; expression: number; velocity?: number }
  | { type: 'sitar'; noteIdx: number; bend?: number; velocity?: number }
  | { type: 'sitar-drone'; velocity?: number };

export interface DemoStep {
  delayMs: number;
  label: string;
  handCue: string;
  leftCue: string;
  rightCue: string;
  action: DemoAction;
}

export interface SampleMusicDemo {
  id: string;
  instrument: InstrumentId;
  title: string;
  style: string;
  bpm: number;
  description: string;
  steps: DemoStep[];
}

export type TeacherHandStyle = 'open' | 'point' | 'fist' | 'spread' | 'stick' | 'mallet';

export interface TeacherHandTarget {
  x: number;
  y: number;
  startX: number;
  startY: number;
  fingerCount: number;
  style: TeacherHandStyle;
  active: boolean;
  motionHint?: 'sweep-down' | 'sweep-up' | 'sweep-right' | 'sweep-left' | 'tap' | 'lift' | 'hold' | 'glide';
  badge?: string;
}

export interface DemoVisualPose {
  left: TeacherHandTarget;
  right: TeacherHandTarget;
  targetX: number;
  targetY: number;
  accentColor: string;
  chord?: GuitarChord;
  highlightIndex?: number;
  highlightSecondaryIndex?: number;
  highlightZone?: string;
}

export const GUITAR_STRING_YS = [0.24, 0.34, 0.44, 0.54, 0.64, 0.74];

export const DRUM_ZONE_COORDS: Record<DrumPadId, { x: number; y: number; color: string; label: string }> = {
  hihat: { x: 0.2, y: 0.36, color: '#38BDF8', label: 'Hi-Hat' },
  snare: { x: 0.34, y: 0.65, color: '#FB7185', label: 'Snare' },
  kick: { x: 0.5, y: 0.78, color: '#F59E0B', label: 'Kick' },
  tom: { x: 0.66, y: 0.64, color: '#A78BFA', label: 'Mid Tom' },
  crash: { x: 0.8, y: 0.36, color: '#34D399', label: 'Crash' },
};

const CHORD_FINGERS: Record<GuitarChord, number> = {
  Em: 0,
  G: 1,
  C: 2,
  D: 3,
  Am: 4,
  F: 5,
};

export function clamp01(v: number): number {
  return Math.max(0.04, Math.min(0.96, v));
}

export function computeScaledDelayMs(baseDelayMs: number, speed: DemoSpeed): number {
  if (baseDelayMs <= 0) return 0;
  return Math.round(baseDelayMs / speed);
}

export function clampStepIndex(index: number, totalSteps: number): number {
  if (totalSteps <= 0) return 0;
  return Math.max(0, Math.min(totalSteps - 1, index));
}

export function getHarpStringX(stringIdx: number, totalStrings = 12): number {
  const clamped = Math.max(0, Math.min(totalStrings - 1, stringIdx));
  return 0.12 + (clamped / (totalStrings - 1)) * 0.76;
}

export function getPianoKeyX(noteIdx: number, totalKeys = 8): number {
  const clamped = Math.max(0, Math.min(totalKeys - 1, noteIdx));
  return 0.1 + ((clamped + 0.5) / totalKeys) * 0.8;
}

export function getMarimbaBarX(barIdx: number, totalBars = 8): number {
  const clamped = Math.max(0, Math.min(totalBars - 1, barIdx));
  return 0.1 + ((clamped + 0.5) / totalBars) * 0.8;
}

export function getThereminNoteX(noteIdx: number, totalNotes = 8): number {
  const clamped = Math.max(0, Math.min(totalNotes - 1, noteIdx));
  return 0.3 + (clamped / (totalNotes - 1)) * 0.6;
}

export function getSitarFretX(noteIdx: number, totalNotes = 8): number {
  const clamped = Math.max(0, Math.min(totalNotes - 1, noteIdx));
  return 0.22 + ((clamped + 0.5) / totalNotes) * 0.7;
}

export function getHandpanPetalPos(petalIdx: number): { x: number; y: number } {
  if (petalIdx === 0) return { x: 0.5, y: 0.52 };
  const angle = ((petalIdx - 1) / 8) * Math.PI * 2 - Math.PI / 2;
  return {
    x: clamp01(0.5 + Math.cos(angle) * 0.18),
    y: clamp01(0.52 + Math.sin(angle) * 0.25),
  };
}

/**
 * Pure deterministic visual pose solver: given an instrument and a DemoAction,
 * computes exact normalized Left & Right Teacher Hand start/end positions,
 * finger counts, motion hints, and highlighted instrument target.
 */
export function computeDemoVisualPose(instrument: InstrumentId, action: DemoAction): DemoVisualPose {
  if (action.type === 'guitar-strum') {
    const fingers = CHORD_FINGERS[action.chord];
    const isDown = action.direction === 'down';
    return {
      left: {
        x: 0.14,
        y: 0.44,
        startX: 0.14,
        startY: 0.44,
        fingerCount: fingers,
        style: fingers === 0 ? 'fist' : fingers === 5 ? 'open' : 'point',
        active: true,
        motionHint: 'hold',
        badge: `${action.chord} (${fingers}f)`,
      },
      right: {
        x: 0.62,
        y: isDown ? 0.78 : 0.2,
        startX: 0.62,
        startY: isDown ? 0.2 : 0.78,
        fingerCount: 5,
        style: 'open',
        active: true,
        motionHint: isDown ? 'sweep-down' : 'sweep-up',
        badge: isDown ? 'Strum Down' : 'Strum Up',
      },
      targetX: 0.62,
      targetY: 0.49,
      accentColor: '#38BDF8',
      chord: action.chord,
    };
  }

  if (action.type === 'guitar-string') {
    const fingers = CHORD_FINGERS[action.chord];
    const sy = GUITAR_STRING_YS[Math.max(0, Math.min(5, action.stringIdx))];
    return {
      left: {
        x: 0.14,
        y: 0.44,
        startX: 0.14,
        startY: 0.44,
        fingerCount: fingers,
        style: fingers === 0 ? 'fist' : fingers === 5 ? 'open' : 'point',
        active: true,
        motionHint: 'hold',
        badge: `${action.chord} (${fingers}f)`,
      },
      right: {
        x: 0.62,
        y: clamp01(sy + 0.045),
        startX: 0.62,
        startY: clamp01(sy - 0.065),
        fingerCount: 1,
        style: 'point',
        active: true,
        motionHint: 'tap',
        badge: `Pluck Str ${6 - action.stringIdx}`,
      },
      targetX: 0.62,
      targetY: sy,
      accentColor: '#38BDF8',
      chord: action.chord,
      highlightIndex: action.stringIdx,
    };
  }

  if (action.type === 'tabla') {
    const isBayan = action.stroke === 'ghe' || action.stroke === 'ka';
    const isBoth = action.stroke === 'dha';
    const bend = action.bend ?? 0.35;
    const dayanOffset = action.stroke === 'tun' ? 0 : action.stroke === 'tin' ? 0.06 : 0.11;
    const bayanActive = isBayan || isBoth;
    const dayanActive = !isBayan || isBoth;
    return {
      left: {
        x: 0.33,
        y: bayanActive ? 0.56 : 0.38,
        startX: 0.33,
        startY: bayanActive ? 0.36 : 0.38,
        fingerCount: action.stroke === 'ka' ? 1 : 5,
        style: action.stroke === 'ka' ? 'fist' : bend > 0.55 ? 'spread' : 'open',
        active: bayanActive,
        motionHint: bayanActive ? 'tap' : 'hold',
        badge: bayanActive ? (action.stroke === 'ka' ? 'Muted Ka' : bend > 0.55 ? 'Glide Ghe' : 'Bass Ghe') : 'Rest',
      },
      right: {
        x: clamp01(0.68 + dayanOffset),
        y: dayanActive ? 0.56 : 0.38,
        startX: clamp01(0.68 + dayanOffset),
        startY: dayanActive ? 0.36 : 0.38,
        fingerCount: action.stroke === 'na' ? 1 : 3,
        style: action.stroke === 'na' ? 'point' : 'open',
        active: dayanActive,
        motionHint: dayanActive ? 'tap' : 'hold',
        badge: dayanActive ? action.stroke.toUpperCase() : 'Rest',
      },
      targetX: isBoth ? 0.5 : isBayan ? 0.33 : clamp01(0.68 + dayanOffset),
      targetY: 0.56,
      accentColor: isBayan ? '#F59E0B' : '#38BDF8',
      highlightZone: action.stroke,
    };
  }

  if (action.type === 'drum') {
    const zone = DRUM_ZONE_COORDS[action.pad];
    const useLeft = action.pad === 'hihat' || action.pad === 'snare';
    const useRight = action.pad === 'tom' || action.pad === 'crash' || action.pad === 'kick';
    return {
      left: {
        x: useLeft ? zone.x : 0.28,
        y: useLeft ? zone.y : 0.48,
        startX: useLeft ? zone.x : 0.28,
        startY: useLeft ? clamp01(zone.y - 0.16) : 0.48,
        fingerCount: 1,
        style: 'stick',
        active: useLeft,
        motionHint: useLeft ? 'sweep-down' : 'hold',
        badge: useLeft ? `Hit ${zone.label}` : 'Ready',
      },
      right: {
        x: useRight ? zone.x : 0.72,
        y: useRight ? zone.y : 0.48,
        startX: useRight ? zone.x : 0.72,
        startY: useRight ? clamp01(zone.y - 0.16) : 0.48,
        fingerCount: 1,
        style: 'stick',
        active: useRight,
        motionHint: useRight ? 'sweep-down' : 'hold',
        badge: useRight ? `Hit ${zone.label}` : 'Ready',
      },
      targetX: zone.x,
      targetY: zone.y,
      accentColor: zone.color,
      highlightZone: action.pad,
    };
  }

  if (action.type === 'piano') {
    const kx = getPianoKeyX(action.noteIdx);
    const useLeft = action.noteIdx < 4;
    return {
      left: {
        x: useLeft ? kx : 0.25,
        y: useLeft ? 0.67 : 0.46,
        startX: useLeft ? kx : 0.25,
        startY: useLeft ? 0.44 : 0.46,
        fingerCount: 1,
        style: 'point',
        active: useLeft,
        motionHint: useLeft ? 'tap' : 'hold',
        badge: useLeft ? 'Dip Key' : 'Hover',
      },
      right: {
        x: !useLeft ? kx : 0.75,
        y: !useLeft ? 0.67 : 0.46,
        startX: !useLeft ? kx : 0.75,
        startY: !useLeft ? 0.44 : 0.46,
        fingerCount: 1,
        style: 'point',
        active: !useLeft,
        motionHint: !useLeft ? 'tap' : 'hold',
        badge: !useLeft ? 'Dip Key' : 'Hover',
      },
      targetX: kx,
      targetY: 0.68,
      accentColor: '#A78BFA',
      highlightIndex: action.noteIdx,
    };
  }

  if (action.type === 'handpan') {
    const pos = getHandpanPetalPos(action.petalIdx);
    const useLeft = pos.x <= 0.5;
    return {
      left: {
        x: useLeft ? pos.x : 0.24,
        y: useLeft ? pos.y : 0.44,
        startX: useLeft ? pos.x : 0.24,
        startY: useLeft ? clamp01(pos.y - 0.14) : 0.44,
        fingerCount: 1,
        style: 'point',
        active: useLeft,
        motionHint: useLeft ? 'tap' : 'hold',
        badge: useLeft ? (action.petalIdx === 0 ? 'Tap Center Ding' : 'Tap Petal') : 'Ready',
      },
      right: {
        x: !useLeft ? pos.x : 0.76,
        y: !useLeft ? pos.y : 0.44,
        startX: !useLeft ? pos.x : 0.76,
        startY: !useLeft ? clamp01(pos.y - 0.14) : 0.44,
        fingerCount: 1,
        style: 'point',
        active: !useLeft,
        motionHint: !useLeft ? 'tap' : 'hold',
        badge: !useLeft ? 'Tap Petal' : 'Ready',
      },
      targetX: pos.x,
      targetY: pos.y,
      accentColor: '#34D399',
      highlightIndex: action.petalIdx,
    };
  }

  if (action.type === 'harp-gliss') {
    const sx = getHarpStringX(action.startIdx);
    const ex = getHarpStringX(action.endIdx);
    const goingRight = ex >= sx;
    return {
      left: {
        x: 0.16,
        y: 0.36,
        startX: 0.16,
        startY: 0.36,
        fingerCount: 5,
        style: 'open',
        active: false,
        motionHint: 'hold',
        badge: 'Shimmer Height',
      },
      right: {
        x: ex,
        y: 0.52,
        startX: sx,
        startY: 0.52,
        fingerCount: 5,
        style: 'open',
        active: true,
        motionHint: goingRight ? 'sweep-right' : 'sweep-left',
        badge: goingRight ? 'Sweep Right →' : '← Sweep Left',
      },
      targetX: (sx + ex) / 2,
      targetY: 0.52,
      accentColor: '#FBBF24',
      highlightIndex: action.endIdx,
    };
  }

  if (action.type === 'harp-string') {
    const sx = getHarpStringX(action.stringIdx);
    const useLeft = action.stringIdx < 5;
    return {
      left: {
        x: useLeft ? clamp01(sx + 0.04) : 0.18,
        y: 0.54,
        startX: useLeft ? clamp01(sx - 0.05) : 0.18,
        startY: 0.54,
        fingerCount: 1,
        style: 'point',
        active: useLeft,
        motionHint: useLeft ? 'sweep-right' : 'hold',
        badge: useLeft ? 'Pluck Bass' : 'Ready',
      },
      right: {
        x: !useLeft ? clamp01(sx + 0.04) : 0.78,
        y: 0.5,
        startX: !useLeft ? clamp01(sx - 0.05) : 0.78,
        startY: 0.5,
        fingerCount: 1,
        style: 'point',
        active: !useLeft,
        motionHint: !useLeft ? 'sweep-right' : 'hold',
        badge: !useLeft ? 'Pluck String' : 'Ready',
      },
      targetX: sx,
      targetY: 0.52,
      accentColor: '#FBBF24',
      highlightIndex: action.stringIdx,
    };
  }

  if (action.type === 'marimba') {
    const bx = getMarimbaBarX(action.barIdx);
    const isBoth = action.hand === 'both' && action.secondBarIdx !== undefined;
    const secondX = isBoth ? getMarimbaBarX(action.secondBarIdx!) : bx;
    const useLeft = isBoth || action.hand === 'left' || (!action.hand && action.barIdx < 4);
    const useRight = isBoth || action.hand === 'right' || (!action.hand && action.barIdx >= 4);
    const lx = isBoth ? Math.min(bx, secondX) : useLeft ? bx : 0.26;
    const rx = isBoth ? Math.max(bx, secondX) : useRight ? bx : 0.74;
    return {
      left: {
        x: lx,
        y: useLeft ? 0.62 : 0.42,
        startX: lx,
        startY: useLeft ? 0.4 : 0.42,
        fingerCount: 1,
        style: 'mallet',
        active: useLeft,
        motionHint: useLeft ? 'sweep-down' : 'hold',
        badge: useLeft ? 'Bounce Left Mallet' : 'Ready',
      },
      right: {
        x: rx,
        y: useRight ? 0.62 : 0.42,
        startX: rx,
        startY: useRight ? 0.4 : 0.42,
        fingerCount: 1,
        style: 'mallet',
        active: useRight,
        motionHint: useRight ? 'sweep-down' : 'hold',
        badge: useRight ? 'Bounce Right Mallet' : 'Ready',
      },
      targetX: bx,
      targetY: 0.62,
      accentColor: '#F97316',
      highlightIndex: action.barIdx,
      highlightSecondaryIndex: action.secondBarIdx,
    };
  }

  if (action.type === 'theremin') {
    const nx = getThereminNoteX(action.noteIdx);
    const leftY = clamp01(0.76 - action.expression * 0.48);
    return {
      left: {
        x: 0.16,
        y: leftY,
        startX: 0.16,
        startY: clamp01(leftY + 0.12),
        fingerCount: 5,
        style: 'open',
        active: true,
        motionHint: 'lift',
        badge: `Swell ${Math.round(action.expression * 100)}%`,
      },
      right: {
        x: nx,
        y: 0.48,
        startX: clamp01(nx - 0.08),
        startY: 0.48,
        fingerCount: 1,
        style: 'point',
        active: true,
        motionHint: 'glide',
        badge: 'Glide Pitch',
      },
      targetX: nx,
      targetY: 0.48,
      accentColor: '#22D3EE',
      highlightIndex: action.noteIdx,
    };
  }

  if (action.type === 'sitar-drone') {
    return {
      left: {
        x: 0.14,
        y: 0.72,
        startX: 0.14,
        startY: 0.56,
        fingerCount: 5,
        style: 'open',
        active: true,
        motionHint: 'tap',
        badge: 'Tanpura Drone',
      },
      right: {
        x: 0.56,
        y: 0.42,
        startX: 0.56,
        startY: 0.42,
        fingerCount: 1,
        style: 'point',
        active: false,
        motionHint: 'hold',
        badge: 'Ready over Frets',
      },
      targetX: 0.14,
      targetY: 0.72,
      accentColor: '#F59E0B',
      highlightZone: 'drone',
    };
  }

  // Default: sitar note pluck + optional left-hand meend lift
  const sx = getSitarFretX(action.noteIdx);
  const bend = action.bend ?? 0.15;
  const leftY = clamp01(0.68 - bend * 0.4);
  return {
    left: {
      x: 0.14,
      y: leftY,
      startX: 0.14,
      startY: clamp01(leftY + (bend > 0.3 ? 0.14 : 0)),
      fingerCount: bend > 0.35 ? 5 : 2,
      style: bend > 0.35 ? 'spread' : 'open',
      active: bend > 0.3,
      motionHint: bend > 0.3 ? 'lift' : 'hold',
      badge: bend > 0.3 ? 'Lift for Meend Bend' : 'Steady Drone',
    },
    right: {
      x: sx,
      y: 0.56,
      startX: sx,
      startY: 0.4,
      fingerCount: 1,
      style: 'point',
      active: true,
      motionHint: 'tap',
      badge: 'Pluck Fret',
    },
    targetX: sx,
    targetY: 0.56,
    accentColor: '#E879F9',
    highlightIndex: action.noteIdx,
  };
}

export function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

/** Smoothly interpolates Teacher Hand position along its step trajectory at progress t in [0..1] */
export function sampleHandAlongTrajectory(hand: TeacherHandTarget, progress: number): { x: number; y: number } {
  const e = easeOutCubic(progress);
  return {
    x: clamp01(hand.startX + (hand.x - hand.startX) * e),
    y: clamp01(hand.startY + (hand.y - hand.startY) * e),
  };
}
