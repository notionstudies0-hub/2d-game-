import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  GameStatus,
  PigmentMode,
  GameStats,
  AccessibilitySettings,
  FieldJournalSave,
  CompletionRewardResult,
} from './game/types';
import { DEFAULT_ACCESSIBILITY } from './game/config';
import { LEVELS } from './game/levels';
import {
  loadJournalSave,
  saveJournalSave,
  recordLevelCompletion,
  equipCosmetic,
} from './game/journal';
import { GameCanvas, HUDData } from './components/GameCanvas';
import { HUD } from './components/HUD';
import {
  TitleModal,
  PauseModal,
  LevelCompleteModal,
  VictoryModal,
  GameOverModal,
} from './components/Modals';
import { FieldJournalModal } from './components/FieldJournalModal';
import { soundEngine } from './game/audio';

const INITIAL_STATS: GameStats = {
  elapsedTime: 0,
  modeSwitches: 0,
  surgesSurvived: 0,
  heatOverheats: 0,
  damageTaken: 0,
  bargeDelivered: false,
};

export default function App() {
  const [status, setStatus] = useState<GameStatus>('title');
  const [levelIndex, setLevelIndex] = useState<number>(0);
  const [restartTrigger, setRestartTrigger] = useState<number>(0);
  const [selectedMode, setSelectedMode] = useState<PigmentMode>('MOSS');
  const [isMuted, setIsMuted] = useState<boolean>(() => soundEngine.getMuted());
  const [accessibility, setAccessibility] = useState<AccessibilitySettings>(
    DEFAULT_ACCESSIBILITY
  );
  const [journalSave, setJournalSave] = useState<FieldJournalSave>(() =>
    loadJournalSave()
  );
  const [journalOpen, setJournalOpen] = useState<boolean>(false);
  const [journalInitialTab, setJournalInitialTab] = useState<
    'cosmetics' | 'plates' | 'entries'
  >('cosmetics');
  const [lastRewardResult, setLastRewardResult] =
    useState<CompletionRewardResult | null>(null);

  const statusRef = useRef<GameStatus>(status);
  statusRef.current = status;
  const levelIndexRef = useRef<number>(levelIndex);
  levelIndexRef.current = levelIndex;
  const journalSaveRef = useRef<FieldJournalSave>(journalSave);
  journalSaveRef.current = journalSave;

  // Live HUD metrics from canvas loop
  const [hudData, setHudData] = useState<HUDData>({
    bargeProgress: 0,
    activeMode: 'MOSS',
    heat: 0,
    isOverheated: false,
    overheatCooldown: 0,
    noiseLevel: 0,
    surgeActive: false,
    surgeWarning: false,
    surgeCountdown: 0,
    currentSpeed: 0.01,
    lives: 3,
    maxLives: 3,
    objectiveText: 'Approach the training capstan and press [E] to secure the rope.',
    levelIndex: 0,
    levelTitle: 'Jungle Training',
    activeCapstanName: 'Training Capstan',
    isHauling: false,
    isRecovering: false,
    isOverRange: false,
    inEddyLabel: null,
    activeRangeMin: 0,
    activeRangeMax: 1,
    stats: { ...INITIAL_STATS },
  });

  const [stats, setStats] = useState<GameStats>({ ...INITIAL_STATS });

  // Mirror status to document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state = status;
  }, [status]);

  // Support ?autostart=1, ?level=1..25, and ?status= for deterministic preview inspection
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const lvlParam = params.get('level');
      const parsedLvl = Number.parseInt(lvlParam || '', 10);
      if (!Number.isNaN(parsedLvl) && parsedLvl >= 1 && parsedLvl <= LEVELS.length) {
        setLevelIndex(parsedLvl - 1);
      }
      const statusParam = params.get('status') as GameStatus | null;
      if (statusParam) {
        setStatus(statusParam);
      } else if (params.get('autostart') === '1') {
        setStatus('playing');
      }
    }
  }, []);

  // Global keyboard shortcuts on Title & Pause screens (disabled while remapping keys or browsing Field Journal)
  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      if (document.body.dataset.remapping === 'true' || journalOpen) return;

      if (status === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        setLastRewardResult(null);
        setStatus('playing');
      } else if (
        status === 'paused' &&
        (e.code === accessibility.bindings.pause || e.code === 'Escape')
      ) {
        e.preventDefault();
        setStatus('playing');
      } else if (
        (status === 'paused' || status === 'game_over') &&
        e.code === accessibility.bindings.restart
      ) {
        e.preventDefault();
        setLastRewardResult(null);
        setRestartTrigger(prev => prev + 1);
        setSelectedMode('MOSS');
        setStats({ ...INITIAL_STATS });
        setStatus('playing');
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, [status, journalOpen, accessibility.bindings]);

  const handleStartGame = () => {
    setLastRewardResult(null);
    setStatus('playing');
  };

  const handleResume = () => {
    setStatus('playing');
  };

  const handlePause = () => {
    setStatus('paused');
  };

  const handleRestartLevel = () => {
    setLastRewardResult(null);
    setRestartTrigger(prev => prev + 1);
    setSelectedMode('MOSS');
    setStats({ ...INITIAL_STATS });
    setStatus('playing');
  };

  const handleNextLevel = () => {
    setLastRewardResult(null);
    setLevelIndex(prev => Math.min(LEVELS.length - 1, prev + 1));
    setRestartTrigger(prev => prev + 1);
    setSelectedMode('MOSS');
    setStats({ ...INITIAL_STATS });
    setStatus('playing');
  };

  const handleRestartAll = () => {
    setLastRewardResult(null);
    setLevelIndex(0);
    setRestartTrigger(prev => prev + 1);
    setSelectedMode('MOSS');
    setStats({ ...INITIAL_STATS });
    setStatus('playing');
  };

  const handleQuitToTitle = () => {
    setLastRewardResult(null);
    setRestartTrigger(prev => prev + 1);
    setSelectedMode('MOSS');
    setStats({ ...INITIAL_STATS });
    setStatus('title');
  };

  const handleToggleMute = () => {
    const newMuted = soundEngine.toggleMute();
    setIsMuted(newMuted);
  };

  const handleSelectMode = (mode: PigmentMode) => {
    setSelectedMode(mode);
  };

  const handleOpenJournal = (
    tab: 'cosmetics' | 'plates' | 'entries' = 'cosmetics'
  ) => {
    setJournalInitialTab(tab);
    setJournalOpen(true);
  };

  const handleEquipCosmetic = (cosmeticId: string | null) => {
    const updated = equipCosmetic(journalSaveRef.current, cosmeticId);
    journalSaveRef.current = updated;
    setJournalSave(updated);
    saveJournalSave(updated);
  };

  const handleSelectLevelFromJournal = (idx: number) => {
    const safeIdx = Math.max(0, Math.min(LEVELS.length - 1, idx));
    setLevelIndex(safeIdx);
    setLastRewardResult(null);
    setRestartTrigger(prev => prev + 1);
    setSelectedMode('MOSS');
    setStats({ ...INITIAL_STATS });
    if (statusRef.current === 'paused') {
      setStatus('title');
    }
  };

  const handleStatusChange = useCallback((newStatus: GameStatus, runStats?: GameStats) => {
    if (runStats) {
      setStats({ ...runStats });
    }
    if (
      (newStatus === 'level_complete' || newStatus === 'victory') &&
      statusRef.current !== 'level_complete' &&
      statusRef.current !== 'victory'
    ) {
      const completedLevelNum = levelIndexRef.current + 1;
      const cleanCrossing = (runStats?.damageTaken ?? 0) === 0;
      const rewardRes = recordLevelCompletion(
        journalSaveRef.current,
        completedLevelNum,
        { cleanCrossing }
      );
      journalSaveRef.current = rewardRes.nextSave;
      setJournalSave(rewardRes.nextSave);
      saveJournalSave(rewardRes.nextSave);
      setLastRewardResult(rewardRes);
    }
    setStatus(newStatus);
  }, []);

  const handleHudUpdate = useCallback((data: HUDData) => {
    setHudData(data);
    if (data.stats) {
      setStats({ ...data.stats });
    }
    setSelectedMode(data.activeMode);
  }, []);

  return (
    <div className="fixed inset-0 w-full h-[100dvh] bg-[#2B2219] flex flex-col items-center justify-center overflow-hidden">
      {/* 2D Canvas Game Simulation Engine */}
      <GameCanvas
        status={status}
        levelIndex={levelIndex}
        restartTrigger={restartTrigger}
        onStatusChange={handleStatusChange}
        onHudUpdate={handleHudUpdate}
        externalActiveMode={selectedMode}
        onModeChangedByGame={setSelectedMode}
        onMuteChangedByGame={setIsMuted}
        accessibility={accessibility}
        equippedCosmeticId={journalSave.equippedCosmeticId}
      />

      {/* In-Game Field-Journal HUD */}
      {(status === 'playing' || status === 'paused') && (
        <HUD
          bargeProgress={hudData.bargeProgress}
          activeMode={selectedMode}
          onSelectMode={handleSelectMode}
          heat={hudData.heat}
          isOverheated={hudData.isOverheated}
          overheatCooldown={hudData.overheatCooldown}
          noiseLevel={hudData.noiseLevel}
          surgeActive={hudData.surgeActive}
          surgeWarning={hudData.surgeWarning}
          surgeCountdown={hudData.surgeCountdown}
          currentSpeed={hudData.currentSpeed}
          lives={hudData.lives}
          maxLives={hudData.maxLives}
          objectiveText={hudData.objectiveText}
          levelIndex={hudData.levelIndex}
          levelTitle={hudData.levelTitle}
          isMuted={isMuted}
          onToggleMute={handleToggleMute}
          onPause={handlePause}
          onRestart={handleRestartLevel}
          activeCapstanName={hudData.activeCapstanName}
          isHauling={hudData.isHauling}
          isRecovering={hudData.isRecovering}
          isOverRange={hudData.isOverRange}
          inEddyLabel={hudData.inEddyLabel}
          activeRangeMin={hudData.activeRangeMin}
          activeRangeMax={hudData.activeRangeMax}
          accessibility={accessibility}
        />
      )}

      {/* Expedition Journal Modals */}
      {status === 'title' && !journalOpen && (
        <TitleModal
          onStart={handleStartGame}
          levelIndex={levelIndex}
          onSelectLevel={setLevelIndex}
          accessibility={accessibility}
          journalSave={journalSave}
          onOpenJournal={() => handleOpenJournal('cosmetics')}
        />
      )}

      {status === 'paused' && !journalOpen && (
        <PauseModal
          onResume={handleResume}
          onRestart={handleRestartLevel}
          onTitle={handleQuitToTitle}
          onOpenJournal={() => handleOpenJournal('cosmetics')}
          bargeProgress={hudData.bargeProgress}
          accessibility={accessibility}
          onUpdateAccessibility={setAccessibility}
        />
      )}

      {status === 'level_complete' && !journalOpen && (
        <LevelCompleteModal
          onNextLevel={handleNextLevel}
          stats={stats}
          levelIndex={levelIndex}
          rewardResult={lastRewardResult}
          onOpenJournal={() =>
            handleOpenJournal(
              lastRewardResult?.newlyUnlockedPlates.length ? 'plates' : 'cosmetics'
            )
          }
        />
      )}

      {status === 'victory' && !journalOpen && (
        <VictoryModal
          onRestartAll={handleRestartAll}
          stats={stats}
          rewardResult={lastRewardResult}
          onOpenJournal={() => handleOpenJournal('plates')}
        />
      )}

      {status === 'game_over' && !journalOpen && (
        <GameOverModal
          onRestart={handleRestartLevel}
          bargeProgress={hudData.bargeProgress}
          stats={stats}
          reason="The engineer lost all camouflage scales to river predators or patrolling hounds."
        />
      )}

      {journalOpen && (
        <FieldJournalModal
          save={journalSave}
          onClose={() => setJournalOpen(false)}
          onEquipCosmetic={handleEquipCosmetic}
          onSelectLevel={handleSelectLevelFromJournal}
          initialTab={journalInitialTab}
        />
      )}
    </div>
  );
}
