import {
  GUITAR_CHORDS,
  HANDPAN_NOTES,
  HARP_NOTES,
  MARIMBA_NOTES,
  PIANO_NOTES,
  SITAR_NOTES,
  THEREMIN_NOTES,
} from '../data/instruments';
import { DrumPadId, GuitarChord, InstrumentId, TablaStroke } from '../types/bandlab';

export interface StereoSpectrum {
  left: Uint8Array;
  right: Uint8Array;
  leftEnergy: number;
  rightEnergy: number;
  bassEnergy: number;
  midEnergy: number;
  trebleEnergy: number;
}

class BandLabAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private splitter: ChannelSplitterNode | null = null;
  private analyserLeft: AnalyserNode | null = null;
  private analyserRight: AnalyserNode | null = null;
  private leftData: Uint8Array<ArrayBuffer> = new Uint8Array(new ArrayBuffer(64));
  private rightData: Uint8Array<ArrayBuffer> = new Uint8Array(new ArrayBuffer(64));
  private noiseBuffer: AudioBuffer | null = null;
  private volume = 0.82;

  // PCM Stereo WAV Recording state
  private recorderNode: ScriptProcessorNode | null = null;
  private silentSink: GainNode | null = null;
  private isRecording = false;
  private recordedLeft: Float32Array[] = [];
  private recordedRight: Float32Array[] = [];
  private recordedSamples = 0;
  private recordStartTime = 0;
  private stateListeners = new Set<(state: 'uninitialized' | 'suspended' | 'running') => void>();

  constructor() {
    if (typeof window !== 'undefined') {
      const unlockHandler = () => {
        void this.unlock();
      };
      window.addEventListener('pointerdown', unlockHandler, { passive: true, capture: true });
      window.addEventListener('keydown', unlockHandler, { passive: true, capture: true });
      window.addEventListener('touchstart', unlockHandler, { passive: true, capture: true });
    }
  }

  public onStateChange(cb: (state: 'uninitialized' | 'suspended' | 'running') => void): () => void {
    this.stateListeners.add(cb);
    cb(this.getAudioState());
    return () => {
      this.stateListeners.delete(cb);
    };
  }

  public getAudioState(): 'uninitialized' | 'suspended' | 'running' {
    if (!this.ctx) return 'uninitialized';
    return this.ctx.state === 'running' ? 'running' : 'suspended';
  }

  private notifyState(): void {
    const state = this.getAudioState();
    this.stateListeners.forEach((cb) => cb(state));
  }

  public async unlock(): Promise<boolean> {
    const ctx = this.ensureContext();
    if (ctx.state === 'suspended') {
      try {
        await ctx.resume();
      } catch {
        // Browser may still require a direct trusted user click
      }
    }
    // Play a 1-sample silent buffer to guarantee unlock across Chromium/Safari
    try {
      const buf = ctx.createBuffer(1, 1, ctx.sampleRate);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
    } catch {
      // Ignore unlock buffer error
    }
    this.notifyState();
    return ctx.state === 'running';
  }

  public ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx({ latencyHint: 'interactive' });
      this.ctx.onstatechange = () => this.notifyState();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume * 1.45;

      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.value = -12;
      this.compressor.knee.value = 16;
      this.compressor.ratio.value = 5;
      this.compressor.attack.value = 0.002;
      this.compressor.release.value = 0.14;

      this.splitter = this.ctx.createChannelSplitter(2);
      this.analyserLeft = this.ctx.createAnalyser();
      this.analyserRight = this.ctx.createAnalyser();
      this.analyserLeft.fftSize = 128;
      this.analyserRight.fftSize = 128;
      this.analyserLeft.smoothingTimeConstant = 0.72;
      this.analyserRight.smoothingTimeConstant = 0.72;

      this.leftData = new Uint8Array(new ArrayBuffer(this.analyserLeft.frequencyBinCount));
      this.rightData = new Uint8Array(new ArrayBuffer(this.analyserRight.frequencyBinCount));

      this.masterGain.connect(this.compressor);
      this.compressor.connect(this.ctx.destination);
      this.compressor.connect(this.splitter);
      this.splitter.connect(this.analyserLeft, 0);
      this.splitter.connect(this.analyserRight, 1);

      // Pre-build 2s white noise buffer for snare, hi-hat, crash, pick attacks
      const sampleRate = this.ctx.sampleRate;
      this.noiseBuffer = this.ctx.createBuffer(1, sampleRate * 2, sampleRate);
      const output = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < output.length; i++) {
        output[i] = Math.random() * 2 - 1;
      }
      this.notifyState();
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().then(() => this.notifyState());
    }
    return this.ctx;
  }

  public setVolume(percent: number): void {
    const clamped = Math.max(0, Math.min(100, percent));
    this.volume = clamped / 100;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume * 1.45, this.ctx.currentTime, 0.015);
    }
  }

  public getVolumePercent(): number {
    return Math.round(this.volume * 100);
  }

  public getStereoSpectrum(): StereoSpectrum {
    if (!this.analyserLeft || !this.analyserRight) {
      return {
        left: this.leftData,
        right: this.rightData,
        leftEnergy: 0,
        rightEnergy: 0,
        bassEnergy: 0,
        midEnergy: 0,
        trebleEnergy: 0,
      };
    }

    this.analyserLeft.getByteFrequencyData(this.leftData);
    this.analyserRight.getByteFrequencyData(this.rightData);

    let lSum = 0;
    let rSum = 0;
    let bass = 0;
    let mid = 0;
    let treble = 0;
    const len = this.leftData.length;

    for (let i = 0; i < len; i++) {
      const l = this.leftData[i] / 255;
      const r = this.rightData[i] / 255;
      lSum += l;
      rSum += r;
      const avg = (l + r) * 0.5;
      if (i < 8) bass += avg;
      else if (i < 28) mid += avg;
      else treble += avg;
    }

    return {
      left: this.leftData,
      right: this.rightData,
      leftEnergy: Math.min(1, (lSum / len) * 2.2),
      rightEnergy: Math.min(1, (rSum / len) * 2.2),
      bassEnergy: Math.min(1, (bass / 8) * 1.4),
      midEnergy: Math.min(1, (mid / 20) * 1.8),
      trebleEnergy: Math.min(1, (treble / Math.max(1, len - 28)) * 2.4),
    };
  }

  private createPanner(ctx: AudioContext, pan: number): StereoPannerNode {
    const panner = ctx.createStereoPanner();
    panner.pan.value = Math.max(-0.9, Math.min(0.9, pan));
    panner.connect(this.masterGain!);
    return panner;
  }

  // ==================== 1. ACOUSTIC GUITAR SYNTH ====================
  public playGuitarString(stringIdx: number, chord: GuitarChord, velocity = 0.8, pan?: number): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const chordDef = GUITAR_CHORDS[chord];
    const freq = chordDef.freqs[Math.max(0, Math.min(5, stringIdx))];
    const vel = Math.max(0.25, Math.min(1, velocity));
    const stereoPan = pan ?? -0.45 + (stringIdx / 5) * 0.9;
    const out = this.createPanner(ctx, stereoPan);

    // Rich plucked string body using filtered sawtooth + warm triangle fundamental + octave shimmer
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 2, now);
    osc2.detune.setValueAtTime(3.5, now);

    // Subtle pitch pluck transient (string tension snap)
    osc1.frequency.exponentialRampToValueAtTime(freq * 1.007, now + 0.004);
    osc1.frequency.exponentialRampToValueAtTime(freq, now + 0.032);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    const peakCutoff = Math.min(5800, freq * (5.5 + vel * 6.5));
    filter.frequency.setValueAtTime(peakCutoff, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(320, freq * 1.9), now + 0.95);
    filter.Q.value = 1.8;

    const bodyResonance = ctx.createBiquadFilter();
    bodyResonance.type = 'peaking';
    bodyResonance.frequency.value = 190;
    bodyResonance.gain.value = 4.2;

    const gain = ctx.createGain();
    const decay = 1.6 + (5 - stringIdx) * 0.25;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.26 * vel, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.08 * vel, now + 0.28);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + decay);

    const osc2Gain = ctx.createGain();
    osc2Gain.gain.value = 0.34;

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(bodyResonance);
    bodyResonance.connect(gain);
    gain.connect(out);

    // Crisp plectrum attack noise burst
    if (this.noiseBuffer) {
      const pick = ctx.createBufferSource();
      pick.buffer = this.noiseBuffer;
      const pickFilter = ctx.createBiquadFilter();
      pickFilter.type = 'bandpass';
      pickFilter.frequency.value = 2600 + stringIdx * 320;
      pickFilter.Q.value = 2.2;
      const pickGain = ctx.createGain();
      pickGain.gain.setValueAtTime(0.11 * vel, now);
      pickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);
      pick.connect(pickFilter);
      pickFilter.connect(pickGain);
      pickGain.connect(out);
      pick.start(now);
      pick.stop(now + 0.03);
    }

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + decay + 0.05);
    osc2.stop(now + decay + 0.05);
  }

  public strumGuitarChord(chord: GuitarChord, direction: 'down' | 'up' = 'down', velocity = 0.85): void {
    const order = direction === 'down' ? [0, 1, 2, 3, 4, 5] : [5, 4, 3, 2, 1, 0];
    order.forEach((sIdx, i) => {
      window.setTimeout(() => {
        this.playGuitarString(sIdx, chord, velocity * (0.88 + i * 0.02));
      }, i * 24);
    });
  }

  // ==================== 2. CLASSICAL TABLA SYNTH ====================
  public playTablaStroke(stroke: TablaStroke, velocity = 0.85, bend = 0.35): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const vel = Math.max(0.3, Math.min(1, velocity));

    if (stroke === 'dha') {
      this.playTablaStroke('ghe', vel, bend);
      this.playTablaStroke('na', vel * 0.92, 0);
      return;
    }

    // BAYAN (Left bass drum)
    if (stroke === 'ghe' || stroke === 'ka') {
      const out = this.createPanner(ctx, -0.45);
      if (stroke === 'ghe') {
        const osc = ctx.createOscillator();
        const over = ctx.createOscillator();
        osc.type = 'sine';
        over.type = 'triangle';
        const baseFreq = 92 + bend * 46;
        osc.frequency.setValueAtTime(baseFreq * 1.38, now);
        osc.frequency.exponentialRampToValueAtTime(baseFreq, now + 0.065);
        osc.frequency.linearRampToValueAtTime(baseFreq * (1.05 + bend * 0.35), now + 0.28);

        over.frequency.setValueAtTime(baseFreq * 2.02, now);
        over.frequency.exponentialRampToValueAtTime(baseFreq * 1.98, now + 0.14);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.linearRampToValueAtTime(0.58 * vel, now + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.24 * vel, now + 0.16);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.56);

        const overGain = ctx.createGain();
        overGain.gain.value = 0.18;

        osc.connect(gain);
        over.connect(overGain);
        overGain.connect(gain);
        gain.connect(out);

        osc.start(now);
        over.start(now);
        osc.stop(now + 0.6);
        over.stop(now + 0.6);
      } else {
        // Crisp muted Ka slap
        if (this.noiseBuffer) {
          const src = ctx.createBufferSource();
          src.buffer = this.noiseBuffer;
          const bp = ctx.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.value = 820;
          bp.Q.value = 1.6;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.45 * vel, now);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
          src.connect(bp);
          bp.connect(g);
          g.connect(out);
          src.start(now);
          src.stop(now + 0.085);
        }
      }
      return;
    }

    // DAYAN (Right tuned treble drum: Na, Tin, Tun)
    const out = this.createPanner(ctx, 0.45);
    const fundamental = stroke === 'na' ? 293.66 : stroke === 'tin' ? 311.13 : 261.63;
    const harmonicRatios =
      stroke === 'na' ? [1, 2.0, 3.01, 4.02] : stroke === 'tin' ? [1, 1.49, 2.01, 2.98] : [1, 1.5, 2.0];
    const decayTime = stroke === 'tun' ? 0.62 : stroke === 'tin' ? 0.45 : 0.36;

    harmonicRatios.forEach((ratio, idx) => {
      const osc = ctx.createOscillator();
      osc.type = idx === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(fundamental * ratio * 1.03, now);
      osc.frequency.exponentialRampToValueAtTime(fundamental * ratio, now + 0.018);

      const g = ctx.createGain();
      const weight = idx === 0 ? 0.36 : 0.24 / idx;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(weight * vel, now + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, now + decayTime / (1 + idx * 0.32));

      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + decayTime + 0.04);
    });

    // Syahi fingertip snap transient
    if (this.noiseBuffer) {
      const snap = ctx.createBufferSource();
      snap.buffer = this.noiseBuffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'bandpass';
      hp.frequency.value = stroke === 'na' ? 3100 : 1900;
      hp.Q.value = 2.8;
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.24 * vel, now);
      sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
      snap.connect(hp);
      hp.connect(sg);
      sg.connect(out);
      snap.start(now);
      snap.stop(now + 0.04);
    }
  }

  // ==================== 3. VIRTUAL DRUMSTICKS KIT SYNTH ====================
  public playDrumPad(pad: DrumPadId, velocity = 0.88): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const vel = Math.max(0.25, Math.min(1, velocity));

    if (pad === 'kick') {
      const out = this.createPanner(ctx, 0);
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(155, now);
      osc.frequency.exponentialRampToValueAtTime(44, now + 0.11);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.82 * vel, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + 0.45);
      return;
    }

    if (pad === 'snare') {
      const out = this.createPanner(ctx, -0.2);
      // Shell body
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(215, now);
      osc.frequency.exponentialRampToValueAtTime(125, now + 0.07);
      const og = ctx.createGain();
      og.gain.setValueAtTime(0.42 * vel, now);
      og.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
      osc.connect(og);
      og.connect(out);
      osc.start(now);
      osc.stop(now + 0.16);

      // Snare wires noise
      if (this.noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 1450;
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.55 * vel, now);
        ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
        src.connect(hp);
        hp.connect(ng);
        ng.connect(out);
        src.start(now);
        src.stop(now + 0.24);
      }
      return;
    }

    if (pad === 'tom') {
      const out = this.createPanner(ctx, 0.28);
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(235, now);
      osc.frequency.exponentialRampToValueAtTime(112, now + 0.18);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.62 * vel, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);
      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + 0.38);
      return;
    }

    // Metallic Hi-Hat or Crash Cymbal
    const isCrash = pad === 'crash';
    const out = this.createPanner(ctx, isCrash ? 0.52 : -0.58);
    const ratios = [263, 400, 421, 474, 587, 845];
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = isCrash ? 4200 : 6800;
    const g = ctx.createGain();
    const dur = isCrash ? 1.15 : 0.11;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime((isCrash ? 0.32 : 0.28) * vel, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    hp.connect(g);
    g.connect(out);

    ratios.forEach((f) => {
      const osc = ctx.createOscillator();
      osc.type = 'square';
      osc.frequency.value = f * (isCrash ? 1.35 : 1.75);
      osc.connect(hp);
      osc.start(now);
      osc.stop(now + dur + 0.03);
    });

    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const ng = ctx.createGain();
      ng.gain.value = isCrash ? 0.45 : 0.35;
      src.connect(ng);
      ng.connect(hp);
      src.start(now);
      src.stop(now + dur + 0.03);
    }
  }

  // ==================== 4. AIR PIANO SYNTH ====================
  public playPianoNote(noteIdx: number, velocity = 0.82): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const item = PIANO_NOTES[Math.max(0, Math.min(PIANO_NOTES.length - 1, noteIdx))];
    const vel = Math.max(0.25, Math.min(1, velocity));
    const pan = -0.55 + (noteIdx / (PIANO_NOTES.length - 1)) * 1.1;
    const out = this.createPanner(ctx, pan);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1200 + vel * 4200, now);
    filter.frequency.exponentialRampToValueAtTime(680, now + 1.2);

    const masterNote = ctx.createGain();
    masterNote.gain.setValueAtTime(0.0001, now);
    masterNote.gain.linearRampToValueAtTime(0.32 * vel, now + 0.008);
    masterNote.gain.exponentialRampToValueAtTime(0.11 * vel, now + 0.45);
    masterNote.gain.exponentialRampToValueAtTime(0.0001, now + 1.7);

    filter.connect(masterNote);
    masterNote.connect(out);

    const partials: Array<{ mult: number; amp: number; type: OscillatorType; detune: number }> = [
      { mult: 1, amp: 0.65, type: 'triangle', detune: -2 },
      { mult: 1, amp: 0.45, type: 'sine', detune: 2.5 },
      { mult: 2, amp: 0.25, type: 'sine', detune: 0 },
      { mult: 3, amp: 0.1, type: 'sine', detune: 1 },
    ];

    partials.forEach((p) => {
      const osc = ctx.createOscillator();
      osc.type = p.type;
      osc.frequency.value = item.freq * p.mult;
      osc.detune.value = p.detune;
      const g = ctx.createGain();
      g.gain.value = p.amp;
      osc.connect(g);
      g.connect(filter);
      osc.start(now);
      osc.stop(now + 1.75);
    });
  }

  // ==================== 5. RESONANT HANDPAN SYNTH ====================
  public playHandpanNote(petalIdx: number, velocity = 0.82): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const item = HANDPAN_NOTES[Math.max(0, Math.min(HANDPAN_NOTES.length - 1, petalIdx))];
    const vel = Math.max(0.25, Math.min(1, velocity));
    const pan = petalIdx === 0 ? 0 : Math.cos(((petalIdx - 1) / 8) * Math.PI * 2) * 0.6;
    const out = this.createPanner(ctx, pan);

    const harmonics = [
      { mult: 1.0, amp: 0.46, dur: 2.3 },
      { mult: 2.0, amp: 0.22, dur: 1.45 },
      { mult: 3.0, amp: 0.09, dur: 0.75 },
    ];

    harmonics.forEach((h) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(item.freq * h.mult, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(h.amp * vel, now + 0.014);
      g.gain.exponentialRampToValueAtTime(0.0001, now + h.dur);
      osc.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + h.dur + 0.05);
    });
  }

  // ==================== 6. CONCERT HARP SYNTH ====================
  public playHarpString(stringIdx: number, velocity = 0.82, shimmer = 0.4): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const clampedIdx = Math.max(0, Math.min(HARP_NOTES.length - 1, stringIdx));
    const item = HARP_NOTES[clampedIdx];
    const vel = Math.max(0.25, Math.min(1, velocity));
    const pan = -0.62 + (clampedIdx / (HARP_NOTES.length - 1)) * 1.24;
    const out = this.createPanner(ctx, pan);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1800 + vel * 3400 + shimmer * 1200, now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(420, item.freq * 2.2), now + 1.8);
    filter.Q.value = 1.2;

    const env = ctx.createGain();
    const decay = 2.4 + (11 - clampedIdx) * 0.1;
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.3 * vel, now + 0.007);
    env.gain.exponentialRampToValueAtTime(0.11 * vel, now + 0.48);
    env.gain.exponentialRampToValueAtTime(0.0001, now + decay);

    filter.connect(env);
    env.connect(out);

    const partials: Array<{ mult: number; amp: number; type: OscillatorType; detune: number }> = [
      { mult: 1, amp: 0.72, type: 'triangle', detune: -1.5 },
      { mult: 2, amp: 0.32 + shimmer * 0.18, type: 'sine', detune: 2 },
      { mult: 3, amp: 0.12 + shimmer * 0.1, type: 'sine', detune: 0 },
    ];

    partials.forEach((p) => {
      const osc = ctx.createOscillator();
      osc.type = p.type;
      osc.frequency.setValueAtTime(item.freq * p.mult, now);
      osc.detune.value = p.detune;
      const g = ctx.createGain();
      g.gain.value = p.amp;
      osc.connect(g);
      g.connect(filter);
      osc.start(now);
      osc.stop(now + decay + 0.05);
    });
  }

  public strumHarpGlissando(startIdx = 0, endIdx = 11, velocity = 0.8, stepMs = 85): void {
    const step = startIdx <= endIdx ? 1 : -1;
    let count = 0;
    for (let idx = startIdx; step > 0 ? idx <= endIdx : idx >= endIdx; idx += step) {
      const sIdx = idx;
      const delay = count * stepMs;
      window.setTimeout(() => {
        this.playHarpString(sIdx, velocity * (0.86 + (sIdx % 3) * 0.04), 0.55);
      }, delay);
      count++;
    }
  }

  // ==================== 7. WOODEN MARIMBA SYNTH ====================
  public playMarimbaBar(barIdx: number, velocity = 0.85): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const clampedIdx = Math.max(0, Math.min(MARIMBA_NOTES.length - 1, barIdx));
    const item = MARIMBA_NOTES[clampedIdx];
    const vel = Math.max(0.28, Math.min(1, velocity));
    const pan = -0.58 + (clampedIdx / (MARIMBA_NOTES.length - 1)) * 1.16;
    const out = this.createPanner(ctx, pan);

    // Warm rosewood fundamental (sine + soft triangle)
    const fund = ctx.createOscillator();
    fund.type = 'sine';
    fund.frequency.setValueAtTime(item.freq, now);
    const fg = ctx.createGain();
    fg.gain.setValueAtTime(0.0001, now);
    fg.gain.linearRampToValueAtTime(0.48 * vel, now + 0.005);
    fg.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
    fund.connect(fg);
    fg.connect(out);
    fund.start(now);
    fund.stop(now + 0.76);

    // Classic marimba 4x rosewood overtone (decays fast for authentic wooden "tok")
    const over = ctx.createOscillator();
    over.type = 'sine';
    over.frequency.setValueAtTime(item.freq * 4, now);
    const og = ctx.createGain();
    og.gain.setValueAtTime(0.0001, now);
    og.gain.linearRampToValueAtTime(0.2 * vel, now + 0.003);
    og.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    over.connect(og);
    og.connect(out);
    over.start(now);
    over.stop(now + 0.16);

    // Soft yarn mallet strike click
    if (this.noiseBuffer) {
      const click = ctx.createBufferSource();
      click.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = Math.min(3600, item.freq * 3.8);
      bp.Q.value = 3.2;
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.18 * vel, now);
      cg.gain.exponentialRampToValueAtTime(0.0001, now + 0.022);
      click.connect(bp);
      bp.connect(cg);
      cg.connect(out);
      click.start(now);
      click.stop(now + 0.03);
    }
  }

  // ==================== 8. COSMIC THEREMIN SYNTH ====================
  public playThereminTone(freq: number, expression = 0.8, durationSec = 0.75, pan = 0): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const clampedFreq = Math.max(150, Math.min(1100, freq));
    const expr = Math.max(0.25, Math.min(1, expression));
    const out = this.createPanner(ctx, pan);

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sine';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(clampedFreq * 0.985, now);
    osc1.frequency.exponentialRampToValueAtTime(clampedFreq, now + 0.09);
    osc2.frequency.setValueAtTime(clampedFreq * 2, now);

    // Expressive singing 5.6 Hz theremin vibrato LFO
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 5.6;
    lfoGain.gain.value = clampedFreq * (0.012 + expr * 0.01);
    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900 + expr * 2600, now);
    filter.Q.value = 2.4;

    const osc2Gain = ctx.createGain();
    osc2Gain.gain.value = 0.16 * expr;

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.32 * expr, now + 0.12);
    env.gain.setValueAtTime(0.28 * expr, now + Math.max(0.16, durationSec * 0.65));
    env.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc1.connect(filter);
    osc2.connect(osc2Gain);
    osc2Gain.connect(filter);
    filter.connect(env);
    env.connect(out);

    lfo.start(now);
    osc1.start(now);
    osc2.start(now);
    lfo.stop(now + durationSec + 0.05);
    osc1.stop(now + durationSec + 0.05);
    osc2.stop(now + durationSec + 0.05);
  }

  public playThereminNote(noteIdx: number, expression = 0.82, durationSec = 0.85): void {
    const clampedIdx = Math.max(0, Math.min(THEREMIN_NOTES.length - 1, noteIdx));
    const item = THEREMIN_NOTES[clampedIdx];
    const pan = -0.45 + (clampedIdx / (THEREMIN_NOTES.length - 1)) * 0.9;
    this.playThereminTone(item.freq, expression, durationSec, pan);
  }

  // ==================== 9. CLASSICAL SITAR & TANPURA SYNTH ====================
  public playSitarNote(noteIdx: number, bend = 0.2, velocity = 0.86): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const clampedIdx = Math.max(0, Math.min(SITAR_NOTES.length - 1, noteIdx));
    const item = SITAR_NOTES[clampedIdx];
    const vel = Math.max(0.28, Math.min(1, velocity));
    const pan = -0.4 + (clampedIdx / (SITAR_NOTES.length - 1)) * 0.8;
    const out = this.createPanner(ctx, pan);

    // Meend pitch glide (classical upward string pull)
    const targetFreq = item.freq * (1 + Math.max(0, Math.min(0.22, bend * 0.16)));

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'sawtooth';
    osc2.type = 'triangle';
    osc1.frequency.setValueAtTime(item.freq, now);
    osc1.frequency.exponentialRampToValueAtTime(targetFreq, now + 0.18);
    osc1.frequency.exponentialRampToValueAtTime(item.freq * (1 + bend * 0.06), now + 0.52);

    osc2.frequency.setValueAtTime(item.freq * 2.004, now);
    osc2.frequency.exponentialRampToValueAtTime(targetFreq * 2.004, now + 0.18);

    // Jawari resonant metallic bridge formant filter
    const jawari = ctx.createBiquadFilter();
    jawari.type = 'bandpass';
    jawari.frequency.setValueAtTime(1650 + clampedIdx * 160, now);
    jawari.frequency.exponentialRampToValueAtTime(980, now + 1.1);
    jawari.Q.value = 3.2;

    const body = ctx.createBiquadFilter();
    body.type = 'lowpass';
    body.frequency.setValueAtTime(3400, now);
    body.frequency.exponentialRampToValueAtTime(1100, now + 1.4);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.32 * vel, now + 0.008);
    env.gain.exponentialRampToValueAtTime(0.13 * vel, now + 0.36);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 1.65);

    const sympGain = ctx.createGain();
    sympGain.gain.value = 0.42;

    osc1.connect(body);
    osc1.connect(jawari);
    osc2.connect(sympGain);
    sympGain.connect(jawari);
    jawari.connect(env);
    body.connect(env);
    env.connect(out);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 1.7);
    osc2.stop(now + 1.7);
  }

  public playSitarDrone(velocity = 0.72): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const out = this.createPanner(ctx, -0.2);
    // Warm Tanpura Sa (D2) + Pa (A2) + upper Sa (D3) shimmer
    [73.42, 110.0, 146.83].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = i === 0 ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(750 + i * 280, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime((i === 0 ? 0.2 : 0.1) * velocity, now + 0.22);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
      osc.connect(lp);
      lp.connect(g);
      g.connect(out);
      osc.start(now);
      osc.stop(now + 2.45);
    });
  }

  // ==================== METRONOME & PREVIEW ====================
  public playMetronomeClick(isAccent: boolean): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isAccent ? 1280 : 880, now);
    osc.frequency.exponentialRampToValueAtTime(isAccent ? 760 : 540, now + 0.03);
    const g = ctx.createGain();
    g.gain.setValueAtTime(isAccent ? 0.22 : 0.13, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
    osc.connect(g);
    g.connect(this.masterGain!);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playUiTick(kind: 'click' | 'confirm' | 'stop' = 'click'): void {
    const ctx = this.ensureContext();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    const base = kind === 'confirm' ? 660 : kind === 'stop' ? 390 : 520;
    osc.frequency.setValueAtTime(base, now);
    if (kind === 'confirm') {
      osc.frequency.setValueAtTime(880, now + 0.06);
    }
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + (kind === 'confirm' ? 0.16 : 0.07));
    osc.connect(g);
    g.connect(this.masterGain!);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playInstrumentPreview(instrument: InstrumentId): void {
    this.ensureContext();
    if (instrument === 'guitar') {
      this.strumGuitarChord('Em', 'down', 0.78);
      window.setTimeout(() => this.strumGuitarChord('G', 'up', 0.72), 420);
    } else if (instrument === 'tabla') {
      this.playTablaStroke('dha', 0.85, 0.35);
      window.setTimeout(() => this.playTablaStroke('tin', 0.8, 0), 210);
      window.setTimeout(() => this.playTablaStroke('na', 0.82, 0), 420);
      window.setTimeout(() => this.playTablaStroke('ghe', 0.9, 0.65), 620);
    } else if (instrument === 'drums') {
      this.playDrumPad('kick', 0.9);
      this.playDrumPad('hihat', 0.7);
      window.setTimeout(() => this.playDrumPad('snare', 0.86), 230);
      window.setTimeout(() => this.playDrumPad('tom', 0.8), 440);
      window.setTimeout(() => {
        this.playDrumPad('kick', 0.9);
        this.playDrumPad('crash', 0.78);
      }, 650);
    } else if (instrument === 'piano') {
      [0, 2, 4, 7].forEach((n, idx) => {
        window.setTimeout(() => this.playPianoNote(n, 0.8), idx * 140);
      });
    } else if (instrument === 'handpan') {
      [0, 1, 4, 6, 8].forEach((p, idx) => {
        window.setTimeout(() => this.playHandpanNote(p, 0.82), idx * 240);
      });
    } else if (instrument === 'harp') {
      this.strumHarpGlissando(0, 9, 0.8, 95);
    } else if (instrument === 'marimba') {
      [0, 2, 4, 7, 4].forEach((b, idx) => {
        window.setTimeout(() => this.playMarimbaBar(b, 0.86), idx * 220);
      });
    } else if (instrument === 'theremin') {
      [1, 3, 4, 6].forEach((n, idx) => {
        window.setTimeout(() => this.playThereminNote(n, 0.82, 0.55), idx * 320);
      });
    } else if (instrument === 'sitar') {
      this.playSitarDrone(0.68);
      [0, 2, 4, 6, 7].forEach((n, idx) => {
        window.setTimeout(() => this.playSitarNote(n, idx === 2 ? 0.6 : 0.15, 0.86), idx * 260);
      });
    }
  }

  // ==================== PCM STEREO WAV RECORDER ====================
  public startRecording(): void {
    const ctx = this.ensureContext();
    if (this.isRecording) return;

    this.recordedLeft = [];
    this.recordedRight = [];
    this.recordedSamples = 0;
    this.recordStartTime = performance.now();
    this.isRecording = true;

    // ScriptProcessorNode captures lossless stereo PCM directly from master compressor
    const processor = ctx.createScriptProcessor(2048, 2, 2);
    const silent = ctx.createGain();
    silent.gain.value = 0;

    processor.onaudioprocess = (ev) => {
      if (!this.isRecording) return;
      const inL = ev.inputBuffer.getChannelData(0);
      const inR = ev.inputBuffer.numberOfChannels > 1 ? ev.inputBuffer.getChannelData(1) : inL;
      this.recordedLeft.push(new Float32Array(inL));
      this.recordedRight.push(new Float32Array(inR));
      this.recordedSamples += inL.length;
    };

    this.compressor!.connect(processor);
    processor.connect(silent);
    silent.connect(ctx.destination);

    this.recorderNode = processor;
    this.silentSink = silent;
  }

  public getRecordingElapsedSec(): number {
    if (!this.isRecording) return 0;
    return (performance.now() - this.recordStartTime) / 1000;
  }

  public stopRecording(): { blob: Blob; durationSec: number; sampleRate: number; waveform: number[] } | null {
    if (!this.isRecording || !this.ctx) return null;
    this.isRecording = false;

    try {
      this.compressor?.disconnect(this.recorderNode!);
      this.recorderNode?.disconnect();
      this.silentSink?.disconnect();
    } catch {
      // ignore disconnect race
    }
    this.recorderNode = null;
    this.silentSink = null;

    const sampleRate = this.ctx.sampleRate;
    const totalSamples = Math.max(this.recordedSamples, Math.floor(sampleRate * 0.25));
    const left = mergeFloat32(this.recordedLeft, totalSamples);
    const right = mergeFloat32(this.recordedRight, totalSamples);
    const durationSec = totalSamples / sampleRate;
    const waveform = computeWaveformBars(left, right, 48);
    const wavBlob = encodeStereoWav(left, right, sampleRate);

    this.recordedLeft = [];
    this.recordedRight = [];
    this.recordedSamples = 0;

    return { blob: wavBlob, durationSec, sampleRate, waveform };
  }
}

function mergeFloat32(chunks: Float32Array[], totalLength: number): Float32Array {
  const result = new Float32Array(totalLength);
  let offset = 0;
  for (const chunk of chunks) {
    const copyLen = Math.min(chunk.length, totalLength - offset);
    if (copyLen <= 0) break;
    result.set(chunk.subarray(0, copyLen), offset);
    offset += copyLen;
  }
  return result;
}

function computeWaveformBars(left: Float32Array, right: Float32Array, barCount: number): number[] {
  const bars: number[] = [];
  const step = Math.max(1, Math.floor(left.length / barCount));
  let maxPeak = 0.02;
  for (let i = 0; i < barCount; i++) {
    let peak = 0;
    const start = i * step;
    const end = Math.min(left.length, start + step);
    for (let j = start; j < end; j += 8) {
      const amp = Math.max(Math.abs(left[j]), Math.abs(right[j]));
      if (amp > peak) peak = amp;
    }
    bars.push(peak);
    if (peak > maxPeak) maxPeak = peak;
  }
  return bars.map((v) => Math.max(0.08, Math.min(1, v / maxPeak)));
}

function encodeStereoWav(left: Float32Array, right: Float32Array, sampleRate: number): Blob {
  const numChannels = 2;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = left.length * blockAlign;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  writeAscii(view, 0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(view, 8, 'WAVE');
  writeAscii(view, 12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeAscii(view, 36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < left.length; i++) {
    const l = Math.max(-1, Math.min(1, left[i]));
    const r = Math.max(-1, Math.min(1, right[i]));
    view.setInt16(offset, l < 0 ? l * 0x8000 : l * 0x7fff, true);
    view.setInt16(offset + 2, r < 0 ? r * 0x8000 : r * 0x7fff, true);
    offset += 4;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

function writeAscii(view: DataView, offset: number, text: string): void {
  for (let i = 0; i < text.length; i++) {
    view.setUint8(offset + i, text.charCodeAt(i));
  }
}

export const audioEngine = new BandLabAudioEngine();
