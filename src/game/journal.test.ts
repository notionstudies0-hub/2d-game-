import test from 'node:test';
import assert from 'node:assert/strict';
import {
  JOURNAL_STORAGE_KEY,
  COSMETIC_CATALOG,
  FIELD_PLATES,
  JOURNAL_LEVEL_ENTRIES,
  getStableLevelId,
  createDefaultJournalSave,
  validateAndNormalizeJournalSave,
  loadJournalSave,
  saveJournalSave,
  getHighestUnlockedLevel,
  isLevelCompleted,
  isLevelUnlocked,
  recordLevelCompletion,
  equipCosmetic,
} from './journal';

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
  };
}

test('Field Journal catalog covers 25 levels, 23 cosmetics, and 5 milestone plates', () => {
  assert.equal(JOURNAL_LEVEL_ENTRIES.length, 25);
  assert.equal(COSMETIC_CATALOG.length, 23);
  assert.equal(FIELD_PLATES.length, 5);

  const cosmeticIds = new Set(COSMETIC_CATALOG.map(c => c.id));
  assert.equal(cosmeticIds.size, 23, 'All cosmetic IDs must be unique');

  const plateLevels = FIELD_PLATES.map(p => p.milestoneLevel);
  assert.deepEqual(plateLevels, [5, 10, 15, 20, 25]);
});

test('Schema validation resets invalid versions and filters bogus or unowned IDs', () => {
  const defaultSave = createDefaultJournalSave();
  assert.equal(defaultSave.version, 1);
  assert.deepEqual(defaultSave.completedLevelIds, []);

  // Wrong schema version falls back safely
  const wrongVersion = validateAndNormalizeJournalSave({
    version: 99,
    completedLevelIds: ['level-03'],
  });
  assert.deepEqual(wrongVersion, defaultSave);

  // Unknown IDs and unowned equipped cosmetic are stripped cleanly
  const sanitized = validateAndNormalizeJournalSave({
    version: 1,
    completedLevelIds: ['level-03', 'level-03', 'bad-id'],
    unlockedCosmeticIds: ['level-03-fen-surveyor-pennant', 'fake-cosmetic'],
    unlockedFieldPlateIds: ['plate-05', 'plate-99'],
    equippedCosmeticId: 'level-04-reedglass-enamel-badge', // not unlocked!
    records: {
      'level-03': { cleanCrossing: true },
      'level-04': { cleanCrossing: false },
    },
  });

  assert.deepEqual(sanitized.completedLevelIds, ['level-03']);
  assert.deepEqual(sanitized.unlockedCosmeticIds, ['level-03-fen-surveyor-pennant']);
  assert.deepEqual(sanitized.unlockedFieldPlateIds, ['plate-05']);
  assert.equal(sanitized.equippedCosmeticId, null);
  assert.deepEqual(sanitized.records, { 'level-03': { cleanCrossing: true } });
});

test('localStorage save/load roundtrips cleanly and recovers from corrupt JSON', () => {
  const storage = createMemoryStorage();

  // Corrupt JSON falls back to default
  storage.setItem(JOURNAL_STORAGE_KEY, '{not valid json');
  const recovered = loadJournalSave(storage);
  assert.deepEqual(recovered, createDefaultJournalSave());

  // Valid completion persists across reload
  const cleared = recordLevelCompletion(recovered, 5, { cleanCrossing: true }).nextSave;
  const equipped = equipCosmetic(cleared, 'level-05-siltglass-rail-trim');
  saveJournalSave(equipped, storage);

  const reloaded = loadJournalSave(storage);
  assert.deepEqual(reloaded.completedLevelIds, ['level-05']);
  assert.deepEqual(reloaded.unlockedCosmeticIds, ['level-05-siltglass-rail-trim']);
  assert.deepEqual(reloaded.unlockedFieldPlateIds, ['plate-05']);
  assert.equal(reloaded.equippedCosmeticId, 'level-05-siltglass-rail-trim');
  assert.equal(reloaded.records['level-05']?.cleanCrossing, true);
});

test('First-clear reward unlocking and replay idempotence across all 25 levels', () => {
  let save = createDefaultJournalSave();

  // Completing levels 1 & 2 grants progression without extra cosmetics
  const r1 = recordLevelCompletion(save, 1, { cleanCrossing: false });
  assert.equal(r1.isFirstClear, true);
  assert.equal(r1.newlyUnlockedCosmetics.length, 0);
  assert.equal(r1.newlyUnlockedPlates.length, 0);
  save = r1.nextSave;
  assert.equal(getHighestUnlockedLevel(save, 25), 2);
  assert.equal(isLevelUnlocked(save, 2, 25), true);
  assert.equal(isLevelUnlocked(save, 3, 25), false);

  // Clean crossing is optional and never gates progression even when damage was taken
  const r2 = recordLevelCompletion(save, 2, { cleanCrossing: false });
  save = r2.nextSave;
  assert.equal(getHighestUnlockedLevel(save, 25), 3);

  // Completing Level 3 unlocks Fen Surveyor Pennant exactly once
  const r3 = recordLevelCompletion(save, 3, { cleanCrossing: true });
  assert.equal(r3.isFirstClear, true);
  assert.equal(r3.newlyUnlockedCosmetics.length, 1);
  assert.equal(r3.newlyUnlockedCosmetics[0].id, 'level-03-fen-surveyor-pennant');
  save = r3.nextSave;

  // Replaying Level 3 (even with damage) does NOT grant duplicate reward and preserves cleanCrossing
  const r3Replay = recordLevelCompletion(save, 3, { cleanCrossing: false });
  assert.equal(r3Replay.isFirstClear, false);
  assert.equal(r3Replay.newlyUnlockedCosmetics.length, 0);
  assert.equal(r3Replay.newlyUnlockedPlates.length, 0);
  save = r3Replay.nextSave;
  assert.equal(save.unlockedCosmeticIds.length, 1);
  assert.equal(save.records['level-03']?.cleanCrossing, true);

  // Complete remaining levels 4..25 in sequence
  for (let lvl = 4; lvl <= 25; lvl++) {
    const res = recordLevelCompletion(save, lvl, { cleanCrossing: lvl % 2 === 0 });
    assert.equal(res.isFirstClear, true);
    assert.equal(res.newlyUnlockedCosmetics.length, 1, `Level ${lvl} should unlock 1 cosmetic`);
    if ([5, 10, 15, 20, 25].includes(lvl)) {
      assert.equal(res.newlyUnlockedPlates.length, 1, `Milestone Level ${lvl} should unlock 1 plate`);
    } else {
      assert.equal(res.newlyUnlockedPlates.length, 0);
    }
    save = res.nextSave;
  }

  assert.equal(save.completedLevelIds.length, 25);
  assert.equal(save.unlockedCosmeticIds.length, 23);
  assert.equal(save.unlockedFieldPlateIds.length, 5);
  assert.ok(save.unlockedCosmeticIds.includes('level-25-floodgate-canopy-cosmetic'));
  assert.ok(save.unlockedFieldPlateIds.includes('plate-25'));
  assert.equal(isLevelCompleted(save, 25), true);
  assert.equal(getStableLevelId(25), 'level-25');

  // Replaying Level 25 grants zero duplicate unlocks
  const finaleReplay = recordLevelCompletion(save, 25, { cleanCrossing: true });
  assert.equal(finaleReplay.isFirstClear, false);
  assert.equal(finaleReplay.newlyUnlockedCosmetics.length, 0);
  assert.equal(finaleReplay.newlyUnlockedPlates.length, 0);
  assert.equal(finaleReplay.nextSave.unlockedCosmeticIds.length, 23);
  assert.equal(finaleReplay.nextSave.unlockedFieldPlateIds.length, 5);
});

test('equipCosmetic refuses locked items and equips/unequips unlocked items', () => {
  let save = createDefaultJournalSave();
  // Attempt to equip locked cosmetic
  save = equipCosmetic(save, 'level-03-fen-surveyor-pennant');
  assert.equal(save.equippedCosmeticId, null);

  // Unlock Level 3 cosmetic, then equip and unequip
  save = recordLevelCompletion(save, 3).nextSave;
  save = equipCosmetic(save, 'level-03-fen-surveyor-pennant');
  assert.equal(save.equippedCosmeticId, 'level-03-fen-surveyor-pennant');

  save = equipCosmetic(save, null);
  assert.equal(save.equippedCosmeticId, null);
});
