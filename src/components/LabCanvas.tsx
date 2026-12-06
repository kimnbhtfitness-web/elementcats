import React, { useEffect, useRef } from 'react';
import { COMPOUND_MAP } from '../data/compounds';
import { ELEMENT_MAP } from '../data/elements';
import {
  CatCareState,
  CompoundDef,
  EmotionType,
  EnvironmentType,
  LabFoodDrop,
  LabInstance,
  LabMode,
  PurchasableAccessoryId
} from '../types';
import { checkReaction, computePhysicalState } from '../utils/chemistry';
import { drawElementCatCanvas } from '../utils/drawCatCanvas';
import { soundFX } from '../utils/sound';

interface LabCanvasProps {
  instances: LabInstance[];
  foodDrops: LabFoodDrop[];
  onFoodDropsChange: React.Dispatch<React.SetStateAction<LabFoodDrop[]>>;
  onFeedCatWithFood: (dropId: string, catSymbol: string, catInstanceId: string) => void;
  onDropFoodFromTray?: (foodId: string, x: number, y: number, hitCat?: LabInstance) => void;
  selectedInstanceId: string | null;
  onSelectInstance: (instanceId: string | null) => void;
  temperature: number;
  pressure: number;
  environment: EnvironmentType;
  labMode: LabMode;
  catCare: Record<string, CatCareState>;
  equippedAccessories: Record<string, PurchasableAccessoryId | null>;
  onReactionSuccess: (
    compound: CompoundDef,
    reactantA: LabInstance,
    reactantB: LabInstance,
    midX: number,
    midY: number
  ) => void;
  onReactionHint: (hint: string) => void;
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

function getCatMeta(inst: LabInstance) {
  if (inst.kind === 'element') {
    const el = ELEMENT_MAP[inst.key];
    return {
      key: el.symbol,
      name: el.nameVi,
      color: el.color,
      secondaryColor: el.secondaryColor,
      bellyColor: el.bellyColor,
      hasEyelashes: el.hasEyelashes,
      innateAccessory: el.innateAccessory,
      isCarbonSplit: !!el.isCarbonSplit,
      heightScale: el.heightScale ?? 1,
      easygoing: el.easygoing,
      meltingPoint: el.meltingPoint,
      boilingPoint: el.boilingPoint,
      attractedTo: el.attractedTo,
      fearsEnv: el.fearsEnv,
      avoidsWater: el.avoidsWater
    };
  }
  const comp = COMPOUND_MAP[inst.key];
  return {
    key: comp.formula,
    name: comp.nameVi,
    color: comp.color,
    secondaryColor: comp.secondaryColor,
    bellyColor: comp.bellyColor,
    hasEyelashes: false,
    innateAccessory: 'none' as const,
    isCarbonSplit: false,
    heightScale: 1,
    easygoing: true,
    meltingPoint: comp.meltingPoint,
    boilingPoint: comp.boilingPoint,
    attractedTo: [] as string[],
    fearsEnv: [] as EnvironmentType[],
    avoidsWater: false
  };
}

export const LabCanvas: React.FC<LabCanvasProps> = ({
  instances,
  foodDrops,
  onFoodDropsChange,
  onFeedCatWithFood,
  onDropFoodFromTray,
  selectedInstanceId,
  onSelectInstance,
  temperature,
  pressure,
  environment,
  labMode,
  catCare,
  equippedAccessories,
  onReactionSuccess,
  onReactionHint,
  onEmotionEvent
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const simRef = useRef<LabInstance[]>([]);
  const foodSimRef = useRef<LabFoodDrop[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const draggingCatRef = useRef<{
    instanceId: string;
    offsetX: number;
    offsetY: number;
    lastX: number;
    lastY: number;
  } | null>(null);
  const draggingFoodRef = useRef<{
    dropId: string;
    offsetX: number;
    offsetY: number;
  } | null>(null);

  const propsRef = useRef({
    temperature,
    pressure,
    environment,
    labMode,
    catCare,
    equippedAccessories,
    selectedInstanceId,
    onReactionSuccess,
    onReactionHint,
    onEmotionEvent,
    onFeedCatWithFood,
    onFoodDropsChange
  });

  const reactionCooldownRef = useRef<number>(0);
  const reactionHintCooldownRef = useRef<number>(0);
  const sizeRef = useRef({ width: 820, height: 460 });

  useEffect(() => {
    propsRef.current = {
      temperature,
      pressure,
      environment,
      labMode,
      catCare,
      equippedAccessories,
      selectedInstanceId,
      onReactionSuccess,
      onReactionHint,
      onEmotionEvent,
      onFeedCatWithFood,
      onFoodDropsChange
    };
  }, [
    temperature,
    pressure,
    environment,
    labMode,
    catCare,
    equippedAccessories,
    selectedInstanceId,
    onReactionSuccess,
    onReactionHint,
    onEmotionEvent,
    onFeedCatWithFood,
    onFoodDropsChange
  ]);

  // Sync external cat list into live physics array
  useEffect(() => {
    const existingMap = new Map(simRef.current.map((item) => [item.instanceId, item]));
    simRef.current = instances.map((ext) => {
      const prev = existingMap.get(ext.instanceId);
      if (prev) {
        const useExternalEmotion = ext.emotionUntil > prev.emotionUntil;
        const useExternalMeow = ext.meowUntil > prev.meowUntil;
        return {
          ...prev,
          emotion: useExternalEmotion ? ext.emotion : prev.emotion,
          emotionUntil: useExternalEmotion ? ext.emotionUntil : prev.emotionUntil,
          meowUntil: useExternalMeow ? ext.meowUntil : prev.meowUntil
        };
      }
      for (let i = 0; i < 8; i++) {
        const angle = (Math.PI * 2 * i) / 8;
        particlesRef.current.push({
          x: ext.x,
          y: ext.y,
          vx: Math.cos(angle) * 1.6,
          vy: Math.sin(angle) * 1.6,
          life: 26,
          maxLife: 26,
          color: '#38BDF8',
          size: 3.2,
          kind: 'spark'
        });
      }
      return { ...ext };
    });
  }, [instances]);

  // Sync food drops
  useEffect(() => {
    const existingMap = new Map(foodSimRef.current.map((f) => [f.dropId, f]));
    foodSimRef.current = foodDrops.map((f) => {
      const prev = existingMap.get(f.dropId);
      return prev ? { ...f, x: prev.x, y: prev.y } : { ...f };
    });
  }, [foodDrops]);

  // Responsive canvas sizing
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

  // Main 60 FPS Canvas Simulation Loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const drawFoodPiece = (
      ctx: CanvasRenderingContext2D,
      food: LabFoodDrop,
      isDragging: boolean
    ) => {
      ctx.save();
      ctx.translate(food.x, food.y);
      if (isDragging) {
        ctx.scale(1.12, 1.12);
      }

      // Plate shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
      ctx.beginPath();
      ctx.ellipse(0, 12, 18, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Little bowl
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = '#64748B';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 8, 17, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Food icon (fish / milk bottle / pate)
      ctx.fillStyle = food.color;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.3;
      if (food.foodId === 'atomic_milk') {
        ctx.beginPath();
        ctx.roundRect(-6, -12, 12, 19, 3);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(-4, -5, 8, 6);
      } else if (food.foodId === 'balanced_pate') {
        ctx.beginPath();
        ctx.arc(0, 1, 10, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        // Cute fish snack
        ctx.beginPath();
        ctx.ellipse(-2, 1, 10, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(7, 1);
        ctx.lineTo(14, -4);
        ctx.lineTo(14, 6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }

      // Subtle drag cue
      ctx.fillStyle = '#334155';
      ctx.font = '600 9.5px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Kéo vào mèo', 0, 24);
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
        equippedAccessories: eqAcc,
        selectedInstanceId: selId
      } = propsRef.current;

      const floorY = height - 46;
      const padX = 40;
      const minY = 58;

      // 1. Background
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
        const grad = ctx.createLinearGradient(0, 0, 0, height);
        grad.addColorStop(0, '#FFFFFF');
        grad.addColorStop(1, '#F1F5F9');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }

      // Measurement Grid
      ctx.strokeStyle =
        env === 'vacuum' ? 'rgba(148, 163, 184, 0.14)' : 'rgba(148, 163, 184, 0.18)';
      ctx.lineWidth = 1;
      for (let gx = 40; gx < width; gx += 40) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, floorY + 30);
        ctx.stroke();
      }
      for (let gy = 40; gy < floorY + 30; gy += 40) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(width, gy);
        ctx.stroke();
      }

      // Liquid wave in water / acid env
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

        if (Math.random() < (env === 'acid' ? 0.3 : 0.15)) {
          particlesRef.current.push({
            x: 24 + Math.random() * (width - 48),
            y: floorY + 20,
            vx: (Math.random() - 0.5) * 0.3,
            vy: -(0.7 + Math.random() * 1),
            life: 100,
            maxLife: 100,
            color: env === 'acid' ? 'rgba(101, 163, 13, 0.42)' : 'rgba(255, 255, 255, 0.7)',
            size: 2.5 + Math.random() * 3,
            kind: 'bubble'
          });
        }
        ctx.restore();
      }

      // Cold / Hot glow
      if (temp < 0) {
        ctx.fillStyle = `rgba(56, 189, 248, ${Math.min(0.24, Math.abs(temp) / 520)})`;
        ctx.fillRect(0, 0, width, height);
      } else if (temp > 120) {
        const hGrad = ctx.createLinearGradient(0, floorY + 30, 0, height * 0.35);
        hGrad.addColorStop(0, `rgba(249, 115, 22, ${Math.min(0.32, (temp - 120) / 600)})`);
        hGrad.addColorStop(1, 'rgba(249, 115, 22, 0)');
        ctx.fillStyle = hGrad;
        ctx.fillRect(0, 0, width, height);
      }

      // Lab bench floor
      ctx.fillStyle = env === 'vacuum' ? '#334155' : '#E2E8F0';
      ctx.fillRect(0, floorY + 30, width, height - (floorY + 30));
      ctx.strokeStyle = env === 'vacuum' ? '#475569' : '#CBD5E1';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, floorY + 30);
      ctx.lineTo(width, floorY + 30);
      ctx.stroke();

      if (temp >= 100) {
        ctx.fillStyle = temp >= 180 ? '#EA580C' : '#F97316';
        for (let cx = 60; cx < width - 60; cx += 72) {
          ctx.beginPath();
          ctx.roundRect(cx, floorY + 34, 42, 5, 3);
          ctx.fill();
        }
      }

      // Top-left live telemetry
      ctx.fillStyle = env === 'vacuum' ? 'rgba(226,232,240,0.55)' : 'rgba(100,116,139,0.65)';
      ctx.font = '500 10.5px "IBM Plex Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`${temp}°C · ${press.toFixed(1)} atm`, 12, 20);
      if (mode === 'react') {
        ctx.fillStyle = '#0284C7';
        ctx.fillText('Chế độ Phản ứng: Kéo 2 nguyên tố tương thích lại gần nhau', 12, 35);
      }

      // 2. Cat Physics, Injury Slowness, H2O Avoidance, Pair Bonding & Reactions
      const cats = simRef.current;
      const waterCats = cats.filter((c) => c.kind === 'compound' && c.key === 'H2O');
      const speedFactor = Math.max(0.55, Math.min(1.85, 0.8 + (temp + 50) / 260));
      const gasCeiling = Math.min(floorY - 75, minY + (press - 1) * 28);

      for (let i = 0; i < cats.length; i++) {
        const c = cats[i];
        const meta = getCatMeta(c);
        const pState = computePhysicalState(
          meta.meltingPoint,
          meta.boilingPoint,
          temp,
          press
        );
        const care = c.kind === 'element' ? careMap[c.key] : undefined;
        const isInjured = (care?.injury ?? 0) > 0;
        const isDragged = draggingCatRef.current?.instanceId === c.instanceId;

        // Occasional spontaneous cute "meow" (no other speech text!)
        if (!isInjured && Math.random() < 0.00055 && now > c.meowUntil + 7000) {
          c.meowUntil = now + 1500;
        }

        // Environment fear (no trembling!)
        if (meta.fearsEnv.includes(env)) {
          c.emotion = 'scared';
          c.emotionUntil = Math.max(c.emotionUntil, now + 1500);
        } else if (now > c.emotionUntil && c.emotion !== 'happy') {
          c.emotion = 'happy';
        }

        // Alkali & Alkaline Earth metals actively AVOID H2O cats in the Lab!
        if (meta.avoidsWater && waterCats.length > 0 && !isDragged) {
          for (const h2o of waterCats) {
            const dx = c.x - h2o.x;
            const dy = c.y - h2o.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 230) {
              const push = ((230 - dist) / 230) * 0.42 * dt;
              const nx = dist > 1 ? dx / dist : c.x < width / 2 ? -1 : 1;
              c.vx += nx * push;
              c.emotion = 'scared';
              c.emotionUntil = Math.max(c.emotionUntil, now + 1600);
            }
          }
        }

        // Injured cats move very little & slowly!
        const mobilityMult = isInjured ? 0.25 : 1;

        if (!isDragged) {
          if (pState === 'gas') {
            if (Math.random() < (isInjured ? 0.006 : 0.022)) {
              c.vx += (Math.random() - 0.5) * 1.1 * speedFactor * mobilityMult;
              c.vy += (Math.random() - 0.5) * 1.0 * speedFactor * mobilityMult;
            }
            c.vy -= 0.022;
            c.vx *= 0.985;
            c.vy *= 0.985;
            const maxSpd = 1.9 * speedFactor * mobilityMult;
            c.vx = Math.max(-maxSpd, Math.min(maxSpd, c.vx));
            c.vy = Math.max(-maxSpd, Math.min(maxSpd, c.vy));
            c.x += c.vx * dt;
            c.y += c.vy * dt;

            if (c.y < gasCeiling) {
              c.y = gasCeiling;
              c.vy = Math.abs(c.vy) * 0.7;
            }
            if (c.y > floorY - 10) {
              c.y = floorY - 10;
              c.vy = -Math.abs(c.vy) * 0.7;
            }
          } else {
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
              const wanderChance = isInjured
                ? 0.004
                : pState === 'liquid'
                ? 0.026
                : 0.016;
              if (Math.random() < wanderChance) {
                const baseSpeed = pState === 'liquid' ? 1.35 : 0.95;
                c.vx = (Math.random() - 0.5) * 2 * baseSpeed * speedFactor * mobilityMult;
              }
              c.vx *= isInjured || c.emotion === 'sad' ? 0.92 : pState === 'liquid' ? 0.99 : 0.98;
            }
            c.x += c.vx * dt;
          }

          if (c.x < padX) {
            c.x = padX;
            c.vx = Math.abs(c.vx) * 0.75 + 0.25;
          } else if (c.x > width - padX) {
            c.x = width - padX;
            c.vx = -Math.abs(c.vx) * 0.75 - 0.25;
          }

          if (Math.abs(c.vx) > 0.12) {
            c.facing = c.vx >= 0 ? 1 : -1;
            c.walkPhase += Math.abs(c.vx) * 0.13 * dt;
          }
        }
      }

      // 3. Pairwise Social Bonding & Chemical Reactions
      let reactedPair: {
        a: LabInstance;
        b: LabInstance;
        compound: CompoundDef;
      } | null = null;

      for (let i = 0; i < cats.length; i++) {
        for (let j = i + 1; j < cats.length; j++) {
          const a = cats[i];
          const b = cats[j];
          const metaA = getCatMeta(a);
          const metaB = getCatMeta(b);
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);

          const areAttracted =
            a.kind === 'element' &&
            b.kind === 'element' &&
            (metaA.attractedTo.includes(b.key) || metaB.attractedTo.includes(a.key));

          if (areAttracted) {
            const aDragged = draggingCatRef.current?.instanceId === a.instanceId;
            const bDragged = draggingCatRef.current?.instanceId === b.instanceId;

            if (dist < 245 && dist > 64 && !aDragged && !bDragged) {
              const pull = 0.04 * dt;
              const nx = dx / (dist || 1);
              a.vx += nx * pull;
              b.vx -= nx * pull;
            }

            if (dist <= 108) {
              if (a.bondedWithId !== b.instanceId) {
                a.bondedWithId = b.instanceId;
                b.bondedWithId = a.instanceId;
                if (now > a.emotionUntil || a.emotion === 'sad') a.emotion = 'happy';
                if (now > b.emotionUntil || b.emotion === 'sad') b.emotion = 'happy';
              }
              if (Math.random() < 0.022) {
                particlesRef.current.push({
                  x: (a.x + b.x) / 2 + (Math.random() - 0.5) * 14,
                  y: (a.y + b.y) / 2 - 26,
                  vx: (Math.random() - 0.5) * 0.35,
                  vy: -0.85 - Math.random() * 0.4,
                  life: 48,
                  maxLife: 48,
                  color: '#F43F5E',
                  size: 7,
                  kind: 'heart'
                });
              }
            } else if (a.bondedWithId === b.instanceId && dist > 205) {
              // Disturbing/separating bonded couple -> angry default!
              a.bondedWithId = null;
              b.bondedWithId = null;
              a.emotion = metaA.easygoing ? 'sad' : 'angry';
              b.emotion = metaB.easygoing ? 'sad' : 'angry';
              a.emotionUntil = now + 4500;
              b.emotionUntil = now + 4500;
              soundFX.playAngry();
              propsRef.current.onEmotionEvent(
                `${a.key} & ${b.key}`,
                'angry',
                `Bạn vừa tách cặp đôi ${a.key} – ${b.key} ra xa nhau!`
              );
            }
          }

          if (
            mode === 'react' &&
            !reactedPair &&
            now > reactionCooldownRef.current &&
            a.kind === 'element' &&
            b.kind === 'element' &&
            dist < 66
          ) {
            const check = checkReaction(a.key, b.key, temp, press, env);
            if (check) {
              if (check.canReact) {
                reactedPair = { a, b, compound: check.compound };
                reactionCooldownRef.current = now + 1800;
              } else if (check.missingReason && now > reactionHintCooldownRef.current) {
                reactionHintCooldownRef.current = now + 3200;
                propsRef.current.onReactionHint(check.missingReason);
              }
            }
          }
        }
      }

      if (reactedPair) {
        const { a, b, compound } = reactedPair;
        const midX = (a.x + b.x) / 2;
        const midY = (a.y + b.y) / 2;
        particlesRef.current.push({
          x: midX,
          y: midY,
          vx: 0,
          vy: 0,
          life: 30,
          maxLife: 30,
          color: compound.secondaryColor,
          size: 16,
          kind: 'ring'
        });
        for (let k = 0; k < 20; k++) {
          const ang = (Math.PI * 2 * k) / 20;
          const spd = 2 + Math.random() * 3.2;
          particlesRef.current.push({
            x: midX,
            y: midY,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 0.8,
            life: 40,
            maxLife: 40,
            color: k % 2 === 0 ? compound.secondaryColor : '#F59E0B',
            size: 4,
            kind: 'spark'
          });
        }
        soundFX.playReaction();
        propsRef.current.onReactionSuccess(compound, a, b, midX, midY);
      }

      // 4. Draw Cats
      const orderedCats = [...cats].sort((a, b) => {
        if (draggingCatRef.current?.instanceId === a.instanceId) return 1;
        if (draggingCatRef.current?.instanceId === b.instanceId) return -1;
        if (selId === a.instanceId) return 1;
        if (selId === b.instanceId) return -1;
        return a.y - b.y;
      });

      for (const c of orderedCats) {
        const meta = getCatMeta(c);
        const pState = computePhysicalState(
          meta.meltingPoint,
          meta.boilingPoint,
          temp,
          press
        );
        const care = c.kind === 'element' ? careMap[c.key] : undefined;
        const eq = c.kind === 'element' ? eqAcc[c.key] ?? null : null;

        drawElementCatCanvas(ctx, {
          x: c.x,
          y: c.y,
          color: meta.color,
          secondaryColor: meta.secondaryColor,
          bellyColor: meta.bellyColor,
          hasEyelashes: meta.hasEyelashes,
          innateAccessory: meta.innateAccessory,
          equippedAccessory: eq,
          isCarbonSplit: meta.isCarbonSplit,
          heightScale: meta.heightScale,
          physicalState: pState,
          emotion: c.emotion,
          injured: (care?.injury ?? 0) > 0,
          facing: c.facing,
          walkPhase: c.walkPhase,
          isSelected: selId === c.instanceId,
          showMeow: now < c.meowUntil,
          now
        });
      }

      // 5. Draw Draggable Food Items in Lab
      for (const food of foodSimRef.current) {
        drawFoodPiece(ctx, food, draggingFoodRef.current?.dropId === food.dropId);
      }

      // 6. Draw Particles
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
          ctx.lineWidth = 3.2;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size + (1 - alpha) * 55, 0, Math.PI * 2);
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

      if (cats.length === 0) {
        ctx.save();
        ctx.fillStyle = env === 'vacuum' ? '#94A3B8' : '#64748B';
        ctx.font = '500 14.5px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          'Chọn chú Mèo Nguyên Tố ở khay bên dưới để thả vào Phòng Thí Nghiệm',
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

  const getCanvasPoint = (clientX: number, clientY: number) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getCanvasPoint(e.clientX, e.clientY);

    // 1. Check food drops first (so player can easily grab & drag food onto a cat!)
    const foods = foodSimRef.current;
    for (let i = foods.length - 1; i >= 0; i--) {
      const f = foods[i];
      if (Math.hypot(pt.x - f.x, pt.y - f.y) <= 26) {
        e.currentTarget.setPointerCapture(e.pointerId);
        draggingFoodRef.current = {
          dropId: f.dropId,
          offsetX: pt.x - f.x,
          offsetY: pt.y - f.y
        };
        return;
      }
    }

    // 2. Check cats
    const cats = simRef.current;
    for (let i = cats.length - 1; i >= 0; i--) {
      const c = cats[i];
      if (Math.hypot(pt.x - c.x, pt.y - c.y) <= 36) {
        e.currentTarget.setPointerCapture(e.pointerId);
        onSelectInstance(c.instanceId);
        soundFX.playMeow(510 + (i % 5) * 40);

        const now = performance.now();
        // Occasional cute "meow" on click
        if (Math.random() < 0.45) {
          c.meowUntil = now + 1300;
        }

        // Disturbing cat too many times -> default emotion is ANGRY!
        c.dragTimestamps = [...c.dragTimestamps.filter((t) => now - t < 7500), now];
        const meta = getCatMeta(c);
        if (c.dragTimestamps.length >= 4) {
          if (!meta.easygoing) {
            c.emotion = 'angry';
            c.emotionUntil = now + 4800;
            soundFX.playAngry();
            propsRef.current.onEmotionEvent(
              meta.key,
              'angry',
              `Mèo ${meta.name} bị làm phiền quá nhiều nên nổi giận!`
            );
          }
          c.dragTimestamps = [];
        }

        draggingCatRef.current = {
          instanceId: c.instanceId,
          offsetX: pt.x - c.x,
          offsetY: pt.y - c.y,
          lastX: pt.x,
          lastY: pt.y
        };
        return;
      }
    }
    onSelectInstance(null);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getCanvasPoint(e.clientX, e.clientY);
    const { width, height } = sizeRef.current;

    if (draggingFoodRef.current) {
      const food = foodSimRef.current.find(
        (f) => f.dropId === draggingFoodRef.current!.dropId
      );
      if (food) {
        food.x = Math.max(24, Math.min(width - 24, pt.x - draggingFoodRef.current.offsetX));
        food.y = Math.max(30, Math.min(height - 34, pt.y - draggingFoodRef.current.offsetY));
      }
      return;
    }

    if (draggingCatRef.current) {
      const cat = simRef.current.find(
        (c) => c.instanceId === draggingCatRef.current!.instanceId
      );
      if (!cat) return;
      cat.x = Math.max(36, Math.min(width - 36, pt.x - draggingCatRef.current.offsetX));
      cat.y = Math.max(46, Math.min(height - 46, pt.y - draggingCatRef.current.offsetY));
      cat.vx = (pt.x - draggingCatRef.current.lastX) * 0.45;
      cat.vy = (pt.y - draggingCatRef.current.lastY) * 0.45;
      draggingCatRef.current.lastX = pt.x;
      draggingCatRef.current.lastY = pt.y;
    }
  };

  const handlePointerUp = () => {
    // Check if dragged food was dropped onto an Element Cat!
    if (draggingFoodRef.current) {
      const food = foodSimRef.current.find(
        (f) => f.dropId === draggingFoodRef.current!.dropId
      );
      if (food) {
        const hitCat = simRef.current.find(
          (c) => c.kind === 'element' && Math.hypot(c.x - food.x, c.y - food.y) <= 44
        );
        if (hitCat) {
          propsRef.current.onFeedCatWithFood(food.dropId, hitCat.key, hitCat.instanceId);
          for (let i = 0; i < 8; i++) {
            particlesRef.current.push({
              x: hitCat.x + (Math.random() - 0.5) * 20,
              y: hitCat.y - 16,
              vx: (Math.random() - 0.5) * 1.4,
              vy: -1.2 - Math.random() * 1.2,
              life: 36,
              maxLife: 36,
              color: '#F43F5E',
              size: 6,
              kind: 'heart'
            });
          }
        } else {
          // Persist new resting coordinates
          const fx = food.x;
          const fy = food.y;
          propsRef.current.onFoodDropsChange((prev) =>
            prev.map((item) => (item.dropId === food.dropId ? { ...item, x: fx, y: fy } : item))
          );
        }
      }
      draggingFoodRef.current = null;
    }
    draggingCatRef.current = null;
  };

  // Native HTML5 Drag-and-Drop directly from the Food Tray onto the Lab Canvas!
  const handleHtmlDragOver = (e: React.DragEvent<HTMLCanvasElement>) => {
    if (e.dataTransfer.types.includes('text/meo-food')) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
    }
  };

  const handleHtmlDrop = (e: React.DragEvent<HTMLCanvasElement>) => {
    const foodId = e.dataTransfer.getData('text/meo-food');
    if (!foodId || !onDropFoodFromTray) return;
    e.preventDefault();
    const pt = getCanvasPoint(e.clientX, e.clientY);
    const hitCat = simRef.current.find(
      (c) => c.kind === 'element' && Math.hypot(c.x - pt.x, c.y - pt.y) <= 48
    );
    onDropFoodFromTray(foodId, pt.x, pt.y, hitCat);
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
        onDragOver={handleHtmlDragOver}
        onDrop={handleHtmlDrop}
        className="block w-full cursor-grab active:cursor-grabbing touch-none"
      />
    </div>
  );
};
