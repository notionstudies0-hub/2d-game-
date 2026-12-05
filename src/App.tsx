import React, { useState, useEffect, useCallback } from 'react';
import {
  GameStatus,
  PigmentMode,
  GameStats,
  AccessibilitySettings,
} from './game/types';
import { DEFAULT_ACCESSIBILITY } from './game/config';
import { GameCanvas, HUDData } from './components/GameCanvas';
import { HUD } from './components/HUD';
import {
  TitleModal,
  PauseModal,
  LevelCompleteModal,
  VictoryModal,
  GameOverModal,
} from './components/Modals';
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

  // Live HUD metrics from canvas loop
  const [hudData, setHudData] = useState<HUDData>({
    bargeProgress: 0,
    activeMode: 'MOSS',
    heat: 0,
    isOverheated: false,
    overheatCooldown: 0,
    noiseLevel: 0,
    surgeActive: false,
    currentSpeed: 0.01,
    lives: 3,
    maxLives: 3,
    objectiveText: 'Approach the training capstan and press [E] to secure the rope.',
    levelIndex: 0,
    levelTitle: 'Jungle Training',
    activeCapstanName: 'Training Capstan',
    isHauling: false,
    stats: { ...INITIAL_STATS },
  });

  const [stats, setStats] = useState<GameStats>({ ...INITIAL_STATS });

  // Mirror status to document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state = status;
  }, [status]);

  // Support ?autostart=1, ?level=2, and ?status= for deterministic preview inspection
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const lvlParam = params.get('level');
      if (lvlParam === '2') {
        setLevelIndex(1);
      }
      const statusParam = params.get('status') as GameStatus | null;
      if (statusParam) {
        setStatus(statusParam);
      } else if (params.get('autostart') === '1') {
        setStatus('playing');
      }
    }
  }, []);

  // Global keyboard shortcuts on Title & Pause screens
  useEffect(() => {
    const handleGlobalKey = (e: KeyboardEvent) => {
      if (document.body.dataset.remapping === 'true') return;

      if (status === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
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
        setRestartTrigger(prev => prev + 1);
        setSelectedMode('MOSS');
        setStats({ ...INITIAL_STATS });
        setStatus('playing');
      }
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, [status, accessibility.bindings]);

  const handleStartGame = () => {
    setStatus('playing');
  };

  const handleResume = () => {
    setStatus('playing');
  };

  const handlePause = () => {
    setStatus('paused');
  };

  const handleRestartLevel = () => {
    setRestartTrigger(prev => prev + 1);
    setSelectedMode('MOSS');
    setStats({ ...INITIAL_STATS });
    setStatus('playing');
  };

  const handleNextLevel = () => {
    setLevelIndex(1);
    setRestartTrigger(prev => prev + 1);
    setSelectedMode('MOSS');
    setStats({ ...INITIAL_STATS });
    setStatus('playing');
  };

  const handleRestartAll = () => {
    setLevelIndex(0);
    setRestartTrigger(prev => prev + 1);
    setSelectedMode('MOSS');
    setStats({ ...INITIAL_STATS });
    setStatus('playing');
  };

  const handleQuitToTitle = () => {
    setLevelIndex(0);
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

  const handleStatusChange = useCallback((newStatus: GameStatus, runStats?: GameStats) => {
    if (runStats) {
      setStats({ ...runStats });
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
          accessibility={accessibility}
        />
      )}

      {/* Expedition Journal Modals */}
      {status === 'title' && (
        <TitleModal
          onStart={handleStartGame}
          levelIndex={levelIndex}
          accessibility={accessibility}
        />
      )}

      {status === 'paused' && (
        <PauseModal
          onResume={handleResume}
          onRestart={handleRestartLevel}
          onTitle={handleQuitToTitle}
          bargeProgress={hudData.bargeProgress}
          accessibility={accessibility}
          onUpdateAccessibility={setAccessibility}
        />
      )}

      {status === 'level_complete' && (
        <LevelCompleteModal onNextLevel={handleNextLevel} stats={stats} />
      )}

      {status === 'victory' && (
        <VictoryModal onRestartAll={handleRestartAll} stats={stats} />
      )}

      {status === 'game_over' && (
        <GameOverModal
          onRestart={handleRestartLevel}
          bargeProgress={hudData.bargeProgress}
          stats={stats}
          reason="The engineer lost all camouflage scales to river predators or patrolling hounds."
        />
      )}
    </div>
  );
}
