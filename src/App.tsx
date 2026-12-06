import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Atom,
  BookOpen,
  Coins,
  Compass,
  Droplets,
  Flame,
  FlaskConical,
  Gauge,
  HeartPulse,
  Plus,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Thermometer,
  Trash2,
  Utensils,
  Volume2,
  VolumeX,
  Wind
} from 'lucide-react';
import { CatAvatarSvg } from './components/CatAvatarSvg';
import { LabCanvas } from './components/LabCanvas';
import { MissionCompletePayload, MissionModal } from './components/MissionModal';
import { PeriodicCollectionModal } from './components/PeriodicCollectionModal';
import { ShopCareModal } from './components/ShopCareModal';
import { ACCESSORY_MAP, FOOD_ITEMS, FOOD_MAP, HEAL_ITEMS } from './data/accessories';
import { COMPOUND_MAP, COMPOUNDS } from './data/compounds';
import { ELEMENT_MAP, ELEMENTS } from './data/elements';
import {
  CatCareState,
  CompoundDef,
  EmotionType,
  EnvironmentType,
  LabEventLog,
  LabFoodDrop,
  LabInstance,
  LabMode,
  PlayerProgress,
  PurchasableAccessoryId
} from './types';
import {
  computePhysicalState,
  getEmotionLabelVi,
  getEnvironmentLabelVi,
  getStateLabelVi
} from './utils/chemistry';
import { soundFX } from './utils/sound';

const STORAGE_KEY = 'meo_nguyen_to_lab_v2';

const DEFAULT_PROGRESS: PlayerProgress = {
  coins: 55,
  unlockedElements: ['H'],
  discoveredCompounds: [],
  catCare: {
    H: { hunger: 85, injury: 0, emotion: 'happy' }
  },
  foodInventory: {
    snack_fish: 2,
    atomic_milk: 1,
    balanced_pate: 0
  },
  ownedAccessories: [],
  equippedAccessories: {},
  missionsCompleted: 0,
  quizzesAnswered: 0,
  quizzesCorrect: 0
};

function loadProgress(): PlayerProgress {
  try {
    const raw =
      localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem('meo_nguyen_to_lab_v1');
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<PlayerProgress>;
    const unlocked =
      Array.isArray(parsed.unlockedElements) && parsed.unlockedElements.length > 0
        ? Array.from(new Set(['H', ...parsed.unlockedElements.filter((s) => !!ELEMENT_MAP[s])]))
        : ['H'];
    return {
      coins: typeof parsed.coins === 'number' ? parsed.coins : 55,
      unlockedElements: unlocked,
      discoveredCompounds: Array.isArray(parsed.discoveredCompounds)
        ? parsed.discoveredCompounds.filter((id) => !!COMPOUND_MAP[id])
        : [],
      catCare:
        parsed.catCare && typeof parsed.catCare === 'object'
          ? parsed.catCare
          : DEFAULT_PROGRESS.catCare,
      foodInventory:
        parsed.foodInventory && typeof parsed.foodInventory === 'object'
          ? { ...DEFAULT_PROGRESS.foodInventory, ...parsed.foodInventory }
          : DEFAULT_PROGRESS.foodInventory,
      ownedAccessories: Array.isArray(parsed.ownedAccessories)
        ? parsed.ownedAccessories.filter((id) => !!ACCESSORY_MAP[id])
        : [],
      equippedAccessories:
        parsed.equippedAccessories && typeof parsed.equippedAccessories === 'object'
          ? parsed.equippedAccessories
          : {},
      missionsCompleted: parsed.missionsCompleted ?? 0,
      quizzesAnswered: parsed.quizzesAnswered ?? 0,
      quizzesCorrect: parsed.quizzesCorrect ?? 0
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

function createLabInstance(
  kind: 'element' | 'compound',
  key: string,
  x?: number,
  y?: number
): LabInstance {
  return {
    instanceId: `${kind}_${key}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    kind,
    key,
    x: x ?? 180 + Math.random() * 420,
    y: y ?? 150 + Math.random() * 140,
    vx: (Math.random() - 0.5) * 1.2,
    vy: (Math.random() - 0.5) * 0.7,
    emotion: 'happy',
    emotionUntil: 0,
    meowUntil: performance.now() + 1400,
    dragTimestamps: [],
    bondedWithId: null,
    facing: Math.random() < 0.5 ? 1 : -1,
    walkPhase: Math.random() * 6
  };
}

function nowTimeStr() {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export default function App() {
  const [progress, setProgress] = useState<PlayerProgress>(loadProgress);
  const [instances, setInstances] = useState<LabInstance[]>(() => [
    createLabInstance('element', 'H', 360, 180)
  ]);
  const [foodDrops, setFoodDrops] = useState<LabFoodDrop[]>([]);
  const [selectedInstanceId, setSelectedInstanceId] = useState<string | null>(null);

  // Environment Controls
  const [temperature, setTemperature] = useState<number>(25);
  const [pressure, setPressure] = useState<number>(1.0);
  const [environment, setEnvironment] = useState<EnvironmentType>('air');
  const [labMode, setLabMode] = useState<LabMode>('observe');
  const [soundOn, setSoundOn] = useState<boolean>(true);

  // Modals
  const [activeModal, setActiveModal] = useState<
    null | 'mission' | 'periodic' | 'compounds' | 'care' | 'accessories'
  >(null);
  const [careInitialSymbol, setCareInitialSymbol] = useState<string | undefined>(undefined);

  // Banners & Logs
  const [reactionBanner, setReactionBanner] = useState<{
    compound: CompoundDef;
    isFirstTime: boolean;
  } | null>(null);
  const [reactionHint, setReactionHint] = useState<string>('');
  const [logs, setLogs] = useState<LabEventLog[]>([
    {
      id: 'init',
      time: nowTimeStr(),
      text: 'Chào mừng tới Mèo Nguyên Tố Lab! Kéo thả đồ ăn vào mèo để cho ăn hoặc bấm "Đi nhiệm vụ" để khám phá 31 nguyên tố.',
      type: 'state'
    }
  ]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // ignore quota errors
    }
  }, [progress]);

  useEffect(() => {
    soundFX.enabled = soundOn;
  }, [soundOn]);

  const appendLog = useCallback((text: string, type: LabEventLog['type']) => {
    setLogs((prev) => [
      { id: `${Date.now()}_${Math.random()}`, time: nowTimeStr(), text, type },
      ...prev.slice(0, 14)
    ]);
  }, []);

  const dropElementToLab = useCallback(
    (symbol: string) => {
      if (!ELEMENT_MAP[symbol]) return;
      const inst = createLabInstance('element', symbol);
      setInstances((prev) => [...prev.slice(-11), inst]);
      setSelectedInstanceId(inst.instanceId);
      soundFX.playMeow(520 + (ELEMENT_MAP[symbol].atomicNumber % 7) * 35);
      appendLog(
        `Đã thả Mèo ${ELEMENT_MAP[symbol].nameVi} (${symbol}) vào Phòng Thí Nghiệm.`,
        'state'
      );
    },
    [appendLog]
  );

  const dropCompoundToLab = useCallback(
    (compoundId: string) => {
      const comp = COMPOUND_MAP[compoundId];
      if (!comp) return;
      const inst = createLabInstance('compound', compoundId);
      setInstances((prev) => [...prev.slice(-11), inst]);
      setSelectedInstanceId(inst.instanceId);
      soundFX.playMeow(620);
      appendLog(`Đã thả Mèo Hợp Chất ${comp.nameVi} (${comp.formula}) vào Lab.`, 'state');
    },
    [appendLog]
  );

  const removeInstanceFromLab = useCallback((instanceId: string) => {
    setInstances((prev) => prev.filter((item) => item.instanceId !== instanceId));
    setSelectedInstanceId((prev) => (prev === instanceId ? null : prev));
  }, []);

  // Core Drag-to-Feed logic!
  const applyFoodToCat = useCallback(
    (foodId: string, catSymbol: string, catInstanceId: string) => {
      const el = ELEMENT_MAP[catSymbol];
      const food = FOOD_MAP[foodId];
      if (!el || !food) return;

      const care = progress.catCare[catSymbol] ?? {
        hunger: 100,
        injury: 0,
        emotion: 'happy' as const
      };
      const isAlreadyFull = care.hunger >= 90;
      const now = performance.now();

      if (isAlreadyFull) {
        const nextEmotion: EmotionType = el.easygoing ? 'happy' : 'angry';
        setProgress((prev) => ({
          ...prev,
          catCare: {
            ...prev.catCare,
            [catSymbol]: { ...care, hunger: 100, emotion: nextEmotion }
          }
        }));
        setInstances((prev) =>
          prev.map((inst) =>
            inst.instanceId === catInstanceId
              ? { ...inst, emotion: nextEmotion, emotionUntil: now + 5000 }
              : inst
          )
        );
        if (el.easygoing) {
          soundFX.playMeow(630);
          appendLog(`Mèo ${el.nameVi} đã no nhưng vẫn dễ tính đón nhận thức ăn!`, 'care');
        } else {
          soundFX.playAngry();
          appendLog(`Bạn ép Mèo ${el.nameVi} ăn khi đã no (${care.hunger}%) nên bé nổi giận!`, 'emotion');
        }
        return;
      }

      const nextHunger = Math.min(100, care.hunger + food.amount);
      setProgress((prev) => ({
        ...prev,
        catCare: {
          ...prev.catCare,
          [catSymbol]: {
            ...care,
            hunger: nextHunger,
            emotion: care.injury > 0 ? 'sad' : 'happy'
          }
        }
      }));
      setInstances((prev) =>
        prev.map((inst) =>
          inst.instanceId === catInstanceId
            ? { ...inst, emotion: 'happy', emotionUntil: now + 3500, meowUntil: now + 1500 }
            : inst
        )
      );
      soundFX.playCoin();
      appendLog(`Đã cho Mèo ${el.nameVi} ăn ${food.name} (độ no: ${nextHunger}%).`, 'care');
    },
    [appendLog, progress.catCare]
  );

  // Spawn a draggable food dish in Lab (from Food Bar click)
  const spawnFoodInLab = useCallback(
    (foodId: string, x?: number, y?: number) => {
      const food = FOOD_MAP[foodId];
      if (!food) return;
      const ownedCount = progress.foodInventory[foodId] ?? 0;
      if (ownedCount <= 0) return;

      setProgress((prev) => ({
        ...prev,
        foodInventory: {
          ...prev.foodInventory,
          [foodId]: Math.max(0, (prev.foodInventory[foodId] ?? 0) - 1)
        }
      }));

      setFoodDrops((prev) => [
        ...prev,
        {
          dropId: `food_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          foodId: food.id,
          name: food.name,
          amount: food.amount,
          color: food.color,
          x: x ?? 120 + Math.random() * 240,
          y: y ?? 220 + Math.random() * 90
        }
      ]);
      soundFX.playMeow(680);
    },
    [progress.foodInventory]
  );

  const handleFeedCatWithFoodDrop = useCallback(
    (dropId: string, catSymbol: string, catInstanceId: string) => {
      const drop = foodDrops.find((f) => f.dropId === dropId);
      if (!drop) return;
      setFoodDrops((prev) => prev.filter((f) => f.dropId !== dropId));
      applyFoodToCat(drop.foodId, catSymbol, catInstanceId);
    },
    [applyFoodToCat, foodDrops]
  );

  const handleDropFoodFromTray = useCallback(
    (foodId: string, x: number, y: number, hitCat?: LabInstance) => {
      const ownedCount = progress.foodInventory[foodId] ?? 0;
      if (ownedCount <= 0) return;

      if (hitCat && hitCat.kind === 'element') {
        setProgress((prev) => ({
          ...prev,
          foodInventory: {
            ...prev.foodInventory,
            [foodId]: Math.max(0, (prev.foodInventory[foodId] ?? 0) - 1)
          }
        }));
        applyFoodToCat(foodId, hitCat.key, hitCat.instanceId);
      } else {
        spawnFoodInLab(foodId, x, y);
      }
    },
    [applyFoodToCat, progress.foodInventory, spawnFoodInLab]
  );

  // Shop handlers
  const handleBuyFood = useCallback(
    (foodId: string): string => {
      const item = FOOD_MAP[foodId];
      if (!item) return 'Không tìm thấy món ăn.';
      if (progress.coins < item.cost) return 'Chưa đủ Xu mèo!';
      setProgress((prev) => ({
        ...prev,
        coins: prev.coins - item.cost,
        foodInventory: {
          ...prev.foodInventory,
          [foodId]: (prev.foodInventory[foodId] ?? 0) + 1
        }
      }));
      soundFX.playCoin();
      const msg = `Đã mua 1 ${item.name} vào túi! Quay lại Phòng Lab và kéo đồ ăn vào mèo để cho ăn.`;
      appendLog(msg, 'care');
      return msg;
    },
    [appendLog, progress.coins]
  );

  const handleHealCat = useCallback(
    (symbol: string, healId: string): string => {
      const el = ELEMENT_MAP[symbol];
      const item = HEAL_ITEMS.find((h) => h.id === healId);
      if (!el || !item) return 'Không tìm thấy mục hồi phục.';
      if (progress.coins < item.cost) return 'Chưa đủ Xu mèo!';
      const care = progress.catCare[symbol] ?? { hunger: 100, injury: 0, emotion: 'happy' };
      if (care.injury <= 0) return `Mèo ${el.nameVi} đang khỏe mạnh rồi!`;

      const nextInjury = Math.max(0, care.injury - item.amount);
      setProgress((prev) => ({
        ...prev,
        coins: prev.coins - item.cost,
        catCare: {
          ...prev.catCare,
          [symbol]: {
            ...care,
            injury: nextInjury,
            emotion: nextInjury === 0 ? 'happy' : 'sad'
          }
        }
      }));
      soundFX.playSuccess();
      const msg =
        nextInjury === 0
          ? `Mèo ${el.nameVi} đã hồi phục hoàn toàn!`
          : `Đã chăm sóc Mèo ${el.nameVi} (còn mức bị thương ${nextInjury}).`;
      appendLog(msg, 'care');
      return msg;
    },
    [appendLog, progress.catCare, progress.coins]
  );

  const handleBuyAccessory = useCallback(
    (accId: PurchasableAccessoryId, equipToSymbol: string): string => {
      const acc = ACCESSORY_MAP[accId];
      if (!acc) return 'Không tìm thấy phụ kiện.';
      if (progress.ownedAccessories.includes(accId)) return 'Bạn đã sở hữu phụ kiện này rồi!';
      if (progress.coins < acc.cost) return 'Chưa đủ Xu mèo!';

      setProgress((prev) => ({
        ...prev,
        coins: prev.coins - acc.cost,
        ownedAccessories: [...prev.ownedAccessories, accId],
        equippedAccessories: {
          ...prev.equippedAccessories,
          [equipToSymbol]: accId
        }
      }));
      soundFX.playSuccess();
      const msg = `Đã mua ${acc.name} và mặc ngay cho Mèo ${ELEMENT_MAP[equipToSymbol]?.nameVi ?? equipToSymbol}!`;
      appendLog(msg, 'reward');
      return msg;
    },
    [appendLog, progress.coins, progress.ownedAccessories]
  );

  const handleEquipAccessory = useCallback(
    (symbol: string, accId: PurchasableAccessoryId | null) => {
      setProgress((prev) => ({
        ...prev,
        equippedAccessories: {
          ...prev.equippedAccessories,
          [symbol]: accId
        }
      }));
    },
    []
  );

  // Chemical Reaction Handler
  const handleReactionSuccess = useCallback(
    (
      compound: CompoundDef,
      reactantA: LabInstance,
      reactantB: LabInstance,
      midX: number,
      midY: number
    ) => {
      const newCompoundInst = createLabInstance('compound', compound.id, midX, midY);
      setInstances((prev) => [
        ...prev.filter(
          (item) =>
            item.instanceId !== reactantA.instanceId && item.instanceId !== reactantB.instanceId
        ),
        newCompoundInst
      ]);
      setSelectedInstanceId(newCompoundInst.instanceId);
      setReactionHint('');

      setProgress((prev) => {
        const isFirst = !prev.discoveredCompounds.includes(compound.id);
        setReactionBanner({ compound, isFirstTime: isFirst });
        return {
          ...prev,
          coins: prev.coins + (isFirst ? 20 : 5),
          discoveredCompounds: isFirst
            ? [...prev.discoveredCompounds, compound.id]
            : prev.discoveredCompounds
        };
      });

      appendLog(
        `Phản ứng thành công: ${compound.equation} — Tạo ${compound.nameVi} (${compound.formula})!`,
        'reaction'
      );
    },
    [appendLog]
  );

  const handleEmotionEvent = useCallback(
    (symbolOrFormula: string, emotion: EmotionType, message: string) => {
      appendLog(message, 'emotion');
      if (ELEMENT_MAP[symbolOrFormula]) {
        setProgress((prev) => ({
          ...prev,
          catCare: {
            ...prev.catCare,
            [symbolOrFormula]: {
              ...(prev.catCare[symbolOrFormula] ?? { hunger: 90, injury: 0, emotion: 'happy' }),
              emotion
            }
          }
        }));
      }
    },
    [appendLog]
  );

  const handleMissionComplete = useCallback(
    (payload: MissionCompletePayload) => {
      setProgress((prev) => {
        const prevCare = prev.catCare[payload.catSymbol] ?? {
          hunger: 95,
          injury: 0,
          emotion: 'happy'
        };
        const nextHunger = Math.max(10, prevCare.hunger - payload.hungerCost);
        const nextInjury = Math.min(3, prevCare.injury + payload.heartsLost);
        const nextUnlocked =
          payload.rewardElement && !prev.unlockedElements.includes(payload.rewardElement.symbol)
            ? [...prev.unlockedElements, payload.rewardElement.symbol]
            : prev.unlockedElements;

        const nextCatCare: Record<string, CatCareState> = {
          ...prev.catCare,
          [payload.catSymbol]: {
            hunger: nextHunger,
            injury: nextInjury,
            emotion: nextInjury > 0 ? 'sad' : 'happy'
          }
        };

        if (payload.rewardElement && !nextCatCare[payload.rewardElement.symbol]) {
          nextCatCare[payload.rewardElement.symbol] = {
            hunger: 95,
            injury: 0,
            emotion: 'happy'
          };
        }

        return {
          ...prev,
          coins: prev.coins + payload.coinsEarned,
          unlockedElements: nextUnlocked,
          catCare: nextCatCare,
          missionsCompleted: prev.missionsCompleted + 1,
          quizzesAnswered: prev.quizzesAnswered + payload.quizTotal,
          quizzesCorrect: prev.quizzesCorrect + payload.quizCorrect
        };
      });

      if (payload.rewardElement && payload.isNewElement) {
        appendLog(
          `Mở khóa nguyên tố mới: Mèo ${payload.rewardElement.nameVi} (${payload.rewardElement.symbol}) và +${payload.coinsEarned} xu!`,
          'reward'
        );
      } else {
        appendLog(
          `Hoàn thành nhiệm vụ cùng Mèo ${payload.catSymbol}: nhận +${payload.coinsEarned} xu.`,
          'reward'
        );
      }
    },
    [appendLog]
  );

  const handleResetProgress = () => {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem('meo_nguyen_to_lab_v1');
    setProgress(DEFAULT_PROGRESS);
    setInstances([createLabInstance('element', 'H', 360, 180)]);
    setFoodDrops([]);
    setSelectedInstanceId(null);
    setTemperature(25);
    setPressure(1.0);
    setEnvironment('air');
    setLabMode('observe');
    setReactionBanner(null);
    setReactionHint('');
    appendLog('Đã đặt lại tiến độ về trạng thái khởi đầu với Mèo Hiđrô (H).', 'state');
  };

  const selectedInst = useMemo(
    () => instances.find((i) => i.instanceId === selectedInstanceId) ?? instances[0] ?? null,
    [instances, selectedInstanceId]
  );

  const selectedElement =
    selectedInst?.kind === 'element' ? ELEMENT_MAP[selectedInst.key] : null;
  const selectedCompound =
    selectedInst?.kind === 'compound' ? COMPOUND_MAP[selectedInst.key] : null;
  const selectedCare = selectedElement
    ? progress.catCare[selectedElement.symbol] ?? { hunger: 95, injury: 0, emotion: 'happy' }
    : null;

  const activeLabElementKeys = useMemo(
    () => new Set(instances.filter((i) => i.kind === 'element').map((i) => i.key)),
    [instances]
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F7FA] text-slate-900">
      {/* TOP BAR — Clean 3-Zone Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-[1380px] items-center justify-between gap-8 px-4 sm:px-6 h-16">
          <button
            onClick={() => setActiveModal(null)}
            className="flex items-center gap-2.5 font-display text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-600 text-white">
              <FlaskConical className="h-4.5 w-4.5" />
            </span>
            Mèo Nguyên Tố Lab
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
            <button
              onClick={() => setActiveModal(null)}
              className={`transition-colors whitespace-nowrap shrink-0 pb-0.5 ${
                activeModal === null
                  ? 'text-slate-900 border-b-2 border-sky-600 font-semibold'
                  : 'hover:text-slate-900'
              }`}
            >
              Phòng Lab
            </button>
            <button
              onClick={() => setActiveModal('periodic')}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Bảng tuần hoàn
            </button>
            <button
              onClick={() => setActiveModal('compounds')}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Hợp chất
            </button>
            <button
              onClick={() => {
                setCareInitialSymbol(selectedElement?.symbol);
                setActiveModal('care');
              }}
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Cửa hàng & Phụ kiện
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              onClick={() => setActiveModal('mission')}
              className="inline-flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700 transition-colors whitespace-nowrap shrink-0"
            >
              <Compass className="h-4 w-4" />
              Đi nhiệm vụ
            </button>
          </div>
        </div>
      </header>

      {/* Mobile quick-nav */}
      <div className="flex md:hidden items-center justify-around border-b border-slate-200 bg-white px-2 py-2 text-xs font-medium text-slate-600">
        <button
          onClick={() => setActiveModal('periodic')}
          className="px-2.5 py-1.5 rounded-md hover:bg-slate-100 whitespace-nowrap"
        >
          Bảng tuần hoàn
        </button>
        <button
          onClick={() => setActiveModal('compounds')}
          className="px-2.5 py-1.5 rounded-md hover:bg-slate-100 whitespace-nowrap"
        >
          Hợp chất ({progress.discoveredCompounds.length})
        </button>
        <button
          onClick={() => {
            setCareInitialSymbol(selectedElement?.symbol);
            setActiveModal('care');
          }}
          className="px-2.5 py-1.5 rounded-md hover:bg-slate-100 whitespace-nowrap"
        >
          Cửa hàng
        </button>
      </div>

      {/* MAIN TWO-ZONE SANDBOX */}
      <main className="mx-auto w-full max-w-[1380px] flex-1 px-4 sm:px-6 py-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT ZONE: Lab Stage + Drag Food Bar + Unlocked Tray */}
          <section className="lg:col-span-8 space-y-4">
            {/* Workspace Status & Mode Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-slate-600">
                <span className="inline-flex items-center gap-1.5 font-semibold text-amber-700 font-mono-num">
                  <Coins className="h-4 w-4 text-amber-500" />
                  {progress.coins} xu mèo
                </span>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <button
                  onClick={() => setActiveModal('periodic')}
                  className="hover:text-sky-700 transition-colors font-mono-num"
                >
                  <strong className="text-slate-900">
                    {progress.unlockedElements.length}/{ELEMENTS.length}
                  </strong>{' '}
                  nguyên tố
                </button>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <button
                  onClick={() => setActiveModal('compounds')}
                  className="hover:text-sky-700 transition-colors font-mono-num"
                >
                  <strong className="text-slate-900">
                    {progress.discoveredCompounds.length}/{COMPOUNDS.length}
                  </strong>{' '}
                  hợp chất
                </button>
              </div>

              <div className="flex items-center gap-2">
                <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                  <button
                    onClick={() => {
                      setLabMode('observe');
                      setReactionHint('');
                    }}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      labMode === 'observe'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Quan sát & Tương tác
                  </button>
                  <button
                    onClick={() => setLabMode('react')}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                      labMode === 'react'
                        ? 'bg-sky-600 text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    Phản ứng hóa học
                  </button>
                </div>

                <button
                  onClick={() => {
                    setInstances([]);
                    setFoodDrops([]);
                    setSelectedInstanceId(null);
                  }}
                  title="Dọn sạch phòng Lab"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-900 transition-colors"
                  aria-label="Dọn sạch phòng Lab"
                >
                  <Trash2 className="h-4 w-4" />
                </button>

                <button
                  onClick={() => setSoundOn((prev) => !prev)}
                  title={soundOn ? 'Tắt âm thanh' : 'Bật âm thanh'}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-900 transition-colors"
                  aria-label={soundOn ? 'Tắt âm thanh' : 'Bật âm thanh'}
                >
                  {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {/* Reaction Condition Hint (inline, clean — no text bubble clutter on cats!) */}
            {reactionHint && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
                <span className="font-medium">Gợi ý phản ứng: {reactionHint}</span>
                <button
                  onClick={() => setReactionHint('')}
                  className="text-amber-700 font-semibold hover:text-amber-950"
                >
                  Đóng
                </button>
              </div>
            )}

            {/* Reaction Discovery Banner */}
            {reactionBanner && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3">
                <div className="flex items-center gap-3">
                  <CatAvatarSvg
                    color={reactionBanner.compound.color}
                    secondaryColor={reactionBanner.compound.secondaryColor}
                    bellyColor={reactionBanner.compound.bellyColor}
                    size={48}
                  />
                  <div>
                    <div className="text-xs font-bold text-sky-800">
                      {reactionBanner.isFirstTime
                        ? 'Khám phá Mèo Hợp Chất mới! (+20 xu)'
                        : 'Phản ứng hóa học thành công! (+5 xu)'}
                    </div>
                    <div className="text-sm font-semibold text-slate-900">
                      <span className="font-mono-num mr-2">
                        {reactionBanner.compound.equation}
                      </span>
                      — {reactionBanner.compound.nameVi}
                    </div>
                    <p className="text-xs text-slate-600">
                      {reactionBanner.compound.reactionSummary}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setReactionBanner(null)}
                  className="text-xs font-semibold text-sky-700 hover:text-sky-900 px-2 py-1"
                >
                  Ẩn
                </button>
              </div>
            )}

            {/* RECTANGULAR INTERACTIVE LAB CANVAS */}
            <LabCanvas
              instances={instances}
              foodDrops={foodDrops}
              onFoodDropsChange={setFoodDrops}
              onFeedCatWithFood={handleFeedCatWithFoodDrop}
              onDropFoodFromTray={handleDropFoodFromTray}
              selectedInstanceId={selectedInstanceId}
              onSelectInstance={setSelectedInstanceId}
              temperature={temperature}
              pressure={pressure}
              environment={environment}
              labMode={labMode}
              catCare={progress.catCare}
              equippedAccessories={progress.equippedAccessories}
              onReactionSuccess={handleReactionSuccess}
              onReactionHint={(hint) => setReactionHint(hint)}
              onEmotionEvent={handleEmotionEvent}
            />

            {/* DRAG-TO-FEED FOOD BAR */}
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs text-slate-700">
                <Utensils className="h-4 w-4 text-sky-600 shrink-0" />
                <span>
                  <strong>Cho ăn kéo thả:</strong> Kéo món ăn lên chú mèo trong Lab (hoặc nhấn
                  để đặt đĩa thức ăn vào Lab rồi kéo vào mèo)
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {FOOD_ITEMS.map((food) => {
                  const qty = progress.foodInventory[food.id] ?? 0;
                  return (
                    <button
                      key={food.id}
                      draggable={qty > 0}
                      disabled={qty <= 0}
                      onDragStart={(e) => {
                        e.dataTransfer.setData('text/meo-food', food.id);
                      }}
                      onClick={() => spawnFoodInLab(food.id)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                        qty > 0
                          ? 'border-slate-200 bg-slate-50 text-slate-800 hover:border-sky-400 hover:bg-sky-50 cursor-grab active:cursor-grabbing'
                          : 'border-slate-100 bg-slate-50/50 text-slate-400 cursor-not-allowed'
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: food.color }}
                      />
                      <span>{food.name}</span>
                      <span className="font-mono-num text-sky-700">×{qty}</span>
                    </button>
                  );
                })}

                <button
                  onClick={() => {
                    setCareInitialSymbol(selectedElement?.symbol);
                    setActiveModal('care');
                  }}
                  className="text-xs font-semibold text-sky-700 hover:text-sky-900 px-2 py-1 whitespace-nowrap"
                >
                  + Mua thêm
                </button>
              </div>
            </div>

            {/* UNLOCKED ELEMENT & COMPOUND TRAY */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900">
                    Khay Mèo Đã Mở Khóa
                  </h2>
                  <p className="text-xs text-slate-500">
                    Nhấn vào chú mèo để thả vào Phòng Thí Nghiệm (nhớ nhận diện bằng màu sắc đơn
                    chất & phụ kiện nhé!)
                  </p>
                </div>
                <button
                  onClick={() => setActiveModal('periodic')}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:text-sky-900 whitespace-nowrap"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  Xem đủ {ELEMENTS.length} nguyên tố
                </button>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-5 md:grid-cols-6 gap-2.5">
                {progress.unlockedElements.map((sym) => {
                  const el = ELEMENT_MAP[sym];
                  if (!el) return null;
                  const care = progress.catCare[sym] ?? {
                    hunger: 95,
                    injury: 0,
                    emotion: 'happy' as const
                  };
                  const pState = computePhysicalState(
                    el.meltingPoint,
                    el.boilingPoint,
                    temperature,
                    pressure
                  );
                  const inLab = activeLabElementKeys.has(sym);

                  return (
                    <button
                      key={sym}
                      onClick={() => dropElementToLab(sym)}
                      className={`group flex flex-col items-center rounded-xl border p-2 text-center transition-all hover:border-sky-400 hover:bg-sky-50/40 ${
                        inLab ? 'border-sky-200 bg-sky-50/30' : 'border-slate-200 bg-white'
                      }`}
                    >
                      <CatAvatarSvg
                        color={el.color}
                        secondaryColor={el.secondaryColor}
                        bellyColor={el.bellyColor}
                        hasEyelashes={el.hasEyelashes}
                        innateAccessory={el.innateAccessory}
                        equippedAccessory={progress.equippedAccessories[sym] ?? null}
                        isCarbonSplit={el.isCarbonSplit}
                        heightScale={el.heightScale}
                        physicalState={pState}
                        emotion={care.emotion}
                        injured={care.injury > 0}
                        size={48}
                      />
                      <div className="text-xs font-semibold text-slate-900 mt-1 truncate w-full">
                        {el.nameVi}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate w-full">
                        {care.injury >= 2
                          ? 'Thương nặng'
                          : care.injury === 1
                          ? 'Hơi buồn'
                          : care.hunger < 35
                          ? 'Đói bụng'
                          : inLab
                          ? 'Thêm vào Lab'
                          : '+ Thả vào Lab'}
                      </div>
                    </button>
                  );
                })}

                {progress.unlockedElements.length < ELEMENTS.length && (
                  <button
                    onClick={() => setActiveModal('mission')}
                    className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-2 text-center text-slate-600 hover:border-sky-400 hover:text-sky-700 transition-colors"
                  >
                    <Plus className="h-5 w-5 mb-1" />
                    <span className="text-xs font-semibold">Tìm mèo mới</span>
                    <span className="text-[11px] text-slate-400">Qua nhiệm vụ</span>
                  </button>
                )}
              </div>

              {progress.discoveredCompounds.length > 0 && (
                <div className="pt-2 border-t border-slate-100">
                  <div className="text-xs font-semibold text-slate-600 mb-2">
                    Mèo Hợp Chất đã tổng hợp ({progress.discoveredCompounds.length})
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {progress.discoveredCompounds.map((cid) => {
                      const comp = COMPOUND_MAP[cid];
                      if (!comp) return null;
                      return (
                        <button
                          key={cid}
                          onClick={() => dropCompoundToLab(cid)}
                          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:border-sky-400 hover:bg-sky-50 transition-colors"
                        >
                          <CatAvatarSvg
                            color={comp.color}
                            secondaryColor={comp.secondaryColor}
                            bellyColor={comp.bellyColor}
                            size={26}
                          />
                          <span className="font-mono-num">{comp.formula}</span>
                          <span className="text-slate-500 font-normal">{comp.nameVi}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* RIGHT ZONE: Environment Controls, Inspector & Log */}
          <aside className="lg:col-span-4 space-y-4">
            {/* Environment Control Deck */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-slate-900">
                  Điều Khiển Môi Trường Lab
                </h2>
                <button
                  onClick={() => {
                    setTemperature(25);
                    setPressure(1.0);
                    setEnvironment('air');
                  }}
                  className="text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors"
                >
                  Mặc định
                </button>
              </div>

              {/* Temperature */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor="lab-temp"
                    className="inline-flex items-center gap-1.5 font-semibold text-slate-700"
                  >
                    <Thermometer className="h-4 w-4 text-orange-500" />
                    Nhiệt độ phòng Lab
                  </label>
                  <span
                    className={`font-mono-num text-sm font-bold ${
                      temperature < 0
                        ? 'text-sky-700'
                        : temperature >= 120
                        ? 'text-orange-600'
                        : 'text-slate-900'
                    }`}
                  >
                    {temperature}°C
                  </span>
                </div>
                <input
                  id="lab-temp"
                  type="range"
                  min={-255}
                  max={380}
                  step={5}
                  value={temperature}
                  onChange={(e) => setTemperature(Number(e.target.value))}
                  className="lab-slider w-full"
                />
                <div className="grid grid-cols-4 gap-1.5 pt-0.5">
                  {[
                    { label: '-200°C', val: -200 },
                    { label: '25°C', val: 25 },
                    { label: '160°C', val: 160 },
                    { label: '350°C', val: 350 }
                  ].map((p) => (
                    <button
                      key={p.val}
                      onClick={() => setTemperature(p.val)}
                      className={`py-1 rounded-md text-[11px] font-mono-num font-medium border transition-colors ${
                        temperature === p.val
                          ? 'border-sky-600 bg-sky-50 text-sky-800 font-semibold'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Pressure */}
              <div className="space-y-2 pt-3 border-t border-slate-100">
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor="lab-pressure"
                    className="inline-flex items-center gap-1.5 font-semibold text-slate-700"
                  >
                    <Gauge className="h-4 w-4 text-sky-600" />
                    Áp suất buồng thí nghiệm
                  </label>
                  <span className="font-mono-num text-sm font-bold text-slate-900">
                    {pressure.toFixed(1)} atm
                  </span>
                </div>
                <input
                  id="lab-pressure"
                  type="range"
                  min={0.2}
                  max={5.0}
                  step={0.2}
                  value={pressure}
                  onChange={(e) => setPressure(Number(e.target.value))}
                  className="lab-slider w-full"
                />
                <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                  {[
                    { label: 'Thấp 0.4', val: 0.4 },
                    { label: 'Chuẩn 1.0', val: 1.0 },
                    { label: 'Cao 3.0', val: 3.0 }
                  ].map((p) => (
                    <button
                      key={p.val}
                      onClick={() => setPressure(p.val)}
                      className={`py-1 rounded-md text-[11px] font-mono-num font-medium border transition-colors ${
                        Math.abs(pressure - p.val) < 0.05
                          ? 'border-sky-600 bg-sky-50 text-sky-800 font-semibold'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Environment */}
              <div className="space-y-2 pt-3 border-t border-slate-100">
                <div className="text-xs font-semibold text-slate-700">Môi trường buồng Lab</div>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { id: 'air', label: 'Không khí', icon: Wind },
                      { id: 'water', label: 'Nước / Ẩm', icon: Droplets },
                      { id: 'acid', label: 'Axit loãng', icon: Flame },
                      { id: 'vacuum', label: 'Chân không', icon: Atom }
                    ] as const
                  ).map(({ id, label, icon: Icon }) => (
                    <button
                      key={id}
                      onClick={() => setEnvironment(id)}
                      className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                        environment === id
                          ? 'border-sky-600 bg-sky-50 text-sky-800'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      {label}
                    </button>
                  ))}
                </div>
                <p className="text-[11px] text-slate-500">
                  Hiện tại: <strong>{getEnvironmentLabelVi(environment)}</strong>
                </p>
              </div>
            </div>

            {/* Selected Cat Inspector */}
            <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3.5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-base font-bold text-slate-900">
                  Quan Sát Mèo Đang Chọn
                </h2>
                {selectedInst && (
                  <button
                    onClick={() => removeInstanceFromLab(selectedInst.instanceId)}
                    className="text-xs font-medium text-slate-500 hover:text-rose-600 transition-colors"
                  >
                    Đưa khỏi Lab
                  </button>
                )}
              </div>

              {selectedElement && selectedInst && selectedCare ? (
                <>
                  <div className="flex items-center gap-3.5">
                    <CatAvatarSvg
                      color={selectedElement.color}
                      secondaryColor={selectedElement.secondaryColor}
                      bellyColor={selectedElement.bellyColor}
                      hasEyelashes={selectedElement.hasEyelashes}
                      innateAccessory={selectedElement.innateAccessory}
                      equippedAccessory={progress.equippedAccessories[selectedElement.symbol] ?? null}
                      isCarbonSplit={selectedElement.isCarbonSplit}
                      heightScale={selectedElement.heightScale}
                      physicalState={computePhysicalState(
                        selectedElement.meltingPoint,
                        selectedElement.boilingPoint,
                        temperature,
                        pressure
                      )}
                      emotion={selectedInst.emotion}
                      injured={selectedCare.injury > 0}
                      size={70}
                    />
                    <div className="min-w-0">
                      <div className="font-display text-lg font-bold text-slate-900 leading-tight">
                        {selectedElement.nameVi} ({selectedElement.symbol})
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5">
                        {getStateLabelVi(
                          computePhysicalState(
                            selectedElement.meltingPoint,
                            selectedElement.boilingPoint,
                            temperature,
                            pressure
                          )
                        )}{' '}
                        · {getEmotionLabelVi(selectedCare.injury > 0 ? 'sad' : selectedInst.emotion)}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 font-mono-num">
                        No: {selectedCare.hunger}% ·{' '}
                        {selectedCare.injury >= 2
                          ? `Thương nặng (${selectedCare.injury})`
                          : selectedCare.injury === 1
                          ? 'Bị thương nhẹ (1)'
                          : 'Khỏe mạnh'}
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">
                    {selectedElement.grade68Fact}
                  </p>

                  {selectedElement.attractedTo.length > 0 && (
                    <div className="text-xs text-slate-600">
                      <span className="font-semibold text-slate-800">Thích kết đôi với: </span>
                      <span className="font-mono-num">
                        {selectedElement.attractedTo.join(', ')}
                      </span>
                    </div>
                  )}

                  <div className="flex items-center gap-2 pt-1">
                    <button
                      onClick={() => {
                        setCareInitialSymbol(selectedElement.symbol);
                        setActiveModal('accessories');
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap"
                    >
                      <ShoppingBag className="h-3.5 w-3.5 text-sky-600" />
                      Mặc phụ kiện
                    </button>
                    <button
                      onClick={() => {
                        setCareInitialSymbol(selectedElement.symbol);
                        setActiveModal('care');
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap"
                    >
                      <HeartPulse className="h-3.5 w-3.5 text-emerald-600" />
                      Chăm sóc
                    </button>
                  </div>
                </>
              ) : selectedCompound && selectedInst ? (
                <>
                  <div className="flex items-center gap-3.5">
                    <CatAvatarSvg
                      color={selectedCompound.color}
                      secondaryColor={selectedCompound.secondaryColor}
                      bellyColor={selectedCompound.bellyColor}
                      physicalState={computePhysicalState(
                        selectedCompound.meltingPoint,
                        selectedCompound.boilingPoint,
                        temperature,
                        pressure
                      )}
                      size={70}
                    />
                    <div>
                      <div className="font-display text-lg font-bold text-slate-900">
                        {selectedCompound.nameVi} ({selectedCompound.formula})
                      </div>
                      <div className="text-xs font-mono-num text-sky-700 font-semibold mt-0.5">
                        {selectedCompound.equation}
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {selectedCompound.description}
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    <strong className="text-slate-800">Ứng dụng: </strong>
                    {selectedCompound.dailyUse}
                  </p>
                </>
              ) : (
                <p className="text-xs text-slate-500 py-2">
                  Nhấn vào một chú mèo trong Phòng Thí Nghiệm để xem trạng thái vật lý, cảm xúc và
                  kiến thức hóa học lớp 6–8.
                </p>
              )}
            </div>

            {/* Compact Lab Event Feed */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5">
              <h3 className="text-xs font-semibold text-slate-700">Nhật ký thí nghiệm</h3>
              <ul className="space-y-2 max-h-36 overflow-y-auto pr-1">
                {logs.slice(0, 5).map((log) => (
                  <li key={log.id} className="text-xs text-slate-600 leading-snug flex gap-2">
                    <span className="font-mono-num text-[11px] text-slate-400 shrink-0">
                      {log.time}
                    </span>
                    <span
                      className={
                        log.type === 'reaction'
                          ? 'text-sky-800 font-medium'
                          : log.type === 'reward'
                          ? 'text-emerald-800 font-medium'
                          : 'text-slate-700'
                      }
                    >
                      {log.text}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white mt-6">
        <div className="mx-auto max-w-[1380px] px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <span>
            Mèo Nguyên Tố Lab · Game giáo dục Hóa học lớp 6–8 hoàn toàn miễn phí, không nạp tiền
          </span>
          <button
            onClick={handleResetProgress}
            className="inline-flex items-center gap-1.5 text-slate-500 hover:text-slate-900 transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Đặt lại tiến độ
          </button>
        </div>
      </footer>

      {/* MODALS */}
      {activeModal === 'mission' && (
        <MissionModal
          unlockedElements={progress.unlockedElements}
          catCare={progress.catCare}
          equippedAccessories={progress.equippedAccessories}
          onClose={() => setActiveModal(null)}
          onComplete={handleMissionComplete}
          onOpenCare={() => {
            setCareInitialSymbol(undefined);
            setActiveModal('care');
          }}
        />
      )}

      {(activeModal === 'periodic' || activeModal === 'compounds') && (
        <PeriodicCollectionModal
          initialTab={activeModal === 'compounds' ? 'compounds' : 'elements'}
          unlockedElements={progress.unlockedElements}
          discoveredCompounds={progress.discoveredCompounds}
          equippedAccessories={progress.equippedAccessories}
          temperature={temperature}
          pressure={pressure}
          onClose={() => setActiveModal(null)}
          onDropElementToLab={dropElementToLab}
          onDropCompoundToLab={dropCompoundToLab}
        />
      )}

      {(activeModal === 'care' || activeModal === 'accessories') && (
        <ShopCareModal
          coins={progress.coins}
          unlockedElements={progress.unlockedElements}
          catCare={progress.catCare}
          foodInventory={progress.foodInventory}
          ownedAccessories={progress.ownedAccessories}
          equippedAccessories={progress.equippedAccessories}
          initialSymbol={careInitialSymbol}
          initialTab={activeModal === 'accessories' ? 'accessories' : 'care'}
          onClose={() => setActiveModal(null)}
          onBuyFood={handleBuyFood}
          onHealCat={handleHealCat}
          onBuyAccessory={handleBuyAccessory}
          onEquipAccessory={handleEquipAccessory}
          onOpenMissionForCoins={() => setActiveModal('mission')}
        />
      )}
    </div>
  );
}
