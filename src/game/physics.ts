import { Vector2D, Barge, RiverCurrent, CapstanStation, CameraState, EddyZone } from './types';
import { PIGMENT_MODES, GAME_CONSTANTS } from './config';

/**
 * Calculates total path length and cumulative segment lengths for smooth interpolation
 */
export function getPathSegments(path: Vector2D[]): { totalLength: number; lengths: number[] } {
  if (path.length < 2) return { totalLength: 0, lengths: [] };
  const lengths: number[] = [];
  let totalLength = 0;
  for (let i = 0; i < path.length - 1; i++) {
    const dx = path[i + 1].x - path[i].x;
    const dy = path[i + 1].y - path[i].y;
    const dist = Math.hypot(dx, dy);
    lengths.push(dist);
    totalLength += dist;
  }
  return { totalLength, lengths };
}

/**
 * Given path waypoints and progress [0, 1], returns exact (x, y) position and tangent orientation angle
 */
export function getPointOnPath(path: Vector2D[], progress: number): { x: number; y: number; angle: number } {
  if (path.length === 0) return { x: 0, y: 0, angle: 0 };
  if (path.length === 1) return { x: path[0].x, y: path[0].y, angle: 0 };

  const clampedProgress = Math.max(0, Math.min(1, progress));
  const { totalLength, lengths } = getPathSegments(path);
  if (totalLength === 0) return { x: path[0].x, y: path[0].y, angle: 0 };

  const targetDist = clampedProgress * totalLength;
  let accumDist = 0;

  for (let i = 0; i < lengths.length; i++) {
    const segLength = lengths[i];
    if (accumDist + segLength >= targetDist || i === lengths.length - 1) {
      const segT = segLength > 0 ? (targetDist - accumDist) / segLength : 0;
      const p1 = path[i];
      const p2 = path[i + 1];
      const x = p1.x + (p2.x - p1.x) * segT;
      const y = p1.y + (p2.y - p1.y) * segT;
      const angle = Math.atan2(p2.y - p1.y, p2.x - p1.x);
      return { x, y, angle };
    }
    accumDist += segLength;
  }

  const last = path[path.length - 1];
  return { x: last.x, y: last.y, angle: 0 };
}

/**
 * Finds the active sheltered eddy zone containing the given barge progress, if any.
 */
export function findActiveEddy(
  bargeProgress: number,
  eddyZones?: EddyZone[]
): EddyZone | null {
  if (!eddyZones || eddyZones.length === 0) return null;
  for (const eddy of eddyZones) {
    if (bargeProgress >= eddy.progressMin && bargeProgress <= eddy.progressMax) {
      return eddy;
    }
  }
  return null;
}

/**
 * Calculates current river force accounting for surge cycles and pre-surge warning telegraphs
 */
export function updateRiverCurrent(
  current: RiverCurrent,
  dt: number,
  surgeMultiplier: number = 2.4,
  preWarningDuration: number = 1.9
): {
  currentStrength: number;
  surgeActive: boolean;
  surgeTimer: number;
  surgeWarning: boolean;
  surgeCountdown: number;
  surgeCycleIndex: number;
} {
  const surgeTimer = current.surgeTimer + dt;
  const cycleLength = current.surgeInterval + current.surgeDuration;
  const surgeCycleIndex = cycleLength > 0 ? Math.floor(surgeTimer / cycleLength) : 0;
  const inCycle = cycleLength > 0 ? surgeTimer % cycleLength : 0;

  const surgeActive =
    current.surgeInterval > 0 &&
    current.surgeDuration > 0 &&
    inCycle >= current.surgeInterval;

  const timeUntilSurge = surgeActive
    ? 0
    : Math.max(0, current.surgeInterval - inCycle);
  const surgeWarning =
    !surgeActive &&
    current.surgeDuration > 0 &&
    current.surgeInterval > preWarningDuration &&
    timeUntilSurge <= preWarningDuration;
  const surgeCountdown = surgeWarning ? timeUntilSurge : 0;

  const currentStrength = surgeActive
    ? current.baseStrength * surgeMultiplier
    : current.baseStrength;

  return {
    currentStrength,
    surgeActive,
    surgeTimer,
    surgeWarning,
    surgeCountdown,
    surgeCycleIndex,
  };
}

/**
 * Computes net progress velocity based on active capstan hauling, current forces,
 * transfer-recovery range below activeProgressMin, and pigment mode.
 */
export function calculateNetBargeVelocity(
  isHauling: boolean,
  activeCapstan: CapstanStation | null,
  currentStrength: number,
  bargeProgress: number
): {
  netVelocity: number;
  inActiveZone: boolean;
  isRecovering: boolean;
  cableSlack: number;
} {
  if (!activeCapstan || !activeCapstan.cableConnected) {
    // Unconnected backwards drift
    const drift = currentStrength * (1 - GAME_CONSTANTS.PASSIVE_CURRENT_DRIFT);
    return { netVelocity: -drift, inActiveZone: false, isRecovering: false, cableSlack: 1 };
  }

  // Check if barge is within this capstan's normal operating zone or in its upstream transfer-recovery zone
  const inActiveZone =
    bargeProgress >= activeCapstan.activeProgressMin &&
    bargeProgress <= activeCapstan.activeProgressMax;
  const isRecovering = bargeProgress < activeCapstan.activeProgressMin;

  if (!inActiveZone && !isRecovering) {
    // Beyond forward working reach - requires handoff to the next capstan
    const drift = currentStrength * 0.8;
    return { netVelocity: -drift, inActiveZone: false, isRecovering: false, cableSlack: 1 };
  }

  const mode = PIGMENT_MODES[activeCapstan.mode];

  if (activeCapstan.isOverheated) {
    // Jammed: cannot haul, but anchor provides partial resistance
    const drift = currentStrength * (1 - mode.currentResistance * 0.6);
    return { netVelocity: -drift, inActiveZone, isRecovering, cableSlack: 0.3 };
  }

  if (isHauling) {
    // Transfer-recovery pulls at 60% of normal mode speed until barge re-enters activeProgressMin
    const haulPower = isRecovering ? mode.haulSpeed * 0.6 : mode.haulSpeed;
    const counterForce = currentStrength * (1 - mode.currentResistance);
    const netVelocity = haulPower - counterForce;
    return {
      netVelocity,
      inActiveZone,
      isRecovering,
      cableSlack: isRecovering ? 0.14 : 0,
    };
  } else {
    // Stationary brake/anchor effect of connected winch
    const drift = currentStrength * (1 - mode.currentResistance * 0.7);
    return {
      netVelocity: -drift,
      inActiveZone,
      isRecovering,
      cableSlack: isRecovering ? 0.22 : 0.1,
    };
  }
}

/**
 * Updates barge progress and coordinates (applying sheltered eddy dampening if inside an eddy)
 */
export function updateBargePhysics(
  barge: Barge,
  path: Vector2D[],
  isHauling: boolean,
  activeCapstan: CapstanStation | null,
  currentStrength: number,
  dt: number,
  eddyZones?: EddyZone[]
): Barge {
  const activeEddy = findActiveEddy(barge.progress, eddyZones);
  const effectiveCurrentStrength = activeEddy
    ? currentStrength * activeEddy.strengthFactor
    : currentStrength;

  const { netVelocity, cableSlack } = calculateNetBargeVelocity(
    isHauling,
    activeCapstan,
    effectiveCurrentStrength,
    barge.progress
  );

  const newProgress = Math.max(0, Math.min(1, barge.progress + netVelocity * dt));
  const { x, y, angle } = getPointOnPath(path, newProgress);

  if (activeCapstan) {
    activeCapstan.cableSlack = cableSlack;
  }

  return {
    ...barge,
    progress: newProgress,
    velocity: netVelocity,
    x,
    y,
    angle,
    bobOffset: Math.sin(typeof performance !== 'undefined' ? performance.now() * 0.003 : 0) * 2,
  };
}

/**
 * Ray-casting algorithm to test if a 2D point is inside a polygon
 */
export function isPointInPolygon(pt: Vector2D, polygon: Vector2D[]): boolean {
  if (polygon.length < 3) return false;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x;
    const yi = polygon[i].y;
    const xj = polygon[j].x;
    const yj = polygon[j].y;

    const intersect =
      yi > pt.y !== yj > pt.y &&
      pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Checks if a coordinate is inside any of the level's walkable polygons
 */
export function isPositionWalkable(pos: Vector2D, walkablePolygons: Vector2D[][]): boolean {
  if (walkablePolygons.length === 0) return true;
  for (const poly of walkablePolygons) {
    if (isPointInPolygon(pos, poly)) {
      return true;
    }
  }
  return false;
}

/**
 * Constrains player movement to walkable areas with wall-sliding response
 */
export function constrainPlayerMovement(
  currentPos: Vector2D,
  delta: Vector2D,
  walkablePolygons: Vector2D[][],
  padding: number = 8
): Vector2D {
  if (walkablePolygons.length === 0) {
    return { x: currentPos.x + delta.x, y: currentPos.y + delta.y };
  }

  // Helper to check point with padding
  const canWalk = (x: number, y: number): boolean => {
    // Check center point
    if (!isPositionWalkable({ x, y }, walkablePolygons)) return false;
    // Check bounding cardinal offsets with small padding
    const p = Math.max(2, padding * 0.5);
    return (
      isPositionWalkable({ x: x + p, y }, walkablePolygons) &&
      isPositionWalkable({ x: x - p, y }, walkablePolygons) &&
      isPositionWalkable({ x, y: y + p }, walkablePolygons) &&
      isPositionWalkable({ x, y: y - p }, walkablePolygons)
    );
  };

  const targetX = currentPos.x + delta.x;
  const targetY = currentPos.y + delta.y;

  // 1. Try full diagonal move
  if (canWalk(targetX, targetY)) {
    return { x: targetX, y: targetY };
  }

  // 2. Try horizontal slide only
  if (delta.x !== 0 && canWalk(targetX, currentPos.y)) {
    return { x: targetX, y: currentPos.y };
  }

  // 3. Try vertical slide only
  if (delta.y !== 0 && canWalk(currentPos.x, targetY)) {
    return { x: currentPos.x, y: targetY };
  }

  // 4. Fallback: if somehow outside, relax padding to return to closest valid point
  if (isPositionWalkable({ x: targetX, y: targetY }, walkablePolygons)) {
    return { x: targetX, y: targetY };
  }

  return currentPos;
}

/**
 * Computes responsive camera zoom & center for desktop and portrait mobile viewports.
 * On portrait screens, zooms into the active corridor and tracks focusX smoothly.
 */
export function computeCameraState(
  viewportWidth: number,
  viewportHeight: number,
  focusX: number,
  focusY: number,
  prevCamX?: number,
  prevCamY?: number,
  lerpAlpha: number = 0.12
): CameraState {
  const safeW = Math.max(1, viewportWidth);
  const safeH = Math.max(1, viewportHeight);
  const isPortrait = safeH > safeW && safeW < 768;

  if (!isPortrait) {
    // Fit entire expedition map cleanly inside desktop/landscape viewport
    const zoom = Math.min(
      safeW / GAME_CONSTANTS.CANVAS_WIDTH,
      safeH / GAME_CONSTANTS.CANVAS_HEIGHT
    );
    return {
      x: GAME_CONSTANTS.CANVAS_WIDTH / 2,
      y: GAME_CONSTANTS.CANVAS_HEIGHT / 2,
      zoom,
      viewportWidth: safeW,
      viewportHeight: safeH,
      isPortrait: false,
    };
  }

  // Portrait mobile: zoom so world height fills the central play area (~60-70% height)
  // and pan horizontally around the active focus point.
  const zoom = Math.max(safeW / 540, (safeH * 0.68) / GAME_CONSTANTS.CANVAS_HEIGHT);
  const halfVisibleW = safeW / (2 * zoom);
  const minX = Math.min(GAME_CONSTANTS.CANVAS_WIDTH / 2, halfVisibleW);
  const maxX = Math.max(GAME_CONSTANTS.CANVAS_WIDTH / 2, GAME_CONSTANTS.CANVAS_WIDTH - halfVisibleW);
  const targetX = Math.max(minX, Math.min(maxX, focusX));

  const halfVisibleH = safeH / (2 * zoom);
  const minY = Math.min(GAME_CONSTANTS.CANVAS_HEIGHT / 2, halfVisibleH);
  const maxY = Math.max(GAME_CONSTANTS.CANVAS_HEIGHT / 2, GAME_CONSTANTS.CANVAS_HEIGHT - halfVisibleH);
  const targetY = Math.max(minY, Math.min(maxY, focusY));

  const x = prevCamX !== undefined ? prevCamX + (targetX - prevCamX) * lerpAlpha : targetX;
  const y = prevCamY !== undefined ? prevCamY + (targetY - prevCamY) * lerpAlpha : targetY;

  return {
    x,
    y,
    zoom,
    viewportWidth: safeW,
    viewportHeight: safeH,
    isPortrait: true,
  };
}

/**
 * Converts CSS-pixel canvas pointer coordinates into 1280x720 world coordinates
 */
export function screenToWorld(
  screenX: number,
  screenY: number,
  camera: CameraState
): Vector2D {
  return {
    x: (screenX - camera.viewportWidth / 2) / camera.zoom + camera.x,
    y: (screenY - camera.viewportHeight / 2) / camera.zoom + camera.y,
  };
}
