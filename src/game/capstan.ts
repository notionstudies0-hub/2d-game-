import { CapstanStation, PigmentMode } from './types';
import { PIGMENT_MODES, GAME_CONSTANTS } from './config';

export interface CapstanUpdateResult {
  updatedCapstan: CapstanStation;
  didJamJustHappen: boolean;
  didCoolDownFinish: boolean;
}

/**
 * Updates a single capstan's heat, rotation, and overheat state
 */
export function updateCapstanState(
  capstan: CapstanStation,
  isHaulingThisCapstan: boolean,
  dt: number
): CapstanUpdateResult {
  const modeSettings = PIGMENT_MODES[capstan.mode];
  let heat = capstan.heat;
  let isOverheated = capstan.isOverheated;
  let overheatCooldown = capstan.overheatCooldown;
  let rotation = capstan.rotation;
  let rotationSpeed = capstan.rotationSpeed;
  let didJamJustHappen = false;
  let didCoolDownFinish = false;

  if (isOverheated) {
    // Overheat lockout in progress
    overheatCooldown = Math.max(0, overheatCooldown - dt);
    heat = Math.max(0, heat - GAME_CONSTANTS.CAPSTAN_COOLING_RATE * 1.5 * dt);
    rotationSpeed *= Math.max(0, 1 - dt * 6);

    if (overheatCooldown <= 0 && heat <= 10) {
      isOverheated = false;
      didCoolDownFinish = true;
    }
  } else if (isHaulingThisCapstan && capstan.cableConnected) {
    // Hauling: accumulate heat & spin capstan
    heat = Math.min(100, heat + modeSettings.heatGenerationRate * dt);

    const targetRotSpeed = modeSettings.haulSpeed * 95;
    rotationSpeed += (targetRotSpeed - rotationSpeed) * Math.min(1, dt * 10);
    rotation += rotationSpeed * dt;

    if (heat >= 100) {
      isOverheated = true;
      overheatCooldown = GAME_CONSTANTS.OVERHEAT_JAM_DURATION;
      didJamJustHappen = true;
    }
  } else {
    // Idle: cool down heat
    heat = Math.max(0, heat - GAME_CONSTANTS.CAPSTAN_COOLING_RATE * dt);
    rotationSpeed *= Math.max(0, 1 - dt * 4);
    rotation += rotationSpeed * dt;
  }

  const updatedCapstan: CapstanStation = {
    ...capstan,
    heat,
    isOverheated,
    overheatCooldown,
    rotation,
    rotationSpeed,
  };

  return {
    updatedCapstan,
    didJamJustHappen,
    didCoolDownFinish,
  };
}

/**
 * Updates the global ambient noise level exactly once per frame.
 * If hauling on an active connected capstan, generates noise per that mode.
 * Otherwise decays noise once per frame at NOISE_DECAY_RATE.
 */
export function updateGlobalNoise(
  currentNoise: number,
  isHauling: boolean,
  activeCapstan: CapstanStation | null,
  dt: number
): number {
  if (isHauling && activeCapstan && activeCapstan.cableConnected && !activeCapstan.isOverheated) {
    const modeSettings = PIGMENT_MODES[activeCapstan.mode];
    const dissipation = currentNoise * 0.65;
    return Math.max(0, Math.min(100, currentNoise + (modeSettings.noiseGenerationRate - dissipation) * dt));
  }
  return Math.max(0, currentNoise - GAME_CONSTANTS.NOISE_DECAY_RATE * dt);
}

/**
 * Switch capstan pigment mode
 */
export function setCapstanMode(capstan: CapstanStation, newMode: PigmentMode): CapstanStation {
  if (capstan.mode === newMode) return capstan;
  return {
    ...capstan,
    mode: newMode,
  };
}
