import { AnimatePresence, motion } from 'motion/react';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Disc,
  Eye,
  EyeOff,
  FileMusic,
  Hand,
  Image as ImageIcon,
  Play,
  Smile,
  Sparkles,
  Square,
  Timer,
  UserCheck,
  Volume2,
  Wand2,
} from 'lucide-react';
import { GlassSlider } from '../components/GlassSlider';
import {
  GUITAR_CHORDS,
  HANDPAN_NOTES,
  HARP_NOTES,
  INSTRUMENTS,
  INSTRUMENT_LIST,
  MARIMBA_NOTES,
  PIANO_NOTES,
  SITAR_NOTES,
  THEREMIN_NOTES,
} from '../data/instruments';
import { DemoStep, SAMPLE_DEMOS, SampleMusicDemo } from '../data/sampleDemos';
import { audioEngine } from '../engine/audioEngine';
import {
  TrackedObjectTip,
  TrackingMode,
  objectStickTracker,
} from '../engine/objectStickTracker';
import { SegmenterStatus, selfieSegmenter } from '../engine/selfieSegmenter';
import {
  FloatingEmojiParticle,
  FunnyBoyMood,
  INSTRUMENT_BACKDROPS,
  StageBackgroundMode,
  drawFunnyBoyBackdrop,
  drawInstrumentStageBackdrop,
  preloadStageBackdrops,
  spawnFunnyEmojiBurst,
} from '../engine/stageBackdrops';
import { drawTeacherHand } from '../engine/teacherHandRenderer';
import { formatDuration } from '../storage/musicStorage';
import {
  DrumPadId,
  GuitarChord,
  HandOSState,
  InstrumentId,
  TablaStroke,
  TrackedHand,
  VisualizerMode,
} from '../types/bandlab';
import {
  DEFAULT_DEMO_SPEED,
  DEMO_SPEED_OPTIONS,
  DemoSpeed,
  DemoVisualPose,
  computeDemoVisualPose,
  computeScaledDelayMs,
  getHarpStringX,
  getMarimbaBarX,
  getSitarFretX,
  getThereminNoteX,
} from '../utils/demoEngine';

interface LiveStageViewProps {
  instrumentId: InstrumentId;
  onChangeInstrument: (id: InstrumentId) => void;
  autoRecord: boolean;
  isRecording: boolean;
  recordingSeconds: number;
  onStartRecording: () => void;
  onStopRecording: () => void;
  masterVolume: number;
  onVolumeChange: (val: number) => void;
  handOS: HandOSState;
  handsRef: React.MutableRefObject<TrackedHand[]>;
  videoRef: React.RefObject<HTMLVideoElement | null>;
  onStartCamera: () => Promise<boolean>;
  onOpenFiles: () => void;
}

interface RippleEffect {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
  label?: string;
}

interface TrailPoint {
  x: number;
  y: number;
  color: string;
  life: number;
}

const HAND_CONNECTIONS: Array<[number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

const CHORD_ORDER: GuitarChord[] = ['Em', 'G', 'C', 'D', 'Am', 'F'];

const DRUM_ZONES: Array<{ id: DrumPadId; label: string; x: number; y: number; r: number; color: string }> = [
  { id: 'hihat', label: 'Hi-Hat', x: 0.2, y: 0.36, r: 0.1, color: '#38BDF8' },
  { id: 'snare', label: 'Snare', x: 0.34, y: 0.65, r: 0.115, color: '#FB7185' },
  { id: 'kick', label: 'Kick', x: 0.5, y: 0.78, r: 0.125, color: '#F59E0B' },
  { id: 'tom', label: 'Mid Tom', x: 0.66, y: 0.64, r: 0.115, color: '#A78BFA' },
  { id: 'crash', label: 'Crash', x: 0.8, y: 0.36, r: 0.105, color: '#34D399' },
];

const STRING_YS = [0.24, 0.34, 0.44, 0.54, 0.64, 0.74];

export function LiveStageView({
  instrumentId,
  onChangeInstrument,
  autoRecord,
  isRecording,
  recordingSeconds,
  onStartRecording,
  onStopRecording,
  masterVolume,
  onVolumeChange,
  handOS,
  handsRef,
  videoRef,
  onStartCamera,
  onOpenFiles,
}: LiveStageViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [visualizerMode, setVisualizerMode] = useState<VisualizerMode>('neon-waves');
  const [showSkeleton, setShowSkeleton] = useState(true);
  const [sensitivity, setSensitivity] = useState(7); // 1..10
  const [activeChord, setActiveChord] = useState<GuitarChord>('Em');
  const [metronomeOn, setMetronomeOn] = useState(false);
  const [bpm, setBpm] = useState(104);
  const [lastTriggeredNote, setLastTriggeredNote] = useState<string>('Ready to play');
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [trackingMode, setTrackingMode] = useState<TrackingMode>('both');
  const [pickingObjectColor, setPickingObjectColor] = useState(false);
  const [lockedColorHex, setLockedColorHex] = useState<string | null>(() =>
    objectStickTracker.getColorTarget()?.hex ?? null
  );
  const [backgroundMode, setBackgroundMode] = useState<StageBackgroundMode>('real');
  const [funnyBoyMood, setFunnyBoyMood] = useState<FunnyBoyMood>('cheeky');
  const [keepRealFace, setKeepRealFace] = useState(true);
  const [segStatus, setSegStatus] = useState<SegmenterStatus>(() => selfieSegmenter.getStatus());
  const [playingDemoId, setPlayingDemoId] = useState<string | null>(null);
  const [stageDemoSpeed, setStageDemoSpeed] = useState<DemoSpeed>(DEFAULT_DEMO_SPEED);
  const [activeDemoCue, setActiveDemoCue] = useState<{
    label: string;
    handCue: string;
    leftCue: string;
    rightCue: string;
  } | null>(null);
  const [audioState, setAudioState] = useState<'uninitialized' | 'suspended' | 'running'>(() =>
    audioEngine.getAudioState()
  );

  // High-frequency refs for 60fps canvas engine
  const instrumentRef = useRef(instrumentId);
  const chordRef = useRef(activeChord);
  const sensitivityRef = useRef(sensitivity);
  const visualizerRef = useRef(visualizerMode);
  const skeletonRef = useRef(showSkeleton);
  const trackingModeRef = useRef<TrackingMode>(trackingMode);
  const pickingColorRef = useRef(pickingObjectColor);
  const backgroundModeRef = useRef<StageBackgroundMode>(backgroundMode);
  const funnyBoyMoodRef = useRef<FunnyBoyMood>(funnyBoyMood);
  const keepRealFaceRef = useRef<boolean>(keepRealFace);
  const emojiParticlesRef = useRef<FloatingEmojiParticle[]>([]);
  const ripplesRef = useRef<RippleEffect[]>([]);
  const trailsRef = useRef<TrailPoint[]>([]);
  const stringVibrationRef = useRef<number[]>(new Array(12).fill(0));
  const keyFlashRef = useRef<number[]>(new Array(12).fill(0));
  const thereminFieldRef = useRef<{ x: number; y: number; active: number }>({
    x: 0.6,
    y: 0.48,
    active: 0,
  });
  const sitarDroneGlowRef = useRef<number>(0);
  const demoPoseRef = useRef<{
    pose: DemoVisualPose;
    startedAt: number;
    durationMs: number;
  } | null>(null);
  const zoneCooldownRef = useRef<Map<string, number>>(new Map());
  const prevTipXRef = useRef<Map<string, number>>(new Map());
  const prevTipYRef = useRef<Map<string, number>>(new Map());
  const prevZoneRef = useRef<Map<string, string | null>>(new Map());
  const pointerDownRef = useRef(false);
  const lastPointerZoneRef = useRef<string | null>(null);
  const autoRecordFiredRef = useRef(false);
  const demoTimersRef = useRef<number[]>([]);

  useEffect(() => {
    preloadStageBackdrops();
    return selfieSegmenter.onStatusChange(setSegStatus);
  }, []);

  useEffect(() => {
    backgroundModeRef.current = backgroundMode;
    if (backgroundMode !== 'real' && keepRealFace) {
      void selfieSegmenter.initialize();
    }
  }, [backgroundMode, keepRealFace]);

  useEffect(() => {
    funnyBoyMoodRef.current = funnyBoyMood;
  }, [funnyBoyMood]);

  useEffect(() => {
    keepRealFaceRef.current = keepRealFace;
  }, [keepRealFace]);

  useEffect(() => {
    trackingModeRef.current = trackingMode;
  }, [trackingMode]);

  useEffect(() => {
    pickingColorRef.current = pickingObjectColor;
  }, [pickingObjectColor]);

  const stopStageDemo = useCallback(() => {
    demoTimersRef.current.forEach((id) => window.clearTimeout(id));
    demoTimersRef.current = [];
    demoPoseRef.current = null;
    setPlayingDemoId(null);
    setActiveDemoCue(null);
  }, []);

  useEffect(() => {
    return () => {
      demoTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  useEffect(() => {
    return audioEngine.onStateChange(setAudioState);
  }, []);

  useEffect(() => {
    instrumentRef.current = instrumentId;
    stopStageDemo();
  }, [instrumentId, stopStageDemo]);

  useEffect(() => {
    chordRef.current = activeChord;
  }, [activeChord]);

  useEffect(() => {
    sensitivityRef.current = sensitivity;
  }, [sensitivity]);

  useEffect(() => {
    visualizerRef.current = visualizerMode;
  }, [visualizerMode]);

  useEffect(() => {
    skeletonRef.current = showSkeleton;
  }, [showSkeleton]);

  // Auto-arm recording if user selected "Yes, Record" in Step 3
  useEffect(() => {
    if (autoRecord && !isRecording && !autoRecordFiredRef.current) {
      autoRecordFiredRef.current = true;
      onStartRecording();
    }
  }, [autoRecord, isRecording, onStartRecording]);

  // Metronome scheduler
  useEffect(() => {
    if (!metronomeOn) return;
    let beat = 0;
    const ms = Math.max(250, Math.round(60000 / bpm));
    audioEngine.playMetronomeClick(true);
    const id = window.setInterval(() => {
      beat = (beat + 1) % 4;
      audioEngine.playMetronomeClick(beat === 0);
    }, ms);
    return () => window.clearInterval(id);
  }, [metronomeOn, bpm]);

  const spawnRipple = useCallback((x: number, y: number, color: string, label?: string, maxRadius = 110) => {
    ripplesRef.current.push({
      x,
      y,
      radius: 10,
      maxRadius,
      color,
      alpha: 0.95,
      label,
    });
    if (backgroundModeRef.current === 'funny-boy') {
      spawnFunnyEmojiBurst(emojiParticlesRef.current, x, y, funnyBoyMoodRef.current);
    }
    if (label) {
      setLastTriggeredNote(label);
    }
  }, []);

  const canTrigger = useCallback((zoneKey: string, cooldownMs: number): boolean => {
    const now = performance.now();
    const last = zoneCooldownRef.current.get(zoneKey) ?? 0;
    if (now - last < cooldownMs) return false;
    zoneCooldownRef.current.set(zoneKey, now);
    return true;
  }, []);

  // Trigger instrument hit by zone/index (shared by hand gestures, mouse clicks, and keyboard)
  const triggerGuitarString = useCallback(
    (stringIdx: number, velocity = 0.85, normX = 0.65) => {
      audioEngine.playGuitarString(stringIdx, chordRef.current, velocity);
      stringVibrationRef.current[stringIdx] = Math.min(1, 0.55 + velocity * 0.55);
      spawnRipple(
        normX,
        STRING_YS[stringIdx],
        stringIdx % 2 === 0 ? '#38BDF8' : '#F59E0B',
        `${chordRef.current} · Str ${6 - stringIdx}`,
        85
      );
    },
    [spawnRipple]
  );

  const triggerTabla = useCallback(
    (stroke: TablaStroke, velocity = 0.85, bend = 0.35, normX?: number, normY?: number) => {
      audioEngine.playTablaStroke(stroke, velocity, bend);
      const isBayan = stroke === 'ghe' || stroke === 'ka';
      const x = normX ?? (isBayan ? 0.33 : stroke === 'dha' ? 0.5 : 0.68);
      const y = normY ?? 0.56;
      const color = isBayan ? '#F59E0B' : stroke === 'dha' ? '#FB7185' : '#38BDF8';
      spawnRipple(x, y, color, stroke.toUpperCase(), 130);
    },
    [spawnRipple]
  );

  const triggerDrum = useCallback(
    (pad: DrumPadId, velocity = 0.88) => {
      audioEngine.playDrumPad(pad, velocity);
      const zone = DRUM_ZONES.find((z) => z.id === pad);
      if (zone) {
        spawnRipple(zone.x, zone.y, zone.color, zone.label, 140);
      }
    },
    [spawnRipple]
  );

  const triggerPiano = useCallback(
    (idx: number, velocity = 0.85) => {
      audioEngine.playPianoNote(idx, velocity);
      keyFlashRef.current[idx] = 1;
      const x = 0.1 + (idx + 0.5) * (0.8 / PIANO_NOTES.length);
      spawnRipple(x, 0.68, '#A78BFA', PIANO_NOTES[idx].note, 95);
    },
    [spawnRipple]
  );

  const triggerHandpan = useCallback(
    (petalIdx: number, velocity = 0.85, x = 0.5, y = 0.52) => {
      audioEngine.playHandpanNote(petalIdx, velocity);
      keyFlashRef.current[petalIdx] = 1;
      spawnRipple(x, y, '#34D399', HANDPAN_NOTES[petalIdx].label, 125);
    },
    [spawnRipple]
  );

  const triggerHarpString = useCallback(
    (stringIdx: number, velocity = 0.84, shimmer = 0.45, normY = 0.5) => {
      const clamped = Math.max(0, Math.min(HARP_NOTES.length - 1, stringIdx));
      audioEngine.playHarpString(clamped, velocity, shimmer);
      stringVibrationRef.current[clamped] = Math.min(1, 0.6 + velocity * 0.45);
      const sx = getHarpStringX(clamped);
      spawnRipple(sx, normY, '#FBBF24', `Harp · ${HARP_NOTES[clamped].note}`, 90);
    },
    [spawnRipple]
  );

  const triggerMarimba = useCallback(
    (barIdx: number, velocity = 0.88) => {
      const clamped = Math.max(0, Math.min(MARIMBA_NOTES.length - 1, barIdx));
      audioEngine.playMarimbaBar(clamped, velocity);
      keyFlashRef.current[clamped] = 1;
      const bx = getMarimbaBarX(clamped);
      spawnRipple(bx, 0.62, '#F97316', `Marimba · ${MARIMBA_NOTES[clamped].note}`, 105);
    },
    [spawnRipple]
  );

  const triggerTheremin = useCallback(
    (noteIdx: number, expression = 0.82, normX?: number, normY?: number) => {
      const clamped = Math.max(0, Math.min(THEREMIN_NOTES.length - 1, noteIdx));
      audioEngine.playThereminNote(clamped, expression, 0.72);
      keyFlashRef.current[clamped] = 1;
      const tx = normX ?? getThereminNoteX(clamped);
      const ty = normY ?? 0.48;
      thereminFieldRef.current = { x: tx, y: ty, active: 1 };
      spawnRipple(tx, ty, '#22D3EE', `Theremin · ${THEREMIN_NOTES[clamped].note}`, 115);
    },
    [spawnRipple]
  );

  const triggerSitar = useCallback(
    (noteIdx: number, bend = 0.2, velocity = 0.86) => {
      const clamped = Math.max(0, Math.min(SITAR_NOTES.length - 1, noteIdx));
      audioEngine.playSitarNote(clamped, bend, velocity);
      keyFlashRef.current[clamped] = 1;
      const fx = getSitarFretX(clamped);
      const bendLabel = bend > 0.4 ? ' (Meend)' : '';
      spawnRipple(fx, 0.56, '#E879F9', `Sitar · ${SITAR_NOTES[clamped].note}${bendLabel}`, 105);
    },
    [spawnRipple]
  );

  const triggerSitarDrone = useCallback(
    (velocity = 0.78) => {
      audioEngine.playSitarDrone(velocity);
      sitarDroneGlowRef.current = 1;
      spawnRipple(0.14, 0.72, '#F59E0B', 'Tanpura Drone (Sa–Pa)', 135);
    },
    [spawnRipple]
  );

  // Keyboard fallback playability for every instrument
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const key = e.key.toLowerCase();
      const inst = instrumentRef.current;

      if (inst === 'guitar') {
        const chordKeys: Record<string, GuitarChord> = {
          q: 'Em',
          w: 'G',
          e: 'C',
          r: 'D',
          t: 'Am',
          y: 'F',
        };
        if (chordKeys[key]) {
          setActiveChord(chordKeys[key]);
          setLastTriggeredNote(`Chord ${chordKeys[key]}`);
          return;
        }
        if (key === ' ') {
          e.preventDefault();
          audioEngine.strumGuitarChord(chordRef.current, 'down', 0.88);
          for (let i = 0; i < 6; i++) stringVibrationRef.current[i] = 1;
          spawnRipple(0.64, 0.5, '#38BDF8', `${chordRef.current} Strum`, 150);
          return;
        }
        const num = Number(key);
        if (num >= 1 && num <= 6) {
          triggerGuitarString(num - 1, 0.86);
        }
      } else if (inst === 'tabla') {
        if (key === 'a') triggerTabla('ghe', 0.9, 0.45);
        else if (key === 's') triggerTabla('ka', 0.85, 0.1);
        else if (key === 'd') triggerTabla('dha', 0.92, 0.5);
        else if (key === 'j') triggerTabla('na', 0.88, 0);
        else if (key === 'k') triggerTabla('tin', 0.85, 0);
        else if (key === 'l') triggerTabla('tun', 0.88, 0);
      } else if (inst === 'drums') {
        if (key === 'a') triggerDrum('hihat', 0.85);
        else if (key === 's') triggerDrum('snare', 0.92);
        else if (key === 'd' || key === ' ') {
          if (key === ' ') e.preventDefault();
          triggerDrum('kick', 0.95);
        } else if (key === 'f') triggerDrum('tom', 0.88);
        else if (key === 'g') triggerDrum('crash', 0.86);
      } else if (inst === 'piano') {
        const idx = PIANO_NOTES.findIndex((p) => p.key.toLowerCase() === key);
        if (idx >= 0) triggerPiano(idx, 0.86);
      } else if (inst === 'handpan') {
        if (key === ' ') {
          e.preventDefault();
          triggerHandpan(0, 0.9, 0.5, 0.52);
        } else {
          const num = Number(key);
          if (num >= 1 && num <= 8) {
            const angle = ((num - 1) / 8) * Math.PI * 2 - Math.PI / 2;
            triggerHandpan(num, 0.86, 0.5 + Math.cos(angle) * 0.2, 0.52 + Math.sin(angle) * 0.28);
          }
        }
      } else if (inst === 'harp') {
        if (key === ' ') {
          e.preventDefault();
          audioEngine.strumHarpGlissando(0, 11, 0.84, 75);
          for (let i = 0; i < 12; i++) stringVibrationRef.current[i] = 0.95;
          spawnRipple(0.5, 0.5, '#FBBF24', 'Golden Glissando', 150);
        } else {
          const idx = HARP_NOTES.findIndex((h) => h.key === key);
          if (idx >= 0) triggerHarpString(idx, 0.86, 0.55);
        }
      } else if (inst === 'marimba') {
        const idx = MARIMBA_NOTES.findIndex((m) => m.key.toLowerCase() === key);
        if (idx >= 0) triggerMarimba(idx, 0.88);
      } else if (inst === 'theremin') {
        const idx = THEREMIN_NOTES.findIndex((t) => t.key.toLowerCase() === key);
        if (idx >= 0) triggerTheremin(idx, 0.85);
      } else if (inst === 'sitar') {
        if (key === ' ') {
          e.preventDefault();
          triggerSitarDrone(0.8);
        } else {
          const idx = SITAR_NOTES.findIndex((s) => s.key.toLowerCase() === key);
          if (idx >= 0) triggerSitar(idx, 0.22, 0.88);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    spawnRipple,
    triggerDrum,
    triggerGuitarString,
    triggerHandpan,
    triggerHarpString,
    triggerMarimba,
    triggerPiano,
    triggerSitar,
    triggerSitarDrone,
    triggerTabla,
    triggerTheremin,
  ]);

  // Direct Canvas Click & Drag Interaction (also playable without camera!)
  const playAtNormalizedPoint = (nx: number, ny: number, isDrag: boolean) => {
    void audioEngine.unlock();
    const inst = instrumentRef.current;

    if (inst === 'guitar') {
      let closestIdx = 0;
      let minDist = Infinity;
      STRING_YS.forEach((sy, idx) => {
        const d = Math.abs(ny - sy);
        if (d < minDist) {
          minDist = d;
          closestIdx = idx;
        }
      });
      const zKey = `g_${closestIdx}`;
      if (isDrag && lastPointerZoneRef.current === zKey) return;
      lastPointerZoneRef.current = zKey;
      triggerGuitarString(closestIdx, 0.88, nx);
    } else if (inst === 'tabla') {
      const dBayan = Math.hypot(nx - 0.33, (ny - 0.56) * 0.65);
      const dDayan = Math.hypot(nx - 0.68, (ny - 0.56) * 0.65);
      const zone = dBayan < dDayan ? (ny < 0.5 ? 'ka' : 'ghe') : dDayan < 0.055 ? 'tun' : dDayan < 0.11 ? 'tin' : 'na';
      if (isDrag && lastPointerZoneRef.current === zone) return;
      lastPointerZoneRef.current = zone;
      if (dBayan < dDayan) {
        triggerTabla(ny < 0.5 ? 'ka' : 'ghe', 0.9, Math.max(0.1, Math.min(1, 1 - ny)), nx, ny);
      } else {
        const stroke: TablaStroke = dDayan < 0.055 ? 'tun' : dDayan < 0.11 ? 'tin' : 'na';
        triggerTabla(stroke, 0.88, 0, nx, ny);
      }
    } else if (inst === 'drums') {
      let best = DRUM_ZONES[0];
      let bestDist = Infinity;
      for (const z of DRUM_ZONES) {
        const d = Math.hypot(nx - z.x, ny - z.y);
        if (d < bestDist) {
          bestDist = d;
          best = z;
        }
      }
      if (isDrag && lastPointerZoneRef.current === best.id) return;
      lastPointerZoneRef.current = best.id;
      triggerDrum(best.id, 0.92);
    } else if (inst === 'piano') {
      const idx = Math.floor(((nx - 0.1) / 0.8) * PIANO_NOTES.length);
      if (idx >= 0 && idx < PIANO_NOTES.length) {
        const zKey = `p_${idx}`;
        if (isDrag && lastPointerZoneRef.current === zKey) return;
        lastPointerZoneRef.current = zKey;
        triggerPiano(idx, 0.88);
      }
    } else if (inst === 'handpan') {
      const distCenter = Math.hypot(nx - 0.5, (ny - 0.52) * 0.72);
      if (distCenter < 0.085) {
        if (isDrag && lastPointerZoneRef.current === 'hp_0') return;
        lastPointerZoneRef.current = 'hp_0';
        triggerHandpan(0, 0.92, 0.5, 0.52);
      } else {
        const angle = Math.atan2((ny - 0.52) * 0.72, nx - 0.5) + Math.PI / 2;
        const normAngle = (angle + Math.PI * 2) % (Math.PI * 2);
        const petal = (Math.round((normAngle / (Math.PI * 2)) * 8) % 8) + 1;
        const zKey = `hp_${petal}`;
        if (isDrag && lastPointerZoneRef.current === zKey) return;
        lastPointerZoneRef.current = zKey;
        triggerHandpan(petal, 0.88, nx, ny);
      }
    } else if (inst === 'harp') {
      const idx = Math.max(
        0,
        Math.min(HARP_NOTES.length - 1, Math.round(((nx - 0.12) / 0.76) * (HARP_NOTES.length - 1)))
      );
      const zKey = `harp_${idx}`;
      if (isDrag && lastPointerZoneRef.current === zKey) return;
      lastPointerZoneRef.current = zKey;
      triggerHarpString(idx, 0.86, Math.max(0.2, 1 - ny), ny);
    } else if (inst === 'marimba') {
      const idx = Math.floor(((nx - 0.1) / 0.8) * MARIMBA_NOTES.length);
      if (idx >= 0 && idx < MARIMBA_NOTES.length) {
        const zKey = `m_${idx}`;
        if (isDrag && lastPointerZoneRef.current === zKey) return;
        lastPointerZoneRef.current = zKey;
        triggerMarimba(idx, 0.9);
      }
    } else if (inst === 'theremin') {
      const clampedRatio = Math.max(0, Math.min(1, (nx - 0.28) / 0.62));
      const idx = Math.round(clampedRatio * (THEREMIN_NOTES.length - 1));
      const zKey = `th_${idx}`;
      if (isDrag && lastPointerZoneRef.current === zKey) return;
      lastPointerZoneRef.current = zKey;
      const expr = Math.max(0.35, Math.min(1, 1.05 - ny));
      triggerTheremin(idx, expr, nx, ny);
    } else if (inst === 'sitar') {
      if (nx < 0.22 && ny > 0.52) {
        if (isDrag && lastPointerZoneRef.current === 'sitar_drone') return;
        lastPointerZoneRef.current = 'sitar_drone';
        triggerSitarDrone(0.8);
      } else {
        const idx = Math.floor(((nx - 0.22) / 0.7) * SITAR_NOTES.length);
        if (idx >= 0 && idx < SITAR_NOTES.length) {
          const zKey = `s_${idx}`;
          if (isDrag && lastPointerZoneRef.current === zKey) return;
          lastPointerZoneRef.current = zKey;
          const bend = Math.max(0, Math.min(0.9, (0.65 - ny) * 1.4));
          triggerSitar(idx, bend, 0.88);
        }
      }
    }
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height);

    // Tap-to-Lock Pen / Stick / Object Color directly from the live webcam feed
    if (pickingColorRef.current && videoRef.current) {
      const sampled = objectStickTracker.sampleColorAt(videoRef.current, nx, ny);
      if (sampled) {
        setLockedColorHex(sampled.hex);
        setPickingObjectColor(false);
        setLastTriggeredNote(`Locked Pen/Stick (${sampled.hex})`);
        audioEngine.playUiTick('confirm');
        spawnRipple(nx, ny, '#F59E0B', 'Stick Locked', 95);
      }
      return;
    }

    pointerDownRef.current = true;
    lastPointerZoneRef.current = null;
    playAtNormalizedPoint(nx, ny, false);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!pointerDownRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height);
    playAtNormalizedPoint(nx, ny, true);
  };

  const handleCanvasPointerUp = () => {
    pointerDownRef.current = false;
    lastPointerZoneRef.current = null;
  };

  // Main 60FPS Stereo Neon Visualizer + Hand Gesture Instrument Physics Loop
  useEffect(() => {
    let rafId = 0;
    let phase = 0;

    const renderFrame = () => {
      const canvas = canvasRef.current;
      if (!canvas) {
        rafId = requestAnimationFrame(renderFrame);
        return;
      }

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const targetW = Math.max(320, Math.floor(rect.width * dpr));
      const targetH = Math.max(200, Math.floor(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafId = requestAnimationFrame(renderFrame);
        return;
      }

      const w = canvas.width;
      const h = canvas.height;
      phase += 0.04;

      const spectrum = audioEngine.getStereoSpectrum();
      const hands = handsRef.current;
      const inst = instrumentRef.current;
      const sens = sensitivityRef.current;
      const strikeVelocityMin = Math.max(0.14, 0.72 - sens * 0.055);
      const visMode = visualizerRef.current;

      // 1. Base Backdrop & Virtual Stage / Funny Boy Emoji Layer
      ctx.fillStyle = '#091016';
      ctx.fillRect(0, 0, w, h);

      const bgMode = backgroundModeRef.current;
      const keepFace = keepRealFaceRef.current;
      const video = videoRef.current;
      const hasLiveVideo = Boolean(video && video.readyState >= 2 && video.videoWidth > 0);

      const drawMirroredVideo = (alpha: number) => {
        if (!video || !hasLiveVideo) return;
        ctx.save();
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
        ctx.globalAlpha = alpha;
        const vRatio = video.videoWidth / video.videoHeight;
        const cRatio = w / h;
        let dw = w;
        let dh = h;
        let dx = 0;
        let dy = 0;
        if (vRatio > cRatio) {
          dw = h * vRatio;
          dx = (w - dw) / 2;
        } else {
          dh = w / vRatio;
          dy = (h - dh) / 2;
        }
        ctx.drawImage(video, dx, dy, dw, dh);
        ctx.restore();
      };

      if (bgMode === 'real') {
        drawMirroredVideo(visMode === 'clean-glass' ? 0.68 : 0.48);
      } else {
        if (bgMode === 'instrument-stage') {
          drawInstrumentStageBackdrop(
            ctx,
            inst,
            w,
            h,
            spectrum.bassEnergy,
            spectrum.trebleEnergy,
            phase
          );
        } else {
          drawFunnyBoyBackdrop(
            ctx,
            w,
            h,
            spectrum.bassEnergy,
            spectrum.midEnergy,
            phase,
            dpr,
            funnyBoyMoodRef.current,
            keepFace,
            emojiParticlesRef.current
          );
        }

        // Composite the user's REAL FACE & HANDS cleanly on top using MediaPipe Selfie Segmentation
        if (keepFace && hasLiveVideo && video) {
          const personCutout = selfieSegmenter.getPersonCutout(video, performance.now(), w, h);
          if (personCutout) {
            ctx.save();
            ctx.globalAlpha = 0.96;
            ctx.drawImage(personCutout, 0, 0, w, h);
            ctx.restore();
          } else {
            // Soft preview blend while AI cutout model finishes loading (~1s)
            drawMirroredVideo(0.4);
          }
        }
      }

      // 3. Stereo & Neon Color Background Visualization synced to Web Audio L/R channels & gestures
      if (visMode !== 'clean-glass') {
        const bgAtten = bgMode === 'real' ? 1 : 0.62;
        const leftGlow = (0.16 + spectrum.leftEnergy * 0.48) * bgAtten;
        const rightGlow = (0.16 + spectrum.rightEnergy * 0.48) * bgAtten;

        // Left Stereo Cyan/Indigo Field
        const gradL = ctx.createRadialGradient(
          w * 0.22,
          h * 0.5,
          w * 0.04,
          w * 0.22,
          h * 0.5,
          w * (0.42 + spectrum.bassEnergy * 0.22)
        );
        gradL.addColorStop(0, `rgba(56, 189, 248, ${leftGlow})`);
        gradL.addColorStop(0.55, `rgba(99, 102, 241, ${leftGlow * 0.45})`);
        gradL.addColorStop(1, 'rgba(9, 16, 22, 0)');
        ctx.fillStyle = gradL;
        ctx.fillRect(0, 0, w, h);

        // Right Stereo Amber/Rose Field
        const gradR = ctx.createRadialGradient(
          w * 0.78,
          h * 0.5,
          w * 0.04,
          w * 0.78,
          h * 0.5,
          w * (0.42 + spectrum.midEnergy * 0.22)
        );
        gradR.addColorStop(0, `rgba(251, 113, 133, ${rightGlow})`);
        gradR.addColorStop(0.55, `rgba(245, 158, 11, ${rightGlow * 0.4})`);
        gradR.addColorStop(1, 'rgba(9, 16, 22, 0)');
        ctx.fillStyle = gradR;
        ctx.fillRect(0, 0, w, h);

        if (visMode === 'neon-waves') {
          // Stereo Mirrored Neon Spectrum Bars & Ribbon
          const bins = 28;
          const barW = (w * 0.42) / bins;
          for (let i = 0; i < bins; i++) {
            const lVal = (spectrum.left[i] ?? 0) / 255;
            const rVal = (spectrum.right[i] ?? 0) / 255;
            const lH = Math.max(4, lVal * h * 0.34);
            const rH = Math.max(4, rVal * h * 0.34);

            // Left Stereo Bars (Cyan -> Indigo)
            ctx.fillStyle = `hsla(${192 + i * 2}, 92%, 62%, ${0.22 + lVal * 0.65})`;
            ctx.fillRect(w * 0.5 - (i + 1) * barW, h - lH - 12 * dpr, barW * 0.68, lH);

            // Right Stereo Bars (Rose -> Amber)
            ctx.fillStyle = `hsla(${345 + i * 2.2}, 92%, 64%, ${0.22 + rVal * 0.65})`;
            ctx.fillRect(w * 0.5 + i * barW + barW * 0.32, h - rH - 12 * dpr, barW * 0.68, rH);
          }

          // Smooth Neon Horizon Sine Wave driven by treble + bass
          ctx.beginPath();
          ctx.lineWidth = 2.2 * dpr;
          const waveGrad = ctx.createLinearGradient(0, 0, w, 0);
          waveGrad.addColorStop(0, '#38BDF8');
          waveGrad.addColorStop(0.5, '#A78BFA');
          waveGrad.addColorStop(1, '#FB7185');
          ctx.strokeStyle = waveGrad;
          for (let x = 0; x <= w; x += 12) {
            const nx = x / w;
            const amp = (10 + (spectrum.bassEnergy + spectrum.trebleEnergy) * 46) * dpr;
            const y =
              h * 0.88 +
              Math.sin(nx * Math.PI * 6 + phase * 1.4) * amp * Math.sin(nx * Math.PI);
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      }

      // 4. Process Live Hand Gestures Against Active Instrument (when mode includes Hand)
      const mode = trackingModeRef.current;
      const activeHands = mode === 'object' ? [] : hands;
      for (const hand of activeHands) {
        const tip = hand.indexTip;
        const prevX = prevTipXRef.current.get(hand.id) ?? tip.x;
        const prevY = prevTipYRef.current.get(hand.id) ?? tip.y;
        prevTipXRef.current.set(hand.id, tip.x);
        prevTipYRef.current.set(hand.id, tip.y);
        const prevZone = prevZoneRef.current.get(hand.id) ?? null;

        // Add neon velocity motion trail
        if (hand.speed > 0.2) {
          trailsRef.current.push({
            x: tip.x * w,
            y: tip.y * h,
            color: hand.handedness === 'Left' ? '#38BDF8' : '#FB7185',
            life: 1,
          });
        }

        // Skip playing notes if left hand is actively adjusting the far-left Air Volume rail
        if (hand.handedness === 'Left' && hand.isPinching && tip.x < 0.14) {
          continue;
        }

        if (inst === 'guitar') {
          // If 2 hands are visible, leftmost hand in chord zone (<0.30) shapes chords; ANY hand over strings (>=0.24) strums!
          if (hands.length >= 2 && tip.x < 0.3) {
            const nextChord = CHORD_ORDER[Math.min(5, Math.max(0, hand.fingerCount))];
            if (nextChord !== chordRef.current) {
              chordRef.current = nextChord;
              setActiveChord(nextChord);
            }
          } else if (tip.x >= 0.22) {
            for (let s = 0; s < STRING_YS.length; s++) {
              const sy = STRING_YS[s];
              const crossed =
                (prevY < sy && tip.y >= sy) || (prevY > sy && tip.y <= sy);
              if (crossed && canTrigger(`g_${s}_${hand.id}`, 85)) {
                const vel = Math.min(1, Math.max(0.55, Math.abs(hand.velocityY) * 0.55));
                triggerGuitarString(s, vel, tip.x);
              }
            }
          } else if (hands.length === 1 && tip.x < 0.22) {
            const nextChord = CHORD_ORDER[Math.min(5, Math.max(0, hand.fingerCount))];
            if (nextChord !== chordRef.current) {
              chordRef.current = nextChord;
              setActiveChord(nextChord);
            }
          }
        } else if (inst === 'tabla') {
          const dBayan = Math.hypot(tip.x - 0.33, (tip.y - 0.56) * 0.65);
          const dDayan = Math.hypot(tip.x - 0.68, (tip.y - 0.56) * 0.65);
          const currentZone = dBayan < 0.24 ? 'bayan' : dDayan < 0.22 ? 'dayan' : null;
          const enteredZone = currentZone !== null && currentZone !== prevZone;
          const struckDown = currentZone !== null && hand.velocityY > strikeVelocityMin;
          prevZoneRef.current.set(hand.id, currentZone);

          if (enteredZone || struckDown) {
            const vel = Math.min(1, Math.max(0.62, Math.abs(hand.velocityY) * 0.45));
            if (currentZone === 'bayan' && canTrigger(`tabla_bayan_${hand.id}`, 130)) {
              const spread = Math.min(
                1,
                Math.hypot(hand.landmarks[4].x - hand.landmarks[20].x, hand.landmarks[4].y - hand.landmarks[20].y) * 2.4
              );
              triggerTabla(hand.fingerCount <= 1 ? 'ka' : 'ghe', vel, spread, tip.x, tip.y);
            } else if (currentZone === 'dayan' && canTrigger(`tabla_dayan_${hand.id}`, 120)) {
              const stroke: TablaStroke = dDayan < 0.06 ? 'tun' : dDayan < 0.12 ? 'tin' : 'na';
              triggerTabla(stroke, vel, 0, tip.x, tip.y);
            }
          }
        } else if (inst === 'drums') {
          const stickTipX = Math.max(0.02, Math.min(0.98, tip.x + (tip.x - hand.wrist.x) * 0.55));
          const stickTipY = Math.max(0.02, Math.min(0.98, tip.y + (tip.y - hand.wrist.y) * 0.55));
          let hitZone: (typeof DRUM_ZONES)[number] | null = null;
          for (const zone of DRUM_ZONES) {
            const dist = Math.hypot(stickTipX - zone.x, stickTipY - zone.y);
            if (dist < zone.r * 1.32) {
              hitZone = zone;
              break;
            }
          }
          const zId = hitZone ? hitZone.id : null;
          const enteredPad = zId !== null && zId !== prevZone;
          const struckPad = zId !== null && hand.velocityY > strikeVelocityMin;
          prevZoneRef.current.set(hand.id, zId);

          if (hitZone && (enteredPad || struckPad) && canTrigger(`drum_${hitZone.id}_${hand.id}`, 130)) {
            const vel = Math.min(1, Math.max(0.62, Math.abs(hand.velocityY) * 0.48));
            triggerDrum(hitZone.id, vel);
          }
        } else if (inst === 'piano') {
          const inKeys = tip.y > 0.46 && tip.y < 0.92 && tip.x >= 0.1 && tip.x <= 0.9;
          const idx = inKeys ? Math.floor(((tip.x - 0.1) / 0.8) * PIANO_NOTES.length) : -1;
          const zKey = idx >= 0 && idx < PIANO_NOTES.length ? `p_${idx}` : null;
          const enteredKey = zKey !== null && zKey !== prevZone;
          const dippedKey = zKey !== null && hand.velocityY > strikeVelocityMin * 0.7;
          prevZoneRef.current.set(hand.id, zKey);

          if (idx >= 0 && idx < PIANO_NOTES.length && (enteredKey || dippedKey) && canTrigger(`piano_${idx}_${hand.id}`, 150)) {
            const vel = Math.min(1, Math.max(0.62, Math.abs(hand.velocityY) * 0.45));
            triggerPiano(idx, vel);
          }
        } else if (inst === 'handpan') {
          const distCenter = Math.hypot(tip.x - 0.5, (tip.y - 0.52) * 0.72);
          let petalIdx = -1;
          if (distCenter < 0.095) {
            petalIdx = 0;
          } else if (distCenter >= 0.095 && distCenter < 0.32) {
            const angle = Math.atan2((tip.y - 0.52) * 0.72, tip.x - 0.5) + Math.PI / 2;
            const normAngle = (angle + Math.PI * 2) % (Math.PI * 2);
            petalIdx = (Math.round((normAngle / (Math.PI * 2)) * 8) % 8) + 1;
          }
          const zKey = petalIdx >= 0 ? `hp_${petalIdx}` : null;
          const enteredPetal = zKey !== null && zKey !== prevZone;
          const tappedPetal = zKey !== null && hand.velocityY > strikeVelocityMin * 0.7;
          prevZoneRef.current.set(hand.id, zKey);

          if (petalIdx >= 0 && (enteredPetal || tappedPetal) && canTrigger(`hp_${petalIdx}_${hand.id}`, 145)) {
            const vel = Math.min(1, Math.max(0.62, Math.abs(hand.velocityY) * 0.45));
            triggerHandpan(petalIdx, vel, petalIdx === 0 ? 0.5 : tip.x, petalIdx === 0 ? 0.52 : tip.y);
          }
        } else if (inst === 'harp') {
          for (let s = 0; s < HARP_NOTES.length; s++) {
            const sx = getHarpStringX(s);
            const crossed = (prevX < sx && tip.x >= sx) || (prevX > sx && tip.x <= sx);
            if (crossed && tip.y > 0.14 && tip.y < 0.88 && canTrigger(`harp_${s}_${hand.id}`, 95)) {
              const vel = Math.min(1, Math.max(0.58, Math.abs(hand.velocityX) * 0.55));
              triggerHarpString(s, vel, Math.max(0.2, 1 - tip.y), tip.y);
            }
          }
        } else if (inst === 'marimba') {
          const inBars = tip.y > 0.36 && tip.y < 0.88 && tip.x >= 0.1 && tip.x <= 0.9;
          const idx = inBars ? Math.floor(((tip.x - 0.1) / 0.8) * MARIMBA_NOTES.length) : -1;
          const zKey = idx >= 0 && idx < MARIMBA_NOTES.length ? `m_${idx}` : null;
          const enteredBar = zKey !== null && zKey !== prevZone;
          const struckBar = zKey !== null && hand.velocityY > strikeVelocityMin * 0.72;
          prevZoneRef.current.set(hand.id, zKey);

          if (idx >= 0 && idx < MARIMBA_NOTES.length && (enteredBar || struckBar) && canTrigger(`m_${idx}_${hand.id}`, 135)) {
            const vel = Math.min(1, Math.max(0.65, Math.abs(hand.velocityY) * 0.48));
            triggerMarimba(idx, vel);
          }
        } else if (inst === 'theremin') {
          if (tip.x >= 0.26) {
            const ratio = Math.max(0, Math.min(1, (tip.x - 0.28) / 0.62));
            const idx = Math.round(ratio * (THEREMIN_NOTES.length - 1));
            const zKey = `th_${idx}`;
            const changedNote = zKey !== prevZone;
            prevZoneRef.current.set(hand.id, zKey);
            const leftHand = activeHands.find((h) => h.id !== hand.id && h.indexTip.x < 0.3);
            const expr = leftHand
              ? Math.max(0.35, Math.min(1, 1.05 - leftHand.indexTip.y))
              : Math.max(0.45, Math.min(1, 1.05 - tip.y));
            thereminFieldRef.current = { x: tip.x, y: tip.y, active: 1 };
            if ((changedNote || canTrigger(`th_hold_${hand.id}`, 420)) && canTrigger(`th_${idx}_${hand.id}`, 160)) {
              triggerTheremin(idx, expr, tip.x, tip.y);
            }
          }
        } else if (inst === 'sitar') {
          if (tip.x < 0.22 && tip.y > 0.56) {
            const enteredDrone = prevZone !== 'sitar_drone';
            prevZoneRef.current.set(hand.id, 'sitar_drone');
            if ((enteredDrone || hand.velocityY > strikeVelocityMin) && canTrigger(`sitar_drone_${hand.id}`, 450)) {
              triggerSitarDrone(0.8);
            }
          } else if (tip.x >= 0.22 && tip.y > 0.36 && tip.y < 0.78) {
            const idx = Math.floor(((tip.x - 0.22) / 0.7) * SITAR_NOTES.length);
            const zKey = idx >= 0 && idx < SITAR_NOTES.length ? `s_${idx}` : null;
            const enteredFret = zKey !== null && zKey !== prevZone;
            const plucked = zKey !== null && hand.velocityY > strikeVelocityMin * 0.7;
            prevZoneRef.current.set(hand.id, zKey);
            const leftHand = activeHands.find((h) => h.id !== hand.id && h.indexTip.x < 0.26);
            const bend = leftHand ? Math.max(0, Math.min(0.9, (0.72 - leftHand.indexTip.y) * 1.4)) : 0.18;
            if (idx >= 0 && idx < SITAR_NOTES.length && (enteredFret || plucked) && canTrigger(`s_${idx}_${hand.id}`, 155)) {
              triggerSitar(idx, bend, Math.min(1, Math.max(0.65, Math.abs(hand.velocityY) * 0.48)));
            }
          } else {
            prevZoneRef.current.set(hand.id, null);
          }
        }
      }

      // 4B. Process Real-Time Physical Pen / Stick / Object Detection (works alongside or without hands!)
      const trackedObjects: TrackedObjectTip[] =
        mode !== 'hand' && video && video.readyState >= 2 && video.videoWidth > 0
          ? objectStickTracker.detect(video, performance.now())
          : [];

      for (const obj of trackedObjects) {
        const prevX = prevTipXRef.current.get(obj.id) ?? obj.tipX;
        const prevY = prevTipYRef.current.get(obj.id) ?? obj.tipY;
        prevTipXRef.current.set(obj.id, obj.tipX);
        prevTipYRef.current.set(obj.id, obj.tipY);
        const prevZone = prevZoneRef.current.get(obj.id) ?? null;

        if (obj.speed > 0.22) {
          trailsRef.current.push({
            x: obj.tipX * w,
            y: obj.tipY * h,
            color: '#F59E0B',
            life: 1,
          });
        }

        if (inst === 'guitar') {
          if (obj.tipX >= 0.22) {
            for (let s = 0; s < STRING_YS.length; s++) {
              const sy = STRING_YS[s];
              const crossed = (prevY < sy && obj.tipY >= sy) || (prevY > sy && obj.tipY <= sy);
              if (crossed && canTrigger(`obj_g_${s}_${obj.id}`, 95)) {
                const vel = Math.min(1, Math.max(0.6, Math.abs(obj.velocityY) * 0.52));
                triggerGuitarString(s, vel, obj.tipX);
              }
            }
          }
        } else if (inst === 'tabla') {
          const dBayan = Math.hypot(obj.tipX - 0.33, (obj.tipY - 0.56) * 0.65);
          const dDayan = Math.hypot(obj.tipX - 0.68, (obj.tipY - 0.56) * 0.65);
          const currentZone = dBayan < 0.24 ? 'bayan' : dDayan < 0.22 ? 'dayan' : null;
          const entered = currentZone !== null && currentZone !== prevZone;
          const struck = currentZone !== null && obj.velocityY > strikeVelocityMin * 0.9;
          prevZoneRef.current.set(obj.id, currentZone);

          if (entered || struck) {
            const vel = Math.min(1, Math.max(0.66, Math.abs(obj.velocityY) * 0.48));
            if (currentZone === 'bayan' && canTrigger(`obj_tb_${obj.id}`, 135)) {
              triggerTabla('ghe', vel, 0.45, obj.tipX, obj.tipY);
            } else if (currentZone === 'dayan' && canTrigger(`obj_td_${obj.id}`, 125)) {
              const stroke: TablaStroke = dDayan < 0.06 ? 'tun' : dDayan < 0.12 ? 'tin' : 'na';
              triggerTabla(stroke, vel, 0, obj.tipX, obj.tipY);
            }
          }
        } else if (inst === 'drums') {
          let hitZone: (typeof DRUM_ZONES)[number] | null = null;
          for (const zone of DRUM_ZONES) {
            const dist = Math.hypot(obj.tipX - zone.x, obj.tipY - zone.y);
            if (dist < zone.r * 1.35) {
              hitZone = zone;
              break;
            }
          }
          const zId = hitZone ? hitZone.id : null;
          const entered = zId !== null && zId !== prevZone;
          const struck = zId !== null && obj.velocityY > strikeVelocityMin * 0.9;
          prevZoneRef.current.set(obj.id, zId);

          if (hitZone && (entered || struck) && canTrigger(`obj_d_${hitZone.id}_${obj.id}`, 130)) {
            const vel = Math.min(1, Math.max(0.68, Math.abs(obj.velocityY) * 0.5));
            triggerDrum(hitZone.id, vel);
          }
        } else if (inst === 'piano') {
          const inKeys = obj.tipY > 0.46 && obj.tipY < 0.92 && obj.tipX >= 0.1 && obj.tipX <= 0.9;
          const idx = inKeys ? Math.floor(((obj.tipX - 0.1) / 0.8) * PIANO_NOTES.length) : -1;
          const zKey = idx >= 0 && idx < PIANO_NOTES.length ? `p_${idx}` : null;
          const entered = zKey !== null && zKey !== prevZone;
          const dipped = zKey !== null && obj.velocityY > strikeVelocityMin * 0.75;
          prevZoneRef.current.set(obj.id, zKey);

          if (idx >= 0 && idx < PIANO_NOTES.length && (entered || dipped) && canTrigger(`obj_p_${idx}_${obj.id}`, 150)) {
            triggerPiano(idx, Math.min(1, Math.max(0.65, Math.abs(obj.velocityY) * 0.45)));
          }
        } else if (inst === 'handpan') {
          const distCenter = Math.hypot(obj.tipX - 0.5, (obj.tipY - 0.52) * 0.72);
          let petalIdx = -1;
          if (distCenter < 0.095) petalIdx = 0;
          else if (distCenter >= 0.095 && distCenter < 0.32) {
            const angle = Math.atan2((obj.tipY - 0.52) * 0.72, obj.tipX - 0.5) + Math.PI / 2;
            const normAngle = (angle + Math.PI * 2) % (Math.PI * 2);
            petalIdx = (Math.round((normAngle / (Math.PI * 2)) * 8) % 8) + 1;
          }
          const zKey = petalIdx >= 0 ? `hp_${petalIdx}` : null;
          const entered = zKey !== null && zKey !== prevZone;
          const tapped = zKey !== null && obj.velocityY > strikeVelocityMin * 0.75;
          prevZoneRef.current.set(obj.id, zKey);

          if (petalIdx >= 0 && (entered || tapped) && canTrigger(`obj_hp_${petalIdx}_${obj.id}`, 145)) {
            triggerHandpan(
              petalIdx,
              Math.min(1, Math.max(0.65, Math.abs(obj.velocityY) * 0.45)),
              petalIdx === 0 ? 0.5 : obj.tipX,
              petalIdx === 0 ? 0.52 : obj.tipY
            );
          }
        } else if (inst === 'harp') {
          for (let s = 0; s < HARP_NOTES.length; s++) {
            const sx = getHarpStringX(s);
            const crossed = (prevX < sx && obj.tipX >= sx) || (prevX > sx && obj.tipX <= sx);
            if (crossed && canTrigger(`obj_harp_${s}_${obj.id}`, 95)) {
              triggerHarpString(s, Math.min(1, Math.max(0.6, Math.abs(obj.velocityX) * 0.55)), 0.5, obj.tipY);
            }
          }
        } else if (inst === 'marimba') {
          const inBars = obj.tipY > 0.36 && obj.tipY < 0.88 && obj.tipX >= 0.1 && obj.tipX <= 0.9;
          const idx = inBars ? Math.floor(((obj.tipX - 0.1) / 0.8) * MARIMBA_NOTES.length) : -1;
          const zKey = idx >= 0 && idx < MARIMBA_NOTES.length ? `m_${idx}` : null;
          const entered = zKey !== null && zKey !== prevZone;
          const struck = zKey !== null && obj.velocityY > strikeVelocityMin * 0.75;
          prevZoneRef.current.set(obj.id, zKey);
          if (idx >= 0 && idx < MARIMBA_NOTES.length && (entered || struck) && canTrigger(`obj_m_${idx}_${obj.id}`, 135)) {
            triggerMarimba(idx, Math.min(1, Math.max(0.68, Math.abs(obj.velocityY) * 0.5)));
          }
        } else if (inst === 'theremin') {
          if (obj.tipX >= 0.26) {
            const ratio = Math.max(0, Math.min(1, (obj.tipX - 0.28) / 0.62));
            const idx = Math.round(ratio * (THEREMIN_NOTES.length - 1));
            const zKey = `th_${idx}`;
            const changed = zKey !== prevZone;
            prevZoneRef.current.set(obj.id, zKey);
            if (changed && canTrigger(`obj_th_${idx}_${obj.id}`, 160)) {
              triggerTheremin(idx, Math.max(0.45, Math.min(1, 1 - obj.tipY)), obj.tipX, obj.tipY);
            }
          }
        } else if (inst === 'sitar') {
          if (obj.tipX >= 0.22 && obj.tipY > 0.36 && obj.tipY < 0.78) {
            const idx = Math.floor(((obj.tipX - 0.22) / 0.7) * SITAR_NOTES.length);
            const zKey = idx >= 0 && idx < SITAR_NOTES.length ? `s_${idx}` : null;
            const entered = zKey !== null && zKey !== prevZone;
            prevZoneRef.current.set(obj.id, zKey);
            if (idx >= 0 && idx < SITAR_NOTES.length && entered && canTrigger(`obj_s_${idx}_${obj.id}`, 155)) {
              triggerSitar(idx, 0.25, 0.88);
            }
          }
        }
      }

      // 5. Render Active Instrument Overlay
      if (inst === 'guitar') {
        // Soundhole ring
        ctx.save();
        ctx.beginPath();
        ctx.arc(w * 0.62, h * 0.49, Math.min(w, h) * 0.21, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(11, 18, 23, 0.42)';
        ctx.fill();
        ctx.lineWidth = 2 * dpr;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
        ctx.stroke();

        // 6 Vibrating Acoustic Strings
        const stringLabels = ['E2', 'A2', 'D3', 'G3', 'B3', 'E4'];
        for (let i = 0; i < 6; i++) {
          const vib = stringVibrationRef.current[i];
          stringVibrationRef.current[i] *= 0.91;
          const yBase = h * STRING_YS[i];
          const xStart = w * 0.26;
          const xEnd = w * 0.95;

          ctx.beginPath();
          ctx.lineWidth = (1.6 + (5 - i) * 0.35 + vib * 1.8) * dpr;
          ctx.strokeStyle =
            vib > 0.08
              ? `rgba(56, 189, 248, ${0.6 + vib * 0.4})`
              : 'rgba(248, 250, 252, 0.42)';
          const amp = vib * 16 * dpr * Math.sin(phase * 14 + i);
          ctx.moveTo(xStart, yBase);
          ctx.quadraticCurveTo((xStart + xEnd) * 0.5, yBase + amp, xEnd, yBase);
          ctx.stroke();

          ctx.fillStyle = 'rgba(255, 255, 255, 0.68)';
          ctx.font = `600 ${11 * dpr}px "JetBrains Mono", monospace`;
          ctx.fillText(stringLabels[i], xStart - 28 * dpr, yBase + 4 * dpr);
        }

        // Left-Hand Chord Readout Frame
        ctx.fillStyle = 'rgba(10, 17, 23, 0.68)';
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 1.2 * dpr;
        ctx.beginPath();
        ctx.roundRect(w * 0.05, h * 0.24, w * 0.16, h * 0.26, 16 * dpr);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#94A3B8';
        ctx.font = `500 ${10 * dpr}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText('ACTIVE CHORD', w * 0.072, h * 0.31);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 ${30 * dpr}px "Outfit", sans-serif`;
        ctx.fillText(chordRef.current, w * 0.072, h * 0.42);
        ctx.restore();
      } else if (inst === 'tabla') {
        // Bayan (Left Bass)
        const bx = w * 0.33;
        const by = h * 0.56;
        const br = Math.min(w, h) * 0.22;
        drawTablaDrum(ctx, bx, by, br, 'BAYAN · Bass', 'Ghe / Ka', '#F59E0B', dpr);

        // Dayan (Right Treble)
        const dx = w * 0.68;
        const dy = h * 0.56;
        const dr = Math.min(w, h) * 0.175;
        drawTablaDrum(ctx, dx, dy, dr, 'DAYAN · Treble', 'Na / Tin / Tun', '#38BDF8', dpr);
      } else if (inst === 'drums') {
        for (const z of DRUM_ZONES) {
          const cx = w * z.x;
          const cy = h * z.y;
          const rad = Math.min(w, h) * z.r * 1.18;
          ctx.save();
          ctx.beginPath();
          ctx.arc(cx, cy, rad, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(11, 18, 23, 0.56)';
          ctx.fill();
          ctx.lineWidth = 2.2 * dpr;
          ctx.strokeStyle = z.color;
          ctx.stroke();

          ctx.fillStyle = '#FFFFFF';
          ctx.font = `600 ${13 * dpr}px "Outfit", sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText(z.label, cx, cy + 5 * dpr);
          ctx.restore();
        }

        // Draw Animated Luminous Virtual Drumsticks attached to each tracked hand
        for (const hand of hands) {
          const wx = hand.wrist.x * w;
          const wy = hand.wrist.y * h;
          const ix = hand.indexTip.x * w;
          const iy = hand.indexTip.y * h;
          const tipX = ix + (ix - wx) * 0.55;
          const tipY = iy + (iy - wy) * 0.55;

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(wx, wy);
          ctx.lineTo(tipX, tipY);
          ctx.lineCap = 'round';
          ctx.lineWidth = 7 * dpr;
          ctx.strokeStyle = hand.handedness === 'Left' ? '#38BDF8' : '#FB7185';
          ctx.shadowColor = hand.handedness === 'Left' ? '#38BDF8' : '#FB7185';
          ctx.shadowBlur = 14 * dpr;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(tipX, tipY, 6.5 * dpr, 0, Math.PI * 2);
          ctx.fillStyle = '#FFFFFF';
          ctx.fill();
          ctx.restore();
        }
      } else if (inst === 'piano') {
        const startX = w * 0.1;
        const totalW = w * 0.8;
        const keyW = totalW / PIANO_NOTES.length;
        const keyY = h * 0.48;
        const keyH = h * 0.38;

        PIANO_NOTES.forEach((n, idx) => {
          const flash = keyFlashRef.current[idx] ?? 0;
          keyFlashRef.current[idx] = flash * 0.88;
          const kx = startX + idx * keyW + 4 * dpr;
          const kw = keyW - 8 * dpr;

          ctx.save();
          ctx.beginPath();
          ctx.roundRect(kx, keyY, kw, keyH, 12 * dpr);
          ctx.fillStyle =
            flash > 0.08
              ? `rgba(167, 139, 250, ${0.28 + flash * 0.5})`
              : 'rgba(255, 255, 255, 0.11)';
          ctx.fill();
          ctx.lineWidth = 1.5 * dpr;
          ctx.strokeStyle = flash > 0.08 ? '#E9D5FF' : 'rgba(255, 255, 255, 0.28)';
          ctx.stroke();

          ctx.fillStyle = '#FFFFFF';
          ctx.font = `600 ${13 * dpr}px "Outfit", sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText(n.note, kx + kw / 2, keyY + keyH - 28 * dpr);
          ctx.fillStyle = 'rgba(203, 213, 225, 0.72)';
          ctx.font = `500 ${10 * dpr}px "JetBrains Mono", monospace`;
          ctx.fillText(n.key, kx + kw / 2, keyY + keyH - 12 * dpr);
          ctx.restore();
        });
      } else if (inst === 'handpan') {
        const cx = w * 0.5;
        const cy = h * 0.52;
        const shellR = Math.min(w, h) * 0.36;

        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, shellR, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(13, 25, 32, 0.62)';
        ctx.fill();
        ctx.lineWidth = 2.2 * dpr;
        ctx.strokeStyle = 'rgba(52, 211, 153, 0.62)';
        ctx.stroke();

        // Center Ding
        const dingFlash = keyFlashRef.current[0] ?? 0;
        keyFlashRef.current[0] = dingFlash * 0.88;
        ctx.beginPath();
        ctx.arc(cx, cy, shellR * 0.25, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(52, 211, 153, ${0.16 + dingFlash * 0.55})`;
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `600 ${13 * dpr}px "Outfit", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('D3', cx, cy + 5 * dpr);

        // 8 Outer Petals
        for (let i = 1; i <= 8; i++) {
          const angle = ((i - 1) / 8) * Math.PI * 2 - Math.PI / 2;
          const px = cx + Math.cos(angle) * shellR * 0.66;
          const py = cy + Math.sin(angle) * shellR * 0.66;
          const pFlash = keyFlashRef.current[i] ?? 0;
          keyFlashRef.current[i] = pFlash * 0.88;

          ctx.beginPath();
          ctx.arc(px, py, shellR * 0.175, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(56, 189, 248, ${0.14 + pFlash * 0.55})`;
          ctx.fill();
          ctx.strokeStyle = pFlash > 0.1 ? '#FFFFFF' : 'rgba(255, 255, 255, 0.35)';
          ctx.stroke();

          ctx.fillStyle = '#FFFFFF';
          ctx.font = `600 ${11 * dpr}px "JetBrains Mono", monospace`;
          ctx.fillText(HANDPAN_NOTES[i].label, px, py + 4 * dpr);
        }
        ctx.restore();
      } else if (inst === 'harp') {
        ctx.save();
        // Sculpted golden harp crown arch
        ctx.beginPath();
        ctx.moveTo(w * 0.1, h * 0.16);
        ctx.quadraticCurveTo(w * 0.48, h * 0.06, w * 0.9, h * 0.26);
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
        ctx.lineWidth = 4.5 * dpr;
        ctx.lineCap = 'round';
        ctx.stroke();

        // 12 Shimmering vertical strings
        HARP_NOTES.forEach((n, idx) => {
          const vib = stringVibrationRef.current[idx] ?? 0;
          stringVibrationRef.current[idx] = vib * 0.91;
          const sx = getHarpStringX(idx) * w;
          const topY = h * (0.15 + idx * 0.009);
          const botY = h * 0.84;
          const amp = vib * 11 * dpr * Math.sin(phase * 15 + idx);

          ctx.beginPath();
          ctx.moveTo(sx, topY);
          ctx.quadraticCurveTo(sx + amp, (topY + botY) * 0.5, sx, botY);
          ctx.lineWidth = (n.isRoot ? 2.5 : 1.6) * dpr + vib * 1.8 * dpr;
          ctx.strokeStyle =
            vib > 0.08
              ? '#FEF08A'
              : n.isRoot
                ? 'rgba(251, 113, 133, 0.75)'
                : 'rgba(251, 191, 36, 0.52)';
          ctx.stroke();

          ctx.fillStyle = vib > 0.08 ? '#FEF08A' : 'rgba(241, 245, 249, 0.78)';
          ctx.textAlign = 'center';
          ctx.font = `600 ${10 * dpr}px "JetBrains Mono", monospace`;
          ctx.fillText(n.note, sx, botY + 18 * dpr);
        });
        ctx.restore();
      } else if (inst === 'marimba') {
        const barW = (w * 0.8) / MARIMBA_NOTES.length;
        MARIMBA_NOTES.forEach((n, idx) => {
          const flash = keyFlashRef.current[idx] ?? 0;
          keyFlashRef.current[idx] = flash * 0.88;
          const bx = getMarimbaBarX(idx) * w - barW * 0.42;
          const bw = barW * 0.84;
          const bh = h * (0.44 - idx * 0.024);
          const by = h * 0.62 - bh / 2;

          ctx.save();
          ctx.beginPath();
          ctx.roundRect(bx, by, bw, bh, 12 * dpr);
          ctx.fillStyle =
            flash > 0.08
              ? `rgba(249, 115, 22, ${0.38 + flash * 0.45})`
              : 'rgba(124, 45, 18, 0.52)';
          ctx.fill();
          ctx.lineWidth = (flash > 0.08 ? 2.4 : 1.6) * dpr;
          ctx.strokeStyle = flash > 0.08 ? '#FDE68A' : 'rgba(251, 191, 36, 0.48)';
          ctx.stroke();

          // Resonator pin accents
          ctx.fillStyle = 'rgba(253, 230, 138, 0.55)';
          ctx.beginPath();
          ctx.arc(bx + bw / 2, by + 16 * dpr, 3 * dpr, 0, Math.PI * 2);
          ctx.arc(bx + bw / 2, by + bh - 34 * dpr, 3 * dpr, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#FFFFFF';
          ctx.font = `600 ${13 * dpr}px "Outfit", sans-serif`;
          ctx.textAlign = 'center';
          ctx.fillText(n.note, bx + bw / 2, by + bh - 12 * dpr);
          ctx.restore();
        });

        // Draw luminous yarn mallets attached to tracked hands
        for (const hand of activeHands) {
          const wx = hand.wrist.x * w;
          const wy = hand.wrist.y * h;
          const ix = hand.indexTip.x * w;
          const iy = hand.indexTip.y * h;
          const tipX = ix + (ix - wx) * 0.42;
          const tipY = iy + (iy - wy) * 0.42;
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(wx, wy);
          ctx.lineTo(tipX, tipY);
          ctx.lineCap = 'round';
          ctx.lineWidth = 5 * dpr;
          ctx.strokeStyle = '#FBBF24';
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(tipX, tipY, 10 * dpr, 0, Math.PI * 2);
          ctx.fillStyle = hand.handedness === 'Left' ? '#38BDF8' : '#F97316';
          ctx.fill();
          ctx.lineWidth = 2 * dpr;
          ctx.strokeStyle = '#FFFFFF';
          ctx.stroke();
          ctx.restore();
        }
      } else if (inst === 'theremin') {
        thereminFieldRef.current.active *= 0.94;
        ctx.save();
        // Left Volume Loop Antenna
        ctx.beginPath();
        ctx.ellipse(w * 0.15, h * 0.72, 42 * dpr, 16 * dpr, 0, 0, Math.PI * 2);
        ctx.strokeStyle = '#38BDF8';
        ctx.lineWidth = 3 * dpr;
        ctx.stroke();
        ctx.fillStyle = '#CBD5E1';
        ctx.textAlign = 'center';
        ctx.font = `600 ${10 * dpr}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillText('LEFT: VOLUME SWELL', w * 0.15, h * 0.83);

        // Right Pitch Antenna Rod
        ctx.beginPath();
        ctx.moveTo(w * 0.93, h * 0.2);
        ctx.lineTo(w * 0.93, h * 0.8);
        ctx.strokeStyle = '#C084FC';
        ctx.lineWidth = 4 * dpr;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Electromagnetic Pitch Ribbon
        ctx.beginPath();
        ctx.roundRect(w * 0.27, h * 0.32, w * 0.63, h * 0.34, 20 * dpr);
        ctx.fillStyle = 'rgba(10, 20, 34, 0.56)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.45)';
        ctx.lineWidth = 1.8 * dpr;
        ctx.stroke();

        // Living electromagnetic wave inside ribbon
        ctx.beginPath();
        ctx.lineWidth = 2.4 * dpr;
        ctx.strokeStyle = '#22D3EE';
        for (let x = w * 0.28; x <= w * 0.89; x += 8 * dpr) {
          const t = (x - w * 0.28) / (w * 0.61);
          const amp = (8 + thereminFieldRef.current.active * 28 + spectrum.midEnergy * 24) * dpr;
          const y = h * 0.49 + Math.sin(t * Math.PI * 7 + phase * 2.2) * amp * Math.sin(t * Math.PI);
          if (x === w * 0.28) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        THEREMIN_NOTES.forEach((n, idx) => {
          const flash = keyFlashRef.current[idx] ?? 0;
          keyFlashRef.current[idx] = flash * 0.88;
          const nx = getThereminNoteX(idx) * w;
          ctx.beginPath();
          ctx.moveTo(nx, h * 0.34);
          ctx.lineTo(nx, h * 0.64);
          ctx.strokeStyle = flash > 0.08 ? '#67E8F9' : 'rgba(255, 255, 255, 0.16)';
          ctx.lineWidth = (flash > 0.08 ? 3 : 1.2) * dpr;
          ctx.stroke();

          ctx.fillStyle = flash > 0.08 ? '#67E8F9' : '#E2E8F0';
          ctx.font = `600 ${11 * dpr}px "JetBrains Mono", monospace`;
          ctx.fillText(n.note, nx, h * 0.72);
        });
        ctx.restore();
      } else if (inst === 'sitar') {
        sitarDroneGlowRef.current *= 0.94;
        ctx.save();
        // Bottom-left Tanpura Drone Circle
        ctx.beginPath();
        ctx.arc(w * 0.14, h * 0.72, Math.min(w, h) * 0.115, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(245, 158, 11, ${0.14 + sitarDroneGlowRef.current * 0.42})`;
        ctx.fill();
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 2.4 * dpr;
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'center';
        ctx.font = `600 ${11 * dpr}px "Outfit", sans-serif`;
        ctx.fillText('TANPURA', w * 0.14, h * 0.71);
        ctx.font = `500 ${9.5 * dpr}px "Plus Jakarta Sans", sans-serif`;
        ctx.fillStyle = '#FDE68A';
        ctx.fillText('Drone', w * 0.14, h * 0.76);

        // Sitar Carved Fretboard Neck
        ctx.beginPath();
        ctx.roundRect(w * 0.22, h * 0.4, w * 0.72, h * 0.3, 16 * dpr);
        ctx.fillStyle = 'rgba(52, 18, 46, 0.56)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(232, 121, 249, 0.5)';
        ctx.lineWidth = 1.8 * dpr;
        ctx.stroke();

        // Sympathetic metallic sitar strings
        for (let s = 0; s < 4; s++) {
          const sy = h * (0.46 + s * 0.058);
          ctx.beginPath();
          ctx.moveTo(w * 0.23, sy);
          ctx.lineTo(w * 0.93, sy);
          ctx.strokeStyle = s === 0 ? 'rgba(251, 191, 36, 0.85)' : 'rgba(255, 255, 255, 0.3)';
          ctx.lineWidth = (s === 0 ? 2.2 : 1.2) * dpr;
          ctx.stroke();
        }

        // 8 Raga Yaman Frets
        SITAR_NOTES.forEach((n, idx) => {
          const flash = keyFlashRef.current[idx] ?? 0;
          keyFlashRef.current[idx] = flash * 0.88;
          const fx = getSitarFretX(idx) * w;
          ctx.beginPath();
          ctx.moveTo(fx, h * 0.4);
          ctx.lineTo(fx, h * 0.7);
          ctx.strokeStyle = flash > 0.08 ? '#F0ABFC' : 'rgba(251, 191, 36, 0.55)';
          ctx.lineWidth = (flash > 0.08 ? 4 : 2) * dpr;
          ctx.stroke();

          ctx.fillStyle = flash > 0.08 ? '#F5D0FE' : '#FFFFFF';
          ctx.textAlign = 'center';
          ctx.font = `600 ${12 * dpr}px "Outfit", sans-serif`;
          ctx.fillText(n.note, fx, h * 0.77);
        });
        ctx.restore();
      }

      // 6. Render Fading Neon Finger Trails
      for (let i = trailsRef.current.length - 1; i >= 0; i--) {
        const pt = trailsRef.current[i];
        pt.life -= 0.06;
        if (pt.life <= 0) {
          trailsRef.current.splice(i, 1);
          continue;
        }
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 6 * pt.life * dpr, 0, Math.PI * 2);
        ctx.fillStyle = pt.color;
        ctx.globalAlpha = pt.life * 0.55;
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // 7. Render Impact Ripples
      for (let i = ripplesRef.current.length - 1; i >= 0; i--) {
        const r = ripplesRef.current[i];
        r.radius += (r.maxRadius - r.radius) * 0.16;
        r.alpha -= 0.04;
        if (r.alpha <= 0.02) {
          ripplesRef.current.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.beginPath();
        ctx.arc(r.x * w, r.y * h, r.radius * dpr, 0, Math.PI * 2);
        ctx.strokeStyle = r.color;
        ctx.globalAlpha = r.alpha;
        ctx.lineWidth = 2.6 * dpr;
        ctx.stroke();
        ctx.restore();
      }

      // 8. Render 21-Point Hand Skeleton Overlay (when enabled)
      if (skeletonRef.current && activeHands.length > 0) {
        for (const hand of activeHands) {
          const color = hand.handedness === 'Left' ? '#38BDF8' : '#FB7185';
          ctx.save();
          ctx.strokeStyle = color;
          ctx.lineWidth = 2 * dpr;
          ctx.globalAlpha = 0.78;
          for (const [a, b] of HAND_CONNECTIONS) {
            const p1 = hand.landmarks[a];
            const p2 = hand.landmarks[b];
            ctx.beginPath();
            ctx.moveTo(p1.x * w, p1.y * h);
            ctx.lineTo(p2.x * w, p2.y * h);
            ctx.stroke();
          }
          for (let i = 0; i < hand.landmarks.length; i++) {
            const lm = hand.landmarks[i];
            const isTip = i === 4 || i === 8 || i === 12 || i === 16 || i === 20;
            ctx.beginPath();
            ctx.arc(lm.x * w, lm.y * h, (isTip ? 4.5 : 2.5) * dpr, 0, Math.PI * 2);
            ctx.fillStyle = isTip ? '#FFFFFF' : color;
            ctx.fill();
          }
          ctx.restore();
        }
      }

      // 8B. Render Detected Physical Pen / Stick / Object Vector & Tip Crosshair
      if (trackedObjects.length > 0) {
        for (const obj of trackedObjects) {
          const tx = obj.tipX * w;
          const ty = obj.tipY * h;
          const bx = obj.tailX * w;
          const by = obj.tailY * h;
          const accent = obj.source === 'color-lock' ? '#34D399' : '#F59E0B';

          ctx.save();
          // Detected stick/pen shaft axis
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(tx, ty);
          ctx.lineCap = 'round';
          ctx.lineWidth = 5 * dpr;
          ctx.strokeStyle = accent;
          ctx.shadowColor = accent;
          ctx.shadowBlur = 14 * dpr;
          ctx.stroke();

          // Luminous Tip Target Ring
          ctx.beginPath();
          ctx.arc(tx, ty, 10 * dpr, 0, Math.PI * 2);
          ctx.lineWidth = 2.2 * dpr;
          ctx.strokeStyle = '#FFFFFF';
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(tx, ty, 3.8 * dpr, 0, Math.PI * 2);
          ctx.fillStyle = accent;
          ctx.fill();

          // Label tag
          ctx.shadowBlur = 0;
          ctx.fillStyle = 'rgba(10, 17, 23, 0.82)';
          ctx.beginPath();
          ctx.roundRect(tx + 12 * dpr, ty - 12 * dpr, 92 * dpr, 20 * dpr, 6 * dpr);
          ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = `600 ${10 * dpr}px "Plus Jakarta Sans", sans-serif`;
          ctx.fillText(obj.label, tx + 18 * dpr, ty + 2 * dpr);
          ctx.restore();
        }
      }

      // 8C. Render Translucent Animated Ghost Teacher Hands during Stage Demo Playback
      if (demoPoseRef.current) {
        const { pose, startedAt, durationMs } = demoPoseRef.current;
        const progress = Math.min(1, (performance.now() - startedAt) / Math.max(450, durationMs * 0.78));
        drawTeacherHand(ctx, 'left', pose.left, w, h, progress, dpr, 0.92);
        drawTeacherHand(ctx, 'right', pose.right, w, h, progress, dpr, 0.92);
      }

      // 9. Left-Edge Subtle Air Volume Zone Guide
      ctx.save();
      ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
      ctx.beginPath();
      ctx.roundRect(10 * dpr, h * 0.18, 6 * dpr, h * 0.64, 4 * dpr);
      ctx.fill();
      const volH = (audioEngine.getVolumePercent() / 100) * h * 0.64;
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.roundRect(10 * dpr, h * 0.82 - volH, 6 * dpr, volH, 4 * dpr);
      ctx.fill();
      ctx.restore();

      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [
    canTrigger,
    handsRef,
    triggerDrum,
    triggerGuitarString,
    triggerHandpan,
    triggerHarpString,
    triggerMarimba,
    triggerPiano,
    triggerSitar,
    triggerSitarDrone,
    triggerTabla,
    triggerTheremin,
    videoRef,
  ]);

  const runDemoStepOnStage = useCallback(
    (step: DemoStep, durationMs: number) => {
      setActiveDemoCue({
        label: step.label,
        handCue: step.handCue,
        leftCue: step.leftCue,
        rightCue: step.rightCue,
      });
      const pose = computeDemoVisualPose(instrumentRef.current, step.action);
      demoPoseRef.current = {
        pose,
        startedAt: performance.now(),
        durationMs,
      };
      const a = step.action;
      if (a.type === 'guitar-strum') {
        chordRef.current = a.chord;
        setActiveChord(a.chord);
        audioEngine.strumGuitarChord(a.chord, a.direction, a.velocity ?? 0.86);
        for (let i = 0; i < 6; i++) stringVibrationRef.current[i] = 0.95;
        spawnRipple(0.62, 0.5, '#38BDF8', `${a.chord} Strum`, 145);
      } else if (a.type === 'guitar-string') {
        chordRef.current = a.chord;
        setActiveChord(a.chord);
        triggerGuitarString(a.stringIdx, a.velocity ?? 0.85, 0.62);
      } else if (a.type === 'tabla') {
        triggerTabla(a.stroke, a.velocity ?? 0.88, a.bend ?? 0.35);
      } else if (a.type === 'drum') {
        triggerDrum(a.pad, a.velocity ?? 0.9);
      } else if (a.type === 'piano') {
        triggerPiano(a.noteIdx, a.velocity ?? 0.86);
      } else if (a.type === 'handpan') {
        const angle = ((a.petalIdx - 1) / 8) * Math.PI * 2 - Math.PI / 2;
        const px = a.petalIdx === 0 ? 0.5 : 0.5 + Math.cos(angle) * 0.2;
        const py = a.petalIdx === 0 ? 0.52 : 0.52 + Math.sin(angle) * 0.28;
        triggerHandpan(a.petalIdx, a.velocity ?? 0.88, px, py);
      } else if (a.type === 'harp-string') {
        triggerHarpString(a.stringIdx, a.velocity ?? 0.86, 0.55);
      } else if (a.type === 'harp-gliss') {
        audioEngine.strumHarpGlissando(a.startIdx, a.endIdx, a.velocity ?? 0.84, 90);
        const lo = Math.min(a.startIdx, a.endIdx);
        const hi = Math.max(a.startIdx, a.endIdx);
        for (let i = lo; i <= hi; i++) stringVibrationRef.current[i] = 0.95;
        spawnRipple(0.5, 0.52, '#FBBF24', 'Harp Glissando', 145);
      } else if (a.type === 'marimba') {
        triggerMarimba(a.barIdx, a.velocity ?? 0.88);
        if (a.secondBarIdx !== undefined) {
          triggerMarimba(a.secondBarIdx, (a.velocity ?? 0.88) * 0.95);
        }
      } else if (a.type === 'theremin') {
        triggerTheremin(a.noteIdx, a.expression);
      } else if (a.type === 'sitar') {
        triggerSitar(a.noteIdx, a.bend ?? 0.2, a.velocity ?? 0.88);
      } else if (a.type === 'sitar-drone') {
        triggerSitarDrone(a.velocity ?? 0.78);
      }
    },
    [
      spawnRipple,
      triggerDrum,
      triggerGuitarString,
      triggerHandpan,
      triggerHarpString,
      triggerMarimba,
      triggerPiano,
      triggerSitar,
      triggerSitarDrone,
      triggerTabla,
      triggerTheremin,
    ]
  );

  const toggleStageDemo = useCallback(
    (demo: SampleMusicDemo, speedOverride?: DemoSpeed) => {
      if (playingDemoId === demo.id && !speedOverride) {
        stopStageDemo();
        return;
      }
      const useSpeed = speedOverride ?? stageDemoSpeed;
      stopStageDemo();
      setPlayingDemoId(demo.id);
      void audioEngine.unlock().then(() => {
        let maxDelay = 0;
        demo.steps.forEach((step, idx) => {
          const nextStep = demo.steps[idx + 1];
          const delay = computeScaledDelayMs(step.delayMs, useSpeed);
          const stepDur = nextStep
            ? computeScaledDelayMs(nextStep.delayMs - step.delayMs, useSpeed)
            : computeScaledDelayMs(1150, useSpeed);
          maxDelay = Math.max(maxDelay, delay);
          const id = window.setTimeout(() => runDemoStepOnStage(step, stepDur), delay);
          demoTimersRef.current.push(id);
        });
        const endId = window.setTimeout(() => {
          demoPoseRef.current = null;
          setPlayingDemoId(null);
          setActiveDemoCue(null);
        }, maxDelay + computeScaledDelayMs(1250, useSpeed));
        demoTimersRef.current.push(endId);
      });
    },
    [playingDemoId, runDemoStepOnStage, stageDemoSpeed, stopStageDemo]
  );

  const activeInst = INSTRUMENTS[instrumentId];
  const activeStageMeta = INSTRUMENT_BACKDROPS[instrumentId];
  const stageDemos = SAMPLE_DEMOS[instrumentId];
  const isCamActive = handOS.cameraStatus === 'active';

  const cycleBackgroundMode = () => {
    setBackgroundMode((prev) =>
      prev === 'real' ? 'funny-boy' : prev === 'funny-boy' ? 'instrument-stage' : 'real'
    );
  };

  return (
    <div className="relative flex flex-col gap-4 px-4 py-5 sm:px-7 lg:px-8">
      {/* Compact Top Stage Bar (stays clean & uncluttered while playing) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs text-slate-400">
            Live Stage · {activeInst.category} ·{' '}
            <span className="text-amber-300">
              {trackingMode === 'both'
                ? 'Hand + Pen/Stick'
                : trackingMode === 'object'
                  ? 'Pen / Stick / Object'
                  : 'Hand Only'}
            </span>{' '}
            · <span className="text-sky-300">{lastTriggeredNote}</span>
          </div>
          <h2 className="font-display text-2xl font-semibold text-white">
            {activeInst.name}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Quick Stage Backdrop Switcher (Real Cam -> Funny Boy Emoji -> Instrument Stage) */}
          <button
            type="button"
            data-hand-interactive="true"
            data-hand-label="Switch Stage Background"
            onClick={cycleBackgroundMode}
            className={`flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              backgroundMode !== 'real'
                ? 'border border-amber-400/50 bg-amber-400/18 text-amber-100 hover:bg-amber-400/25'
                : 'glass-button text-white'
            }`}
          >
            {backgroundMode === 'funny-boy' ? (
              <>
                <Smile className="h-3.5 w-3.5 text-amber-300" />
                <span>BG: Funny Boy</span>
              </>
            ) : backgroundMode === 'instrument-stage' ? (
              <>
                <ImageIcon className="h-3.5 w-3.5 text-sky-300" />
                <span>BG: {activeInst.shortName} Stage</span>
              </>
            ) : (
              <>
                <Smile className="h-3.5 w-3.5 text-slate-300" />
                <span>BG: Real Cam</span>
              </>
            )}
          </button>

          {/* Quick Play/Stop Visual Ghost-Hand Demo right on Stage */}
          <button
            type="button"
            data-hand-interactive="true"
            data-hand-label={playingDemoId ? 'Stop Visual Demo' : 'Watch Visual Hand Demo'}
            onClick={() => toggleStageDemo(stageDemos[0])}
            className={`flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              playingDemoId
                ? 'bg-rose-500 text-white hover:bg-rose-400'
                : 'glass-button text-white'
            }`}
          >
            {playingDemoId ? (
              <>
                <Square className="h-3.5 w-3.5 fill-current" />
                <span>Stop Demo</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 text-sky-300 fill-current" />
                <span>Watch Demo</span>
              </>
            )}
          </button>

          {/* Quick Record Toggle when panel is closed */}
          <button
            type="button"
            data-hand-interactive="true"
            data-hand-label={isRecording ? 'Stop Recording' : 'Start Recording'}
            onClick={isRecording ? onStopRecording : onStartRecording}
            className={`flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              isRecording
                ? 'bg-rose-500 text-white hover:bg-rose-400'
                : 'glass-button text-white'
            }`}
          >
            {isRecording ? (
              <>
                <Square className="h-3.5 w-3.5 fill-current" />
                <span className="font-mono tabular-nums">{formatDuration(recordingSeconds)}</span>
              </>
            ) : (
              <>
                <Disc className="h-3.5 w-3.5 text-rose-400" />
                <span>Record</span>
              </>
            )}
          </button>

          {/* Arrow Button to Open / Hide the Collapsible Options Side Panel */}
          <button
            type="button"
            data-hand-interactive="true"
            data-hand-label={optionsOpen ? 'Hide Options Panel' : 'Open Options Panel'}
            onClick={() => setOptionsOpen((open) => !open)}
            className="flex min-h-[38px] items-center gap-1.5 rounded-xl bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0B1217] transition-transform hover:bg-slate-100 whitespace-nowrap"
          >
            {optionsOpen ? (
              <>
                <span>Hide Options</span>
                <ChevronRight className="h-4 w-4" />
              </>
            ) : (
              <>
                <ChevronLeft className="h-4 w-4" />
                <span>Options</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Stage Area + Collapsible Sliding Side Options Drawer */}
      <div className="relative flex w-full items-stretch">
        {/* Panoramic Interactive Stage Canvas */}
        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[24px] border border-white/18 bg-[#091016] shadow-2xl sm:aspect-[16/9]">
          <canvas
            ref={canvasRef}
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={handleCanvasPointerUp}
            onPointerLeave={handleCanvasPointerUp}
            className="h-full w-full cursor-crosshair touch-none"
          />

          {/* Floating Right-Edge Arrow Tab on the Canvas to open/close Options Panel hands-free */}
          <button
            type="button"
            data-hand-interactive="true"
            data-hand-label={optionsOpen ? 'Close Options Drawer' : 'Open Options Drawer'}
            onClick={() => setOptionsOpen((open) => !open)}
            aria-label={optionsOpen ? 'Hide studio options panel' : 'Open studio options panel'}
            className="glass-panel-dark absolute top-1/2 right-0 z-20 flex h-20 w-9 -translate-y-1/2 flex-col items-center justify-center rounded-l-2xl border-r-0 text-white transition-all hover:w-11 hover:border-sky-300/60"
          >
            {optionsOpen ? (
              <ChevronRight className="h-5 w-5 text-sky-300" />
            ) : (
              <ChevronLeft className="h-5 w-5 text-sky-300" />
            )}
          </button>

          {/* Tap-to-Lock Pen/Stick Color Guidance Banner */}
          {pickingObjectColor && (
            <div className="glass-panel-dark absolute top-4 left-1/2 z-20 flex -translate-x-1/2 items-center gap-3 rounded-2xl border-amber-400/60 px-4 py-2.5 shadow-2xl">
              <Crosshair className="h-4 w-4 text-amber-300" />
              <span className="text-xs font-semibold text-white whitespace-nowrap">
                Hold your pen, stick, or object up and click directly on it
              </span>
              <button
                type="button"
                onClick={() => setPickingObjectColor(false)}
                className="rounded-lg bg-white/15 px-2.5 py-1 text-xs font-medium text-white hover:bg-white/25"
              >
                Cancel
              </button>
            </div>
          )}

          {/* Live Visual Hand Demo Cue + Slow/Normal Speed Switcher */}
          {activeDemoCue && (
            <div className="glass-panel-dark absolute bottom-4 left-1/2 z-20 flex max-w-[calc(100%-2rem)] -translate-x-1/2 flex-wrap items-center gap-3 rounded-2xl border-sky-400/45 px-4 py-2.5 shadow-2xl">
              <Hand className="h-4 w-4 shrink-0 text-sky-300" />
              <div className="text-left">
                <div className="text-xs font-semibold text-white whitespace-nowrap">
                  Visual Demo: {activeDemoCue.label}
                </div>
                <div className="text-[11px] text-sky-200">
                  L: {activeDemoCue.leftCue} · R: {activeDemoCue.rightCue}
                </div>
              </div>
              <div className="flex items-center gap-1 rounded-lg border border-white/14 bg-white/6 p-0.5">
                {DEMO_SPEED_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      setStageDemoSpeed(opt.value);
                      const activeDemo = stageDemos.find((d) => d.id === playingDemoId) ?? stageDemos[0];
                      toggleStageDemo(activeDemo, opt.value);
                    }}
                    className={`rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                      stageDemoSpeed === opt.value
                        ? 'bg-white text-[#0B1217]'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Browser Audio Autoplay Unlock Banner (shown only if Web Audio is suspended) */}
          {audioState !== 'running' && !activeDemoCue && (
            <div className="glass-panel-dark absolute bottom-4 left-1/2 z-10 flex -translate-x-1/2 items-center gap-3 rounded-2xl border-amber-400/45 px-4 py-2.5 shadow-2xl">
              <Volume2 className="h-4 w-4 text-amber-300" />
              <span className="text-xs font-medium text-white whitespace-nowrap">
                Browser audio is muted until tapped
              </span>
              <button
                type="button"
                onClick={() => {
                  void audioEngine.unlock().then(() => {
                    audioEngine.playInstrumentPreview(instrumentId);
                  });
                }}
                className="rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-[#0B1217] hover:bg-slate-100 whitespace-nowrap"
              >
                Enable Sound
              </button>
            </div>
          )}

          {/* AI Face Cutout Loading Hint (auto-hides once ready) */}
          {backgroundMode !== 'real' && keepRealFace && isCamActive && segStatus === 'loading' && !isRecording && (
            <div className="glass-panel-dark pointer-events-none absolute top-4 left-6 flex items-center gap-2 rounded-xl border-sky-400/35 px-3.5 py-2 text-xs text-sky-200">
              <UserCheck className="h-3.5 w-3.5 text-sky-300" />
              <span>Preparing AI Real-Face Cutout…</span>
            </div>
          )}

          {/* Top-Left Live Recording Scrim Banner (only when actively recording) */}
          {isRecording && (
            <div className="glass-panel-dark pointer-events-none absolute top-4 left-6 flex items-center gap-2.5 rounded-xl border-rose-400/40 px-3.5 py-2">
              <Disc className="h-4 w-4 text-rose-400" />
              <span className="text-xs font-semibold text-white">Recording Stereo WAV</span>
              <span className="font-mono text-xs font-semibold text-rose-300 tabular-nums">
                {formatDuration(recordingSeconds)}
              </span>
              <span className="hidden text-[11px] text-slate-400 sm:inline">
                · Hold Fist 1.2s to Stop
              </span>
            </div>
          )}

          {/* Camera Standby Prompt overlay if webcam not turned on yet */}
          {!isCamActive && (
            <div className="glass-panel-dark absolute top-4 right-12 flex items-center gap-3 rounded-xl px-3.5 py-2">
              <span className="hidden text-xs text-slate-300 sm:inline">Click or drag canvas ·</span>
              <button
                type="button"
                data-hand-interactive="true"
                data-hand-label="Enable Webcam Tracking"
                onClick={() => void onStartCamera()}
                className="flex items-center gap-1.5 rounded-lg bg-white px-3 py-1 text-xs font-semibold text-[#0B1217] hover:bg-slate-100 whitespace-nowrap"
              >
                <Camera className="h-3.5 w-3.5" />
                <span>Start Cam</span>
              </button>
            </div>
          )}

          {/* Sliding Frosted Side Options Drawer (Hidden while playing, opens smoothly via Arrow Button) */}
          <AnimatePresence>
            {optionsOpen && (
              <motion.aside
                initial={{ x: '100%', opacity: 0.4 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: '100%', opacity: 0.4 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="glass-panel-dark absolute top-3 right-3 bottom-3 z-30 flex w-[min(330px,calc(100%-1.5rem))] flex-col justify-between overflow-y-auto rounded-[22px] p-4 shadow-2xl"
              >
                <div className="flex flex-col gap-4">
                  {/* Drawer Header with Close Arrow */}
                  <div className="flex items-center justify-between border-b border-white/12 pb-3">
                    <div>
                      <div className="font-display text-sm font-semibold text-white">
                        Studio Options
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Pinch or click controls · Hide to play full screen
                      </div>
                    </div>
                    <button
                      type="button"
                      data-hand-interactive="true"
                      data-hand-label="Hide Options Panel"
                      onClick={() => setOptionsOpen(false)}
                      aria-label="Hide options panel"
                      className="glass-button flex h-9 w-9 items-center justify-center rounded-xl text-white"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Input Tracking Mode: Hand + Pen/Stick/Object Detection */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
                        <Wand2 className="h-3.5 w-3.5 text-amber-300" />
                        <span>Play With</span>
                      </span>
                      {lockedColorHex && (
                        <span className="flex items-center gap-1.5 text-[11px] text-emerald-300">
                          <span
                            className="inline-block h-2.5 w-2.5 rounded-full border border-white/60"
                            style={{ backgroundColor: lockedColorHex }}
                          />
                          <span>Stick Locked</span>
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/12 bg-white/6 p-1">
                      {(
                        [
                          { id: 'both', label: 'Hand + Stick' },
                          { id: 'hand', label: 'Hand' },
                          { id: 'object', label: 'Stick / Pen' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          data-hand-interactive="true"
                          data-hand-label={`Track ${opt.label}`}
                          onClick={() => setTrackingMode(opt.id)}
                          className={`rounded-lg py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                            trackingMode === opt.id
                              ? 'bg-white text-[#0B1217]'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>

                    {trackingMode !== 'hand' && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          data-hand-interactive="true"
                          data-hand-label="Lock Pen or Stick Color"
                          onClick={() => {
                            if (!isCamActive) {
                              void onStartCamera().then((ok) => {
                                if (ok) {
                                  setOptionsOpen(false);
                                  setPickingObjectColor(true);
                                }
                              });
                            } else {
                              setOptionsOpen(false);
                              setPickingObjectColor(true);
                            }
                          }}
                          className="glass-button flex min-h-[34px] flex-1 items-center justify-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11px] font-medium text-white whitespace-nowrap"
                        >
                          <Crosshair className="h-3.5 w-3.5 text-amber-300" />
                          <span>Pick Pen / Stick on Cam</span>
                        </button>

                        {lockedColorHex && (
                          <button
                            type="button"
                            data-hand-interactive="true"
                            data-hand-label="Reset Auto Stick Detection"
                            onClick={() => {
                              objectStickTracker.clearColorTarget();
                              setLockedColorHex(null);
                            }}
                            className="glass-button min-h-[34px] rounded-xl px-2.5 py-1.5 text-[11px] font-medium text-slate-300 hover:text-white whitespace-nowrap"
                          >
                            Auto
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Stage Background: Real Cam / Funny Boy Emoji / Instrument-Matched Stage with Real Face */}
                  <div className="space-y-2 border-t border-white/10 pt-3">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
                        <Smile className="h-3.5 w-3.5 text-amber-300" />
                        <span>Stage Background</span>
                      </span>
                      {backgroundMode !== 'real' && (
                        <button
                          type="button"
                          data-hand-interactive="true"
                          data-hand-label={keepRealFace ? 'Hide Real Face' : 'Keep Real Face'}
                          onClick={() => setKeepRealFace((v) => !v)}
                          className={`rounded-lg px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                            keepRealFace
                              ? 'bg-emerald-400/20 text-emerald-200 border border-emerald-400/40'
                              : 'border border-white/14 bg-white/8 text-slate-300'
                          }`}
                        >
                          Real Face: {keepRealFace ? 'On' : 'Off'}
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/12 bg-white/6 p-1">
                      {(
                        [
                          { id: 'real', label: 'Real Cam' },
                          { id: 'funny-boy', label: 'Funny Boy' },
                          { id: 'instrument-stage', label: 'Stage' },
                        ] as const
                      ).map((bg) => (
                        <button
                          key={bg.id}
                          type="button"
                          data-hand-interactive="true"
                          data-hand-label={`Background ${bg.label}`}
                          onClick={() => setBackgroundMode(bg.id)}
                          className={`rounded-lg py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                            backgroundMode === bg.id
                              ? 'bg-white text-[#0B1217]'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          {bg.label}
                        </button>
                      ))}
                    </div>

                    {backgroundMode === 'funny-boy' && (
                      <div className="grid grid-cols-3 gap-1">
                        {(
                          [
                            { id: 'cheeky', label: '😜 Cheeky' },
                            { id: 'silly', label: '🤪 Silly' },
                            { id: 'rockstar', label: '😎 DJ Boy' },
                          ] as const
                        ).map((m) => (
                          <button
                            key={m.id}
                            type="button"
                            data-hand-interactive="true"
                            data-hand-label={`Funny Boy ${m.label}`}
                            onClick={() => setFunnyBoyMood(m.id)}
                            className={`rounded-lg border py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                              funnyBoyMood === m.id
                                ? 'border-amber-400/60 bg-amber-400/18 text-white'
                                : 'border-white/10 bg-white/4 text-slate-300 hover:text-white'
                            }`}
                          >
                            {m.label}
                          </button>
                        ))}
                      </div>
                    )}

                    {backgroundMode === 'instrument-stage' && (
                      <div className="rounded-xl border border-white/10 bg-white/5 px-2.5 py-2 text-[11px] text-slate-300">
                        <div className="font-semibold text-white">{activeStageMeta.title}</div>
                        <div className="text-slate-400">{activeStageMeta.subtitle}</div>
                      </div>
                    )}
                  </div>

                  {/* Switch Instrument */}
                  <div className="border-t border-white/10 pt-3">
                    <div className="mb-2 text-xs font-medium text-slate-300">
                      Choose Instrument
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {INSTRUMENT_LIST.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          data-hand-interactive="true"
                          data-hand-label={`Switch to ${item.shortName}`}
                          onClick={() => onChangeInstrument(item.id)}
                          className={`min-h-[36px] rounded-xl px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                            instrumentId === item.id
                              ? 'bg-white text-[#0B1217] font-semibold'
                              : 'border border-white/12 bg-white/6 text-slate-200 hover:bg-white/14'
                          }`}
                        >
                          {item.shortName}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Sample Music Demos for Active Instrument */}
                  <div className="border-t border-white/10 pt-3">
                    <div className="mb-2 text-xs font-medium text-slate-300">
                      Sample Music & Hand Demo ({activeInst.shortName})
                    </div>
                    <div className="flex flex-col gap-1.5">
                      {stageDemos.map((demo) => {
                        const playing = playingDemoId === demo.id;
                        return (
                          <button
                            key={demo.id}
                            type="button"
                            data-hand-interactive="true"
                            data-hand-label={playing ? `Stop ${demo.title}` : `Play ${demo.title}`}
                            onClick={() => toggleStageDemo(demo)}
                            className={`flex min-h-[38px] items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition-colors ${
                              playing
                                ? 'bg-rose-500 text-white'
                                : 'border border-white/12 bg-white/6 text-slate-200 hover:bg-white/14'
                            }`}
                          >
                            <span className="truncate font-medium">{demo.title}</span>
                            {playing ? (
                              <Square className="h-3.5 w-3.5 shrink-0 fill-current" />
                            ) : (
                              <Play className="h-3.5 w-3.5 shrink-0 text-sky-300 fill-current" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Visualizer Mode & Skeleton Toggle */}
                  <div className="space-y-2.5 border-t border-white/10 pt-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-slate-300">Visualizer</span>
                      <button
                        type="button"
                        data-hand-interactive="true"
                        data-hand-label={showSkeleton ? 'Hide Skeleton' : 'Show Skeleton'}
                        onClick={() => setShowSkeleton((s) => !s)}
                        className="glass-button flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-medium text-white"
                      >
                        {showSkeleton ? (
                          <Eye className="h-3 w-3 text-sky-300" />
                        ) : (
                          <EyeOff className="h-3 w-3 text-slate-400" />
                        )}
                        <span>Skeleton {showSkeleton ? 'On' : 'Off'}</span>
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/12 bg-white/6 p-1">
                      {(
                        [
                          { id: 'neon-waves', label: 'Neon' },
                          { id: 'stereo-aurora', label: 'Aurora' },
                          { id: 'clean-glass', label: 'Clean' },
                        ] as const
                      ).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          data-hand-interactive="true"
                          data-hand-label={`Visualizer ${m.label}`}
                          onClick={() => setVisualizerMode(m.id)}
                          className={`rounded-lg py-1.5 text-xs font-medium transition-colors ${
                            visualizerMode === m.id
                              ? 'bg-white text-[#0B1217]'
                              : 'text-slate-300 hover:text-white'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Pinch-Draggable Sliders */}
                  <div className="space-y-3.5 border-t border-white/10 pt-3">
                    <GlassSlider
                      label="Master Volume"
                      value={masterVolume}
                      min={0}
                      max={100}
                      unit="%"
                      accentClass="bg-gradient-to-r from-sky-400 to-cyan-300"
                      onChange={onVolumeChange}
                    />

                    <GlassSlider
                      label="Strike Sensitivity"
                      value={sensitivity}
                      min={1}
                      max={10}
                      step={1}
                      unit="/10"
                      accentClass="bg-gradient-to-r from-amber-400 to-rose-400"
                      onChange={setSensitivity}
                    />

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
                          <Timer className="h-3.5 w-3.5 text-sky-300" />
                          <span>Metronome</span>
                        </span>
                        <button
                          type="button"
                          data-hand-interactive="true"
                          data-hand-label={metronomeOn ? 'Stop Metronome' : 'Start Metronome'}
                          onClick={() => setMetronomeOn((m) => !m)}
                          className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                            metronomeOn
                              ? 'bg-sky-400 text-[#0B1217]'
                              : 'border border-white/14 bg-white/8 text-slate-200 hover:bg-white/15'
                          }`}
                        >
                          {metronomeOn ? 'On' : 'Off'}
                        </button>
                      </div>
                      <GlassSlider
                        label="Tempo"
                        value={bpm}
                        min={60}
                        max={160}
                        step={2}
                        unit=" BPM"
                        accentClass="bg-gradient-to-r from-violet-400 to-sky-400"
                        onChange={setBpm}
                      />
                    </div>
                  </div>
                </div>

                {/* Bottom Actions inside Drawer */}
                <div className="mt-4 flex flex-col gap-2 border-t border-white/10 pt-3">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      data-hand-interactive="true"
                      data-hand-label="Test Sound"
                      onClick={() => {
                        void audioEngine.unlock().then(() => {
                          audioEngine.playInstrumentPreview(instrumentId);
                        });
                      }}
                      className="glass-button flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-white whitespace-nowrap"
                    >
                      <Volume2 className="h-3.5 w-3.5 text-amber-300" />
                      <span>Test Audio</span>
                    </button>

                    <button
                      type="button"
                      data-hand-interactive="true"
                      data-hand-label="Open Music Files"
                      onClick={onOpenFiles}
                      className="glass-button flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-white whitespace-nowrap"
                    >
                      <FileMusic className="h-3.5 w-3.5 text-sky-300" />
                      <span>Files</span>
                    </button>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>Stereo PCM WAV</span>
                    <span className="flex items-center gap-1 font-mono text-slate-300">
                      <Sparkles className="h-3 w-3 text-amber-300" />
                      <span>{isCamActive ? `${handOS.fps} FPS` : 'Direct Audio'}</span>
                    </span>
                  </div>
                </div>
              </motion.aside>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Compact Bottom Hint / Chord Selector Strip */}
      {instrumentId === 'guitar' ? (
        <div className="glass-panel flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-2.5">
          <span className="text-xs font-medium text-slate-300">
            Guitar Chords (Left Hand 0–5 fingers or pinch):
          </span>
          <div className="flex flex-wrap gap-1.5">
            {CHORD_ORDER.map((ch) => (
              <button
                key={ch}
                type="button"
                data-hand-interactive="true"
                data-hand-label={`Chord ${ch}`}
                onClick={() => {
                  setActiveChord(ch);
                  void audioEngine.unlock().then(() => {
                    audioEngine.strumGuitarChord(ch, 'down', 0.78);
                    for (let i = 0; i < 6; i++) stringVibrationRef.current[i] = 0.85;
                  });
                }}
                className={`rounded-lg px-3 py-1.5 font-mono text-xs font-semibold transition-colors ${
                  activeChord === ch
                    ? 'bg-white text-[#0B1217]'
                    : 'border border-white/14 bg-white/6 text-white hover:bg-white/15'
                }`}
              >
                {ch}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="glass-panel flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-2.5 text-xs text-slate-300">
          <span>
            Use the right-edge arrow button to open options anytime · Pinch left edge for Air Volume.
          </span>
          <span className="font-mono text-slate-200">
            {activeInst.keyboardHints.map((k) => `${k.key}: ${k.label}`).join(' · ')}
          </span>
        </div>
      )}
    </div>
  );
}

function drawTablaDrum(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  title: string,
  sub: string,
  accent: string,
  dpr: number
) {
  ctx.save();
  // Outer rim (Chanti)
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(13, 21, 28, 0.62)';
  ctx.fill();
  ctx.lineWidth = 2.6 * dpr;
  ctx.strokeStyle = accent;
  ctx.stroke();

  // Mid ring (Maidan)
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.72, 0, Math.PI * 2);
  ctx.lineWidth = 1.2 * dpr;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.stroke();

  // Inner black Syahi spot
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.36, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(5, 9, 13, 0.85)';
  ctx.fill();
  ctx.lineWidth = 1.4 * dpr;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `600 ${12 * dpr}px "Outfit", sans-serif`;
  ctx.fillText(title, cx, cy + r + 22 * dpr);
  ctx.fillStyle = 'rgba(203, 213, 225, 0.78)';
  ctx.font = `400 ${10 * dpr}px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText(sub, cx, cy + r + 38 * dpr);
  ctx.restore();
}
