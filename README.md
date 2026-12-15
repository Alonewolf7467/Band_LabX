<div align="center">

# BandLab_X

### AI Hand-Gesture Virtual Instrument Studio

Play **9 expressive virtual instruments in mid-air** using real-time webcam hand tracking, physical pen/stick detection, mouse/touch, or keyboard—complete with **animated Visual Hand Demos**, stereo Web Audio synthesis, a neon audio-reactive visualizer, stereo `.wav` recording, and a downloadable Python ML desktop companion suite.

[![React 19](https://img.shields.io/badge/React-19-38BDF8?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vite 8](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)](https://vite.dev/)
[![MediaPipe](https://img.shields.io/badge/MediaPipe-21--Point%20Hands-34D399?style=flat-square)](https://developers.google.com/mediapipe)
[![Web Audio API](https://img.shields.io/badge/Audio-Stereo%20WAV-FB7185?style=flat-square)](#)

[How It Works](#how-it-works-step-by-step) · [Instruments](#virtual-instruments) · [Hand-OS Gestures](#universal-air-hand-os-gestures) · [Quick Start](#quick-start-step-by-step) · [Project Structure](#project-structure)

</div>

<p align="center">┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄</p>

## Overview

BandLab_X turns any browser into a spatial, hands-free music studio. Move your hands in front of your webcam—or hold real pens and sticks—to pluck strings, strike percussion, glide across floating keys, and sculpt continuous air-synth melodies with zero-delay stereo sound.

<p align="center">┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄</p>

Every instrument includes **slow-paced Visual Hand Demos** (`0.5x`, `0.75x`, and `1.0x`) featuring animated Left & Right Teacher Hands, dashed motion arrows, and a clickable beat-by-beat timeline so anyone can see exactly *how* to play before stepping onto the live stage.

<p align="center">┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄</p>

## How It Works (Step-by-Step)

| Step | Stage | What You Do |
| :---: | :--- | :--- |
| **Step 1** | **Welcome & Air Console** | Adjust master volume with a mid-air pinch-and-drag slider, enable webcam hand tracking, or jump straight in using mouse and keyboard. |
| **Step 2** | **Choose Instrument** | Pick from **9 virtual instruments**—Acoustic Guitar, Classical Tabla, Virtual Drumsticks, Air Piano, Handpan, Concert Harp, Wooden Marimba, Cosmic Theremin, or Classical Sitar—with instant audio previews. |
| **Step 3** | **Recording Mode** | Choose **Auto-Record & Save** (captures stereo `.wav` automatically on stage) or **Free Jam Mode** for relaxed practice. |
| **Step 4** | **Visual Hand Demo & Guide** | Watch animated Left & Right Teacher Hands demonstrate **2 slow guided lessons per instrument** (`0.5x` / `0.75x` / `1.0x`), click individual beats, or tap **Watch & Hear** on any gesture card. |
| **Step 5** | **Live Stage & Music Files** | Perform live with bare hands, real pens/sticks, mouse, or keyboard—complete with Ghost Teacher Hands, AI Selfie Cutout stage backgrounds, a neon stereo visualizer, and an IndexedDB recording file manager. |

<p align="center">┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄</p>

## Studio Features

<details open>
<summary><strong>View Feature Details</strong></summary>

<br />

- **9 Hand-Gesture Virtual Instruments** — Zero-delay Web Audio API stereo synthesis across strings, percussion, mallets, keys, and continuous air synth.
- **Interactive Visual Hand Demo Theater** — 18 slow-paced lessons (2 per instrument) with animated Left/Right Teacher Hands, dashed trajectory arrows, live hand cues, and clickable beat timelines.
- **Hands-Free Air Hand-OS Control** — Point to aim the air cursor, pinch to click or drag sliders, adjust volume along the left edge, or hold a closed fist to stop recording.
- **Hand + Physical Pen / Stick Tracking** — Switch smoothly between `Hand + Stick`, `Hand`, and `Stick / Pen` modes with optical color calibration.
- **AI Selfie Cutout & Custom Stage Backdrops** — Perform over **Real Camera**, **Funny Boy** animated emoji stage, or **Custom Instrument Stage** artwork powered by MediaPipe selfie segmentation.
- **Stereo `.wav` Recorder & Music File Manager** — Record, play back, rename, download, and manage saved performances stored locally in IndexedDB.
- **Python ML Desktop Suite** — Built-in exporter for the companion `PySide6` + `MediaPipe` + `scikit-learn` desktop application code.

</details>

<p align="center">┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄</p>

## Virtual Instruments

<details open>
<summary><strong>View All 9 Instruments & Controls</strong></summary>

<br />

| # | Instrument | Left Hand Gesture | Right Hand Gesture | Keyboard Backup |
| :-: | :--- | :--- | :--- | :--- |
| **1** | **Acoustic Guitar** | Finger count selects chords (`Em`, `G`, `C`, `D`, `Am`, `F`) | Sweep vertically across 6 glowing strings to pluck or strum | `1–6` Chords · `A–H` Strings · `Space` Strum |
| **2** | **Classical Tabla** | Strike Bayan bass (`Ghe`, `Ka`) + spread hand to bend pitch | Strike Dayan treble zones (`Na` rim, `Tin` ring, `Tun` center) | `A / S` Bayan · `J / K / L` Dayan |
| **3** | **Virtual Drumsticks** | Left stick strikes Hi-Hat, Snare, and Left Crash | Right stick strikes Tom, Crash, Snare, and Kick zone | `Q W E R T Y` Drum pads |
| **4** | **Air Piano Keys** | Lower octave bass notes & warm root harmony | Upper melody notes across illuminated C-Major keys | `A S D F G H J K` C4–C5 |
| **5** | **Resonant Handpan** | Tap left harmonic petals & central `Ding` bass dome | Tap right treble tone fields for ambient arpeggios | `1–9` Ding & radial petals |
| **6** | **Concert Harp** | Pluck warm bass strings (`C3–G3`) or add octave shimmer | Glide horizontally across 12 golden strings for glissandos | `1–9, 0, -, =` Strings · `Space` Glissando |
| **7** | **Wooden Marimba** | Left yarn mallet strikes warm low rosewood bars (`C4–F4`) | Right yarn mallet strikes upper bars (`G4–C5`) & double-stops | `A S D F G H J K` Rosewood bars |
| **8** | **Cosmic Theremin** | Raise or lower hand to swell volume & vibrato shimmer | Glide left-to-right across the continuous pitch ribbon | `A S D F G H J K` Pitch notes |
| **9** | **Classical Sitar** | Trigger bottom-left Tanpura drone & lift hand for Meend bend | Pluck across 8 glowing Raga Yaman frets (`Sa`–`Sa'`) | `Space` Drone · `A–K` Raga frets |

</details>

<p align="center">┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄</p>

## Universal Air Hand-OS Gestures

<details>
<summary><strong>View Hands-Free Navigation Controls</strong></summary>

<br />

| Gesture | Hand | Studio Action |
| :--- | :---: | :--- |
| **Index Finger Point** | Either | Move the glowing spatial air cursor across menus and controls |
| **Thumb + Index Pinch** | Either | Click buttons, switch instruments, or drag glass sliders |
| **Left-Edge Pinch & Slide** | Left | Adjust Master Audio Volume smoothly in mid-air |
| **Hold Closed Fist (1.2s)** | Either | Stop active recording and auto-save a stereo `.wav` track |

</details>

<p align="center">┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄</p>

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19 · TypeScript · Vite 8 · Tailwind CSS v4 · Motion · Lucide Icons |
| **Computer Vision** | `@mediapipe/tasks-vision` (21-Point Hand Landmarker + Selfie Segmenter) · Optical HSV Stick Tracker |
| **Audio Synthesis** | Native Web Audio API Stereo Engine · Real-Time Stereo PCM `.wav` Encoder |
| **Local Storage** | Browser IndexedDB (`src/storage/musicStorage.ts`) |

<p align="center">┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄</p>

## Quick Start (Step-by-Step)

### Step 1 — Check Prerequisites

- **Node.js** `20+` (or **Bun**)
- A modern browser with **Web Audio API** support (plus a **webcam** for live hand tracking—mouse, touch, and keyboard work automatically without a camera)

<p align="center">┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄</p>

### Step 2 — Install Dependencies

```bash
npm install
```

<p align="center">┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄</p>

### Step 3 — Start the Local Development Server

```bash
npm run dev
```

Open **`http://localhost:3000`** in your browser.

<p align="center">┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄</p>

### Step 4 — Verify, Test & Build

<details>
<summary><strong>View All Available Scripts & Environment Variables</strong></summary>

<br />

```bash
# Type-check with TypeScript
npm run lint

# Run unit tests for demo pacing & Teacher Hand trajectories
npx tsx --test src/utils/demoEngine.test.ts

# Build production bundle
npm run build

# Preview production build locally
npm run preview
```

#### Environment Variables (Optional)

Copy `.env.example` to `.env` if you customize deployment settings:

```env
GEMINI_API_KEY="MY_GEMINI_API_KEY"
APP_URL="MY_APP_URL"
```

</details>

<p align="center">┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄</p>

## Project Structure

<details>
<summary><strong>View Repository Tree</strong></summary>

<br />

```text
├── index.html
├── metadata.json
├── package.json
└── src/
    ├── App.tsx                        # Main 5-step studio shell & global Hand-OS wiring
    ├── components/
    │   ├── GlassSlider.tsx            # Pinch-draggable glassmorphism slider
    │   ├── HandCursorOverlay.tsx      # Air cursor & pinch ring overlay
    │   └── VisualDemoTheater.tsx      # 60fps visual demo canvas + speed & beat controls
    ├── data/
    │   ├── instruments.ts             # 9 instrument definitions, gestures & scale tables
    │   ├── sampleDemos.ts             # 18 slow-paced guided lessons (2 per instrument)
    │   └── pythonSuite.ts             # Exportable Python PySide6 + MediaPipe ML suite
    ├── engine/
    │   ├── audioEngine.ts             # Stereo Web Audio synthesizers & WAV recorder
    │   ├── handTracker.ts             # MediaPipe 21-point hand landmark processor
    │   ├── objectStickTracker.ts      # Optical pen/stick tracker
    │   ├── selfieSegmenter.ts         # Real-time background segmentation
    │   ├── stageBackdrops.ts          # Instrument & Funny Boy stage backdrop loader
    │   └── teacherHandRenderer.ts     # Animated Left/Right Teacher Hands & motion arrows
    ├── hooks/
    │   └── useHandOS.ts               # Camera lifecycle & Air Hand-OS cursor hook
    ├── storage/
    │   └── musicStorage.ts            # IndexedDB persistence for recorded WAV tracks
    ├── utils/
    │   ├── demoEngine.ts              # Pure timing, speed scaling & Teacher Hand pose math
    │   └── demoEngine.test.ts         # Unit tests (node:test)
    └── views/
        ├── WelcomeView.tsx
        ├── InstrumentPickerView.tsx
        ├── RecordPromptView.tsx
        ├── GestureGuideView.tsx
        ├── LiveStageView.tsx
        ├── MusicFilesView.tsx
        └── PythonMLView.tsx
```

</details>

<p align="center">┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄</p>

## Camera & Audio Tips

- Allow **camera permission** when prompted to enable 21-point hand tracking, pen/stick tracking, and AI stage backgrounds.
- Playing without a webcam? Every instrument and Visual Hand Demo responds smoothly to **mouse click/drag, touch, and keyboard shortcuts**.
- Click any control once (or press **Watch & Play Demo**) to unlock browser stereo audio playback.

<p align="center">┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄┄</p>

<div align="center">
  <sub>Built for expressive spatial music making · <strong>BandLab_X</strong></sub>
</div>
