import React, { useRef, useEffect, useCallback } from 'react';
import {
  GameState,
  GameStatus,
  PigmentMode,
  Vector2D,
  GameStats,
  CameraState,
  AccessibilitySettings,
} from '../game/types';
import {
  GAME_CONSTANTS,
  PIGMENT_MODES,
  DEFAULT_ACCESSIBILITY,
  formatKeyCode,
} from '../game/config';
import { LEVELS } from '../game/levels';
import {
  updateRiverCurrent,
  updateBargePhysics,
  findActiveEddy,
  constrainPlayerMovement,
  isPositionWalkable,
  computeCameraState,
} from '../game/physics';
import { createInitialGameState, computeCameraFocus } from '../game/session';
import { updateCapstanState, updateGlobalNoise } from '../game/capstan';
import { updateEnemies } from '../game/enemies';
import { InputManager } from '../game/input';
import { GameRenderer } from '../game/renderer';
import { soundEngine } from '../game/audio';

export interface HUDData {
  bargeProgress: number;
  activeMode: PigmentMode;
  heat: number;
  isOverheated: boolean;
  overheatCooldown: number;
  noiseLevel: number;
  surgeActive: boolean;
  surgeWarning: boolean;
  surgeCountdown: number;
  currentSpeed: number;
  lives: number;
  maxLives: number;
  objectiveText: string;
  levelIndex: number;
  levelTitle: string;
  activeCapstanName: string;
  isHauling: boolean;
  isRecovering: boolean;
  isOverRange: boolean;
  inEddyLabel: string | null;
  activeRangeMin: number;
  activeRangeMax: number;
  stats: GameStats;
}

interface GameCanvasProps {
  status: GameStatus;
  levelIndex: number;
  restartTrigger: number;
  onStatusChange: (newStatus: GameStatus, stats?: GameStats) => void;
  onHudUpdate: (data: HUDData) => void;
  externalActiveMode: PigmentMode;
  onModeChangedByGame?: (mode: PigmentMode) => void;
  onMuteChangedByGame?: (muted: boolean) => void;
  accessibility?: AccessibilitySettings;
  equippedCosmeticId?: string | null;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({
  status,
  levelIndex,
  restartTrigger,
  onStatusChange,
  onHudUpdate,
  externalActiveMode,
  onModeChangedByGame,
  onMuteChangedByGame,
  accessibility = DEFAULT_ACCESSIBILITY,
  equippedCosmeticId = null,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const inputManagerRef = useRef<InputManager | null>(null);
  const rendererRef = useRef<GameRenderer | null>(null);
  const stateRef = useRef<GameState | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number>(performance.now());
  const hudThrottleTimer = useRef<number>(0);
  const viewportSizeRef = useRef<{ width: number; height: number }>({
    width: GAME_CONSTANTS.CANVAS_WIDTH,
    height: GAME_CONSTANTS.CANVAS_HEIGHT,
  });
  const cameraRef = useRef<CameraState | null>(null);
  const footprintDistRef = useRef<number>(0);
  const footprintStepLeftRef = useRef<boolean>(false);

  const accessibilityRef = useRef<AccessibilitySettings>(accessibility);
  accessibilityRef.current = accessibility;

  const equippedCosmeticIdRef = useRef<string | null>(equippedCosmeticId);
  equippedCosmeticIdRef.current = equippedCosmeticId;

  const idleDrawTimerRef = useRef<number>(0);
  const lastRenderedKeyRef = useRef<string>('');

  const statusRef = useRef<GameStatus>(status);
  statusRef.current = status;

  const onStatusChangeRef = useRef(onStatusChange);
  onStatusChangeRef.current = onStatusChange;

  const onHudUpdateRef = useRef(onHudUpdate);
  onHudUpdateRef.current = onHudUpdate;

  const onModeChangedByGameRef = useRef(onModeChangedByGame);
  onModeChangedByGameRef.current = onModeChangedByGame;

  const onMuteChangedByGameRef = useRef(onMuteChangedByGame);
  onMuteChangedByGameRef.current = onMuteChangedByGame;

  const initLevel = useCallback((lvlIdx: number): GameState => {
    footprintDistRef.current = 0;
    cameraRef.current = null;
    return createInitialGameState(lvlIdx);
  }, []);

  const pushHudSnapshot = useCallback((state: GameState) => {
    const levelConfig = LEVELS[state.levelIndex] || LEVELS[0];
    const activeCap = state.capstans.find(c => c.id === state.activeCapstanId);
    const activeEddy = findActiveEddy(state.barge.progress, levelConfig.eddyZones);
    const isRecovering = Boolean(
      activeCap && activeCap.cableConnected && state.barge.progress < activeCap.activeProgressMin
    );
    const isOverRange = Boolean(
      activeCap && activeCap.cableConnected && state.barge.progress > activeCap.activeProgressMax
    );
    onHudUpdateRef.current({
      bargeProgress: state.barge.progress,
      activeMode: activeCap?.mode || 'MOSS',
      heat: activeCap?.heat || 0,
      isOverheated: activeCap?.isOverheated || false,
      overheatCooldown: activeCap?.overheatCooldown || 0,
      noiseLevel: state.noiseLevel,
      surgeActive: state.current.surgeActive,
      surgeWarning: Boolean(state.current.surgeWarning),
      surgeCountdown: state.current.surgeCountdown || 0,
      currentSpeed: state.current.currentStrength,
      lives: state.player.lives,
      maxLives: state.player.maxLives,
      objectiveText: state.objectiveText,
      levelIndex: state.levelIndex,
      levelTitle: levelConfig.title,
      activeCapstanName: activeCap?.name || 'Station 1',
      isHauling: state.player.isHauling,
      isRecovering,
      isOverRange,
      inEddyLabel: activeEddy?.label ?? null,
      activeRangeMin: activeCap?.activeProgressMin ?? 0,
      activeRangeMax: activeCap?.activeProgressMax ?? 1,
      stats: { ...state.stats },
    });
  }, []);

  // Reset level state FIRST on level change or restart trigger (before syncing externalActiveMode)
  useEffect(() => {
    const fresh = initLevel(levelIndex);
    stateRef.current = fresh;
    lastTimeRef.current = performance.now();
    inputManagerRef.current?.clearHeldInputs();
    pushHudSnapshot(fresh);
  }, [levelIndex, restartTrigger, initLevel, pushHudSnapshot]);

  // Clear held inputs whenever leaving active gameplay
  useEffect(() => {
    if (status !== 'playing') {
      inputManagerRef.current?.clearHeldInputs();
    }
  }, [status]);

  // Sync external mode changes (from HUD clicks)
  useEffect(() => {
    if (!stateRef.current) return;
    const activeCap = stateRef.current.capstans.find(
      c => c.id === stateRef.current?.activeCapstanId
    );
    if (activeCap && activeCap.mode !== externalActiveMode) {
      stateRef.current.player.modeShiftPrevColor = PIGMENT_MODES[activeCap.mode].color;
      stateRef.current.player.modeShiftTimer = 0.65;
      activeCap.mode = externalActiveMode;
      soundEngine.playModeShift(externalActiveMode);
      stateRef.current.stats.modeSwitches += 1;
    }
  }, [externalActiveMode]);

  // Sync remappable key bindings to InputManager
  useEffect(() => {
    if (inputManagerRef.current) {
      inputManagerRef.current.setBindings(accessibility.bindings);
    }
  }, [accessibility.bindings]);

  // Observe responsive container size for desktop + portrait mobile camera framing
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const updateSize = () => {
      const rect = container.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        viewportSizeRef.current = { width: rect.width, height: rect.height };
      }
    };
    updateSize();

    const observer = new ResizeObserver(updateSize);
    observer.observe(container);
    window.addEventListener('resize', updateSize);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, []);

  // Main animation and physics simulation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const inputManager = new InputManager();
    inputManager.setBindings(accessibilityRef.current.bindings);
    inputManager.attach(canvas);
    inputManagerRef.current = inputManager;

    const renderer = new GameRenderer(ctx);
    rendererRef.current = renderer;

    if (!stateRef.current) {
      stateRef.current = initLevel(levelIndex);
    }

    // Push immediate snapshot so HUD matches reset state immediately
    pushHudSnapshot(stateRef.current);

    const loop = (timestamp: number) => {
      const rawDt = (timestamp - lastTimeRef.current) / 1000;
      lastTimeRef.current = timestamp;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      const state = stateRef.current;
      const a11y = accessibilityRef.current;
      const currentStatus = statusRef.current;

      if (state) {
        const levelConfig = LEVELS[state.levelIndex] || LEVELS[0];

        // Compute live responsive camera and sync to InputManager before polling
        const focus = computeCameraFocus(state);
        const vp = viewportSizeRef.current;
        const willBePortrait = vp.height > vp.width && vp.width < 768;
        const sameOrientation =
          cameraRef.current && cameraRef.current.isPortrait === willBePortrait;
        const camera = computeCameraState(
          vp.width,
          vp.height,
          focus.x,
          focus.y,
          sameOrientation ? cameraRef.current?.x : undefined,
          sameOrientation ? cameraRef.current?.y : undefined,
          a11y.reducedMotion ? 0.35 : 0.14
        );
        cameraRef.current = camera;
        inputManager.setCamera(camera);

        const input = inputManager.poll();

        if (input.justPaused && currentStatus === 'playing') {
          onStatusChangeRef.current('paused', { ...state.stats });
        } else if (input.justRestarted && currentStatus === 'playing') {
          const fresh = initLevel(state.levelIndex);
          stateRef.current = fresh;
          pushHudSnapshot(fresh);
        } else if (input.justToggledMute) {
          const nextMuted = soundEngine.toggleMute();
          onMuteChangedByGameRef.current?.(nextMuted);
        }

        if (currentStatus === 'playing' && stateRef.current === state) {
          state.stats.elapsedTime += dt;

          if (state.screenShake > 0) {
            state.screenShake = Math.max(0, state.screenShake - dt * 2.5);
          }
          if (state.flashAlpha > 0) {
            state.flashAlpha = Math.max(0, state.flashAlpha - dt * 3.0);
          }
          if (state.player.invulnerableTimer > 0) {
            state.player.invulnerableTimer = Math.max(
              0,
              state.player.invulnerableTimer - dt
            );
          }
          if ((state.player.modeShiftTimer || 0) > 0) {
            state.player.modeShiftTimer = Math.max(
              0,
              (state.player.modeShiftTimer || 0) - dt
            );
          }
          if ((state.player.recoilTimer || 0) > 0) {
            state.player.recoilTimer = Math.max(
              0,
              (state.player.recoilTimer || 0) - dt
            );
          }

          // 1. Pointer Click-to-Move / Click-to-Interact
          if (input.justClickedPos) {
            const click = input.justClickedPos;
            let clickedCapstan: typeof state.capstans[0] | null = null;
            state.capstans.forEach(c => {
              if (Math.hypot(click.x - c.x, click.y - c.y) <= c.interactRadius) {
                clickedCapstan = c;
              }
            });

            if (clickedCapstan) {
              const cap = clickedCapstan as typeof state.capstans[0];
              const distToPlayer = Math.hypot(
                state.player.x - cap.x,
                state.player.y - cap.y
              );
              if (distToPlayer <= cap.interactRadius + 18) {
                if (!cap.cableConnected) {
                  state.capstans.forEach(o => {
                    if (o.id !== cap.id) o.cableConnected = false;
                  });
                  cap.cableConnected = true;
                }
                state.activeCapstanId = cap.id;
                soundEngine.playInteractClick();
                state.objectiveText = `Line secured to ${cap.name}. Hold [${formatKeyCode(
                  a11y.bindings.haul
                )}] to haul.`;
                state.player.targetMovePos = null;
              } else {
                state.player.targetMovePos = { x: cap.x, y: cap.y };
              }
            } else if (isPositionWalkable(click, levelConfig.walkablePolygons)) {
              state.player.targetMovePos = { x: click.x, y: click.y };
            }
          }

          // 2. Player Movement Execution
          const prevX = state.player.x;
          const prevY = state.player.y;
          const moveX = input.moveAxisX;
          const moveY = input.moveAxisY;

          if (moveX !== 0 || moveY !== 0) {
            state.player.targetMovePos = null;
            state.player.facingAngle = Math.atan2(moveY, moveX);
            state.player.walkFrame += dt * 4;

            const delta = {
              x: moveX * state.player.speed * dt,
              y: moveY * state.player.speed * dt,
            };

            const constrained = constrainPlayerMovement(
              { x: state.player.x, y: state.player.y },
              delta,
              levelConfig.walkablePolygons,
              GAME_CONSTANTS.PLAYER_RADIUS
            );
            state.player.x = constrained.x;
            state.player.y = constrained.y;
          } else if (state.player.targetMovePos) {
            const dx = state.player.targetMovePos.x - state.player.x;
            const dy = state.player.targetMovePos.y - state.player.y;
            const dist = Math.hypot(dx, dy);

            if (dist <= 6) {
              state.player.targetMovePos = null;
            } else {
              state.player.facingAngle = Math.atan2(dy, dx);
              state.player.walkFrame += dt * 4;
              const moveDist = Math.min(dist, state.player.speed * dt);
              const delta = {
                x: (dx / dist) * moveDist,
                y: (dy / dist) * moveDist,
              };
              const constrained = constrainPlayerMovement(
                { x: state.player.x, y: state.player.y },
                delta,
                levelConfig.walkablePolygons,
                GAME_CONSTANTS.PLAYER_RADIUS
              );

              if (
                Math.hypot(constrained.x - state.player.x, constrained.y - state.player.y) <
                0.05
              ) {
                state.player.targetMovePos = null;
              } else {
                state.player.x = constrained.x;
                state.player.y = constrained.y;
              }
            }
          }

          // Leave faint ink footprints along wooden boardwalks & track movement/idle timers
          const movedDist = Math.hypot(state.player.x - prevX, state.player.y - prevY);
          state.player.isMoving = movedDist > 0.05;
          if (state.player.isMoving) {
            state.player.idleTime = 0;
            footprintDistRef.current += movedDist;
            if (footprintDistRef.current >= 24) {
              footprintDistRef.current = 0;
              footprintStepLeftRef.current = !footprintStepLeftRef.current;
              state.footprints.push({
                x: state.player.x,
                y: state.player.y,
                angle: state.player.facingAngle,
                isLeft: footprintStepLeftRef.current,
                life: 0,
                maxLife: 2.6,
              });
              if (state.footprints.length > 36) {
                state.footprints.shift();
              }
            }
          }

          state.footprints = state.footprints
            .map(fp => ({ ...fp, life: fp.life + dt }))
            .filter(fp => fp.life < fp.maxLife);

          // 3. Proximity to Capstans & Interact Key
          let nearbyCapstan: typeof state.capstans[0] | null = null;
          state.capstans.forEach(c => {
            if (Math.hypot(state.player.x - c.x, state.player.y - c.y) <= c.interactRadius) {
              nearbyCapstan = c;
            }
          });

          if (nearbyCapstan && input.justInteracted) {
            const cap = nearbyCapstan as typeof state.capstans[0];
            if (!cap.cableConnected) {
              state.capstans.forEach(other => {
                if (other.id !== cap.id) other.cableConnected = false;
              });
              cap.cableConnected = true;
              state.activeCapstanId = cap.id;
              soundEngine.playInteractClick();
              state.objectiveText = `Line secured to ${cap.name}. Hold [${formatKeyCode(
                a11y.bindings.haul
              )}] to haul.`;
            } else {
              state.activeCapstanId = cap.id;
              soundEngine.playInteractClick();
            }
          }

          // 4. Mode Switch Inputs
          const activeCapstan = state.capstans.find(
            c => c.id === state.activeCapstanId
          );
          if (activeCapstan) {
            let nextMode: PigmentMode | null = null;
            if (input.justSwitchedMode1) nextMode = 'MOSS';
            if (input.justSwitchedMode2) nextMode = 'MIST';
            if (input.justSwitchedMode3) nextMode = 'AMBER';

            if (nextMode && nextMode !== activeCapstan.mode) {
              state.player.modeShiftPrevColor = PIGMENT_MODES[activeCapstan.mode].color;
              state.player.modeShiftTimer = 0.65;
              activeCapstan.mode = nextMode;
              soundEngine.playModeShift(nextMode);
              state.stats.modeSwitches += 1;
              if (onModeChangedByGameRef.current) {
                onModeChangedByGameRef.current(nextMode);
              }
            }
          }

          // 5. Hauling Action
          const playerIsNearActive = activeCapstan
            ? Math.hypot(
                state.player.x - activeCapstan.x,
                state.player.y - activeCapstan.y
              ) <=
              activeCapstan.interactRadius + 30
            : false;

          const isHauling =
            input.isHauling &&
            playerIsNearActive &&
            (activeCapstan?.cableConnected || false);
          state.player.isHauling = isHauling;
          if (!state.player.isMoving && !isHauling) {
            state.player.idleTime = (state.player.idleTime || 0) + dt;
          } else {
            state.player.idleTime = 0;
          }

          if (isHauling && activeCapstan && !activeCapstan.isOverheated) {
            const modeCfg = PIGMENT_MODES[activeCapstan.mode];
            soundEngine.playRatchet(modeCfg.haulSpeed * 25);

            if (
              !a11y.reducedMotion &&
              Math.random() < (modeCfg.noiseGenerationRate / 100) * 0.55
            ) {
              state.particles.push({
                x: activeCapstan.x,
                y: activeCapstan.y,
                vx: (Math.random() - 0.5) * 32,
                vy: (Math.random() - 0.5) * 32,
                life: 0,
                maxLife: 0.55,
                size: 10,
                color: modeCfg.color,
                type: 'sound_wave',
                alpha: 0.65,
              });
            }
          }

          // 6. Update Capstans
          state.capstans.forEach(c => {
            const isThisHauling = isHauling && c.id === state.activeCapstanId;
            const res = updateCapstanState(c, isThisHauling, dt);
            Object.assign(c, res.updatedCapstan);

            if (res.didJamJustHappen) {
              soundEngine.playSteamHiss();
              state.stats.heatOverheats += 1;
              if (a11y.screenShake && !a11y.reducedMotion) {
                state.screenShake = 0.5;
              }

              const steamCount = a11y.reducedMotion ? 5 : 14;
              for (let i = 0; i < steamCount; i++) {
                state.particles.push({
                  x: c.x + (Math.random() - 0.5) * 20,
                  y: c.y + (Math.random() - 0.5) * 20,
                  vx: (Math.random() - 0.5) * 75,
                  vy: -Math.random() * 85 - 20,
                  life: 0,
                  maxLife: 0.8 + Math.random() * 0.35,
                  size: 4 + Math.random() * 6,
                  color: 'rgba(244, 235, 212, 0.85)',
                  type: 'steam',
                  alpha: 0.8,
                });
              }
            }

            if (c.heat > 60 && !a11y.reducedMotion && Math.random() < 0.25) {
              state.particles.push({
                x: c.x + (Math.random() - 0.5) * 16,
                y: c.y - 10,
                vx: (Math.random() - 0.5) * 18,
                vy: -Math.random() * 38 - 10,
                life: 0,
                maxLife: 0.5,
                size: 3 + Math.random() * 4,
                color: 'rgba(235, 200, 155, 0.55)',
                type: 'steam',
                alpha: 0.55,
              });
            }
          });

          // 7. Single-Pass Global Noise Update
          state.noiseLevel = updateGlobalNoise(
            state.noiseLevel,
            isHauling,
            activeCapstan || null,
            dt
          );

          // 8. River Current & Surge Cycle
          const prevSurge = state.current.surgeActive;
          const currentRes = updateRiverCurrent(
            state.current,
            dt,
            levelConfig.currentSurgeMultiplier,
            levelConfig.surgePreWarningDuration ?? 1.9
          );
          state.current.currentStrength = currentRes.currentStrength;
          state.current.surgeActive = currentRes.surgeActive;
          state.current.surgeTimer = currentRes.surgeTimer;
          state.current.surgeWarning = currentRes.surgeWarning;
          state.current.surgeCountdown = currentRes.surgeCountdown;
          state.current.surgeCycleIndex = currentRes.surgeCycleIndex;

          if (currentRes.surgeActive && !prevSurge) {
            soundEngine.playSurgeWhoosh();
            state.stats.surgesSurvived += 1;
          }

          // 9. Barge Physics (with sheltered eddy dampening)
          const activeEddy = findActiveEddy(state.barge.progress, levelConfig.eddyZones);
          state.current.activeEddyLabel = activeEddy?.label ?? null;

          const updatedBarge = updateBargePhysics(
            state.barge,
            levelConfig.bargePath,
            isHauling,
            activeCapstan || null,
            state.current.currentStrength,
            dt,
            levelConfig.eddyZones
          );
          state.barge = updatedBarge;

          if (
            !a11y.reducedMotion &&
            Math.abs(updatedBarge.velocity) > 0.005 &&
            Math.random() < 0.35
          ) {
            state.particles.push({
              x: updatedBarge.x + (Math.random() - 0.5) * 24,
              y: updatedBarge.y + (Math.random() - 0.5) * 14,
              vx: -Math.cos(updatedBarge.angle) * 28,
              vy: -Math.sin(updatedBarge.angle) * 28,
              life: 0,
              maxLife: 0.65,
              size: 3 + Math.random() * 3,
              color: 'rgba(244, 238, 222, 0.55)',
              type: 'water',
              alpha: 0.55,
            });
          }

          // Multi-capstan relay zone, transfer-recovery, & eddy prompts
          if (state.capstans.length > 1) {
            const capIdx = state.capstans.findIndex(c => c.id === state.activeCapstanId);
            const activeCap = state.capstans[capIdx];
            if (activeCap) {
              if (
                activeCap.activeProgressMax < 1.0 &&
                updatedBarge.progress >= activeCap.activeProgressMax - 0.02 &&
                capIdx < state.capstans.length - 1
              ) {
                const nextCap = state.capstans[capIdx + 1];
                state.objectiveText = `Rope near limit! Cross to ${nextCap.name} and press [${formatKeyCode(
                  a11y.bindings.interact
                )}] to transfer.`;
              } else if (
                activeCap.cableConnected &&
                activeCap.activeProgressMin > 0 &&
                updatedBarge.progress < activeCap.activeProgressMin
              ) {
                state.objectiveText = `Recovering barge at 60% speed — hold [${formatKeyCode(
                  a11y.bindings.haul
                )}] to pull back into ${activeCap.name} range.`;
              } else if (activeEddy) {
                state.objectiveText = `Resting in ${activeEddy.label || 'Calm Eddy'} — calm water reduces drift while cooling gear.`;
              } else if (currentRes.surgeWarning) {
                state.objectiveText = `Current darkening — surge forming in ${currentRes.surgeCountdown.toFixed(
                  1
                )}s! Switch to Blue if needed.`;
              } else {
                state.objectiveText = `Engaged with ${activeCap.name}. Hold [${formatKeyCode(
                  a11y.bindings.haul
                )}] to haul barge — pause if predator eyes open.`;
              }
            }
          } else if (activeEddy) {
            state.objectiveText = `Resting in ${activeEddy.label || 'Calm Eddy'} — calm water reduces drift.`;
          } else if (currentRes.surgeWarning) {
            state.objectiveText = `Current darkening — surge forming in ${currentRes.surgeCountdown.toFixed(
              1
            )}s!`;
          }

          // 10. Enemy Sentry & Predator AI
          const noiseOrigin: Vector2D = activeCapstan
            ? { x: activeCapstan.x, y: activeCapstan.y }
            : { x: state.player.x, y: state.player.y };

          const enemyRes = updateEnemies(
            state.sentries,
            state.predators,
            state.player,
            isHauling,
            state.noiseLevel,
            noiseOrigin,
            dt,
            levelConfig.walkablePolygons
          );

          state.sentries = enemyRes.updatedSentries;
          state.predators = enemyRes.updatedPredators;

          if (enemyRes.alertSoundTriggered) {
            soundEngine.playAlertPing();
          }

          if (enemyRes.playerCaught && state.player.invulnerableTimer <= 0) {
            soundEngine.playPlayerHurt();
            state.player.lives -= 1;
            state.stats.damageTaken += 1;
            state.player.invulnerableTimer = GAME_CONSTANTS.INVULNERABILITY_TIME;
            state.player.recoilTimer = 0.55;
            if (a11y.screenShake && !a11y.reducedMotion) {
              state.screenShake = 1.0;
            }
            state.flashAlpha = a11y.reducedMotion ? 0.35 : 0.85;

            const pushBack = constrainPlayerMovement(
              { x: state.player.x, y: state.player.y },
              { x: -30, y: -20 },
              levelConfig.walkablePolygons,
              GAME_CONSTANTS.PLAYER_RADIUS
            );
            state.player.x = pushBack.x;
            state.player.y = pushBack.y;

            if (state.player.lives <= 0) {
              onStatusChangeRef.current('game_over', { ...state.stats });
            }
          }

          // 11. Particles tick
          state.particles = state.particles
            .map(p => {
              p.life += dt;
              p.x += p.vx * dt;
              p.y += p.vy * dt;
              p.alpha = Math.max(0, 1 - p.life / p.maxLife);
              if (p.type === 'sound_wave') {
                p.size += dt * 52;
              }
              return p;
            })
            .filter(p => p.life < p.maxLife);

          // 12. Win Condition (guarded so game_over & victory never collide on same frame)
          if (state.player.lives > 0 && state.barge.progress >= 0.99) {
            state.stats.bargeDelivered = true;
            soundEngine.playVictoryFanfare();
            if (state.levelIndex < LEVELS.length - 1) {
              onStatusChangeRef.current('level_complete', { ...state.stats });
            } else {
              onStatusChangeRef.current('victory', { ...state.stats });
            }
          }
        }

        // Render at full framerate while playing; throttle background canvas redraws when a modal covers it
        const renderKey = `${state.levelIndex}:${Math.round(vp.width)}x${Math.round(vp.height)}:${
          equippedCosmeticIdRef.current || ''
        }:${currentStatus}`;
        idleDrawTimerRef.current += dt;
        const shouldRender =
          currentStatus === 'playing' ||
          renderKey !== lastRenderedKeyRef.current ||
          idleDrawTimerRef.current >= 0.16;

        if (shouldRender) {
          lastRenderedKeyRef.current = renderKey;
          idleDrawTimerRef.current = 0;
          renderer.render(
            state,
            levelConfig,
            camera,
            currentStatus === 'playing' ? dt : 0.05,
            a11y.reducedMotion,
            a11y.bindings,
            equippedCosmeticIdRef.current
          );
        }

        hudThrottleTimer.current += dt;
        if (hudThrottleTimer.current >= 0.065) {
          hudThrottleTimer.current = 0;
          pushHudSnapshot(stateRef.current || state);
        }
      }

      animFrameRef.current = requestAnimationFrame(loop);
    };

    animFrameRef.current = requestAnimationFrame(loop);

    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
      inputManager.detach();
    };
  }, [initLevel, pushHudSnapshot]);

  // Touch handlers
  const handleTouchDpad = (
    dx: number,
    dy: number,
    e?: React.PointerEvent<HTMLButtonElement>
  ) => {
    if (e) {
      e.preventDefault();
      if (dx !== 0 || dy !== 0) {
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // ignore if unsupported
        }
      }
    }
    if (inputManagerRef.current) {
      inputManagerRef.current.virtualMoveX = dx;
      inputManagerRef.current.virtualMoveY = dy;
    }
  };

  const handleTouchHaulStart = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    if (inputManagerRef.current) {
      inputManagerRef.current.virtualHaul = true;
    }
  };

  const handleTouchHaulEnd = () => {
    if (inputManagerRef.current) {
      inputManagerRef.current.virtualHaul = false;
    }
  };

  const handleTouchInteract = (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (inputManagerRef.current) {
      inputManagerRef.current.virtualInteract = true;
    }
  };

  return (
    <div
      ref={containerRef}
      onContextMenu={e => e.preventDefault()}
      className="relative w-full h-full flex items-center justify-center bg-[#2B2219] overflow-hidden select-none"
    >
      <canvas
        ref={canvasRef}
        className="w-full h-full block touch-none outline-none select-none"
        tabIndex={0}
        aria-label="Chameleon Capstan Expedition Canvas"
      />

      {/* Mobile Field-Kit Touch Controls (shown on narrow screens, coarse-pointer touchscreens & rotated short-landscape phones) */}
      {status === 'playing' && (
        <div
          onContextMenu={e => e.preventDefault()}
          className="absolute inset-x-0 bottom-2 short-landscape:bottom-1.5 pb-[env(safe-area-inset-bottom)] pointer-events-none sm:hidden [@media(pointer:coarse)]:flex short-landscape:flex flex justify-between items-end px-2.5 short-landscape:px-2 z-30 select-none"
        >
          {/* Brass & Paper D-Pad */}
          <div className="pointer-events-auto journal-sheet rounded-xl p-1.5 short-landscape:p-1 flex flex-col items-center gap-1 shadow-lg">
            <button
              type="button"
              onPointerDown={e => handleTouchDpad(0, -1, e)}
              onPointerUp={() => handleTouchDpad(0, 0)}
              onPointerCancel={() => handleTouchDpad(0, 0)}
              className="w-11 h-11 short-landscape:w-10 short-landscape:h-10 rounded-lg bg-[#e6dac0] active:bg-[#4E7D4A] active:text-[#f4ebd4] border border-[#6e553b] text-[#2b2118] font-bold flex items-center justify-center text-xs touch-none"
              aria-label="Move North"
            >
              ▲
            </button>
            <div className="flex gap-1">
              <button
                type="button"
                onPointerDown={e => handleTouchDpad(-1, 0, e)}
                onPointerUp={() => handleTouchDpad(0, 0)}
                onPointerCancel={() => handleTouchDpad(0, 0)}
                className="w-11 h-11 short-landscape:w-10 short-landscape:h-10 rounded-lg bg-[#e6dac0] active:bg-[#4E7D4A] active:text-[#f4ebd4] border border-[#6e553b] text-[#2b2118] font-bold flex items-center justify-center text-xs touch-none"
                aria-label="Move West"
              >
                ◀
              </button>
              <button
                type="button"
                onPointerDown={e => handleTouchDpad(0, 1, e)}
                onPointerUp={() => handleTouchDpad(0, 0)}
                onPointerCancel={() => handleTouchDpad(0, 0)}
                className="w-11 h-11 short-landscape:w-10 short-landscape:h-10 rounded-lg bg-[#e6dac0] active:bg-[#4E7D4A] active:text-[#f4ebd4] border border-[#6e553b] text-[#2b2118] font-bold flex items-center justify-center text-xs touch-none"
                aria-label="Move South"
              >
                ▼
              </button>
              <button
                type="button"
                onPointerDown={e => handleTouchDpad(1, 0, e)}
                onPointerUp={() => handleTouchDpad(0, 0)}
                onPointerCancel={() => handleTouchDpad(0, 0)}
                className="w-11 h-11 short-landscape:w-10 short-landscape:h-10 rounded-lg bg-[#e6dac0] active:bg-[#4E7D4A] active:text-[#f4ebd4] border border-[#6e553b] text-[#2b2118] font-bold flex items-center justify-center text-xs touch-none"
                aria-label="Move East"
              >
                ▶
              </button>
            </div>
          </div>

          {/* Right Action Stamps: Dock & Haul */}
          <div className="pointer-events-auto flex items-end gap-2 short-landscape:gap-1.5">
            <button
              type="button"
              onPointerDown={handleTouchInteract}
              className="w-12 h-12 short-landscape:w-11 short-landscape:h-11 rounded-xl bg-[#d8e7e8] active:bg-[#3F7982] active:text-[#f4ebd4] border-2 border-[#3F7982] text-[#1d3a3f] font-ledger font-semibold text-xs flex flex-col items-center justify-center shadow-lg touch-none select-none"
              aria-label="Secure Cable at Capstan"
            >
              <span>{formatKeyCode(accessibility.bindings.interact)}</span>
              <span className="text-[9px] font-journal">Dock</span>
            </button>

            <button
              type="button"
              onPointerDown={handleTouchHaulStart}
              onPointerUp={handleTouchHaulEnd}
              onPointerLeave={handleTouchHaulEnd}
              onPointerCancel={handleTouchHaulEnd}
              className="w-16 h-16 short-landscape:w-14 short-landscape:h-14 rounded-2xl bg-[#4E7D4A] active:bg-[#C2742B] border-2 border-[#2b2118] text-[#f4ebd4] font-display font-bold text-sm short-landscape:text-xs flex flex-col items-center justify-center shadow-xl touch-none"
              aria-label="Hold to Haul Barge"
            >
              <span>Haul</span>
              <span className="text-[10px] font-ledger opacity-90">Hold</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
