import { PigmentMode, KeyBindings, AccessibilitySettings } from './types';

export interface PigmentModeSettings {
  name: string;
  shortName: string;
  symbolLabel: string; // color-independent symbol marker
  tagline: string;
  haulSpeed: number; // base progress rate per second
  noiseGenerationRate: number; // noise added per second while hauling
  heatGenerationRate: number; // heat added per second while hauling
  currentResistance: number; // 0 (full drift) to 1 (zero drift)
  color: string; // primary gouache pigment swatch
  inkAccent: string; // darker ink shade
  glowColor: string; // soft pigment wash
  bgBadge: string; // field-journal paper swatch class
  description: string;
}

export const PIGMENT_MODES: Record<PigmentMode, PigmentModeSettings> = {
  MOSS: {
    name: 'Green (Moss)',
    shortName: 'Green',
    symbolLabel: 'Leaf',
    tagline: 'Balanced speed & medium noise',
    haulSpeed: 0.042,
    noiseGenerationRate: 28,
    heatGenerationRate: 14,
    currentResistance: 0.55,
    color: '#4E7D4A', // Botanical deep moss
    inkAccent: '#2C4B2A',
    glowColor: 'rgba(78, 125, 74, 0.28)',
    bgBadge: 'bg-[#e1ead7] border-[#4E7D4A] text-[#223821]',
    description: 'Steady all-around pull with low heat. Best for calm water.',
  },
  MIST: {
    name: 'Blue (Mist)',
    shortName: 'Blue',
    symbolLabel: 'Wave',
    tagline: 'Quiet & strong wave hold',
    haulSpeed: 0.024,
    noiseGenerationRate: 4,
    heatGenerationRate: 5,
    currentResistance: 0.90,
    color: '#3F7982', // Mineral river blue-green
    inkAccent: '#234A51',
    glowColor: 'rgba(63, 121, 130, 0.28)',
    bgBadge: 'bg-[#d8e7e8] border-[#3F7982] text-[#1d3a3f]',
    description: 'Slow and almost silent. Holds the boat steady against strong waves and near enemies.',
  },
  AMBER: {
    name: 'Orange (Amber)',
    shortName: 'Orange',
    symbolLabel: 'Sun',
    tagline: 'Fastest pull · loud & gets hot',
    haulSpeed: 0.082,
    noiseGenerationRate: 75,
    heatGenerationRate: 35,
    currentResistance: 0.35,
    color: '#C2742B', // Warm resin ochre
    inkAccent: '#7C4514',
    glowColor: 'rgba(194, 116, 43, 0.32)',
    bgBadge: 'bg-[#f3dfc4] border-[#C2742B] text-[#5c320d]',
    description: 'Maximum pulling power, but makes loud noise and heats up fast.',
  },
};

export const DEFAULT_KEY_BINDINGS: KeyBindings = {
  interact: 'KeyE',
  haul: 'Space',
  mode1: 'Digit1',
  mode2: 'Digit2',
  mode3: 'Digit3',
  pause: 'KeyP',
  restart: 'KeyR',
};

export const DEFAULT_ACCESSIBILITY: AccessibilitySettings = {
  screenShake: true,
  reducedMotion: false,
  colorBlindSymbols: true,
  bindings: DEFAULT_KEY_BINDINGS,
};

export function formatKeyCode(code: string): string {
  if (code === 'Space') return 'Space';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  return code;
}

export const GAME_CONSTANTS = {
  CANVAS_WIDTH: 1280,
  CANVAS_HEIGHT: 720,
  PLAYER_SPEED: 220, // pixels per second
  PLAYER_RADIUS: 16,
  PLAYER_INTERACT_RADIUS: 52,
  MAX_LIVES: 3,
  INVULNERABILITY_TIME: 2.5, // seconds
  NOISE_DECAY_RATE: 38,
  CAPSTAN_COOLING_RATE: 22,
  OVERHEAT_JAM_DURATION: 3.5,
  BARGE_LENGTH: 78,
  BARGE_WIDTH: 36,
  PASSIVE_CURRENT_DRIFT: 0.012,
  MAX_SUSPICION: 100,
  SUSPICION_DECAY_RATE: 18,
  SUSPICION_ALERT_THRESHOLD: 100,
  PREDATOR_DANGER_RATE: 50,
  PREDATOR_DANGER_DECAY: 25,
};
