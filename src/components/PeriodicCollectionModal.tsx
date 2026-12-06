import React, { useState } from 'react';
import { FlaskConical, Plus, Sparkles, X } from 'lucide-react';
import { COMPOUNDS } from '../data/compounds';
import { ELEMENTS, RARITY_INFO } from '../data/elements';
import { CompoundDef, ElementCatDef, PurchasableAccessoryId } from '../types';
import { computePhysicalState, getStateLabelVi } from '../utils/chemistry';
import { CatAvatarSvg } from './CatAvatarSvg';

interface PeriodicCollectionModalProps {
  initialTab?: 'elements' | 'compounds';
  unlockedElements: string[];
  discoveredCompounds: string[];
  equippedAccessories: Record<string, PurchasableAccessoryId | null>;
  temperature: number;
  pressure: number;
  onClose: () => void;
  onDropElementToLab: (symbol: string) => void;
  onDropCompoundToLab: (compoundId: string) => void;
}

export const PeriodicCollectionModal: React.FC<PeriodicCollectionModalProps> = ({
  initialTab = 'elements',
  unlockedElements,
  discoveredCompounds,
  equippedAccessories,
  temperature,
  pressure,
  onClose,
  onDropElementToLab,
  onDropCompoundToLab
}) => {
  const [tab, setTab] = useState<'elements' | 'compounds'>(initialTab);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [selectedEl, setSelectedEl] = useState<ElementCatDef | null>(
    ELEMENTS.find((e) => unlockedElements.includes(e.symbol)) ?? ELEMENTS[0]
  );
  const [selectedComp, setSelectedComp] = useState<CompoundDef | null>(
    COMPOUNDS.find((c) => discoveredCompounds.includes(c.id)) ?? null
  );

  const unlockedSet = new Set(unlockedElements);
  const discoveredSet = new Set(discoveredCompounds);

  const filteredElements =
    categoryFilter === 'all'
      ? ELEMENTS
      : ELEMENTS.filter((e) => {
          if (categoryFilter === 'metal') {
            return e.category.includes('Kim loại') || e.category === 'Họ Actini';
          }
          if (categoryFilter === 'nonmetal') {
            return (
              e.category === 'Phi kim' ||
              e.category === 'Halogen' ||
              e.category === 'Á kim'
            );
          }
          return e.category === 'Khí hiếm';
        });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Bảng Tuần Hoàn và Bộ Sưu Tập Hợp Chất"
    >
      <div className="w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        {/* Top bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              Bảng Tuần Hoàn & Thư Viện Hợp Chất
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Đã mở khóa{' '}
              <span className="font-mono-num font-semibold text-slate-800">
                {unlockedElements.length}/{ELEMENTS.length}
              </span>{' '}
              nguyên tố ·{' '}
              <span className="font-mono-num font-semibold text-slate-800">
                {discoveredCompounds.length}/{COMPOUNDS.length}
              </span>{' '}
              hợp chất
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              <button
                onClick={() => setTab('elements')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  tab === 'elements'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Bảng Tuần Hoàn ({unlockedElements.length}/{ELEMENTS.length})
              </button>
              <button
                onClick={() => setTab('compounds')}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  tab === 'compounds'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Hợp Chất ({discoveredCompounds.length}/{COMPOUNDS.length})
              </button>
            </div>
            <button
              onClick={onClose}
              className="flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors"
              aria-label="Đóng bảng tuần hoàn"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {tab === 'elements' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left: Periodic Cards Grid */}
              <div className="lg:col-span-8 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                    {[
                      { id: 'all', label: 'Tất cả' },
                      { id: 'metal', label: 'Kim loại' },
                      { id: 'nonmetal', label: 'Phi kim & Á kim' },
                      { id: 'noble', label: 'Khí hiếm' }
                    ].map((f) => (
                      <button
                        key={f.id}
                        onClick={() => setCategoryFilter(f.id)}
                        className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                          categoryFilter === f.id
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <span className="text-xs text-slate-500">
                    Màu sắc đúng dạng đơn chất nguyên chất ngoài đời
                  </span>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
                  {filteredElements.map((el) => {
                    const isUnlocked = unlockedSet.has(el.symbol);
                    const isSelected = selectedEl?.symbol === el.symbol;
                    const pState = computePhysicalState(
                      el.meltingPoint,
                      el.boilingPoint,
                      temperature,
                      pressure
                    );

                    return (
                      <button
                        key={el.symbol}
                        onClick={() => setSelectedEl(el)}
                        className={`relative flex flex-col items-center rounded-xl border p-2.5 text-center transition-all ${
                          isUnlocked
                            ? isSelected
                              ? 'border-sky-600 bg-sky-50/70 ring-1 ring-sky-600'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                            : isSelected
                            ? 'border-slate-500 bg-slate-800 text-slate-200'
                            : 'border-slate-200 bg-slate-100/90 text-slate-400 hover:bg-slate-200/70'
                        }`}
                      >
                        <div className="w-full flex items-center justify-between text-[10px] font-mono-num">
                          <span className={isUnlocked ? 'text-slate-500' : 'text-slate-400'}>
                            {el.atomicNumber}
                          </span>
                          <span className={isUnlocked ? 'text-slate-500' : 'text-slate-400'}>
                            {isUnlocked ? el.symbol : '?'}
                          </span>
                        </div>
                        <CatAvatarSvg
                          color={el.color}
                          secondaryColor={el.secondaryColor}
                          bellyColor={el.bellyColor}
                          hasEyelashes={el.hasEyelashes}
                          innateAccessory={el.innateAccessory}
                          equippedAccessory={isUnlocked ? equippedAccessories[el.symbol] ?? null : null}
                          isCarbonSplit={el.isCarbonSplit}
                          heightScale={el.heightScale}
                          physicalState={pState}
                          locked={!isUnlocked}
                          size={50}
                          className="my-1"
                        />
                        <div
                          className={`text-xs font-semibold truncate w-full ${
                            isUnlocked ? 'text-slate-900' : 'text-slate-500'
                          }`}
                        >
                          {isUnlocked ? el.nameVi : 'Chưa mở'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right: Element Inspector */}
              <div className="lg:col-span-4">
                {selectedEl && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 space-y-4 sticky top-0">
                    {unlockedSet.has(selectedEl.symbol) ? (
                      <>
                        <div className="flex items-center gap-4">
                          <CatAvatarSvg
                            color={selectedEl.color}
                            secondaryColor={selectedEl.secondaryColor}
                            bellyColor={selectedEl.bellyColor}
                            hasEyelashes={selectedEl.hasEyelashes}
                            innateAccessory={selectedEl.innateAccessory}
                            equippedAccessory={equippedAccessories[selectedEl.symbol] ?? null}
                            isCarbonSplit={selectedEl.isCarbonSplit}
                            heightScale={selectedEl.heightScale}
                            physicalState={computePhysicalState(
                              selectedEl.meltingPoint,
                              selectedEl.boilingPoint,
                              temperature,
                              pressure
                            )}
                            size={78}
                          />
                          <div>
                            <div className="text-xs font-mono-num text-slate-500">
                              Ô số {selectedEl.atomicNumber} · Chu kì {selectedEl.period} · Nhóm{' '}
                              {selectedEl.group}
                            </div>
                            <h3 className="font-display text-xl font-bold text-slate-900">
                              {selectedEl.nameVi} ({selectedEl.symbol})
                            </h3>
                            <div className="text-xs text-slate-600 mt-0.5">
                              {selectedEl.category} ·{' '}
                              <span className={RARITY_INFO[selectedEl.rarity].colorClass}>
                                {RARITY_INFO[selectedEl.rarity].label}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-xs border-y border-slate-200 py-3">
                          <div>
                            <span className="text-slate-500 block">Nóng chảy</span>
                            <strong className="font-mono-num text-slate-900">
                              {selectedEl.meltingPoint}°C
                            </strong>
                          </div>
                          <div>
                            <span className="text-slate-500 block">Nhiệt độ sôi</span>
                            <strong className="font-mono-num text-slate-900">
                              {selectedEl.boilingPoint}°C
                            </strong>
                          </div>
                          <div>
                            <span className="text-slate-500 block">Trạng thái ở 25°C</span>
                            <strong className="text-slate-900">
                              {getStateLabelVi(
                                computePhysicalState(
                                  selectedEl.meltingPoint,
                                  selectedEl.boilingPoint,
                                  25,
                                  1
                                )
                              )}
                            </strong>
                          </div>
                          <div>
                            <span className="text-slate-500 block">Đặc tính nổi bật</span>
                            <strong className="text-slate-900">
                              {selectedEl.bonusHearts > 0
                                ? '+1 Trái tim thưởng'
                                : selectedEl.avoidsWater
                                ? 'Né tránh H₂O'
                                : selectedEl.easygoing
                                ? 'Mèo dễ tính'
                                : 'Bền vững'}
                            </strong>
                          </div>
                        </div>

                        <div className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
                          <div>
                            <span className="font-semibold text-slate-900">
                              Kiến thức lớp 6–8:{' '}
                            </span>
                            {selectedEl.grade68Fact}
                          </div>
                          <div>
                            <span className="font-semibold text-slate-900">Ứng dụng thực tế: </span>
                            {selectedEl.dailyUse}
                          </div>
                          <div>
                            <span className="font-semibold text-slate-900">Đặc trưng mèo: </span>
                            {selectedEl.personality}
                          </div>
                        </div>

                        <button
                          onClick={() => {
                            onDropElementToLab(selectedEl.symbol);
                            onClose();
                          }}
                          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 transition-colors"
                        >
                          <Plus className="h-4 w-4" />
                          Thả vào Phòng Thí Nghiệm
                        </button>
                      </>
                    ) : (
                      <div className="text-center py-6 space-y-3">
                        <CatAvatarSvg
                          color="#94A3B8"
                          secondaryColor="#64748B"
                          locked
                          size={78}
                          className="mx-auto"
                        />
                        <div className="space-y-1">
                          <div className="text-xs font-mono-num text-slate-500">
                            Ô số {selectedEl.atomicNumber} · {selectedEl.category}
                          </div>
                          <h3 className="font-display text-lg font-bold text-slate-900">
                            Nguyên tố bí ẩn (?)
                          </h3>
                          <p className="text-xs text-slate-600 leading-relaxed">
                            Độ hiếm ngoài đời:{' '}
                            <strong className={RARITY_INFO[selectedEl.rarity].colorClass}>
                              {RARITY_INFO[selectedEl.rarity].label}
                            </strong>
                            . Hoàn thành nhiệm vụ chạy Lab, Tìm Thức Ăn hoặc Trắc nghiệm để mở
                            khóa miễn phí!
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* TAB 2: COMPOUND COLLECTION */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-8">
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {COMPOUNDS.map((comp) => {
                    const isFound = discoveredSet.has(comp.id);
                    const isSelected = selectedComp?.id === comp.id;

                    return (
                      <button
                        key={comp.id}
                        onClick={() => setSelectedComp(comp)}
                        className={`flex flex-col items-center rounded-xl border p-3 text-center transition-all ${
                          isFound
                            ? isSelected
                              ? 'border-sky-600 bg-sky-50/70 ring-1 ring-sky-600'
                              : 'border-slate-200 bg-white hover:border-slate-300'
                            : isSelected
                            ? 'border-slate-500 bg-slate-800 text-slate-200'
                            : 'border-slate-200 bg-slate-100/90 text-slate-400 hover:bg-slate-200/70'
                        }`}
                      >
                        <CatAvatarSvg
                          color={comp.color}
                          secondaryColor={comp.secondaryColor}
                          bellyColor={comp.bellyColor}
                          physicalState={computePhysicalState(
                            comp.meltingPoint,
                            comp.boilingPoint,
                            25,
                            1
                          )}
                          locked={!isFound}
                          size={52}
                        />
                        <div
                          className={`font-mono-num text-sm font-bold mt-1 ${
                            isFound ? 'text-slate-900' : 'text-slate-500'
                          }`}
                        >
                          {isFound ? comp.formula : '???'}
                        </div>
                        <div
                          className={`text-xs truncate w-full ${
                            isFound ? 'text-slate-600' : 'text-slate-400'
                          }`}
                        >
                          {isFound ? comp.nameVi : 'Chưa tổng hợp'}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="lg:col-span-4">
                {selectedComp ? (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 space-y-4 sticky top-0">
                    {discoveredSet.has(selectedComp.id) ? (
                      <>
                        <div className="flex items-center gap-3.5">
                          <CatAvatarSvg
                            color={selectedComp.color}
                            secondaryColor={selectedComp.secondaryColor}
                            bellyColor={selectedComp.bellyColor}
                            physicalState={computePhysicalState(
                              selectedComp.meltingPoint,
                              selectedComp.boilingPoint,
                              temperature,
                              pressure
                            )}
                            size={74}
                          />
                          <div>
                            <div className="text-xs font-semibold text-sky-700 flex items-center gap-1">
                              <Sparkles className="h-3.5 w-3.5" />
                              Mèo Hợp Chất
                            </div>
                            <h3 className="font-display text-xl font-bold text-slate-900">
                              {selectedComp.nameVi}
                            </h3>
                            <div className="font-mono-num text-sm font-semibold text-slate-700">
                              {selectedComp.formula}
                            </div>
                          </div>
                        </div>

                        <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-center font-mono-num text-sm font-semibold text-slate-900">
                          {selectedComp.equation}
                        </div>

                        <div className="space-y-2.5 text-xs text-slate-700 leading-relaxed">
                          <div>
                            <span className="font-semibold text-slate-900">Tính chất: </span>
                            {selectedComp.description}
                          </div>
                          <div>
                            <span className="font-semibold text-slate-900">Ứng dụng: </span>
                            {selectedComp.dailyUse}
                          </div>
                        </div>

                        <button
                          onClick={() => {
                            onDropCompoundToLab(selectedComp.id);
                            onClose();
                          }}
                          className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-sky-600 text-white text-sm font-semibold hover:bg-sky-700 transition-colors"
                        >
                          <Plus className="h-4 w-4" />
                          Thả Mèo {selectedComp.formula} vào Lab
                        </button>
                      </>
                    ) : (
                      <div className="text-center py-6 space-y-3">
                        <FlaskConical className="h-10 w-10 text-slate-400 mx-auto" />
                        <h3 className="font-display text-lg font-bold text-slate-900">
                          Công thức chưa khám phá (?)
                        </h3>
                        <p className="text-xs text-slate-600 leading-relaxed">
                          Gợi ý: Bật chế độ <strong>"Phản ứng hóa học"</strong> trong Phòng Lab
                          và kéo 2 nguyên tố tương thích lại gần nhau
                          {selectedComp.minTemp
                            ? ` ở nhiệt độ ≥ ${selectedComp.minTemp}°C`
                            : ' ở nhiệt độ phòng'}
                          {selectedComp.minPressure
                            ? ` và áp suất ≥ ${selectedComp.minPressure} atm`
                            : ''}
                          !
                        </p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-500">
                    Chọn một ô hợp chất bên trái để xem thông tin hoặc gợi ý phản ứng.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
