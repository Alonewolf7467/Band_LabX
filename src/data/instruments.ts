import { GestureGuideItem, GuitarChord, InstrumentId, InstrumentMeta } from '../types/bandlab';

export const UNIVERSAL_HAND_GESTURES: GestureGuideItem[] = [
  {
    gesture: 'Index Point',
    hand: 'Either Hand',
    action: 'Move Air Cursor across all screens',
    tip: 'Keep your index finger raised and steady to aim at any glass button or card.',
  },
  {
    gesture: 'Thumb + Index Pinch',
    hand: 'Either Hand',
    action: 'Click, select instruments, toggle options',
    tip: 'Bring thumb and index fingertips together cleanly like a tactile click.',
  },
  {
    gesture: 'Pinch & Hold + Move',
    hand: 'Either Hand',
    action: 'Drag volume fader, sensitivity, BPM & audio scrubber',
    tip: 'Pinch directly over any slider rail and slide left/right or up/down in mid-air.',
  },
  {
    gesture: 'Left Pinch Spread (Air Volume)',
    hand: 'Left Hand',
    action: 'Live Master Volume modulation while playing',
    tip: 'Pinch and raise/lower your left hand on the left volume rail to smoothly fade volume.',
  },
  {
    gesture: 'Closed Fist Hold (1.2s)',
    hand: 'Either Hand',
    action: 'Stop active recording & auto-save track',
    tip: 'Hold a steady closed fist until the frosted ring completes to end & save your take.',
  },
  {
    gesture: 'Hold Any Pen / Stick / Object',
    hand: 'Either Hand',
    action: 'Play strings, drums, tabla & keys effortlessly alongside hands',
    tip: 'Works automatically in Hand + Stick mode; open Options → Pick Pen / Stick on Cam to lock any pen or object color.',
  },
];

export const INSTRUMENTS: Record<InstrumentId, InstrumentMeta> = {
  guitar: {
    id: 'guitar',
    name: 'Acoustic Guitar',
    shortName: 'Guitar',
    category: 'Plucked Strings',
    tagline: '6-string physical strum & left-hand chord shaping',
    description:
      'Shape chords effortlessly with your left-hand finger count while sweeping your right hand across six responsive glowing acoustic strings.',
    accentColor: '#38BDF8',
    secondaryColor: '#F59E0B',
    leftHandSummary: 'Finger count selects chords (Em, G, C, D, Am, F)',
    rightHandSummary: 'Sweep vertically across strings to pluck or full-strum',
    gestures: [
      {
        gesture: '1–5 Fingers / Fist (Left Hand)',
        hand: 'Left Hand',
        action: 'Switches active chord voicing in real time',
        tip: '0=Em · 1=G · 2=C · 3=D · 4=Am · 5=F major.',
      },
      {
        gesture: 'Vertical Air Strum (Right Hand)',
        hand: 'Right Hand',
        action: 'Plucks individual strings or strums full chords',
        tip: 'Faster hand sweep increases string brightness and acoustic attack velocity.',
      },
      {
        gesture: 'Single Fingertip Crossing',
        hand: 'Right Hand',
        action: 'Arpeggiate individual strings cleanly',
        tip: 'Move slowly across one string at a time for expressive fingerpicking.',
      },
    ],
    keyboardHints: [
      { key: '1-6', label: 'Pluck Strings 1–6' },
      { key: 'Space', label: 'Full Down-Strum' },
      { key: 'Q W E R T Y', label: 'Chords Em G C D Am F' },
    ],
  },
  tabla: {
    id: 'tabla',
    name: 'Classical Tabla',
    shortName: 'Tabla',
    category: 'Tuned Hand Percussion',
    tagline: 'Dual Dayan & Bayan membranes with palm pitch bend',
    description:
      'Perform classical Indian percussion with resonant Bayan bass modulation on the left drum and crisp harmonic Dayan strokes on the right.',
    accentColor: '#F59E0B',
    secondaryColor: '#FB7185',
    leftHandSummary: 'Strike Bayan bass drum (Ghe, Ka) + spread hand to bend pitch',
    rightHandSummary: 'Strike Dayan treble zones (Na rim, Tin ring, Tun center)',
    gestures: [
      {
        gesture: 'Downward Palm / Finger Tap (Left)',
        hand: 'Left Hand',
        action: 'Triggers resonant Bayan bass (Ghe) or muted Ka slap',
        tip: 'Open fingers produce resonant Ghe; closed fingers play crisp muted Ka.',
      },
      {
        gesture: 'Finger Spread Width (Left)',
        hand: 'Left Hand',
        action: 'Bends Bayan bass pitch smoothly upward',
        tip: 'Wider hand stretch raises the bass resonance glide like wrist pressure.',
      },
      {
        gesture: 'Zone Strike on Dayan (Right)',
        hand: 'Right Hand',
        action: 'Plays Na (rim), Tin (mid), or Tun (open center)',
        tip: 'Strike both drums simultaneously to trigger rich Dha resonance.',
      },
    ],
    keyboardHints: [
      { key: 'A / S', label: 'Bayan Ghe / Ka' },
      { key: 'D', label: 'Combined Dha' },
      { key: 'J / K / L', label: 'Dayan Na / Tin / Tun' },
    ],
  },
  drums: {
    id: 'drums',
    name: 'Virtual Drumsticks',
    shortName: 'Drumsticks',
    category: 'Spatial Air Drum Kit',
    tagline: '5-zone velocity air drums with animated virtual sticks',
    description:
      'Wield luminous virtual drumsticks anchored to your wrists and index fingers to smash Hi-Hat, Snare, Crash, Mid Tom, and Kick in mid-air.',
    accentColor: '#FB7185',
    secondaryColor: '#38BDF8',
    leftHandSummary: 'Left virtual stick strikes Hi-Hat, Snare & Left Crash',
    rightHandSummary: 'Right virtual stick strikes Tom, Crash, Snare & Kick zone',
    gestures: [
      {
        gesture: 'Fast Downward Stick Swing',
        hand: 'Both Hands',
        action: 'Triggers velocity-scaled drum impact in target zone',
        tip: 'Snap your wrist downward sharply for punchy accent hits.',
      },
      {
        gesture: 'Alternating Left/Right Strikes',
        hand: 'Both Hands',
        action: 'Plays rapid drum rolls and snare-hihat grooves',
        tip: 'Keep hands slightly above the pad horizon before swinging down.',
      },
      {
        gesture: 'Center Low Dip',
        hand: 'Either Hand',
        action: 'Fires deep studio Bass Kick punch',
        tip: 'Dip either stick into the bottom-center Kick ring for tight low end.',
      },
    ],
    keyboardHints: [
      { key: 'A', label: 'Hi-Hat' },
      { key: 'S', label: 'Snare' },
      { key: 'D / Space', label: 'Bass Kick' },
      { key: 'F / G', label: 'Mid Tom / Crash' },
    ],
  },
  piano: {
    id: 'piano',
    name: 'Air Piano Keys',
    shortName: 'Air Piano',
    category: 'Polyphonic Melodic',
    tagline: 'Floating glass octave keys triggered by fingertip dips',
    description:
      'Glide both hands across an illuminated floating C-Major stereo keyboard—dip fingertips downward to play melodies, harmonies, and warm chords.',
    accentColor: '#A78BFA',
    secondaryColor: '#38BDF8',
    leftHandSummary: 'Lower octave bass notes & warm root harmony',
    rightHandSummary: 'Upper melody notes with velocity brightness',
    gestures: [
      {
        gesture: 'Downward Fingertip Press',
        hand: 'Both Hands',
        action: 'Strikes the floating glass piano key beneath your finger',
        tip: 'Faster downward motion produces brighter piano hammer harmonics.',
      },
      {
        gesture: 'Two-Hand Chord Dip',
        hand: 'Both Hands',
        action: 'Plays simultaneous polyphonic left + right harmonies',
        tip: 'Lower both index fingers together over root + fifth keys.',
      },
    ],
    keyboardHints: [
      { key: 'A S D F G H J K', label: 'C4 to C5 Scale Keys' },
    ],
  },
  handpan: {
    id: 'handpan',
    name: 'Resonant Handpan',
    shortName: 'Handpan',
    category: 'Harmonic Steel Percussion',
    tagline: '8 radial D-Kurd tone petals with shimmering stereo bloom',
    description:
      'Tap eight glowing radial steel petals arranged around a deep central Ding dome for meditative, perfectly in-tune ambient rhythms.',
    accentColor: '#34D399',
    secondaryColor: '#38BDF8',
    leftHandSummary: 'Tap left harmonic tone fields & center Ding bass dome',
    rightHandSummary: 'Tap right treble tone fields for flowing arpeggios',
    gestures: [
      {
        gesture: 'Quick Fingertip Tap in Petal',
        hand: 'Both Hands',
        action: 'Rings the harmonic steel note with stereo shimmer',
        tip: 'Every petal belongs to the D Kurd scale—every combination sounds musical.',
      },
      {
        gesture: 'Center Dome Strike',
        hand: 'Either Hand',
        action: 'Plays the deep resonant D3 Ding fundamental',
        tip: 'Anchor your groove with the center dome between outer petal taps.',
      },
    ],
    keyboardHints: [
      { key: 'Space', label: 'Center D3 Ding' },
      { key: '1–8', label: 'Outer Harmonic Petals' },
    ],
  },
  harp: {
    id: 'harp',
    name: 'Concert Harp',
    shortName: 'Harp',
    category: 'Glissando Strings',
    tagline: '12 shimmering vertical strings for flowing air glissandos',
    description:
      'Sweep either hand smoothly left or right across twelve golden vertical harp strings to paint dreamy glissandos, or pluck individual notes with gentle precision.',
    accentColor: '#FBBF24',
    secondaryColor: '#38BDF8',
    leftHandSummary: 'Pluck warm lower bass strings or raise palm to add octave shimmer',
    rightHandSummary: 'Glide horizontally across strings to sweep harp glissandos',
    gestures: [
      {
        gesture: 'Horizontal Air Sweep (Glissando)',
        hand: 'Right Hand',
        action: 'Sweeps across consecutive golden harp strings in a flowing wave',
        tip: 'Glide slowly left-to-right for dreamy arpeggios, or right-to-left to descend.',
      },
      {
        gesture: 'Gentle Single-String Pluck',
        hand: 'Either Hand',
        action: 'Plucks a single resonant concert harp note cleanly',
        tip: 'Cross just one vertical string line with your fingertip for delicate melodies.',
      },
      {
        gesture: 'Left Hand Bass + Right Sweep',
        hand: 'Both Hands',
        action: 'Pairs deep left harp roots with sparkling upper treble runs',
        tip: 'Tap a left-side bass string first, then glide your right hand across the upper strings.',
      },
    ],
    keyboardHints: [
      { key: '1–0 / - =', label: 'Pluck Harp Strings 1–12' },
      { key: 'Space', label: 'Full Golden Glissando' },
    ],
  },
  marimba: {
    id: 'marimba',
    name: 'Wooden Marimba',
    shortName: 'Marimba',
    category: 'Acoustic Mallet Percussion',
    tagline: '8 resonant rosewood bars with glowing dual virtual mallets',
    description:
      'Play warm acoustic rosewood marimba bars using animated dual mallets anchored to your hands—or grab two real pens/sticks for tactile concert percussion.',
    accentColor: '#F97316',
    secondaryColor: '#FBBF24',
    leftHandSummary: 'Left mallet strikes warm low rosewood bars (C4–F4)',
    rightHandSummary: 'Right mallet strikes bright upper bars (G4–C5) & rolls',
    gestures: [
      {
        gesture: 'Downward Mallet Bounce',
        hand: 'Both Hands',
        action: 'Strikes the glowing rosewood bar directly beneath your mallet tip',
        tip: 'Bounce lightly from wrist height like holding real wooden mallets.',
      },
      {
        gesture: 'Two-Mallet Harmony Strike',
        hand: 'Both Hands',
        action: 'Plays lush wooden third & fifth chords simultaneously',
        tip: 'Drop both left and right hands together over two bars spaced apart.',
      },
      {
        gesture: 'Alternating Left/Right Roll',
        hand: 'Both Hands',
        action: 'Creates warm shimmering marimba rolls on any bar',
        tip: 'Alternate quick gentle dips with hands or real pens/sticks in Hand + Stick mode.',
      },
    ],
    keyboardHints: [
      { key: 'A S D F G H J K', label: 'Strike Rosewood Bars C4–C5' },
    ],
  },
  theremin: {
    id: 'theremin',
    name: 'Cosmic Theremin',
    shortName: 'Theremin',
    category: 'Continuous Air Synth',
    tagline: 'Touchless electromagnetic pitch & volume wave sculpting',
    description:
      'Sculpt ethereal sci-fi and classical vocal tones in thin air—glide your right hand left-to-right for continuous pitch while raising your left hand to swell volume and vibrato.',
    accentColor: '#22D3EE',
    secondaryColor: '#C084FC',
    leftHandSummary: 'Raise or lower left hand to swell expression & shimmer depth',
    rightHandSummary: 'Glide right hand horizontally across pitch field to sing melodies',
    gestures: [
      {
        gesture: 'Horizontal Pitch Glide',
        hand: 'Right Hand',
        action: 'Smoothly sweeps singing theremin pitch across a musical scale',
        tip: 'Move right for higher notes and left for deeper resonant tones.',
      },
      {
        gesture: 'Left Hand Volume Swell',
        hand: 'Left Hand',
        action: 'Raises expression intensity and rich cosmic harmonic glow',
        tip: 'Lift your left hand smoothly upward as you hold a note to bloom its volume.',
      },
      {
        gesture: 'Gentle Hand Tremble (Vibrato)',
        hand: 'Right Hand',
        action: 'Adds expressive singing vibrato shimmer to sustained notes',
        tip: 'Wiggle your right fingertip gently in place over any note line.',
      },
    ],
    keyboardHints: [
      { key: 'A S D F G H J K', label: 'Play Pitch Ribbon Notes' },
    ],
  },
  sitar: {
    id: 'sitar',
    name: 'Classical Sitar',
    shortName: 'Sitar',
    category: 'Sympathetic Raga Strings',
    tagline: 'Resonant Raga Yaman frets with Tanpura drone & pitch meend',
    description:
      'Pluck shimmering metallic sitar melody strings backed by a warm Tanpura drone. Sweep across the 7 Raga Yaman frets and lift upward for soulful classical pitch bends.',
    accentColor: '#E879F9',
    secondaryColor: '#F59E0B',
    leftHandSummary: 'Lift left hand height to bend string pitch upward (Meend)',
    rightHandSummary: 'Pluck across glowing Raga Yaman frets & trigger Tanpura drone',
    gestures: [
      {
        gesture: 'Fret Zone Pluck (Sa–Ni)',
        hand: 'Right Hand',
        action: 'Strikes shimmering sitar melody notes along the Raga Yaman scale',
        tip: 'Tap or sweep across the glowing fret bars from Sa (low) to upper Sa.',
      },
      {
        gesture: 'Upward Pitch Pull (Meend)',
        hand: 'Left Hand',
        action: 'Glides the active sitar note smoothly upward like pulling a brass wire',
        tip: 'Raise your left hand higher on the stage while plucking with your right hand.',
      },
      {
        gesture: 'Tanpura Drone Pulse',
        hand: 'Either Hand',
        action: 'Triggers warm sympathetic Sa–Pa drone resonance underneath your melody',
        tip: 'Tap the bottom-left Drone zone or press Space to sustain the classical bed.',
      },
    ],
    keyboardHints: [
      { key: 'A S D F G H J K', label: 'Raga Yaman (Sa Re Ga Ma Pa Dha Ni Sa)' },
      { key: 'Space', label: 'Tanpura Resonance Drone' },
    ],
  },
};

export const INSTRUMENT_LIST: InstrumentMeta[] = [
  INSTRUMENTS.guitar,
  INSTRUMENTS.tabla,
  INSTRUMENTS.drums,
  INSTRUMENTS.piano,
  INSTRUMENTS.handpan,
  INSTRUMENTS.harp,
  INSTRUMENTS.marimba,
  INSTRUMENTS.theremin,
  INSTRUMENTS.sitar,
];

export const GUITAR_CHORDS: Record<GuitarChord, { name: string; freqs: number[]; fingerHint: string }> = {
  Em: { name: 'E Minor', freqs: [82.41, 123.47, 164.81, 196.0, 246.94, 329.63], fingerHint: '0 fingers (Fist)' },
  G: { name: 'G Major', freqs: [98.0, 123.47, 146.83, 196.0, 246.94, 392.0], fingerHint: '1 finger' },
  C: { name: 'C Major', freqs: [130.81, 164.81, 196.0, 261.63, 329.63, 392.0], fingerHint: '2 fingers' },
  D: { name: 'D Major', freqs: [146.83, 220.0, 293.66, 369.99, 440.0, 587.33], fingerHint: '3 fingers' },
  Am: { name: 'A Minor', freqs: [110.0, 164.81, 220.0, 261.63, 329.63, 440.0], fingerHint: '4 fingers' },
  F: { name: 'F Major', freqs: [87.31, 130.81, 174.61, 220.0, 261.63, 349.23], fingerHint: '5 fingers (Open)' },
};

export const PIANO_NOTES = [
  { note: 'C4', freq: 261.63, key: 'A' },
  { note: 'D4', freq: 293.66, key: 'S' },
  { note: 'E4', freq: 329.63, key: 'D' },
  { note: 'F4', freq: 349.23, key: 'F' },
  { note: 'G4', freq: 392.0, key: 'G' },
  { note: 'A4', freq: 440.0, key: 'H' },
  { note: 'B4', freq: 493.88, key: 'J' },
  { note: 'C5', freq: 523.25, key: 'K' },
];

export const HANDPAN_NOTES = [
  { note: 'D3', label: 'Ding', freq: 146.83, isCenter: true },
  { note: 'A3', label: 'A3', freq: 220.0, isCenter: false },
  { note: 'Bb3', label: 'B♭3', freq: 233.08, isCenter: false },
  { note: 'C4', label: 'C4', freq: 261.63, isCenter: false },
  { note: 'D4', label: 'D4', freq: 293.66, isCenter: false },
  { note: 'E4', label: 'E4', freq: 329.63, isCenter: false },
  { note: 'F4', label: 'F4', freq: 349.23, isCenter: false },
  { note: 'G4', label: 'G4', freq: 392.0, isCenter: false },
  { note: 'A4', label: 'A4', freq: 440.0, isCenter: false },
];

// C Major Pentatonic / Diatonic Celestial Concert Harp (12 vertical strings)
export const HARP_NOTES = [
  { note: 'C3', freq: 130.81, key: '1', isRoot: true },
  { note: 'D3', freq: 146.83, key: '2', isRoot: false },
  { note: 'E3', freq: 164.81, key: '3', isRoot: false },
  { note: 'G3', freq: 196.0, key: '4', isRoot: false },
  { note: 'A3', freq: 220.0, key: '5', isRoot: false },
  { note: 'C4', freq: 261.63, key: '6', isRoot: true },
  { note: 'D4', freq: 293.66, key: '7', isRoot: false },
  { note: 'E4', freq: 329.63, key: '8', isRoot: false },
  { note: 'G4', freq: 392.0, key: '9', isRoot: false },
  { note: 'A4', freq: 440.0, key: '0', isRoot: false },
  { note: 'C5', freq: 523.25, key: '-', isRoot: true },
  { note: 'E5', freq: 659.25, key: '=', isRoot: false },
];

// Warm Rosewood Concert Marimba (8 resonant bars)
export const MARIMBA_NOTES = [
  { note: 'C4', freq: 261.63, key: 'A' },
  { note: 'D4', freq: 293.66, key: 'S' },
  { note: 'E4', freq: 329.63, key: 'D' },
  { note: 'F4', freq: 349.23, key: 'F' },
  { note: 'G4', freq: 392.0, key: 'G' },
  { note: 'A4', freq: 440.0, key: 'H' },
  { note: 'B4', freq: 493.88, key: 'J' },
  { note: 'C5', freq: 523.25, key: 'K' },
];

// Cosmic Theremin pitch scale markers (A3 to A4 melodic span)
export const THEREMIN_NOTES = [
  { note: 'A3', freq: 220.0, key: 'A' },
  { note: 'C4', freq: 261.63, key: 'S' },
  { note: 'D4', freq: 293.66, key: 'D' },
  { note: 'E4', freq: 329.63, key: 'F' },
  { note: 'G4', freq: 392.0, key: 'G' },
  { note: 'A4', freq: 440.0, key: 'H' },
  { note: 'C5', freq: 523.25, key: 'J' },
  { note: 'E5', freq: 659.25, key: 'K' },
];

// Classical Sitar Raga Yaman Scale (Sa, Re, Ga, Ma#, Pa, Dha, Ni, Sa') in C# / D tuning
export const SITAR_NOTES = [
  { note: 'Sa', western: 'D3', freq: 146.83, key: 'A' },
  { note: 'Re', western: 'E3', freq: 164.81, key: 'S' },
  { note: 'Ga', western: 'F#3', freq: 185.0, key: 'D' },
  { note: 'Ma♯', western: 'G#3', freq: 207.65, key: 'F' },
  { note: 'Pa', western: 'A3', freq: 220.0, key: 'G' },
  { note: 'Dha', western: 'B3', freq: 246.94, key: 'H' },
  { note: 'Ni', western: 'C#4', freq: 277.18, key: 'J' },
  { note: "Sa'", western: 'D4', freq: 293.66, key: 'K' },
];

