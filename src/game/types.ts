export type PigmentMode = 'MOSS' | 'MIST' | 'AMBER';

export type GameStatus = 'title' | 'playing' | 'paused' | 'level_complete' | 'victory' | 'game_over';

export interface Vector2D {
  x: number;
  y: number;
}

export interface Player {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  speed: number;
  facingAngle: number;
  walkFrame: number;
  dockedCapstanId: string | null;
  lives: number;
  maxLives: number;
  invulnerableTimer: number; // in seconds
  isHauling: boolean;
  targetMovePos: Vector2D | null; // for click-to-move
  isMoving?: boolean;
  idleTime?: number;
  modeShiftTimer?: number;
  modeShiftPrevColor?: string;
  recoilTimer?: number;
}

export interface CapstanStation {
  id: string;
  name: string;
  x: number;
  y: number;
  radius: number;
  interactRadius: number;
  mode: PigmentMode;
  rotation: number; // in radians
  rotationSpeed: number;
  heat: number; // 0 to 100
  isOverheated: boolean;
  overheatCooldown: number; // seconds remaining
  cableConnected: boolean;
  activeProgressMin: number; // e.g. 0% for West
  activeProgressMax: number; // e.g. 55% for West
  cableSlack: number; // 0 (taut) to 1 (slack)
}

export interface Barge {
  progress: number; // 0 to 1 (0% to 100%)
  x: number;
  y: number;
  angle: number;
  velocity: number; // progress units per second
  width: number;
  height: number;
  cargoHealth: number; // 100%
  bobOffset: number;
}

export interface SentryEnemy {
  id: string;
  name: string;
  x: number;
  y: number;
  patrolPoints: Vector2D[];
  currentPointIndex: number;
  speed: number;
  facingAngle: number;
  hearingRadius: number;
  visionRadius: number;
  visionAngle: number; // field of view in radians
  suspicion: number; // 0 to 100
  isAlerted: boolean;
  alertTimer: number;
  investigatingPos: Vector2D | null;
  variant?: 'hound' | 'canopy';
  gaitPhase?: number;
  earTwitch?: number;
  noiseOriginAngle?: number;
}

export type PredatorEyeState = 'SLEEPING' | 'WATCHFUL' | 'HUNTING';

export interface CamouflagePredator {
  id: string;
  name: string;
  x: number;
  y: number;
  radius: number;
  detectionRadius: number;
  state: PredatorEyeState;
  cycleTimer: number;
  cycleDuration: {
    sleeping: number;
    watchful: number;
    hunting: number;
  };
  dangerMeter: number; // 0 to 100%
  eyeOpenAmount: number; // 0 to 1
  stealthColor: string;
  camouflageType?: 'root' | 'lilypad';
  lungeTimer?: number;
  lungeAngle?: number;
}

export type LevelTheme =
  | 'jungle'
  | 'fen'
  | 'reedglass'
  | 'silt'
  | 'limestone'
  | 'chalk'
  | 'floodgate';

export type SurgeDirection =
  | 'downstream'
  | 'lateral_north'
  | 'lateral_south'
  | 'alternating';

export interface EddyZone {
  progressMin: number;
  progressMax: number;
  strengthFactor: number; // e.g. 0.25 reduces current to 25% while resting inside
  label?: string;
}

export interface RiverCurrent {
  baseStrength: number; // baseline downstream force
  surgeActive: boolean;
  surgeTimer: number;
  surgeInterval: number;
  surgeDuration: number;
  currentStrength: number; // dynamic computed value
  flowDirection: number; // angle
  surgeWarning?: boolean;
  surgeCountdown?: number;
  surgeCycleIndex?: number;
  activeEddyLabel?: string | null;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  type: 'water' | 'steam' | 'spark' | 'leaf' | 'sound_wave' | 'bubble';
  alpha: number;
}

export interface LevelConfig {
  id: number;
  title: string;
  subtitle: string;
  region?: string;
  phase?: 1 | 2 | 3 | 4;
  difficultyLabel?: string;
  theme?: LevelTheme;
  bargePath: Vector2D[];
  dockStart: Vector2D;
  dockEnd: Vector2D;
  playerSpawn: Vector2D;
  walkablePolygons: Vector2D[][]; // Walkway & shore boundary polygons
  bridgePolygonIndices?: number[]; // Polygon indices rendered as suspension bridges
  landmarks?: Array<{ text: string; x: number; y: number }>;
  eddyZones?: EddyZone[];
  surgePreWarningDuration?: number;
  surgeDirection?: SurgeDirection;
  capstans: CapstanStation[];
  sentries: SentryEnemy[];
  predators: CamouflagePredator[];
  currentBaseSpeed: number;
  currentSurgeInterval: number;
  currentSurgeDuration: number;
  currentSurgeMultiplier: number;
  tip: string;
}

export type CosmeticCategory =
  | 'pennant'
  | 'barge_trim'
  | 'barge_paint'
  | 'capstan_finish'
  | 'journal_plate';

export interface CosmeticItem {
  id: string;
  levelNumber: number;
  name: string;
  category: CosmeticCategory;
  description: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  motif: string;
}

export interface FieldPlateItem {
  id: string;
  milestoneLevel: 5 | 10 | 15 | 20 | 25;
  title: string;
  specimen: string;
  region: string;
  caption: string;
  palette: [string, string, string];
}

export interface JournalLevelEntry {
  levelId: string;
  levelNumber: number;
  title: string;
  region: string;
  difficultyLabel: string;
  fieldNote: string;
  rewardId: string | null;
  fieldPlateId: string | null;
}

export interface FieldJournalSave {
  version: 1;
  completedLevelIds: string[];
  unlockedCosmeticIds: string[];
  unlockedFieldPlateIds: string[];
  equippedCosmeticId: string | null;
  records: Record<string, { cleanCrossing?: boolean }>;
}

export interface CompletionRewardResult {
  nextSave: FieldJournalSave;
  isFirstClear: boolean;
  newlyUnlockedCosmetics: CosmeticItem[];
  newlyUnlockedPlates: FieldPlateItem[];
  cleanCrossingEarned: boolean;
}

export interface GameStats {
  elapsedTime: number;
  modeSwitches: number;
  surgesSurvived: number;
  heatOverheats: number;
  damageTaken: number;
  bargeDelivered: boolean;
}

export interface Footprint {
  x: number;
  y: number;
  angle: number;
  isLeft: boolean;
  life: number;
  maxLife: number;
}

export interface CameraState {
  x: number; // world center X
  y: number; // world center Y
  zoom: number;
  viewportWidth: number;
  viewportHeight: number;
  isPortrait: boolean;
}

export interface KeyBindings {
  interact: string;
  haul: string;
  mode1: string;
  mode2: string;
  mode3: string;
  pause: string;
  restart: string;
}

export interface AccessibilitySettings {
  screenShake: boolean;
  reducedMotion: boolean;
  colorBlindSymbols: boolean;
  bindings: KeyBindings;
}

export interface GameState {
  levelIndex: number;
  player: Player;
  barge: Barge;
  capstans: CapstanStation[];
  activeCapstanId: string | null;
  sentries: SentryEnemy[];
  predators: CamouflagePredator[];
  current: RiverCurrent;
  noiseLevel: number; // 0 to 100
  particles: Particle[];
  footprints: Footprint[];
  stats: GameStats;
  screenShake: number; // camera trauma
  flashAlpha: number; // screen damage flash
  objectiveText: string;
  dangerAlert: boolean;
}
