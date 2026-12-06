import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Coins,
  Heart,
  Utensils
} from 'lucide-react';
import { DifficultyLevel, ElementCatDef, PurchasableAccessoryId } from '../types';
import { computePhysicalState } from '../utils/chemistry';
import { drawElementCatCanvas } from '../utils/drawCatCanvas';
import { soundFX } from '../utils/sound';

interface FoodHuntGameProps {
  cat: ElementCatDef;
  equippedAccessory: PurchasableAccessoryId | null;
  difficulty: DifficultyLevel;
  maxHearts: number;
  onWin: (bonusCoins: number, heartsLost: number) => void;
  onGameOver: () => void;
}

interface ObstacleRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface FoodItemOnMap {
  id: number;
  x: number;
  y: number;
  kind: 'fish' | 'milk' | 'heart';
}

interface NinoviumChaser {
  x: number;
  y: number;
  speed: number;
  phase: number;
}

const ARENA_W = 740;
const ARENA_H = 380;

const LAB_TABLES: ObstacleRect[] = [
  { x: 170, y: 105, w: 120, h: 42 },
  { x: 450, y: 105, w: 120, h: 42 },
  { x: 300, y: 235, w: 140, h: 44 }
];

function circleHitsRect(cx: number, cy: number, r: number, rect: ObstacleRect) {
  const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  return Math.hypot(cx - closestX, cy - closestY) < r;
}

function randomSafePoint(margin = 34, avoidX?: number, avoidY?: number): { x: number; y: number } {
  for (let tries = 0; tries < 40; tries++) {
    const x = margin + Math.random() * (ARENA_W - margin * 2);
    const y = margin + Math.random() * (ARENA_H - margin * 2);
    if (LAB_TABLES.some((t) => circleHitsRect(x, y, 26, t))) continue;
    if (avoidX !== undefined && avoidY !== undefined && Math.hypot(x - avoidX, y - avoidY) < 130) {
      continue;
    }
    return { x, y };
  }
  return { x: 80, y: 80 };
}

export const FoodHuntGame: React.FC<FoodHuntGameProps> = ({
  cat,
  equippedAccessory,
  difficulty,
  maxHearts,
  onWin,
  onGameOver
}) => {
  const targetFoods = difficulty === 'easy' ? 8 : difficulty === 'medium' ? 12 : 16;
  const [hearts, setHearts] = useState(maxHearts);
  const [collected, setCollected] = useState(0);
  const [coins, setCoins] = useState(0);
  const [alertText, setAlertText] = useState<string>(
    'Di chuyển bằng phím mũi tên / WASD hoặc kéo tay trên bản đồ để tìm thức ăn và né Ninovium!'
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const keysRef = useRef<Record<string, boolean>>({});
  const pointerTargetRef = useRef<{ x: number; y: number } | null>(null);

  const stateRef = useRef({
    px: 88,
    py: 190,
    facing: 1 as 1 | -1,
    walkPhase: 0,
    hearts: maxHearts,
    invulnUntil: 0,
    collected: 0,
    coins: 0,
    finished: false,
    seq: 1,
    foods: [] as FoodItemOnMap[],
    chasers: [] as NinoviumChaser[]
  });

  // Initialize foods & Ninovium chasers
  useEffect(() => {
    const s = stateRef.current;
    s.px = 88;
    s.py = 190;
    s.hearts = maxHearts;
    s.invulnUntil = 0;
    s.collected = 0;
    s.coins = 0;
    s.finished = false;

    const initialFoods: FoodItemOnMap[] = [];
    for (let i = 0; i < 3; i++) {
      const pt = randomSafePoint(36, s.px, s.py);
      initialFoods.push({
        id: s.seq++,
        x: pt.x,
        y: pt.y,
        kind: i % 2 === 0 ? 'fish' : 'milk'
      });
    }
    s.foods = initialFoods;

    if (difficulty === 'easy') {
      s.chasers = [{ x: ARENA_W - 85, y: 190, speed: 1.75, phase: 0 }];
    } else if (difficulty === 'medium') {
      s.chasers = [{ x: ARENA_W - 85, y: 190, speed: 2.38, phase: 0 }];
    } else {
      s.chasers = [
        { x: ARENA_W - 85, y: 80, speed: 2.55, phase: 0 },
        { x: ARENA_W - 85, y: ARENA_H - 80, speed: 2.15, phase: 2.5 }
      ];
    }
  }, [difficulty, maxHearts]);

  // Keyboard bindings
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(
          e.code
        )
      ) {
        e.preventDefault();
        keysRef.current[e.code] = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // Main 60 FPS Loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    const roomState = computePhysicalState(cat.meltingPoint, cat.boilingPoint, 25, 1);

    const drawNinovium = (
      ctx: CanvasRenderingContext2D,
      chaser: NinoviumChaser,
      now: number
    ) => {
      ctx.save();
      ctx.translate(chaser.x, chaser.y);

      // Glitchy fake-element violet aura
      ctx.fillStyle = 'rgba(126, 34, 206, 0.22)';
      ctx.beginPath();
      ctx.arc(0, 0, 29 + Math.sin(now * 0.01 + chaser.phase) * 2.5, 0, Math.PI * 2);
      ctx.fill();

      // Fake-element dark body + limbs + ears
      ctx.fillStyle = '#3B0764';
      ctx.strokeStyle = '#C084FC';
      ctx.lineWidth = 2;

      // Feet
      ctx.beginPath();
      ctx.roundRect(-10, 14, 7.5, 10, 3.5);
      ctx.roundRect(2.5, 14, 7.5, 10, 3.5);
      ctx.fill();
      ctx.stroke();

      // Torso
      ctx.beginPath();
      ctx.roundRect(-14, -1, 28, 19, 9);
      ctx.fill();
      ctx.stroke();

      // Head + pointy jagged ears
      ctx.beginPath();
      ctx.moveTo(-16, -12);
      ctx.lineTo(-19, -28);
      ctx.lineTo(-6, -20);
      ctx.lineTo(0, -23);
      ctx.lineTo(6, -20);
      ctx.lineTo(19, -28);
      ctx.lineTo(16, -12);
      ctx.quadraticCurveTo(20, -4, 15, 4);
      ctx.quadraticCurveTo(0, 8, -15, 4);
      ctx.quadraticCurveTo(-20, -4, -16, -12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Glowing crimson mischievous eyes (bean eyes, no mouth)
      ctx.fillStyle = '#F43F5E';
      ctx.beginPath();
      ctx.ellipse(-7, -8, 2.8, 4, 0, 0, Math.PI * 2);
      ctx.ellipse(7, -8, 2.8, 4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Angry brows
      ctx.strokeStyle = '#FDE047';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-12, -14);
      ctx.lineTo(-4, -11);
      ctx.moveTo(12, -14);
      ctx.lineTo(4, -11);
      ctx.stroke();

      // Fake element label above head
      ctx.fillStyle = '#581C87';
      ctx.font = '700 10px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Ninovium', 0, -34);

      ctx.restore();
    };

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 16.67, 2);
      lastTime = now;

      const s = stateRef.current;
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

      if (!s.finished) {
        // 1. Player Movement (Keyboard or Pointer)
        let dx = 0;
        let dy = 0;
        const k = keysRef.current;
        if (k.ArrowLeft || k.KeyA) dx -= 1;
        if (k.ArrowRight || k.KeyD) dx += 1;
        if (k.ArrowUp || k.KeyW) dy -= 1;
        if (k.ArrowDown || k.KeyS) dy += 1;

        if (dx === 0 && dy === 0 && pointerTargetRef.current) {
          const pdx = pointerTargetRef.current.x - s.px;
          const pdy = pointerTargetRef.current.y - s.py;
          if (Math.hypot(pdx, pdy) > 8) {
            dx = pdx;
            dy = pdy;
          }
        }

        const pSpeed = 3.65;
        const mag = Math.hypot(dx, dy);
        if (mag > 0.01) {
          const nx = (dx / mag) * pSpeed * dt;
          const ny = (dy / mag) * pSpeed * dt;

          const tryX = Math.max(26, Math.min(ARENA_W - 26, s.px + nx));
          if (!LAB_TABLES.some((t) => circleHitsRect(tryX, s.py, 20, t))) {
            s.px = tryX;
          }
          const tryY = Math.max(30, Math.min(ARENA_H - 28, s.py + ny));
          if (!LAB_TABLES.some((t) => circleHitsRect(s.px, tryY, 20, t))) {
            s.py = tryY;
          }
          if (Math.abs(nx) > 0.1) s.facing = nx >= 0 ? 1 : -1;
          s.walkPhase += 0.22 * dt;
        }

        // 2. Ninovium Chasers AI
        for (const ch of s.chasers) {
          const cdx = s.px - ch.x;
          const cdy = s.py - ch.y;
          const dist = Math.hypot(cdx, cdy) || 1;
          const vx = (cdx / dist) * ch.speed * dt;
          const vy = (cdy / dist) * ch.speed * dt;

          let movedX = false;
          let movedY = false;
          const nextX = Math.max(26, Math.min(ARENA_W - 26, ch.x + vx));
          if (!LAB_TABLES.some((t) => circleHitsRect(nextX, ch.y, 19, t))) {
            ch.x = nextX;
            movedX = true;
          }
          const nextY = Math.max(28, Math.min(ARENA_H - 28, ch.y + vy));
          if (!LAB_TABLES.some((t) => circleHitsRect(ch.x, nextY, 19, t))) {
            ch.y = nextY;
            movedY = true;
          }
          // Slide around table corners cleanly if blocked
          if (!movedX) {
            ch.y += (cdy >= 0 ? 1 : -1) * ch.speed * 0.7 * dt;
          }
          if (!movedY) {
            ch.x += (cdx >= 0 ? 1 : -1) * ch.speed * 0.7 * dt;
          }

          // Catch check!
          if (Math.hypot(s.px - ch.x, s.py - ch.y) < 34 && now > s.invulnUntil) {
            s.hearts = Math.max(0, s.hearts - 1);
            s.invulnUntil = now + 1500;
            setHearts(s.hearts);
            soundFX.playHurt();
            setAlertText('Bị Ninovium (nguyên tố giả) bắt trúng! (-1 mạng)');

            // Push chaser slightly back for fair recovery
            ch.x = Math.max(30, Math.min(ARENA_W - 30, ch.x - (cdx / dist) * 55));
            ch.y = Math.max(30, Math.min(ARENA_H - 30, ch.y - (cdy / dist) * 55));

            if (s.hearts <= 0) {
              s.finished = true;
              onGameOver();
              return;
            }
          }
        }

        // 3. Collect Foods & Hearts
        for (let i = 0; i < s.foods.length; i++) {
          const f = s.foods[i];
          if (Math.hypot(s.px - f.x, s.py - f.y) < 30) {
            soundFX.playCoin();
            if (f.kind === 'heart') {
              if (s.hearts < maxHearts) {
                s.hearts += 1;
                setHearts(s.hearts);
                setAlertText('Nhặt được Trái tim! Hồi +1 mạng');
              }
            } else {
              s.collected += 1;
              s.coins += difficulty === 'hard' ? 4 : 3;
              setCollected(s.collected);
              setCoins(s.coins);
              setAlertText(`Đã tìm thấy ${s.collected}/${targetFoods} món thức ăn!`);

              if (s.collected >= targetFoods) {
                s.finished = true;
                onWin(s.coins, maxHearts - s.hearts);
                return;
              }
            }

            // Respawn new food item away from player
            const pt = randomSafePoint(36, s.px, s.py);
            const spawnHeart = s.hearts < maxHearts && Math.random() < 0.25;
            s.foods[i] = {
              id: s.seq++,
              x: pt.x,
              y: pt.y,
              kind: spawnHeart ? 'heart' : Math.random() < 0.5 ? 'fish' : 'milk'
            };
          }
        }
      }

      // === RENDER ARENA ===
      ctx.clearRect(0, 0, ARENA_W, ARENA_H);

      // Laboratory tile floor
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(0, 0, ARENA_W, ARENA_H);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
      ctx.lineWidth = 1;
      for (let gx = 40; gx < ARENA_W; gx += 40) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, ARENA_H);
        ctx.stroke();
      }
      for (let gy = 40; gy < ARENA_H; gy += 40) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(ARENA_W, gy);
        ctx.stroke();
      }

      // Lab Tables (Obstacles)
      for (const t of LAB_TABLES) {
        ctx.fillStyle = '#CBD5E1';
        ctx.strokeStyle = '#64748B';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(t.x, t.y, t.w, t.h, 8);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#475569';
        ctx.font = '600 10.5px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Bàn thí nghiệm', t.x + t.w / 2, t.y + t.h / 2);
      }

      // Draw Foods & Hearts on map
      for (const f of s.foods) {
        const fy = f.y + Math.sin(now * 0.007 + f.id) * 3;
        ctx.save();
        ctx.translate(f.x, fy);
        if (f.kind === 'heart') {
          ctx.fillStyle = '#EF4444';
          ctx.beginPath();
          ctx.moveTo(0, 8);
          ctx.bezierCurveTo(-11, -2, -6, -11, 0, -4);
          ctx.bezierCurveTo(6, -11, 11, -2, 0, 8);
          ctx.fill();
        } else {
          // Glow plate
          ctx.fillStyle = 'rgba(245, 158, 11, 0.16)';
          ctx.beginPath();
          ctx.arc(0, 0, 16, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = f.kind === 'fish' ? '#F59E0B' : '#38BDF8';
          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 1.4;
          if (f.kind === 'fish') {
            ctx.beginPath();
            ctx.ellipse(-2, 0, 9, 5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(6, 0);
            ctx.lineTo(12, -4);
            ctx.lineTo(12, 4);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          } else {
            ctx.beginPath();
            ctx.roundRect(-5, -9, 10, 16, 3);
            ctx.fill();
            ctx.stroke();
          }
        }
        ctx.restore();
      }

      // Draw Player Cat
      const isInvulnBlink = now < s.invulnUntil && Math.floor(now / 80) % 2 === 0;
      if (!isInvulnBlink) {
        drawElementCatCanvas(ctx, {
          x: s.px,
          y: s.py,
          scale: 0.78,
          color: cat.color,
          secondaryColor: cat.secondaryColor,
          bellyColor: cat.bellyColor,
          hasEyelashes: cat.hasEyelashes,
          innateAccessory: cat.innateAccessory,
          equippedAccessory,
          isCarbonSplit: !!cat.isCarbonSplit,
          heightScale: cat.heightScale ?? 1,
          physicalState: roomState,
          emotion: s.hearts < maxHearts ? 'scared' : 'happy',
          facing: s.facing,
          walkPhase: s.walkPhase,
          now
        });
      }

      // Draw Ninovium Chasers
      for (const ch of s.chasers) {
        drawNinovium(ctx, ch, now);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [cat, difficulty, equippedAccessory, maxHearts, onGameOver, onWin, targetFoods]);

  const setKeyHeld = (code: string, held: boolean) => {
    keysRef.current[code] = held;
  };

  const handleCanvasPointer = (e: React.PointerEvent<HTMLCanvasElement>, active: boolean) => {
    if (!active) {
      pointerTargetRef.current = null;
      return;
    }
    const rect = canvasRef.current!.getBoundingClientRect();
    const scaleX = ARENA_W / rect.width;
    const scaleY = ARENA_H / rect.height;
    pointerTargetRef.current = {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    };
  };

  return (
    <div className="p-6 space-y-4">
      {/* HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-600">Mạng:</span>
          <div className="flex items-center gap-1">
            {Array.from({ length: maxHearts }).map((_, idx) => (
              <Heart
                key={idx}
                className={`h-5 w-5 ${
                  idx < hearts ? 'fill-rose-500 text-rose-600' : 'fill-slate-200 text-slate-300'
                }`}
              />
            ))}
          </div>
          <span className="font-mono-num text-xs font-semibold text-slate-700 ml-1">
            {hearts}/{maxHearts}
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold text-sky-800 font-mono-num">
          <Utensils className="h-4 w-4 text-sky-600" />
          Thức ăn: {collected}/{targetFoods}
        </div>

        <div className="flex items-center gap-1.5 text-sm font-semibold text-amber-700 font-mono-num">
          <Coins className="h-4 w-4 text-amber-500" />
          +{coins} xu
        </div>
      </div>

      <div className="text-xs font-medium text-slate-600 px-1 flex items-center justify-between">
        <span>{alertText}</span>
        <span className="text-purple-800 font-semibold hidden sm:inline">
          Cấp độ: {difficulty === 'easy' ? 'Dễ' : difficulty === 'medium' ? 'Trung bình' : 'Khó'}
        </span>
      </div>

      {/* Arena Canvas */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <canvas
          ref={canvasRef}
          width={ARENA_W}
          height={ARENA_H}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            handleCanvasPointer(e, true);
          }}
          onPointerMove={(e) => {
            if (pointerTargetRef.current) handleCanvasPointer(e, true);
          }}
          onPointerUp={(e) => handleCanvasPointer(e, false)}
          onPointerCancel={(e) => handleCanvasPointer(e, false)}
          className="block w-full h-auto touch-none cursor-crosshair"
        />
      </div>

      {/* Touch / Click D-pad for easy movement */}
      <div className="flex items-center justify-center gap-2 pt-1 select-none">
        <button
          type="button"
          onPointerDown={() => setKeyHeld('ArrowLeft', true)}
          onPointerUp={() => setKeyHeld('ArrowLeft', false)}
          onPointerLeave={() => setKeyHeld('ArrowLeft', false)}
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 active:scale-95"
          aria-label="Sang trái"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            onPointerDown={() => setKeyHeld('ArrowUp', true)}
            onPointerUp={() => setKeyHeld('ArrowUp', false)}
            onPointerLeave={() => setKeyHeld('ArrowUp', false)}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 active:scale-95"
            aria-label="Lên trên"
          >
            <ArrowUp className="h-5 w-5" />
          </button>
          <button
            type="button"
            onPointerDown={() => setKeyHeld('ArrowDown', true)}
            onPointerUp={() => setKeyHeld('ArrowDown', false)}
            onPointerLeave={() => setKeyHeld('ArrowDown', false)}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 active:scale-95"
            aria-label="Xuống dưới"
          >
            <ArrowDown className="h-5 w-5" />
          </button>
        </div>
        <button
          type="button"
          onPointerDown={() => setKeyHeld('ArrowRight', true)}
          onPointerUp={() => setKeyHeld('ArrowRight', false)}
          onPointerLeave={() => setKeyHeld('ArrowRight', false)}
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 active:scale-95"
          aria-label="Sang phải"
        >
          <ArrowRight className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
};
