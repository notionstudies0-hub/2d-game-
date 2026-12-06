import { GameState, PigmentMode, Vector2D } from './types';
import { GAME_CONSTANTS } from './config';
import { LEVELS } from './levels';
import { getPointOnPath } from './physics';

/**
 * Creates a completely fresh GameState for the specified level index.
 * Shared by both GameCanvas and unit tests to verify restart & level progression invariants.
 */
export function createInitialGameState(lvlIdx: number): GameState {
  const safeIdx = Math.max(0, Math.min(LEVELS.length - 1, lvlIdx));
  const levelConfig = LEVELS[safeIdx] || LEVELS[0];
  const bargeStart = getPointOnPath(levelConfig.bargePath, 0);

  const initialCapstans = levelConfig.capstans.map(c => ({
    ...c,
    mode: 'MOSS' as PigmentMode,
  }));

  return {
    levelIndex: safeIdx,
    player: {
      x: levelConfig.playerSpawn.x,
      y: levelConfig.playerSpawn.y,
      vx: 0,
      vy: 0,
      radius: GAME_CONSTANTS.PLAYER_RADIUS,
      speed: GAME_CONSTANTS.PLAYER_SPEED,
      facingAngle: 0,
      walkFrame: 0,
      dockedCapstanId: initialCapstans[0]?.id || null,
      lives: GAME_CONSTANTS.MAX_LIVES,
      maxLives: GAME_CONSTANTS.MAX_LIVES,
      invulnerableTimer: 0,
      isHauling: false,
      targetMovePos: null,
      isMoving: false,
      idleTime: 0,
      modeShiftTimer: 0,
      recoilTimer: 0,
    },
    barge: {
      progress: 0,
      x: bargeStart.x,
      y: bargeStart.y,
      angle: bargeStart.angle,
      velocity: 0,
      width: GAME_CONSTANTS.BARGE_WIDTH,
      height: GAME_CONSTANTS.BARGE_LENGTH,
      cargoHealth: 100,
      bobOffset: 0,
    },
    capstans: initialCapstans,
    activeCapstanId: initialCapstans[0]?.id || null,
    sentries: levelConfig.sentries.map(s => ({
      ...s,
      patrolPoints: s.patrolPoints.map(pt => ({ ...pt })),
      investigatingPos: s.investigatingPos ? { ...s.investigatingPos } : null,
    })),
    predators: levelConfig.predators.map(p => ({
      ...p,
      cycleDuration: { ...p.cycleDuration },
    })),
    current: {
      baseStrength: levelConfig.currentBaseSpeed,
      surgeActive: false,
      surgeTimer: 0,
      surgeInterval: levelConfig.currentSurgeInterval,
      surgeDuration: levelConfig.currentSurgeDuration,
      currentStrength: levelConfig.currentBaseSpeed,
      flowDirection: Math.PI,
      surgeWarning: false,
      surgeCountdown: 0,
      surgeCycleIndex: 0,
      activeEddyLabel: null,
    },
    noiseLevel: 0,
    particles: [],
    footprints: [],
    stats: {
      elapsedTime: 0,
      modeSwitches: 0,
      surgesSurvived: 0,
      heatOverheats: 0,
      damageTaken: 0,
      bargeDelivered: false,
    },
    screenShake: 0,
    flashAlpha: 0,
    objectiveText: levelConfig.tip,
    dangerAlert: false,
  };
}

/**
 * Computes the ideal camera focus point so portrait viewports keep the engineer,
 * active capstan, and river corridor in view simultaneously.
 */
export function computeCameraFocus(state: GameState): Vector2D {
  const focusX = state.player.x * 0.6 + state.barge.x * 0.4;
  const focusY = state.player.y * 0.55 + state.barge.y * 0.45;
  return { x: focusX, y: focusY };
}
