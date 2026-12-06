import React, { useEffect, useRef } from 'react';
import { COMPOUND_MAP } from '../data/compounds';
import { ELEMENT_MAP } from '../data/elements';
import {
  CatCareState,
  CompoundDef,
  EmotionType,
  EnvironmentType,
  LabInstance,
  LabMode,
  PhysicalState
} from '../types';
import { checkReaction, computePhysicalState } from '../utils/chemistry';
import { soundFX } from '../utils/sound';

interface LabCanvasProps {
  instances: LabInstance[];
  onInstancesChange: React.Dispatch<React.SetStateAction<LabInstance[]>>;
  selectedInstanceId: string | null;
  onSelectInstance: (instanceId: string | null) => void;
  temperature: number;
  pressure: number;
  environment: EnvironmentType;
  labMode: LabMode;
  catCare: Record<string, CatCareState>;
  onReactionSuccess: (
    compound: CompoundDef,
    reactantA: LabInstance,
    reactantB: LabInstance,
    midX: number,
    midY: number
  ) => void;
  onEmotionEvent: (symbolOrFormula: string, emotion: EmotionType, message: string) => void;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  kind: 'spark' | 'heart' | 'bubble' | 'ring';
}

function getCatVisualMeta(inst: LabInstance) {
  if (inst.kind === 'element') {
    const el = ELEMENT_MAP[inst.key];
    return {
      symbol: el.symbol,
      color: el.color,
      secondaryColor: el.secondaryColor,
      bellyColor: el.bellyColor,
      hasFangs: el.hasFangs,
      easygoing: el.easygoing,
      meltingPoint: el.meltingPoint,
      boilingPoint: el.boilingPoint,
      attractedTo: el.attractedTo,
      fearsEnv: el.fearsEnv
    };
  }
  const comp = COMPOUND_MAP[inst.key];
  return {
    symbol: comp.formula,
    color: comp.color,
    secondaryColor: comp.secondaryColor,
    bellyColor: comp.bellyColor,
    hasFangs: comp.hasFangs,
    easygoing: true,
    meltingPoint: comp.meltingPoint,
    boilingPoint: comp.boilingPoint,
    attractedTo: [] as string[],
    fearsEnv: [] as EnvironmentType[]
  };
}

export const LabCanvas: React.FC<LabCanvasProps> = ({
  instances,
  onInstancesChange,
  selectedInstanceId,
  onSelectInstance,
  temperature,
  pressure,
  environment,
  labMode,
  catCare,
  onReactionSuccess,
  onEmotionEvent
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Mutable simulation refs for smooth 60fps loop without re-binding RAF
  const simRef = useRef<LabInstance[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const draggingRef = useRef<{
    instanceId: string;
    offsetX: number;
    offsetY: number;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
  } | null>(null);
  const propsRef = useRef({
    temperature,
    pressure,
    environment,
    labMode,
    catCare,
    selectedInstanceId,
    onReactionSuccess,
    onEmotionEvent,
    onInstancesChange
  });
  const reactionCooldownRef = useRef<number>(0);
  const envBubbleCooldownRef = useRef<Record<string, number>>({});
  const reactionHintCooldownRef = useRef<number>(0);
  const sizeRef = useRef({ width: 820, height: 460 });

  // Sync latest props into ref
  useEffect(() => {
    propsRef.current = {
      temperature,
      pressure,
      environment,
      labMode,
      catCare,
      selectedInstanceId,
      onReactionSuccess,
      onEmotionEvent,
      onInstancesChange
    };
  }, [
    temperature,
    pressure,
    environment,
    labMode,
    catCare,
    selectedInstanceId,
    onReactionSuccess,
    onEmotionEvent,
    onInstancesChange
  ]);

  // Sync external additions/removals into simRef while keeping smooth positions
  useEffect(() => {
    const existingMap = new Map(simRef.current.map((item) => [item.instanceId, item]));
    const nextSim: LabInstance[] = instances.map((ext) => {
      const prev = existingMap.get(ext.instanceId);
      if (prev) {
        // Keep live physics x/y/vx/vy, but apply external emotion overrides (like force-feeding!)
        const useExternalEmotion = ext.emotionUntil > prev.emotionUntil;
        const useExternalBubble = ext.bubbleUntil > prev.bubbleUntil;
        return {
          ...prev,
          emotion: useExternalEmotion ? ext.emotion : prev.emotion,
          emotionUntil: useExternalEmotion ? ext.emotionUntil : prev.emotionUntil,
          bubbleText: useExternalBubble ? ext.bubbleText : prev.bubbleText,
          bubbleUntil: useExternalBubble ? ext.bubbleUntil : prev.bubbleUntil
        };
      }
      // Spawn sparkles on new arrival
      for (let i = 0; i < 8; i++) {
        const angle = (Math.PI * 2 * i) / 8;
        particlesRef.current.push({
          x: ext.x,
          y: ext.y,
          vx: Math.cos(angle) * 1.8,
          vy: Math.sin(angle) * 1.8,
          life: 28,
          maxLife: 28,
          color: '#38BDF8',
          size: 3.5,
          kind: 'spark'
        });
      }
      return { ...ext };
    });
    simRef.current = nextSim;
  }, [instances]);

  // Handle responsive canvas sizing
  useEffect(() => {
    const updateSize = () => {
      const container = containerRef.current;
      const canvas = canvasRef.current;
      if (!container || !canvas) return;
      const rect = container.getBoundingClientRect();
      const width = Math.max(320, Math.floor(rect.width));
      const height = Math.max(360, Math.min(480, Math.floor(width * 0.56)));
      sizeRef.current = { width, height };
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    if (containerRef.current) observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  // Main 60 FPS Canvas simulation loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const drawCat = (
      ctx: CanvasRenderingContext2D,
      inst: LabInstance,
      state: PhysicalState,
      isSelected: boolean,
      injured: boolean,
      hungry: boolean,
      now: number
    ) => {
      const meta = getCatVisualMeta(inst);
      const radius = 29;
      ctx.save();

      // Subtle shiver when scared or angry
      const shakeX =
        inst.emotion === 'scared'
          ? Math.sin(now * 0.055) * 2.2
          : inst.emotion === 'angry'
          ? Math.sin(now * 0.04) * 1.1
          : 0;
      const bobY =
        state === 'gas'
          ? Math.sin(now * 0.004 + inst.walkPhase) * 4.5
          : state === 'liquid'
          ? Math.sin(now * 0.005 + inst.walkPhase) * 1.5
          : Math.abs(Math.sin(inst.walkPhase)) * -3.5;

      ctx.translate(inst.x + shakeX, inst.y + bobY);

      // Selected ring
      if (isSelected) {
        ctx.save();
        ctx.strokeStyle = '#0284C7';
        ctx.lineWidth = 2.2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, radius + 9, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Ground shadow (for solid / liquid)
      if (state !== 'gas') {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.12)';
        ctx.beginPath();
        ctx.ellipse(0, radius + 2, state === 'liquid' ? 30 : 22, 6, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      // Gas wispy aura
      if (state === 'gas') {
        ctx.save();
        ctx.globalAlpha = 0.24;
        ctx.fillStyle = meta.color;
        ctx.beginPath();
        ctx.arc(0, 0, radius + 10 + Math.sin(now * 0.005 + inst.walkPhase) * 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.arc(-24, -18, 5, 0, Math.PI * 2);
        ctx.arc(26, -12, 4, 0, Math.PI * 2);
        ctx.arc(18, 24, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Liquid base puddle & squash
      const scaleX =
        state === 'liquid' ? 1.1 + Math.sin(now * 0.006 + inst.walkPhase) * 0.05 : 1;
      const scaleY =
        state === 'liquid' ? 0.9 - Math.sin(now * 0.006 + inst.walkPhase) * 0.04 : 1;

      if (state === 'liquid') {
        ctx.fillStyle = meta.color;
        ctx.globalAlpha = 0.38;
        ctx.beginPath();
        ctx.ellipse(0, radius - 1, 32, 7.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      ctx.save();
      ctx.scale(scaleX, scaleY);

      // Animated Tail
      const tailWag =
        inst.emotion === 'happy'
          ? Math.sin(now * 0.012 + inst.walkPhase) * 8
          : inst.emotion === 'angry'
          ? Math.sin(now * 0.03) * 3
          : Math.sin(now * 0.004 + inst.walkPhase) * 4;
      const tailDir = -inst.facing;
      ctx.strokeStyle = meta.secondaryColor;
      ctx.lineWidth = 5.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(tailDir * 20, 14);
      ctx.quadraticCurveTo(
        tailDir * 35,
        8 + tailWag * 0.4,
        tailDir * 31,
        inst.emotion === 'angry' ? -14 : -4 + tailWag
      );
      ctx.stroke();

      // Cat Body & Head silhouette
      ctx.fillStyle = meta.color;
      ctx.strokeStyle = meta.secondaryColor;
      ctx.lineWidth = 2.4;
      ctx.globalAlpha = state === 'gas' ? 0.92 : 1;

      const earDrop = inst.emotion === 'sad' || inst.emotion === 'scared' ? 5 : 0;

      ctx.beginPath();
      ctx.moveTo(-20, -10);
      // Left ear
      ctx.lineTo(-23 - earDrop * 0.6, -29 + earDrop);
      ctx.lineTo(-7, -20);
      // Top head
      ctx.quadraticCurveTo(0, -23, 7, -20);
      // Right ear
      ctx.lineTo(23 + earDrop * 0.6, -29 + earDrop);
      ctx.lineTo(20, -10);
      // Right cheek & rounded body
      ctx.quadraticCurveTo(28, 2, 26, 15);
      ctx.quadraticCurveTo(24, 29, 0, 29);
      ctx.quadraticCurveTo(-24, 29, -26, 15);
      ctx.quadraticCurveTo(-28, 2, -20, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.globalAlpha = 1;

      // Inner ears
      ctx.fillStyle = meta.bellyColor;
      ctx.globalAlpha = 0.85;
      ctx.beginPath();
      ctx.moveTo(-18, -13);
      ctx.lineTo(-20 - earDrop * 0.4, -24 + earDrop);
      ctx.lineTo(-10, -18);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(18, -13);
      ctx.lineTo(20 + earDrop * 0.4, -24 + earDrop);
      ctx.lineTo(10, -18);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;

      // Liquid glossy highlight
      if (state === 'liquid') {
        ctx.fillStyle = 'rgba(255,255,255,0.52)';
        ctx.beginPath();
        ctx.ellipse(-12, -5, 4, 7, -0.35, 0, Math.PI * 2);
        ctx.fill();
      }

      // Belly badge with element symbol or compound formula
      ctx.fillStyle = meta.bellyColor;
      ctx.strokeStyle = meta.secondaryColor;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(0, 15, 16, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0F172A';
      const fSize = meta.symbol.length >= 4 ? 10 : meta.symbol.length === 3 ? 11.5 : 13.5;
      ctx.font = `700 ${fSize}px "IBM Plex Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(meta.symbol, 0, 15.5);

      // Whiskers
      ctx.strokeStyle = meta.secondaryColor;
      ctx.lineWidth = 1.3;
      ctx.globalAlpha = 0.7;
      ctx.beginPath();
      ctx.moveTo(-29, -2);
      ctx.lineTo(-21, -1);
      ctx.moveTo(-29, 3);
      ctx.lineTo(-21, 3);
      ctx.moveTo(29, -2);
      ctx.lineTo(21, -1);
      ctx.moveTo(29, 3);
      ctx.lineTo(21, 3);
      ctx.stroke();
      ctx.globalAlpha = 1;

      // Facial expressions (4 emotions)
      if (inst.emotion === 'happy') {
        // Rosy cheeks
        ctx.fillStyle = 'rgba(251, 113, 133, 0.45)';
        ctx.beginPath();
        ctx.ellipse(-15, 1, 4, 2.2, 0, 0, Math.PI * 2);
        ctx.ellipse(15, 1, 4, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();

        // Happy curved eyes ^ ^
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-13, -4);
        ctx.quadraticCurveTo(-9, -9, -5, -4);
        ctx.moveTo(5, -4);
        ctx.quadraticCurveTo(9, -9, 13, -4);
        ctx.stroke();
      } else if (inst.emotion === 'sad') {
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.arc(-9, -4, 2.7, 0, Math.PI * 2);
        ctx.arc(9, -4, 2.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(-10, -5, 1, 0, Math.PI * 2);
        ctx.arc(8, -5, 1, 0, Math.PI * 2);
        ctx.fill();
        // Droopy brows
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-14, -8);
        ctx.lineTo(-6, -10);
        ctx.moveTo(14, -8);
        ctx.lineTo(6, -10);
        ctx.stroke();
        // Tear
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.arc(-12, 2, 2.4, 0, Math.PI * 2);
        ctx.fill();
      } else if (inst.emotion === 'angry') {
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.arc(-9, -3.5, 2.6, 0, Math.PI * 2);
        ctx.arc(9, -3.5, 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2.3;
        ctx.beginPath();
        ctx.moveTo(-14, -10);
        ctx.lineTo(-5, -6);
        ctx.moveTo(14, -10);
        ctx.lineTo(5, -6);
        ctx.stroke();
        // Little red anger vein
        ctx.strokeStyle = '#DC2626';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(19, -20);
        ctx.lineTo(24, -15);
        ctx.moveTo(24, -20);
        ctx.lineTo(19, -15);
        ctx.stroke();
      } else if (inst.emotion === 'scared') {
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(-9, -4, 4.3, 0, Math.PI * 2);
        ctx.arc(9, -4, 4.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.arc(-9, -4, 1.5, 0, Math.PI * 2);
        ctx.arc(9, -4, 1.5, 0, Math.PI * 2);
        ctx.fill();
        // Sweat drop
        ctx.fillStyle = '#38BDF8';
        ctx.beginPath();
        ctx.arc(19, -11, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }

      // Nose
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.moveTo(-2, -1);
      ctx.lineTo(2, -1);
      ctx.lineTo(0, 1.5);
      ctx.closePath();
      ctx.fill();

      // Mouth (with adorable mischievous fangs for toxic/reactive elements)
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.8;
      if (inst.emotion === 'sad') {
        ctx.beginPath();
        ctx.moveTo(-4, 5);
        ctx.quadraticCurveTo(0, 2, 4, 5);
        ctx.stroke();
      } else if (inst.emotion === 'scared') {
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.ellipse(0, 4.5, 2.8, 2.2, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (meta.hasFangs) {
        ctx.beginPath();
        ctx.moveTo(-6, 2.5);
        ctx.quadraticCurveTo(0, 6.5, 6, 2.5);
        ctx.stroke();
        // Twin cute white fangs
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 0.8;
        ctx.beginPath();
        ctx.moveTo(-4.6, 3.6);
        ctx.lineTo(-2.4, 3.9);
        ctx.lineTo(-3.5, 7.2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(4.6, 3.6);
        ctx.lineTo(2.4, 3.9);
        ctx.lineTo(3.5, 7.2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (inst.emotion === 'angry') {
        ctx.beginPath();
        ctx.moveTo(-4.5, 5);
        ctx.quadraticCurveTo(0, 2.2, 4.5, 5);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(-5, 2.5);
        ctx.quadraticCurveTo(-2.5, 5.5, 0, 3);
        ctx.quadraticCurveTo(2.5, 5.5, 5, 2.5);
        ctx.stroke();
      }

      // Cute Bandage if injured
      if (injured) {
        ctx.save();
        ctx.translate(12, -16);
        ctx.rotate(0.4);
        ctx.fillStyle = '#FEF3C7';
        ctx.strokeStyle = '#D97706';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(-7, -3, 14, 6, 2.5);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      ctx.restore(); // undo liquid squash

      // Floating Speech / Emotion Bubble
      const showHungryHint = !inst.bubbleText && hungry && Math.floor(now / 3500) % 2 === 0;
      const bubbleMsg =
        now < inst.bubbleUntil && inst.bubbleText
          ? inst.bubbleText
          : showHungryHint
          ? 'Đói bụng quá...'
          : '';

      if (bubbleMsg) {
        ctx.save();
        ctx.font = '600 11.5px "Plus Jakarta Sans", sans-serif';
        const textWidth = ctx.measureText(bubbleMsg).width;
        const bw = textWidth + 18;
        const bh = 24;
        const bx = -bw / 2;
        const by = -radius - 34;

        ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
        ctx.strokeStyle =
          inst.emotion === 'angry'
            ? '#EF4444'
            : inst.emotion === 'scared'
            ? '#F59E0B'
            : inst.emotion === 'sad'
            ? '#3B82F6'
            : '#CBD5E1';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(bx, by, bw, bh, 8);
        ctx.fill();
        ctx.stroke();

        // Small pointer triangle
        ctx.beginPath();
        ctx.moveTo(-4, by + bh);
        ctx.lineTo(4, by + bh);
        ctx.lineTo(0, by + bh + 5);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#0F172A';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(bubbleMsg, 0, by + bh / 2 + 0.5);
        ctx.restore();
      }

      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 16.67, 2.2);
      lastTime = now;

      const canvas = canvasRef.current;
      if (!canvas) {
        rafId = requestAnimationFrame(tick);
        return;
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        rafId = requestAnimationFrame(tick);
        return;
      }

      const { width, height } = sizeRef.current;
      const dpr = canvas.width / width;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const {
        temperature: temp,
        pressure: press,
        environment: env,
        labMode: mode,
        catCare: careMap,
        selectedInstanceId: selId
      } = propsRef.current;

      const floorY = height - 42;
      const padX = 40;
      const minY = 54;

      // 1. Draw Rectangular Laboratory Chamber Background
      ctx.clearRect(0, 0, width, height);

      if (env === 'vacuum') {
        const grad = ctx.createLinearGradient(0, 0, 0, height);
        grad.addColorStop(0, '#0F172A');
        grad.addColorStop(1, '#1E293B');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      } else if (env === 'water') {
        const grad = ctx.createLinearGradient(0, 0, 0, height);
        grad.addColorStop(0, '#E0F2FE');
        grad.addColorStop(0.18, '#BAE6FD');
        grad.addColorStop(1, '#7DD3FC');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      } else if (env === 'acid') {
        const grad = ctx.createLinearGradient(0, 0, 0, height);
        grad.addColorStop(0, '#FEFCE8');
        grad.addColorStop(0.2, '#ECFCCB');
        grad.addColorStop(1, '#D9F99D');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      } else {
        // Normal crisp clean laboratory air
        const grad = ctx.createLinearGradient(0, 0, 0, height);
        grad.addColorStop(0, '#FFFFFF');
        grad.addColorStop(1, '#F1F5F9');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }

      // Subtle laboratory measurement grid
      ctx.strokeStyle =
        env === 'vacuum' ? 'rgba(148, 163, 184, 0.14)' : 'rgba(148, 163, 184, 0.18)';
      ctx.lineWidth = 1;
      for (let gx = 40; gx < width; gx += 40) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, floorY + 26);
        ctx.stroke();
      }
      for (let gy = 40; gy < floorY + 26; gy += 40) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(width, gy);
        ctx.stroke();
      }

      // Water / Acid animated surface wave
      if (env === 'water' || env === 'acid') {
        ctx.save();
        ctx.beginPath();
        const waveBase = 44;
        ctx.moveTo(0, waveBase);
        for (let wx = 0; wx <= width; wx += 18) {
          const wy = waveBase + Math.sin(wx * 0.02 + now * 0.003) * 4;
          ctx.lineTo(wx, wy);
        }
        ctx.lineTo(width, 0);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.58)';
        ctx.fill();

        // Ambient rising micro-bubbles
        if (Math.random() < (env === 'acid' ? 0.35 : 0.18)) {
          particlesRef.current.push({
            x: 24 + Math.random() * (width - 48),
            y: floorY + 18,
            vx: (Math.random() - 0.5) * 0.3,
            vy: -(0.7 + Math.random() * 1.1),
            life: 110,
            maxLife: 110,
            color: env === 'acid' ? 'rgba(101, 163, 13, 0.45)' : 'rgba(255, 255, 255, 0.7)',
            size: 2.5 + Math.random() * 3.5,
            kind: 'bubble'
          });
        }
        ctx.restore();
      }

      // Cold frost / Hot thermal chamber cues
      if (temp < 0) {
        const coldIntensity = Math.min(0.28, Math.abs(temp) / 500);
        ctx.fillStyle = `rgba(56, 189, 248, ${coldIntensity})`;
        ctx.fillRect(0, 0, width, height);
      } else if (temp > 120) {
        const hotIntensity = Math.min(0.24, (temp - 120) / 800);
        const hGrad = ctx.createLinearGradient(0, floorY + 26, 0, height * 0.35);
        hGrad.addColorStop(0, `rgba(249, 115, 22, ${hotIntensity * 1.4})`);
        hGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
        ctx.fillStyle = hGrad;
        ctx.fillRect(0, 0, width, height);
      }

      // Laboratory bench floor
      ctx.fillStyle = env === 'vacuum' ? '#334155' : '#E2E8F0';
      ctx.fillRect(0, floorY + 28, width, height - (floorY + 28));
      ctx.strokeStyle = env === 'vacuum' ? '#475569' : '#CBD5E1';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, floorY + 28);
      ctx.lineTo(width, floorY + 28);
      ctx.stroke();

      // Heater coils glowing when hot
      if (temp >= 100) {
        ctx.fillStyle = temp >= 180 ? '#EA580C' : '#F97316';
        for (let cx = 60; cx < width - 60; cx += 72) {
          ctx.beginPath();
          ctx.roundRect(cx, floorY + 32, 42, 5, 3);
          ctx.fill();
        }
      }

      // Subtle chamber measurement ruler on left edge
      ctx.fillStyle = env === 'vacuum' ? 'rgba(226,232,240,0.45)' : 'rgba(100,116,139,0.55)';
      ctx.font = '500 10px "IBM Plex Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`${temp}°C · ${press.toFixed(1)} atm`, 12, 20);
      if (env === 'acid') {
        ctx.fillStyle = '#4D7C0F';
        ctx.fillText('pH ≈ 2.0 (Axit loãng)', 12, 34);
      } else if (mode === 'react') {
        ctx.fillStyle = '#0284C7';
        ctx.fillText('Chế độ Phản ứng: Kéo 2 nguyên tố tương thích lại gần nhau', 12, 34);
      }

      // 2. Physics, Social Bonding, Hazards & Reactions
      const cats = simRef.current;
      const speedFactor = Math.max(0.55, Math.min(1.9, 0.8 + (temp + 50) / 260));
      const gasCeiling = Math.min(floorY - 70, minY + (press - 1) * 28);

      // Update each cat
      for (let i = 0; i < cats.length; i++) {
        const c = cats[i];
        const meta = getCatVisualMeta(c);
        const pState = computePhysicalState(
          meta.meltingPoint,
          meta.boilingPoint,
          temp,
          press
        );

        const isDragged = draggingRef.current?.instanceId === c.instanceId;

        // Environment fear check
        if (meta.fearsEnv.includes(env)) {
          c.emotion = 'scared';
          c.emotionUntil = Math.max(c.emotionUntil, now + 1500);
          const lastWarn = envBubbleCooldownRef.current[c.instanceId] || 0;
          if (now - lastWarn > 4500) {
            envBubbleCooldownRef.current[c.instanceId] = now;
            c.bubbleText =
              env === 'water'
                ? 'Sợ nước quá! Sủi bọt mất!'
                : 'Axit loãng! Chạy mau!';
            c.bubbleUntil = now + 2600;
            // Fizz particles around scared reactive cat
            for (let p = 0; p < 5; p++) {
              particlesRef.current.push({
                x: c.x + (Math.random() - 0.5) * 30,
                y: c.y + 10,
                vx: (Math.random() - 0.5) * 1.4,
                vy: -1.6 - Math.random() * 1.4,
                life: 32,
                maxLife: 32,
                color: env === 'acid' ? '#84CC16' : '#38BDF8',
                size: 3.5,
                kind: 'bubble'
              });
            }
          }
        } else if (now > c.emotionUntil && c.emotion !== 'happy') {
          c.emotion = 'happy';
        }

        if (!isDragged) {
          if (pState === 'gas') {
            // Gas floats smoothly in 2D space
            if (Math.random() < 0.025) {
              c.vx += (Math.random() - 0.5) * 1.2 * speedFactor;
              c.vy += (Math.random() - 0.5) * 1.1 * speedFactor;
            }
            // Gentle lift
            c.vy -= 0.025;
            c.vx *= 0.985;
            c.vy *= 0.985;
            const maxSpd = 2.1 * speedFactor;
            c.vx = Math.max(-maxSpd, Math.min(maxSpd, c.vx));
            c.vy = Math.max(-maxSpd, Math.min(maxSpd, c.vy));
            c.x += c.vx * dt;
            c.y += c.vy * dt;

            if (c.y < gasCeiling) {
              c.y = gasCeiling;
              c.vy = Math.abs(c.vy) * 0.7;
            }
            if (c.y > floorY - 12) {
              c.y = floorY - 12;
              c.vy = -Math.abs(c.vy) * 0.7;
            }
          } else {
            // Solid and Liquid settle on the Lab bench floor
            if (c.y < floorY) {
              c.vy += 0.36 * dt;
              c.y += c.vy * dt;
              if (c.y >= floorY) {
                c.y = floorY;
                c.vy = 0;
              }
            } else {
              c.y = floorY;
              c.vy = 0;
              // Horizontal stroll
              const wanderChance = pState === 'liquid' ? 0.03 : 0.018;
              if (Math.random() < wanderChance) {
                const baseSpeed = pState === 'liquid' ? 1.45 : 1.05;
                c.vx = (Math.random() - 0.5) * 2 * baseSpeed * speedFactor;
              }
              if (c.emotion === 'sad') {
                c.vx *= 0.94;
              } else {
                c.vx *= pState === 'liquid' ? 0.992 : 0.982;
              }
            }
            c.x += c.vx * dt;
          }

          // Walls
          if (c.x < padX) {
            c.x = padX;
            c.vx = Math.abs(c.vx) * 0.8 + 0.3;
          } else if (c.x > width - padX) {
            c.x = width - padX;
            c.vx = -Math.abs(c.vx) * 0.8 - 0.3;
          }

          if (Math.abs(c.vx) > 0.12) {
            c.facing = c.vx >= 0 ? 1 : -1;
            c.walkPhase += Math.abs(c.vx) * 0.14 * dt;
          }
        }
      }

      // 3. Pairwise Social Attraction, Separation Distress & Chemical Reactions
      let reactedPair: {
        a: LabInstance;
        b: LabInstance;
        compound: CompoundDef;
      } | null = null;

      for (let i = 0; i < cats.length; i++) {
        for (let j = i + 1; j < cats.length; j++) {
          const a = cats[i];
          const b = cats[j];
          const metaA = getCatVisualMeta(a);
          const metaB = getCatVisualMeta(b);
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);

          // Check pair attraction (e.g. Na <-> Cl, H <-> O, Fe <-> S)
          const areAttracted =
            a.kind === 'element' &&
            b.kind === 'element' &&
            (metaA.attractedTo.includes(b.key) || metaB.attractedTo.includes(a.key));

          if (areAttracted) {
            const aDragged = draggingRef.current?.instanceId === a.instanceId;
            const bDragged = draggingRef.current?.instanceId === b.instanceId;

            // Gently gravitate closer when within 260px
            if (dist < 260 && dist > 62 && !aDragged && !bDragged) {
              const pull = 0.045 * dt;
              const nx = dx / (dist || 1);
              a.vx += nx * pull;
              b.vx -= nx * pull;
            }

            // Bonded snuggling when close!
            if (dist <= 112) {
              if (a.bondedWithId !== b.instanceId) {
                a.bondedWithId = b.instanceId;
                b.bondedWithId = a.instanceId;
                if (now > a.emotionUntil || a.emotion === 'sad') a.emotion = 'happy';
                if (now > b.emotionUntil || b.emotion === 'sad') b.emotion = 'happy';
                if (now > a.bubbleUntil) {
                  a.bubbleText = `Quấn quýt với ${b.key}!`;
                  a.bubbleUntil = now + 2400;
                }
              }
              // Spawn floating heart occasionally between bonded pair
              if (Math.random() < 0.025) {
                particlesRef.current.push({
                  x: (a.x + b.x) / 2 + (Math.random() - 0.5) * 14,
                  y: (a.y + b.y) / 2 - 24,
                  vx: (Math.random() - 0.5) * 0.4,
                  vy: -0.9 - Math.random() * 0.4,
                  life: 52,
                  maxLife: 52,
                  color: '#F43F5E',
                  size: 7,
                  kind: 'heart'
                });
              }
            } else if (a.bondedWithId === b.instanceId && dist > 205) {
              // Separated a bonded couple! Trigger sad / angry emotion!
              a.bondedWithId = null;
              b.bondedWithId = null;
              const reactionEmotionA: EmotionType = metaA.hasFangs ? 'angry' : 'sad';
              const reactionEmotionB: EmotionType = metaB.hasFangs ? 'angry' : 'sad';
              a.emotion = reactionEmotionA;
              b.emotion = reactionEmotionB;
              a.emotionUntil = now + 4500;
              b.emotionUntil = now + 4500;
              a.bubbleText =
                reactionEmotionA === 'angry'
                  ? `Đừng tách mình khỏi ${b.key}!`
                  : `Nhớ ${b.key} quá...`;
              b.bubbleText =
                reactionEmotionB === 'angry'
                  ? `Trả ${a.key} lại đây!`
                  : `Đừng tách tụi mình ra...`;
              a.bubbleUntil = now + 3200;
              b.bubbleUntil = now + 3200;
              soundFX.playAngry();
              propsRef.current.onEmotionEvent(
                `${a.key} & ${b.key}`,
                reactionEmotionA,
                `Bạn vừa tách cặp đôi ${a.key} – ${b.key} ra xa nhau nên hai bé thấy buồn/giận!`
              );
            }
          }

          // Check Chemical Reaction in Reaction Mode!
          if (
            mode === 'react' &&
            !reactedPair &&
            now > reactionCooldownRef.current &&
            a.kind === 'element' &&
            b.kind === 'element' &&
            dist < 68
          ) {
            const check = checkReaction(a.key, b.key, temp, press, env);
            if (check) {
              if (check.canReact) {
                reactedPair = { a, b, compound: check.compound };
                reactionCooldownRef.current = now + 1800;
              } else if (check.missingReason && now > reactionHintCooldownRef.current) {
                reactionHintCooldownRef.current = now + 3000;
                a.bubbleText = check.missingReason;
                a.bubbleUntil = now + 3200;
              }
            }
          }
        }
      }

      if (reactedPair) {
        const { a, b, compound } = reactedPair;
        const midX = (a.x + b.x) / 2;
        const midY = (a.y + b.y) / 2;
        // Reaction burst particles
        particlesRef.current.push({
          x: midX,
          y: midY,
          vx: 0,
          vy: 0,
          life: 30,
          maxLife: 30,
          color: compound.color,
          size: 16,
          kind: 'ring'
        });
        for (let k = 0; k < 22; k++) {
          const ang = (Math.PI * 2 * k) / 22 + Math.random() * 0.2;
          const spd = 2 + Math.random() * 3.5;
          particlesRef.current.push({
            x: midX,
            y: midY,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 0.8,
            life: 44,
            maxLife: 44,
            color: k % 2 === 0 ? compound.color : '#F59E0B',
            size: 4 + Math.random() * 3,
            kind: 'spark'
          });
        }
        soundFX.playReaction();
        propsRef.current.onReactionSuccess(compound, a, b, midX, midY);
      }

      // 4. Draw Cats (selected or dragged on top)
      const orderedCats = [...cats].sort((a, b) => {
        if (draggingRef.current?.instanceId === a.instanceId) return 1;
        if (draggingRef.current?.instanceId === b.instanceId) return -1;
        if (selId === a.instanceId) return 1;
        if (selId === b.instanceId) return -1;
        return a.y - b.y;
      });

      for (const c of orderedCats) {
        const meta = getCatVisualMeta(c);
        const pState = computePhysicalState(
          meta.meltingPoint,
          meta.boilingPoint,
          temp,
          press
        );
        const care = c.kind === 'element' ? careMap[c.key] : undefined;
        drawCat(
          ctx,
          c,
          pState,
          selId === c.instanceId,
          (care?.injury ?? 0) > 0,
          (care?.hunger ?? 100) < 35,
          now
        );
      }

      // 5. Draw Particles (hearts, bubbles, sparks, reaction rings)
      const nextParticles: Particle[] = [];
      for (const p of particlesRef.current) {
        p.life -= dt;
        if (p.life <= 0) continue;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        const alpha = Math.max(0, p.life / p.maxLife);

        ctx.save();
        ctx.globalAlpha = alpha;
        if (p.kind === 'heart') {
          ctx.fillStyle = p.color;
          ctx.translate(p.x, p.y);
          ctx.beginPath();
          const s = p.size * 0.55;
          ctx.moveTo(0, s);
          ctx.bezierCurveTo(-s * 1.5, -s * 0.4, -s * 0.8, -s * 1.6, 0, -s * 0.5);
          ctx.bezierCurveTo(s * 0.8, -s * 1.6, s * 1.5, -s * 0.4, 0, s);
          ctx.fill();
        } else if (p.kind === 'bubble') {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.stroke();
        } else if (p.kind === 'ring') {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size + (1 - alpha) * 58, 0, Math.PI * 2);
          ctx.stroke();
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
        nextParticles.push(p);
      }
      particlesRef.current = nextParticles;

      // Empty state subtle guidance inside Lab
      if (cats.length === 0) {
        ctx.save();
        ctx.fillStyle = env === 'vacuum' ? '#94A3B8' : '#64748B';
        ctx.font = '500 15px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          'Chọn một chú Mèo Nguyên Tố ở khay bên dưới để thả vào Phòng Thí Nghiệm',
          width / 2,
          height / 2
        );
        ctx.restore();
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Pointer helpers for smooth mouse & touch dragging
  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getCanvasPoint(e);
    const cats = simRef.current;
    // Hit test from top to bottom
    for (let i = cats.length - 1; i >= 0; i--) {
      const c = cats[i];
      if (Math.hypot(pt.x - c.x, pt.y - c.y) <= 34) {
        e.currentTarget.setPointerCapture(e.pointerId);
        onSelectInstance(c.instanceId);
        soundFX.playMeow(500 + (i % 5) * 45);

        const now = performance.now();
        // Record drag frequency for emotion feedback
        c.dragTimestamps = [...c.dragTimestamps.filter((t) => now - t < 7500), now];
        const meta = getCatVisualMeta(c);
        if (c.dragTimestamps.length >= 4) {
          if (meta.easygoing) {
            c.emotion = 'happy';
            c.bubbleText = 'Bay vui ghê, mình dễ tính mà!';
            c.bubbleUntil = now + 2200;
          } else {
            const nextEmo: EmotionType = meta.hasFangs ? 'angry' : 'scared';
            c.emotion = nextEmo;
            c.emotionUntil = now + 4500;
            c.bubbleText =
              nextEmo === 'angry'
                ? 'Chóng mặt quá! Đừng kéo nữa!'
                : 'Á! Kéo nhẹ tay thôi...';
            c.bubbleUntil = now + 2600;
            soundFX.playAngry();
            propsRef.current.onEmotionEvent(
              meta.symbol,
              nextEmo,
              `Mèo ${meta.symbol} bị kéo thả quá nhiều lần nên thấy ${
                nextEmo === 'angry' ? 'tức giận' : 'sợ hãi'
              }!`
            );
          }
          c.dragTimestamps = [];
        }

        draggingRef.current = {
          instanceId: c.instanceId,
          offsetX: pt.x - c.x,
          offsetY: pt.y - c.y,
          startX: pt.x,
          startY: pt.y,
          lastX: pt.x,
          lastY: pt.y
        };
        return;
      }
    }
    onSelectInstance(null);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = draggingRef.current;
    if (!drag) return;
    const pt = getCanvasPoint(e);
    const cat = simRef.current.find((c) => c.instanceId === drag.instanceId);
    if (!cat) return;
    const { width, height } = sizeRef.current;
    cat.x = Math.max(36, Math.min(width - 36, pt.x - drag.offsetX));
    cat.y = Math.max(46, Math.min(height - 42, pt.y - drag.offsetY));
    cat.vx = (pt.x - drag.lastX) * 0.45;
    cat.vy = (pt.y - drag.lastY) * 0.45;
    drag.lastX = pt.x;
    drag.lastY = pt.y;
  };

  const handlePointerUp = () => {
    draggingRef.current = null;
  };

  return (
    <div
      ref={containerRef}
      className="relative w-full overflow-hidden rounded-xl border border-slate-200 bg-white select-none"
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="block w-full cursor-grab active:cursor-grabbing touch-none"
      />
    </div>
  );
};
