import funnyBoyStageUrl from '../assets/images/funny_boy_stage_1797299496970.jpg';
import guitarStageUrl from '../assets/images/guitar_stage_1797299497653.jpg';
import tablaStageUrl from '../assets/images/tabla_stage_1797299496631.jpg';
import drumsStageUrl from '../assets/images/drums_stage_1797299499279.jpg';
import pianoStageUrl from '../assets/images/piano_stage_1797299501272.jpg';
import handpanStageUrl from '../assets/images/handpan_stage_1797299498977.jpg';
import harpStageUrl from '../assets/images/harp_stage_1797301065603.jpg';
import marimbaStageUrl from '../assets/images/marimba_stage_1797301067619.jpg';
import thereminStageUrl from '../assets/images/theremin_stage_1797301069083.jpg';
import sitarStageUrl from '../assets/images/sitar_stage_1797301067712.jpg';
import { InstrumentId } from '../types/bandlab';

export type StageBackgroundMode = 'real' | 'funny-boy' | 'instrument-stage';
export type FunnyBoyMood = 'cheeky' | 'silly' | 'rockstar';

export interface FloatingEmojiParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  char: string;
  size: number;
  life: number;
  rot: number;
  vRot: number;
}

export interface InstrumentBackdropMeta {
  title: string;
  subtitle: string;
  url: string;
  tintTop: string;
  tintBottom: string;
  rimGlow: string;
}

export const INSTRUMENT_BACKDROPS: Record<InstrumentId, InstrumentBackdropMeta> = {
  guitar: {
    title: 'Sunset Acoustic Lounge',
    subtitle: 'Warm amber string lights & cozy rooftop studio',
    url: guitarStageUrl,
    tintTop: 'rgba(245, 158, 11, 0.14)',
    tintBottom: 'rgba(15, 23, 42, 0.45)',
    rimGlow: '#F59E0B',
  },
  tabla: {
    title: 'Royal Heritage Darbar',
    subtitle: 'Candlelit sandstone archways & warm brass diyas',
    url: tablaStageUrl,
    tintTop: 'rgba(251, 146, 60, 0.14)',
    tintBottom: 'rgba(30, 14, 18, 0.45)',
    rimGlow: '#FB923C',
  },
  drums: {
    title: 'Neon Rock Arena',
    subtitle: 'Volumetric concert spotlights & live stadium energy',
    url: drumsStageUrl,
    tintTop: 'rgba(56, 189, 248, 0.15)',
    tintBottom: 'rgba(15, 10, 26, 0.42)',
    rimGlow: '#FB7185',
  },
  piano: {
    title: 'Aurora Glass Conservatory',
    subtitle: 'Midnight rooftop dome under violet-cyan northern lights',
    url: pianoStageUrl,
    tintTop: 'rgba(167, 139, 250, 0.15)',
    tintBottom: 'rgba(11, 16, 30, 0.44)',
    rimGlow: '#A78BFA',
  },
  handpan: {
    title: 'Moonlit Bamboo Sanctuary',
    subtitle: 'Tranquil emerald waterfall with glowing fireflies',
    url: handpanStageUrl,
    tintTop: 'rgba(52, 211, 153, 0.14)',
    tintBottom: 'rgba(8, 22, 20, 0.44)',
    rimGlow: '#34D399',
  },
  harp: {
    title: 'Celestial Marble Hall',
    subtitle: 'Twilight concert arches with floating golden lanterns',
    url: harpStageUrl,
    tintTop: 'rgba(251, 191, 36, 0.14)',
    tintBottom: 'rgba(11, 18, 32, 0.46)',
    rimGlow: '#FBBF24',
  },
  marimba: {
    title: 'Walnut Acoustic Studio',
    subtitle: 'Curved timber diffusers & warm studio uplighting',
    url: marimbaStageUrl,
    tintTop: 'rgba(249, 115, 22, 0.14)',
    tintBottom: 'rgba(20, 12, 8, 0.46)',
    rimGlow: '#F97316',
  },
  theremin: {
    title: 'Starlit Observatory Dome',
    subtitle: 'Midnight nebula skylight & brushed brass wave consoles',
    url: thereminStageUrl,
    tintTop: 'rgba(34, 211, 238, 0.14)',
    tintBottom: 'rgba(10, 12, 26, 0.46)',
    rimGlow: '#22D3EE',
  },
  sitar: {
    title: 'Twilight Jali Pavilion',
    subtitle: 'Carved sandstone arches & warm brass oil lamps at dusk',
    url: sitarStageUrl,
    tintTop: 'rgba(232, 121, 249, 0.14)',
    tintBottom: 'rgba(22, 12, 24, 0.46)',
    rimGlow: '#E879F9',
  },
};

export const FUNNY_BOY_BACKDROP_URL = funnyBoyStageUrl;

const FUNNY_EMOJI_POOL: Record<FunnyBoyMood, string[]> = {
  cheeky: ['😜', '😂', '😆', '🎵', '✨', '🎶', '😎'],
  silly: ['🤪', '😝', '🤣', '👻', '🎉', '💥', '🎵'],
  rockstar: ['😎', '🤘', '🔥', '⚡', '🎧', '🎸', '🥁'],
};

// Preload HTMLImageElement cache for instant zero-flicker canvas rendering
const imageCache = new Map<string, HTMLImageElement>();

export function getBackdropImage(url: string): HTMLImageElement | null {
  let img = imageCache.get(url);
  if (!img) {
    img = new Image();
    img.referrerPolicy = 'no-referrer';
    img.src = url;
    imageCache.set(url, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}

export function preloadStageBackdrops(): void {
  getBackdropImage(FUNNY_BOY_BACKDROP_URL);
  (Object.keys(INSTRUMENT_BACKDROPS) as InstrumentId[]).forEach((id) => {
    getBackdropImage(INSTRUMENT_BACKDROPS[id].url);
  });
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  w: number,
  h: number,
  scaleBoost = 1
): void {
  const iRatio = img.naturalWidth / img.naturalHeight;
  const cRatio = w / h;
  let dw = w * scaleBoost;
  let dh = h * scaleBoost;
  if (iRatio > cRatio) {
    dw = dh * iRatio;
  } else {
    dh = dw / iRatio;
  }
  const dx = (w - dw) / 2;
  const dy = (h - dh) / 2;
  ctx.drawImage(img, dx, dy, dw, dh);
}

/** Draws the Instrument-Matched Studio Stage Background synced to live audio energy */
export function drawInstrumentStageBackdrop(
  ctx: CanvasRenderingContext2D,
  instrumentId: InstrumentId,
  w: number,
  h: number,
  bassEnergy: number,
  trebleEnergy: number,
  phase: number
): void {
  const meta = INSTRUMENT_BACKDROPS[instrumentId];
  const img = getBackdropImage(meta.url);

  if (img) {
    const zoom = 1.02 + bassEnergy * 0.035;
    drawCoverImage(ctx, img, w, h, zoom);
  } else {
    const fallback = ctx.createLinearGradient(0, 0, w, h);
    fallback.addColorStop(0, '#0F1B24');
    fallback.addColorStop(1, '#091016');
    ctx.fillStyle = fallback;
    ctx.fillRect(0, 0, w, h);
  }

  // Soft cinematic spotlight pulse that matches the instrument's atmosphere
  const lightGrad = ctx.createLinearGradient(0, 0, 0, h);
  lightGrad.addColorStop(0, meta.tintTop);
  lightGrad.addColorStop(1, meta.tintBottom);
  ctx.fillStyle = lightGrad;
  ctx.fillRect(0, 0, w, h);

  // Subtle top concert spotlight shimmer reacting to treble hits
  const beamAlpha = 0.08 + trebleEnergy * 0.24;
  const beamX = w * (0.5 + Math.sin(phase * 0.4) * 0.14);
  const spot = ctx.createRadialGradient(beamX, h * 0.05, w * 0.02, beamX, h * 0.35, w * 0.55);
  spot.addColorStop(0, `rgba(255, 255, 255, ${beamAlpha})`);
  spot.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, w, h);
}

/**
 * Draws the Funny Boy Emoji Stage Background + animated funny boy emoji buddies
 * peeking and dancing to the beat behind the user's real face & hands.
 */
export function drawFunnyBoyBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  bassEnergy: number,
  midEnergy: number,
  phase: number,
  dpr: number,
  mood: FunnyBoyMood,
  keepRealFace: boolean,
  particles: FloatingEmojiParticle[]
): void {
  const img = getBackdropImage(FUNNY_BOY_BACKDROP_URL);

  // 1. Vibrant dark neon studio base + bouncing 3D Funny Boy Mascot artwork
  const bounceZoom = 1.02 + bassEnergy * 0.075;
  if (img) {
    ctx.save();
    const bobY = Math.sin(phase * 2.2) * (4 + bassEnergy * 10) * dpr;
    ctx.translate(0, bobY);
    drawCoverImage(ctx, img, w, h, bounceZoom);
    ctx.restore();
  } else {
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.05, w * 0.5, h * 0.5, w * 0.7);
    grad.addColorStop(0, '#1E2952');
    grad.addColorStop(1, '#09101A');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }

  // 2. Pulsing neon beat ring behind center
  ctx.save();
  const ringR = Math.min(w, h) * (0.28 + bassEnergy * 0.1);
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.48, ringR, 0, Math.PI * 2);
  ctx.strokeStyle =
    mood === 'rockstar'
      ? `rgba(251, 113, 133, ${0.28 + bassEnergy * 0.5})`
      : mood === 'silly'
        ? `rgba(245, 158, 11, ${0.28 + bassEnergy * 0.5})`
        : `rgba(56, 189, 248, ${0.28 + bassEnergy * 0.5})`;
  ctx.lineWidth = (3 + bassEnergy * 4) * dpr;
  ctx.stroke();
  ctx.restore();

  // 3. Two animated custom vector Funny Boy Emoji sidekicks flanking left & right
  //    so they stay clearly visible cheering beside/behind your real face!
  const sideScale = keepRealFace ? 1 : 0.85;
  drawAnimatedFunnyBoyBuddy(
    ctx,
    w * 0.15,
    h * (0.32 + Math.sin(phase * 2.1) * 0.03),
    Math.min(w, h) * 0.095 * sideScale * (1 + bassEnergy * 0.14),
    phase,
    bassEnergy,
    mood,
    -0.14 + Math.sin(phase * 1.8) * 0.1,
    dpr
  );
  drawAnimatedFunnyBoyBuddy(
    ctx,
    w * 0.85,
    h * (0.32 + Math.cos(phase * 2.1) * 0.03),
    Math.min(w, h) * 0.095 * sideScale * (1 + midEnergy * 0.14),
    phase + 1.4,
    midEnergy,
    mood === 'cheeky' ? 'silly' : mood,
    0.14 - Math.sin(phase * 1.8) * 0.1,
    dpr
  );

  // 4. Render floating reactive musical & funny emojis spawned by live instrument hits
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x += p.vx;
    p.y += p.vy;
    p.vy -= 0.00018; // float upward playfully
    p.rot += p.vRot;
    p.life -= 0.016;
    if (p.life <= 0) {
      particles.splice(i, 1);
      continue;
    }

    ctx.save();
    ctx.translate(p.x * w, p.y * h);
    ctx.rotate(p.rot);
    ctx.globalAlpha = Math.min(1, p.life * 1.4);
    ctx.font = `${Math.round(p.size * dpr)}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(p.char, 0, 0);
    ctx.restore();
  }
}

/** Custom expressive vector Funny Boy Emoji with spiky hair, headphones & live beat expressions */
function drawAnimatedFunnyBoyBuddy(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  phase: number,
  energy: number,
  mood: FunnyBoyMood,
  tilt: number,
  dpr: number
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tilt);

  // Glowing neon headphone band
  ctx.beginPath();
  ctx.arc(0, -r * 0.05, r * 1.12, Math.PI * 1.06, Math.PI * 1.94);
  ctx.strokeStyle = mood === 'rockstar' ? '#FB7185' : '#38BDF8';
  ctx.lineWidth = Math.max(3, r * 0.18);
  ctx.lineCap = 'round';
  ctx.stroke();

  // Left & Right headphone cups
  ctx.fillStyle = '#0F172A';
  ctx.strokeStyle = mood === 'rockstar' ? '#FB7185' : '#38BDF8';
  ctx.lineWidth = Math.max(2, 2.2 * dpr);
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.roundRect(dir * r * 0.92 - r * 0.16, -r * 0.28, r * 0.32, r * 0.56, r * 0.14);
    ctx.fill();
    ctx.stroke();
  }

  // Glossy 3D-shaded Emoji Face sphere
  const faceGrad = ctx.createRadialGradient(-r * 0.25, -r * 0.3, r * 0.1, 0, 0, r);
  faceGrad.addColorStop(0, '#FDE047');
  faceGrad.addColorStop(0.75, '#FACC15');
  faceGrad.addColorStop(1, '#EA580C');
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = faceGrad;
  ctx.fill();

  // Playful spiky boy hair tuft on top
  ctx.fillStyle = '#451A03';
  ctx.beginPath();
  ctx.moveTo(-r * 0.72, -r * 0.52);
  ctx.quadraticCurveTo(-r * 0.45, -r * 1.15, -r * 0.1, -r * 0.85);
  ctx.quadraticCurveTo(r * 0.08, -r * 1.32, r * 0.34, -r * 0.84);
  ctx.quadraticCurveTo(r * 0.65, -r * 1.12, r * 0.76, -r * 0.48);
  ctx.quadraticCurveTo(r * 0.2, -r * 0.72, -r * 0.72, -r * 0.52);
  ctx.closePath();
  ctx.fill();

  // Rosy cheeks
  ctx.fillStyle = 'rgba(244, 63, 94, 0.34)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.5, r * 0.16, r * 0.18, r * 0.11, 0, 0, Math.PI * 2);
  ctx.ellipse(r * 0.5, r * 0.16, r * 0.18, r * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes (wink, goofy uneven, or rockstar sunglasses!)
  if (mood === 'rockstar') {
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = Math.max(1.5, 1.8 * dpr);
    ctx.beginPath();
    ctx.roundRect(-r * 0.62, -r * 0.28, r * 0.52, r * 0.34, r * 0.1);
    ctx.roundRect(r * 0.1, -r * 0.28, r * 0.52, r * 0.34, r * 0.1);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.1, -r * 0.14);
    ctx.lineTo(r * 0.1, -r * 0.14);
    ctx.stroke();
  } else {
    const isWinking = Math.sin(phase * 1.2) > 0.72 || energy > 0.42;
    // Left eye
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-r * 0.32, -r * 0.1, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(-r * 0.29, -r * 0.1, r * 0.11, 0, Math.PI * 2);
    ctx.fill();

    // Right eye (big goofy or happy wink!)
    if (isWinking) {
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = Math.max(2.5, r * 0.1);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(r * 0.32, -r * 0.06, r * 0.18, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(r * 0.32, -r * 0.1, r * (mood === 'silly' ? 0.26 : 0.21), 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(r * 0.3, -r * 0.1, r * 0.11, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Expressive Mouth (wide laughing mouth / silly sticking-out tongue on beat!)
  const mouthOpen = r * (0.24 + energy * 0.25);
  ctx.fillStyle = '#7F1D1D';
  ctx.beginPath();
  ctx.arc(0, r * 0.22, r * 0.42, 0.08 * Math.PI, 0.92 * Math.PI);
  ctx.closePath();
  ctx.fill();

  // White cheeky teeth strip
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.roundRect(-r * 0.32, r * 0.24, r * 0.64, r * 0.13, r * 0.06);
  ctx.fill();

  // Playful tongue popping out on Silly mood or strong music hits!
  if (mood === 'silly' || energy > 0.28) {
    ctx.fillStyle = '#FB7185';
    ctx.beginPath();
    ctx.ellipse(r * 0.14, r * 0.48 + mouthOpen * 0.15, r * 0.18, r * 0.22, 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#BE123C';
    ctx.lineWidth = Math.max(1.2, 1.4 * dpr);
    ctx.beginPath();
    ctx.moveTo(r * 0.12, r * 0.36);
    ctx.lineTo(r * 0.16, r * 0.56);
    ctx.stroke();
  }

  ctx.restore();
}

export function spawnFunnyEmojiBurst(
  particles: FloatingEmojiParticle[],
  normX: number,
  normY: number,
  mood: FunnyBoyMood
): void {
  const pool = FUNNY_EMOJI_POOL[mood];
  const count = 2;
  for (let i = 0; i < count; i++) {
    const char = pool[Math.floor(Math.random() * pool.length)];
    // Bias spawns slightly outward so they frame the user's real face cleanly
    const x = Math.max(0.06, Math.min(0.94, normX + (Math.random() - 0.5) * 0.16));
    const y = Math.max(0.12, Math.min(0.88, normY));
    particles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 0.004,
      vy: -0.004 - Math.random() * 0.0045,
      char,
      size: 24 + Math.random() * 14,
      life: 1,
      rot: (Math.random() - 0.5) * 0.4,
      vRot: (Math.random() - 0.5) * 0.05,
    });
  }
  if (particles.length > 26) {
    particles.splice(0, particles.length - 26);
  }
}
