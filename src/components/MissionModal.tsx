import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Award,
  BookOpen,
  CheckCircle2,
  Coins,
  Heart,
  Play,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  X,
  XCircle
} from 'lucide-react';
import { ELEMENT_MAP, RARITY_INFO } from '../data/elements';
import { QUIZ_QUESTIONS } from '../data/quizzes';
import { CatCareState, ElementCatDef, QuizQuestion } from '../types';
import { rollElementReward } from '../utils/chemistry';
import { soundFX } from '../utils/sound';
import { CatAvatarSvg } from './CatAvatarSvg';

export type MissionMode = 'combined' | 'runner' | 'quiz';

export interface MissionCompletePayload {
  catSymbol: string;
  mode: MissionMode;
  coinsEarned: number;
  heartsLost: number;
  hungerCost: number;
  quizTotal: number;
  quizCorrect: number;
  rewardElement: ElementCatDef | null;
  isNewElement: boolean;
}

interface MissionModalProps {
  unlockedElements: string[];
  catCare: Record<string, CatCareState>;
  onClose: () => void;
  onComplete: (payload: MissionCompletePayload) => void;
  onOpenCare: () => void;
}

type RunnerObstacleKind = 'beaker' | 'lamp' | 'rack' | 'shelf' | 'water' | 'acid';

interface RunnerObstacle {
  id: number;
  kind: RunnerObstacleKind;
  x: number;
  width: number;
  height: number;
  yOffset: number; // distance above ground
  resolved: boolean;
}

interface RunnerPickup {
  id: number;
  kind: 'heart' | 'coin';
  x: number;
  y: number;
  collected: boolean;
}

interface RunnerNotice {
  text: string;
  tone: 'safe' | 'danger' | 'coin';
  until: number;
}

function pickRandomQuestions(count: number): QuizQuestion[] {
  const copy = [...QUIZ_QUESTIONS];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

export const MissionModal: React.FC<MissionModalProps> = ({
  unlockedElements,
  catCare,
  onClose,
  onComplete,
  onOpenCare
}) => {
  const healthyUnlocked = useMemo(
    () => unlockedElements.filter((sym) => (catCare[sym]?.injury ?? 0) === 0),
    [unlockedElements, catCare]
  );

  const [selectedSymbol, setSelectedSymbol] = useState<string>(
    healthyUnlocked[0] ?? unlockedElements[0] ?? 'H'
  );
  const [missionMode, setMissionMode] = useState<MissionMode>('combined');
  const [stage, setStage] = useState<
    'setup' | 'running' | 'checkpoint_quiz' | 'pure_quiz' | 'gameover' | 'victory'
  >('setup');

  // Quiz state (used for both pure quiz and runner checkpoints)
  const [quizPool, setQuizPool] = useState<QuizQuestion[]>([]);
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [quizStats, setQuizStats] = useState({ total: 0, correct: 0 });

  // Runner HUD state
  const activeCat = ELEMENT_MAP[selectedSymbol] ?? ELEMENT_MAP['H'];
  const maxHearts = 3 + activeCat.bonusHearts;
  const [hearts, setHearts] = useState(maxHearts);
  const [progressPct, setProgressPct] = useState(0);
  const [runCoins, setRunCoins] = useState(0);
  const [notice, setNotice] = useState<RunnerNotice | null>(null);
  const [victoryResult, setVictoryResult] = useState<MissionCompletePayload | null>(null);

  // Runner engine refs
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const runnerRef = useRef({
    y: 0, // height above ground
    vy: 0,
    ducking: false,
    invulnUntil: 0,
    distance: 0,
    goalDistance: 2800,
    speed: 4.9,
    hearts: 3,
    maxHearts: 3,
    coins: 0,
    nextObstacleX: 520,
    obstacleSeq: 1,
    obstacles: [] as RunnerObstacle[],
    pickups: [] as RunnerPickup[],
    checkpointsTriggered: [false, false],
    pausedForQuiz: false,
    finished: false,
    runPhase: 0
  });

  const finishMission = useCallback(
    (finalCoins: number, heartsLost: number, qTotal: number, qCorrect: number) => {
      const earnedBase =
        missionMode === 'combined' ? 35 : missionMode === 'runner' ? 28 : 20;
      const totalCoins = earnedBase + finalCoins + qCorrect * 8;
      // Chance to receive a new element cat (guaranteed in combined/runner, 65% in pure quiz if ≥ 3 correct)
      const grantElement =
        missionMode !== 'quiz' || qCorrect >= 3;
      const drop = grantElement ? rollElementReward(unlockedElements) : null;

      const payload: MissionCompletePayload = {
        catSymbol: activeCat.symbol,
        mode: missionMode,
        coinsEarned: totalCoins + (drop && !drop.isNew ? 15 : 0),
        heartsLost,
        hungerCost: missionMode === 'quiz' ? 8 : 26,
        quizTotal: qTotal,
        quizCorrect: qCorrect,
        rewardElement: drop ? drop.element : null,
        isNewElement: drop ? drop.isNew : false
      };
      soundFX.playSuccess();
      setVictoryResult(payload);
      setStage('victory');
      onComplete(payload);
    },
    [activeCat.symbol, missionMode, onComplete, unlockedElements]
  );

  const startMission = () => {
    const care = catCare[selectedSymbol];
    if (missionMode !== 'quiz' && (care?.injury ?? 0) > 0) {
      return;
    }

    setQuizStats({ total: 0, correct: 0 });
    setSelectedOption(null);
    setVictoryResult(null);

    if (missionMode === 'quiz') {
      setQuizPool(pickRandomQuestions(5));
      setQuizIndex(0);
      setStage('pure_quiz');
      return;
    }

    const totalHearts = 3 + activeCat.bonusHearts;
    setHearts(totalHearts);
    setProgressPct(0);
    setRunCoins(0);
    setNotice(null);
    setQuizPool(pickRandomQuestions(2));
    setQuizIndex(0);

    runnerRef.current = {
      y: 0,
      vy: 0,
      ducking: false,
      invulnUntil: 0,
      distance: 0,
      goalDistance: missionMode === 'combined' ? 2900 : 2500,
      speed: 5.0,
      hearts: totalHearts,
      maxHearts: totalHearts,
      coins: 0,
      nextObstacleX: 480,
      obstacleSeq: 1,
      obstacles: [],
      pickups: [],
      checkpointsTriggered: [false, false],
      pausedForQuiz: false,
      finished: false,
      runPhase: 0
    };
    setStage('running');
  };

  // Controls: Jump & Duck
  const triggerJump = useCallback(() => {
    const r = runnerRef.current;
    if (stage !== 'running' || r.pausedForQuiz || r.finished) return;
    if (r.y <= 2) {
      r.vy = 13.4;
      r.ducking = false;
      soundFX.playJump();
    }
  }, [stage]);

  const setDucking = useCallback(
    (val: boolean) => {
      if (stage !== 'running') return;
      runnerRef.current.ducking = val;
    },
    [stage]
  );

  // Keyboard bindings during obstacle runner
  useEffect(() => {
    if (stage !== 'running') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        triggerJump();
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        setDucking(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        setDucking(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [stage, triggerJump, setDucking]);

  // 2D Runner Game Loop
  useEffect(() => {
    if (stage !== 'running') return;
    let rafId = 0;
    let lastTime = performance.now();

    const width = 760;
    const height = 320;
    const groundY = 266;
    const catX = 118;

    const spawnObstacle = (r: typeof runnerRef.current) => {
      const kinds: RunnerObstacleKind[] = [
        'beaker',
        'lamp',
        'rack',
        'shelf',
        'water',
        'acid'
      ];
      const kind = kinds[Math.floor(Math.random() * kinds.length)];
      let obW = 36;
      let obH = 44;
      let yOffset = 0;

      if (kind === 'beaker') {
        obW = 34;
        obH = 44;
      } else if (kind === 'lamp') {
        obW = 34;
        obH = 46;
      } else if (kind === 'rack') {
        obW = 48;
        obH = 42;
      } else if (kind === 'shelf') {
        obW = 74;
        obH = 34;
        yOffset = 46; // hanging high obstacle -> duck under!
      } else if (kind === 'water' || kind === 'acid') {
        obW = 78;
        obH = 14;
        yOffset = 0;
      }

      r.obstacles.push({
        id: r.obstacleSeq++,
        kind,
        x: width + 40,
        width: obW,
        height: obH,
        yOffset,
        resolved: false
      });

      // Spawn a heart or coin pickup nearby
      if (Math.random() < 0.72) {
        const wantHeart = r.hearts < r.maxHearts && Math.random() < 0.42;
        r.pickups.push({
          id: r.obstacleSeq++,
          kind: wantHeart ? 'heart' : 'coin',
          x: width + 40 + obW / 2 + (Math.random() < 0.5 ? 0 : 95),
          y: kind === 'shelf' ? 20 : 92,
          collected: false
        });
      }
    };

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 16.67, 2);
      lastTime = now;

      const r = runnerRef.current;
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

      if (!r.pausedForQuiz && !r.finished) {
        // Physics
        r.speed = Math.min(7.2, 5.0 + (r.distance / r.goalDistance) * 1.9);
        r.distance += r.speed * dt;
        r.runPhase += 0.24 * dt;

        // Gravity & Jump
        r.y += r.vy * dt;
        if (r.y > 0) {
          r.vy -= 0.72 * dt;
        }
        if (r.y <= 0) {
          r.y = 0;
          r.vy = 0;
        }

        // Spawn obstacles with fair spacing
        r.nextObstacleX -= r.speed * dt;
        if (r.nextObstacleX <= 0 && r.distance < r.goalDistance - 260) {
          spawnObstacle(r);
          r.nextObstacleX = 250 + Math.random() * 165;
        }

        // Cat hitbox
        const catHeight = r.ducking && r.y < 5 ? 30 : 50;
        const catWidth = 40;
        const catLeft = catX - catWidth / 2;
        const catRight = catX + catWidth / 2;
        const catBottom = groundY - r.y;
        const catTop = catBottom - catHeight;

        // Update Obstacles & Chemistry Collision
        for (const ob of r.obstacles) {
          ob.x -= r.speed * dt;
          if (ob.resolved) continue;

          const obLeft = ob.x + 4;
          const obRight = ob.x + ob.width - 4;
          const obBottom = groundY - ob.yOffset;
          const obTop = obBottom - ob.height;

          const overlaps =
            catRight > obLeft &&
            catLeft < obRight &&
            catBottom > obTop + 3 &&
            catTop < obBottom - 3;

          if (overlaps) {
            ob.resolved = true;

            // Chemistry puddle rules!
            if (ob.kind === 'water') {
              if (activeCat.waterHazard === 'safe') {
                r.coins += 3;
                setRunCoins(r.coins);
                soundFX.playCoin();
                setNotice({
                  text: `An toàn! ${activeCat.symbol} không phản ứng mạnh với nước (+3 xu)`,
                  tone: 'safe',
                  until: now + 2200
                });
                continue;
              } else {
                // Dangerous water reaction for alkali / reactive metals!
                if (now > r.invulnUntil) {
                  r.hearts = Math.max(0, r.hearts - 1);
                  r.invulnUntil = now + 1200;
                  setHearts(r.hearts);
                  soundFX.playHurt();
                  setNotice({
                    text: `Nguy hiểm! ${activeCat.nameVi} (${activeCat.symbol}) phản ứng mạnh với nước! (-1 tim)`,
                    tone: 'danger',
                    until: now + 2500
                  });
                }
              }
            } else if (ob.kind === 'acid') {
              if (activeCat.acidHazard === 'safe') {
                r.coins += 4;
                setRunCoins(r.coins);
                soundFX.playCoin();
                setNotice({
                  text: `Bền vững! ${activeCat.symbol} không tan trong axit loãng (+4 xu)`,
                  tone: 'safe',
                  until: now + 2200
                });
                continue;
              } else {
                if (now > r.invulnUntil) {
                  r.hearts = Math.max(0, r.hearts - 1);
                  r.invulnUntil = now + 1200;
                  setHearts(r.hearts);
                  soundFX.playHurt();
                  setNotice({
                    text: `Xèo xèo! ${activeCat.nameVi} (${activeCat.symbol}) bị ăn mòn bởi axit loãng! (-1 tim)`,
                    tone: 'danger',
                    until: now + 2500
                  });
                }
              }
            } else {
              // Physical lab obstacle (beaker, alcohol lamp, rack, hanging shelf)
              if (now > r.invulnUntil) {
                r.hearts = Math.max(0, r.hearts - 1);
                r.invulnUntil = now + 1200;
                setHearts(r.hearts);
                soundFX.playHurt();
                setNotice({
                  text:
                    ob.kind === 'shelf'
                      ? 'Cộc đầu vào kệ hóa chất! Nhớ bấm Cúi trượt (-1 tim)'
                      : 'Va phải dụng cụ thí nghiệm! (-1 tim)',
                  tone: 'danger',
                  until: now + 2000
                });
              }
            }

            if (r.hearts <= 0) {
              r.finished = true;
              setStage('gameover');
              return;
            }
          }
        }
        r.obstacles = r.obstacles.filter((o) => o.x + o.width > -40);

        // Update Pickups (Hearts & Coins)
        for (const p of r.pickups) {
          p.x -= r.speed * dt;
          if (p.collected) continue;
          const py = groundY - p.y - 14;
          if (Math.hypot(p.x - catX, py - (catTop + catHeight / 2)) < 34) {
            p.collected = true;
            if (p.kind === 'heart') {
              if (r.hearts < r.maxHearts) {
                r.hearts += 1;
                setHearts(r.hearts);
                setNotice({
                  text: 'Nhặt được Trái tim! Hồi +1 mạng',
                  tone: 'safe',
                  until: now + 1800
                });
              } else {
                r.coins += 5;
                setRunCoins(r.coins);
                setNotice({
                  text: 'Đầy mạng! Quy đổi Trái tim thành +5 xu',
                  tone: 'coin',
                  until: now + 1800
                });
              }
              soundFX.playCoin();
            } else {
              r.coins += 4;
              setRunCoins(r.coins);
              soundFX.playCoin();
            }
          }
        }
        r.pickups = r.pickups.filter((p) => !p.collected && p.x > -30);

        const pct = Math.min(100, Math.round((r.distance / r.goalDistance) * 100));
        setProgressPct(pct);

        // Checkpoint quizzes in Combined Mode at 40% and 78%
        if (missionMode === 'combined') {
          if (pct >= 40 && !r.checkpointsTriggered[0]) {
            r.checkpointsTriggered[0] = true;
            r.pausedForQuiz = true;
            setQuizIndex(0);
            setSelectedOption(null);
            setStage('checkpoint_quiz');
            return;
          }
          if (pct >= 78 && !r.checkpointsTriggered[1]) {
            r.checkpointsTriggered[1] = true;
            r.pausedForQuiz = true;
            setQuizIndex(1);
            setSelectedOption(null);
            setStage('checkpoint_quiz');
            return;
          }
        }

        // Goal reached!
        if (r.distance >= r.goalDistance) {
          r.finished = true;
          finishMission(
            r.coins,
            r.maxHearts - r.hearts,
            quizStats.total,
            quizStats.correct
          );
          return;
        }
      }

      // === RENDER 2D LAB CORRIDOR ===
      ctx.clearRect(0, 0, width, height);

      // Background Lab wall
      const bgGrad = ctx.createLinearGradient(0, 0, 0, groundY);
      bgGrad.addColorStop(0, '#F8FAFC');
      bgGrad.addColorStop(1, '#E2E8F0');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, groundY);

      // Parallax laboratory wall tiles & distant shelves
      const tileOffset = (r.distance * 0.4) % 80;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 1;
      for (let x = -tileOffset; x < width; x += 80) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, groundY);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(0, 95);
      ctx.lineTo(width, 95);
      ctx.moveTo(0, 180);
      ctx.lineTo(width, 180);
      ctx.stroke();

      // Lab bench track
      ctx.fillStyle = '#CBD5E1';
      ctx.fillRect(0, groundY, width, height - groundY);
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(0, groundY, width, 4);

      // Goal finish line when near end
      const goalScreenX = catX + (r.goalDistance - r.distance);
      if (goalScreenX < width + 40) {
        ctx.fillStyle = '#0284C7';
        ctx.fillRect(goalScreenX, groundY - 120, 6, 120);
        ctx.fillStyle = '#0EA5E9';
        ctx.beginPath();
        ctx.roundRect(goalScreenX + 6, groundY - 120, 56, 26, 4);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
        ctx.fillText('ĐÍCH!', goalScreenX + 18, groundY - 103);
      }

      // Draw Obstacles
      for (const ob of r.obstacles) {
        const obBottom = groundY - ob.yOffset;
        const obTop = obBottom - ob.height;

        if (ob.kind === 'water') {
          ctx.fillStyle = '#38BDF8';
          ctx.beginPath();
          ctx.ellipse(ob.x + ob.width / 2, groundY + 1, ob.width / 2, 8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#E0F2FE';
          ctx.beginPath();
          ctx.ellipse(ob.x + ob.width / 2 - 8, groundY - 1, ob.width / 4, 3, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#0369A1';
          ctx.font = '700 10.5px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('Vũng nước', ob.x + ob.width / 2, groundY + 22);
        } else if (ob.kind === 'acid') {
          ctx.fillStyle = '#84CC16';
          ctx.beginPath();
          ctx.ellipse(ob.x + ob.width / 2, groundY + 1, ob.width / 2, 8.5, 0, 0, Math.PI * 2);
          ctx.fill();
          // Fizzy acid bubbles
          ctx.strokeStyle = '#4D7C0F';
          ctx.lineWidth = 1.4;
          const bOff = (now * 0.03) % 10;
          ctx.beginPath();
          ctx.arc(ob.x + 22, groundY - 4 - bOff, 2.5, 0, Math.PI * 2);
          ctx.arc(ob.x + 52, groundY - 2 - ((bOff + 5) % 10), 2, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#3F6212';
          ctx.font = '700 10.5px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('Axit loãng', ob.x + ob.width / 2, groundY + 22);
        } else if (ob.kind === 'beaker') {
          // Glass Beaker
          ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
          ctx.strokeStyle = '#0284C7';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(ob.x, obTop, ob.width, ob.height, 4);
          ctx.fill();
          ctx.stroke();
          // Liquid inside beaker
          ctx.fillStyle = '#38BDF8';
          ctx.fillRect(ob.x + 3, obTop + ob.height * 0.45, ob.width - 6, ob.height * 0.52);
          ctx.fillStyle = '#334155';
          ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('Cốc TT', ob.x + ob.width / 2, groundY + 20);
        } else if (ob.kind === 'lamp') {
          // Alcohol lamp with flame
          ctx.fillStyle = '#F8FAFC';
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(ob.x + 3, obTop + 16, ob.width - 6, ob.height - 16, 8);
          ctx.fill();
          ctx.stroke();
          // Flame
          ctx.fillStyle = '#F97316';
          ctx.beginPath();
          ctx.ellipse(
            ob.x + ob.width / 2,
            obTop + 9,
            6,
            9 + Math.sin(now * 0.02) * 1.5,
            0,
            0,
            Math.PI * 2
          );
          ctx.fill();
          ctx.fillStyle = '#FDE047';
          ctx.beginPath();
          ctx.ellipse(ob.x + ob.width / 2, obTop + 11, 3, 5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#334155';
          ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('Đèn cồn', ob.x + ob.width / 2, groundY + 20);
        } else if (ob.kind === 'rack') {
          // Test tube rack
          ctx.fillStyle = '#B45309';
          ctx.fillRect(ob.x, obBottom - 8, ob.width, 8);
          ctx.fillRect(ob.x + 4, obTop + 10, ob.width - 8, 5);
          for (let t = 0; t < 3; t++) {
            ctx.fillStyle = t === 1 ? '#FB7185' : '#38BDF8';
            ctx.strokeStyle = '#475569';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.roundRect(ob.x + 8 + t * 13, obTop, 8, ob.height - 6, 4);
            ctx.fill();
            ctx.stroke();
          }
          ctx.fillStyle = '#334155';
          ctx.font = '600 10px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('Giá ống', ob.x + ob.width / 2, groundY + 20);
        } else if (ob.kind === 'shelf') {
          // Hanging shelf (duck under!)
          ctx.fillStyle = '#475569';
          ctx.fillRect(ob.x + 12, 0, 3, obTop);
          ctx.fillRect(ob.x + ob.width - 15, 0, 3, obTop);
          ctx.fillStyle = '#334155';
          ctx.beginPath();
          ctx.roundRect(ob.x, obTop, ob.width, ob.height, 6);
          ctx.fill();
          ctx.fillStyle = '#F8FAFC';
          ctx.font = '700 11px "Plus Jakarta Sans", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('CÚI XUỐNG!', ob.x + ob.width / 2, obTop + 21);
        }
      }

      // Draw Pickups
      for (const p of r.pickups) {
        const py = groundY - p.y - 14 + Math.sin(now * 0.008 + p.id) * 4;
        if (p.kind === 'heart') {
          ctx.save();
          ctx.translate(p.x, py);
          ctx.fillStyle = '#EF4444';
          ctx.beginPath();
          ctx.moveTo(0, 8);
          ctx.bezierCurveTo(-12, -2, -7, -12, 0, -4);
          ctx.bezierCurveTo(7, -12, 12, -2, 0, 8);
          ctx.fill();
          ctx.restore();
        } else {
          ctx.fillStyle = '#F59E0B';
          ctx.strokeStyle = '#B45309';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(p.x, py, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 10px "IBM Plex Mono", monospace';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('Xu', p.x, py + 0.5);
        }
      }

      // Draw Running Element Cat (with visible chemical scorch / oxidation change when damaged!)
      const damageLevel = r.maxHearts - r.hearts;
      const isInvulnBlink = now < r.invulnUntil && Math.floor(now / 80) % 2 === 0;
      if (!isInvulnBlink) {
        ctx.save();
        const duckScaleY = r.ducking && r.y < 5 ? 0.62 : 1;
        const duckScaleX = r.ducking && r.y < 5 ? 1.2 : 1;
        const bounce = r.y === 0 ? Math.abs(Math.sin(r.runPhase)) * 4 : 0;

        ctx.translate(catX, groundY - r.y - 24 * duckScaleY - bounce);
        ctx.scale(duckScaleX, duckScaleY);

        // Tail
        ctx.strokeStyle = activeCat.secondaryColor;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-18, 10);
        ctx.quadraticCurveTo(-32, 4 + Math.sin(r.runPhase) * 6, -28, -8);
        ctx.stroke();

        // Body
        ctx.fillStyle = activeCat.color;
        ctx.strokeStyle = activeCat.secondaryColor;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(-17, -10);
        ctx.lineTo(-19, -26);
        ctx.lineTo(-6, -18);
        ctx.quadraticCurveTo(0, -21, 6, -18);
        ctx.lineTo(19, -26);
        ctx.lineTo(17, -10);
        ctx.quadraticCurveTo(24, 2, 22, 14);
        ctx.quadraticCurveTo(20, 24, 0, 24);
        ctx.quadraticCurveTo(-20, 24, -22, 14);
        ctx.quadraticCurveTo(-24, 2, -17, -10);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Chemical oxidation / scorch visual change when losing hearts!
        if (damageLevel >= 1) {
          ctx.fillStyle = 'rgba(120, 53, 15, 0.35)';
          ctx.beginPath();
          ctx.ellipse(-10, -4, 7, 5, 0.3, 0, Math.PI * 2);
          ctx.fill();
          // Small plaster bandage
          ctx.save();
          ctx.translate(10, -14);
          ctx.rotate(0.35);
          ctx.fillStyle = '#FEF3C7';
          ctx.strokeStyle = '#D97706';
          ctx.lineWidth = 1;
          ctx.fillRect(-6, -2.5, 12, 5);
          ctx.strokeRect(-6, -2.5, 12, 5);
          ctx.restore();
        }
        if (damageLevel >= 2) {
          ctx.fillStyle = 'rgba(30, 41, 59, 0.32)';
          ctx.beginPath();
          ctx.ellipse(11, 5, 8, 6, -0.2, 0, Math.PI * 2);
          ctx.fill();
        }

        // Belly symbol
        ctx.fillStyle = activeCat.bellyColor;
        ctx.beginPath();
        ctx.ellipse(2, 12, 13, 8.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0F172A';
        ctx.font = '700 12px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(activeCat.symbol, 2, 12.5);

        // Determined eyes
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.arc(-5, -4, 2.5, 0, Math.PI * 2);
        ctx.arc(9, -4, 2.5, 0, Math.PI * 2);
        ctx.fill();

        // Cute fangs if applicable
        if (activeCat.hasFangs) {
          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(-2, 2);
          ctx.quadraticCurveTo(3, 5, 8, 2);
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.moveTo(-0.5, 2.8);
          ctx.lineTo(1.5, 3);
          ctx.lineTo(0.5, 5.8);
          ctx.fill();
          ctx.beginPath();
          ctx.moveTo(6.5, 2.8);
          ctx.lineTo(4.5, 3);
          ctx.lineTo(5.5, 5.8);
          ctx.fill();
        }

        ctx.restore();
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [activeCat, finishMission, missionMode, quizStats.correct, quizStats.total, stage]);

  // Quiz answer handler (for both checkpoint and pure quiz)
  const currentQuestion = quizPool[quizIndex];

  const handleSelectOption = (optIdx: number) => {
    if (selectedOption !== null || !currentQuestion) return;
    setSelectedOption(optIdx);
    const isCorrect = optIdx === currentQuestion.correctIndex;
    if (isCorrect) {
      soundFX.playCoin();
    } else {
      soundFX.playHurt();
    }
    setQuizStats((prev) => ({
      total: prev.total + 1,
      correct: prev.correct + (isCorrect ? 1 : 0)
    }));
  };

  const handleContinueAfterQuiz = () => {
    if (!currentQuestion) return;
    const wasCorrect = selectedOption === currentQuestion.correctIndex;

    if (stage === 'checkpoint_quiz') {
      const r = runnerRef.current;
      if (wasCorrect) {
        r.coins += 10;
        setRunCoins(r.coins);
        if (r.hearts < r.maxHearts) {
          r.hearts += 1;
          setHearts(r.hearts);
        }
        setNotice({
          text: 'Trả lời đúng trạm kiểm tra! +10 xu và hồi phục sức bền',
          tone: 'safe',
          until: performance.now() + 2400
        });
      }
      r.pausedForQuiz = false;
      setSelectedOption(null);
      setStage('running');
      return;
    }

    // Pure quiz progression
    if (quizIndex + 1 < quizPool.length) {
      setQuizIndex((prev) => prev + 1);
      setSelectedOption(null);
    } else {
      finishMission(0, 0, quizStats.total, quizStats.correct);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Nhiệm vụ Phòng Thí Nghiệm"
    >
      <div className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              Nhiệm Vụ Phòng Thí Nghiệm
            </h2>
            <p className="text-sm text-slate-500">
              Kiếm Xu mèo miễn phí và mở khóa nguyên tố mới theo độ hiếm thực tế
            </p>
          </div>
          <button
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
            aria-label="Đóng cửa sổ nhiệm vụ"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* STAGE 1: SETUP */}
        {stage === 'setup' && (
          <div className="p-6 space-y-6">
            {/* Mode selection */}
            <div>
              <h3 className="text-sm font-semibold text-slate-800 mb-2.5">
                1. Chọn hình thức nhiệm vụ
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[
                  {
                    id: 'combined' as MissionMode,
                    title: 'Tổng hợp (Chạy + Trắc nghiệm)',
                    desc: 'Vượt chướng ngại vật phòng Lab, giải 2 câu đố hóa học và nhận thưởng cao nhất.',
                    reward: '35+ xu · Cơ hội mở mèo mới'
                  },
                  {
                    id: 'runner' as MissionMode,
                    title: 'Chạy Vượt Chướng Ngại Vật',
                    desc: 'Áp dụng tính chất hóa học để nhảy qua hoặc bước qua vũng nước, axit loãng.',
                    reward: '28+ xu · Cơ hội mở mèo mới'
                  },
                  {
                    id: 'quiz' as MissionMode,
                    title: 'Trắc Nghiệm Hóa Học 6–8',
                    desc: 'Trả lời 5 câu hỏi vui để ôn kiến thức và kiếm Xu mèo (không mất mạng!).',
                    reward: '20–60 xu · Thưởng mèo khi đúng ≥ 3/5'
                  }
                ].map((m) => (
                  <button
                    key={m.id}
                    onClick={() => setMissionMode(m.id)}
                    className={`text-left rounded-xl border p-4 transition-all ${
                      missionMode === m.id
                        ? 'border-sky-600 bg-sky-50/70 ring-1 ring-sky-600'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="font-semibold text-slate-900 text-sm mb-1">{m.title}</div>
                    <p className="text-xs text-slate-600 leading-relaxed mb-2">{m.desc}</p>
                    <div className="text-xs font-medium text-sky-700">{m.reward}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Choose Cat */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <h3 className="text-sm font-semibold text-slate-800">
                  2. Cử Mèo Nguyên Tố xuất phát
                </h3>
                <span className="text-xs text-slate-500">
                  Mèo đang dưỡng thương tạm thời không thể đi chạy nhiệm vụ
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 max-h-56 overflow-y-auto pr-1">
                {unlockedElements.map((sym) => {
                  const el = ELEMENT_MAP[sym];
                  if (!el) return null;
                  const care = catCare[sym];
                  const injured = (care?.injury ?? 0) > 0;
                  const disabled = injured && missionMode !== 'quiz';
                  const isSelected = selectedSymbol === sym;

                  return (
                    <button
                      key={sym}
                      disabled={disabled}
                      onClick={() => setSelectedSymbol(sym)}
                      className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-all ${
                        disabled
                          ? 'border-slate-200 bg-slate-50 opacity-60 cursor-not-allowed'
                          : isSelected
                          ? 'border-sky-600 bg-sky-50 ring-1 ring-sky-600'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <CatAvatarSvg
                        symbol={el.symbol}
                        color={el.color}
                        secondaryColor={el.secondaryColor}
                        bellyColor={el.bellyColor}
                        hasFangs={el.hasFangs}
                        injured={injured}
                        size={42}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold text-sm text-slate-900 truncate">
                          {el.nameVi} ({el.symbol})
                        </div>
                        <div className="text-xs text-slate-500 truncate">
                          {injured
                            ? 'Đang dưỡng thương'
                            : el.bonusHearts > 0
                            ? `${3 + el.bonusHearts} tim (+1 thưởng)`
                            : '3 trái tim · Sẵn sàng'}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Active cat chemistry briefing */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <CatAvatarSvg
                  symbol={activeCat.symbol}
                  color={activeCat.color}
                  secondaryColor={activeCat.secondaryColor}
                  bellyColor={activeCat.bellyColor}
                  hasFangs={activeCat.hasFangs}
                  injured={(catCare[activeCat.symbol]?.injury ?? 0) > 0}
                  size={54}
                />
                <div className="space-y-1">
                  <div className="font-semibold text-slate-900 text-sm">
                    Lưu ý hóa học cho {activeCat.nameVi} ({activeCat.symbol})
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {activeCat.missionTip}
                  </p>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs pt-0.5">
                    <span className="font-medium text-slate-700">
                      Vũng nước:{' '}
                      <strong
                        className={
                          activeCat.waterHazard === 'safe'
                            ? 'text-emerald-700'
                            : 'text-rose-700'
                        }
                      >
                        {activeCat.waterHazard === 'safe' ? 'Đi qua an toàn' : 'Phải nhảy qua'}
                      </strong>
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="font-medium text-slate-700">
                      Vũng axit loãng:{' '}
                      <strong
                        className={
                          activeCat.acidHazard === 'safe'
                            ? 'text-emerald-700'
                            : 'text-rose-700'
                        }
                      >
                        {activeCat.acidHazard === 'safe' ? 'Đi qua an toàn' : 'Phải nhảy qua'}
                      </strong>
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                {(catCare[selectedSymbol]?.injury ?? 0) > 0 && missionMode !== 'quiz' ? (
                  <button
                    onClick={() => {
                      onClose();
                      onOpenCare();
                    }}
                    className="px-4 py-2.5 rounded-lg bg-amber-600 text-white text-sm font-semibold hover:bg-amber-700 transition-colors whitespace-nowrap"
                  >
                    Đi dưỡng thương ngay
                  </button>
                ) : (
                  <button
                    onClick={startMission}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 transition-colors whitespace-nowrap"
                  >
                    <Play className="h-4 w-4" />
                    Bắt đầu nhiệm vụ
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* STAGE 2: OBSTACLE RUNNER */}
        {stage === 'running' && (
          <div className="p-6 space-y-4">
            {/* Runner HUD */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-600">Mạng:</span>
                <div className="flex items-center gap-1">
                  {Array.from({ length: maxHearts }).map((_, idx) => (
                    <Heart
                      key={idx}
                      className={`h-5 w-5 transition-transform ${
                        idx < hearts
                          ? 'fill-rose-500 text-rose-600'
                          : 'fill-slate-200 text-slate-300'
                      }`}
                    />
                  ))}
                </div>
                <span className="font-mono-num text-xs font-semibold text-slate-700 ml-1">
                  {hearts}/{maxHearts}
                </span>
              </div>

              <div className="flex items-center gap-3 flex-1 max-w-xs">
                <span className="text-xs font-medium text-slate-600 whitespace-nowrap">
                  Tiến độ
                </span>
                <div className="h-2.5 flex-1 rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full bg-sky-600 transition-all duration-150"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
                <span className="font-mono-num text-xs font-semibold text-slate-700 w-9 text-right">
                  {progressPct}%
                </span>
              </div>

              <div className="flex items-center gap-1.5 text-sm font-semibold text-amber-700 font-mono-num">
                <Coins className="h-4 w-4 text-amber-500" />
                +{runCoins} xu
              </div>
            </div>

            {/* Live chemistry callout */}
            <div className="min-h-[28px] flex items-center justify-between text-xs px-1">
              {notice && performance.now() < notice.until ? (
                <span
                  className={`font-semibold ${
                    notice.tone === 'danger'
                      ? 'text-rose-700'
                      : notice.tone === 'safe'
                      ? 'text-emerald-700'
                      : 'text-amber-700'
                  }`}
                >
                  {notice.text}
                </span>
              ) : (
                <span className="text-slate-500">
                  Phím <strong className="text-slate-700">Space / ↑</strong> để Nhảy ·{' '}
                  <strong className="text-slate-700">↓</strong> để Cúi trượt dưới kệ treo
                </span>
              )}
              <span className="text-slate-500 hidden sm:inline">
                Nước: {activeCat.waterHazard === 'safe' ? 'An toàn' : 'Nhảy!'} · Axit:{' '}
                {activeCat.acidHazard === 'safe' ? 'An toàn' : 'Nhảy!'}
              </span>
            </div>

            {/* Runner Canvas */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
              <canvas
                ref={canvasRef}
                width={760}
                height={320}
                className="block w-full h-auto touch-none"
              />
            </div>

            {/* Big accessible touch/click controls */}
            <div className="flex items-center justify-center gap-4 pt-1">
              <button
                type="button"
                onPointerDown={() => setDucking(true)}
                onPointerUp={() => setDucking(false)}
                onPointerLeave={() => setDucking(false)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border border-slate-300 bg-white text-slate-800 font-semibold text-sm hover:bg-slate-50 active:scale-95 transition-all select-none"
              >
                <ArrowDown className="h-4 w-4" />
                Giữ để Cúi trượt (↓)
              </button>
              <button
                type="button"
                onPointerDown={triggerJump}
                className="inline-flex items-center gap-2 px-8 py-3 rounded-xl bg-sky-600 text-white font-semibold text-sm hover:bg-sky-700 active:scale-95 transition-all select-none"
              >
                <ArrowUp className="h-4 w-4" />
                Nhảy lên (Space / ↑)
              </button>
            </div>
          </div>
        )}

        {/* STAGE 3: QUIZ (Pure Quiz or Runner Checkpoint) */}
        {(stage === 'pure_quiz' || stage === 'checkpoint_quiz') && currentQuestion && (
          <div className="p-6 space-y-5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5 font-semibold text-sky-700">
                <BookOpen className="h-4 w-4" />
                {stage === 'checkpoint_quiz'
                  ? 'Trạm Kiểm Tra Hóa Học trên đường chạy'
                  : `Câu hỏi ${quizIndex + 1} / ${quizPool.length}`}
              </span>
              <span>
                Lớp {currentQuestion.grade} · {currentQuestion.topic}
              </span>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
              <h3 className="font-display text-lg font-bold text-slate-900 leading-snug">
                {currentQuestion.question}
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {currentQuestion.options.map((opt, idx) => {
                const answered = selectedOption !== null;
                const isCorrect = idx === currentQuestion.correctIndex;
                const isPicked = idx === selectedOption;

                let btnStyle =
                  'border-slate-200 bg-white hover:border-sky-400 hover:bg-sky-50/40 text-slate-800';
                if (answered) {
                  if (isCorrect) {
                    btnStyle = 'border-emerald-600 bg-emerald-50 text-emerald-900 font-semibold';
                  } else if (isPicked && !isCorrect) {
                    btnStyle = 'border-rose-500 bg-rose-50 text-rose-900';
                  } else {
                    btnStyle = 'border-slate-200 bg-slate-50 text-slate-400';
                  }
                }

                return (
                  <button
                    key={idx}
                    disabled={answered}
                    onClick={() => handleSelectOption(idx)}
                    className={`flex items-center justify-between gap-3 rounded-xl border p-4 text-left text-sm transition-all ${btnStyle}`}
                  >
                    <span>
                      <strong className="mr-2 font-mono-num">
                        {String.fromCharCode(65 + idx)}.
                      </strong>
                      {opt}
                    </span>
                    {answered && isCorrect && (
                      <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                    )}
                    {answered && isPicked && !isCorrect && (
                      <XCircle className="h-5 w-5 text-rose-600 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {selectedOption !== null && (
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4">
                <div className="space-y-0.5">
                  <div
                    className={`text-sm font-bold ${
                      selectedOption === currentQuestion.correctIndex
                        ? 'text-emerald-700'
                        : 'text-rose-700'
                    }`}
                  >
                    {selectedOption === currentQuestion.correctIndex
                      ? 'Chính xác! Bạn nắm kiến thức rất chắc.'
                      : 'Chưa đúng rồi — cùng xem giải thích nhé:'}
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {currentQuestion.explanation}
                  </p>
                </div>
                <button
                  onClick={handleContinueAfterQuiz}
                  className="px-5 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 transition-colors whitespace-nowrap shrink-0"
                >
                  {stage === 'checkpoint_quiz'
                    ? 'Tiếp tục chạy'
                    : quizIndex + 1 < quizPool.length
                    ? 'Câu tiếp theo'
                    : 'Xem kết quả'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* STAGE 4: GAME OVER */}
        {stage === 'gameover' && (
          <div className="p-8 text-center space-y-5">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-50 text-rose-600">
              <ShieldAlert className="h-7 w-7" />
            </div>
            <div className="space-y-1.5">
              <h3 className="font-display text-2xl font-bold text-slate-900">
                Hết mạng rồi! (Game Over)
              </h3>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Mèo {activeCat.nameVi} ({activeCat.symbol}) vừa va chạm hơi nhiều trong phòng
                thí nghiệm. Hãy chú ý tính chất với nước/axit và thử lại nhé!
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                onClick={() => setStage('setup')}
                className="px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors"
              >
                Đổi mèo / chế độ
              </button>
              <button
                onClick={startMission}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 transition-colors"
              >
                <RotateCcw className="h-4 w-4" />
                Chơi lại ngay
              </button>
            </div>
          </div>
        )}

        {/* STAGE 5: VICTORY & REWARD REVEAL */}
        {stage === 'victory' && victoryResult && (
          <div className="p-6 space-y-6">
            <div className="text-center space-y-2">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                <Award className="h-6 w-6" />
              </div>
              <h3 className="font-display text-2xl font-bold text-slate-900">
                Hoàn thành nhiệm vụ xuất sắc!
              </h3>
              <p className="text-sm text-slate-600">
                Mèo {activeCat.nameVi} đã vượt qua thử thách và mang phần thưởng về Phòng Lab.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Coin & Status summary */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                <div className="text-xs font-semibold text-slate-500">Tổng kết lượt chơi</div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-600">Xu mèo nhận được</span>
                  <span className="font-mono-num font-bold text-amber-700">
                    +{victoryResult.coinsEarned} xu
                  </span>
                </div>
                {victoryResult.quizTotal > 0 && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-600">Trắc nghiệm đúng</span>
                    <span className="font-mono-num font-semibold text-emerald-700">
                      {victoryResult.quizCorrect}/{victoryResult.quizTotal} câu
                    </span>
                  </div>
                )}
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-600">Tình trạng mèo {activeCat.symbol}</span>
                  <span
                    className={`font-semibold ${
                      victoryResult.heartsLost > 0 ? 'text-amber-700' : 'text-emerald-700'
                    }`}
                  >
                    {victoryResult.heartsLost > 0
                      ? `Bị xây xát (${victoryResult.heartsLost} mạng mất) · Cần dưỡng thương`
                      : 'Khỏe mạnh · Hơi đói bụng'}
                  </span>
                </div>
              </div>

              {/* Element Drop Reveal */}
              <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-4 flex items-center gap-4">
                {victoryResult.rewardElement ? (
                  <>
                    <CatAvatarSvg
                      symbol={victoryResult.rewardElement.symbol}
                      color={victoryResult.rewardElement.color}
                      secondaryColor={victoryResult.rewardElement.secondaryColor}
                      bellyColor={victoryResult.rewardElement.bellyColor}
                      hasFangs={victoryResult.rewardElement.hasFangs}
                      size={74}
                    />
                    <div className="space-y-1 min-w-0">
                      <div className="inline-flex items-center gap-1 text-xs font-bold text-sky-700">
                        <Sparkles className="h-3.5 w-3.5" />
                        {victoryResult.isNewElement
                          ? 'MỞ KHÓA NGUYÊN TỐ MỚI!'
                          : 'GẶP LẠI NGUYÊN TỐ (+15 XU THƯỞNG)'}
                      </div>
                      <div className="font-display text-lg font-bold text-slate-900">
                        {victoryResult.rewardElement.nameVi} ({victoryResult.rewardElement.symbol})
                      </div>
                      <div className="text-xs text-slate-600">
                        {victoryResult.rewardElement.category} · Độ hiếm:{' '}
                        <strong
                          className={RARITY_INFO[victoryResult.rewardElement.rarity].colorClass}
                        >
                          {RARITY_INFO[victoryResult.rewardElement.rarity].label}
                        </strong>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="text-sm text-slate-600">
                    Trả lời đúng từ 3/5 câu trắc nghiệm hoặc tham gia chạy vượt chướng ngại vật để
                    nhận thêm Mèo Nguyên Tố ngẫu nhiên nhé!
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setStage('setup')}
                className="px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 transition-colors"
              >
                Chơi nhiệm vụ khác
              </button>
              <button
                onClick={onClose}
                className="px-5 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 transition-colors"
              >
                Quay về Phòng Lab
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
