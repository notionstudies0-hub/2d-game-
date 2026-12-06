import React, { useState, useEffect } from 'react';
import { FieldJournalSave, CosmeticItem, FieldPlateItem } from '../game/types';
import {
  COSMETIC_CATALOG,
  FIELD_PLATES,
  JOURNAL_LEVEL_ENTRIES,
  getStableLevelId,
  getHighestUnlockedLevel,
} from '../game/journal';
import { X, Check, Lock, Sparkles, BookOpen, Compass, ShieldCheck } from 'lucide-react';

interface FieldJournalModalProps {
  save: FieldJournalSave;
  onClose: () => void;
  onEquipCosmetic: (cosmeticId: string | null) => void;
  onSelectLevel?: (levelIndex: number) => void;
  initialTab?: 'cosmetics' | 'plates' | 'entries';
}

const CosmeticThumb: React.FC<{ item: CosmeticItem; unlocked: boolean }> = ({
  item,
  unlocked,
}) => {
  return (
    <svg
      viewBox="0 0 48 48"
      className={`w-11 h-11 shrink-0 rounded-lg border border-[#4a3726]/60 bg-[#f7f0dc] ${
        unlocked ? '' : 'opacity-45 grayscale'
      }`}
      aria-hidden="true"
    >
      {item.category === 'pennant' && (
        <g>
          <line x1="12" y1="8" x2="12" y2="40" stroke="#4a3726" strokeWidth="2.5" strokeLinecap="round" />
          <path
            d={
              item.motif === 'compass_fork'
                ? 'M14 11 L40 16 L32 21 L40 26 L14 29 Z'
                : 'M14 11 Q28 15 41 20 Q28 24 14 28 Z'
            }
            fill={item.primaryColor}
            stroke="#241a12"
            strokeWidth="1.6"
          />
          <circle cx="23" cy="20" r="3" fill={item.secondaryColor} />
        </g>
      )}
      {item.category === 'barge_trim' && (
        <g>
          <path
            d="M6 26 L14 35 L36 35 L42 26 Z"
            fill="#7C512E"
            stroke="#241a12"
            strokeWidth="1.8"
          />
          <line
            x1="8"
            y1="28"
            x2="40"
            y2="28"
            stroke={item.primaryColor}
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <line
            x1="12"
            y1="32"
            x2="36"
            y2="32"
            stroke={item.secondaryColor}
            strokeWidth="2"
          />
        </g>
      )}
      {item.category === 'barge_paint' && (
        <g>
          <path
            d="M6 25 L13 36 L35 36 L42 25 Z"
            fill={item.primaryColor}
            stroke="#241a12"
            strokeWidth="1.8"
          />
          <rect
            x="14"
            y="16"
            width="20"
            height="10"
            rx="2"
            fill={item.secondaryColor}
            stroke="#241a12"
            strokeWidth="1.5"
          />
        </g>
      )}
      {item.category === 'capstan_finish' && (
        <g transform="translate(24,24)">
          <circle cx="0" cy="0" r="14" fill={item.primaryColor} stroke="#241a12" strokeWidth="1.8" />
          <circle cx="0" cy="0" r="9" fill={item.secondaryColor} stroke="#241a12" strokeWidth="1.4" />
          <line x1="-16" y1="0" x2="16" y2="0" stroke="#734A28" strokeWidth="3" />
          <line x1="0" y1="-16" x2="0" y2="16" stroke="#734A28" strokeWidth="3" />
          <circle cx="0" cy="0" r="4" fill={item.primaryColor} stroke="#241a12" strokeWidth="1.2" />
        </g>
      )}
      {item.category === 'journal_plate' && (
        <g>
          <rect
            x="10"
            y="8"
            width="28"
            height="32"
            rx="3"
            fill={item.secondaryColor}
            stroke={item.primaryColor}
            strokeWidth="2.5"
          />
          <circle cx="24" cy="22" r="6" fill={item.primaryColor} />
          <line x1="16" y1="33" x2="32" y2="33" stroke={item.accentColor} strokeWidth="1.8" />
        </g>
      )}
    </svg>
  );
};

const FieldPlateIllustration: React.FC<{ plate: FieldPlateItem; unlocked: boolean }> = ({
  plate,
  unlocked,
}) => {
  const [c1, c2, c3] = plate.palette;
  return (
    <svg
      viewBox="0 0 180 112"
      className={`w-full h-28 rounded-lg border border-[#4a3726]/55 bg-[#efe4c8] ${
        unlocked ? '' : 'opacity-45 grayscale'
      }`}
      aria-hidden="true"
    >
      {/* Parchment double rule */}
      <rect x="6" y="6" width="168" height="100" rx="4" fill="#f6eed8" stroke="#6e553b" strokeWidth="1" />
      {/* Regional water band */}
      <path d="M12 72 Q55 60 95 72 T168 68 L168 98 L12 98 Z" fill={c3} opacity="0.28" />
      <path d="M12 78 Q58 68 102 79 T168 75" fill="none" stroke={c3} strokeWidth="2" />

      {/* Botanical / milestone specimen */}
      {plate.milestoneLevel === 5 && (
        <g stroke="#241a12" strokeWidth="1.3" fill={c1}>
          <path d="M55 92 Q52 55 44 26" fill="none" stroke={c1} strokeWidth="2.5" />
          <path d="M53 60 Q72 44 82 32 Q64 42 53 60 Z" />
          <path d="M49 44 Q30 34 22 20 Q36 32 49 44 Z" />
          <ellipse cx="122" cy="52" rx="22" ry="12" fill={c2} opacity="0.8" />
        </g>
      )}
      {plate.milestoneLevel === 10 && (
        <g>
          <path d="M72 90 Q78 58 88 38" fill="none" stroke={c2} strokeWidth="2.5" />
          <circle cx="88" cy="34" r="11" fill={c1} stroke="#241a12" strokeWidth="1.4" />
          <circle cx="110" cy="46" r="8" fill={c1} stroke="#241a12" strokeWidth="1.4" />
          <circle cx="88" cy="34" r="4" fill="#f6eed8" />
          <rect x="26" y="54" width="32" height="26" rx="2" fill={c3} stroke="#241a12" strokeWidth="1.4" />
        </g>
      )}
      {plate.milestoneLevel === 15 && (
        <g>
          <rect x="24" y="42" width="34" height="30" rx="3" fill={c2} stroke="#241a12" strokeWidth="1.5" />
          <rect x="74" y="34" width="32" height="28" rx="3" fill={c3} stroke="#241a12" strokeWidth="1.5" />
          <rect x="122" y="42" width="34" height="30" rx="3" fill={c2} stroke="#241a12" strokeWidth="1.5" />
          <path d="M41 56 L90 48 L139 56" fill="none" stroke={c1} strokeWidth="2.2" strokeDasharray="4 3" />
        </g>
      )}
      {plate.milestoneLevel === 20 && (
        <g transform="translate(90, 48)">
          <circle cx="0" cy="0" r="24" fill="none" stroke={c2} strokeWidth="1.8" />
          <polygon points="0,-28 5,-5 28,0 5,5 0,28 -5,5 -28,0 -5,-5" fill={c1} stroke="#241a12" strokeWidth="1.2" />
          <circle cx="0" cy="0" r="4.5" fill={c3} />
        </g>
      )}
      {plate.milestoneLevel === 25 && (
        <g>
          <path d="M90 92 L90 34" stroke={c2} strokeWidth="2.6" />
          {[32, 46, 60].map((cy, idx) => (
            <g key={cy} transform={`translate(${idx % 2 === 0 ? 84 : 96}, ${cy})`}>
              <ellipse cx="0" cy="0" rx="8" ry="5" fill={c1} stroke="#241a12" strokeWidth="1.2" />
              <circle cx="0" cy="0" r="2.2" fill={c3} />
            </g>
          ))}
          <path d="M22 68 L44 68 L44 48 L22 48 Z" fill={c3} opacity="0.7" stroke="#241a12" strokeWidth="1.4" />
          <path d="M136 68 L158 68 L158 48 L136 48 Z" fill={c3} opacity="0.7" stroke="#241a12" strokeWidth="1.4" />
        </g>
      )}
    </svg>
  );
};

export const FieldJournalModal: React.FC<FieldJournalModalProps> = ({
  save,
  onClose,
  onEquipCosmetic,
  onSelectLevel,
  initialTab = 'cosmetics',
}) => {
  const [tab, setTab] = useState<'cosmetics' | 'plates' | 'entries'>(initialTab);
  const unlockedSet = new Set(save.unlockedCosmeticIds);
  const plateSet = new Set(save.unlockedFieldPlateIds);
  const completedSet = new Set(save.completedLevelIds);
  const frontierLevel = getHighestUnlockedLevel(save, JOURNAL_LEVEL_ENTRIES.length);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center short-landscape:items-start justify-center p-2.5 sm:p-5 bg-[#1b140d]/85 select-none overflow-y-auto modal-scroll">
      <div className="max-w-3xl w-full journal-sheet rounded-2xl p-4 sm:p-6 text-[#2b2118] flex flex-col gap-3 sm:gap-4 my-auto max-h-[calc(100dvh-1rem)] overflow-y-auto modal-scroll">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b journal-ink-divider pb-3">
          <div>
            <div className="font-ledger text-[11px] text-[#5e4c3a] flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-[#9a7536]" />
              <span>
                Naturalist Archive · {save.completedLevelIds.length}/25 Sectors ·{' '}
                {save.unlockedCosmeticIds.length}/{COSMETIC_CATALOG.length} Rewards ·{' '}
                {save.unlockedFieldPlateIds.length}/{FIELD_PLATES.length} Plates
              </span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#241a12] mt-0.5">
              Field Journal Collection
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Field Journal"
            className="w-9 h-9 rounded-lg bg-[#e6dac0] hover:bg-[#d9c8a6] border border-[#6e553b] text-[#2b2118] flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1.5 bg-[#e6dac0] p-1 rounded-xl border border-[#8c7356]/50">
          <button
            type="button"
            onClick={() => setTab('cosmetics')}
            className={`flex-1 py-2 px-3 rounded-lg font-journal font-semibold text-xs sm:text-sm transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'cosmetics'
                ? 'bg-[#f4ebd4] text-[#241a12] shadow-sm border border-[#6e553b]/60'
                : 'text-[#5e4c3a] hover:text-[#241a12]'
            }`}
          >
            Cosmetics ({save.unlockedCosmeticIds.length}/{COSMETIC_CATALOG.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('plates')}
            className={`flex-1 py-2 px-3 rounded-lg font-journal font-semibold text-xs sm:text-sm transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'plates'
                ? 'bg-[#f4ebd4] text-[#241a12] shadow-sm border border-[#6e553b]/60'
                : 'text-[#5e4c3a] hover:text-[#241a12]'
            }`}
          >
            Field Plates ({save.unlockedFieldPlateIds.length}/{FIELD_PLATES.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('entries')}
            className={`flex-1 py-2 px-3 rounded-lg font-journal font-semibold text-xs sm:text-sm transition-colors whitespace-nowrap cursor-pointer ${
              tab === 'entries'
                ? 'bg-[#f4ebd4] text-[#241a12] shadow-sm border border-[#6e553b]/60'
                : 'text-[#5e4c3a] hover:text-[#241a12]'
            }`}
          >
            Survey Log ({save.completedLevelIds.length}/25)
          </button>
        </div>

        {/* Cosmetics Tab */}
        {tab === 'cosmetics' && (
          <div className="flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-journal text-[#4a3726] bg-[#ebe0c6] px-3 py-2 rounded-lg border border-[#8c7356]/45">
              <span>
                Unlocked items customize your barge and capstan appearance without altering speed, heat, stealth, or lives.
              </span>
              {save.equippedCosmeticId && (
                <button
                  type="button"
                  onClick={() => onEquipCosmetic(null)}
                  className="font-ledger text-[11px] font-semibold underline text-[#241a12] hover:text-[#a83328] cursor-pointer"
                >
                  Clear Equipped
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[48dvh] overflow-y-auto pr-1 modal-scroll">
              {COSMETIC_CATALOG.map(item => {
                const isUnlocked = unlockedSet.has(item.id);
                const isEquipped = save.equippedCosmeticId === item.id;
                return (
                  <div
                    key={item.id}
                    className={`rounded-xl p-2.5 border flex items-center gap-2.5 ${
                      isEquipped
                        ? 'bg-[#e1ead7] border-[#4E7D4A]'
                        : isUnlocked
                        ? 'bg-[#f6eedb] border-[#8c7356]/60'
                        : 'bg-[#ebe0c6]/70 border-[#8c7356]/35'
                    }`}
                  >
                    <CosmeticThumb item={item} unlocked={isUnlocked} />
                    <div className="flex-1 min-w-0">
                      <div className="font-ledger text-[10px] text-[#5e4c3a]">
                        Sector {item.levelNumber} · {item.category.replace('_', ' ')}
                      </div>
                      <div className="font-display font-bold text-xs sm:text-sm text-[#241a12] truncate">
                        {item.name}
                      </div>
                      <div className="font-journal text-[11px] text-[#4a3726] leading-snug line-clamp-2">
                        {item.description}
                      </div>
                    </div>
                    <div className="shrink-0">
                      {isUnlocked ? (
                        <button
                          type="button"
                          onClick={() => onEquipCosmetic(isEquipped ? null : item.id)}
                          className={`px-2.5 py-1.5 rounded-lg font-ledger text-[11px] font-bold border transition-colors cursor-pointer ${
                            isEquipped
                              ? 'bg-[#4E7D4A] border-[#2C4B2A] text-[#f4ebd4]'
                              : 'bg-[#e6dac0] hover:bg-[#d9c8a6] border-[#6e553b] text-[#2b2118]'
                          }`}
                        >
                          {isEquipped ? (
                            <span className="flex items-center gap-1">
                              <Check className="w-3 h-3" />
                              Used
                            </span>
                          ) : (
                            'Equip'
                          )}
                        </button>
                      ) : (
                        <span className="font-ledger text-[10px] text-[#5e4c3a] flex items-center gap-1 px-1.5 py-1">
                          <Lock className="w-3 h-3" />
                          <span>S{item.levelNumber}</span>
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Milestone Field Plates Tab */}
        {tab === 'plates' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[52dvh] overflow-y-auto pr-1 modal-scroll">
            {FIELD_PLATES.map(plate => {
              const isUnlocked = plateSet.has(plate.id);
              return (
                <div
                  key={plate.id}
                  className={`rounded-xl p-3 border flex flex-col gap-2 ${
                    isUnlocked
                      ? 'bg-[#f6eedb] border-[#6e553b]'
                      : 'bg-[#ebe0c6]/70 border-[#8c7356]/40'
                  }`}
                >
                  <FieldPlateIllustration plate={plate} unlocked={isUnlocked} />
                  <div>
                    <div className="font-ledger text-[10px] text-[#5e4c3a] flex items-center justify-between">
                      <span>Milestone · Sector {plate.milestoneLevel}</span>
                      <span>{isUnlocked ? 'Collected' : 'Locked'}</span>
                    </div>
                    <div className="font-display font-bold text-sm text-[#241a12]">
                      {plate.title}
                    </div>
                    <div className="font-journal italic text-[11px] text-[#5e4c3a]">
                      {plate.specimen} — {plate.region}
                    </div>
                    <p className="font-journal text-xs text-[#4a3726] mt-1 leading-snug">
                      {isUnlocked
                        ? plate.caption
                        : `Complete Sector ${plate.milestoneLevel} once to press this Field Plate into your journal.`}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Survey Log (All 25 Levels) Tab */}
        {tab === 'entries' && (
          <div className="flex flex-col gap-2 max-h-[52dvh] overflow-y-auto pr-1 modal-scroll">
            {JOURNAL_LEVEL_ENTRIES.map(entry => {
              const stableId = getStableLevelId(entry.levelNumber);
              const isCleared = completedSet.has(stableId);
              const isClean = Boolean(save.records[stableId]?.cleanCrossing);
              const isFrontier = entry.levelNumber === frontierLevel && !isCleared;

              return (
                <div
                  key={entry.levelId}
                  className={`rounded-xl p-2.5 border flex items-center justify-between gap-3 ${
                    isCleared
                      ? 'bg-[#f6eedb] border-[#4E7D4A]/60'
                      : isFrontier
                      ? 'bg-[#ebe0c6] border-[#9a7536]'
                      : 'bg-[#ebe0c6]/60 border-[#8c7356]/35'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 font-ledger text-[10px] text-[#5e4c3a]">
                      <span className="font-bold text-[#241a12]">
                        Sector {entry.levelNumber}
                      </span>
                      <span>·</span>
                      <span>{entry.region}</span>
                      <span>·</span>
                      <span>Difficulty {entry.difficultyLabel}</span>
                      {isClean && (
                        <>
                          <span>·</span>
                          <span className="text-[#3f6e40] font-semibold inline-flex items-center gap-0.5">
                            <Sparkles className="w-2.5 h-2.5" /> Clean Crossing
                          </span>
                        </>
                      )}
                    </div>
                    <div className="font-display font-bold text-sm text-[#241a12]">
                      {entry.title}
                    </div>
                    <p className="font-journal text-[11px] text-[#4a3726] leading-snug">
                      {entry.fieldNote}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isCleared && (
                      <span
                        className="text-[#3f6e40]"
                        title="Sector Cleared"
                        aria-label="Cleared"
                      >
                        <ShieldCheck className="w-4 h-4" />
                      </span>
                    )}
                    {onSelectLevel && (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectLevel(entry.levelNumber - 1);
                          onClose();
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-[#e6dac0] hover:bg-[#d9c8a6] border border-[#6e553b] text-[#2b2118] font-ledger text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Compass className="w-3 h-3" />
                        <span>Select</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
