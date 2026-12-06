import {
  FieldJournalSave,
  CosmeticItem,
  FieldPlateItem,
  JournalLevelEntry,
  CompletionRewardResult,
} from './types';

export const JOURNAL_STORAGE_KEY = 'chameleon_capstan_journal_v1';

export function getStableLevelId(levelNumber: number): string {
  return `level-${String(Math.max(1, Math.floor(levelNumber))).padStart(2, '0')}`;
}

export const COSMETIC_CATALOG: CosmeticItem[] = [
  {
    id: 'level-03-fen-surveyor-pennant',
    levelNumber: 3,
    name: 'Fen Surveyor Pennant',
    category: 'pennant',
    description: 'Reed-green triangular stern pennant stitched for Lower Fen soundings.',
    primaryColor: '#4E7D4A',
    secondaryColor: '#D6C5A3',
    accentColor: '#2C4B2A',
    motif: 'reed_chevron',
  },
  {
    id: 'level-04-reedglass-enamel-badge',
    levelNumber: 4,
    name: 'Reedglass Enamel Badge',
    category: 'journal_plate',
    description: 'Kiln-fired celadon enamel crest fitted to the barge bow and journal clasp.',
    primaryColor: '#3F7982',
    secondaryColor: '#EDE2C8',
    accentColor: '#234A51',
    motif: 'enamel_crest',
  },
  {
    id: 'level-05-siltglass-rail-trim',
    levelNumber: 5,
    name: 'Siltglass Rail Trim',
    category: 'barge_trim',
    description: 'Pale mineral ochre stripe painted along the timber gunwale rails.',
    primaryColor: '#DFD2B0',
    secondaryColor: '#8B7958',
    accentColor: '#4A3828',
    motif: 'mineral_stripe',
  },
  {
    id: 'level-06-marsh-surveyor-handle-wrap',
    levelNumber: 6,
    name: 'Marsh Surveyor Handle Wrap',
    category: 'capstan_finish',
    description: 'Twined moss-linen binding wrapped cleanly around every capstan spoke.',
    primaryColor: '#5B7D4C',
    secondaryColor: '#C9B182',
    accentColor: '#2C4B2A',
    motif: 'linen_wrap',
  },
  {
    id: 'level-07-reed-woven-tiller-wrap',
    levelNumber: 7,
    name: 'Reed-Woven Tiller Wrap',
    category: 'barge_trim',
    description: 'Braided river-reed lashings binding the barge steering beam and stern cleats.',
    primaryColor: '#768B55',
    secondaryColor: '#D9C394',
    accentColor: '#3B4D28',
    motif: 'tiller_braid',
  },
  {
    id: 'level-08-reedglass-canopy-trim',
    levelNumber: 8,
    name: 'Reedglass Canopy Trim',
    category: 'barge_trim',
    description: 'Pressed botanical leaf motif stenciled along the cargo tarp border.',
    primaryColor: '#3F7982',
    secondaryColor: '#789A67',
    accentColor: '#F3EAD3',
    motif: 'botanical_tarp',
  },
  {
    id: 'level-09-seedpod-field-folio',
    levelNumber: 9,
    name: 'Seedpod Study Folio',
    category: 'journal_plate',
    description: 'Wax-sealed seedpod survey band worn on the barge deck and journal folio.',
    primaryColor: '#9C7338',
    secondaryColor: '#667E4D',
    accentColor: '#F3EAD3',
    motif: 'seedpod_seal',
  },
  {
    id: 'level-10-pressed-marsh-marigold-pennant',
    levelNumber: 10,
    name: 'Pressed-Marsh-Marigold Pennant',
    category: 'pennant',
    description: 'Warm marsh-marigold ochre streamer cut for lock-basin approaches.',
    primaryColor: '#C8852B',
    secondaryColor: '#F3DC9B',
    accentColor: '#6E4514',
    motif: 'marigold_bloom',
  },
  {
    id: 'level-11-alder-and-reed-barge-paint',
    levelNumber: 11,
    name: 'Alder-and-Reed Barge Paint',
    category: 'barge_paint',
    description: 'Muted moss and ochre timber stain brushed over the barge hull planks.',
    primaryColor: '#5C6F45',
    secondaryColor: '#B5894A',
    accentColor: '#2B2118',
    motif: 'alder_hull',
  },
  {
    id: 'level-12-riverstone-capstan-finish',
    levelNumber: 12,
    name: 'Riverstone Capstan Finish',
    category: 'capstan_finish',
    description: 'Cool green-slate stone inlay set into every capstan plinth and brass cap.',
    primaryColor: '#567871',
    secondaryColor: '#C7C1AE',
    accentColor: '#293D38',
    motif: 'stone_inlay',
  },
  {
    id: 'level-13-ochre-field-note-pennant',
    levelNumber: 13,
    name: 'Ochre Field-Note Pennant',
    category: 'pennant',
    description: 'Saffron surveyor pennant trimmed with a knotted hemp survey-rope border.',
    primaryColor: '#C2742B',
    secondaryColor: '#EDE0C2',
    accentColor: '#7C4514',
    motif: 'survey_rope',
  },
  {
    id: 'level-14-pressed-silverleaf-journal-stamp',
    levelNumber: 14,
    name: 'Pressed-Silverleaf Stamp',
    category: 'journal_plate',
    description: 'Chalk-pale silverleaf embossing stamped onto the barge stern plaque.',
    primaryColor: '#A9B7A2',
    secondaryColor: '#E8EFE2',
    accentColor: '#3C4D3A',
    motif: 'silverleaf_stamp',
  },
  {
    id: 'level-15-reed-weave-barge-pennant',
    levelNumber: 15,
    name: 'Reed-Weave Barge Pennant',
    category: 'pennant',
    description: 'Herringbone-woven marsh reed pennant flown above the cargo mast.',
    primaryColor: '#69834C',
    secondaryColor: '#D4B97E',
    accentColor: '#314222',
    motif: 'herringbone_weave',
  },
  {
    id: 'level-16-reed-mottle-paint',
    levelNumber: 16,
    name: 'Reed-Mottle Paint',
    category: 'barge_paint',
    description: 'Subdued green and ochre dappled camouflage along the scow sides.',
    primaryColor: '#4E6B47',
    secondaryColor: '#A48C56',
    accentColor: '#2B3A26',
    motif: 'dappled_mottle',
  },
  {
    id: 'level-17-switchback-journal-plate',
    levelNumber: 17,
    name: 'Switchback Journal Plate',
    category: 'journal_plate',
    description: 'Brass-ruled oxbow survey plate mounted to the barge deckhead.',
    primaryColor: '#6E7D63',
    secondaryColor: '#E9DCBE',
    accentColor: '#4A3828',
    motif: 'oxbow_frame',
  },
  {
    id: 'level-18-reed-wrapped-capstan-grip',
    levelNumber: 18,
    name: 'Reed-Wrapped Capstan Grip',
    category: 'capstan_finish',
    description: 'Double-wound split-reed grips fitted around the winch bars.',
    primaryColor: '#7B8A52',
    secondaryColor: '#E2CE9C',
    accentColor: '#3E4826',
    motif: 'split_reed_grip',
  },
  {
    id: 'level-19-pressed-sedge-journal-border',
    levelNumber: 19,
    name: 'Pressed-Sedge Border',
    category: 'journal_plate',
    description: 'Pressed sedge leaf margin trim framing both field notes and barge gunwale.',
    primaryColor: '#4E6D55',
    secondaryColor: '#D6DFC8',
    accentColor: '#273A2B',
    motif: 'sedge_border',
  },
  {
    id: 'level-20-fen-surveyor-compass-pennant',
    levelNumber: 20,
    name: 'Fen Compass Pennant',
    category: 'pennant',
    description: 'Fork-tailed surveyor pennant stamped with an eight-point brass compass.',
    primaryColor: '#3B666F',
    secondaryColor: '#E5CE8B',
    accentColor: '#1E3940',
    motif: 'compass_fork',
  },
  {
    id: 'level-21-limestone-and-reed-rail-stripe',
    levelNumber: 21,
    name: 'Limestone & Reed Rail Stripe',
    category: 'barge_trim',
    description: 'Crisp pale limestone chalk line paired with deep reed-green gunwale trim.',
    primaryColor: '#D8D6C6',
    secondaryColor: '#456D4A',
    accentColor: '#36362E',
    motif: 'limestone_rail',
  },
  {
    id: 'level-22-pressed-reed-pennant',
    levelNumber: 22,
    name: 'Pressed-Reed Pennant',
    category: 'pennant',
    description: 'Tall marsh-plume pennant bearing a pressed reed specimen silhouette.',
    primaryColor: '#5B7C5C',
    secondaryColor: '#EFE4C8',
    accentColor: '#2D452F',
    motif: 'pressed_reed',
  },
  {
    id: 'level-23-reedglass-enamel-capstan-plate',
    levelNumber: 23,
    name: 'Reedglass Enamel Capstan Plate',
    category: 'capstan_finish',
    description: 'Engraved river-teal enamel medallion bolted to the center capstan hub.',
    primaryColor: '#377078',
    secondaryColor: '#D8C082',
    accentColor: '#1B3B40',
    motif: 'hub_medallion',
  },
  {
    id: 'level-24-floodline-barge-trim',
    levelNumber: 24,
    name: 'Floodline Barge Trim',
    category: 'barge_trim',
    description: 'Fine blue-green watermark graduations and reed crest along the waterline.',
    primaryColor: '#3E787C',
    secondaryColor: '#B8CBB9',
    accentColor: '#203E42',
    motif: 'floodline_gauge',
  },
  {
    id: 'level-25-floodgate-canopy-cosmetic',
    levelNumber: 25,
    name: 'Floodgate Expedition Canopy',
    category: 'barge_paint',
    description: 'Timber-ribbed expedition canopy frame and brass floodgate crest over the cargo.',
    primaryColor: '#486E56',
    secondaryColor: '#D4AF5A',
    accentColor: '#263D2F',
    motif: 'floodgate_canopy',
  },
];

export const FIELD_PLATES: FieldPlateItem[] = [
  {
    id: 'plate-05',
    milestoneLevel: 5,
    title: 'Field Plate I · The Siltglass Cut',
    specimen: 'Phragmites & Pale Silt Ripple',
    region: 'Pale Silt Oxbow',
    caption: 'Early reed lean and silt streaks foretell each pulse along the S-bend before the current crests.',
    palette: ['#547B4E', '#BFA97C', '#3B727A'],
  },
  {
    id: 'plate-10',
    milestoneLevel: 10,
    title: 'Field Plate II · The Marigold Lock',
    specimen: 'Caltha palustris (Marsh Marigold)',
    region: 'Lower Fen Lock Approach',
    caption: 'Golden blooms cling to stone lock shoulders where calm eddies allow safe two-station transfers.',
    palette: ['#C8852B', '#4E7D4A', '#D9C7A3'],
  },
  {
    id: 'plate-15',
    milestoneLevel: 15,
    title: 'Field Plate III · The Siltglass Narrows',
    specimen: 'Three-Station Bluff Mooring',
    region: 'Backwater Bluffs',
    caption: 'Wide timber anchors hold above converging rapids; slipping upstream never snaps a secured line.',
    palette: ['#3F7982', '#8B7958', '#4E7D4A'],
  },
  {
    id: 'plate-20',
    milestoneLevel: 20,
    title: 'Field Plate IV · The Fen Survey',
    specimen: 'Gravel-Island Compass & Sedge',
    region: 'Gravel-Island Channel',
    caption: 'Cross-currents trade sides past mid-channel bars, rewarding measured pauses over brute haste.',
    palette: ['#4A6E4D', '#9A7536', '#3B666F'],
  },
  {
    id: 'plate-25',
    milestoneLevel: 25,
    title: 'Field Plate V · Marsh-Orchid & Floodgate',
    specimen: 'Dactylorhiza (Fen Marsh-Orchid)',
    region: 'Brackish Floodgate Delta',
    caption: 'Awarded at the Sluice of Listening Reeds: delicate marsh-orchids thrive beside the calmest estuary eddy.',
    palette: ['#8C4F6B', '#4E7D4A', '#C9A14A'],
  },
];

export const JOURNAL_LEVEL_ENTRIES: JournalLevelEntry[] = [
  {
    levelId: 'level-01',
    levelNumber: 1,
    title: 'Jungle Training',
    region: 'Upper Nursery Bank',
    difficultyLabel: '1/5',
    fieldNote: 'First winch trial along a quiet bank: steady Green pulls, silent Blue holds, and fast Orange bursts.',
    rewardId: null,
    fieldPlateId: null,
  },
  {
    levelId: 'level-02',
    levelNumber: 2,
    title: 'Predator Territory',
    region: 'Briar Crossing',
    difficultyLabel: '1.5/5',
    fieldNote: 'Two bankside stations linked by a rope span; watchful eyes and keen hound ears reward quiet pauses.',
    rewardId: null,
    fieldPlateId: null,
  },
  {
    levelId: 'level-03',
    levelNumber: 3,
    title: 'The Reedmaze Bend',
    region: 'Lower Fen',
    difficultyLabel: '2/5',
    fieldNote: 'A calm inner reed cut sits opposite an exposed outer channel. Three hummock winches ease the S-bend.',
    rewardId: 'level-03-fen-surveyor-pennant',
    fieldPlateId: null,
  },
  {
    levelId: 'level-04',
    levelNumber: 4,
    title: 'The Reedglass Oxbow',
    region: 'Reedglass Marsh',
    difficultyLabel: '2/5',
    fieldNote: 'A gentle lateral drift guides the hull toward soft reeds before turning past the central oxbow post.',
    rewardId: 'level-04-reedglass-enamel-badge',
    fieldPlateId: null,
  },
  {
    levelId: 'level-05',
    levelNumber: 5,
    title: 'The Siltglass Cut',
    region: 'Pale Silt Oxbow',
    difficultyLabel: '2/5',
    fieldNote: 'Darkened riffles and bending reeds preview a single clear surge pulse across three overlapping landings.',
    rewardId: 'level-05-siltglass-rail-trim',
    fieldPlateId: 'plate-05',
  },
  {
    levelId: 'level-06',
    levelNumber: 6,
    title: 'The Sedgeglass Reach',
    region: 'Reed-Island Channel',
    difficultyLabel: '2/5',
    fieldNote: 'A broad central eddy cushions the mid-bend relay so the barge can pause cleanly from either side.',
    rewardId: 'level-06-marsh-surveyor-handle-wrap',
    fieldPlateId: null,
  },
  {
    levelId: 'level-07',
    levelNumber: 7,
    title: 'The Reedglass Reach',
    region: 'Braided Marsh',
    difficultyLabel: '2.25/5',
    fieldNote: 'Sustained mid-bend current tests patience; dry causeways let the crew cool gear before advancing.',
    rewardId: 'level-07-reed-woven-tiller-wrap',
    fieldPlateId: null,
  },
  {
    levelId: 'level-08',
    levelNumber: 8,
    title: 'The Limestone Loop',
    region: 'Limestone Shelf',
    difficultyLabel: '2.5/5',
    fieldNote: 'Sideways shelf currents sweep past a quiet mid-channel eddy flanked by twin limestone winches.',
    rewardId: 'level-08-reedglass-canopy-trim',
    fieldPlateId: null,
  },
  {
    levelId: 'level-09',
    levelNumber: 9,
    title: 'The Seedpod Reach',
    region: 'Limestone & Reeds',
    difficultyLabel: '2.5/5',
    fieldNote: 'Floating seedpods trace the calmer inside shoulder away from the narrowest limestone bend.',
    rewardId: 'level-09-seedpod-field-folio',
    fieldPlateId: null,
  },
  {
    levelId: 'level-10',
    levelNumber: 10,
    title: 'The Marigold Lock',
    region: 'Lower Fen Lock Approach',
    difficultyLabel: '2.75/5',
    fieldNote: 'A sheltered mooring nook sits just short of the stone lock basin, letting crews outwait each pulse.',
    rewardId: 'level-10-pressed-marsh-marigold-pennant',
    fieldPlateId: 'plate-10',
  },
  {
    levelId: 'level-11',
    levelNumber: 11,
    title: 'The Reed-Cut Relay',
    region: 'Alder Oxbow',
    difficultyLabel: '2.75/5',
    fieldNote: 'A wide alder-ringed eddy offers optional staging between two generous relay zones.',
    rewardId: 'level-11-alder-and-reed-barge-paint',
    fieldPlateId: null,
  },
  {
    levelId: 'level-12',
    levelNumber: 12,
    title: 'The Siltglass S-Bend',
    region: 'Floodplain',
    difficultyLabel: '3/5',
    fieldNote: 'Alternating cross-pulses sway along the S-bend while inner coves cradle the hull between stations.',
    rewardId: 'level-12-riverstone-capstan-finish',
    fieldPlateId: null,
  },
  {
    levelId: 'level-13',
    levelNumber: 13,
    title: 'The Saffron Narrows',
    region: 'Limestone Gorge',
    difficultyLabel: '3/5',
    fieldNote: 'Calm limestone flow teaches thermal discipline: short Orange pulls, cooling rests, and Green/Blue shifts.',
    rewardId: 'level-13-ochre-field-note-pennant',
    fieldPlateId: null,
  },
  {
    levelId: 'level-14',
    levelNumber: 14,
    title: 'The Silverleaf Bend',
    region: 'Chalk-Cut Gorge',
    difficultyLabel: '3/5',
    fieldNote: 'Chalk banks reflect darkening water before each surge, giving ample notice to anchor or wait.',
    rewardId: 'level-14-pressed-silverleaf-journal-stamp',
    fieldPlateId: null,
  },
  {
    levelId: 'level-15',
    levelNumber: 15,
    title: 'The Siltglass Narrows',
    region: 'Backwater Bluffs',
    difficultyLabel: '3.25/5',
    fieldNote: 'Dual surges race between bluff piers; any drift back below a relay can still be reeled in smoothly.',
    rewardId: 'level-15-reed-weave-barge-pennant',
    fieldPlateId: 'plate-15',
  },
  {
    levelId: 'level-16',
    levelNumber: 16,
    title: 'The Gravelbar Turn',
    region: 'Reed-Lined River',
    difficultyLabel: '3.25/5',
    fieldNote: 'Gentle lateral push helps line up the turn around a broad gravel spit when timed cleanly.',
    rewardId: 'level-16-reed-mottle-paint',
    fieldPlateId: null,
  },
  {
    levelId: 'level-17',
    levelNumber: 17,
    title: 'The Reedglass Switchback',
    region: 'Oxbow Shelf',
    difficultyLabel: '3.5/5',
    fieldNote: 'A sharp oxbow switchback pairs clear overlap markers with quiet shore paths above the bend.',
    rewardId: 'level-17-switchback-journal-plate',
    fieldPlateId: null,
  },
  {
    levelId: 'level-18',
    levelNumber: 18,
    title: 'The Reedglass Weir',
    region: 'Sheltered Marsh Cut',
    difficultyLabel: '3.5/5',
    fieldNote: 'Through the timber weir, brisk acceleration gives way to long slack intervals suited for crossing.',
    rewardId: 'level-18-reed-wrapped-capstan-grip',
    fieldPlateId: null,
  },
  {
    levelId: 'level-19',
    levelNumber: 19,
    title: 'The Siltglass Reach',
    region: 'Oxbow Below Bluffs',
    difficultyLabel: '3.5/5',
    fieldNote: 'Two exposed surge lanes bracket a broad mid-river eddy where crews switch mode and plan ahead.',
    rewardId: 'level-19-pressed-sedge-journal-border',
    fieldPlateId: null,
  },
  {
    levelId: 'level-20',
    levelNumber: 20,
    title: 'The Fen Survey',
    region: 'Gravel-Island Channel',
    difficultyLabel: '3.5/5',
    fieldNote: 'Alternating surges roll past three broad gravel-island docks; steady pacing outperforms rushing.',
    rewardId: 'level-20-fen-surveyor-compass-pennant',
    fieldPlateId: 'plate-20',
  },
  {
    levelId: 'level-21',
    levelNumber: 21,
    title: 'The Siltglass Narrows',
    region: 'Limestone Oxbow',
    difficultyLabel: '3.75/5',
    fieldNote: 'Strong lateral pulses press toward a shallow spit, always recoverable from the preceding stone pier.',
    rewardId: 'level-21-limestone-and-reed-rail-stripe',
    fieldPlateId: null,
  },
  {
    levelId: 'level-22',
    levelNumber: 22,
    title: 'The Reedglass Reach',
    region: 'Braided Channel',
    difficultyLabel: '3.75/5',
    fieldNote: 'Broad braided currents sweep a central hummock with both sheltered and swift lines open.',
    rewardId: 'level-22-pressed-reed-pennant',
    fieldPlateId: null,
  },
  {
    levelId: 'level-23',
    levelNumber: 23,
    title: 'The Twin Lanes',
    region: 'Reed Delta',
    difficultyLabel: '4/5',
    fieldNote: 'Two long current lanes separated by a full island eddy carry the barge to the outer delta gate.',
    rewardId: 'level-23-reedglass-enamel-capstan-plate',
    fieldPlateId: null,
  },
  {
    levelId: 'level-24',
    levelNumber: 24,
    title: 'The Siltglass Floodline',
    region: 'Old Flood Channel',
    difficultyLabel: '4/5',
    fieldNote: 'Repeating flood pulses sweep the old spillway; resting in the gravel-bar eddy bridges every lull.',
    rewardId: 'level-24-floodline-barge-trim',
    fieldPlateId: null,
  },
  {
    levelId: 'level-25',
    levelNumber: 25,
    title: 'The Sluice of Listening Reeds',
    region: 'Brackish Floodgate Delta',
    difficultyLabel: '4/5',
    fieldNote: 'Final three-winch passage through the tidal sluice gates, uniting surge reading, stealth, and steady heat.',
    rewardId: 'level-25-floodgate-canopy-cosmetic',
    fieldPlateId: 'plate-25',
  },
];

const VALID_COSMETIC_IDS = new Set(COSMETIC_CATALOG.map(c => c.id));
const VALID_PLATE_IDS = new Set(FIELD_PLATES.map(p => p.id));

export function createDefaultJournalSave(): FieldJournalSave {
  return {
    version: 1,
    completedLevelIds: [],
    unlockedCosmeticIds: [],
    unlockedFieldPlateIds: [],
    equippedCosmeticId: null,
    records: {},
  };
}

export function validateAndNormalizeJournalSave(raw: unknown): FieldJournalSave {
  const fallback = createDefaultJournalSave();
  if (!raw || typeof raw !== 'object') {
    return fallback;
  }

  const candidate = raw as Partial<FieldJournalSave>;
  if (candidate.version !== 1) {
    return fallback;
  }

  const completedLevelIds = Array.isArray(candidate.completedLevelIds)
    ? Array.from(
        new Set(
          candidate.completedLevelIds.filter(
            (id): id is string => typeof id === 'string' && /^level-\d{2}$/.test(id)
          )
        )
      ).sort()
    : [];

  const unlockedCosmeticIds = Array.isArray(candidate.unlockedCosmeticIds)
    ? Array.from(
        new Set(
          candidate.unlockedCosmeticIds.filter(
            (id): id is string => typeof id === 'string' && VALID_COSMETIC_IDS.has(id)
          )
        )
      )
    : [];

  const unlockedFieldPlateIds = Array.isArray(candidate.unlockedFieldPlateIds)
    ? Array.from(
        new Set(
          candidate.unlockedFieldPlateIds.filter(
            (id): id is string => typeof id === 'string' && VALID_PLATE_IDS.has(id)
          )
        )
      )
    : [];

  const equippedCosmeticId =
    typeof candidate.equippedCosmeticId === 'string' &&
    unlockedCosmeticIds.includes(candidate.equippedCosmeticId)
      ? candidate.equippedCosmeticId
      : null;

  const records: Record<string, { cleanCrossing?: boolean }> = {};
  if (candidate.records && typeof candidate.records === 'object') {
    for (const [key, val] of Object.entries(candidate.records)) {
      if (/^level-\d{2}$/.test(key) && val && typeof val === 'object') {
        const cleanCrossing = Boolean((val as { cleanCrossing?: unknown }).cleanCrossing);
        if (cleanCrossing) {
          records[key] = { cleanCrossing: true };
        }
      }
    }
  }

  return {
    version: 1,
    completedLevelIds,
    unlockedCosmeticIds,
    unlockedFieldPlateIds,
    equippedCosmeticId,
    records,
  };
}

export function loadJournalSave(storage?: Storage | null): FieldJournalSave {
  const targetStorage =
    storage !== undefined
      ? storage
      : typeof window !== 'undefined'
      ? window.localStorage
      : null;

  if (!targetStorage) {
    return createDefaultJournalSave();
  }

  try {
    const raw = targetStorage.getItem(JOURNAL_STORAGE_KEY);
    if (!raw) return createDefaultJournalSave();
    const parsed = JSON.parse(raw);
    return validateAndNormalizeJournalSave(parsed);
  } catch {
    return createDefaultJournalSave();
  }
}

export function saveJournalSave(
  save: FieldJournalSave,
  storage?: Storage | null
): void {
  const targetStorage =
    storage !== undefined
      ? storage
      : typeof window !== 'undefined'
      ? window.localStorage
      : null;

  if (!targetStorage) return;

  try {
    const normalized = validateAndNormalizeJournalSave(save);
    targetStorage.setItem(JOURNAL_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // Ignore quota or restricted storage errors cleanly
  }
}

export function getCosmeticById(id: string | null): CosmeticItem | null {
  if (!id) return null;
  return COSMETIC_CATALOG.find(item => item.id === id) || null;
}

export function getJournalEntryForLevel(levelNumber: number): JournalLevelEntry | null {
  return JOURNAL_LEVEL_ENTRIES.find(entry => entry.levelNumber === levelNumber) || null;
}

/**
 * Computes the highest sequential campaign level unlocked (1..totalLevels).
 * Level 1 is always unlocked; completing level N unlocks N+1.
 */
export function getHighestUnlockedLevel(
  save: FieldJournalSave,
  totalLevels: number = 25
): number {
  const completedSet = new Set(save.completedLevelIds);
  let frontier = 1;
  for (let lvl = 1; lvl < totalLevels; lvl++) {
    if (completedSet.has(getStableLevelId(lvl))) {
      frontier = lvl + 1;
    } else {
      break;
    }
  }
  return frontier;
}

export function isLevelCompleted(save: FieldJournalSave, levelNumber: number): boolean {
  return save.completedLevelIds.includes(getStableLevelId(levelNumber));
}

export function isLevelUnlocked(
  save: FieldJournalSave,
  levelNumber: number,
  totalLevels: number = 25
): boolean {
  if (levelNumber <= 1) return true;
  if (isLevelCompleted(save, levelNumber)) return true;
  return levelNumber <= getHighestUnlockedLevel(save, totalLevels);
}

/**
 * Records a level completion deterministically and idempotently.
 * Replaying a completed level never duplicates cosmetics or plates, and preserves earlier clean-crossing marks.
 */
export function recordLevelCompletion(
  save: FieldJournalSave,
  levelNumber: number,
  options: { cleanCrossing?: boolean } = {}
): CompletionRewardResult {
  const normalized = validateAndNormalizeJournalSave(save);
  const stableId = getStableLevelId(levelNumber);
  const entry = getJournalEntryForLevel(levelNumber);

  const wasCompleted = normalized.completedLevelIds.includes(stableId);
  const isFirstClear = !wasCompleted;

  const completedSet = new Set(normalized.completedLevelIds);
  completedSet.add(stableId);

  const cosmeticSet = new Set(normalized.unlockedCosmeticIds);
  const plateSet = new Set(normalized.unlockedFieldPlateIds);

  const newlyUnlockedCosmetics: CosmeticItem[] = [];
  const newlyUnlockedPlates: FieldPlateItem[] = [];

  if (entry?.rewardId && !cosmeticSet.has(entry.rewardId)) {
    const cosmetic = COSMETIC_CATALOG.find(c => c.id === entry.rewardId);
    if (cosmetic) {
      cosmeticSet.add(cosmetic.id);
      newlyUnlockedCosmetics.push(cosmetic);
    }
  }

  if (entry?.fieldPlateId && !plateSet.has(entry.fieldPlateId)) {
    const plate = FIELD_PLATES.find(p => p.id === entry.fieldPlateId);
    if (plate) {
      plateSet.add(plate.id);
      newlyUnlockedPlates.push(plate);
    }
  }

  const prevClean = Boolean(normalized.records[stableId]?.cleanCrossing);
  const cleanEarnedNow = Boolean(options.cleanCrossing);
  const nextClean = prevClean || cleanEarnedNow;

  const nextRecords = { ...normalized.records };
  if (nextClean) {
    nextRecords[stableId] = { cleanCrossing: true };
  }

  const nextSave: FieldJournalSave = {
    version: 1,
    completedLevelIds: Array.from(completedSet).sort(),
    unlockedCosmeticIds: Array.from(cosmeticSet),
    unlockedFieldPlateIds: Array.from(plateSet),
    equippedCosmeticId: normalized.equippedCosmeticId,
    records: nextRecords,
  };

  return {
    nextSave,
    isFirstClear,
    newlyUnlockedCosmetics,
    newlyUnlockedPlates,
    cleanCrossingEarned: cleanEarnedNow,
  };
}

export function equipCosmetic(
  save: FieldJournalSave,
  cosmeticId: string | null
): FieldJournalSave {
  const normalized = validateAndNormalizeJournalSave(save);
  if (cosmeticId === null) {
    return {
      ...normalized,
      equippedCosmeticId: null,
    };
  }
  if (!normalized.unlockedCosmeticIds.includes(cosmeticId)) {
    return normalized;
  }
  return {
    ...normalized,
    equippedCosmeticId: cosmeticId,
  };
}
