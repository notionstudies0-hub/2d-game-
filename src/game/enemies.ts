import { SentryEnemy, CamouflagePredator, Vector2D, Player } from './types';
import { GAME_CONSTANTS } from './config';
import { constrainPlayerMovement } from './physics';

export interface EnemyUpdateResult {
  updatedSentries: SentryEnemy[];
  updatedPredators: CamouflagePredator[];
  playerCaught: boolean;
  alertSoundTriggered: boolean;
}

/**
 * Normalizes an angle into [-PI, PI]
 */
function normalizeAngle(angle: number): number {
  while (angle > Math.PI) angle -= Math.PI * 2;
  while (angle < -Math.PI) angle += Math.PI * 2;
  return angle;
}

/**
 * Checks if a target point is within a circular vision cone
 */
export function isInVisionCone(
  origin: Vector2D,
  facingAngle: number,
  coneAngle: number,
  visionRadius: number,
  target: Vector2D
): boolean {
  const dx = target.x - origin.x;
  const dy = target.y - origin.y;
  const dist = Math.hypot(dx, dy);
  if (dist > visionRadius) return false;

  const targetAngle = Math.atan2(dy, dx);
  const angleDiff = Math.abs(normalizeAngle(targetAngle - facingAngle));
  return angleDiff <= coneAngle / 2;
}

/**
 * Updates sentry patrol, hearing check against noise level, vision cone, and suspicion
 */
export function updateSentry(
  sentry: SentryEnemy,
  player: Player,
  noiseLevel: number,
  noiseOrigin: Vector2D,
  dt: number,
  walkablePolygons?: Vector2D[][]
): { sentry: SentryEnemy; caughtPlayer: boolean; triggeredAlert: boolean } {
  let updated = { ...sentry };
  let caughtPlayer = false;
  let triggeredAlert = false;

  // 1. Hearing check: distance from sentry to noise origin
  const distToNoise = Math.hypot(noiseOrigin.x - sentry.x, noiseOrigin.y - sentry.y);
  // Hearing radius scales with current noise level (at 0 noise, hearing is dormant)
  const effectiveHearingRadius = sentry.hearingRadius * (0.3 + (noiseLevel / 100) * 0.9);
  const canHearNoise = noiseLevel > 15 && distToNoise <= effectiveHearingRadius;

  // 2. Vision check against player position
  const canSeePlayer = isInVisionCone(
    { x: sentry.x, y: sentry.y },
    sentry.facingAngle,
    sentry.visionAngle,
    sentry.visionRadius,
    { x: player.x, y: player.y }
  );

  // 3. Suspicion accumulation or decay
  if (canSeePlayer) {
    updated.suspicion = Math.min(100, updated.suspicion + 75 * dt);
    updated.investigatingPos = { x: player.x, y: player.y };
  } else if (canHearNoise) {
    const proximityFactor = 1 - Math.min(1, distToNoise / effectiveHearingRadius);
    const suspicionGain = (noiseLevel * 0.8) * proximityFactor * dt;
    updated.suspicion = Math.min(100, updated.suspicion + suspicionGain);
    updated.investigatingPos = { x: noiseOrigin.x, y: noiseOrigin.y };
  } else {
    updated.suspicion = Math.max(0, updated.suspicion - GAME_CONSTANTS.SUSPICION_DECAY_RATE * dt);
    if (updated.suspicion <= 15) {
      updated.investigatingPos = null;
      updated.isAlerted = false;
    }
  }

  // 4. Alert transition & acoustic ear tracking
  if (updated.suspicion >= GAME_CONSTANTS.SUSPICION_ALERT_THRESHOLD) {
    if (!updated.isAlerted) {
      triggeredAlert = true;
    }
    updated.isAlerted = true;
  }

  updated.noiseOriginAngle = Math.atan2(noiseOrigin.y - updated.y, noiseOrigin.x - updated.x);
  if (canHearNoise) {
    updated.earTwitch = Math.min(1, (updated.earTwitch || 0) + dt * 5);
  } else {
    updated.earTwitch = Math.max(0, (updated.earTwitch || 0) - dt * 3);
  }

  // 5. Patrol or Investigation movement
  let targetPos: Vector2D | null = null;
  let moveSpeed = sentry.speed;

  if (updated.isAlerted && updated.investigatingPos) {
    targetPos = updated.investigatingPos;
    moveSpeed = sentry.speed * 1.45; // alert sprint
  } else if (updated.suspicion > 28 && !updated.isAlerted) {
    // Suspicious pose: pause briefly to raise head & listen toward noise source
    targetPos = null;
    const listenAngle = updated.noiseOriginAngle ?? updated.facingAngle;
    const angleDiff = normalizeAngle(listenAngle - updated.facingAngle);
    updated.facingAngle += angleDiff * Math.min(1, dt * 4);
  } else if (sentry.patrolPoints.length > 0) {
    targetPos = sentry.patrolPoints[updated.currentPointIndex];
  }

  if (targetPos) {
    const dx = targetPos.x - updated.x;
    const dy = targetPos.y - updated.y;
    const dist = Math.hypot(dx, dy);

    if (dist > 4) {
      const targetAngle = Math.atan2(dy, dx);
      // Smooth angle turning (snappier when alerted)
      const turnRate = updated.isAlerted ? 12 : 7;
      const angleDiff = normalizeAngle(targetAngle - updated.facingAngle);
      updated.facingAngle += angleDiff * Math.min(1, dt * turnRate);

      const vx = Math.cos(updated.facingAngle) * moveSpeed * dt;
      const vy = Math.sin(updated.facingAngle) * moveSpeed * dt;
      if (walkablePolygons && walkablePolygons.length > 0) {
        const constrained = constrainPlayerMovement(
          { x: updated.x, y: updated.y },
          { x: vx, y: vy },
          walkablePolygons,
          10
        );
        updated.x = constrained.x;
        updated.y = constrained.y;
      } else {
        updated.x += vx;
        updated.y += vy;
      }
      updated.gaitPhase = (updated.gaitPhase || 0) + dt * (updated.isAlerted ? 14 : 8);
    } else if (!updated.isAlerted && sentry.patrolPoints.length > 1) {
      // Advance to next patrol waypoint
      updated.currentPointIndex = (updated.currentPointIndex + 1) % sentry.patrolPoints.length;
    }
  }

  // 6. Check player collision if alerted or in close contact
  const distToPlayer = Math.hypot(player.x - updated.x, player.y - updated.y);
  if (distToPlayer < (player.radius + 18) && (updated.isAlerted || canSeePlayer)) {
    if (player.invulnerableTimer <= 0) {
      caughtPlayer = true;
    }
  }

  return { sentry: updated, caughtPlayer, triggeredAlert };
}

/**
 * Updates camouflage predator eye cycles (Sleeping -> Watchful -> Hunting) and danger detection
 */
export function updatePredator(
  predator: CamouflagePredator,
  player: Player,
  isHauling: boolean,
  noiseLevel: number,
  dt: number
): { predator: CamouflagePredator; caughtPlayer: boolean } {
  let updated = { ...predator };
  let caughtPlayer = false;

  if ((updated.lungeTimer || 0) > 0) {
    updated.lungeTimer = Math.max(0, (updated.lungeTimer || 0) - dt);
  }

  updated.cycleTimer += dt;
  const { sleeping, watchful, hunting } = updated.cycleDuration;
  const totalCycle = sleeping + watchful + hunting;
  const currentInCycle = updated.cycleTimer % totalCycle;

  // State determination and eye animation
  if (currentInCycle < sleeping) {
    updated.state = 'SLEEPING';
    updated.eyeOpenAmount = Math.max(0, updated.eyeOpenAmount - dt * 3);
  } else if (currentInCycle < sleeping + watchful) {
    updated.state = 'WATCHFUL';
    const t = (currentInCycle - sleeping) / watchful;
    updated.eyeOpenAmount = Math.min(0.45, 0.45 * t);
  } else {
    updated.state = 'HUNTING';
    updated.eyeOpenAmount = Math.min(1, 0.45 + ((currentInCycle - (sleeping + watchful)) / hunting) * 0.55);
  }

  // Distance to player and active hauling activity
  const distToPlayer = Math.hypot(player.x - updated.x, player.y - updated.y);
  const inRange = distToPlayer <= updated.detectionRadius;

  if (inRange && updated.state === 'HUNTING') {
    // If player is hauling or generating high noise while predator's eyes are wide open:
    if (isHauling || noiseLevel > 30) {
      const factor = isHauling ? 1.6 : 1.0;
      updated.dangerMeter = Math.min(100, updated.dangerMeter + GAME_CONSTANTS.PREDATOR_DANGER_RATE * factor * dt);
    } else {
      // In range but remaining still/quiet
      updated.dangerMeter = Math.max(0, updated.dangerMeter - GAME_CONSTANTS.PREDATOR_DANGER_DECAY * 0.5 * dt);
    }
  } else if (inRange && updated.state === 'WATCHFUL') {
    // Warning state: minor danger gain if hauling loudly
    if (isHauling && noiseLevel > 40) {
      updated.dangerMeter = Math.min(60, updated.dangerMeter + 20 * dt);
    } else {
      updated.dangerMeter = Math.max(0, updated.dangerMeter - GAME_CONSTANTS.PREDATOR_DANGER_DECAY * dt);
    }
  } else {
    // Sleeping or out of range: decay danger
    updated.dangerMeter = Math.max(0, updated.dangerMeter - GAME_CONSTANTS.PREDATOR_DANGER_DECAY * dt);
  }

  if (updated.dangerMeter >= 100) {
    if (player.invulnerableTimer <= 0) {
      caughtPlayer = true;
      updated.dangerMeter = 20; // reset slightly after strike
      updated.lungeTimer = 0.45;
      updated.lungeAngle = Math.atan2(player.y - updated.y, player.x - updated.x);
    }
  }

  return { predator: updated, caughtPlayer };
}

/**
 * Updates all sentries and predators in the level
 */
export function updateEnemies(
  sentries: SentryEnemy[],
  predators: CamouflagePredator[],
  player: Player,
  isHauling: boolean,
  noiseLevel: number,
  noiseOrigin: Vector2D,
  dt: number,
  walkablePolygons?: Vector2D[][]
): EnemyUpdateResult {
  let playerCaught = false;
  let alertSoundTriggered = false;

  const updatedSentries = sentries.map(s => {
    const res = updateSentry(s, player, noiseLevel, noiseOrigin, dt, walkablePolygons);
    if (res.caughtPlayer) playerCaught = true;
    if (res.triggeredAlert) alertSoundTriggered = true;
    return res.sentry;
  });

  const updatedPredators = predators.map(p => {
    const res = updatePredator(p, player, isHauling, noiseLevel, dt);
    if (res.caughtPlayer) playerCaught = true;
    return res.predator;
  });

  return {
    updatedSentries,
    updatedPredators,
    playerCaught,
    alertSoundTriggered,
  };
}
