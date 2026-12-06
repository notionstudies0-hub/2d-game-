import {
  LevelConfig,
  LevelTheme,
  SurgeDirection,
  EddyZone,
  CapstanStation,
  SentryEnemy,
  CamouflagePredator,
  Vector2D,
} from './types';

function rect(x1: number, y1: number, x2: number, y2: number): Vector2D[] {
  return [
    { x: x1, y: y1 },
    { x: x2, y: y1 },
    { x: x2, y: y2 },
    { x: x1, y: y2 },
  ];
}

function makeCapstan(
  id: string,
  name: string,
  x: number,
  y: number,
  cableConnected: boolean,
  activeProgressMin: number,
  activeProgressMax: number
): CapstanStation {
  return {
    id,
    name,
    x,
    y,
    radius: 28,
    interactRadius: 65,
    mode: 'MOSS',
    rotation: 0,
    rotationSpeed: 0,
    heat: 0,
    isOverheated: false,
    overheatCooldown: 0,
    cableConnected,
    activeProgressMin,
    activeProgressMax,
    cableSlack: cableConnected ? 0 : 1,
  };
}

function makeSentry(
  id: string,
  name: string,
  patrolPoints: Vector2D[],
  speed: number,
  variant: 'hound' | 'canopy',
  hearingRadius: number,
  visionRadius: number,
  visionAngle: number = Math.PI / 2.6
): SentryEnemy {
  return {
    id,
    name,
    x: patrolPoints[0].x,
    y: patrolPoints[0].y,
    patrolPoints,
    currentPointIndex: 0,
    speed,
    facingAngle: 0,
    hearingRadius,
    visionRadius,
    visionAngle,
    suspicion: 0,
    isAlerted: false,
    alertTimer: 0,
    investigatingPos: null,
    variant,
    gaitPhase: 0,
    earTwitch: 0,
  };
}

function makePredator(
  id: string,
  name: string,
  x: number,
  y: number,
  camouflageType: 'root' | 'lilypad',
  detectionRadius: number,
  cycleTimer: number,
  sleeping: number,
  watchful: number,
  hunting: number
): CamouflagePredator {
  return {
    id,
    name,
    x,
    y,
    radius: camouflageType === 'root' ? 35 : 33,
    detectionRadius,
    state: 'SLEEPING',
    cycleTimer,
    cycleDuration: { sleeping, watchful, hunting },
    dangerMeter: 0,
    eyeOpenAmount: 0,
    stealthColor: camouflageType === 'root' ? '#4A3928' : '#3E643E',
    camouflageType,
    lungeTimer: 0,
  };
}

export const LEVEL_1_CONFIG: LevelConfig = {
  id: 1,
  title: 'Jungle Training',
  subtitle: 'Learn Pigment Shifts & Winch Operations',
  region: 'Upper Nursery Bank',
  phase: 1,
  difficultyLabel: '1/5',
  theme: 'jungle',
  dockStart: { x: 140, y: 400 },
  dockEnd: { x: 1120, y: 400 },
  bargePath: [
    { x: 140, y: 400 },
    { x: 380, y: 420 },
    { x: 640, y: 390 },
    { x: 880, y: 410 },
    { x: 1120, y: 400 },
  ],
  playerSpawn: { x: 580, y: 240 },
  walkablePolygons: [
    rect(100, 160, 1180, 320),
    rect(540, 320, 740, 360),
  ],
  capstans: [
    makeCapstan('capstan_main', 'Training Capstan', 640, 230, true, 0, 1.0),
  ],
  sentries: [],
  predators: [],
  currentBaseSpeed: 0.008,
  currentSurgeInterval: 14,
  currentSurgeDuration: 3.5,
  currentSurgeMultiplier: 1.8,
  surgePreWarningDuration: 1.9,
  surgeDirection: 'downstream',
  tip: 'Step near the capstan, press [E] to connect. Hold [SPACE] to haul. Press [1, 2, 3] to test pigment modes!',
};

export const LEVEL_2_CONFIG: LevelConfig = {
  id: 2,
  title: 'Predator Territory',
  subtitle: 'Two Capstan Relays, Alert Sentries & Camo Predators',
  region: 'Briar Crossing',
  phase: 1,
  difficultyLabel: '1.5/5',
  theme: 'jungle',
  dockStart: { x: 140, y: 480 },
  dockEnd: { x: 1140, y: 320 },
  bargePath: [
    { x: 140, y: 480 },
    { x: 380, y: 440 },
    { x: 620, y: 320 },
    { x: 860, y: 460 },
    { x: 1140, y: 320 },
  ],
  playerSpawn: { x: 340, y: 180 },
  walkablePolygons: [
    rect(180, 120, 480, 270),
    rect(470, 160, 820, 230),
    rect(810, 120, 1100, 270),
    rect(220, 550, 1040, 640),
  ],
  bridgePolygonIndices: [1],
  capstans: [
    makeCapstan('capstan_west', 'West Capstan Relay', 340, 190, true, 0, 0.60),
    makeCapstan('capstan_east', 'East Capstan Relay', 940, 190, false, 0.35, 1.0),
  ],
  sentries: [
    {
      ...makeSentry(
        'sentry_ground',
        'Hound Raptor Sentry',
        [
          { x: 280, y: 590 },
          { x: 720, y: 590 },
          { x: 920, y: 590 },
        ],
        75,
        'hound',
        360,
        180,
        Math.PI / 2.4
      ),
      x: 420,
      y: 590,
    },
    {
      ...makeSentry(
        'sentry_canopy',
        'Canopy Stalker',
        [
          { x: 510, y: 195 },
          { x: 770, y: 195 },
        ],
        60,
        'canopy',
        320,
        160,
        Math.PI / 2.8
      ),
      x: 640,
      y: 195,
    },
  ],
  predators: [
    makePredator(
      'predator_riverbend',
      'Riverbend Root Lurker',
      620,
      390,
      'root',
      230,
      0,
      4.5,
      2.5,
      3.5
    ),
    makePredator(
      'predator_estuary',
      'Estuary Lilypad Stalker',
      880,
      370,
      'lilypad',
      210,
      2.2,
      5.0,
      2.2,
      3.2
    ),
  ],
  currentBaseSpeed: 0.015,
  currentSurgeInterval: 10,
  currentSurgeDuration: 4.0,
  currentSurgeMultiplier: 2.2,
  surgePreWarningDuration: 1.9,
  surgeDirection: 'downstream',
  tip: 'Haul to ~50% with West Capstan, then cross the bridge to East Capstan. Use Blue mode to sneak past watchful eyes!',
};

// Reusable layout builders to ensure walkable polygon continuity, distinct river geometry,
// fair overlapping capstan bands, and non-overlapping hazards across Levels 3–25.
interface CampaignSpec {
  id: number;
  title: string;
  subtitle: string;
  region: string;
  phase: 1 | 2 | 3 | 4;
  difficultyLabel: string;
  theme: LevelTheme;
  layout: 'threeNorth' | 'crossBridge' | 'twoNorth' | 'threeZigzag';
  bargePath: Vector2D[];
  eddyZones?: EddyZone[];
  surgeDirection?: SurgeDirection;
  currentBaseSpeed: number;
  currentSurgeInterval: number;
  currentSurgeDuration: number;
  currentSurgeMultiplier: number;
  capstanNames: string[];
  landmarks: Array<{ text: string; x: number; y: number }>;
  canopySentry?: { speed: number; vision: number; hearing: number } | null;
  southHound?: { speed: number; hearing: number; rangeX?: [number, number] } | null;
  predators: Array<{
    name: string;
    x: number;
    y: number;
    type: 'root' | 'lilypad';
    radius: number;
    cycleOffset: number;
    sleep: number;
    watch: number;
    hunt: number;
  }>;
  tip: string;
}

function buildCampaignLevel(spec: CampaignSpec): LevelConfig {
  const dockStart = spec.bargePath[0];
  const dockEnd = spec.bargePath[spec.bargePath.length - 1];

  let walkablePolygons: Vector2D[][] = [];
  let bridgePolygonIndices: number[] = [];
  let playerSpawn: Vector2D = { x: 240, y: 190 };
  let capstans: CapstanStation[] = [];
  const sentries: SentryEnemy[] = [];

  if (spec.layout === 'threeNorth') {
    walkablePolygons = [
      rect(130, 120, 415, 255), // West Pier
      rect(385, 158, 565, 228), // West Bridge (30px overlap each side)
      rect(535, 125, 765, 265), // Center Hummock
      rect(735, 158, 915, 228), // East Bridge (30px overlap each side)
      rect(885, 120, 1140, 255), // East Pier
      rect(190, 550, 1080, 640), // South Bank Patrol
    ];
    bridgePolygonIndices = [1, 3];
    playerSpawn = { x: 215, y: 192 };
    capstans = [
      makeCapstan(`lvl${spec.id}_c1`, spec.capstanNames[0], 280, 192, true, 0, 0.45),
      makeCapstan(`lvl${spec.id}_c2`, spec.capstanNames[1], 650, 195, false, 0.25, 0.75),
      makeCapstan(`lvl${spec.id}_c3`, spec.capstanNames[2], 1015, 192, false, 0.54, 1.0),
    ];

    if (spec.canopySentry) {
      sentries.push(
        makeSentry(
          `lvl${spec.id}_canopy`,
          'Canopy Stalker',
          [
            { x: 745, y: 193 },
            { x: 905, y: 193 },
          ],
          spec.canopySentry.speed,
          'canopy',
          spec.canopySentry.hearing,
          spec.canopySentry.vision
        )
      );
    }
    if (spec.southHound) {
      const [hx1, hx2] = spec.southHound.rangeX || [240, 1020];
      sentries.push(
        makeSentry(
          `lvl${spec.id}_hound`,
          'Bankside Hound',
          [
            { x: hx1, y: 595 },
            { x: hx2, y: 595 },
          ],
          spec.southHound.speed,
          'hound',
          spec.southHound.hearing,
          170
        )
      );
    }
  } else if (spec.layout === 'crossBridge') {
    walkablePolygons = [
      rect(150, 505, 695, 630), // South-West Pier
      rect(590, 190, 680, 535), // Vertical Gorge Bridge
      rect(590, 110, 1125, 225), // North-East Cliff Deck
      rect(765, 525, 1105, 625), // South-East Shore Patrol
    ];
    bridgePolygonIndices = [1];
    playerSpawn = { x: 255, y: 568 };
    capstans = [
      makeCapstan(`lvl${spec.id}_c1`, spec.capstanNames[0], 345, 568, true, 0, 0.62),
      makeCapstan(`lvl${spec.id}_c2`, spec.capstanNames[1], 950, 168, false, 0.36, 1.0),
    ];

    if (spec.canopySentry) {
      sentries.push(
        makeSentry(
          `lvl${spec.id}_canopy`,
          'Bridge Canopy Watch',
          [
            { x: 635, y: 245 },
            { x: 635, y: 470 },
          ],
          spec.canopySentry.speed,
          'canopy',
          spec.canopySentry.hearing,
          spec.canopySentry.vision
        )
      );
    }
    if (spec.southHound) {
      const [hx1, hx2] = spec.southHound.rangeX || [805, 1065];
      sentries.push(
        makeSentry(
          `lvl${spec.id}_hound`,
          'Cliff Hound Sentry',
          [
            { x: hx1, y: 575 },
            { x: hx2, y: 575 },
          ],
          spec.southHound.speed,
          'hound',
          spec.southHound.hearing,
          170
        )
      );
    }
  } else if (spec.layout === 'twoNorth') {
    walkablePolygons = [
      rect(155, 115, 485, 270), // West Pier
      rect(455, 155, 835, 230), // Central Timber Span
      rect(805, 115, 1125, 270), // East Pier
      rect(200, 550, 1075, 640), // South Bank
    ];
    bridgePolygonIndices = [1];
    playerSpawn = { x: 260, y: 192 };
    capstans = [
      makeCapstan(`lvl${spec.id}_c1`, spec.capstanNames[0], 340, 192, true, 0, 0.62),
      makeCapstan(`lvl${spec.id}_c2`, spec.capstanNames[1], 955, 192, false, 0.36, 1.0),
    ];

    if (spec.canopySentry) {
      sentries.push(
        makeSentry(
          `lvl${spec.id}_canopy`,
          'Span Canopy Stalker',
          [
            { x: 500, y: 192 },
            { x: 785, y: 192 },
          ],
          spec.canopySentry.speed,
          'canopy',
          spec.canopySentry.hearing,
          spec.canopySentry.vision
        )
      );
    }
    if (spec.southHound) {
      const [hx1, hx2] = spec.southHound.rangeX || [250, 1025];
      sentries.push(
        makeSentry(
          `lvl${spec.id}_hound`,
          'Reedbank Hound',
          [
            { x: hx1, y: 595 },
            { x: hx2, y: 595 },
          ],
          spec.southHound.speed,
          'hound',
          spec.southHound.hearing,
          175
        )
      );
    }
  } else {
    // threeZigzag: West Pier -> West Bridge -> Center Mudbank -> Vertical Span -> SE Sanctuary Deck
    walkablePolygons = [
      rect(140, 120, 420, 255), // West Pier
      rect(390, 155, 575, 228), // West Bridge
      rect(545, 130, 770, 285), // Center Mudbank
      rect(655, 255, 740, 515), // Vertical Crossing Span
      rect(645, 485, 1125, 610), // South-East Sanctuary Deck
      rect(180, 540, 575, 635), // South-West Patrol Bank
    ];
    bridgePolygonIndices = [1, 3];
    playerSpawn = { x: 210, y: 188 };
    capstans = [
      makeCapstan(`lvl${spec.id}_c1`, spec.capstanNames[0], 280, 190, true, 0, 0.45),
      makeCapstan(`lvl${spec.id}_c2`, spec.capstanNames[1], 655, 205, false, 0.25, 0.76),
      makeCapstan(`lvl${spec.id}_c3`, spec.capstanNames[2], 970, 548, false, 0.54, 1.0),
    ];

    if (spec.canopySentry) {
      sentries.push(
        makeSentry(
          `lvl${spec.id}_canopy`,
          'Zigzag Canopy Watch',
          [
            { x: 425, y: 192 },
            { x: 555, y: 192 },
          ],
          spec.canopySentry.speed,
          'canopy',
          spec.canopySentry.hearing,
          spec.canopySentry.vision
        )
      );
    }
    if (spec.southHound) {
      const [hx1, hx2] = spec.southHound.rangeX || [220, 535];
      sentries.push(
        makeSentry(
          `lvl${spec.id}_hound`,
          'Delta Hound Sentry',
          [
            { x: hx1, y: 588 },
            { x: hx2, y: 588 },
          ],
          spec.southHound.speed,
          'hound',
          spec.southHound.hearing,
          170
        )
      );
    }
  }

  const predators = spec.predators.map((p, idx) =>
    makePredator(
      `lvl${spec.id}_pred_${idx + 1}`,
      p.name,
      p.x,
      p.y,
      p.type,
      p.radius,
      p.cycleOffset,
      p.sleep,
      p.watch,
      p.hunt
    )
  );

  return {
    id: spec.id,
    title: spec.title,
    subtitle: spec.subtitle,
    region: spec.region,
    phase: spec.phase,
    difficultyLabel: spec.difficultyLabel,
    theme: spec.theme,
    bargePath: spec.bargePath,
    dockStart,
    dockEnd,
    playerSpawn,
    walkablePolygons,
    bridgePolygonIndices,
    landmarks: spec.landmarks,
    eddyZones: spec.eddyZones,
    surgePreWarningDuration: 1.9,
    surgeDirection: spec.surgeDirection || 'downstream',
    capstans,
    sentries,
    predators,
    currentBaseSpeed: spec.currentBaseSpeed,
    currentSurgeInterval: spec.currentSurgeInterval,
    currentSurgeDuration: spec.currentSurgeDuration,
    currentSurgeMultiplier: spec.currentSurgeMultiplier,
    tip: spec.tip,
  };
}

export const LEVEL_3_CONFIG = buildCampaignLevel({
  id: 3,
  title: 'The Reedmaze Bend',
  subtitle: 'Sheltered Inside Line & Three-Hummock Relay',
  region: 'Lower Fen',
  phase: 1,
  difficultyLabel: '2/5',
  theme: 'fen',
  layout: 'threeNorth',
  bargePath: [
    { x: 130, y: 425 },
    { x: 375, y: 365 },
    { x: 645, y: 455 },
    { x: 910, y: 360 },
    { x: 1140, y: 410 },
  ],
  eddyZones: [{ progressMin: 0.14, progressMax: 0.30, strengthFactor: 0.3, label: 'Inner Reed Cut' }],
  surgeDirection: 'downstream',
  currentBaseSpeed: 0.013,
  currentSurgeInterval: 12.5,
  currentSurgeDuration: 3.4,
  currentSurgeMultiplier: 1.85,
  capstanNames: ['West Fen Hummock', 'Mid-Bend Hummock', 'East Fen Hummock'],
  landmarks: [
    { text: 'Sheltered Inside Cut', x: 375, y: 490 },
    { text: 'Outer S-Bend', x: 645, y: 335 },
    { text: 'Reedmaze Bank', x: 920, y: 655 },
  ],
  canopySentry: null,
  southHound: { speed: 62, hearing: 300, rangeX: [540, 1020] },
  predators: [
    {
      name: 'Fen Reed Lurker',
      x: 900,
      y: 345,
      type: 'lilypad',
      radius: 175,
      cycleOffset: 0,
      sleep: 5.5,
      watch: 2.3,
      hunt: 2.8,
    },
  ],
  tip: 'Broad S-bend with three hummock winches. Rest in the sheltered Inner Reed Cut or haul steadily across overlaps.',
});

export const LEVEL_4_CONFIG = buildCampaignLevel({
  id: 4,
  title: 'The Reedglass Oxbow',
  subtitle: 'Gentle Cross-Current & Soft Reed Shoals',
  region: 'Reedglass Marsh',
  phase: 1,
  difficultyLabel: '2/5',
  theme: 'reedglass',
  layout: 'crossBridge',
  bargePath: [
    { x: 130, y: 295 },
    { x: 375, y: 330 },
    { x: 635, y: 410 },
    { x: 895, y: 325 },
    { x: 1140, y: 385 },
  ],
  eddyZones: [{ progressMin: 0.34, progressMax: 0.46, strengthFactor: 0.35, label: 'Oxbow Shoal' }],
  surgeDirection: 'lateral_south',
  currentBaseSpeed: 0.014,
  currentSurgeInterval: 11.5,
  currentSurgeDuration: 3.5,
  currentSurgeMultiplier: 1.9,
  capstanNames: ['West Oxbow Pier', 'North Cliff Post'],
  landmarks: [
    { text: 'West Oxbow Pier', x: 520, y: 658 },
    { text: 'Reedglass Span', x: 752, y: 278 },
    { text: 'North Cliff Post', x: 950, y: 96 },
  ],
  canopySentry: null,
  southHound: { speed: 66, hearing: 310, rangeX: [810, 1060] },
  predators: [
    {
      name: 'Oxbow Shoal Lurker',
      x: 910,
      y: 315,
      type: 'root',
      radius: 175,
      cycleOffset: 1.2,
      sleep: 5.2,
      watch: 2.3,
      hunt: 2.9,
    },
  ],
  tip: 'Gentle sideways drift nudges toward the shoal. Hold Blue [2] when waves sweep, then cross the span above the river.',
});

export const LEVEL_5_CONFIG = buildCampaignLevel({
  id: 5,
  title: 'The Siltglass Cut',
  subtitle: 'First Surge Forecast Across Pale Silt',
  region: 'Pale Silt Oxbow',
  phase: 1,
  difficultyLabel: '2/5',
  theme: 'silt',
  layout: 'threeNorth',
  bargePath: [
    { x: 135, y: 440 },
    { x: 380, y: 390 },
    { x: 640, y: 455 },
    { x: 900, y: 385 },
    { x: 1140, y: 430 },
  ],
  eddyZones: [{ progressMin: 0.44, progressMax: 0.58, strengthFactor: 0.3, label: 'Silt Landing' }],
  surgeDirection: 'downstream',
  currentBaseSpeed: 0.015,
  currentSurgeInterval: 10.5,
  currentSurgeDuration: 3.8,
  currentSurgeMultiplier: 2.0,
  capstanNames: ['West Silt Dock', 'Mid-Cut Anchor', 'East Silt Berth'],
  landmarks: [
    { text: 'Pale Silt Cut', x: 380, y: 485 },
    { text: 'Silt Landing', x: 640, y: 505 },
    { text: 'East Silt Spit', x: 920, y: 655 },
  ],
  canopySentry: null,
  southHound: { speed: 68, hearing: 330, rangeX: [640, 1040] },
  predators: [
    {
      name: 'Pale Mud-Cat Lurker',
      x: 420,
      y: 325,
      type: 'root',
      radius: 170,
      cycleOffset: 0.5,
      sleep: 5.4,
      watch: 2.4,
      hunt: 2.8,
    },
  ],
  tip: 'Watch the reeds lean and water darken before a pulse arrives! Milestone Field Plate awaits on first clear.',
});

export const LEVEL_6_CONFIG = buildCampaignLevel({
  id: 6,
  title: 'The Sedgeglass Reach',
  subtitle: 'Central Eddy Staging & Reversible Three-Winch Relay',
  region: 'Reed-Island Channel',
  phase: 1,
  difficultyLabel: '2/5',
  theme: 'fen',
  layout: 'threeNorth',
  bargePath: [
    { x: 135, y: 380 },
    { x: 390, y: 465 },
    { x: 645, y: 395 },
    { x: 895, y: 470 },
    { x: 1140, y: 385 },
  ],
  eddyZones: [{ progressMin: 0.41, progressMax: 0.59, strengthFactor: 0.25, label: 'Sedge Island Eddy' }],
  surgeDirection: 'downstream',
  currentBaseSpeed: 0.015,
  currentSurgeInterval: 11.0,
  currentSurgeDuration: 3.6,
  currentSurgeMultiplier: 2.05,
  capstanNames: ['West Sedge Post', 'Hummock Relay', 'East Channel Post'],
  landmarks: [
    { text: 'Reed-Island Hummock', x: 650, y: 112 },
    { text: 'Sheltered Eddy', x: 645, y: 340 },
    { text: 'Sedge Bank', x: 620, y: 655 },
  ],
  canopySentry: { speed: 52, vision: 130, hearing: 280 },
  southHound: { speed: 68, hearing: 320, rangeX: [240, 620] },
  predators: [
    {
      name: 'Sedge Lilypad Stalker',
      x: 915,
      y: 350,
      type: 'lilypad',
      radius: 175,
      cycleOffset: 2.0,
      sleep: 5.0,
      watch: 2.4,
      hunt: 3.0,
    },
  ],
  tip: 'Park the barge inside the central Sedge Island Eddy to stage your mid-bend handoff at your own pace.',
});

export const LEVEL_7_CONFIG = buildCampaignLevel({
  id: 7,
  title: 'The Reedglass Reach',
  subtitle: 'Sustained Cross-Current Pulse Around Braided Shoals',
  region: 'Braided Marsh',
  phase: 1,
  difficultyLabel: '2.25/5',
  theme: 'reedglass',
  layout: 'twoNorth',
  bargePath: [
    { x: 140, y: 460 },
    { x: 400, y: 430 },
    { x: 645, y: 335 },
    { x: 890, y: 445 },
    { x: 1140, y: 365 },
  ],
  eddyZones: [{ progressMin: 0.20, progressMax: 0.34, strengthFactor: 0.32, label: 'Approach Pocket' }],
  surgeDirection: 'lateral_north',
  currentBaseSpeed: 0.016,
  currentSurgeInterval: 10.0,
  currentSurgeDuration: 4.2,
  currentSurgeMultiplier: 2.05,
  capstanNames: ['Braided West Winch', 'Braided East Winch'],
  landmarks: [
    { text: 'Braided Approach', x: 340, y: 104 },
    { text: 'Marsh Causeway', x: 645, y: 128 },
    { text: 'East Marsh Deck', x: 955, y: 104 },
  ],
  canopySentry: { speed: 55, vision: 135, hearing: 300 },
  southHound: { speed: 70, hearing: 340, rangeX: [300, 980] },
  predators: [
    {
      name: 'Braided Channel Lurker',
      x: 645,
      y: 410,
      type: 'root',
      radius: 185,
      cycleOffset: 1.0,
      sleep: 5.0,
      watch: 2.3,
      hunt: 3.0,
    },
  ],
  tip: 'Use the calm Approach Pocket to read the cross-current pulse, then choose Blue steadiness or a short Orange burst.',
});

export const LEVEL_8_CONFIG = buildCampaignLevel({
  id: 8,
  title: 'The Limestone Loop',
  subtitle: 'Lateral Shelf Sweep & Mid-Channel Eddy Mooring',
  region: 'Limestone Shelf',
  phase: 1,
  difficultyLabel: '2.5/5',
  theme: 'limestone',
  layout: 'crossBridge',
  bargePath: [
    { x: 135, y: 265 },
    { x: 385, y: 380 },
    { x: 640, y: 315 },
    { x: 900, y: 425 },
    { x: 1140, y: 320 },
  ],
  eddyZones: [{ progressMin: 0.34, progressMax: 0.47, strengthFactor: 0.25, label: 'Limestone Eddy Nook' }],
  surgeDirection: 'lateral_south',
  currentBaseSpeed: 0.017,
  currentSurgeInterval: 9.8,
  currentSurgeDuration: 4.0,
  currentSurgeMultiplier: 2.1,
  capstanNames: ['South Limestone Post', 'Upper Shelf Winch'],
  landmarks: [
    { text: 'Limestone Bank', x: 520, y: 676 },
    { text: 'Shelf Crossing', x: 752, y: 274 },
    { text: 'Mid-Channel Nook', x: 515, y: 266 },
  ],
  canopySentry: null,
  southHound: { speed: 72, hearing: 350, rangeX: [805, 1065] },
  predators: [
    {
      name: 'Limestone Lily Stalker',
      x: 910,
      y: 330,
      type: 'lilypad',
      radius: 185,
      cycleOffset: 2.4,
      sleep: 4.8,
      watch: 2.3,
      hunt: 3.1,
    },
  ],
  tip: 'The shelf current pushes laterally across the bend; moor in the Limestone Eddy Nook while crossing the bridge.',
});

export const LEVEL_9_CONFIG = buildCampaignLevel({
  id: 9,
  title: 'The Seedpod Reach',
  subtitle: 'Wide Approach & Narrow Limestone Bend',
  region: 'Limestone & Reeds',
  phase: 2,
  difficultyLabel: '2.5/5',
  theme: 'limestone',
  layout: 'threeNorth',
  bargePath: [
    { x: 130, y: 455 },
    { x: 385, y: 420 },
    { x: 650, y: 340 },
    { x: 905, y: 430 },
    { x: 1140, y: 375 },
  ],
  eddyZones: [{ progressMin: 0.16, progressMax: 0.30, strengthFactor: 0.3, label: 'Seedpod Cove' }],
  surgeDirection: 'lateral_north',
  currentBaseSpeed: 0.017,
  currentSurgeInterval: 9.5,
  currentSurgeDuration: 4.0,
  currentSurgeMultiplier: 2.15,
  capstanNames: ['West Seedpod Dock', 'Limestone Mid-Post', 'East Reeds Dock'],
  landmarks: [
    { text: 'Seedpod Cove', x: 360, y: 485 },
    { text: 'Limestone Neck', x: 650, y: 295 },
    { text: 'Specimen Alcove', x: 420, y: 655 },
  ],
  canopySentry: { speed: 58, vision: 140, hearing: 310 },
  southHound: { speed: 72, hearing: 360, rangeX: [260, 990] },
  predators: [
    {
      name: 'Specimen Alcove Lurker',
      x: 410,
      y: 330,
      type: 'root',
      radius: 170,
      cycleOffset: 0.8,
      sleep: 5.2,
      watch: 2.2,
      hunt: 3.0,
    },
  ],
  tip: 'Longer three-station reach! If the boat slips upstream after a transfer, keep pulling to reel it back cleanly.',
});

export const LEVEL_10_CONFIG = buildCampaignLevel({
  id: 10,
  title: 'The Marigold Lock',
  subtitle: 'Lock Basin Approach & Safe Staging Pocket',
  region: 'Lower Fen Lock Approach',
  phase: 2,
  difficultyLabel: '2.75/5',
  theme: 'fen',
  layout: 'twoNorth',
  bargePath: [
    { x: 135, y: 440 },
    { x: 380, y: 475 },
    { x: 645, y: 365 },
    { x: 895, y: 445 },
    { x: 1140, y: 390 },
  ],
  eddyZones: [{ progressMin: 0.40, progressMax: 0.56, strengthFactor: 0.25, label: 'Lock Basin Pocket' }],
  surgeDirection: 'downstream',
  currentBaseSpeed: 0.018,
  currentSurgeInterval: 9.2,
  currentSurgeDuration: 4.0,
  currentSurgeMultiplier: 2.2,
  capstanNames: ['Marigold West Winch', 'Lock Basin Winch'],
  landmarks: [
    { text: 'Marigold Bank', x: 340, y: 102 },
    { text: 'Lock Staging Pocket', x: 645, y: 315 },
    { text: 'Fen Lock Gate', x: 955, y: 102 },
  ],
  canopySentry: { speed: 60, vision: 140, hearing: 320 },
  southHound: { speed: 74, hearing: 360, rangeX: [260, 1000] },
  predators: [
    {
      name: 'Marigold Root Lurker',
      x: 915,
      y: 345,
      type: 'root',
      radius: 185,
      cycleOffset: 1.5,
      sleep: 4.8,
      watch: 2.2,
      hunt: 3.1,
    },
  ],
  tip: 'Milestone Sector 10! Outwait the surge inside the Lock Basin Pocket before taking the East winch.',
});

export const LEVEL_11_CONFIG = buildCampaignLevel({
  id: 11,
  title: 'The Reed-Cut Relay',
  subtitle: 'Strong Bend Surge & Broad Alder Eddy',
  region: 'Alder Oxbow',
  phase: 2,
  difficultyLabel: '2.75/5',
  theme: 'reedglass',
  layout: 'twoNorth',
  bargePath: [
    { x: 135, y: 360 },
    { x: 385, y: 480 },
    { x: 645, y: 410 },
    { x: 900, y: 335 },
    { x: 1140, y: 420 },
  ],
  eddyZones: [{ progressMin: 0.42, progressMax: 0.58, strengthFactor: 0.25, label: 'Alder Oxbow Eddy' }],
  surgeDirection: 'downstream',
  currentBaseSpeed: 0.019,
  currentSurgeInterval: 9.0,
  currentSurgeDuration: 4.2,
  currentSurgeMultiplier: 2.2,
  capstanNames: ['Alder West Winch', 'Oxbow East Winch'],
  landmarks: [
    { text: 'Alder Oxbow Eddy', x: 645, y: 465 },
    { text: 'Canopy Footbridge', x: 645, y: 138 },
    { text: 'East Reed Cut', x: 955, y: 102 },
  ],
  canopySentry: { speed: 60, vision: 145, hearing: 325 },
  southHound: { speed: 76, hearing: 370, rangeX: [260, 990] },
  predators: [
    {
      name: 'Alder Lily Stalker',
      x: 370,
      y: 340,
      type: 'lilypad',
      radius: 180,
      cycleOffset: 2.1,
      sleep: 4.8,
      watch: 2.2,
      hunt: 3.1,
    },
  ],
  tip: 'Strong bend surges! Use the Alder Oxbow Eddy as a staging calm between West and East winches.',
});

export const LEVEL_12_CONFIG = buildCampaignLevel({
  id: 12,
  title: 'The Siltglass S-Bend',
  subtitle: 'Alternating Cross-Pulses Along a Three-Station Chain',
  region: 'Floodplain',
  phase: 2,
  difficultyLabel: '3/5',
  theme: 'silt',
  layout: 'threeNorth',
  bargePath: [
    { x: 130, y: 470 },
    { x: 385, y: 355 },
    { x: 645, y: 465 },
    { x: 900, y: 350 },
    { x: 1140, y: 435 },
  ],
  eddyZones: [
    { progressMin: 0.27, progressMax: 0.39, strengthFactor: 0.3, label: 'West Cove' },
    { progressMin: 0.62, progressMax: 0.74, strengthFactor: 0.3, label: 'East Cove' },
  ],
  surgeDirection: 'alternating',
  currentBaseSpeed: 0.018,
  currentSurgeInterval: 8.8,
  currentSurgeDuration: 4.0,
  currentSurgeMultiplier: 2.25,
  capstanNames: ['West Cove Winch', 'Floodplain Mid Winch', 'East Cove Winch'],
  landmarks: [
    { text: 'West Inner Cove', x: 385, y: 300 },
    { text: 'East Inner Cove', x: 835, y: 280 },
    { text: 'Floodplain Bank', x: 640, y: 672 },
  ],
  canopySentry: { speed: 60, vision: 140, hearing: 330 },
  southHound: { speed: 76, hearing: 380, rangeX: [260, 1020] },
  predators: [
    {
      name: 'Siltglass Bend Lurker',
      x: 915,
      y: 340,
      type: 'root',
      radius: 185,
      cycleOffset: 0.6,
      sleep: 4.7,
      watch: 2.2,
      hunt: 3.1,
    },
  ],
  tip: 'Surges alternate north and south! Inner coves hold the boat calmly while you walk between the three winches.',
});

export const LEVEL_13_CONFIG = buildCampaignLevel({
  id: 13,
  title: 'The Saffron Narrows',
  subtitle: 'Thermal Discipline: Short Orange Bursts & Cooling Pauses',
  region: 'Limestone Gorge',
  phase: 2,
  difficultyLabel: '3/5',
  theme: 'limestone',
  layout: 'crossBridge',
  bargePath: [
    { x: 135, y: 280 },
    { x: 385, y: 365 },
    { x: 640, y: 385 },
    { x: 895, y: 335 },
    { x: 1140, y: 390 },
  ],
  eddyZones: [{ progressMin: 0.33, progressMax: 0.46, strengthFactor: 0.2, label: 'Gorge Rest Pocket' }],
  surgeDirection: 'downstream',
  // Mild current per Campaign Plan: dedicated heat-management lesson without stacking heavy surges
  currentBaseSpeed: 0.014,
  currentSurgeInterval: 13.0,
  currentSurgeDuration: 3.2,
  currentSurgeMultiplier: 1.45,
  capstanNames: ['Saffron Lower Winch', 'Saffron Upper Winch'],
  landmarks: [
    { text: 'Cooling Platform', x: 520, y: 676 },
    { text: 'Saffron Narrows Span', x: 755, y: 274 },
    { text: 'Limestone Shelf', x: 515, y: 465 },
  ],
  canopySentry: null,
  southHound: null,
  predators: [
    {
      name: 'Saffron Stone Lurker',
      x: 910,
      y: 315,
      type: 'root',
      radius: 175,
      cycleOffset: 1.5,
      sleep: 5.2,
      watch: 2.3,
      hunt: 2.9,
    },
  ],
  tip: 'Heat Lesson: Pull in short Orange [3] bursts, then shift to Green [1] or pause before heat hits 100% and jams!',
});

export const LEVEL_14_CONFIG = buildCampaignLevel({
  id: 14,
  title: 'The Silverleaf Bend',
  subtitle: 'Chalk-Cut Channel & Readable Surge Lulls',
  region: 'Chalk-Cut Gorge',
  phase: 3,
  difficultyLabel: '3/5',
  theme: 'chalk',
  layout: 'twoNorth',
  bargePath: [
    { x: 135, y: 430 },
    { x: 385, y: 365 },
    { x: 645, y: 455 },
    { x: 900, y: 360 },
    { x: 1140, y: 410 },
  ],
  eddyZones: [{ progressMin: 0.45, progressMax: 0.59, strengthFactor: 0.25, label: 'Silverleaf Lull' }],
  surgeDirection: 'downstream',
  currentBaseSpeed: 0.019,
  currentSurgeInterval: 8.6,
  currentSurgeDuration: 4.2,
  currentSurgeMultiplier: 2.25,
  capstanNames: ['Chalk West Winch', 'Silverleaf East Winch'],
  landmarks: [
    { text: 'Chalk Bluff', x: 340, y: 102 },
    { text: 'Silverleaf Lull', x: 645, y: 505 },
    { text: 'Chalk-Cut Gorge', x: 955, y: 102 },
  ],
  canopySentry: { speed: 62, vision: 145, hearing: 335 },
  southHound: { speed: 78, hearing: 385, rangeX: [250, 1020] },
  predators: [
    {
      name: 'Silverleaf Lily Lurker',
      x: 645,
      y: 365,
      type: 'lilypad',
      radius: 190,
      cycleOffset: 0.9,
      sleep: 4.6,
      watch: 2.2,
      hunt: 3.2,
    },
  ],
  tip: 'Darkening chalk water and leaning reeds give generous warning. Anchor in Blue [2] or wait out surges in the lull.',
});

export const LEVEL_15_CONFIG = buildCampaignLevel({
  id: 15,
  title: 'The Siltglass Narrows',
  subtitle: 'Dual Surge Pulses & Three-Station Bluff Chain',
  region: 'Backwater Bluffs',
  phase: 3,
  difficultyLabel: '3.25/5',
  theme: 'silt',
  layout: 'threeNorth',
  bargePath: [
    { x: 130, y: 415 },
    { x: 380, y: 475 },
    { x: 645, y: 375 },
    { x: 905, y: 465 },
    { x: 1140, y: 390 },
  ],
  eddyZones: [{ progressMin: 0.43, progressMax: 0.58, strengthFactor: 0.25, label: 'Midpoint Bluff Eddy' }],
  surgeDirection: 'downstream',
  currentBaseSpeed: 0.020,
  currentSurgeInterval: 8.2,
  currentSurgeDuration: 4.2,
  currentSurgeMultiplier: 2.25,
  capstanNames: ['West Bluff Anchor', 'Midpoint Bluff Winch', 'East Bluff Anchor'],
  landmarks: [
    { text: 'Backwater Bluffs', x: 280, y: 104 },
    { text: 'Midpoint Bluff Eddy', x: 645, y: 325 },
    { text: 'Bluff Shallows', x: 640, y: 655 },
  ],
  canopySentry: { speed: 62, vision: 145, hearing: 340 },
  southHound: { speed: 78, hearing: 390, rangeX: [240, 1020] },
  predators: [
    {
      name: 'Bluff Root Stalker',
      x: 910,
      y: 360,
      type: 'root',
      radius: 185,
      cycleOffset: 1.8,
      sleep: 4.6,
      watch: 2.2,
      hunt: 3.2,
    },
  ],
  tip: 'Milestone Sector 15! Even if surges nudge the barge backward, a connected winch always reels it back.',
});

export const LEVEL_16_CONFIG = buildCampaignLevel({
  id: 16,
  title: 'The Gravelbar Turn',
  subtitle: 'Riding & Resisting Drift Around a Broad Gravel Spit',
  region: 'Reed-Lined River',
  phase: 3,
  difficultyLabel: '3.25/5',
  theme: 'fen',
  layout: 'twoNorth',
  bargePath: [
    { x: 135, y: 465 },
    { x: 395, y: 345 },
    { x: 645, y: 325 },
    { x: 895, y: 455 },
    { x: 1140, y: 390 },
  ],
  eddyZones: [{ progressMin: 0.36, progressMax: 0.54, strengthFactor: 0.3, label: 'Gravel Spit Lee' }],
  surgeDirection: 'lateral_south',
  currentBaseSpeed: 0.020,
  currentSurgeInterval: 8.5,
  currentSurgeDuration: 4.1,
  currentSurgeMultiplier: 2.25,
  capstanNames: ['West Gravelbar Winch', 'East Gravelbar Winch'],
  landmarks: [
    { text: 'Gravelbar Spit', x: 645, y: 290 },
    { text: 'Outer Walk Path', x: 645, y: 138 },
    { text: 'Reed Turn', x: 955, y: 102 },
  ],
  canopySentry: { speed: 62, vision: 145, hearing: 340 },
  southHound: { speed: 80, hearing: 395, rangeX: [240, 1020] },
  predators: [
    {
      name: 'Gravelbar Lily Stalker',
      x: 380,
      y: 350,
      type: 'lilypad',
      radius: 185,
      cycleOffset: 2.5,
      sleep: 4.5,
      watch: 2.2,
      hunt: 3.2,
    },
  ],
  tip: 'Use the Gravel Spit Lee during lateral waves, then cruise smoothly across the calm channel shoulder.',
});

export const LEVEL_17_CONFIG = buildCampaignLevel({
  id: 17,
  title: 'The Reedglass Switchback',
  subtitle: 'Two-Relay Switchback & Deliberate Sequencing',
  region: 'Oxbow Shelf',
  phase: 3,
  difficultyLabel: '3.5/5',
  theme: 'reedglass',
  layout: 'crossBridge',
  bargePath: [
    { x: 135, y: 270 },
    { x: 380, y: 430 },
    { x: 640, y: 310 },
    { x: 895, y: 440 },
    { x: 1140, y: 315 },
  ],
  eddyZones: [{ progressMin: 0.34, progressMax: 0.47, strengthFactor: 0.25, label: 'Switchback Holding Eddy' }],
  surgeDirection: 'alternating',
  currentBaseSpeed: 0.020,
  currentSurgeInterval: 8.2,
  currentSurgeDuration: 4.2,
  currentSurgeMultiplier: 2.3,
  capstanNames: ['Lower Switchback Winch', 'Upper Shelf Winch'],
  landmarks: [
    { text: 'Lower Switchback', x: 520, y: 676 },
    { text: 'Oxbow Span', x: 752, y: 274 },
    { text: 'Upper Shelf Bend', x: 515, y: 262 },
  ],
  canopySentry: { speed: 58, vision: 135, hearing: 320 },
  southHound: { speed: 80, hearing: 400, rangeX: [805, 1065] },
  predators: [
    {
      name: 'Oxbow Shelf Lurker',
      x: 910,
      y: 335,
      type: 'root',
      radius: 190,
      cycleOffset: 1.1,
      sleep: 4.5,
      watch: 2.2,
      hunt: 3.3,
    },
  ],
  tip: 'Observe the cross-bend pulse from the Holding Eddy, cross the span cleanly, and resume hauling.',
});

export const LEVEL_18_CONFIG = buildCampaignLevel({
  id: 18,
  title: 'The Reedglass Weir',
  subtitle: 'Weir Constriction & Long Slack Transfer Windows',
  region: 'Sheltered Marsh Cut',
  phase: 3,
  difficultyLabel: '3.5/5',
  theme: 'reedglass',
  layout: 'twoNorth',
  bargePath: [
    { x: 135, y: 410 },
    { x: 385, y: 365 },
    { x: 645, y: 410 },
    { x: 900, y: 365 },
    { x: 1140, y: 410 },
  ],
  eddyZones: [{ progressMin: 0.40, progressMax: 0.58, strengthFactor: 0.24, label: 'Weir Basin Eddy' }],
  surgeDirection: 'downstream',
  currentBaseSpeed: 0.019,
  currentSurgeInterval: 9.2,
  currentSurgeDuration: 4.2,
  currentSurgeMultiplier: 2.4,
  capstanNames: ['Weir Approach Winch', 'Weir Spillway Winch'],
  landmarks: [
    { text: 'Timber Weir Gate', x: 645, y: 465 },
    { text: 'Marsh Cut Bridge', x: 645, y: 138 },
    { text: 'Spillway Bank', x: 955, y: 102 },
  ],
  canopySentry: { speed: 63, vision: 145, hearing: 350 },
  southHound: { speed: 82, hearing: 400, rangeX: [240, 1030] },
  predators: [
    {
      name: 'Weir Lilypad Stalker',
      x: 905,
      y: 345,
      type: 'lilypad',
      radius: 190,
      cycleOffset: 2.0,
      sleep: 4.5,
      watch: 2.1,
      hunt: 3.3,
    },
  ],
  tip: 'Current accelerates briskly through the weir, then slackens for a long crossing window—use the slack!',
});

export const LEVEL_19_CONFIG = buildCampaignLevel({
  id: 19,
  title: 'The Siltglass Reach',
  subtitle: 'Twin Surge Crossings Split by a Broad Oxbow Eddy',
  region: 'Oxbow Below Bluffs',
  phase: 3,
  difficultyLabel: '3.5/5',
  theme: 'silt',
  layout: 'threeZigzag',
  bargePath: [
    { x: 130, y: 475 },
    { x: 380, y: 410 },
    { x: 635, y: 345 },
    { x: 890, y: 290 },
    { x: 1140, y: 340 },
  ],
  eddyZones: [{ progressMin: 0.33, progressMax: 0.45, strengthFactor: 0.25, label: 'Bluff Mid Eddy' }],
  surgeDirection: 'downstream',
  currentBaseSpeed: 0.020,
  currentSurgeInterval: 8.2,
  currentSurgeDuration: 4.2,
  currentSurgeMultiplier: 2.35,
  capstanNames: ['West Bluff Winch', 'Mudbank Center Winch', 'South Sanctuary Winch'],
  landmarks: [
    { text: 'Oxbow Underbluff', x: 510, y: 476 },
    { text: 'Crossing Span', x: 865, y: 412 },
    { text: 'East Silt Deck', x: 970, y: 668 },
  ],
  canopySentry: { speed: 62, vision: 135, hearing: 330 },
  southHound: { speed: 80, hearing: 390, rangeX: [220, 535] },
  predators: [
    {
      name: 'Heron-Watch Root Lurker',
      x: 420,
      y: 335,
      type: 'root',
      radius: 185,
      cycleOffset: 0.4,
      sleep: 4.4,
      watch: 2.2,
      hunt: 3.3,
    },
    {
      name: 'Oxbow Bluff Stalker',
      x: 910,
      y: 350,
      type: 'lilypad',
      radius: 185,
      cycleOffset: 3.2,
      sleep: 4.5,
      watch: 2.2,
      hunt: 3.2,
    },
  ],
  tip: 'Three-station crossing! Moor in the Bluff Mid Eddy to switch mode safely between the twin surge lanes.',
});

export const LEVEL_20_CONFIG = buildCampaignLevel({
  id: 20,
  title: 'The Fen Survey',
  subtitle: 'Alternating Surges Along a Gravel-Island Chain',
  region: 'Gravel-Island Channel',
  phase: 3,
  difficultyLabel: '3.5/5',
  theme: 'fen',
  layout: 'threeZigzag',
  bargePath: [
    { x: 130, y: 455 },
    { x: 375, y: 355 },
    { x: 625, y: 425 },
    { x: 880, y: 300 },
    { x: 1140, y: 355 },
  ],
  eddyZones: [
    { progressMin: 0.27, progressMax: 0.40, strengthFactor: 0.28, label: 'Gravel Island I' },
    { progressMin: 0.62, progressMax: 0.75, strengthFactor: 0.28, label: 'Gravel Island II' },
  ],
  surgeDirection: 'alternating',
  currentBaseSpeed: 0.020,
  currentSurgeInterval: 8.0,
  currentSurgeDuration: 4.2,
  currentSurgeMultiplier: 2.38,
  capstanNames: ['Survey West Winch', 'Island Mid Winch', 'Survey East Winch'],
  landmarks: [
    { text: 'Gravel Island I', x: 375, y: 305 },
    { text: 'Gravel Island II', x: 880, y: 248 },
    { text: 'Fen Survey Span', x: 870, y: 412 },
  ],
  canopySentry: { speed: 64, vision: 140, hearing: 345 },
  southHound: { speed: 82, hearing: 405, rangeX: [220, 535] },
  predators: [
    {
      name: 'Gravel Island Lurker',
      x: 560,
      y: 370,
      type: 'root',
      radius: 190,
      cycleOffset: 1.5,
      sleep: 4.4,
      watch: 2.2,
      hunt: 3.3,
    },
  ],
  tip: 'Milestone Sector 20! Alternating surges test deliberate pacing—burst Orange during calm windows, hold Blue in waves.',
});

export const LEVEL_21_CONFIG = buildCampaignLevel({
  id: 21,
  title: 'The Siltglass Narrows',
  subtitle: 'Stronger Lateral Surge Past a Limestone Spit',
  region: 'Limestone Oxbow',
  phase: 4,
  difficultyLabel: '3.75/5',
  theme: 'limestone',
  layout: 'crossBridge',
  bargePath: [
    { x: 135, y: 295 },
    { x: 385, y: 420 },
    { x: 640, y: 325 },
    { x: 900, y: 435 },
    { x: 1140, y: 325 },
  ],
  eddyZones: [{ progressMin: 0.34, progressMax: 0.47, strengthFactor: 0.25, label: 'Limestone Spit Nook' }],
  surgeDirection: 'lateral_north',
  currentBaseSpeed: 0.021,
  currentSurgeInterval: 7.8,
  currentSurgeDuration: 4.3,
  currentSurgeMultiplier: 2.35,
  capstanNames: ['South Oxbow Winch', 'North Narrows Winch'],
  landmarks: [
    { text: 'Mid-Channel Spit', x: 515, y: 268 },
    { text: 'Limestone Span', x: 752, y: 274 },
    { text: 'North Narrows', x: 950, y: 96 },
  ],
  canopySentry: { speed: 62, vision: 140, hearing: 345 },
  southHound: { speed: 82, hearing: 410, rangeX: [805, 1065] },
  predators: [
    {
      name: 'Narrows Root Lurker',
      x: 910,
      y: 345,
      type: 'root',
      radius: 195,
      cycleOffset: 0.8,
      sleep: 4.3,
      watch: 2.1,
      hunt: 3.4,
    },
  ],
  tip: 'Strong lateral sweep toward the spit. Pause in the Limestone Spit Nook if needed; re-pulling below range always works.',
});

export const LEVEL_22_CONFIG = buildCampaignLevel({
  id: 22,
  title: 'The Reedglass Reach',
  subtitle: 'Broad Braided Sweep & Sheltered Hummock Relay',
  region: 'Braided Channel',
  phase: 4,
  difficultyLabel: '3.75/5',
  theme: 'reedglass',
  layout: 'threeNorth',
  bargePath: [
    { x: 130, y: 440 },
    { x: 380, y: 360 },
    { x: 645, y: 465 },
    { x: 905, y: 360 },
    { x: 1140, y: 425 },
  ],
  eddyZones: [{ progressMin: 0.20, progressMax: 0.35, strengthFactor: 0.28, label: 'Sheltered Reach Eddy' }],
  surgeDirection: 'lateral_south',
  currentBaseSpeed: 0.021,
  currentSurgeInterval: 7.8,
  currentSurgeDuration: 4.3,
  currentSurgeMultiplier: 2.35,
  capstanNames: ['West Braided Winch', 'Central Hummock Winch', 'East Delta Winch'],
  landmarks: [
    { text: 'Sheltered Eddy', x: 380, y: 310 },
    { text: 'Central Hummock', x: 650, y: 112 },
    { text: 'Braided Current', x: 910, y: 495 },
  ],
  canopySentry: { speed: 64, vision: 145, hearing: 350 },
  southHound: { speed: 82, hearing: 415, rangeX: [240, 1020] },
  predators: [
    {
      name: 'Braided Lily Stalker',
      x: 645,
      y: 375,
      type: 'lilypad',
      radius: 190,
      cycleOffset: 2.2,
      sleep: 4.3,
      watch: 2.1,
      hunt: 3.4,
    },
  ],
  tip: 'Three stations span the braided sweep—read the opening pulse in the Sheltered Eddy before advancing.',
});

export const LEVEL_23_CONFIG = buildCampaignLevel({
  id: 23,
  title: 'The Twin Lanes',
  subtitle: 'Longest Pre-Finale Sequence Across Twin Delta Lanes',
  region: 'Reed Delta',
  phase: 4,
  difficultyLabel: '4/5',
  theme: 'chalk',
  layout: 'threeZigzag',
  bargePath: [
    { x: 130, y: 470 },
    { x: 380, y: 370 },
    { x: 635, y: 430 },
    { x: 890, y: 295 },
    { x: 1140, y: 345 },
  ],
  eddyZones: [{ progressMin: 0.33, progressMax: 0.45, strengthFactor: 0.22, label: 'Twin-Lanes Island Eddy' }],
  surgeDirection: 'alternating',
  currentBaseSpeed: 0.021,
  currentSurgeInterval: 7.6,
  currentSurgeDuration: 4.3,
  currentSurgeMultiplier: 2.38,
  capstanNames: ['West Lane Winch', 'Island Divider Winch', 'East Lane Winch'],
  landmarks: [
    { text: 'West Current Lane', x: 255, y: 318 },
    { text: 'Reed Divider Cut', x: 505, y: 492 },
    { text: 'East Current Lane', x: 920, y: 255 },
  ],
  canopySentry: { speed: 66, vision: 145, hearing: 360 },
  southHound: { speed: 84, hearing: 420, rangeX: [220, 535] },
  predators: [
    {
      name: 'West Lane Root Lurker',
      x: 375,
      y: 315,
      type: 'root',
      radius: 185,
      cycleOffset: 0.5,
      sleep: 4.3,
      watch: 2.1,
      hunt: 3.4,
    },
    {
      name: 'East Lane Lily Stalker',
      x: 910,
      y: 350,
      type: 'lilypad',
      radius: 190,
      cycleOffset: 3.0,
      sleep: 4.3,
      watch: 2.1,
      hunt: 3.4,
    },
  ],
  tip: 'Twin current lanes split by a full island eddy—use it as a complete recovery stop between crossings.',
});

export const LEVEL_24_CONFIG = buildCampaignLevel({
  id: 24,
  title: 'The Siltglass Floodline',
  subtitle: 'Repeating Flood Pulses Along the Old Spillway',
  region: 'Old Flood Channel',
  phase: 4,
  difficultyLabel: '4/5',
  theme: 'floodgate',
  layout: 'threeNorth',
  bargePath: [
    { x: 130, y: 415 },
    { x: 380, y: 475 },
    { x: 645, y: 370 },
    { x: 905, y: 465 },
    { x: 1140, y: 395 },
  ],
  eddyZones: [{ progressMin: 0.42, progressMax: 0.58, strengthFactor: 0.22, label: 'Gravel-Bar Flood Eddy' }],
  surgeDirection: 'downstream',
  currentBaseSpeed: 0.021,
  currentSurgeInterval: 7.4,
  currentSurgeDuration: 4.3,
  currentSurgeMultiplier: 2.4,
  capstanNames: ['Floodline West Winch', 'Spillway Center Winch', 'Floodline East Winch'],
  landmarks: [
    { text: 'Old Flood Channel', x: 360, y: 525 },
    { text: 'Gravel-Bar Eddy', x: 645, y: 320 },
    { text: 'Spillway Bank', x: 640, y: 655 },
  ],
  canopySentry: { speed: 66, vision: 145, hearing: 360 },
  southHound: { speed: 84, hearing: 425, rangeX: [240, 1020] },
  predators: [
    {
      name: 'Floodline Root Lurker',
      x: 415,
      y: 325,
      type: 'root',
      radius: 190,
      cycleOffset: 1.2,
      sleep: 4.2,
      watch: 2.1,
      hunt: 3.4,
    },
    {
      name: 'Spillway Lily Lurker',
      x: 910,
      y: 355,
      type: 'lilypad',
      radius: 190,
      cycleOffset: 3.8,
      sleep: 4.2,
      watch: 2.1,
      hunt: 3.4,
    },
  ],
  tip: 'Hold steady in the Gravel-Bar Flood Eddy during peak flood pulses, then haul smoothly through each lull.',
});

export const LEVEL_25_CONFIG = buildCampaignLevel({
  id: 25,
  title: 'The Sluice of Listening Reeds',
  subtitle: 'Grand Finale: Three-Station Tidal Sluice Crossing',
  region: 'Brackish Floodgate Delta',
  phase: 4,
  difficultyLabel: '4/5',
  theme: 'floodgate',
  layout: 'threeZigzag',
  bargePath: [
    { x: 130, y: 465 },
    { x: 375, y: 365 },
    { x: 635, y: 430 },
    { x: 890, y: 295 },
    { x: 1140, y: 350 },
  ],
  eddyZones: [{ progressMin: 0.33, progressMax: 0.45, strengthFactor: 0.2, label: 'Listening Reeds Eddy' }],
  surgeDirection: 'alternating',
  currentBaseSpeed: 0.021,
  currentSurgeInterval: 7.5,
  currentSurgeDuration: 4.2,
  currentSurgeMultiplier: 2.42,
  capstanNames: ['West Sluice Winch', 'Delta Mudbank Winch', 'Floodgate Sanctuary Winch'],
  landmarks: [
    { text: 'Tidal Sluice Approach', x: 255, y: 320 },
    { text: 'Outer Marsh Channel', x: 505, y: 492 },
    { text: 'Floodgate Delta', x: 960, y: 668 },
  ],
  canopySentry: { speed: 66, vision: 145, hearing: 360 },
  southHound: { speed: 84, hearing: 430, rangeX: [220, 535] },
  predators: [
    {
      name: 'Sluice Root Lurker',
      x: 410,
      y: 335,
      type: 'root',
      radius: 190,
      cycleOffset: 0.9,
      sleep: 4.2,
      watch: 2.1,
      hunt: 3.4,
    },
    {
      name: 'Orchid Delta Lurker',
      x: 910,
      y: 350,
      type: 'lilypad',
      radius: 190,
      cycleOffset: 3.6,
      sleep: 4.2,
      watch: 2.1,
      hunt: 3.4,
    },
  ],
  tip: 'Finale! Read the bending reeds, rest in the Listening Reeds Eddy, balance heat and noise, and berth at the Floodgate.',
});

export const LEVELS: LevelConfig[] = [
  LEVEL_1_CONFIG,
  LEVEL_2_CONFIG,
  LEVEL_3_CONFIG,
  LEVEL_4_CONFIG,
  LEVEL_5_CONFIG,
  LEVEL_6_CONFIG,
  LEVEL_7_CONFIG,
  LEVEL_8_CONFIG,
  LEVEL_9_CONFIG,
  LEVEL_10_CONFIG,
  LEVEL_11_CONFIG,
  LEVEL_12_CONFIG,
  LEVEL_13_CONFIG,
  LEVEL_14_CONFIG,
  LEVEL_15_CONFIG,
  LEVEL_16_CONFIG,
  LEVEL_17_CONFIG,
  LEVEL_18_CONFIG,
  LEVEL_19_CONFIG,
  LEVEL_20_CONFIG,
  LEVEL_21_CONFIG,
  LEVEL_22_CONFIG,
  LEVEL_23_CONFIG,
  LEVEL_24_CONFIG,
  LEVEL_25_CONFIG,
];
