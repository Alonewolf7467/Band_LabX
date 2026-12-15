export type TrackingMode = 'both' | 'hand' | 'object';

export interface TrackedObjectTip {
  id: string;
  label: string;
  tipX: number; // mirrored normalized [0..1]
  tipY: number;
  tailX: number;
  tailY: number;
  centerX: number;
  centerY: number;
  velocityX: number;
  velocityY: number;
  speed: number;
  elongation: number; // >1.6 looks like stick/pen
  confidence: number;
  source: 'color-lock' | 'motion-stick';
}

export interface ColorTargetHSV {
  h: number; // 0..360
  s: number; // 0..1
  v: number; // 0..1
  hex: string;
}

const PROC_W = 160;
const PROC_H = 90;

function rgbToHsv(r: number, g: number, b: number): { h: number; s: number; v: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = 60 * (((gn - bn) / d) % 6);
    else if (max === gn) h = 60 * ((bn - rn) / d + 2);
    else h = 60 * ((rn - gn) / d + 4);
  }
  if (h < 0) h += 360;
  const s = max === 0 ? 0 : d / max;
  return { h, s, v: max };
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function hueDiff(a: number, b: number): number {
  const d = Math.abs(a - b);
  return Math.min(d, 360 - d);
}

interface SmoothTip {
  x: number;
  y: number;
  time: number;
}

/**
 * Lightweight 60fps computer-vision tracker that detects physical sticks, pens,
 * pencils, drumsticks, or any calibrated handheld object from the live webcam stream.
 */
class ObjectStickTracker {
  private offscreen: HTMLCanvasElement | null = null;
  private ctx: CanvasRenderingContext2D | null = null;
  private prevLuma: Uint8Array | null = null;
  private colorTarget: ColorTargetHSV | null = null;
  private prevTips = new Map<string, SmoothTip>();

  private ensureCanvas(): CanvasRenderingContext2D | null {
    if (!this.offscreen && typeof document !== 'undefined') {
      this.offscreen = document.createElement('canvas');
      this.offscreen.width = PROC_W;
      this.offscreen.height = PROC_H;
      this.ctx = this.offscreen.getContext('2d', { willReadFrequently: true });
    }
    return this.ctx;
  }

  public getColorTarget(): ColorTargetHSV | null {
    return this.colorTarget;
  }

  public clearColorTarget(): void {
    this.colorTarget = null;
  }

  /**
   * Samples a small 5x5 patch at mirrored normalized coordinates (nx, ny)
   * on the live webcam feed to lock onto any pen, stick, or colored object.
   */
  public sampleColorAt(video: HTMLVideoElement, nx: number, ny: number): ColorTargetHSV | null {
    const ctx = this.ensureCanvas();
    if (!ctx || video.readyState < 2 || video.videoWidth === 0) return null;

    ctx.save();
    ctx.translate(PROC_W, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, PROC_W, PROC_H);
    ctx.restore();

    const cx = Math.max(2, Math.min(PROC_W - 3, Math.round(nx * PROC_W)));
    const cy = Math.max(2, Math.min(PROC_H - 3, Math.round(ny * PROC_H)));
    const patch = ctx.getImageData(cx - 2, cy - 2, 5, 5).data;

    let rSum = 0;
    let gSum = 0;
    let bSum = 0;
    const count = 25;
    for (let i = 0; i < patch.length; i += 4) {
      rSum += patch[i];
      gSum += patch[i + 1];
      bSum += patch[i + 2];
    }
    const r = rSum / count;
    const g = gSum / count;
    const b = bSum / count;
    const hsv = rgbToHsv(r, g, b);
    this.colorTarget = {
      ...hsv,
      hex: rgbToHex(r, g, b),
    };
    return this.colorTarget;
  }

  public detect(video: HTMLVideoElement, timestampMs: number): TrackedObjectTip[] {
    const ctx = this.ensureCanvas();
    if (!ctx || video.readyState < 2 || video.videoWidth === 0) return [];

    // Draw mirrored frame to match stage canvas coordinates
    ctx.save();
    ctx.translate(PROC_W, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, PROC_W, PROC_H);
    ctx.restore();

    const img = ctx.getImageData(0, 0, PROC_W, PROC_H).data;
    const pixelCount = PROC_W * PROC_H;
    const luma = new Uint8Array(pixelCount);

    for (let i = 0, p = 0; i < img.length; i += 4, p++) {
      luma[p] = (img[i] * 77 + img[i + 1] * 150 + img[i + 2] * 29) >> 8;
    }

    const detected: TrackedObjectTip[] = [];

    // 1. Calibrated Pen / Stick Color Lock Mode (supports up to 2 sticks: left & right halves!)
    if (this.colorTarget) {
      const target = this.colorTarget;
      const halves: Array<{ key: string; minX: number; maxX: number; label: string }> = [
        { key: 'color_left', minX: 0, maxX: PROC_W / 2, label: 'Locked Stick L' },
        { key: 'color_right', minX: PROC_W / 2, maxX: PROC_W, label: 'Locked Stick R' },
      ];

      for (const half of halves) {
        const blob = this.extractBlobPrincipalAxis(
          half.minX,
          half.maxX,
          (x, y) => {
            const idx = (y * PROC_W + x) * 4;
            const hsv = rgbToHsv(img[idx], img[idx + 1], img[idx + 2]);
            // Handle both colorful pens (HSV hue match) and dark/bright sticks (low saturation)
            if (target.s < 0.18) {
              return hsv.s < 0.28 && Math.abs(hsv.v - target.v) < 0.18;
            }
            return (
              hueDiff(hsv.h, target.h) < 22 &&
              hsv.s > Math.max(0.18, target.s - 0.32) &&
              hsv.v > Math.max(0.14, target.v - 0.35)
            );
          },
          10
        );

        if (blob) {
          detected.push(this.finalizeTip(half.key, half.label, blob, timestampMs, 'color-lock'));
        }
      }
    }

    // 2. Automatic Motion-Based Pen / Stick / Object Detector (works with ANY pen/stick with zero calibration!)
    if (detected.length === 0 && this.prevLuma) {
      const prev = this.prevLuma;
      const halves: Array<{ key: string; minX: number; maxX: number; label: string }> = [
        { key: 'obj_left', minX: 4, maxX: PROC_W / 2, label: 'Stick / Object L' },
        { key: 'obj_right', minX: PROC_W / 2, maxX: PROC_W - 4, label: 'Stick / Object R' },
      ];

      for (const half of halves) {
        const blob = this.extractBlobPrincipalAxis(
          half.minX,
          half.maxX,
          (x, y) => {
            const p = y * PROC_W + x;
            return Math.abs(luma[p] - prev[p]) > 26;
          },
          14
        );

        if (blob) {
          const isStickLike = blob.elongation >= 1.55;
          const label = isStickLike ? 'Pen / Stick' : 'Moving Object';
          detected.push(this.finalizeTip(half.key, label, blob, timestampMs, 'motion-stick'));
        }
      }
    }

    this.prevLuma = luma;
    return detected;
  }

  private extractBlobPrincipalAxis(
    minX: number,
    maxX: number,
    predicate: (x: number, y: number) => boolean,
    minPixels: number
  ): {
    cx: number;
    cy: number;
    tipX: number;
    tipY: number;
    tailX: number;
    tailY: number;
    elongation: number;
    count: number;
  } | null {
    let count = 0;
    let sumX = 0;
    let sumY = 0;
    let sumXX = 0;
    let sumYY = 0;
    let sumXY = 0;

    // Sample every 2nd pixel for blazing speed
    for (let y = 2; y < PROC_H - 2; y += 2) {
      for (let x = Math.floor(minX); x < Math.floor(maxX); x += 2) {
        if (predicate(x, y)) {
          count++;
          sumX += x;
          sumY += y;
          sumXX += x * x;
          sumYY += y * y;
          sumXY += x * y;
        }
      }
    }

    if (count < minPixels) return null;

    const cx = sumX / count;
    const cy = sumY / count;
    const covXX = Math.max(0.001, sumXX / count - cx * cx);
    const covYY = Math.max(0.001, sumYY / count - cy * cy);
    const covXY = sumXY / count - cx * cy;

    // Principal axis via 2x2 symmetric covariance eigenvalues
    const trace = covXX + covYY;
    const detTerm = Math.sqrt(Math.max(0, (covXX - covYY) * (covXX - covYY) + 4 * covXY * covXY));
    const lambda1 = (trace + detTerm) * 0.5;
    const lambda2 = Math.max(0.001, (trace - detTerm) * 0.5);
    const elongation = Math.sqrt(lambda1 / lambda2);

    const angle = 0.5 * Math.atan2(2 * covXY, covXX - covYY);
    const axisLen = Math.min(PROC_W * 0.4, Math.sqrt(lambda1) * 1.9);
    let dx = Math.cos(angle) * axisLen;
    let dy = Math.sin(angle) * axisLen;

    // Orient tip upward/forward (typical pen/drumstick tip is the higher end or extending inward)
    if (dy > 0) {
      dx = -dx;
      dy = -dy;
    }

    const tipX = Math.max(0.02, Math.min(0.98, (cx + dx) / PROC_W));
    const tipY = Math.max(0.02, Math.min(0.98, (cy + dy) / PROC_H));
    const tailX = Math.max(0.02, Math.min(0.98, (cx - dx) / PROC_W));
    const tailY = Math.max(0.02, Math.min(0.98, (cy - dy) / PROC_H));

    return {
      cx: cx / PROC_W,
      cy: cy / PROC_H,
      tipX,
      tipY,
      tailX,
      tailY,
      elongation,
      count,
    };
  }

  private finalizeTip(
    key: string,
    label: string,
    blob: {
      cx: number;
      cy: number;
      tipX: number;
      tipY: number;
      tailX: number;
      tailY: number;
      elongation: number;
      count: number;
    },
    now: number,
    source: 'color-lock' | 'motion-stick'
  ): TrackedObjectTip {
    const prev = this.prevTips.get(key);
    let sx = blob.tipX;
    let sy = blob.tipY;
    let vx = 0;
    let vy = 0;

    if (prev) {
      const dt = Math.max(0.012, (now - prev.time) / 1000);
      const alpha = source === 'color-lock' ? 0.58 : 0.48;
      sx = prev.x + alpha * (blob.tipX - prev.x);
      sy = prev.y + alpha * (blob.tipY - prev.y);
      vx = (sx - prev.x) / dt;
      vy = (sy - prev.y) / dt;
    }

    this.prevTips.set(key, { x: sx, y: sy, time: now });

    return {
      id: key,
      label,
      tipX: sx,
      tipY: sy,
      tailX: blob.tailX,
      tailY: blob.tailY,
      centerX: blob.cx,
      centerY: blob.cy,
      velocityX: vx,
      velocityY: vy,
      speed: Math.hypot(vx, vy),
      elongation: blob.elongation,
      confidence: Math.min(0.98, 0.55 + Math.min(0.4, blob.count / 120)),
      source,
    };
  }

  public reset(): void {
    this.prevLuma = null;
    this.prevTips.clear();
  }
}

export const objectStickTracker = new ObjectStickTracker();
