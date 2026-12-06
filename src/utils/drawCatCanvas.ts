import {
  EmotionType,
  InnateAccessory,
  PhysicalState,
  PurchasableAccessoryId
} from '../types';

export interface DrawCatOptions {
  x: number;
  y: number;
  scale?: number;
  color: string;
  secondaryColor: string;
  bellyColor: string;
  hasEyelashes?: boolean;
  innateAccessory?: InnateAccessory;
  equippedAccessory?: PurchasableAccessoryId | null;
  isCarbonSplit?: boolean;
  heightScale?: number;
  physicalState?: PhysicalState;
  emotion?: EmotionType;
  injured?: boolean;
  facing?: 1 | -1;
  walkPhase?: number;
  isSelected?: boolean;
  ducking?: boolean;
  showMeow?: boolean;
  now?: number;
}

/**
 * Unified Canvas 2D renderer for all Element & Compound Cats:
 * - Full head + torso + 4 limbs (Calcium slightly taller)
 * - Open bean eyes by default, NO mouth, NO chemical formula on body
 * - Calm tail (no frantic wagging), NO bandage on injury (just sad face)
 * - Fixed scared expression (no shivering, keeps bean eyes like sad + sweat drop)
 * - Carbon split (>50% graphite + diamond facets)
 * - Innate accessories (glasses, sunglasses, crown) + purchasable accessories
 */
export function drawElementCatCanvas(
  ctx: CanvasRenderingContext2D,
  opts: DrawCatOptions
) {
  const {
    x,
    y,
    scale = 1,
    color,
    secondaryColor,
    bellyColor,
    hasEyelashes = false,
    innateAccessory = 'none',
    equippedAccessory = null,
    isCarbonSplit = false,
    heightScale = 1,
    physicalState = 'solid',
    emotion = 'happy',
    injured = false,
    facing = 1,
    walkPhase = 0,
    isSelected = false,
    ducking = false,
    showMeow = false,
    now = 0
  } = opts;

  const activeEmotion: EmotionType = injured ? 'sad' : emotion;
  const isGas = physicalState === 'gas';
  const isLiquid = physicalState === 'liquid';
  const extraH = heightScale > 1 ? 5.5 : 0;

  ctx.save();

  // Smooth motion only — ZERO shivering on scared!
  const bobY =
    isGas
      ? Math.sin(now * 0.0038 + walkPhase) * 3.8
      : isLiquid
      ? Math.sin(now * 0.0045 + walkPhase) * 1.1
      : 0;

  ctx.translate(x, y + bobY);
  ctx.scale(scale, scale);

  // Selected outline ring
  if (isSelected) {
    ctx.save();
    ctx.strokeStyle = '#0284C7';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.ellipse(0, 0, 32, 36 + extraH * 0.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Ground shadow for solid/liquid
  if (!isGas) {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.11)';
    ctx.beginPath();
    ctx.ellipse(0, 31 + extraH * 0.4, isLiquid ? 26 : 19, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Gas wispy cloud aura
  if (isGas) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.strokeStyle = secondaryColor;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, -1, 33, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = secondaryColor;
    ctx.globalAlpha = 0.25;
    ctx.beginPath();
    ctx.arc(-26, -18, 4, 0, Math.PI * 2);
    ctx.arc(27, -14, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Liquid puddle under feet
  if (isLiquid) {
    ctx.fillStyle = color;
    ctx.strokeStyle = secondaryColor;
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.52;
    ctx.beginPath();
    ctx.ellipse(0, 30 + extraH * 0.4, 28, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Ducking squash (for runner) or slight liquid flow
  const sx = ducking ? 1.18 : isLiquid ? 1.06 : 1;
  const sy = ducking ? 0.68 : isLiquid ? 0.94 : 1;
  ctx.save();
  ctx.scale(sx, sy);

  // Hero Cape (behind body)
  if (equippedAccessory === 'cape_hero') {
    ctx.fillStyle = '#DC2626';
    ctx.strokeStyle = '#991B1B';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-14, 3 - extraH * 0.2);
    ctx.lineTo(-24, 28 + extraH * 0.4);
    ctx.quadraticCurveTo(0, 33 + extraH * 0.4, 24, 28 + extraH * 0.4);
    ctx.lineTo(14, 3 - extraH * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Calm stationary curved tail (NO frantic wagging!)
  const tailDir = -facing;
  ctx.strokeStyle = secondaryColor;
  ctx.lineWidth = 4.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(tailDir * 13, 16 + extraH * 0.2);
  ctx.quadraticCurveTo(tailDir * 27, 14 + extraH * 0.2, tailDir * 25, 2);
  ctx.stroke();

  const drawBodyAndHead = (fillCol: string, strokeCol: string, drawBelly: boolean) => {
    const legSwing = Math.sin(walkPhase) * 2.2;
    const earDrop = activeEmotion === 'sad' || activeEmotion === 'scared' ? 4 : 0;

    ctx.fillStyle = fillCol;
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 2;

    // Legs (2 little paws)
    ctx.beginPath();
    ctx.roundRect(-11, 18 + extraH * 0.2, 8.5, 12 + extraH * 0.4 + legSwing * 0.35, 4);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.roundRect(2.5, 18 + extraH * 0.2, 8.5, 12 + extraH * 0.4 - legSwing * 0.35, 4);
    ctx.fill();
    ctx.stroke();

    // Torso
    ctx.beginPath();
    ctx.roundRect(-15, 1 - extraH * 0.3, 30, 23 + extraH * 0.7, 11);
    ctx.fill();
    ctx.stroke();

    if (drawBelly) {
      ctx.save();
      ctx.fillStyle = bellyColor;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.ellipse(0, 13 + extraH * 0.05, 9, 7.5 + extraH * 0.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Left arm
    ctx.save();
    ctx.translate(-17, 7 - extraH * 0.2);
    ctx.rotate(0.28);
    ctx.beginPath();
    ctx.roundRect(-4, -3, 8, 14 + extraH * 0.15, 4);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Right arm
    ctx.save();
    ctx.translate(17, 7 - extraH * 0.2);
    ctx.rotate(-0.28);
    ctx.beginPath();
    ctx.roundRect(-4, -3, 8, 14 + extraH * 0.15, 4);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Head + Ears
    const hy = -extraH * 0.45;
    ctx.beginPath();
    ctx.moveTo(-18, -14 + hy);
    ctx.lineTo(-20 - earDrop * 0.35, -30 + earDrop + hy);
    ctx.lineTo(-6, -23 + hy);
    ctx.quadraticCurveTo(0, -25 + hy, 6, -23 + hy);
    ctx.lineTo(20 + earDrop * 0.35, -30 + earDrop + hy);
    ctx.lineTo(18, -14 + hy);
    ctx.quadraticCurveTo(22, -6 + hy, 19, 1 + hy);
    ctx.quadraticCurveTo(14, 7 + hy, 0, 7 + hy);
    ctx.quadraticCurveTo(-14, 7 + hy, -19, 1 + hy);
    ctx.quadraticCurveTo(-22, -6 + hy, -18, -14 + hy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  };

  // Base body & head
  ctx.globalAlpha = isGas ? 0.92 : 1;
  drawBodyAndHead(color, secondaryColor, true);
  ctx.globalAlpha = 1;

  // Inner ears
  const earDrop = activeEmotion === 'sad' || activeEmotion === 'scared' ? 4 : 0;
  const hy = -extraH * 0.45;
  ctx.fillStyle = bellyColor;
  ctx.globalAlpha = 0.8;
  ctx.beginPath();
  ctx.moveTo(-16, -17 + hy);
  ctx.lineTo(-17.5 - earDrop * 0.25, -26 + earDrop + hy);
  ctx.lineTo(-9, -22 + hy);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(16, -17 + hy);
  ctx.lineTo(17.5 + earDrop * 0.25, -26 + earDrop + hy);
  ctx.lineTo(9, -22 + hy);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  // Carbon Split: ~36% right side diamond crystal (graphite >50% on left!)
  if (isCarbonSplit) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(5.5, -40, 35, 85);
    ctx.clip();
    drawBodyAndHead('#F0F9FF', '#0284C7', false);
    ctx.strokeStyle = '#7DD3FC';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(6, -22);
    ctx.lineTo(15, -13);
    ctx.lineTo(7, -4);
    ctx.lineTo(18, 0);
    ctx.moveTo(6, 7);
    ctx.lineTo(13, 17);
    ctx.lineTo(6, 25);
    ctx.stroke();
    ctx.restore();
  }

  // Liquid glossy highlight
  if (isLiquid) {
    ctx.fillStyle = 'rgba(255,255,255,0.58)';
    ctx.beginPath();
    ctx.ellipse(-11, -11 + hy, 3, 5, -0.35, 0, Math.PI * 2);
    ctx.fill();
  }

  // Lab Scarf around neck
  if (equippedAccessory === 'scarf_lab') {
    ctx.fillStyle = '#0284C7';
    ctx.strokeStyle = '#0369A1';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(-15, 2 - extraH * 0.3, 30, 6.5, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0EA5E9';
    ctx.beginPath();
    ctx.roundRect(6, 7 - extraH * 0.3, 6.5, 13, 2);
    ctx.fill();
    ctx.stroke();
  }

  // === BEAN EYES ONLY (NO MOUTH!) ===
  const eyeY = -8.5 + hy;
  if (activeEmotion === 'happy') {
    ctx.fillStyle = 'rgba(251, 113, 133, 0.34)';
    ctx.beginPath();
    ctx.ellipse(-14, eyeY + 4.5, 3.2, 1.8, 0, 0, Math.PI * 2);
    ctx.ellipse(14, eyeY + 4.5, 3.2, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Eyelashes (nữ)
  if (hasEyelashes) {
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-11, eyeY - 3);
    ctx.lineTo(-14.5, eyeY - 5);
    ctx.moveTo(-11.5, eyeY - 0.5);
    ctx.lineTo(-15, eyeY - 1.5);
    ctx.moveTo(11, eyeY - 3);
    ctx.lineTo(14.5, eyeY - 5);
    ctx.moveTo(11.5, eyeY - 0.5);
    ctx.lineTo(15, eyeY - 1.5);
    ctx.stroke();
  }

  // Open vertical bean eyes (all 4 emotions use bean eyes, never wide-open bug eyes!)
  ctx.fillStyle = '#0F172A';
  ctx.beginPath();
  ctx.ellipse(-8.5, eyeY, 2.8, 4.1, 0, 0, Math.PI * 2);
  ctx.ellipse(8.5, eyeY, 2.8, 4.1, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tiny shine dot
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-9.3, eyeY - 1.5, 1, 0, Math.PI * 2);
  ctx.arc(7.7, eyeY - 1.5, 1, 0, Math.PI * 2);
  ctx.fill();

  // Emotion eyebrows / subtle cues
  if (activeEmotion === 'sad') {
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-13.5, eyeY - 5.5);
    ctx.lineTo(-5.5, eyeY - 7.5);
    ctx.moveTo(13.5, eyeY - 5.5);
    ctx.lineTo(5.5, eyeY - 7.5);
    ctx.stroke();
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(-11.5, eyeY + 6, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (activeEmotion === 'scared') {
    // Fixed scared: similar to sad (bean eyes unchanged!), slightly steeper worried brows + small sweat drop
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-13.5, eyeY - 6);
    ctx.quadraticCurveTo(-9, eyeY - 8, -5, eyeY - 8.5);
    ctx.moveTo(13.5, eyeY - 6);
    ctx.quadraticCurveTo(9, eyeY - 8, 5, eyeY - 8.5);
    ctx.stroke();
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(16, eyeY - 8, 2.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (activeEmotion === 'angry') {
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-13.5, eyeY - 7.5);
    ctx.lineTo(-4.5, eyeY - 4.5);
    ctx.moveTo(13.5, eyeY - 7.5);
    ctx.lineTo(4.5, eyeY - 4.5);
    ctx.stroke();
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(15, eyeY - 12);
    ctx.lineTo(19, eyeY - 8);
    ctx.moveTo(19, eyeY - 12);
    ctx.lineTo(15, eyeY - 8);
    ctx.stroke();
  }

  // === INNATE ACCESSORIES ===
  if (innateAccessory === 'glasses') {
    ctx.strokeStyle = '#1E293B';
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.arc(-8.5, eyeY, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(8.5, eyeY, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-2.5, eyeY);
    ctx.lineTo(2.5, eyeY);
    ctx.stroke();
  } else if (innateAccessory === 'sunglasses') {
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(-16, eyeY - 5, 14, 9.5, 3);
    ctx.roundRect(2, eyeY - 5, 14, 9.5, 3);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-2, eyeY - 1);
    ctx.lineTo(2, eyeY - 1);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.moveTo(-13, eyeY - 3);
    ctx.lineTo(-8, eyeY + 2);
    ctx.moveTo(5, eyeY - 3);
    ctx.lineTo(10, eyeY + 2);
    ctx.stroke();
  } else if (innateAccessory === 'crown') {
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#A16207';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-10, -24 + hy);
    ctx.lineTo(-9, -35 + hy);
    ctx.lineTo(-3.5, -29 + hy);
    ctx.lineTo(0, -37 + hy);
    ctx.lineTo(3.5, -29 + hy);
    ctx.lineTo(9, -35 + hy);
    ctx.lineTo(10, -24 + hy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.arc(0, -28.5 + hy, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // === EQUIPPED PURCHASABLE ACCESSORIES ===
  if (equippedAccessory === 'bow_red') {
    ctx.save();
    ctx.translate(-15, -25 + hy);
    ctx.rotate(-0.3);
    ctx.fillStyle = '#E11D48';
    ctx.strokeStyle = '#9F1239';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-7, -4);
    ctx.lineTo(-7, 4);
    ctx.closePath();
    ctx.moveTo(0, 0);
    ctx.lineTo(7, -4);
    ctx.lineTo(7, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FB7185';
    ctx.beginPath();
    ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (equippedAccessory === 'flower_pin') {
    ctx.save();
    ctx.translate(14, -24 + hy);
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 0.8;
    for (const [px, py] of [
      [0, -3.5],
      [3.5, 0],
      [0, 3.5],
      [-3.5, 0]
    ]) {
      ctx.beginPath();
      ctx.arc(px, py, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(0, 0, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (equippedAccessory === 'beanie_blue') {
    ctx.fillStyle = '#2563EB';
    ctx.strokeStyle = '#1E40AF';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-11, -23 + hy);
    ctx.quadraticCurveTo(0, -37 + hy, 11, -23 + hy);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#3B82F6';
    ctx.beginPath();
    ctx.roundRect(-12, -25 + hy, 24, 4.5, 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#93C5FD';
    ctx.beginPath();
    ctx.arc(0, -33.5 + hy, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (equippedAccessory === 'lab_goggles') {
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-17, -19 + hy);
    ctx.lineTo(17, -19 + hy);
    ctx.stroke();
    ctx.fillStyle = '#BAE6FD';
    ctx.strokeStyle = '#0284C7';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-13, -23 + hy, 11, 8, 3);
    ctx.roundRect(2, -23 + hy, 11, 8, 3);
    ctx.fill();
    ctx.stroke();
  } else if (equippedAccessory === 'top_hat') {
    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(-8, -39 + hy, 16, 14, 1.5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0284C7';
    ctx.fillRect(-8, -28 + hy, 16, 2.5);
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.roundRect(-14, -26 + hy, 28, 3.5, 1.5);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore(); // undo ducking/liquid squash

  // Occasional simple "meow" bubble ONLY (no long dialogue!)
  if (showMeow) {
    ctx.save();
    ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
    const bw = 48;
    const bh = 21;
    const bx = -bw / 2;
    const by = -44 - extraH * 0.5 - bh;
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('meow', 0, by + bh / 2 + 0.5);
    ctx.restore();
  }

  ctx.restore();
}
