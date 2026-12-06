import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getPointOnPath,
  calculateNetBargeVelocity,
  updateRiverCurrent,
  updateBargePhysics,
  findActiveEddy,
  isPointInPolygon,
  isPositionWalkable,
  constrainPlayerMovement,
  computeCameraState,
  screenToWorld,
} from './physics';
import { updateCapstanState, updateGlobalNoise } from './capstan';
import { isInVisionCone, updatePredator, updateSentry, updateEnemies } from './enemies';
import { createInitialGameState } from './session';
import {
  LEVEL_1_CONFIG,
  LEVEL_2_CONFIG,
  LEVEL_3_CONFIG,
  LEVEL_13_CONFIG,
  LEVEL_19_CONFIG,
  LEVEL_25_CONFIG,
  LEVELS,
} from './levels';
import { PIGMENT_MODES } from './config';
import { CapstanStation, Player, CamouflagePredator, SentryEnemy, PigmentMode } from './types';

test('path interpolation starts at start waypoint and ends at final waypoint', () => {
  const path = [
    { x: 100, y: 100 },
    { x: 300, y: 100 },
    { x: 500, y: 300 },
  ];

  const start = getPointOnPath(path, 0);
  assert.equal(Math.round(start.x), 100);
  assert.equal(Math.round(start.y), 100);

  const end = getPointOnPath(path, 1);
  assert.equal(Math.round(end.x), 500);
  assert.equal(Math.round(end.y), 300);

  const mid = getPointOnPath(path, 0.5);
  assert.ok(mid.x > 100 && mid.x < 500);
});

test('AMBER mode has higher haul velocity than MIST mode', () => {
  const amberCapstan: CapstanStation = {
    id: 'test_amber',
    name: 'Test Amber',
    x: 0,
    y: 0,
    radius: 20,
    interactRadius: 50,
    mode: 'AMBER',
    rotation: 0,
    rotationSpeed: 0,
    heat: 0,
    isOverheated: false,
    overheatCooldown: 0,
    cableConnected: true,
    activeProgressMin: 0,
    activeProgressMax: 1,
    cableSlack: 0,
  };

  const mistCapstan: CapstanStation = {
    ...amberCapstan,
    mode: 'MIST',
  };

  const currentStrength = 0.01;
  const amberRes = calculateNetBargeVelocity(true, amberCapstan, currentStrength, 0.2);
  const mistRes = calculateNetBargeVelocity(true, mistCapstan, currentStrength, 0.2);

  assert.ok(amberRes.netVelocity > mistRes.netVelocity, 'Amber should haul faster than Mist');
});

test('MIST mode has higher current resistance against drift', () => {
  const mistCapstan: CapstanStation = {
    id: 'test_mist',
    name: 'Test Mist',
    x: 0,
    y: 0,
    radius: 20,
    interactRadius: 50,
    mode: 'MIST',
    rotation: 0,
    rotationSpeed: 0,
    heat: 0,
    isOverheated: false,
    overheatCooldown: 0,
    cableConnected: true,
    activeProgressMin: 0,
    activeProgressMax: 1,
    cableSlack: 0,
  };

  const amberCapstan: CapstanStation = {
    ...mistCapstan,
    mode: 'AMBER',
  };

  const currentStrength = 0.03;
  // Stationary (not hauling)
  const mistDrift = calculateNetBargeVelocity(false, mistCapstan, currentStrength, 0.2);
  const amberDrift = calculateNetBargeVelocity(false, amberCapstan, currentStrength, 0.2);

  // Both velocities are negative (drift backwards), but Mist should have less backwards drift (closer to 0)
  assert.ok(mistDrift.netVelocity > amberDrift.netVelocity, 'Mist should resist drift much better than Amber');
});

test('Capstan Transfer-Recovery pulls at 60% speed below activeProgressMin, resumes 100%, and blocks past max', () => {
  const eastCapstan: CapstanStation = {
    id: 'cap_east',
    name: 'East Station',
    x: 900,
    y: 190,
    radius: 22,
    interactRadius: 65,
    mode: 'MOSS',
    rotation: 0,
    rotationSpeed: 0,
    heat: 0,
    isOverheated: false,
    overheatCooldown: 0,
    cableConnected: true,
    activeProgressMin: 0.35,
    activeProgressMax: 1.0,
    cableSlack: 0,
  };

  const currentStrength = 0.02;

  // Below activeProgressMin while connected => recovery at 60%
  (['MOSS', 'MIST', 'AMBER'] as PigmentMode[]).forEach(mode => {
    const cap = { ...eastCapstan, mode };
    const cfg = PIGMENT_MODES[mode];
    const recovery = calculateNetBargeVelocity(true, cap, currentStrength, 0.28);
    assert.equal(recovery.isRecovering, true, `${mode} below min should set isRecovering`);
    assert.equal(recovery.inActiveZone, false);
    const expected = cfg.haulSpeed * 0.6 - currentStrength * (1 - cfg.currentResistance);
    assert.ok(
      Math.abs(recovery.netVelocity - expected) < 1e-6,
      `${mode} recovery speed mismatch`
    );
    assert.ok(recovery.netVelocity > 0, `${mode} recovery must remain forward-positive`);
    assert.equal(recovery.cableSlack, 0.14);

    // Stationary while connected below min holds anchor and sets slack=0.22
    const idleRecovery = calculateNetBargeVelocity(false, cap, currentStrength, 0.28);
    assert.equal(idleRecovery.isRecovering, true);
    assert.equal(idleRecovery.cableSlack, 0.22);
  });

  // Inside activeProgressMin resumes 100% speed automatically
  const normal = calculateNetBargeVelocity(true, eastCapstan, currentStrength, 0.35);
  assert.equal(normal.isRecovering, false);
  assert.equal(normal.inActiveZone, true);
  assert.equal(normal.cableSlack, 0);

  // Disconnected relay below activeProgressMin cannot recover
  const disconnected = { ...eastCapstan, cableConnected: false };
  const noLink = calculateNetBargeVelocity(true, disconnected, currentStrength, 0.28);
  assert.equal(noLink.isRecovering, false);
  assert.equal(noLink.inActiveZone, false);
  assert.ok(noLink.netVelocity < 0);

  // Beyond activeProgressMax still blocks forward haul
  const capped = { ...eastCapstan, activeProgressMin: 0, activeProgressMax: 0.6 };
  const overMax = calculateNetBargeVelocity(true, capped, currentStrength, 0.64);
  assert.equal(overMax.isRecovering, false);
  assert.equal(overMax.inActiveZone, false);
  assert.ok(overMax.netVelocity < 0);
});

test('Sheltered eddy dampening and pre-surge warning telegraphs work as specified', () => {
  const sampleEddies = [
    { progressMin: 0.44, progressMax: 0.56, strengthFactor: 0.25, label: 'Central Isle Eddy' },
  ];
  const eddy = findActiveEddy(0.5, sampleEddies);
  assert.ok(eddy !== null);
  assert.equal(eddy?.label, 'Central Isle Eddy');
  assert.equal(findActiveEddy(0.2, sampleEddies), null);

  const curState = {
    baseStrength: 0.02,
    currentStrength: 0.02,
    flowDirection: -1 as const,
    surgeActive: false,
    surgeTimer: 7.2,
    surgeInterval: 9.0,
    surgeDuration: 4.0,
  };
  // 1.7s remaining (< 1.9s warning window) triggers pre-surge warning
  const warnRes = updateRiverCurrent(curState, 0.1, 2.3, 1.9);
  assert.equal(warnRes.surgeActive, false);
  assert.equal(warnRes.surgeWarning, true);
  assert.ok(warnRes.surgeCountdown > 1.5 && warnRes.surgeCountdown < 1.9);

  // Advancing past 9.0s activates surge and clears warning
  const surgeRes = updateRiverCurrent({ ...curState, surgeTimer: 9.1 }, 0.1, 2.3, 1.9);
  assert.equal(surgeRes.surgeActive, true);
  assert.equal(surgeRes.surgeWarning, false);
});

test('Capstan accumulates heat and overheats when pushed to 100%', () => {
  const capstan: CapstanStation = {
    id: 'c1',
    name: 'Capstan 1',
    x: 0,
    y: 0,
    radius: 20,
    interactRadius: 50,
    mode: 'AMBER',
    rotation: 0,
    rotationSpeed: 0,
    heat: 95,
    isOverheated: false,
    overheatCooldown: 0,
    cableConnected: true,
    activeProgressMin: 0,
    activeProgressMax: 1,
    cableSlack: 0,
  };

  const res = updateCapstanState(capstan, true, 0.5);
  assert.equal(res.updatedCapstan.heat, 100);
  assert.equal(res.updatedCapstan.isOverheated, true);
  assert.equal(res.didJamJustHappen, true);
});

test('Predator eye state transitions and danger triggers', () => {
  const predator: CamouflagePredator = {
    id: 'p1',
    name: 'Lurker',
    x: 200,
    y: 200,
    radius: 30,
    detectionRadius: 100,
    state: 'SLEEPING',
    cycleTimer: 0,
    cycleDuration: {
      sleeping: 2,
      watchful: 2,
      hunting: 3,
    },
    dangerMeter: 0,
    eyeOpenAmount: 0,
    stealthColor: '#1e3a1e',
  };

  const player: Player = {
    x: 220,
    y: 200,
    vx: 0,
    vy: 0,
    radius: 16,
    speed: 200,
    facingAngle: 0,
    walkFrame: 0,
    dockedCapstanId: null,
    lives: 3,
    maxLives: 3,
    invulnerableTimer: 0,
    isHauling: true,
    targetMovePos: null,
  };

  const dt = 4.2;
  const res = updatePredator(predator, player, true, 50, dt);
  assert.equal(res.predator.state, 'HUNTING');
  assert.ok(res.predator.dangerMeter > 0, 'Danger meter should rise when hauling during HUNTING');
});

test('Vision cone correctly identifies targets inside and outside angle', () => {
  const origin = { x: 100, y: 100 };
  const facingAngle = 0;
  const coneAngle = Math.PI / 2;
  const visionRadius = 150;

  assert.equal(isInVisionCone(origin, facingAngle, coneAngle, visionRadius, { x: 200, y: 100 }), true);
  assert.equal(isInVisionCone(origin, facingAngle, coneAngle, visionRadius, { x: 50, y: 100 }), false);
  assert.equal(isInVisionCone(origin, facingAngle, coneAngle, visionRadius, { x: 300, y: 100 }), false);
});

test('Walkable polygon containment and movement constraint', () => {
  const poly = [
    { x: 100, y: 100 },
    { x: 300, y: 100 },
    { x: 300, y: 300 },
    { x: 100, y: 300 },
  ];
  const walkablePolys = [poly];

  assert.equal(isPointInPolygon({ x: 200, y: 200 }, poly), true);
  assert.equal(isPointInPolygon({ x: 50, y: 200 }, poly), false);
  assert.equal(isPointInPolygon({ x: 400, y: 200 }, poly), false);

  const current = { x: 200, y: 200 };
  const delta = { x: 10, y: 10 };
  const newPos = constrainPlayerMovement(current, delta, walkablePolys, 4);
  assert.equal(newPos.x, 210);
  assert.equal(newPos.y, 210);

  const edgePos = { x: 295, y: 200 };
  const outDelta = { x: 20, y: 10 };
  const constrained = constrainPlayerMovement(edgePos, outDelta, walkablePolys, 4);
  assert.ok(constrained.x <= 298);
  assert.equal(constrained.y, 210);
});

test('Global noise updates once per frame and decays when idle', () => {
  const capstan: CapstanStation = {
    id: 'c1',
    name: 'West',
    x: 0,
    y: 0,
    radius: 20,
    interactRadius: 50,
    mode: 'AMBER',
    rotation: 0,
    rotationSpeed: 0,
    heat: 0,
    isOverheated: false,
    overheatCooldown: 0,
    cableConnected: true,
    activeProgressMin: 0,
    activeProgressMax: 1,
    cableSlack: 0,
  };

  const haulingNoise = updateGlobalNoise(10, true, capstan, 0.2);
  assert.ok(haulingNoise > 10, 'Hauling in Amber should increase noise');

  const idleNoise = updateGlobalNoise(50, false, capstan, 0.2);
  assert.ok(idleNoise < 50, 'Idle state should decay noise');
});

test('createInitialGameState creates fresh isolated state for restart and level progression', () => {
  const s1 = createInitialGameState(0);
  s1.barge.progress = 0.72;
  s1.player.lives = 1;
  s1.capstans[0].mode = 'AMBER';
  s1.capstans[0].heat = 88;
  s1.stats.elapsedTime = 42.5;
  s1.stats.modeSwitches = 7;

  const restarted = createInitialGameState(0);
  assert.equal(restarted.barge.progress, 0);
  assert.equal(restarted.player.lives, 3);
  assert.equal(restarted.capstans[0].mode, 'MOSS');
  assert.equal(restarted.capstans[0].heat, 0);
  assert.equal(restarted.stats.elapsedTime, 0);
  assert.equal(restarted.stats.modeSwitches, 0);

  const lvl2 = createInitialGameState(1);
  assert.equal(lvl2.levelIndex, 1);
  assert.equal(lvl2.capstans.length, 2);
  assert.equal(lvl2.capstans[0].cableConnected, true);
  assert.equal(lvl2.capstans[1].cableConnected, false);
});

test('Responsive camera fits desktop and zooms portrait mobile with accurate screenToWorld inverse', () => {
  const desktopCam = computeCameraState(1440, 900, 640, 360);
  assert.equal(desktopCam.isPortrait, false);
  assert.equal(desktopCam.zoom, 1.125);
  const centerWorld = screenToWorld(720, 450, desktopCam);
  assert.ok(Math.abs(centerWorld.x - 640) < 0.01);
  assert.ok(Math.abs(centerWorld.y - 360) < 0.01);

  const mobileCam = computeCameraState(390, 844, 340, 260);
  assert.equal(mobileCam.isPortrait, true);
  assert.ok(mobileCam.zoom > 0.7);

  const mobileWorldCenter = screenToWorld(195, 422, mobileCam);
  assert.ok(Math.abs(mobileWorldCenter.x - mobileCam.x) < 0.01);
  assert.ok(Math.abs(mobileWorldCenter.y - mobileCam.y) < 0.01);

  const landscapePhoneCam = computeCameraState(844, 390, 640, 360);
  assert.equal(landscapePhoneCam.isPortrait, false);
  assert.ok(landscapePhoneCam.zoom > 0.5 && landscapePhoneCam.zoom <= 0.55);
  const seLandscapeCam = computeCameraState(667, 375, 640, 360);
  assert.equal(seLandscapeCam.isPortrait, false);
  assert.ok(seLandscapeCam.zoom > 0.5 && seLandscapeCam.zoom <= 0.53);
});

test('Level walkable polygons block river water and connect Level 2 platforms across bridge', () => {
  assert.equal(isPositionWalkable(LEVEL_1_CONFIG.playerSpawn, LEVEL_1_CONFIG.walkablePolygons), true);
  assert.equal(isPositionWalkable({ x: 640, y: 410 }, LEVEL_1_CONFIG.walkablePolygons), false);

  assert.equal(isPositionWalkable({ x: 340, y: 195 }, LEVEL_2_CONFIG.walkablePolygons), true);
  assert.equal(isPositionWalkable({ x: 640, y: 195 }, LEVEL_2_CONFIG.walkablePolygons), true);
  assert.equal(isPositionWalkable({ x: 940, y: 195 }, LEVEL_2_CONFIG.walkablePolygons), true);
  assert.equal(isPositionWalkable({ x: 640, y: 360 }, LEVEL_2_CONFIG.walkablePolygons), false);
});

test('Full simulation reaches Level 1 completion (>= 99%) and Level 2 requires West-to-East capstan relay', () => {
  const s1 = createInitialGameState(0);
  const dt = 0.1;
  for (let i = 0; i < 600 && s1.barge.progress < 0.99; i++) {
    const cap = s1.capstans[0];
    const curr = updateRiverCurrent(s1.current, dt, LEVEL_1_CONFIG.currentSurgeMultiplier);
    s1.current.currentStrength = curr.currentStrength;
    s1.current.surgeActive = curr.surgeActive;
    s1.current.surgeTimer = curr.surgeTimer;

    const shouldHaul = !cap.isOverheated && cap.heat < 85;
    const capRes = updateCapstanState(cap, shouldHaul, dt);
    Object.assign(cap, capRes.updatedCapstan);

    s1.barge = updateBargePhysics(
      s1.barge,
      LEVEL_1_CONFIG.bargePath,
      shouldHaul,
      cap,
      s1.current.currentStrength,
      dt
    );
  }
  assert.ok(s1.barge.progress >= 0.99, `Level 1 should complete cleanly, got ${s1.barge.progress}`);

  const s2 = createInitialGameState(1);
  s2.barge.progress = 0.62;
  const westOnly = calculateNetBargeVelocity(true, s2.capstans[0], 0.015, s2.barge.progress);
  assert.equal(westOnly.inActiveZone, false, 'West capstan cannot haul past 60%');
  assert.ok(westOnly.netVelocity < 0);

  s2.capstans[0].cableConnected = false;
  s2.capstans[1].cableConnected = true;
  const eastReady = calculateNetBargeVelocity(true, s2.capstans[1], 0.015, s2.barge.progress);
  assert.equal(eastReady.inActiveZone, true);
  assert.ok(eastReady.netVelocity > 0);
});

test('Sentry tracks acoustic noise origin with earTwitch and predator triggers lungeTimer on strike', () => {
  const s2 = createInitialGameState(1);
  const hound = s2.sentries[0];
  const player = s2.player;

  const res = updateSentry(hound, player, 80, { x: hound.x, y: hound.y - 120 }, 0.2);
  assert.ok((res.sentry.earTwitch || 0) > 0);
  assert.ok(res.sentry.noiseOriginAngle !== undefined);

  const pred = {
    ...s2.predators[0],
    state: 'HUNTING' as const,
    cycleTimer: 7.5,
    dangerMeter: 98,
  };
  const nearPlayer = { ...player, x: pred.x + 40, y: pred.y };
  const pRes = updatePredator(pred, nearPlayer, true, 70, 0.2);
  assert.equal(pRes.caughtPlayer, true);
  assert.ok((pRes.predator.lungeTimer || 0) > 0);
});

test('Alerted ground sentry stays constrained to South Bank and never walks over river water', () => {
  const s2 = createInitialGameState(1);
  let hound: SentryEnemy = {
    ...s2.sentries[0],
    suspicion: 100,
    isAlerted: true,
    investigatingPos: { x: 340, y: 190 },
  };

  for (let i = 0; i < 30; i++) {
    const res = updateSentry(
      hound,
      s2.player,
      100,
      { x: 340, y: 190 },
      0.1,
      LEVEL_2_CONFIG.walkablePolygons
    );
    hound = res.sentry;
    assert.ok(isPositionWalkable({ x: hound.x, y: hound.y }, LEVEL_2_CONFIG.walkablePolygons));
    assert.ok(hound.y >= 550);
  }
});

test('Full end-to-end Sector 2 simulation completes cleanly without damage or softlock', () => {
  const s2 = createInitialGameState(1);
  const dt = 0.05;
  let phase: 'HAUL_WEST' | 'CROSS_BRIDGE' | 'HAUL_EAST' = 'HAUL_WEST';

  for (let step = 0; step < 3000 && s2.barge.progress < 0.99; step++) {
    const activeCap = s2.capstans.find(c => c.id === s2.activeCapstanId) || null;
    let isHauling = false;

    if (phase === 'HAUL_WEST') {
      if (activeCap) {
        activeCap.mode = s2.current.surgeActive ? 'MIST' : 'MOSS';
      }
      isHauling = !!activeCap && !activeCap.isOverheated && activeCap.heat < 85;
      if (s2.barge.progress >= 0.52) {
        if (activeCap) activeCap.mode = 'MIST';
        phase = 'CROSS_BRIDGE';
      }
    } else if (phase === 'CROSS_BRIDGE') {
      const canopy = s2.sentries.find(s => s.id === 'sentry_canopy');
      const canopyBlocking =
        canopy && canopy.x < 680 && Math.cos(canopy.facingAngle) < -0.2 && s2.player.x < 520;

      if (!canopyBlocking) {
        const target = { x: 940, y: 190 };
        const dx = target.x - s2.player.x;
        const dy = target.y - s2.player.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 15) {
          const moveDist = Math.min(dist, s2.player.speed * dt);
          const next = constrainPlayerMovement(
            { x: s2.player.x, y: s2.player.y },
            { x: (dx / dist) * moveDist, y: (dy / dist) * moveDist },
            LEVEL_2_CONFIG.walkablePolygons,
            s2.player.radius
          );
          s2.player.x = next.x;
          s2.player.y = next.y;
        } else {
          s2.capstans[0].cableConnected = false;
          s2.capstans[1].cableConnected = true;
          s2.capstans[1].mode = 'MIST';
          s2.activeCapstanId = s2.capstans[1].id;
          phase = 'HAUL_EAST';
        }
      }
    } else if (phase === 'HAUL_EAST') {
      const eastPred = s2.predators.find(p => p.id === 'predator_estuary');
      const predWatching = eastPred && (eastPred.state === 'HUNTING' || eastPred.state === 'WATCHFUL');
      if (activeCap) {
        activeCap.mode = 'MIST';
      }
      isHauling = !predWatching && !!activeCap && !activeCap.isOverheated;
    }

    s2.capstans.forEach(c => {
      const res = updateCapstanState(c, isHauling && c.id === s2.activeCapstanId, dt);
      Object.assign(c, res.updatedCapstan);
    });

    s2.noiseLevel = updateGlobalNoise(s2.noiseLevel, isHauling, activeCap, dt);

    const curr = updateRiverCurrent(s2.current, dt, LEVEL_2_CONFIG.currentSurgeMultiplier);
    s2.current.currentStrength = curr.currentStrength;
    s2.current.surgeActive = curr.surgeActive;
    s2.current.surgeTimer = curr.surgeTimer;

    s2.barge = updateBargePhysics(
      s2.barge,
      LEVEL_2_CONFIG.bargePath,
      isHauling,
      activeCap,
      s2.current.currentStrength,
      dt
    );

    const noiseOrigin = activeCap ? { x: activeCap.x, y: activeCap.y } : { x: s2.player.x, y: s2.player.y };
    const enemyRes = updateEnemies(
      s2.sentries,
      s2.predators,
      s2.player,
      isHauling,
      s2.noiseLevel,
      noiseOrigin,
      dt,
      LEVEL_2_CONFIG.walkablePolygons
    );
    s2.sentries = enemyRes.updatedSentries;
    s2.predators = enemyRes.updatedPredators;

    assert.equal(enemyRes.playerCaught, false);
  }

  assert.equal(phase, 'HAUL_EAST');
  assert.ok(s2.barge.progress >= 0.99);
});

test('All 25 campaign levels initialize cleanly, keep capstan relays overlapping, and allow forward recovery under peak surge', () => {
  assert.equal(LEVELS.length, 25, 'Campaign should have all 25 levels');

  const seenTitles = new Set<string>();

  LEVELS.forEach((lvl, idx) => {
    assert.equal(lvl.id, idx + 1, `Expected ascending level id ${idx + 1}`);
    assert.ok(lvl.title.length > 0);
    seenTitles.add(`${lvl.id}:${lvl.title}`);

    const state = createInitialGameState(idx);
    assert.equal(state.levelIndex, idx);
    assert.ok(state.capstans.length >= 1, `Level ${lvl.id} needs at least 1 capstan`);
    assert.equal(
      isPositionWalkable(lvl.playerSpawn, lvl.walkablePolygons),
      true,
      `Player spawn in Level ${lvl.id} must be walkable`
    );

    lvl.capstans.forEach(c => {
      assert.equal(
        isPositionWalkable({ x: c.x, y: c.y }, lvl.walkablePolygons),
        true,
        `Capstan ${c.name} in Level ${lvl.id} must stand on walkable terrain`
      );
    });
    lvl.sentries.forEach(s => {
      s.patrolPoints.forEach(pt => {
        assert.equal(
          isPositionWalkable(pt, lvl.walkablePolygons),
          true,
          `Sentry ${s.name} patrol point in Level ${lvl.id} must be walkable`
        );
      });
    });

    assert.equal(lvl.capstans[0].activeProgressMin, 0);
    assert.equal(lvl.capstans[lvl.capstans.length - 1].activeProgressMax, 1);
    for (let i = 0; i < lvl.capstans.length - 1; i++) {
      assert.ok(
        lvl.capstans[i].activeProgressMax > lvl.capstans[i + 1].activeProgressMin,
        `Level ${lvl.id} capstan ${i}..${i + 1} relay range must overlap`
      );
    }

    const peakCurrent = lvl.currentBaseSpeed * lvl.currentSurgeMultiplier;
    (['MOSS', 'MIST', 'AMBER'] as PigmentMode[]).forEach(mode => {
      const sampleCap: CapstanStation = {
        ...state.capstans[0],
        mode,
        cableConnected: true,
        activeProgressMin: 0.3,
        activeProgressMax: 0.7,
      };
      const recoveryRes = calculateNetBargeVelocity(true, sampleCap, peakCurrent, 0.25);
      assert.ok(
        recoveryRes.netVelocity > 0,
        `Level ${lvl.id} (${mode}) must still recover positively during peak surge ${peakCurrent.toFixed(4)}`
      );
    });
  });

  assert.equal(seenTitles.size, 25);

  assert.ok(
    LEVEL_13_CONFIG.currentBaseSpeed * LEVEL_13_CONFIG.currentSurgeMultiplier <= 0.025,
    'Level 13 heat lesson should keep mild surges'
  );
  assert.equal(LEVEL_3_CONFIG.capstans.length, 3);
  assert.equal(LEVEL_19_CONFIG.capstans.length, 3);
  assert.equal(LEVEL_25_CONFIG.capstans.length, 3);
});

test('Multi-station relay simulation completes representative Campaign Levels 3, 13, 19, and 25', () => {
  [LEVEL_3_CONFIG, LEVEL_13_CONFIG, LEVEL_19_CONFIG, LEVEL_25_CONFIG].forEach(lvl => {
    const state = createInitialGameState(lvl.id - 1);
    const dt = 0.05;
    let currentCapIdx = 0;

    for (let step = 0; step < 3600 && state.barge.progress < 0.99; step++) {
      const activeCap = state.capstans[currentCapIdx];
      if (
        currentCapIdx < state.capstans.length - 1 &&
        state.barge.progress >= activeCap.activeProgressMax - 0.05
      ) {
        activeCap.cableConnected = false;
        currentCapIdx += 1;
        state.capstans[currentCapIdx].cableConnected = true;
        state.activeCapstanId = state.capstans[currentCapIdx].id;
      }

      const cap = state.capstans[currentCapIdx];
      cap.mode = state.current.surgeActive ? 'MIST' : 'MOSS';
      const isHauling = !cap.isOverheated && cap.heat < 85;

      state.capstans.forEach(c => {
        const res = updateCapstanState(c, isHauling && c.id === state.activeCapstanId, dt);
        Object.assign(c, res.updatedCapstan);
      });

      const curr = updateRiverCurrent(
        state.current,
        dt,
        lvl.currentSurgeMultiplier,
        lvl.surgePreWarningDuration ?? 1.9
      );
      state.current.currentStrength = curr.currentStrength;
      state.current.surgeActive = curr.surgeActive;
      state.current.surgeTimer = curr.surgeTimer;

      state.barge = updateBargePhysics(
        state.barge,
        lvl.bargePath,
        isHauling,
        cap,
        state.current.currentStrength,
        dt,
        lvl.eddyZones
      );
    }

    assert.ok(
      state.barge.progress >= 0.99,
      `Level ${lvl.id} (${lvl.title}) should reach completion cleanly, got ${state.barge.progress.toFixed(3)}`
    );
  });
});
