import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getPointOnPath,
  calculateNetBargeVelocity,
  updateRiverCurrent,
  updateBargePhysics,
  isPointInPolygon,
  isPositionWalkable,
  constrainPlayerMovement,
  computeCameraState,
  screenToWorld,
} from './physics';
import { updateCapstanState, updateGlobalNoise } from './capstan';
import { isInVisionCone, updatePredator, updateSentry, updateEnemies } from './enemies';
import { createInitialGameState } from './session';
import { LEVEL_1_CONFIG, LEVEL_2_CONFIG } from './levels';
import { CapstanStation, Player, CamouflagePredator, SentryEnemy } from './types';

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
    y: 200, // close to predator (dist = 20 <= 100)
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

  // Fast forward into HUNTING phase (sleeping=2 + watchful=2 = 4 seconds)
  const dt = 4.2;
  const res = updatePredator(predator, player, true, 50, dt);
  assert.equal(res.predator.state, 'HUNTING');
  assert.ok(res.predator.dangerMeter > 0, 'Danger meter should rise when hauling during HUNTING');
});

test('Vision cone correctly identifies targets inside and outside angle', () => {
  const origin = { x: 100, y: 100 };
  const facingAngle = 0; // facing right (+X)
  const coneAngle = Math.PI / 2; // 90 degree cone
  const visionRadius = 150;

  // Directly ahead
  assert.equal(isInVisionCone(origin, facingAngle, coneAngle, visionRadius, { x: 200, y: 100 }), true);
  // Directly behind
  assert.equal(isInVisionCone(origin, facingAngle, coneAngle, visionRadius, { x: 50, y: 100 }), false);
  // Too far away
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

  // Inside polygon
  assert.equal(isPointInPolygon({ x: 200, y: 200 }, poly), true);
  // Outside polygon (e.g. in the river)
  assert.equal(isPointInPolygon({ x: 50, y: 200 }, poly), false);
  assert.equal(isPointInPolygon({ x: 400, y: 200 }, poly), false);

  // Moving inside area succeeds
  const current = { x: 200, y: 200 };
  const delta = { x: 10, y: 10 };
  const newPos = constrainPlayerMovement(current, delta, walkablePolys, 4);
  assert.equal(newPos.x, 210);
  assert.equal(newPos.y, 210);

  // Moving out of boundary is blocked / slides along edge
  const edgePos = { x: 295, y: 200 };
  const outDelta = { x: 20, y: 10 }; // pushes past x=300
  const constrained = constrainPlayerMovement(edgePos, outDelta, walkablePolys, 4);
  // Horizontal move is blocked (kept within <= 300), but vertical slide allowed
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

  // When hauling with Amber, noise rises
  const haulingNoise = updateGlobalNoise(10, true, capstan, 0.2);
  assert.ok(haulingNoise > 10, 'Hauling in Amber should increase noise');

  // When idle, noise decays exactly once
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

  // Restarting Level 1 produces an unmutated fresh state
  const restarted = createInitialGameState(0);
  assert.equal(restarted.barge.progress, 0);
  assert.equal(restarted.player.lives, 3);
  assert.equal(restarted.capstans[0].mode, 'MOSS');
  assert.equal(restarted.capstans[0].heat, 0);
  assert.equal(restarted.stats.elapsedTime, 0);
  assert.equal(restarted.stats.modeSwitches, 0);

  // Level 2 starts with West Capstan connected and East Capstan disconnected
  const lvl2 = createInitialGameState(1);
  assert.equal(lvl2.levelIndex, 1);
  assert.equal(lvl2.capstans.length, 2);
  assert.equal(lvl2.capstans[0].cableConnected, true);
  assert.equal(lvl2.capstans[1].cableConnected, false);
});

test('Responsive camera fits desktop and zooms portrait mobile with accurate screenToWorld inverse', () => {
  // Desktop 1440x900 fits full world cleanly
  const desktopCam = computeCameraState(1440, 900, 640, 360);
  assert.equal(desktopCam.isPortrait, false);
  assert.equal(desktopCam.zoom, 1.125);
  const centerWorld = screenToWorld(720, 450, desktopCam);
  assert.ok(Math.abs(centerWorld.x - 640) < 0.01);
  assert.ok(Math.abs(centerWorld.y - 360) < 0.01);

  // Portrait phone 390x844 zooms in significantly instead of shrinking to 390/1280 = 0.304
  const mobileCam = computeCameraState(390, 844, 340, 260);
  assert.equal(mobileCam.isPortrait, true);
  assert.ok(mobileCam.zoom > 0.7, `Mobile zoom (${mobileCam.zoom}) should be > 0.7 for readable portrait playfield`);

  // Screen center maps cleanly back to camera focus point
  const mobileWorldCenter = screenToWorld(195, 422, mobileCam);
  assert.ok(Math.abs(mobileWorldCenter.x - mobileCam.x) < 0.01);
  assert.ok(Math.abs(mobileWorldCenter.y - mobileCam.y) < 0.01);

  // Rotated landscape phone (844x390 & 667x375) fits full map horizontally & vertically without clipping
  const landscapePhoneCam = computeCameraState(844, 390, 640, 360);
  assert.equal(landscapePhoneCam.isPortrait, false);
  assert.ok(landscapePhoneCam.zoom > 0.5 && landscapePhoneCam.zoom <= 0.55);
  const seLandscapeCam = computeCameraState(667, 375, 640, 360);
  assert.equal(seLandscapeCam.isPortrait, false);
  assert.ok(seLandscapeCam.zoom > 0.5 && seLandscapeCam.zoom <= 0.53);
});

test('Level walkable polygons block river water and connect Level 2 platforms across bridge', () => {
  // Level 1 spawn is walkable, river channel (y=400) is NOT walkable
  assert.equal(isPositionWalkable(LEVEL_1_CONFIG.playerSpawn, LEVEL_1_CONFIG.walkablePolygons), true);
  assert.equal(isPositionWalkable({ x: 640, y: 410 }, LEVEL_1_CONFIG.walkablePolygons), false);

  // Level 2 West -> Bridge -> East path is continuously walkable
  assert.equal(isPositionWalkable({ x: 340, y: 195 }, LEVEL_2_CONFIG.walkablePolygons), true);
  assert.equal(isPositionWalkable({ x: 640, y: 195 }, LEVEL_2_CONFIG.walkablePolygons), true);
  assert.equal(isPositionWalkable({ x: 940, y: 195 }, LEVEL_2_CONFIG.walkablePolygons), true);
  // Deep river channel below bridge is blocked
  assert.equal(isPositionWalkable({ x: 640, y: 360 }, LEVEL_2_CONFIG.walkablePolygons), false);
});

test('Full simulation reaches Level 1 completion (>= 99%) and Level 2 requires West-to-East capstan relay', () => {
  // Simulate Level 1 haul to completion in MOSS mode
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

  // Simulate Level 2 relay: West capstan stops hauling past 0.60, East capstan takes over from 0.35..1.0
  const s2 = createInitialGameState(1);
  s2.barge.progress = 0.62;
  const westOnly = calculateNetBargeVelocity(true, s2.capstans[0], 0.015, s2.barge.progress);
  assert.equal(westOnly.inActiveZone, false, 'West capstan cannot haul past 60%');
  assert.ok(westOnly.netVelocity < 0, 'Barge should not advance with West capstan out of zone');

  // Switch active cable to East capstan
  s2.capstans[0].cableConnected = false;
  s2.capstans[1].cableConnected = true;
  const eastReady = calculateNetBargeVelocity(true, s2.capstans[1], 0.015, s2.barge.progress);
  assert.equal(eastReady.inActiveZone, true, 'East capstan takes over from 35% to 100%');
  assert.ok(eastReady.netVelocity > 0, 'East capstan should pull barge forward toward 100%');
});

test('Sentry tracks acoustic noise origin with earTwitch and predator triggers lungeTimer on strike', () => {
  const s2 = createInitialGameState(1);
  const hound = s2.sentries[0];
  const player = s2.player;

  // High noise from north capstan triggers earTwitch and suspicion turn
  const res = updateSentry(hound, player, 80, { x: hound.x, y: hound.y - 120 }, 0.2);
  assert.ok((res.sentry.earTwitch || 0) > 0, 'Sentry ears should twitch toward nearby loud noise');
  assert.ok(res.sentry.noiseOriginAngle !== undefined, 'Sentry should record angle toward sound source');

  // Predator reaching 100 danger triggers strike lungeTimer
  const pred = {
    ...s2.predators[0],
    state: 'HUNTING' as const,
    cycleTimer: 7.5,
    dangerMeter: 98,
  };
  const nearPlayer = { ...player, x: pred.x + 40, y: pred.y };
  const pRes = updatePredator(pred, nearPlayer, true, 70, 0.2);
  assert.equal(pRes.caughtPlayer, true);
  assert.ok((pRes.predator.lungeTimer || 0) > 0, 'Predator should animate a lunge on strike');
});

test('Alerted ground sentry stays constrained to South Bank and never walks over river water', () => {
  const s2 = createInitialGameState(1);
  let hound: SentryEnemy = {
    ...s2.sentries[0],
    suspicion: 100,
    isAlerted: true,
    investigatingPos: { x: 340, y: 190 }, // North capstan across river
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
    assert.ok(
      isPositionWalkable({ x: hound.x, y: hound.y }, LEVEL_2_CONFIG.walkablePolygons),
      `Hound sentry left walkable land at (${hound.x.toFixed(1)}, ${hound.y.toFixed(1)})`
    );
    assert.ok(hound.y >= 550, `Hound sentry crossed onto river water (y=${hound.y.toFixed(1)})`);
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
      // Switch West Capstan to MIST during surges so drift/noise stay minimal
      if (activeCap) {
        activeCap.mode = s2.current.surgeActive ? 'MIST' : 'MOSS';
      }
      isHauling = !!activeCap && !activeCap.isOverheated && activeCap.heat < 85;
      if (s2.barge.progress >= 0.52) {
        if (activeCap) activeCap.mode = 'MIST';
        phase = 'CROSS_BRIDGE';
      }
    } else if (phase === 'CROSS_BRIDGE') {
      // Wait cleanly if Canopy Stalker is on the western half facing west, then sprint east to East Capstan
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
          // Connect East Capstan and set MIST so predator & sentries stay calm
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

    assert.equal(
      enemyRes.playerCaught,
      false,
      `Player should not be caught during clean Sector 2 stealth run (phase=${phase}, progress=${s2.barge.progress.toFixed(2)})`
    );
  }

  assert.equal(phase, 'HAUL_EAST', 'Player should cross bridge and engage East Capstan');
  assert.ok(s2.barge.progress >= 0.99, `Sector 2 barge should reach 99%+, got ${s2.barge.progress.toFixed(3)}`);
});


