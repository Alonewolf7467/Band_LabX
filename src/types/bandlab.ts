export type AppStep =
  | 'welcome'
  | 'instruments'
  | 'record-prompt'
  | 'guide'
  | 'stage'
  | 'files'
  | 'python';

export type InstrumentId =
  | 'guitar'
  | 'tabla'
  | 'drums'
  | 'piano'
  | 'handpan'
  | 'harp'
  | 'marimba'
  | 'theremin'
  | 'sitar';

export type VisualizerMode = 'neon-waves' | 'stereo-aurora' | 'clean-glass';

export type GuitarChord = 'Em' | 'G' | 'C' | 'D' | 'Am' | 'F';

export type TablaStroke = 'ghe' | 'ka' | 'dha' | 'na' | 'tin' | 'tun';

export type DrumPadId = 'hihat' | 'snare' | 'crash' | 'tom' | 'kick';

export interface HandLandmark {
  x: number;
  y: number;
  z: number;
}

export interface TrackedHand {
  id: string;
  handedness: 'Left' | 'Right';
  landmarks: HandLandmark[];
  /** Mirrored normalized coordinates [0..1] suitable for screen overlay */
  indexTip: { x: number; y: number };
  thumbTip: { x: number; y: number };
  middleTip: { x: number; y: number };
  wrist: { x: number; y: number };
  palmCenter: { x: number; y: number };
  pinchDistance: number;
  isPinching: boolean;
  isFist: boolean;
  isOpenPalm: boolean;
  isPeaceSign: boolean;
  extendedFingers: [boolean, boolean, boolean, boolean, boolean];
  fingerCount: number;
  velocityX: number;
  velocityY: number;
  speed: number;
  confidence: number;
}

export interface HandOSState {
  cameraStatus: 'idle' | 'initializing' | 'active' | 'denied' | 'error';
  cameraError: string | null;
  modelReady: boolean;
  hands: TrackedHand[];
  cursor: {
    x: number;
    y: number;
    visible: boolean;
    isPinching: boolean;
    isDragging: boolean;
    hoveredLabel: string | null;
  };
  airVolumeActive: boolean;
  stopHoldProgress: number; // 0 to 1
  detectedGestureLabel: string;
  fps: number;
}

export interface SavedTrack {
  id: string;
  name: string;
  instrument: InstrumentId;
  durationSec: number;
  fileSizeBytes: number;
  createdAt: number;
  starred: boolean;
  sampleRate: number;
  waveform: number[];
  blob: Blob;
}

export interface GestureGuideItem {
  gesture: string;
  hand: 'Left Hand' | 'Right Hand' | 'Either Hand' | 'Both Hands';
  action: string;
  tip: string;
}

export interface InstrumentMeta {
  id: InstrumentId;
  name: string;
  shortName: string;
  category: string;
  tagline: string;
  description: string;
  accentColor: string;
  secondaryColor: string;
  leftHandSummary: string;
  rightHandSummary: string;
  gestures: GestureGuideItem[];
  keyboardHints: Array<{ key: string; label: string }>;
}

export interface StageHitEvent {
  id: number;
  instrument: InstrumentId;
  zone: string;
  label: string;
  x: number; // 0..1
  y: number; // 0..1
  velocity: number; // 0..1
  color: string;
  timestamp: number;
}
