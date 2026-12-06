import React, { useState, useEffect } from 'react';
import {
  GameStats,
  PigmentMode,
  AccessibilitySettings,
  KeyBindings,
  FieldJournalSave,
  CompletionRewardResult,
} from '../game/types';
import {
  PIGMENT_MODES,
  DEFAULT_ACCESSIBILITY,
  DEFAULT_KEY_BINDINGS,
  formatKeyCode,
} from '../game/config';
import { LEVELS } from '../game/levels';
import {
  COSMETIC_CATALOG,
  getStableLevelId,
  getHighestUnlockedLevel,
  getCosmeticById,
} from '../game/journal';
import { PigmentStamp } from './PigmentStamp';
import {
  StepMoveIllustration,
  StepDockIllustration,
  StepHaulIllustration,
  TouchDpadMiniIcon,
  StatDots,
} from './VisualGuideIcons';
import {
  Play,
  RotateCcw,
  Award,
  AlertOctagon,
  ArrowRight,
  ShieldCheck,
  Compass,
  SlidersHorizontal,
  Flame,
  Waves,
  Gauge,
  Volume2,
  BookOpen,
  Sparkles,
  Check,
} from 'lucide-react';

interface TitleModalProps {
  onStart: () => void;
  levelIndex: number;
  onSelectLevel?: (idx: number) => void;
  accessibility?: AccessibilitySettings;
  journalSave: FieldJournalSave;
  onOpenJournal: () => void;
}

const CAMPAIGN_PHASES = [
  { id: 1, label: 'Phase 1 · 1–8', min: 1, max: 8 },
  { id: 2, label: 'Phase 2 · 9–13', min: 9, max: 13 },
  { id: 3, label: 'Phase 3 · 14–20', min: 14, max: 20 },
  { id: 4, label: 'Phase 4 · 21–25', min: 21, max: 25 },
];

function getPhaseForLevelNumber(levelNumber: number): number {
  const found = CAMPAIGN_PHASES.find(
    p => levelNumber >= p.min && levelNumber <= p.max
  );
  return found ? found.id : 1;
}

const MODE_VISUALS: Record<
  PigmentMode,
  {
    pull: 1 | 2 | 3;
    quiet: 1 | 2 | 3;
    trait: string;
    traitKind: 'steady' | 'waves' | 'heat';
  }
> = {
  MOSS: { pull: 2, quiet: 2, trait: 'Low Heat', traitKind: 'steady' },
  MIST: { pull: 1, quiet: 3, trait: 'Wave Hold', traitKind: 'waves' },
  AMBER: { pull: 3, quiet: 1, trait: 'Gets Hot', traitKind: 'heat' },
};

export const TitleModal: React.FC<TitleModalProps> = ({
  onStart,
  levelIndex,
  onSelectLevel,
  accessibility = DEFAULT_ACCESSIBILITY,
  journalSave,
  onOpenJournal,
}) => {
  const { bindings } = accessibility;
  const modeKeys = [bindings.mode1, bindings.mode2, bindings.mode3];
  const currentLevel = LEVELS[levelIndex] || LEVELS[0];
  const [selectedPhase, setSelectedPhase] = useState<number>(() =>
    getPhaseForLevelNumber(currentLevel.id)
  );

  useEffect(() => {
    setSelectedPhase(getPhaseForLevelNumber((LEVELS[levelIndex] || LEVELS[0]).id));
  }, [levelIndex]);

  const activePhase =
    CAMPAIGN_PHASES.find(p => p.id === selectedPhase) || CAMPAIGN_PHASES[0];
  const phaseLevels = LEVELS.filter(
    lvl => lvl.id >= activePhase.min && lvl.id <= activePhase.max
  );
  const completedSet = new Set(journalSave.completedLevelIds);
  const frontierLevel = getHighestUnlockedLevel(journalSave, LEVELS.length);
  const equippedCosmetic = getCosmeticById(journalSave.equippedCosmeticId);

  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center short-landscape:items-center justify-center p-2.5 sm:p-5 short-landscape:p-2 bg-[#1b140d]/85 select-none overflow-y-auto modal-scroll">
      <div className="max-w-2xl short-landscape:max-w-4xl w-full journal-sheet rounded-2xl p-4 sm:p-6 short-landscape:p-2.5 text-[#2b2118] flex flex-col gap-3 sm:gap-3.5 short-landscape:gap-1.5 relative my-auto max-h-[calc(100dvh-1rem)] overflow-y-auto modal-scroll">
        {/* Corner brass rivet ornaments */}
        <span className="hidden sm:block short-landscape:hidden absolute top-3 left-3 w-2 h-2 rounded-full bg-[#9a7536] border border-[#4a3726]" />
        <span className="hidden sm:block short-landscape:hidden absolute top-3 right-3 w-2 h-2 rounded-full bg-[#9a7536] border border-[#4a3726]" />
        <span className="hidden sm:block short-landscape:hidden absolute bottom-3 left-3 w-2 h-2 rounded-full bg-[#9a7536] border border-[#4a3726]" />
        <span className="hidden sm:block short-landscape:hidden absolute bottom-3 right-3 w-2 h-2 rounded-full bg-[#9a7536] border border-[#4a3726]" />

        {/* Title Header & Short Plot */}
        <div className="text-center border-b journal-ink-divider pb-2.5 sm:pb-3 short-landscape:pb-1.5">
          <div className="font-ledger text-[11px] short-landscape:hidden text-[#5e4c3a] tracking-wide mb-0.5 flex items-center justify-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-[#9a7536]" />
            <span>Jungle River Rescue</span>
          </div>
          <h1 className="font-display text-2xl sm:text-4xl short-landscape:text-xl font-bold tracking-tight text-[#241a12]">
            Chameleon Capstan
          </h1>
          <p className="font-journal text-xs sm:text-sm short-landscape:hidden text-[#4a3726] max-w-xl mx-auto mt-1 leading-snug">
            Help the chameleon engineer pull a stranded supply boat upriver past rushing currents,
            sharp-eared hounds, and hidden predators.
          </p>

          {/* 4-Phase Expedition Sector Selector (All 25 Sectors) */}
          <div className="flex flex-col gap-1.5 short-landscape:gap-1 items-center mt-2.5 short-landscape:mt-1 bg-[#ebe0c6] px-2.5 sm:px-3 short-landscape:py-1 py-2 rounded-xl border border-[#8c7356]/50 max-w-xl short-landscape:max-w-3xl mx-auto">
            <div className="flex flex-wrap items-center justify-center gap-1 w-full">
              {CAMPAIGN_PHASES.map(phase => {
                const isActivePhase = phase.id === selectedPhase;
                return (
                  <button
                    key={phase.id}
                    type="button"
                    onClick={() => setSelectedPhase(phase.id)}
                    className={`px-2 py-1 short-landscape:py-0.5 rounded-md font-ledger text-[10px] font-semibold border transition-colors cursor-pointer ${
                      isActivePhase
                        ? 'bg-[#2b2118] border-[#241a12] text-[#f4ebd4]'
                        : 'bg-[#f4ebd4]/80 border-[#8c7356]/50 text-[#4a3726] hover:bg-[#e5d5b5]'
                    }`}
                  >
                    {phase.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-1.5 short-landscape:gap-1">
              {phaseLevels.map(lvl => {
                const idx = lvl.id - 1;
                const stableId = getStableLevelId(lvl.id);
                const isCleared = completedSet.has(stableId);
                const isClean = Boolean(journalSave.records[stableId]?.cleanCrossing);
                const isCurrent = levelIndex === idx;
                const isFrontier = lvl.id === frontierLevel && !isCleared;

                return (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => onSelectLevel?.(idx)}
                    className={`relative w-8 h-8 short-landscape:w-6 short-landscape:h-6 rounded-lg font-ledger font-bold text-xs short-landscape:text-[11px] flex items-center justify-center border transition-all cursor-pointer ${
                      isCurrent
                        ? 'bg-[#4E7D4A] border-[#241a12] text-[#f4ebd4] shadow-sm scale-105'
                        : isCleared
                        ? 'bg-[#e1ead7] border-[#4E7D4A]/70 text-[#223821] hover:bg-[#d4e2c6]'
                        : isFrontier
                        ? 'bg-[#f4ebd4] border-[#9a7536] text-[#241a12] hover:bg-[#ebdcc0]'
                        : 'bg-[#f4ebd4] border-[#8c7356]/60 text-[#4a3726] hover:bg-[#ebdcc0]'
                    }`}
                    aria-label={`Sector ${lvl.id}: ${lvl.title}`}
                    title={`Sector ${lvl.id}: ${lvl.title}${lvl.region ? ` (${lvl.region})` : ''}`}
                  >
                    <span>{lvl.id}</span>
                    {isCleared && (
                      <span
                        className={`absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full flex items-center justify-center border border-[#241a12]/50 ${
                          isClean
                            ? 'bg-[#C2742B] text-[#f4ebd4]'
                            : 'bg-[#4E7D4A] text-[#f4ebd4]'
                        }`}
                        aria-hidden="true"
                      >
                        <Check className="w-2 h-2 stroke-[3]" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="font-ledger text-[10px] sm:text-[11px] text-[#3b2c1e] flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5">
              <span className="font-bold">
                Sector {currentLevel.id}/{LEVELS.length}: {currentLevel.title}
              </span>
              {currentLevel.region && (
                <span className="text-[#5e4c3a]">· {currentLevel.region}</span>
              )}
              {currentLevel.difficultyLabel && (
                <span className="text-[#5e4c3a]">
                  · Diff {currentLevel.difficultyLabel}
                </span>
              )}
              {equippedCosmetic && (
                <span className="text-[#3f6e40] font-semibold">
                  · Trim: {equippedCosmetic.name}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Main Content: Single Column on Portrait/Desktop, Compact 2-Column on Rotated Phone Landscape */}
        <div className="flex flex-col gap-3 sm:gap-4 short-landscape:grid short-landscape:grid-cols-12 short-landscape:gap-2 short-landscape:items-stretch">
          {/* Visual 3-Step Flow */}
          <div className="short-landscape:col-span-6 flex flex-col justify-between gap-1.5 short-landscape:gap-1">
            <div className="font-display text-xs font-semibold text-[#5e4c3a] text-center short-landscape:text-left">
              How to Play
            </div>
            <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5 flex-1">
              {/* Step 1: Move */}
              <div className="bg-[#ebe0c6] rounded-xl p-2 short-landscape:p-1.5 border border-[#8c7356]/50 flex flex-col items-center justify-between text-center gap-1 short-landscape:gap-0.5">
                <StepMoveIllustration className="w-16 h-10 sm:w-20 sm:h-12 short-landscape:w-12 short-landscape:h-7" />
                <div className="font-display font-bold text-xs text-[#241a12]">1. Move</div>
                <div className="flex items-center justify-center min-h-[22px] short-landscape:min-h-[18px]">
                  <span className="flex sm:hidden [@media(pointer:coarse)]:flex short-landscape:flex items-center gap-1">
                    <TouchDpadMiniIcon />
                  </span>
                  <span className="hidden sm:inline [@media(pointer:coarse)]:hidden short-landscape:hidden font-ledger text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#f4ebd4] border border-[#8c7356]/50 text-[#2b2118]">
                    WASD · Tap
                  </span>
                </div>
              </div>

              {/* Step 2: Dock */}
              <div className="bg-[#ebe0c6] rounded-xl p-2 short-landscape:p-1.5 border border-[#8c7356]/50 flex flex-col items-center justify-between text-center gap-1 short-landscape:gap-0.5">
                <StepDockIllustration className="w-16 h-10 sm:w-20 sm:h-12 short-landscape:w-12 short-landscape:h-7" />
                <div className="font-display font-bold text-xs text-[#241a12]">2. Dock</div>
                <div className="flex items-center justify-center min-h-[22px] short-landscape:min-h-[18px]">
                  <span className="flex sm:hidden [@media(pointer:coarse)]:flex short-landscape:flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#d8e7e8] border border-[#3F7982] text-[#1d3a3f] font-ledger text-[10px] font-bold">
                    Tap Dock
                  </span>
                  <span className="hidden sm:inline [@media(pointer:coarse)]:hidden short-landscape:hidden font-ledger text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#d8e7e8] border border-[#3F7982] text-[#1d3a3f]">
                    [{formatKeyCode(bindings.interact)}] Key
                  </span>
                </div>
              </div>

              {/* Step 3: Haul */}
              <div className="bg-[#ebe0c6] rounded-xl p-2 short-landscape:p-1.5 border border-[#8c7356]/50 flex flex-col items-center justify-between text-center gap-1 short-landscape:gap-0.5">
                <StepHaulIllustration className="w-16 h-10 sm:w-20 sm:h-12 short-landscape:w-12 short-landscape:h-7" />
                <div className="font-display font-bold text-xs text-[#241a12]">3. Haul</div>
                <div className="flex items-center justify-center min-h-[22px] short-landscape:min-h-[18px]">
                  <span className="flex sm:hidden [@media(pointer:coarse)]:flex short-landscape:flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#4E7D4A] border border-[#241a12] text-[#f4ebd4] font-ledger text-[10px] font-bold">
                    Hold Haul
                  </span>
                  <span className="hidden sm:inline [@media(pointer:coarse)]:hidden short-landscape:hidden font-ledger text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#4E7D4A] border border-[#241a12] text-[#f4ebd4]">
                    [{formatKeyCode(bindings.haul)}] Hold
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Visual Winch Modes */}
          <div className="short-landscape:col-span-6 flex flex-col justify-between gap-1.5 short-landscape:gap-1">
            <div className="font-display text-xs font-semibold text-[#5e4c3a] text-center short-landscape:text-left">
              Winch Modes (Tap Color to Switch)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 short-landscape:grid-cols-1 gap-1.5 sm:gap-2 short-landscape:gap-1 flex-1">
              {(['MOSS', 'MIST', 'AMBER'] as PigmentMode[]).map((mode, idx) => {
                const cfg = PIGMENT_MODES[mode];
                const vis = MODE_VISUALS[mode];
                return (
                  <div
                    key={mode}
                    className={`p-2 sm:p-2.5 short-landscape:px-2 short-landscape:py-1 rounded-xl border ${cfg.bgBadge} flex sm:flex-col short-landscape:flex-row items-center sm:items-stretch short-landscape:items-center justify-between gap-2 sm:gap-1.5`}
                  >
                    {/* Header: Stamp + Name */}
                    <div className="flex items-center gap-1.5 sm:justify-between min-w-[72px] short-landscape:min-w-[82px] sm:min-w-0 shrink-0">
                      <div className="flex items-center gap-1.5">
                        <span style={{ color: cfg.inkAccent }}>
                          <PigmentStamp mode={mode} className="w-4 h-4 shrink-0" />
                        </span>
                        <span className="font-display font-bold text-xs sm:text-sm text-[#241a12] leading-tight">
                          {cfg.shortName}
                        </span>
                      </div>
                      <span className="hidden sm:inline short-landscape:hidden font-ledger text-[10px] font-semibold px-1 rounded bg-[#2b2118]/10 text-[#2b2118]">
                        [{formatKeyCode(modeKeys[idx])}]
                      </span>
                    </div>

                    {/* Visual Meters (Pull / Quiet / Trait Icon) */}
                    <div className="flex sm:flex-col short-landscape:flex-row items-center sm:items-stretch short-landscape:items-center gap-2 sm:gap-1 short-landscape:gap-2 text-[10px] font-journal text-[#2b2118]">
                      <div className="flex items-center justify-between gap-1" title="Pull Speed">
                        <span className="flex items-center gap-0.5 text-[#4a3726]">
                          <Gauge className="w-3 h-3" />
                          <span className="hidden sm:inline short-landscape:hidden">Pull</span>
                        </span>
                        <StatDots level={vis.pull} fillColor={cfg.inkAccent} />
                      </div>
                      <div className="flex items-center justify-between gap-1" title="Quietness">
                        <span className="flex items-center gap-0.5 text-[#4a3726]">
                          <Volume2 className="w-3 h-3" />
                          <span className="hidden sm:inline short-landscape:hidden">Quiet</span>
                        </span>
                        <StatDots level={vis.quiet} fillColor={cfg.inkAccent} />
                      </div>
                      <div className="flex items-center gap-1 font-semibold sm:pt-0.5 short-landscape:pt-0 whitespace-nowrap">
                        {vis.traitKind === 'waves' && (
                          <Waves className="w-3 h-3 text-[#3F7982] shrink-0" />
                        )}
                        {vis.traitKind === 'heat' && (
                          <Flame className="w-3 h-3 text-[#a83328] shrink-0" />
                        )}
                        {vis.traitKind === 'steady' && (
                          <ShieldCheck className="w-3 h-3 text-[#4E7D4A] shrink-0" />
                        )}
                        <span>{vis.trait}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Primary Launch & Field Journal Actions */}
        <div className="flex flex-col sm:flex-row gap-2 shrink-0">
          <button
            type="button"
            onClick={onStart}
            data-start="true"
            className="flex-1 py-3 short-landscape:py-2 rounded-xl bg-[#4E7D4A] hover:bg-[#3f693c] border-2 border-[#241a12] text-[#f4ebd4] font-display font-bold text-base short-landscape:text-sm tracking-wide flex items-center justify-center gap-2 shadow-md active:translate-y-px transition-all cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Begin Sector {currentLevel.id}</span>
            <span className="hidden sm:inline short-landscape:hidden font-ledger text-xs opacity-80 ml-1">
              [Enter]
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenJournal}
            data-journal-open="true"
            className="sm:w-52 py-2.5 sm:py-3 short-landscape:py-2 px-3 rounded-xl bg-[#e6dac0] hover:bg-[#d9c8a6] border-2 border-[#6e553b] text-[#241a12] font-journal font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer"
          >
            <BookOpen className="w-4 h-4 text-[#9a7536]" />
            <span>Field Journal</span>
            <span className="font-ledger text-[11px] text-[#5e4c3a]">
              ({journalSave.unlockedCosmeticIds.length}/{COSMETIC_CATALOG.length})
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
  onOpenJournal?: () => void;
  bargeProgress: number;
  accessibility: AccessibilitySettings;
  onUpdateAccessibility: (next: AccessibilitySettings) => void;
}

const BINDING_LABELS: Array<{ key: keyof KeyBindings; label: string }> = [
  { key: 'interact', label: 'Secure Rope' },
  { key: 'haul', label: 'Haul (Hold)' },
  { key: 'mode1', label: 'Green Mode' },
  { key: 'mode2', label: 'Blue Mode' },
  { key: 'mode3', label: 'Orange Mode' },
  { key: 'pause', label: 'Pause Log' },
  { key: 'restart', label: 'Restart Sector' },
];

export const PauseModal: React.FC<PauseModalProps> = ({
  onResume,
  onRestart,
  onTitle,
  onOpenJournal,
  bargeProgress,
  accessibility,
  onUpdateAccessibility,
}) => {
  const [listeningKey, setListeningKey] = useState<keyof KeyBindings | null>(null);
  const [showKeybinds, setShowKeybinds] = useState<boolean>(false);

  useEffect(() => {
    if (!listeningKey) {
      delete document.body.dataset.remapping;
      return;
    }

    document.body.dataset.remapping = 'true';

    const handleCapture = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') {
        setListeningKey(null);
        return;
      }
      onUpdateAccessibility({
        ...accessibility,
        bindings: {
          ...accessibility.bindings,
          [listeningKey]: e.code,
        },
      });
      setListeningKey(null);
    };

    window.addEventListener('keydown', handleCapture, { capture: true });
    return () => {
      delete document.body.dataset.remapping;
      window.removeEventListener('keydown', handleCapture, { capture: true });
    };
  }, [listeningKey, accessibility, onUpdateAccessibility]);

  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center short-landscape:items-start justify-center p-2.5 sm:p-4 bg-[#1b140d]/85 select-none overflow-y-auto modal-scroll">
      <div className="max-w-md w-full journal-sheet rounded-2xl p-4 sm:p-6 short-landscape:p-4 text-[#2b2118] flex flex-col gap-3 sm:gap-4 short-landscape:gap-2.5 my-auto max-h-[calc(100dvh-1rem)] overflow-y-auto modal-scroll">
        <div className="text-center border-b journal-ink-divider pb-3">
          <h2 className="font-display text-2xl font-bold text-[#241a12]">
            Expedition Paused
          </h2>
          <p className="font-journal text-xs sm:text-sm text-[#5e4c3a] mt-1">
            Barge Progress:{' '}
            <span className="font-ledger font-bold text-[#2b2118]">
              {Math.round(bargeProgress * 100)}%
            </span>
          </p>
        </div>

        {/* Accessibility & Visual Comfort Controls */}
        <div className="bg-[#ebe0c6] rounded-xl p-3 border border-[#8c7356]/50 flex flex-col gap-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-journal font-medium text-[#2b2118]">
              Camera Screen Shake
            </span>
            <button
              type="button"
              onClick={() =>
                onUpdateAccessibility({
                  ...accessibility,
                  screenShake: !accessibility.screenShake,
                })
              }
              className={`px-2.5 py-1 rounded-md font-ledger text-[11px] font-semibold border cursor-pointer ${
                accessibility.screenShake
                  ? 'bg-[#e1ead7] border-[#4E7D4A] text-[#223821]'
                  : 'bg-[#f4ebd4] border-[#8c7356] text-[#5e4c3a]'
              }`}
            >
              {accessibility.screenShake ? 'Active' : 'Off'}
            </button>
          </div>

          <div className="flex items-center justify-between">
            <span className="font-journal font-medium text-[#2b2118]">
              Reduced Motion
            </span>
            <button
              type="button"
              onClick={() =>
                onUpdateAccessibility({
                  ...accessibility,
                  reducedMotion: !accessibility.reducedMotion,
                })
              }
              className={`px-2.5 py-1 rounded-md font-ledger text-[11px] font-semibold border cursor-pointer ${
                accessibility.reducedMotion
                  ? 'bg-[#d8e7e8] border-[#3F7982] text-[#1d3a3f]'
                  : 'bg-[#f4ebd4] border-[#8c7356] text-[#5e4c3a]'
              }`}
            >
              {accessibility.reducedMotion ? 'Reduced' : 'Standard'}
            </button>
          </div>

          <div className="flex items-center justify-between">
            <span className="font-journal font-medium text-[#2b2118]">
              Mode Icons
            </span>
            <button
              type="button"
              onClick={() =>
                onUpdateAccessibility({
                  ...accessibility,
                  colorBlindSymbols: !accessibility.colorBlindSymbols,
                })
              }
              className={`px-2.5 py-1 rounded-md font-ledger text-[11px] font-semibold border cursor-pointer ${
                accessibility.colorBlindSymbols
                  ? 'bg-[#e1ead7] border-[#4E7D4A] text-[#223821]'
                  : 'bg-[#f4ebd4] border-[#8c7356] text-[#5e4c3a]'
              }`}
            >
              {accessibility.colorBlindSymbols ? 'Shown' : 'Minimal'}
            </button>
          </div>

          <div className="pt-1 border-t journal-ink-divider">
            <button
              type="button"
              onClick={() => setShowKeybinds(prev => !prev)}
              className="w-full flex items-center justify-between py-1 font-journal font-semibold text-[#3b2c1e] hover:text-[#241a12] cursor-pointer"
            >
              <span className="flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#9a7536]" />
                <span>Remap Keyboard Controls</span>
              </span>
              <span className="font-ledger text-[11px] text-[#5e4c3a]">
                {showKeybinds ? 'Hide' : 'Edit'}
              </span>
            </button>

            {showKeybinds && (
              <div className="mt-2 flex flex-col gap-1.5">
                {BINDING_LABELS.map(({ key, label }) => {
                  const isListening = listeningKey === key;
                  return (
                    <div
                      key={key}
                      className="flex items-center justify-between bg-[#f4ebd4] px-2.5 py-1 rounded-md border border-[#8c7356]/35"
                    >
                      <span className="font-journal text-[11px] text-[#4a3726]">
                        {label}
                      </span>
                      <button
                        type="button"
                        onClick={() => setListeningKey(isListening ? null : key)}
                        className={`px-2 py-0.5 rounded font-ledger text-[11px] font-semibold border cursor-pointer ${
                          isListening
                            ? 'bg-[#f3dfc4] border-[#C2742B] text-[#7c4514]'
                            : 'bg-[#ebe0c6] border-[#6e553b] text-[#2b2118]'
                        }`}
                      >
                        {isListening
                          ? 'Press key...'
                          : formatKeyCode(accessibility.bindings[key])}
                      </button>
                    </div>
                  );
                })}
                <button
                  type="button"
                  onClick={() =>
                    onUpdateAccessibility({
                      ...accessibility,
                      bindings: { ...DEFAULT_KEY_BINDINGS },
                    })
                  }
                  className="self-end font-ledger text-[10px] text-[#5e4c3a] underline hover:text-[#2b2118] mt-1 cursor-pointer"
                >
                  Reset Defaults
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Navigation Buttons */}
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={onResume}
            className="w-full py-3 rounded-xl bg-[#4E7D4A] hover:bg-[#3f693c] border-2 border-[#241a12] text-[#f4ebd4] font-display font-bold text-sm tracking-wide transition-colors cursor-pointer"
          >
            Resume Expedition [{formatKeyCode(accessibility.bindings.pause)} / Esc]
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="w-full py-2.5 rounded-xl bg-[#e6dac0] hover:bg-[#d9c8a6] border border-[#6e553b] text-[#2b2118] font-journal font-semibold text-sm transition-colors cursor-pointer"
          >
            Restart Sector [{formatKeyCode(accessibility.bindings.restart)}]
          </button>
          {onOpenJournal && (
            <button
              type="button"
              onClick={onOpenJournal}
              className="w-full py-2 rounded-xl bg-[#ebe0c6] hover:bg-[#dfd1b2] border border-[#6e553b]/70 text-[#2b2118] font-journal font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#9a7536]" />
              <span>Field Journal Collection</span>
            </button>
          )}
          <button
            type="button"
            onClick={onTitle}
            className="w-full py-2 rounded-xl border border-[#8c7356]/50 hover:bg-[#ebe0c6] text-[#5e4c3a] hover:text-[#2b2118] font-journal text-xs transition-colors cursor-pointer"
          >
            Return to Journal Cover
          </button>
        </div>
      </div>
    </div>
  );
};

interface LevelCompleteModalProps {
  onNextLevel: () => void;
  stats: GameStats;
  levelIndex: number;
  rewardResult?: CompletionRewardResult | null;
  onOpenJournal?: () => void;
}

export const LevelCompleteModal: React.FC<LevelCompleteModalProps> = ({
  onNextLevel,
  stats,
  levelIndex,
  rewardResult = null,
  onOpenJournal,
}) => {
  const currentLevel = LEVELS[levelIndex] || LEVELS[0];
  const nextLevel = LEVELS[levelIndex + 1] || LEVELS[LEVELS.length - 1];
  const hasNewRewards = Boolean(
    rewardResult &&
      (rewardResult.newlyUnlockedCosmetics.length > 0 ||
        rewardResult.newlyUnlockedPlates.length > 0)
  );

  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center short-landscape:items-start justify-center p-3 sm:p-4 bg-[#1b140d]/85 select-none overflow-y-auto modal-scroll">
      <div className="max-w-md w-full journal-sheet rounded-2xl p-5 sm:p-7 short-landscape:p-4 text-[#2b2118] flex flex-col gap-3.5 sm:gap-4 short-landscape:gap-2.5 text-center my-auto max-h-[calc(100dvh-1rem)] overflow-y-auto modal-scroll">
        <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#e1ead7] text-[#2C4B2A] border-2 border-[#4E7D4A] mx-auto flex items-center justify-center">
          <ShieldCheck className="w-6 h-6 sm:w-7 sm:h-7" />
        </div>

        <div>
          <div className="font-ledger text-xs text-[#3f6e40] font-semibold">
            Sector {currentLevel.id} Complete · {currentLevel.title}
          </div>
          <h2 className="font-display text-2xl font-bold text-[#241a12] mt-0.5">
            Cargo Barge Docked
          </h2>
          <p className="font-journal text-xs sm:text-sm text-[#4a3726] mt-1.5 leading-relaxed">
            The timber barge secured the berth. Ahead lies{' '}
            <strong className="text-[#241a12]">
              Sector {nextLevel.id}: {nextLevel.title}
            </strong>{' '}
            — {nextLevel.subtitle}.
          </p>
        </div>

        {/* First-Clear Cosmetic / Field Plate Unlock Notice */}
        {hasNewRewards && rewardResult && (
          <div className="bg-[#f6eedb] border border-[#9a7536] rounded-xl p-3 text-left flex flex-col gap-1.5">
            <div className="font-ledger text-[10px] font-bold uppercase tracking-wide text-[#9c5316] flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Added to Field Journal Collection</span>
            </div>
            {rewardResult.newlyUnlockedCosmetics.map(cos => (
              <div key={cos.id} className="text-xs font-journal text-[#241a12]">
                <strong>{cos.name}</strong> — {cos.description}
              </div>
            ))}
            {rewardResult.newlyUnlockedPlates.map(plate => (
              <div key={plate.id} className="text-xs font-journal text-[#2C4B2A] pt-1 border-t journal-ink-divider">
                <strong>{plate.title}</strong> ({plate.specimen})
              </div>
            ))}
          </div>
        )}

        {rewardResult && !hasNewRewards && !rewardResult.isFirstClear && (
          <div className="font-ledger text-[11px] text-[#5e4c3a] bg-[#ebe0c6]/70 px-3 py-1.5 rounded-lg border border-[#8c7356]/40">
            Sector already logged in Field Journal · No duplicate rewards issued
          </div>
        )}

        {rewardResult?.cleanCrossingEarned && (
          <div className="font-ledger text-[11px] font-semibold text-[#3f6e40] flex items-center justify-center gap-1">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Clean Crossing Stamp Recorded (No Damage Taken)</span>
          </div>
        )}

        <div className="grid grid-cols-3 gap-2 bg-[#ebe0c6] p-3 rounded-xl border border-[#8c7356]/55 text-xs">
          <div>
            <div className="font-journal text-[#5e4c3a]">Duration</div>
            <div className="font-ledger font-bold text-[#241a12] text-sm mt-0.5">
              {stats.elapsedTime.toFixed(1)}s
            </div>
          </div>
          <div>
            <div className="font-journal text-[#5e4c3a]">Mode Switches</div>
            <div className="font-ledger font-bold text-[#3F7982] text-sm mt-0.5">
              {stats.modeSwitches}
            </div>
          </div>
          <div>
            <div className="font-journal text-[#5e4c3a]">Surges</div>
            <div className="font-ledger font-bold text-[#9c5316] text-sm mt-0.5">
              {stats.surgesSurvived}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={onNextLevel}
            data-start="true"
            className="w-full py-3 rounded-xl bg-[#4E7D4A] hover:bg-[#3f693c] border-2 border-[#241a12] text-[#f4ebd4] font-display font-bold text-sm tracking-wide flex items-center justify-center gap-2 shadow-md transition-colors cursor-pointer"
          >
            <span>Enter Sector {nextLevel.id} · {nextLevel.title}</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          {onOpenJournal && (
            <button
              type="button"
              onClick={onOpenJournal}
              className="w-full py-2 rounded-xl bg-[#e6dac0] hover:bg-[#d9c8a6] border border-[#6e553b] text-[#241a12] font-journal font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#9a7536]" />
              <span>Open Field Journal & Cosmetics</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

interface VictoryModalProps {
  onRestartAll: () => void;
  stats: GameStats;
  rewardResult?: CompletionRewardResult | null;
  onOpenJournal?: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  onRestartAll,
  stats,
  rewardResult = null,
  onOpenJournal,
}) => {
  const hasNewRewards = Boolean(
    rewardResult &&
      (rewardResult.newlyUnlockedCosmetics.length > 0 ||
        rewardResult.newlyUnlockedPlates.length > 0)
  );

  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center short-landscape:items-start justify-center p-3 sm:p-4 bg-[#1b140d]/85 select-none overflow-y-auto modal-scroll">
      <div className="max-w-lg w-full journal-sheet rounded-2xl p-5 sm:p-7 short-landscape:p-4 text-[#2b2118] flex flex-col gap-4 short-landscape:gap-3 text-center my-auto max-h-[calc(100dvh-1rem)] overflow-y-auto modal-scroll">
        <div className="w-14 h-14 rounded-full bg-[#f3dfc4] text-[#7c4514] border-2 border-[#C2742B] mx-auto flex items-center justify-center">
          <Award className="w-8 h-8" />
        </div>

        <div>
          <div className="font-ledger text-xs text-[#9c5316] font-semibold">
            Expedition Complete · Final Sector {LEVELS.length} Cleared
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#241a12] mt-1">
            Sanctuary & Sluice Reached
          </h2>
          <p className="font-journal text-xs sm:text-sm text-[#4a3726] mt-2 max-w-md mx-auto leading-relaxed">
            You guided the expedition barge through all {LEVELS.length} river sectors — mastering calm eddies, surge forecasts, stealth relays, and the Sluice of Listening Reeds.
          </p>
        </div>

        {hasNewRewards && rewardResult && (
          <div className="bg-[#f6eedb] border border-[#9a7536] rounded-xl p-3 text-left flex flex-col gap-1.5">
            <div className="font-ledger text-[10px] font-bold uppercase tracking-wide text-[#9c5316] flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Finale Archive Unlocked</span>
            </div>
            {rewardResult.newlyUnlockedCosmetics.map(cos => (
              <div key={cos.id} className="text-xs font-journal text-[#241a12]">
                <strong>{cos.name}</strong> — {cos.description}
              </div>
            ))}
            {rewardResult.newlyUnlockedPlates.map(plate => (
              <div key={plate.id} className="text-xs font-journal text-[#2C4B2A] pt-1 border-t journal-ink-divider">
                <strong>{plate.title}</strong> ({plate.specimen})
              </div>
            ))}
          </div>
        )}

        <div className="grid grid-cols-3 gap-2 bg-[#ebe0c6] p-3.5 rounded-xl border border-[#8c7356]/55 text-xs">
          <div>
            <div className="font-journal text-[#5e4c3a]">Sector Time</div>
            <div className="font-ledger font-bold text-[#241a12] text-sm mt-0.5">
              {stats.elapsedTime.toFixed(1)}s
            </div>
          </div>
          <div>
            <div className="font-journal text-[#5e4c3a]">Surges Passed</div>
            <div className="font-ledger font-bold text-[#3F7982] text-sm mt-0.5">
              {stats.surgesSurvived}
            </div>
          </div>
          <div>
            <div className="font-journal text-[#5e4c3a]">Mode Switches</div>
            <div className="font-ledger font-bold text-[#4E7D4A] text-sm mt-0.5">
              {stats.modeSwitches}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={onRestartAll}
            data-start="true"
            className="w-full py-3.5 rounded-xl bg-[#4E7D4A] hover:bg-[#3f693c] border-2 border-[#241a12] text-[#f4ebd4] font-display font-bold text-base tracking-wide flex items-center justify-center gap-2 shadow-md transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Chart Another Crossing</span>
          </button>

          {onOpenJournal && (
            <button
              type="button"
              onClick={onOpenJournal}
              className="w-full py-2.5 rounded-xl bg-[#e6dac0] hover:bg-[#d9c8a6] border border-[#6e553b] text-[#241a12] font-journal font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#9a7536]" />
              <span>Inspect Field Journal Collection</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

interface GameOverModalProps {
  onRestart: () => void;
  bargeProgress: number;
  stats?: GameStats;
  reason: string;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  onRestart,
  bargeProgress,
  stats,
  reason,
}) => {
  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center short-landscape:items-start justify-center p-3 sm:p-4 bg-[#1b140d]/85 select-none overflow-y-auto modal-scroll">
      <div className="max-w-md w-full journal-sheet rounded-2xl p-5 sm:p-8 short-landscape:p-4 text-[#2b2118] flex flex-col gap-4 sm:gap-5 short-landscape:gap-3 text-center my-auto max-h-[calc(100dvh-1rem)] overflow-y-auto modal-scroll">
        <div className="w-14 h-14 rounded-full bg-[#f4dad4] text-[#a83328] border-2 border-[#a83328] mx-auto flex items-center justify-center">
          <AlertOctagon className="w-7 h-7" />
        </div>

        <div>
          <div className="font-ledger text-xs text-[#a83328] font-semibold">
            Expedition Halted · Field Note
          </div>
          <h2 className="font-display text-2xl font-bold text-[#241a12] mt-1">
            Barge Lost in the Rapids
          </h2>
          <p className="font-journal text-xs text-[#a83328] mt-1.5">
            {reason || 'The engineer lost all camouflage scales to river threats.'}
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 bg-[#ebe0c6] p-3 rounded-xl border border-[#8c7356]/55 text-xs">
          <div>
            <div className="font-journal text-[#5e4c3a]">Distance Hauled</div>
            <div className="font-ledger font-bold text-[#241a12] text-sm mt-0.5">
              {Math.round(bargeProgress * 100)}%
            </div>
          </div>
          <div>
            <div className="font-journal text-[#5e4c3a]">Time Elapsed</div>
            <div className="font-ledger font-bold text-[#241a12] text-sm mt-0.5">
              {(stats?.elapsedTime || 0).toFixed(1)}s
            </div>
          </div>
        </div>

        <p className="font-journal text-xs text-[#4a3726] leading-relaxed">
          Field tip: Switch to <strong>Blue (Mist) [2]</strong> to stay quiet when
          stalking hounds pass or predator eyes open.
        </p>

        <button
          type="button"
          onClick={onRestart}
          data-start="true"
          className="w-full py-3.5 rounded-xl bg-[#a83328] hover:bg-[#8d2920] border-2 border-[#241a12] text-[#f4ebd4] font-display font-bold text-sm tracking-wide flex items-center justify-center gap-2 shadow-md transition-colors cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Retry Sector [R]</span>
        </button>
      </div>
    </div>
  );
};
