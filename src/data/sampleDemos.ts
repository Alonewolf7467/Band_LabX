import { audioEngine } from '../engine/audioEngine';
import { InstrumentId } from '../types/bandlab';
import { DemoAction, DemoStep, SampleMusicDemo } from '../utils/demoEngine';

export type { DemoAction, DemoStep, SampleMusicDemo };

/**
 * Unhurried, learner-friendly Sample Music Demos across all 9 instruments.
 * Base timings are ~900–1150ms per musical move at 1.0x so learners can watch
 * both animated Teacher Hands clearly, and even slower at the default 0.75x or 0.5x!
 */
export const SAMPLE_DEMOS: Record<InstrumentId, SampleMusicDemo[]> = {
  guitar: [
    {
      id: 'guitar_campfire',
      instrument: 'guitar',
      title: 'Campfire Acoustic Groove',
      style: 'Em → G → C → D',
      bpm: 64,
      description:
        'Watch the Left Hand change finger count (0 → 1 → 2 → 3) while the Right Hand sweeps slowly down and up across all 6 strings.',
      steps: [
        {
          delayMs: 0,
          label: 'Em Down-Strum',
          handCue: 'Left: Closed Fist (0) · Right: Slow Sweep Down',
          leftCue: 'Closed Fist (0 fingers = Em)',
          rightCue: 'Sweep smoothly down across strings',
          action: { type: 'guitar-strum', chord: 'Em', direction: 'down', velocity: 0.88 },
        },
        {
          delayMs: 1100,
          label: 'Em Up-Strum',
          handCue: 'Left: Keep Fist (0) · Right: Gentle Sweep Up',
          leftCue: 'Hold Closed Fist (Em)',
          rightCue: 'Sweep gently back up',
          action: { type: 'guitar-strum', chord: 'Em', direction: 'up', velocity: 0.74 },
        },
        {
          delayMs: 2200,
          label: 'G Major Down-Strum',
          handCue: 'Left: Raise 1 Finger (G) · Right: Sweep Down',
          leftCue: 'Raise 1 Finger (G Major)',
          rightCue: 'Sweep down across all 6 strings',
          action: { type: 'guitar-strum', chord: 'G', direction: 'down', velocity: 0.88 },
        },
        {
          delayMs: 3300,
          label: 'G Bright High Pluck',
          handCue: 'Left: Keep 1 Finger · Right: Pluck Bottom String',
          leftCue: 'Hold 1 Finger (G Major)',
          rightCue: 'Cross lowest-position high E4 string',
          action: { type: 'guitar-string', stringIdx: 5, chord: 'G', velocity: 0.84 },
        },
        {
          delayMs: 4400,
          label: 'C Major Down-Strum',
          handCue: 'Left: Raise 2 Fingers (C) · Right: Sweep Down',
          leftCue: 'Raise 2 Fingers (C Major)',
          rightCue: 'Full downward air strum',
          action: { type: 'guitar-strum', chord: 'C', direction: 'down', velocity: 0.9 },
        },
        {
          delayMs: 5500,
          label: 'D Major Down-Strum',
          handCue: 'Left: Raise 3 Fingers (D) · Right: Sweep Down',
          leftCue: 'Raise 3 Fingers (D Major)',
          rightCue: 'Full downward air strum',
          action: { type: 'guitar-strum', chord: 'D', direction: 'down', velocity: 0.9 },
        },
        {
          delayMs: 6600,
          label: 'Em Warm Resolve',
          handCue: 'Left: Closed Fist (0) · Right: Final Full Sweep Down',
          leftCue: 'Return to Closed Fist (Em)',
          rightCue: 'Slow warm down-strum finish',
          action: { type: 'guitar-strum', chord: 'Em', direction: 'down', velocity: 0.86 },
        },
      ],
    },
    {
      id: 'guitar_fingerpick',
      instrument: 'guitar',
      title: 'Slow Fingerpicked Arpeggio',
      style: 'Am → F → C',
      bpm: 60,
      description:
        'See how single fingertip crossings pluck individual strings one by one for expressive fingerstyle playing.',
      steps: [
        {
          delayMs: 0,
          label: 'Am · Bass String 6',
          handCue: 'Left: 4 Fingers (Am) · Right: Cross Top String',
          leftCue: 'Hold 4 Fingers (A Minor)',
          rightCue: 'Tap across String 6 (E2)',
          action: { type: 'guitar-string', stringIdx: 0, chord: 'Am', velocity: 0.85 },
        },
        {
          delayMs: 950,
          label: 'Am · Middle String 4',
          handCue: 'Left: Keep 4 Fingers · Right: Cross String 4',
          leftCue: 'Hold 4 Fingers (A Minor)',
          rightCue: 'Move slightly down to String 4 (D3)',
          action: { type: 'guitar-string', stringIdx: 2, chord: 'Am', velocity: 0.82 },
        },
        {
          delayMs: 1900,
          label: 'Am · String 3',
          handCue: 'Left: Keep 4 Fingers · Right: Cross String 3',
          leftCue: 'Hold 4 Fingers (A Minor)',
          rightCue: 'Cross String 3 (G3)',
          action: { type: 'guitar-string', stringIdx: 3, chord: 'Am', velocity: 0.84 },
        },
        {
          delayMs: 2850,
          label: 'F Major · Bass String 6',
          handCue: 'Left: Open 5 Fingers (F) · Right: Cross String 6',
          leftCue: 'Open all 5 Fingers (F Major)',
          rightCue: 'Pluck String 6 bass note',
          action: { type: 'guitar-string', stringIdx: 0, chord: 'F', velocity: 0.86 },
        },
        {
          delayMs: 3800,
          label: 'F Major · High String 1',
          handCue: 'Left: Open 5 Fingers · Right: Cross String 1',
          leftCue: 'Hold 5 Fingers (F Major)',
          rightCue: 'Pluck bright treble String 1',
          action: { type: 'guitar-string', stringIdx: 5, chord: 'F', velocity: 0.86 },
        },
        {
          delayMs: 4850,
          label: 'C Major Full Strum',
          handCue: 'Left: 2 Fingers (C) · Right: Gentle Down-Strum',
          leftCue: 'Show 2 Fingers (C Major)',
          rightCue: 'Sweep smoothly down all 6 strings',
          action: { type: 'guitar-strum', chord: 'C', direction: 'down', velocity: 0.85 },
        },
      ],
    },
  ],
  tabla: [
    {
      id: 'tabla_teentaal',
      instrument: 'tabla',
      title: 'Guided Classical Teentaal',
      style: 'Dha · Tin · Ghe · Na · Ka · Tun',
      bpm: 64,
      description:
        'Follow each drum zone slowly: Left Bayan handles deep Ghe bass & muted Ka; Right Dayan plays crisp Na rim, Tin ring, and Tun center.',
      steps: [
        {
          delayMs: 0,
          label: 'DHA (Both Drums)',
          handCue: 'Both Hands: Tap Bayan + Dayan Together',
          leftCue: 'Open Tap on Left Bayan',
          rightCue: 'Rim Tap on Right Dayan',
          action: { type: 'tabla', stroke: 'dha', bend: 0.35, velocity: 0.9 },
        },
        {
          delayMs: 1000,
          label: 'TIN (Dayan Mid Ring)',
          handCue: 'Right Hand: Tap Mid Ring of Dayan',
          leftCue: 'Rest above Bayan',
          rightCue: 'Tap mid-ring of Dayan',
          action: { type: 'tabla', stroke: 'tin', velocity: 0.85 },
        },
        {
          delayMs: 2000,
          label: 'GHE (Bass Pitch Glide)',
          handCue: 'Left Hand: Open Tap + Spread Fingers Wide',
          leftCue: 'Strike Bayan with wide fingers to bend pitch',
          rightCue: 'Rest above Dayan',
          action: { type: 'tabla', stroke: 'ghe', bend: 0.78, velocity: 0.9 },
        },
        {
          delayMs: 3000,
          label: 'NA (Crisp Dayan Rim)',
          handCue: 'Right Hand: Tap Outer Rim of Dayan',
          leftCue: 'Rest above Bayan',
          rightCue: 'Point tap on outer rim of Dayan',
          action: { type: 'tabla', stroke: 'na', velocity: 0.88 },
        },
        {
          delayMs: 4000,
          label: 'KA (Muted Slap)',
          handCue: 'Left Hand: Closed Fingers Tap Bayan',
          leftCue: 'Closed fist tap on Bayan for crisp Ka',
          rightCue: 'Rest above Dayan',
          action: { type: 'tabla', stroke: 'ka', velocity: 0.85 },
        },
        {
          delayMs: 5000,
          label: 'TUN (Open Center)',
          handCue: 'Right Hand: Tap Center Syahi of Dayan',
          leftCue: 'Rest above Bayan',
          rightCue: 'Strike center black Syahi spot',
          action: { type: 'tabla', stroke: 'tun', velocity: 0.88 },
        },
        {
          delayMs: 6050,
          label: 'DHA Finale',
          handCue: 'Both Hands: Strike Bayan + Dayan Together',
          leftCue: 'Resonant Bayan Ghe',
          rightCue: 'Crisp Dayan Na together',
          action: { type: 'tabla', stroke: 'dha', bend: 0.55, velocity: 0.94 },
        },
      ],
    },
    {
      id: 'tabla_dadra',
      instrument: 'tabla',
      title: 'Slow Dadra 6-Beat Cycle',
      style: 'Dha · Ghe · Na · Ka · Tun · Glide',
      bpm: 60,
      description: 'Easy 6-beat folk cycle demonstrating Bayan pitch glide and Dayan tonal rings.',
      steps: [
        {
          delayMs: 0,
          label: 'Beat 1 · DHA',
          handCue: 'Both Hands: Tap Together',
          leftCue: 'Open Bayan Tap',
          rightCue: 'Dayan Rim Tap',
          action: { type: 'tabla', stroke: 'dha', bend: 0.3, velocity: 0.9 },
        },
        {
          delayMs: 1000,
          label: 'Beat 2 · GHE Low',
          handCue: 'Left Hand: Gentle Open Bayan Tap',
          leftCue: 'Open palm tap on Bayan',
          rightCue: 'Hover ready',
          action: { type: 'tabla', stroke: 'ghe', bend: 0.2, velocity: 0.86 },
        },
        {
          delayMs: 2000,
          label: 'Beat 3 · NA Rim',
          handCue: 'Right Hand: Outer Rim Tap',
          leftCue: 'Hover ready',
          rightCue: 'Strike outer rim of Dayan',
          action: { type: 'tabla', stroke: 'na', velocity: 0.86 },
        },
        {
          delayMs: 3000,
          label: 'Beat 4 · KA Slap',
          handCue: 'Left Hand: Closed Fist Muted Slap',
          leftCue: 'Closed fist tap on Bayan',
          rightCue: 'Hover ready',
          action: { type: 'tabla', stroke: 'ka', velocity: 0.84 },
        },
        {
          delayMs: 4000,
          label: 'Beat 5 · TUN Center',
          handCue: 'Right Hand: Center Syahi Strike',
          leftCue: 'Hover ready',
          rightCue: 'Tap dead-center of Dayan',
          action: { type: 'tabla', stroke: 'tun', velocity: 0.88 },
        },
        {
          delayMs: 5000,
          label: 'Beat 6 · GHE Pitch Bend',
          handCue: 'Left Hand: Wide Finger Spread on Bayan',
          leftCue: 'Spread fingers wide to bend bass upward',
          rightCue: 'Hover ready',
          action: { type: 'tabla', stroke: 'ghe', bend: 0.85, velocity: 0.92 },
        },
      ],
    },
  ],
  drums: [
    {
      id: 'drums_rock',
      instrument: 'drums',
      title: 'Step-by-Step Studio Rock Beat',
      style: 'Kick · Hi-Hat · Snare · Tom · Crash',
      bpm: 66,
      description:
        'See exactly where each virtual drumstick swings! Left stick plays Hi-Hat & Snare; Right stick hits Kick, Mid Tom & Crash.',
      steps: [
        {
          delayMs: 0,
          label: '1 · Bass Kick',
          handCue: 'Right Stick: Swing Into Bottom-Center Kick Ring',
          leftCue: 'Hold stick above Hi-Hat',
          rightCue: 'Dip sharply into Bottom-Center Kick',
          action: { type: 'drum', pad: 'kick', velocity: 0.95 },
        },
        {
          delayMs: 950,
          label: '2 · Crisp Hi-Hat',
          handCue: 'Left Stick: Quick Snap on Top-Left Hi-Hat',
          leftCue: 'Swing down on Top-Left Hi-Hat',
          rightCue: 'Lift stick ready above Tom',
          action: { type: 'drum', pad: 'hihat', velocity: 0.8 },
        },
        {
          delayMs: 1900,
          label: '3 · Snare Backbeat',
          handCue: 'Left Stick: Crisp Downward Snap Into Snare',
          leftCue: 'Swing cleanly into Lower-Left Snare',
          rightCue: 'Hover steady',
          action: { type: 'drum', pad: 'snare', velocity: 0.94 },
        },
        {
          delayMs: 2850,
          label: '4 · Hi-Hat Pulse',
          handCue: 'Left Stick: Tap Top-Left Hi-Hat',
          leftCue: 'Return up to Top-Left Hi-Hat',
          rightCue: 'Prepare for Kick',
          action: { type: 'drum', pad: 'hihat', velocity: 0.78 },
        },
        {
          delayMs: 3800,
          label: '5 · Kick Punch',
          handCue: 'Right Stick: Dip Into Center Kick Ring',
          leftCue: 'Hover above Snare',
          rightCue: 'Drop tip into Bottom-Center Kick',
          action: { type: 'drum', pad: 'kick', velocity: 0.95 },
        },
        {
          delayMs: 4750,
          label: '6 · Mid Tom Fill',
          handCue: 'Right Stick: Swing Into Lower-Right Mid Tom',
          leftCue: 'Hover ready',
          rightCue: 'Strike Mid Tom pad on right',
          action: { type: 'drum', pad: 'tom', velocity: 0.9 },
        },
        {
          delayMs: 5700,
          label: '7 · Crash Cymbal Finale',
          handCue: 'Right Stick: Sweep Top-Right Crash Ring',
          leftCue: 'Hold steady',
          rightCue: 'Swing high into Top-Right Crash',
          action: { type: 'drum', pad: 'crash', velocity: 0.92 },
        },
      ],
    },
    {
      id: 'drums_fill',
      instrument: 'drums',
      title: 'Alternating Left/Right Drum Fill',
      style: 'Snare → Tom → Kick → Crash',
      bpm: 68,
      description: 'Practice alternating left and right downward stick snaps smoothly across the kit.',
      steps: [
        {
          delayMs: 0,
          label: 'Snare (Left)',
          handCue: 'Left Stick: Strike Snare Pad',
          leftCue: 'Snap down on Snare',
          rightCue: 'Hold above Mid Tom',
          action: { type: 'drum', pad: 'snare', velocity: 0.88 },
        },
        {
          delayMs: 900,
          label: 'Mid Tom (Right)',
          handCue: 'Right Stick: Strike Mid Tom Pad',
          leftCue: 'Lift stick back up',
          rightCue: 'Snap down on Mid Tom',
          action: { type: 'drum', pad: 'tom', velocity: 0.9 },
        },
        {
          delayMs: 1800,
          label: 'Hi-Hat (Left)',
          handCue: 'Left Stick: Tap Hi-Hat',
          leftCue: 'Tap Top-Left Hi-Hat',
          rightCue: 'Prepare over Kick',
          action: { type: 'drum', pad: 'hihat', velocity: 0.82 },
        },
        {
          delayMs: 2700,
          label: 'Kick Boom (Right)',
          handCue: 'Right Stick: Dip Center Kick',
          leftCue: 'Hold ready',
          rightCue: 'Dip into Bottom-Center Kick',
          action: { type: 'drum', pad: 'kick', velocity: 0.95 },
        },
        {
          delayMs: 3650,
          label: 'Crash Cymbal (Right)',
          handCue: 'Right Stick: Sweep Top-Right Crash',
          leftCue: 'Hold ready',
          rightCue: 'Strike Top-Right Crash Cymbal',
          action: { type: 'drum', pad: 'crash', velocity: 0.94 },
        },
      ],
    },
  ],
  piano: [
    {
      id: 'piano_arpeggio',
      instrument: 'piano',
      title: 'C-Major Glass Melody',
      style: 'C4 · E4 · G4 · C5 · A4 · F4 · G4',
      bpm: 64,
      description:
        'Watch how the Left Hand dips onto lower keys (C4–F4) while the Right Hand dips onto upper melody keys (G4–C5).',
      steps: [
        {
          delayMs: 0,
          label: 'Key 1 · C4 Root',
          handCue: 'Left Finger: Dip Gently Into Key C4',
          leftCue: 'Dip index finger into Key 1 (C4)',
          rightCue: 'Hover over G4',
          action: { type: 'piano', noteIdx: 0, velocity: 0.86 },
        },
        {
          delayMs: 950,
          label: 'Key 3 · E4 Third',
          handCue: 'Left Finger: Move Right & Dip Key E4',
          leftCue: 'Dip into Key 3 (E4)',
          rightCue: 'Hover over G4',
          action: { type: 'piano', noteIdx: 2, velocity: 0.84 },
        },
        {
          delayMs: 1900,
          label: 'Key 5 · G4 Fifth',
          handCue: 'Right Finger: Dip Into Key G4',
          leftCue: 'Relax above lower keys',
          rightCue: 'Dip index finger into Key 5 (G4)',
          action: { type: 'piano', noteIdx: 4, velocity: 0.86 },
        },
        {
          delayMs: 2850,
          label: 'Key 8 · C5 High Octave',
          handCue: 'Right Finger: Glide Right & Dip Key C5',
          leftCue: 'Relax above lower keys',
          rightCue: 'Dip into bright Key 8 (C5)',
          action: { type: 'piano', noteIdx: 7, velocity: 0.9 },
        },
        {
          delayMs: 3850,
          label: 'Key 6 · A4 Sixth',
          handCue: 'Right Finger: Step Back & Dip Key A4',
          leftCue: 'Move toward F4',
          rightCue: 'Dip into Key 6 (A4)',
          action: { type: 'piano', noteIdx: 5, velocity: 0.84 },
        },
        {
          delayMs: 4800,
          label: 'Key 4 · F4 Fourth',
          handCue: 'Left Finger: Dip Into Key F4',
          leftCue: 'Dip index finger into Key 4 (F4)',
          rightCue: 'Hover over G4',
          action: { type: 'piano', noteIdx: 3, velocity: 0.84 },
        },
        {
          delayMs: 5750,
          label: 'Key 5 · G4 Resolve',
          handCue: 'Right Finger: Warm Dip on Key G4',
          leftCue: 'Hover over C4',
          rightCue: 'Dip smoothly into Key 5 (G4)',
          action: { type: 'piano', noteIdx: 4, velocity: 0.88 },
        },
      ],
    },
    {
      id: 'piano_melody',
      instrument: 'piano',
      title: 'Step-by-Step C-Major Scale',
      style: 'C4 → D4 → E4 → F4 → G4 → A4 → B4 → C5',
      bpm: 62,
      description: 'Walk one key at a time from left to right to build fingertip accuracy.',
      steps: [
        { delayMs: 0, label: 'C4', handCue: 'Left Finger: Dip C4', leftCue: 'Dip Key 1 (C4)', rightCue: 'Hover ready', action: { type: 'piano', noteIdx: 0, velocity: 0.82 } },
        { delayMs: 850, label: 'D4', handCue: 'Left Finger: Dip D4', leftCue: 'Dip Key 2 (D4)', rightCue: 'Hover ready', action: { type: 'piano', noteIdx: 1, velocity: 0.82 } },
        { delayMs: 1700, label: 'E4', handCue: 'Left Finger: Dip E4', leftCue: 'Dip Key 3 (E4)', rightCue: 'Hover ready', action: { type: 'piano', noteIdx: 2, velocity: 0.84 } },
        { delayMs: 2550, label: 'F4', handCue: 'Left Finger: Dip F4', leftCue: 'Dip Key 4 (F4)', rightCue: 'Hover ready', action: { type: 'piano', noteIdx: 3, velocity: 0.84 } },
        { delayMs: 3400, label: 'G4', handCue: 'Right Finger: Dip G4', leftCue: 'Hover ready', rightCue: 'Dip Key 5 (G4)', action: { type: 'piano', noteIdx: 4, velocity: 0.86 } },
        { delayMs: 4250, label: 'A4', handCue: 'Right Finger: Dip A4', leftCue: 'Hover ready', rightCue: 'Dip Key 6 (A4)', action: { type: 'piano', noteIdx: 5, velocity: 0.86 } },
        { delayMs: 5100, label: 'B4', handCue: 'Right Finger: Dip B4', leftCue: 'Hover ready', rightCue: 'Dip Key 7 (B4)', action: { type: 'piano', noteIdx: 6, velocity: 0.88 } },
        { delayMs: 5950, label: 'C5 Peak', handCue: 'Right Finger: Dip C5', leftCue: 'Hover ready', rightCue: 'Dip Key 8 (C5)', action: { type: 'piano', noteIdx: 7, velocity: 0.92 } },
      ],
    },
  ],
  handpan: [
    {
      id: 'handpan_kurd',
      instrument: 'handpan',
      title: 'D-Kurd Meditative Circle',
      style: 'Center Ding + Clockwise Petals',
      bpm: 58,
      description:
        'Watch the hands anchor on the deep center D3 Ding dome, then tap around the glowing radial steel petals slowly.',
      steps: [
        { delayMs: 0, label: 'Center Ding (D3)', handCue: 'Left Finger: Tap Center Dome', leftCue: 'Tap Center D3 Dome', rightCue: 'Hover ready', action: { type: 'handpan', petalIdx: 0, velocity: 0.92 } },
        { delayMs: 1050, label: 'Top Petal (A3)', handCue: 'Left Finger: Tap Top Petal A3', leftCue: 'Tap Top 12-o-clock Petal (A3)', rightCue: 'Hover ready', action: { type: 'handpan', petalIdx: 1, velocity: 0.84 } },
        { delayMs: 2100, label: 'Right Petal (C4)', handCue: 'Right Finger: Tap Right Petal C4', leftCue: 'Hover ready', rightCue: 'Tap Right 3-o-clock Petal (C4)', action: { type: 'handpan', petalIdx: 3, velocity: 0.86 } },
        { delayMs: 3150, label: 'Lower-Right (D4)', handCue: 'Right Finger: Tap Lower-Right D4', leftCue: 'Hover ready', rightCue: 'Tap Lower-Right Petal (D4)', action: { type: 'handpan', petalIdx: 4, velocity: 0.86 } },
        { delayMs: 4200, label: 'Lower-Left (F4)', handCue: 'Left Finger: Tap Lower-Left F4', leftCue: 'Tap Lower-Left Petal (F4)', rightCue: 'Hover ready', action: { type: 'handpan', petalIdx: 6, velocity: 0.88 } },
        { delayMs: 5250, label: 'Top-Left (A4 High)', handCue: 'Left Finger: Tap Top-Left A4', leftCue: 'Tap Top-Left Petal (A4)', rightCue: 'Hover ready', action: { type: 'handpan', petalIdx: 8, velocity: 0.9 } },
        { delayMs: 6350, label: 'Center Ding Resolve', handCue: 'Left Finger: Warm Center Dome Tap', leftCue: 'Return to Center D3 Ding', rightCue: 'Hover steady', action: { type: 'handpan', petalIdx: 0, velocity: 0.92 } },
      ],
    },
    {
      id: 'handpan_pulse',
      instrument: 'handpan',
      title: 'Sunset Left-Right Shimmer',
      style: 'Alternating Left & Right Petals',
      bpm: 62,
      description: 'Alternate gently between left and right steel tone fields for wide stereo shimmer.',
      steps: [
        { delayMs: 0, label: 'Ding D3', handCue: 'Left Finger: Center Tap', leftCue: 'Tap Center D3', rightCue: 'Hover right', action: { type: 'handpan', petalIdx: 0, velocity: 0.9 } },
        { delayMs: 950, label: 'B♭3 Upper-Right', handCue: 'Right Finger: Tap B♭3', leftCue: 'Hover left', rightCue: 'Tap Upper-Right B♭3', action: { type: 'handpan', petalIdx: 2, velocity: 0.84 } },
        { delayMs: 1900, label: 'G4 Left Side', handCue: 'Left Finger: Tap G4', leftCue: 'Tap Left 9-o-clock G4', rightCue: 'Hover right', action: { type: 'handpan', petalIdx: 7, velocity: 0.86 } },
        { delayMs: 2850, label: 'E4 Bottom', handCue: 'Left Finger: Tap Bottom E4', leftCue: 'Tap Bottom 6-o-clock E4', rightCue: 'Hover right', action: { type: 'handpan', petalIdx: 5, velocity: 0.86 } },
        { delayMs: 3800, label: 'C4 Right Side', handCue: 'Right Finger: Tap C4', leftCue: 'Hover left', rightCue: 'Tap Right 3-o-clock C4', action: { type: 'handpan', petalIdx: 3, velocity: 0.88 } },
        { delayMs: 4800, label: 'Center Ding Finish', handCue: 'Left Finger: Center D3 Resolve', leftCue: 'Tap Center Dome', rightCue: 'Rest', action: { type: 'handpan', petalIdx: 0, velocity: 0.92 } },
      ],
    },
  ],
  harp: [
    {
      id: 'harp_celestial',
      instrument: 'harp',
      title: 'Celestial Golden Glissando',
      style: 'Bass Pluck → Ascending & Descending Sweeps',
      bpm: 58,
      description:
        'See how a gentle horizontal wave across the 12 golden vertical strings creates flowing concert harp glissandos.',
      steps: [
        {
          delayMs: 0,
          label: 'Bass Root C3',
          handCue: 'Left Hand: Pluck First Golden String (C3)',
          leftCue: 'Pluck String 1 (C3 Bass)',
          rightCue: 'Hover ready at center',
          action: { type: 'harp-string', stringIdx: 0, velocity: 0.88 },
        },
        {
          delayMs: 1100,
          label: 'Rising Glissando →',
          handCue: 'Right Hand: Glide Smoothly Left to Right (C4 → E5)',
          leftCue: 'Hold high for bright shimmer',
          rightCue: 'Sweep smoothly Left → Right across strings 6–12',
          action: { type: 'harp-gliss', startIdx: 5, endIdx: 11, velocity: 0.84 },
        },
        {
          delayMs: 2600,
          label: 'Warm Mid Pluck G3',
          handCue: 'Left Hand: Pluck String 4 (G3)',
          leftCue: 'Gentle pluck on String 4 (G3)',
          rightCue: 'Wait on right edge',
          action: { type: 'harp-string', stringIdx: 3, velocity: 0.84 },
        },
        {
          delayMs: 3700,
          label: '← Falling Waterfall Glissando',
          handCue: 'Right Hand: Glide Smoothly Right to Left (E5 → C4)',
          leftCue: 'Hold steady',
          rightCue: 'Sweep smoothly Right → Left across strings 12–6',
          action: { type: 'harp-gliss', startIdx: 11, endIdx: 5, velocity: 0.82 },
        },
        {
          delayMs: 5200,
          label: 'Sparkling High C5',
          handCue: 'Right Hand: Single Pluck on String 11 (C5)',
          leftCue: 'Hold low bass ready',
          rightCue: 'Delicate pluck on String 11 (C5)',
          action: { type: 'harp-string', stringIdx: 10, velocity: 0.88 },
        },
        {
          delayMs: 6300,
          label: 'Full Golden Sweep →',
          handCue: 'Right Hand: Full Slow Glissando (Strings 1 → 12)',
          leftCue: 'Open palm shimmer',
          rightCue: 'Slow wide sweep across all 12 strings',
          action: { type: 'harp-gliss', startIdx: 0, endIdx: 11, velocity: 0.86 },
        },
      ],
    },
    {
      id: 'harp_lullaby',
      instrument: 'harp',
      title: 'Moonlight Plucked Arpeggio',
      style: 'C3 · G3 · C4 · E4 · G4 · C5',
      bpm: 60,
      description: 'Pluck one vertical string at a time alternating left bass and right melody.',
      steps: [
        { delayMs: 0, label: 'String 1 · C3', handCue: 'Left Finger: Pluck C3', leftCue: 'Cross String 1 (C3)', rightCue: 'Hover ready', action: { type: 'harp-string', stringIdx: 0, velocity: 0.86 } },
        { delayMs: 950, label: 'String 4 · G3', handCue: 'Left Finger: Pluck G3', leftCue: 'Cross String 4 (G3)', rightCue: 'Hover ready', action: { type: 'harp-string', stringIdx: 3, velocity: 0.84 } },
        { delayMs: 1900, label: 'String 6 · C4', handCue: 'Right Finger: Pluck C4', leftCue: 'Hover ready', rightCue: 'Cross String 6 (C4)', action: { type: 'harp-string', stringIdx: 5, velocity: 0.86 } },
        { delayMs: 2850, label: 'String 8 · E4', handCue: 'Right Finger: Pluck E4', leftCue: 'Hover ready', rightCue: 'Cross String 8 (E4)', action: { type: 'harp-string', stringIdx: 7, velocity: 0.86 } },
        { delayMs: 3800, label: 'String 9 · G4', handCue: 'Right Finger: Pluck G4', leftCue: 'Hover ready', rightCue: 'Cross String 9 (G4)', action: { type: 'harp-string', stringIdx: 8, velocity: 0.88 } },
        { delayMs: 4800, label: 'String 11 · C5', handCue: 'Right Finger: Pluck C5', leftCue: 'Hover ready', rightCue: 'Cross String 11 (C5)', action: { type: 'harp-string', stringIdx: 10, velocity: 0.9 } },
      ],
    },
  ],
  marimba: [
    {
      id: 'marimba_sunshine',
      instrument: 'marimba',
      title: 'Rosewood Mallet Groove',
      style: 'Alternating Mallets + Two-Hand Chords',
      bpm: 66,
      description:
        'Watch both luminous virtual mallets bounce gently onto the rosewood bars—including warm two-hand harmony chords!',
      steps: [
        {
          delayMs: 0,
          label: 'Bar 1 · C4 (Left Mallet)',
          handCue: 'Left Mallet: Bounce Down on C4',
          leftCue: 'Bounce down onto Bar 1 (C4)',
          rightCue: 'Hold above Bar 5 (G4)',
          action: { type: 'marimba', barIdx: 0, hand: 'left', velocity: 0.88 },
        },
        {
          delayMs: 950,
          label: 'Bar 5 · G4 (Right Mallet)',
          handCue: 'Right Mallet: Bounce Down on G4',
          leftCue: 'Lift slightly above E4',
          rightCue: 'Bounce down onto Bar 5 (G4)',
          action: { type: 'marimba', barIdx: 4, hand: 'right', velocity: 0.86 },
        },
        {
          delayMs: 1900,
          label: 'Bar 3 · E4 (Left Mallet)',
          handCue: 'Left Mallet: Bounce Down on E4',
          leftCue: 'Bounce down onto Bar 3 (E4)',
          rightCue: 'Move over Bar 6 (A4)',
          action: { type: 'marimba', barIdx: 2, hand: 'left', velocity: 0.86 },
        },
        {
          delayMs: 2850,
          label: 'Bar 6 · A4 (Right Mallet)',
          handCue: 'Right Mallet: Bounce Down on A4',
          leftCue: 'Move over Bar 4 (F4)',
          rightCue: 'Bounce down onto Bar 6 (A4)',
          action: { type: 'marimba', barIdx: 5, hand: 'right', velocity: 0.88 },
        },
        {
          delayMs: 3850,
          label: 'Two-Mallet Harmony (F4 + A4)',
          handCue: 'Both Mallets: Drop Together on F4 & A4',
          leftCue: 'Drop Left Mallet on F4',
          rightCue: 'Drop Right Mallet on A4 simultaneously',
          action: { type: 'marimba', barIdx: 3, secondBarIdx: 5, hand: 'both', velocity: 0.9 },
        },
        {
          delayMs: 4900,
          label: 'Two-Mallet Finale (C4 + C5)',
          handCue: 'Both Mallets: Octave Strike on C4 & C5',
          leftCue: 'Drop Left Mallet on C4',
          rightCue: 'Drop Right Mallet on C5 together',
          action: { type: 'marimba', barIdx: 0, secondBarIdx: 7, hand: 'both', velocity: 0.94 },
        },
      ],
    },
    {
      id: 'marimba_island',
      instrument: 'marimba',
      title: 'Warm Island Pentatonic',
      style: 'C4 · D4 · E4 · G4 · A4 · C5',
      bpm: 64,
      description: 'Flowing acoustic rosewood melody that feels effortless with hands or real pens/sticks.',
      steps: [
        { delayMs: 0, label: 'C4', handCue: 'Left Mallet: C4', leftCue: 'Bounce Bar 1 (C4)', rightCue: 'Hover ready', action: { type: 'marimba', barIdx: 0, hand: 'left', velocity: 0.86 } },
        { delayMs: 900, label: 'D4', handCue: 'Left Mallet: D4', leftCue: 'Bounce Bar 2 (D4)', rightCue: 'Hover ready', action: { type: 'marimba', barIdx: 1, hand: 'left', velocity: 0.84 } },
        { delayMs: 1800, label: 'E4', handCue: 'Left Mallet: E4', leftCue: 'Bounce Bar 3 (E4)', rightCue: 'Hover over G4', action: { type: 'marimba', barIdx: 2, hand: 'left', velocity: 0.86 } },
        { delayMs: 2700, label: 'G4', handCue: 'Right Mallet: G4', leftCue: 'Hover ready', rightCue: 'Bounce Bar 5 (G4)', action: { type: 'marimba', barIdx: 4, hand: 'right', velocity: 0.88 } },
        { delayMs: 3600, label: 'A4', handCue: 'Right Mallet: A4', leftCue: 'Hover ready', rightCue: 'Bounce Bar 6 (A4)', action: { type: 'marimba', barIdx: 5, hand: 'right', velocity: 0.88 } },
        { delayMs: 4550, label: 'C5 Sparkle', handCue: 'Right Mallet: C5', leftCue: 'Hover ready', rightCue: 'Bounce Bar 8 (C5)', action: { type: 'marimba', barIdx: 7, hand: 'right', velocity: 0.92 } },
      ],
    },
  ],
  theremin: [
    {
      id: 'theremin_nebula',
      instrument: 'theremin',
      title: 'Nebula Air Song',
      style: 'Left Volume Swell + Right Pitch Glide',
      bpm: 54,
      description:
        'See the classic two-hand Theremin technique: Right Hand glides horizontally to sing notes while Left Hand lifts upward to swell expression.',
      steps: [
        {
          delayMs: 0,
          label: 'A3 Deep Glow',
          handCue: 'Left: Low Swell · Right: Point Over A3',
          leftCue: 'Keep open palm low (60% swell)',
          rightCue: 'Hold fingertip over A3 on pitch ribbon',
          action: { type: 'theremin', noteIdx: 0, expression: 0.62 },
        },
        {
          delayMs: 1150,
          label: 'C4 Smooth Glide',
          handCue: 'Left: Lift Higher · Right: Glide to C4',
          leftCue: 'Lift Left Hand upward to 75%',
          rightCue: 'Glide Right Hand slowly to C4',
          action: { type: 'theremin', noteIdx: 1, expression: 0.75 },
        },
        {
          delayMs: 2300,
          label: 'E4 Singing Peak',
          handCue: 'Left: Raise High (90%) · Right: Glide to E4',
          leftCue: 'Raise Left Hand high for bright shimmer',
          rightCue: 'Glide smoothly over E4 with tiny vibrato',
          action: { type: 'theremin', noteIdx: 3, expression: 0.92 },
        },
        {
          delayMs: 3500,
          label: 'G4 Starlight',
          handCue: 'Left: Hold High · Right: Glide to G4',
          leftCue: 'Hold expression steady at 88%',
          rightCue: 'Glide right to G4 marker',
          action: { type: 'theremin', noteIdx: 4, expression: 0.88 },
        },
        {
          delayMs: 4700,
          label: 'A4 High Aria',
          handCue: 'Left: Full Bloom (95%) · Right: Glide to A4',
          leftCue: 'Lift palm high for full cosmic bloom',
          rightCue: 'Glide smoothly to A4 pitch line',
          action: { type: 'theremin', noteIdx: 5, expression: 0.95 },
        },
        {
          delayMs: 5900,
          label: 'E4 Gentle Fade',
          handCue: 'Left: Lower Slowly · Right: Return to E4',
          leftCue: 'Lower Left Hand gently to soften tone',
          rightCue: 'Glide back to warm E4 center',
          action: { type: 'theremin', noteIdx: 3, expression: 0.58 },
        },
      ],
    },
    {
      id: 'theremin_sci_fi',
      instrument: 'theremin',
      title: 'Observatory Pitch Sweep',
      style: 'Wide Continuous Air Wave',
      bpm: 56,
      description: 'Practice wide horizontal pitch glides across the electromagnetic observatory ribbon.',
      steps: [
        { delayMs: 0, label: 'C4 Entry', handCue: 'Right: Point at C4 · Left: Medium Swell', leftCue: 'Hold mid height (70%)', rightCue: 'Start at C4', action: { type: 'theremin', noteIdx: 1, expression: 0.7 } },
        { delayMs: 1100, label: 'D4 Step', handCue: 'Right: Glide to D4', leftCue: 'Lift slightly (78%)', rightCue: 'Glide right to D4', action: { type: 'theremin', noteIdx: 2, expression: 0.78 } },
        { delayMs: 2200, label: 'G4 Leap', handCue: 'Right: Smooth Leap to G4', leftCue: 'Raise palm (90%)', rightCue: 'Glide cleanly over G4', action: { type: 'theremin', noteIdx: 4, expression: 0.9 } },
        { delayMs: 3350, label: 'C5 Apex', handCue: 'Right: High C5 Shimmer', leftCue: 'Full expression (95%)', rightCue: 'Reach high C5 on right', action: { type: 'theremin', noteIdx: 6, expression: 0.95 } },
        { delayMs: 4550, label: 'A4 Resolve', handCue: 'Right: Gentle Glide Back to A4', leftCue: 'Lower smoothly (72%)', rightCue: 'Settle on singing A4', action: { type: 'theremin', noteIdx: 5, expression: 0.72 } },
      ],
    },
  ],
  sitar: [
    {
      id: 'sitar_yaman',
      instrument: 'sitar',
      title: 'Raga Yaman Evening Alap',
      style: 'Tanpura Drone · Sa · Re · Ga · Ma♯ · Pa · Sa\'',
      bpm: 56,
      description:
        'Start with the warm Tanpura Drone on the bottom-left, then pluck glowing Raga Yaman frets while lifting your Left Hand for soulful Meend bends.',
      steps: [
        {
          delayMs: 0,
          label: 'Tanpura Drone Bed',
          handCue: 'Left Hand: Tap Bottom-Left Tanpura Drone',
          leftCue: 'Tap Tanpura Drone pad to start harmonic bed',
          rightCue: 'Hover above Sa fret',
          action: { type: 'sitar-drone', velocity: 0.8 },
        },
        {
          delayMs: 1150,
          label: 'Sa (Root Fret)',
          handCue: 'Right Hand: Pluck Fret 1 (Sa)',
          leftCue: 'Keep Left Hand relaxed (no bend)',
          rightCue: 'Tap Fret 1 (Sa) cleanly',
          action: { type: 'sitar', noteIdx: 0, bend: 0.08, velocity: 0.86 },
        },
        {
          delayMs: 2250,
          label: 'Ga (Warm Third)',
          handCue: 'Right Hand: Pluck Fret 3 (Ga)',
          leftCue: 'Lift Left Hand slightly for gentle shimmer',
          rightCue: 'Pluck Fret 3 (Ga)',
          action: { type: 'sitar', noteIdx: 2, bend: 0.25, velocity: 0.86 },
        },
        {
          delayMs: 3350,
          label: 'Ma♯ Meend Pull',
          handCue: 'Left: Lift High for Pitch Bend · Right: Pluck Ma♯',
          leftCue: 'Lift Left Hand HIGH for soulful Meend pitch pull!',
          rightCue: 'Pluck Fret 4 (Ma♯) while Left lifts',
          action: { type: 'sitar', noteIdx: 3, bend: 0.78, velocity: 0.9 },
        },
        {
          delayMs: 4550,
          label: 'Pa (Fifth Resonance)',
          handCue: 'Right Hand: Pluck Fret 5 (Pa)',
          leftCue: 'Lower Left Hand gently',
          rightCue: 'Pluck resonant Fret 5 (Pa)',
          action: { type: 'sitar', noteIdx: 4, bend: 0.15, velocity: 0.88 },
        },
        {
          delayMs: 5650,
          label: 'Ni → Upper Sa\' Glide',
          handCue: 'Left: Lift for Meend · Right: Pluck Fret 7 (Ni)',
          leftCue: 'Lift Left Hand to bend Ni toward Sa\'',
          rightCue: 'Pluck Fret 7 (Ni)',
          action: { type: 'sitar', noteIdx: 6, bend: 0.72, velocity: 0.9 },
        },
        {
          delayMs: 6800,
          label: 'Upper Sa\' Resolve',
          handCue: 'Right Hand: Pluck Fret 8 (Sa\')',
          leftCue: 'Steady palm',
          rightCue: 'Finish on bright Fret 8 (Sa\')',
          action: { type: 'sitar', noteIdx: 7, bend: 0.1, velocity: 0.92 },
        },
      ],
    },
    {
      id: 'sitar_taan',
      instrument: 'sitar',
      title: 'Guided Classical Scale Walk',
      style: 'Sa → Re → Ga → Pa → Dha → Sa\'',
      bpm: 60,
      description: 'Walk cleanly across the glowing brass sitar frets from low Sa to high Sa\'.',
      steps: [
        { delayMs: 0, label: 'Drone + Sa', handCue: 'Left: Drone · Right: Ready', leftCue: 'Tap Tanpura Drone', rightCue: 'Hover over Sa', action: { type: 'sitar-drone', velocity: 0.75 } },
        { delayMs: 950, label: 'Sa', handCue: 'Right: Pluck Sa', leftCue: 'Relaxed low', rightCue: 'Pluck Fret 1 (Sa)', action: { type: 'sitar', noteIdx: 0, bend: 0.1, velocity: 0.85 } },
        { delayMs: 1900, label: 'Re', handCue: 'Right: Pluck Re', leftCue: 'Relaxed low', rightCue: 'Pluck Fret 2 (Re)', action: { type: 'sitar', noteIdx: 1, bend: 0.12, velocity: 0.85 } },
        { delayMs: 2850, label: 'Ga', handCue: 'Right: Pluck Ga', leftCue: 'Gentle lift', rightCue: 'Pluck Fret 3 (Ga)', action: { type: 'sitar', noteIdx: 2, bend: 0.25, velocity: 0.86 } },
        { delayMs: 3800, label: 'Pa', handCue: 'Right: Pluck Pa', leftCue: 'Relaxed low', rightCue: 'Pluck Fret 5 (Pa)', action: { type: 'sitar', noteIdx: 4, bend: 0.12, velocity: 0.88 } },
        { delayMs: 4750, label: 'Dha (Meend)', handCue: 'Left: Lift High · Right: Pluck Dha', leftCue: 'Lift Left Hand for Meend', rightCue: 'Pluck Fret 6 (Dha)', action: { type: 'sitar', noteIdx: 5, bend: 0.7, velocity: 0.9 } },
        { delayMs: 5750, label: "Sa' Finish", handCue: "Right: Pluck Upper Sa'", leftCue: 'Steady palm', rightCue: "Pluck Fret 8 (Sa')", action: { type: 'sitar', noteIdx: 7, bend: 0.1, velocity: 0.92 } },
      ],
    },
  ],
};

/** Executes a single DemoAction through the Web Audio engine */
export function executeDemoAudioAction(action: DemoAction): void {
  if (action.type === 'guitar-strum') {
    audioEngine.strumGuitarChord(action.chord, action.direction, action.velocity ?? 0.86);
  } else if (action.type === 'guitar-string') {
    audioEngine.playGuitarString(action.stringIdx, action.chord, action.velocity ?? 0.85);
  } else if (action.type === 'tabla') {
    audioEngine.playTablaStroke(action.stroke, action.velocity ?? 0.88, action.bend ?? 0.35);
  } else if (action.type === 'drum') {
    audioEngine.playDrumPad(action.pad, action.velocity ?? 0.9);
  } else if (action.type === 'piano') {
    audioEngine.playPianoNote(action.noteIdx, action.velocity ?? 0.86);
  } else if (action.type === 'handpan') {
    audioEngine.playHandpanNote(action.petalIdx, action.velocity ?? 0.88);
  } else if (action.type === 'harp-string') {
    audioEngine.playHarpString(action.stringIdx, action.velocity ?? 0.86, 0.5);
  } else if (action.type === 'harp-gliss') {
    audioEngine.strumHarpGlissando(action.startIdx, action.endIdx, action.velocity ?? 0.84, 95);
  } else if (action.type === 'marimba') {
    audioEngine.playMarimbaBar(action.barIdx, action.velocity ?? 0.88);
    if (action.secondBarIdx !== undefined) {
      audioEngine.playMarimbaBar(action.secondBarIdx, (action.velocity ?? 0.88) * 0.95);
    }
  } else if (action.type === 'theremin') {
    audioEngine.playThereminNote(action.noteIdx, action.expression, 0.92);
  } else if (action.type === 'sitar') {
    audioEngine.playSitarNote(action.noteIdx, action.bend ?? 0.2, action.velocity ?? 0.88);
  } else if (action.type === 'sitar-drone') {
    audioEngine.playSitarDrone(action.velocity ?? 0.78);
  }
}

/** Returns a short visual+audio demo step illustrating one specific gesture instruction card */
export function getInstructionPreviewStep(instrument: InstrumentId, gestureIndex: number): DemoStep {
  const firstDemo = SAMPLE_DEMOS[instrument][0];
  if (instrument === 'guitar') {
    if (gestureIndex === 0) return firstDemo.steps[2]; // G chord switch
    if (gestureIndex === 1) return firstDemo.steps[0]; // Em strum
    return SAMPLE_DEMOS.guitar[1].steps[1]; // Single string pluck
  }
  if (instrument === 'tabla') {
    if (gestureIndex === 0) return firstDemo.steps[4]; // Ka/Bayan
    if (gestureIndex === 1) return firstDemo.steps[2]; // Ghe pitch bend
    return firstDemo.steps[3]; // Dayan Na rim
  }
  if (instrument === 'drums') {
    if (gestureIndex === 0) return firstDemo.steps[2]; // Snare snap
    if (gestureIndex === 1) return SAMPLE_DEMOS.drums[1].steps[1]; // Alternating tom
    return firstDemo.steps[0]; // Kick dip
  }
  if (instrument === 'piano') {
    if (gestureIndex === 0) return firstDemo.steps[2]; // G4 dip
    return firstDemo.steps[0]; // C4 root
  }
  if (instrument === 'handpan') {
    if (gestureIndex === 0) return firstDemo.steps[2]; // Outer petal
    return firstDemo.steps[0]; // Center Ding
  }
  if (instrument === 'harp') {
    if (gestureIndex === 0) return firstDemo.steps[1]; // Glissando sweep
    if (gestureIndex === 1) return firstDemo.steps[4]; // Single pluck
    return firstDemo.steps[0]; // Bass pluck
  }
  if (instrument === 'marimba') {
    if (gestureIndex === 0) return firstDemo.steps[0]; // Single bounce
    if (gestureIndex === 1) return firstDemo.steps[4]; // Two-mallet chord
    return firstDemo.steps[1]; // Alternating roll
  }
  if (instrument === 'theremin') {
    if (gestureIndex === 0) return firstDemo.steps[2]; // Horizontal pitch glide
    if (gestureIndex === 1) return firstDemo.steps[4]; // Volume swell
    return firstDemo.steps[3]; // Vibrato
  }
  // sitar
  if (gestureIndex === 0) return firstDemo.steps[1]; // Fret pluck
  if (gestureIndex === 1) return firstDemo.steps[3]; // Meend pull
  return firstDemo.steps[0]; // Tanpura drone
}

/** Plays a crisp sample sound illustrating a single gesture instruction card */
export function playInstructionSample(instrument: InstrumentId, gestureIndex: number): DemoStep {
  const step = getInstructionPreviewStep(instrument, gestureIndex);
  void audioEngine.unlock().then(() => {
    executeDemoAudioAction(step.action);
  });
  return step;
}

/** Plays feedback sound for Universal Air-OS gesture instructions */
export function playUniversalGestureSample(index: number): void {
  void audioEngine.unlock().then(() => {
    if (index === 0) audioEngine.playUiTick('click');
    else if (index === 1) audioEngine.playUiTick('confirm');
    else if (index === 2) {
      audioEngine.playPianoNote(2, 0.7);
      window.setTimeout(() => audioEngine.playPianoNote(4, 0.8), 200);
    } else if (index === 3) {
      audioEngine.playPianoNote(0, 0.55);
      window.setTimeout(() => audioEngine.playPianoNote(4, 0.92), 240);
    } else if (index === 4) {
      audioEngine.playUiTick('stop');
    } else {
      audioEngine.playDrumPad('snare', 0.88);
      window.setTimeout(() => audioEngine.playDrumPad('hihat', 0.82), 220);
    }
  });
}
