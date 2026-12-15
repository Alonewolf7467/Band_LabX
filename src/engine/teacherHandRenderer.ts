import { TeacherHandTarget, sampleHandAlongTrajectory } from '../utils/demoEngine';

/**
 * Draws an animated dashed trajectory arrow showing the exact motion path
 * from a Teacher Hand's starting position to its target hit/sweep position.
 */
export function drawMotionTrajectory(
  ctx: CanvasRenderingContext2D,
  hand: TeacherHandTarget,
  w: number,
  h: number,
  color: string,
  progress: number,
  dpr: number
): void {
  const sx = hand.startX * w;
  const sy = hand.startY * h;
  const ex = hand.x * w;
  const ey = hand.y * h;
  const dist = Math.hypot(ex - sx, ey - sy);
  if (dist < 14 * dpr) return;

  ctx.save();
  ctx.beginPath();
  ctx.setLineDash([7 * dpr, 6 * dpr]);
  ctx.lineDashOffset = -progress * 26 * dpr;
  ctx.moveTo(sx, sy);
  ctx.lineTo(ex, ey);
  ctx.strokeStyle = color;
  ctx.globalAlpha = hand.active ? 0.72 : 0.25;
  ctx.lineWidth = 2.6 * dpr;
  ctx.lineCap = 'round';
  ctx.stroke();
  ctx.setLineDash([]);

  // Arrowhead at destination
  const angle = Math.atan2(ey - sy, ex - sx);
  const headLen = 11 * dpr;
  ctx.beginPath();
  ctx.moveTo(ex, ey);
  ctx.lineTo(ex - headLen * Math.cos(angle - Math.PI / 6), ey - headLen * Math.sin(angle - Math.PI / 6));
  ctx.lineTo(ex - headLen * Math.cos(angle + Math.PI / 6), ey - headLen * Math.sin(angle + Math.PI / 6));
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.globalAlpha = hand.active ? 0.92 : 0.35;
  ctx.fill();

  // Origin ring marker
  ctx.beginPath();
  ctx.arc(sx, sy, 5 * dpr, 0, Math.PI * 2);
  ctx.strokeStyle = color;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = 1.6 * dpr;
  ctx.stroke();

  ctx.restore();
}

/**
 * Draws a clear, luminous, stylized Teacher Hand (Left or Right) with articulated
 * fingers matching the gesture posture (fist, 1–5 fingers, spread, drumstick, or mallet)
 * plus a crisp floating role tag so learners can copy the move immediately.
 */
export function drawTeacherHand(
  ctx: CanvasRenderingContext2D,
  side: 'left' | 'right',
  hand: TeacherHandTarget,
  w: number,
  h: number,
  progress: number,
  dpr: number,
  alphaScale = 1
): void {
  const pos = sampleHandAlongTrajectory(hand, progress);
  const cx = pos.x * w;
  const cy = pos.y * h;
  const color = side === 'left' ? '#38BDF8' : '#FB7185';
  const dir = side === 'left' ? 1 : -1;
  const activeAlpha = (hand.active ? 0.96 : 0.45) * alphaScale;

  // Draw motion guide arrow first underneath the hand
  if (hand.active) {
    drawMotionTrajectory(ctx, hand, w, h, color, progress, dpr);
  }

  ctx.save();
  ctx.globalAlpha = activeAlpha;

  // Optional Drumstick or Rosewood Mallet extending from hand wrist/palm
  if (hand.style === 'stick' || hand.style === 'mallet') {
    const handleX = cx - dir * 56 * dpr;
    const handleY = cy + 56 * dpr;
    // Soft outer glow stroke
    ctx.beginPath();
    ctx.moveTo(handleX, handleY);
    ctx.lineTo(cx, cy);
    ctx.lineWidth = (hand.style === 'stick' ? 12 : 11) * dpr;
    ctx.lineCap = 'round';
    ctx.strokeStyle = hand.style === 'mallet' ? 'rgba(251, 191, 36, 0.25)' : 'rgba(56, 189, 248, 0.25)';
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(handleX, handleY);
    ctx.lineTo(cx, cy);
    ctx.lineWidth = (hand.style === 'stick' ? 6 : 5) * dpr;
    ctx.lineCap = 'round';
    ctx.strokeStyle = hand.style === 'mallet' ? '#FBBF24' : color;
    ctx.stroke();

    // Tip head (bright stick bead or round yarn mallet head)
    ctx.beginPath();
    ctx.arc(cx, cy, (hand.style === 'mallet' ? 11 : 7) * dpr, 0, Math.PI * 2);
    ctx.fillStyle = hand.style === 'mallet' ? '#F97316' : '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 2 * dpr;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    // Small gripping fist silhouette around handle
    drawHandSilhouette(ctx, handleX + dir * 10 * dpr, handleY - 10 * dpr, 'fist', 0, dir, color, dpr * 0.82);
  } else {
    drawHandSilhouette(ctx, cx, cy, hand.style, hand.fingerCount, dir, color, dpr);
  }

  // Soft target contact ring when active near end of motion
  if (hand.active && progress > 0.55) {
    const pulse = (progress - 0.55) / 0.45;
    ctx.beginPath();
    ctx.arc(cx, cy, (14 + pulse * 18) * dpr, 0, Math.PI * 2);
    ctx.strokeStyle = color;
    ctx.globalAlpha = (1 - pulse * 0.65) * 0.7 * alphaScale;
    ctx.lineWidth = 2 * dpr;
    ctx.stroke();
  }

  // Floating Label Pill showing Left/Right Hand Action
  const labelText = `${side === 'left' ? 'L' : 'R'} · ${hand.badge ?? (hand.active ? 'Move' : 'Ready')}`;
  ctx.globalAlpha = Math.min(1, activeAlpha + 0.12);
  ctx.font = `600 ${11 * dpr}px "Plus Jakarta Sans", sans-serif`;
  const textW = ctx.measureText(labelText).width;
  const padX = 10 * dpr;
  const pillW = textW + padX * 2;
  const pillH = 22 * dpr;
  const pillX = Math.max(8 * dpr, Math.min(w - pillW - 8 * dpr, cx - pillW / 2));
  const pillY = Math.max(8 * dpr, cy - 52 * dpr);

  ctx.fillStyle = 'rgba(9, 16, 23, 0.88)';
  ctx.strokeStyle = hand.active ? color : 'rgba(255, 255, 255, 0.25)';
  ctx.lineWidth = 1.4 * dpr;
  ctx.beginPath();
  ctx.roundRect(pillX, pillY, pillW, pillH, 8 * dpr);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(labelText, pillX + pillW / 2, pillY + pillH / 2 + 0.5 * dpr);

  ctx.restore();
}

function drawHandSilhouette(
  ctx: CanvasRenderingContext2D,
  tipX: number,
  tipY: number,
  style: TeacherHandTarget['style'],
  fingerCount: number,
  dir: number,
  color: string,
  dpr: number
): void {
  // Position palm slightly below the active fingertip contact point
  const palmX = tipX;
  const palmY = style === 'fist' ? tipY : tipY + 18 * dpr;
  const palmR = 14 * dpr;

  ctx.save();

  // Lightweight luminous halo around palm
  ctx.beginPath();
  ctx.arc(palmX, palmY, palmR + 6 * dpr, 0, Math.PI * 2);
  ctx.fillStyle = color === '#38BDF8' ? 'rgba(56, 189, 248, 0.18)' : 'rgba(251, 113, 133, 0.18)';
  ctx.fill();

  // Palm core
  ctx.beginPath();
  ctx.arc(palmX, palmY, palmR, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(11, 18, 25, 0.86)';
  ctx.fill();
  ctx.lineWidth = 2.4 * dpr;
  ctx.strokeStyle = color;
  ctx.stroke();

  // Wrist cuff
  ctx.beginPath();
  ctx.moveTo(palmX - 7 * dpr, palmY + palmR * 0.85);
  ctx.lineTo(palmX - 5 * dpr, palmY + palmR * 1.55);
  ctx.lineTo(palmX + 5 * dpr, palmY + palmR * 1.55);
  ctx.lineTo(palmX + 7 * dpr, palmY + palmR * 0.85);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2 * dpr;
  ctx.stroke();

  // Articulated fingers based on posture & fingerCount
  const spreadBoost = style === 'spread' ? 1.45 : 1;
  const fingerDefs: Array<{ dx: number; len: number; idx: number }> = [
    { dx: -13 * dir * spreadBoost, len: 15, idx: 5 }, // thumb
    { dx: -6 * dir * spreadBoost, len: 24, idx: 1 }, // index
    { dx: 0, len: 26, idx: 2 }, // middle
    { dx: 6 * dir * spreadBoost, len: 23, idx: 3 }, // ring
    { dx: 12 * dir * spreadBoost, len: 18, idx: 4 }, // pinky
  ];

  const activeCount =
    style === 'fist'
      ? 0
      : style === 'open' || style === 'spread'
        ? 5
        : Math.max(1, Math.min(5, fingerCount));

  for (const f of fingerDefs) {
    const isExtended = f.idx <= activeCount;
    const baseAngle = (f.dx / 18) * 0.55;
    const fLen = (isExtended ? f.len : 7) * dpr;
    const fx = palmX + Math.sin(baseAngle) * (palmR * 0.7 + fLen);
    const fy = palmY - Math.cos(baseAngle) * (palmR * 0.7 + fLen);
    const bx = palmX + Math.sin(baseAngle) * palmR * 0.8;
    const by = palmY - Math.cos(baseAngle) * palmR * 0.8;

    ctx.beginPath();
    ctx.moveTo(bx, by);
    ctx.lineTo(fx, fy);
    ctx.lineCap = 'round';
    ctx.lineWidth = (isExtended ? 4.4 : 3.2) * dpr;
    ctx.strokeStyle = isExtended ? '#FFFFFF' : 'rgba(255, 255, 255, 0.35)';
    ctx.stroke();

    if (isExtended) {
      ctx.beginPath();
      ctx.arc(fx, fy, 3.2 * dpr, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    }
  }

  // Highlight active contact fingertip dot
  if (style !== 'fist') {
    ctx.beginPath();
    ctx.arc(tipX, tipY, 4.5 * dpr, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
  }

  ctx.restore();
}
