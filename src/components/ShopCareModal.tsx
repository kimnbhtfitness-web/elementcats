import React, { useState } from 'react';
import { Bandage, Coins, HeartPulse, Utensils, X } from 'lucide-react';
import { ELEMENT_MAP } from '../data/elements';
import { CatCareState } from '../types';
import { getEmotionLabelVi } from '../utils/chemistry';
import { CatAvatarSvg } from './CatAvatarSvg';

export interface CareItem {
  id: string;
  name: string;
  type: 'food' | 'heal';
  cost: number;
  amount: number;
  desc: string;
}

export const CARE_ITEMS: CareItem[] = [
  {
    id: 'snack_fish',
    name: 'Cá khô Khoa học',
    type: 'food',
    cost: 15,
    amount: 32,
    desc: 'Hồi +32% độ no cho mèo sau giờ thí nghiệm.'
  },
  {
    id: 'atomic_milk',
    name: 'Sữa Nguyên Tử',
    type: 'food',
    cost: 25,
    amount: 65,
    desc: 'Hồi +65% độ no và giúp mèo thêm phấn chấn.'
  },
  {
    id: 'balanced_pate',
    name: 'Tiệc Pate Cân Bằng',
    type: 'food',
    cost: 40,
    amount: 100,
    desc: 'No căng 100% và đưa tâm trạng về Vui vẻ ngay lập tức.'
  },
  {
    id: 'lab_bandage',
    name: 'Băng cá nhân Lab',
    type: 'heal',
    cost: 20,
    amount: 1,
    desc: 'Giảm 1 mức chấn thương giúp mèo mau bình phục.'
  },
  {
    id: 'neutralize_potion',
    name: 'Dung dịch Trung Hòa & Dưỡng thương',
    type: 'heal',
    cost: 35,
    amount: 3,
    desc: 'Chữa lành hoàn toàn chấn thương để mèo sẵn sàng đi nhiệm vụ lại!'
  }
];

interface ShopCareModalProps {
  coins: number;
  unlockedElements: string[];
  catCare: Record<string, CatCareState>;
  initialSymbol?: string;
  onClose: () => void;
  onBuyCare: (symbol: string, item: CareItem) => string;
  onOpenMissionForCoins: () => void;
}

export const ShopCareModal: React.FC<ShopCareModalProps> = ({
  coins,
  unlockedElements,
  catCare,
  initialSymbol,
  onClose,
  onBuyCare,
  onOpenMissionForCoins
}) => {
  const [selectedSymbol, setSelectedSymbol] = useState<string>(
    initialSymbol && unlockedElements.includes(initialSymbol)
      ? initialSymbol
      : unlockedElements[0] ?? 'H'
  );
  const [feedback, setFeedback] = useState<string>('');

  const el = ELEMENT_MAP[selectedSymbol] ?? ELEMENT_MAP['H'];
  const care = catCare[selectedSymbol] ?? {
    hunger: 100,
    injury: 0,
    emotion: 'happy' as const
  };

  const handleUseItem = (item: CareItem) => {
    const msg = onBuyCare(selectedSymbol, item);
    setFeedback(msg);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Cửa hàng Chăm sóc và Dưỡng thương"
    >
      <div className="w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              Trạm Chăm Sóc & Cửa Hàng Xu Mèo
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              100% miễn phí bằng Xu mèo kiếm được khi chơi · Không nạp tiền
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5 font-mono-num text-sm font-bold text-amber-700">
              <Coins className="h-4 w-4 text-amber-500" />
              {coins} xu
            </div>
            <button
              onClick={onClose}
              className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
              aria-label="Đóng trạm chăm sóc"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Left: Select Cat */}
          <div className="md:col-span-5 space-y-2.5">
            <div className="text-xs font-semibold text-slate-600">
              Chọn chú mèo cần chăm sóc ({unlockedElements.length})
            </div>
            <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
              {unlockedElements.map((sym) => {
                const itemEl = ELEMENT_MAP[sym];
                if (!itemEl) return null;
                const itemCare = catCare[sym] ?? {
                  hunger: 100,
                  injury: 0,
                  emotion: 'happy' as const
                };
                const isSelected = sym === selectedSymbol;

                return (
                  <button
                    key={sym}
                    onClick={() => {
                      setSelectedSymbol(sym);
                      setFeedback('');
                    }}
                    className={`w-full flex items-center gap-3 rounded-xl border p-2.5 text-left transition-all ${
                      isSelected
                        ? 'border-sky-600 bg-sky-50/70 ring-1 ring-sky-600'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <CatAvatarSvg
                      symbol={itemEl.symbol}
                      color={itemEl.color}
                      secondaryColor={itemEl.secondaryColor}
                      bellyColor={itemEl.bellyColor}
                      hasFangs={itemEl.hasFangs}
                      emotion={itemCare.emotion}
                      injured={itemCare.injury > 0}
                      size={44}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-slate-900 truncate">
                          {itemEl.nameVi} ({itemEl.symbol})
                        </span>
                        <span className="font-mono-num text-xs text-slate-500">
                          No {itemCare.hunger}%
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {itemCare.injury > 0
                          ? `Đang dưỡng thương (mức ${itemCare.injury})`
                          : itemCare.hunger < 40
                          ? 'Đang đói bụng'
                          : 'Khỏe mạnh'}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Selected Cat Status & Items */}
          <div className="md:col-span-7 space-y-5">
            {/* Status card */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex items-center gap-4">
              <CatAvatarSvg
                symbol={el.symbol}
                color={el.color}
                secondaryColor={el.secondaryColor}
                bellyColor={el.bellyColor}
                hasFangs={el.hasFangs}
                emotion={care.emotion}
                injured={care.injury > 0}
                size={68}
              />
              <div className="flex-1 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-bold text-slate-900">
                    {el.nameVi} ({el.symbol})
                  </h3>
                  <span className="text-xs font-medium text-slate-600">
                    Cảm xúc: <strong>{getEmotionLabelVi(care.emotion)}</strong>
                  </span>
                </div>

                {/* Hunger meter */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600">Độ no</span>
                    <span className="font-mono-num font-semibold text-slate-800">
                      {care.hunger}%
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full transition-all ${
                        care.hunger < 35 ? 'bg-amber-500' : 'bg-emerald-500'
                      }`}
                      style={{ width: `${care.hunger}%` }}
                    />
                  </div>
                </div>

                <div className="text-xs text-slate-600">
                  Sức khỏe:{' '}
                  <strong className={care.injury > 0 ? 'text-amber-700' : 'text-emerald-700'}>
                    {care.injury > 0
                      ? `Đang dưỡng thương (mất ${care.injury} mức) — cần hồi phục để đi nhiệm vụ`
                      : 'Khỏe mạnh hoàn toàn'}
                  </strong>
                </div>
              </div>
            </div>

            {feedback && (
              <div className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs font-medium text-sky-900">
                {feedback}
              </div>
            )}

            {/* Food section */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                  <Utensils className="h-4 w-4 text-sky-600" />
                  Thức ăn cho mèo
                </h4>
                <span className="text-xs text-slate-500">
                  Lưu ý: Ép ăn khi đã no (≥ 90%) sẽ khiến mèo khó chịu!
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2">
                {CARE_ITEMS.filter((i) => i.type === 'food').map((item) => {
                  const canAfford = coins >= item.cost;
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3"
                    >
                      <div>
                        <div className="text-sm font-semibold text-slate-900">{item.name}</div>
                        <div className="text-xs text-slate-500">{item.desc}</div>
                      </div>
                      <button
                        disabled={!canAfford}
                        onClick={() => handleUseItem(item)}
                        className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors font-mono-num ${
                          canAfford
                            ? 'bg-sky-600 text-white hover:bg-sky-700'
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        Cho ăn · {item.cost} xu
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Healing section */}
            <div className="space-y-2">
              <h4 className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                <HeartPulse className="h-4 w-4 text-emerald-600" />
                Dưỡng thương & Hồi phục
              </h4>
              <div className="grid grid-cols-1 gap-2">
                {CARE_ITEMS.filter((i) => i.type === 'heal').map((item) => {
                  const canAfford = coins >= item.cost;
                  const needsHeal = care.injury > 0;
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3"
                    >
                      <div className="flex items-start gap-2.5">
                        <Bandage className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
                        <div>
                          <div className="text-sm font-semibold text-slate-900">{item.name}</div>
                          <div className="text-xs text-slate-500">{item.desc}</div>
                        </div>
                      </div>
                      <button
                        disabled={!canAfford || !needsHeal}
                        onClick={() => handleUseItem(item)}
                        className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors font-mono-num ${
                          canAfford && needsHeal
                            ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        {needsHeal ? `Hồi phục · ${item.cost} xu` : 'Đã khỏe'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {coins < 20 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 flex items-center justify-between gap-3">
                <span className="text-xs text-amber-900">
                  Thiếu Xu mèo? Làm nhanh 1 lượt Trắc nghiệm Hóa học lớp 6–8 để kiếm thêm xu miễn
                  phí nhé!
                </span>
                <button
                  onClick={() => {
                    onClose();
                    onOpenMissionForCoins();
                  }}
                  className="px-3.5 py-2 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 transition-colors whitespace-nowrap shrink-0"
                >
                  Kiếm xu ngay
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
