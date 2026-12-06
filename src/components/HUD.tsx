import React from 'react';
import { PigmentMode, AccessibilitySettings } from '../game/types';
import { PIGMENT_MODES, DEFAULT_ACCESSIBILITY, formatKeyCode } from '../game/config';
import { PigmentStamp } from './PigmentStamp';
import {
  Volume2,
  VolumeX,
  Pause,
  RotateCcw,
  AlertTriangle,
  Flame,
  Waves,
  Compass,
} from 'lucide-react';

interface HUDProps {
  bargeProgress: number; // 0 to 1
  activeMode: PigmentMode;
  onSelectMode: (mode: PigmentMode) => void;
  heat: number; // 0 to 100
  isOverheated: boolean;
  overheatCooldown: number;
  noiseLevel: number; // 0 to 100
  surgeActive: boolean;
  surgeWarning?: boolean;
  surgeCountdown?: number;
  currentSpeed: number;
  lives: number;
  maxLives: number;
  objectiveText: string;
  levelIndex: number;
  levelTitle: string;
  isMuted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
  onRestart: () => void;
  activeCapstanName: string;
  isHauling: boolean;
  isRecovering?: boolean;
  isOverRange?: boolean;
  inEddyLabel?: string | null;
  activeRangeMin?: number;
  activeRangeMax?: number;
  accessibility?: AccessibilitySettings;
}

export const HUD: React.FC<HUDProps> = ({
  bargeProgress,
  activeMode,
  onSelectMode,
  heat,
  isOverheated,
  overheatCooldown,
  noiseLevel,
  surgeActive,
  surgeWarning = false,
  surgeCountdown = 0,
  lives,
  maxLives,
  objectiveText,
  levelIndex,
  levelTitle,
  isMuted,
  onToggleMute,
  onPause,
  onRestart,
  activeCapstanName,
  isRecovering = false,
  isOverRange = false,
  inEddyLabel = null,
  activeRangeMin = 0,
  activeRangeMax = 1,
  accessibility = DEFAULT_ACCESSIBILITY,
}) => {
  const progressPercent = Math.round(bargeProgress * 100);
  const rangeLeftPct = Math.max(0, Math.min(100, activeRangeMin * 100));
  const rangeWidthPct = Math.max(0, Math.min(100 - rangeLeftPct, (activeRangeMax - activeRangeMin) * 100));
  const { bindings, colorBlindSymbols } = accessibility;
  const modeHotkeys = [bindings.mode1, bindings.mode2, bindings.mode3];

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-2 sm:p-3 short-landscape:p-1.5 select-none text-[#2b2118]">
      {/* Top Expedition Header Strip (wraps cleanly to 2 compact rows on portrait mobile, single slim row on desktop & rotated phone) */}
      <div className="flex flex-col items-center gap-1.5 short-landscape:gap-1 w-full">
        <header className="w-full journal-sheet rounded-xl px-2.5 sm:px-4 short-landscape:px-2.5 py-2 short-landscape:py-1 pointer-events-auto flex flex-wrap sm:flex-nowrap short-landscape:flex-nowrap items-center justify-between gap-x-2 gap-y-1.5 sm:gap-4 short-landscape:gap-2">
          {/* Left: Sector Title & Chameleon Scales */}
          <div className="flex items-center gap-2 sm:gap-3.5 short-landscape:gap-2 min-w-0">
            <div className="leading-tight min-w-0">
              <div className="font-ledger text-[10px] sm:text-[11px] short-landscape:hidden text-[#5e4c3a] tracking-tight truncate">
                Sector {levelIndex + 1} · Field Log
              </div>
              <div className="font-display font-bold text-xs sm:text-base short-landscape:text-xs text-[#2b2118] leading-tight truncate">
                {levelTitle}
              </div>
            </div>

            <div className="hidden sm:block short-landscape:hidden h-6 w-px bg-[#4a3726]/25" />

            {/* Chameleon Scale Vitality */}
            <div
              className="flex items-center gap-1 shrink-0"
              aria-label={`${lives} of ${maxLives} Scales Remaining`}
              title={`Chameleon Scales: ${lives}/${maxLives}`}
            >
              {Array.from({ length: maxLives }).map((_, i) => {
                const isFilled = i < lives;
                return (
                  <div
                    key={i}
                    className={`w-5 h-5 sm:w-6 sm:h-6 short-landscape:w-4 short-landscape:h-4 rounded-md flex items-center justify-center border transition-colors ${
                      isFilled
                        ? 'bg-[#4E7D4A] border-[#2C4B2A] text-[#f4ebd4]'
                        : 'bg-[#e6dac0] border-[#8c7356]/50 text-[#8c7356]/50'
                    }`}
                  >
                    <svg className="w-3 h-3 sm:w-3.5 sm:h-3.5 short-landscape:w-2.5 short-landscape:h-2.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                    </svg>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right on Portrait Mobile (order-2), Right on Desktop/Landscape (order-3): Utility Actions */}
          <div className="flex items-center gap-1.5 shrink-0 sm:order-3 short-landscape:order-3">
            <button
              type="button"
              onClick={e => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              aria-label={isMuted ? 'Unmute Audio' : 'Mute Audio'}
              className="w-8 h-8 sm:w-9 sm:h-9 short-landscape:w-7 short-landscape:h-7 rounded-lg bg-[#e6dac0] hover:bg-[#d9c8a6] border border-[#6e553b] text-[#2b2118] flex items-center justify-center transition-colors cursor-pointer"
              title={isMuted ? 'Unmute [M]' : 'Mute [M]'}
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4 short-landscape:w-3.5 short-landscape:h-3.5 text-[#a83328]" />
              ) : (
                <Volume2 className="w-4 h-4 short-landscape:w-3.5 short-landscape:h-3.5 text-[#3f6e40]" />
              )}
            </button>

            <button
              type="button"
              onClick={e => {
                e.currentTarget.blur();
                onRestart();
              }}
              aria-label="Restart Sector"
              className="w-8 h-8 sm:w-9 sm:h-9 short-landscape:w-7 short-landscape:h-7 rounded-lg bg-[#e6dac0] hover:bg-[#d9c8a6] border border-[#6e553b] text-[#2b2118] flex items-center justify-center transition-colors cursor-pointer"
              title={`Restart Sector [${formatKeyCode(bindings.restart)}]`}
            >
              <RotateCcw className="w-4 h-4 short-landscape:w-3.5 short-landscape:h-3.5" />
            </button>

            <button
              type="button"
              onClick={e => {
                e.currentTarget.blur();
                onPause();
              }}
              aria-label="Pause Expedition"
              className="h-8 sm:h-9 short-landscape:h-7 px-2.5 sm:px-3 short-landscape:px-2 rounded-lg bg-[#4E7D4A] hover:bg-[#3f693c] border border-[#2C4B2A] text-[#f4ebd4] font-journal font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
              title={`Pause [${formatKeyCode(bindings.pause)} / Esc]`}
            >
              <Pause className="w-3.5 h-3.5" />
              <span className="hidden sm:inline short-landscape:hidden">Pause</span>
            </button>
          </div>

          {/* Center on Desktop & Landscape (order-2), Full-Width 2nd Row on Portrait Mobile (order-3 w-full) */}
          <div className="order-3 sm:order-2 short-landscape:order-2 w-full sm:w-auto short-landscape:w-auto sm:flex-1 short-landscape:flex-1 sm:max-w-md short-landscape:max-w-[230px] sm:mx-4 short-landscape:mx-2">
            <div className="flex justify-between items-baseline text-[11px] sm:text-xs short-landscape:text-[10px] mb-0.5 sm:mb-1 short-landscape:mb-0.5">
              <span className="font-journal font-semibold text-[#4a3726] flex items-center gap-1.5">
                <span>Barge Progress</span>
                {isRecovering && (
                  <span className="font-ledger text-[10px] text-[#9c5316] font-bold">
                    · Recover 60%
                  </span>
                )}
                {!isRecovering && isOverRange && (
                  <span className="font-ledger text-[10px] text-[#a83328] font-bold">
                    · Rope Limit
                  </span>
                )}
                {!isRecovering && !isOverRange && inEddyLabel && (
                  <span className="hidden sm:inline font-ledger text-[10px] text-[#2F686B] font-semibold">
                    · {inEddyLabel}
                  </span>
                )}
              </span>
              <span className="font-ledger font-bold text-[#2b2118] text-xs sm:text-sm short-landscape:text-[11px]">
                {progressPercent}%
              </span>
            </div>

            <div className="w-full h-2 sm:h-3 short-landscape:h-1.5 bg-[#ded1b3] rounded-sm overflow-hidden border border-[#5e4c3a] relative">
              {/* Active Capstan Station Operating Band */}
              <div
                className="absolute top-0 bottom-0 bg-[#4E7D4A]/20 border-x border-[#4E7D4A]/50 z-0"
                style={{ left: `${rangeLeftPct}%`, width: `${rangeWidthPct}%` }}
                title={`Active Station Range (${Math.round(rangeLeftPct)}%–${Math.round(
                  rangeLeftPct + rangeWidthPct
                )}%)`}
              />
              <div
                className="absolute left-1/2 top-0 bottom-0 w-px bg-[#4a3726]/45 z-10"
                title="Mid-River Mark (50%)"
              />
              <div
                className={`h-full transition-all duration-150 ease-out relative z-[5] ${
                  isRecovering ? 'bg-[#C2742B]' : 'bg-[#3F7982]'
                }`}
                style={{ width: `${Math.min(100, Math.max(0, progressPercent))}%` }}
              />
            </div>
          </div>
        </header>

        {/* Pinned Field Note Strip */}
        <div className="max-w-xl bg-[#f4ebd4]/95 border border-[#6e553b]/70 rounded-md px-2.5 sm:px-3 short-landscape:px-2 py-1 short-landscape:py-0.5 shadow-sm flex items-center gap-2 text-[11px] sm:text-xs short-landscape:text-[10px] text-[#3b2c1e]">
          <Compass className="w-3.5 h-3.5 short-landscape:w-3 short-landscape:h-3 text-[#9a7536] shrink-0" />
          <span className="font-journal leading-snug line-clamp-2 sm:line-clamp-none short-landscape:line-clamp-1">
            {objectiveText}
          </span>
        </div>
      </div>

      {/* Mobile Compact Mode & Telemetry Strip (above D-pad in portrait; centered between D-pad & Haul in rotated phone landscape) */}
      <div className="flex sm:hidden [@media(pointer:coarse)]:flex short-landscape:flex items-center justify-between gap-2 journal-sheet rounded-xl px-2 py-1.5 pointer-events-auto mb-[114px] short-landscape:mb-0 short-landscape:self-center short-landscape:w-auto short-landscape:py-1 short-landscape:px-2 short-landscape:gap-2">
        <div className="flex items-center gap-1">
          {(['MOSS', 'MIST', 'AMBER'] as PigmentMode[]).map((mode, idx) => {
            const cfg = PIGMENT_MODES[mode];
            const isSelected = activeMode === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={e => {
                  e.currentTarget.blur();
                  onSelectMode(mode);
                }}
                className={`min-h-[38px] short-landscape:min-h-[34px] px-2 short-landscape:px-1.5 py-1 short-landscape:py-0.5 rounded-lg text-xs font-journal font-semibold border flex items-center gap-1 transition-colors ${
                  isSelected
                    ? `${cfg.bgBadge} shadow-sm`
                    : 'bg-[#e6dac0] border-[#8c7356]/60 text-[#4a3726]'
                }`}
                aria-label={`Select ${cfg.name}`}
              >
                {colorBlindSymbols && <PigmentStamp mode={mode} className="w-3.5 h-3.5" />}
                <span>{cfg.shortName}</span>
                <span className="font-ledger text-[10px] opacity-75 short-landscape:hidden">
                  {formatKeyCode(modeHotkeys[idx])}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 short-landscape:gap-1.5 font-ledger text-[11px] shrink-0">
          <span className={isOverheated ? 'text-[#a83328] font-bold' : 'text-[#2b2118]'}>
            {isOverheated ? 'Jam' : `${Math.round(heat)}°`}
          </span>
          <span className={noiseLevel > 60 ? 'text-[#a83328] font-bold' : 'text-[#4a3726]'}>
            {Math.round(noiseLevel)}dB
          </span>
          {surgeActive ? (
            <span className="text-[#a83328] font-bold underline decoration-[#a83328]">
              Surge
            </span>
          ) : surgeWarning ? (
            <span className="text-[#9c5316] font-bold">
              {surgeCountdown.toFixed(1)}s
            </span>
          ) : inEddyLabel ? (
            <span className="text-[#2F686B] font-semibold">Eddy</span>
          ) : null}
        </div>
      </div>

      {/* Desktop / Tablet Bottom Field-Journal Clusters */}
      <div className="hidden sm:flex [@media(pointer:coarse)]:hidden short-landscape:hidden justify-between items-end gap-4 mt-auto">
        {/* Left Cluster: Pigment Swatch Tray */}
        <div className="journal-sheet rounded-xl p-2.5 pointer-events-auto flex flex-col gap-1.5 max-w-[355px]">
          <div className="flex items-center justify-between text-xs border-b journal-ink-divider pb-1">
            <span className="font-display font-bold text-[#2b2118]">
              Winch Modes
            </span>
            <span className="font-ledger text-[11px] text-[#5e4c3a]">
              {activeCapstanName}
            </span>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {(['MOSS', 'MIST', 'AMBER'] as PigmentMode[]).map((mode, idx) => {
              const cfg = PIGMENT_MODES[mode];
              const isSelected = activeMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={e => {
                    e.currentTarget.blur();
                    onSelectMode(mode);
                  }}
                  className={`p-2 rounded-lg border text-left transition-all flex flex-col justify-between cursor-pointer ${
                    isSelected
                      ? `${cfg.bgBadge} shadow-sm ring-1 ring-[#2b2118]/40`
                      : 'bg-[#ebe0c6] border-[#9a8161]/60 text-[#4a3726] hover:bg-[#e2d4b4]'
                  }`}
                  aria-label={`Select ${cfg.name}`}
                >
                  <div className="flex items-center justify-between w-full mb-0.5">
                    <span className="font-ledger text-[10px] font-semibold px-1 py-0.5 rounded bg-[#2b2118]/10 text-[#2b2118]">
                      [{formatKeyCode(modeHotkeys[idx])}]
                    </span>
                    {colorBlindSymbols ? (
                      <span style={{ color: cfg.inkAccent }}>
                        <PigmentStamp mode={mode} className="w-3.5 h-3.5" />
                      </span>
                    ) : (
                      <span
                        className="w-3 h-3 rounded-sm border border-[#2b2118]/40"
                        style={{ backgroundColor: cfg.color }}
                      />
                    )}
                  </div>
                  <div className="font-display font-bold text-xs leading-tight text-[#2b2118]">
                    {cfg.shortName}
                  </div>
                  <div className="font-journal text-[10px] text-[#4a3726] mt-0.5 leading-snug">
                    {mode === 'MOSS' && 'Balanced pull'}
                    {mode === 'MIST' && 'Quiet & anchored'}
                    {mode === 'AMBER' && 'Fast · runs hot'}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="text-[11px] font-journal text-[#4a3726] bg-[#ebe0c6]/70 rounded-md px-2 py-1 border border-[#8c7356]/35 leading-snug">
            <strong className="text-[#2b2118]">{PIGMENT_MODES[activeMode].name}:</strong>{' '}
            {PIGMENT_MODES[activeMode].description}
          </div>
        </div>

        {/* Right Cluster: Analog Winch & River Ledger */}
        <div className="journal-sheet rounded-xl p-2.5 pointer-events-auto flex flex-col gap-2 min-w-[250px]">
          {/* Winch Heat */}
          <div>
            <div className="flex justify-between items-center text-xs mb-1">
              <span className="flex items-center gap-1.5 font-journal font-semibold text-[#2b2118]">
                <Flame
                  className={`w-3.5 h-3.5 ${
                    isOverheated
                      ? 'text-[#a83328]'
                      : heat > 70
                      ? 'text-[#c2742b]'
                      : 'text-[#5e4c3a]'
                  }`}
                />
                <span>Winch Heat</span>
              </span>
              <span
                className={`font-ledger font-bold text-xs ${
                  isOverheated
                    ? 'text-[#a83328]'
                    : heat > 70
                    ? 'text-[#9c5316]'
                    : 'text-[#2b2118]'
                }`}
              >
                {isOverheated ? `Jammed (${overheatCooldown.toFixed(1)}s)` : `${Math.round(heat)}%`}
              </span>
            </div>
            <div className="w-full h-2 bg-[#ded1b3] rounded-sm overflow-hidden border border-[#5e4c3a]/70">
              <div
                className="h-full transition-all duration-100"
                style={{
                  width: `${Math.min(100, Math.max(0, heat))}%`,
                  backgroundColor: isOverheated
                    ? '#a83328'
                    : heat > 70
                    ? '#c2742b'
                    : '#4E7D4A',
                }}
              />
            </div>
          </div>

          {/* Acoustic Noise */}
          <div>
            <div className="flex justify-between items-center text-xs mb-1">
              <span className="font-journal font-semibold text-[#2b2118]">
                Acoustic Noise
              </span>
              <span
                className={`font-ledger font-bold text-xs ${
                  noiseLevel > 60
                    ? 'text-[#a83328]'
                    : noiseLevel > 30
                    ? 'text-[#9c5316]'
                    : 'text-[#4a3726]'
                }`}
              >
                {Math.round(noiseLevel)} dB
              </span>
            </div>
            <div className="w-full h-2 bg-[#ded1b3] rounded-sm overflow-hidden border border-[#5e4c3a]/70">
              <div
                className="h-full transition-all duration-100"
                style={{
                  width: `${Math.min(100, Math.max(0, noiseLevel))}%`,
                  backgroundColor:
                    noiseLevel > 60
                      ? '#a83328'
                      : noiseLevel > 30
                      ? '#c2742b'
                      : '#3F7982',
                }}
              />
            </div>
          </div>

          {/* River Flow Ledger */}
          <div
            className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 border ${
              surgeActive
                ? 'bg-[#f4dad4] border-[#a83328]'
                : surgeWarning
                ? 'bg-[#f3dfc4] border-[#c2742b]'
                : inEddyLabel
                ? 'bg-[#d8e7e8] border-[#3F7982]'
                : 'bg-[#ebe0c6] border-[#8c7356]/50'
            }`}
          >
            <div className="flex items-center gap-2">
              <Waves
                className={`w-4 h-4 ${
                  surgeActive
                    ? 'text-[#a83328]'
                    : surgeWarning
                    ? 'text-[#9c5316]'
                    : 'text-[#3F7982]'
                }`}
              />
              <div className="leading-tight">
                <div className="font-ledger text-[10px] text-[#5e4c3a]">
                  River Current
                </div>
                <div
                  className={`font-journal font-bold text-xs ${
                    surgeActive
                      ? 'text-[#a83328]'
                      : surgeWarning
                      ? 'text-[#9c5316]'
                      : 'text-[#2b2118]'
                  }`}
                >
                  {surgeActive
                    ? 'Rapids Surging'
                    : surgeWarning
                    ? `Surge Forming (${surgeCountdown.toFixed(1)}s)`
                    : inEddyLabel
                    ? `Calm · ${inEddyLabel}`
                    : 'Steady Flow'}
                </div>
              </div>
            </div>

            {(surgeActive || surgeWarning) && (
              <span
                className={`font-ledger text-[11px] font-bold flex items-center gap-1 ${
                  surgeActive ? 'text-[#a83328]' : 'text-[#9c5316]'
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                {surgeActive ? 'Surge' : 'Alert'}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
