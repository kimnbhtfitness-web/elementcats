import React, { useState } from 'react';
import {
  Check,
  Coins,
  HeartPulse,
  ShoppingBag,
  Sparkles,
  Utensils,
  X
} from 'lucide-react';
import { ACCESSORIES, FOOD_ITEMS, HEAL_ITEMS } from '../data/accessories';
import { ELEMENT_MAP } from '../data/elements';
import { CatCareState, PurchasableAccessoryId } from '../types';
import { computePhysicalState, getEmotionLabelVi } from '../utils/chemistry';
import { CatAvatarSvg } from './CatAvatarSvg';

interface ShopCareModalProps {
  coins: number;
  unlockedElements: string[];
  catCare: Record<string, CatCareState>;
  foodInventory: Record<string, number>;
  ownedAccessories: PurchasableAccessoryId[];
  equippedAccessories: Record<string, PurchasableAccessoryId | null>;
  initialSymbol?: string;
  initialTab?: 'care' | 'accessories';
  onClose: () => void;
  onBuyFood: (foodId: string) => string;
  onHealCat: (symbol: string, healId: string) => string;
  onBuyAccessory: (accId: PurchasableAccessoryId, equipToSymbol: string) => string;
  onEquipAccessory: (symbol: string, accId: PurchasableAccessoryId | null) => void;
  onOpenMissionForCoins: () => void;
}

export const ShopCareModal: React.FC<ShopCareModalProps> = ({
  coins,
  unlockedElements,
  catCare,
  foodInventory,
  ownedAccessories,
  equippedAccessories,
  initialSymbol,
  initialTab = 'care',
  onClose,
  onBuyFood,
  onHealCat,
  onBuyAccessory,
  onEquipAccessory,
  onOpenMissionForCoins
}) => {
  const [tab, setTab] = useState<'care' | 'accessories'>(initialTab);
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
  const currentEquipped = equippedAccessories[selectedSymbol] ?? null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Cửa hàng Chăm sóc và Phụ kiện"
    >
      <div className="w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              Cửa Hàng Xu Mèo · Chăm Sóc & Phụ Kiện
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Mua đồ ăn (kéo thả vào mèo trong Lab), hồi phục và mặc phụ kiện bằng Xu mèo miễn phí
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              <button
                onClick={() => {
                  setTab('care');
                  setFeedback('');
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  tab === 'care'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Đồ ăn & Hồi phục
              </button>
              <button
                onClick={() => {
                  setTab('accessories');
                  setFeedback('');
                }}
                className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  tab === 'accessories'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <ShoppingBag className="h-3.5 w-3.5" />
                Phụ kiện ({ownedAccessories.length}/{ACCESSORIES.length})
              </button>
            </div>

            <div className="flex items-center gap-1.5 font-mono-num text-sm font-bold text-amber-700">
              <Coins className="h-4 w-4 text-amber-500" />
              {coins} xu
            </div>

            <button
              onClick={onClose}
              className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
              aria-label="Đóng cửa hàng"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Left: Select Cat */}
          <div className="md:col-span-5 space-y-2.5">
            <div className="text-xs font-semibold text-slate-600">
              Chọn chú mèo ({unlockedElements.length})
            </div>
            <div className="space-y-2 max-h-[450px] overflow-y-auto pr-1">
              {unlockedElements.map((sym) => {
                const itemEl = ELEMENT_MAP[sym];
                if (!itemEl) return null;
                const itemCare = catCare[sym] ?? {
                  hunger: 100,
                  injury: 0,
                  emotion: 'happy' as const
                };
                const isSelected = sym === selectedSymbol;
                const pState = computePhysicalState(itemEl.meltingPoint, itemEl.boilingPoint, 25, 1);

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
                      color={itemEl.color}
                      secondaryColor={itemEl.secondaryColor}
                      bellyColor={itemEl.bellyColor}
                      hasEyelashes={itemEl.hasEyelashes}
                      innateAccessory={itemEl.innateAccessory}
                      equippedAccessory={equippedAccessories[sym] ?? null}
                      isCarbonSplit={itemEl.isCarbonSplit}
                      heightScale={itemEl.heightScale}
                      physicalState={pState}
                      emotion={itemCare.emotion}
                      injured={itemCare.injury > 0}
                      size={46}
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
                        {itemCare.injury >= 2
                          ? `Bị thương nặng (${itemCare.injury}) · Khóa nhiệm vụ`
                          : itemCare.injury === 1
                          ? 'Hơi buồn (mất 1 mạng)'
                          : 'Khỏe mạnh'}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Preview + Shop Actions */}
          <div className="md:col-span-7 space-y-5">
            {/* Live Preview Card */}
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex items-center gap-4">
              <CatAvatarSvg
                color={el.color}
                secondaryColor={el.secondaryColor}
                bellyColor={el.bellyColor}
                hasEyelashes={el.hasEyelashes}
                innateAccessory={el.innateAccessory}
                equippedAccessory={currentEquipped}
                isCarbonSplit={el.isCarbonSplit}
                heightScale={el.heightScale}
                physicalState={computePhysicalState(el.meltingPoint, el.boilingPoint, 25, 1)}
                emotion={care.emotion}
                injured={care.injury > 0}
                size={76}
              />
              <div className="flex-1 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-lg font-bold text-slate-900">
                    {el.nameVi} ({el.symbol})
                  </h3>
                  <span className="text-xs font-medium text-slate-600">
                    Cảm xúc: <strong>{getEmotionLabelVi(care.injury > 0 ? 'sad' : care.emotion)}</strong>
                  </span>
                </div>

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
                  <strong
                    className={
                      care.injury >= 2
                        ? 'text-rose-700'
                        : care.injury === 1
                        ? 'text-amber-700'
                        : 'text-emerald-700'
                    }
                  >
                    {care.injury >= 2
                      ? `Mất ${care.injury} mạng — tạm khóa nhiệm vụ đến khi hồi phục`
                      : care.injury === 1
                      ? 'Mất 1 mạng (mặt buồn, đi chậm · vẫn đi nhiệm vụ được)'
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

            {tab === 'care' ? (
              <>
                {/* Buy food into bag (to drag-feed in Lab!) */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                      <Utensils className="h-4 w-4 text-sky-600" />
                      Mua đồ ăn vào Túi (kéo thả cho mèo trong Lab)
                    </h4>
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {FOOD_ITEMS.map((item) => {
                      const canAfford = coins >= item.cost;
                      const count = foodInventory[item.id] ?? 0;
                      return (
                        <div
                          key={item.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3"
                        >
                          <div>
                            <div className="text-sm font-semibold text-slate-900">
                              {item.name}{' '}
                              <span className="font-mono-num text-xs font-medium text-sky-700 ml-1">
                                (Đang có: {count})
                              </span>
                            </div>
                            <div className="text-xs text-slate-500">{item.desc}</div>
                          </div>
                          <button
                            disabled={!canAfford}
                            onClick={() => setFeedback(onBuyFood(item.id))}
                            className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors font-mono-num ${
                              canAfford
                                ? 'bg-sky-600 text-white hover:bg-sky-700'
                                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                            }`}
                          >
                            Mua · {item.cost} xu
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
                    Hồi phục chấn thương cho {el.nameVi}
                  </h4>
                  <div className="grid grid-cols-1 gap-2">
                    {HEAL_ITEMS.map((item) => {
                      const canAfford = coins >= item.cost;
                      const needsHeal = care.injury > 0;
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
                            disabled={!canAfford || !needsHeal}
                            onClick={() => setFeedback(onHealCat(selectedSymbol, item.id))}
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
              </>
            ) : (
              /* ACCESSORIES TAB */
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                    <Sparkles className="h-4 w-4 text-sky-600" />
                    Phụ kiện cho {el.nameVi} ({el.symbol})
                  </h4>
                  {currentEquipped && (
                    <button
                      onClick={() => {
                        onEquipAccessory(selectedSymbol, null);
                        setFeedback(`Đã tháo phụ kiện cho Mèo ${el.nameVi}.`);
                      }}
                      className="text-xs font-semibold text-slate-500 hover:text-rose-600"
                    >
                      Tháo phụ kiện đang mặc
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {ACCESSORIES.map((acc) => {
                    const owned = ownedAccessories.includes(acc.id);
                    const equippedHere = currentEquipped === acc.id;
                    const canAfford = coins >= acc.cost;

                    return (
                      <div
                        key={acc.id}
                        className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 ${
                          equippedHere
                            ? 'border-sky-600 bg-sky-50/60'
                            : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <CatAvatarSvg
                            color={el.color}
                            secondaryColor={el.secondaryColor}
                            bellyColor={el.bellyColor}
                            hasEyelashes={el.hasEyelashes}
                            innateAccessory={el.innateAccessory}
                            equippedAccessory={acc.id}
                            isCarbonSplit={el.isCarbonSplit}
                            heightScale={el.heightScale}
                            size={48}
                            className="shrink-0"
                          />
                          <div>
                            <div className="text-sm font-semibold text-slate-900">{acc.name}</div>
                            <p className="text-xs text-slate-500 leading-snug mt-0.5">{acc.desc}</p>
                          </div>
                        </div>

                        <div className="flex items-center justify-end">
                          {owned ? (
                            <button
                              onClick={() => {
                                onEquipAccessory(selectedSymbol, equippedHere ? null : acc.id);
                                setFeedback(
                                  equippedHere
                                    ? `Đã tháo ${acc.name} khỏi Mèo ${el.nameVi}.`
                                    : `Đã mặc ${acc.name} cho Mèo ${el.nameVi}!`
                                );
                              }}
                              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                                equippedHere
                                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                                  : 'bg-slate-900 text-white hover:bg-slate-800'
                              }`}
                            >
                              {equippedHere && <Check className="h-3.5 w-3.5" />}
                              {equippedHere ? 'Đang mặc (Tháo)' : 'Mặc cho mèo'}
                            </button>
                          ) : (
                            <button
                              disabled={!canAfford}
                              onClick={() => setFeedback(onBuyAccessory(acc.id, selectedSymbol))}
                              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold font-mono-num transition-colors ${
                                canAfford
                                  ? 'bg-sky-600 text-white hover:bg-sky-700'
                                  : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                              }`}
                            >
                              Mua & Mặc · {acc.cost} xu
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {coins < 20 && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 flex items-center justify-between gap-3">
                <span className="text-xs text-amber-900">
                  Thiếu Xu mèo? Chơi ngay Trắc nghiệm hoặc Tìm Thức Ăn để kiếm thêm xu miễn phí!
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
