import { describe, test, expect, beforeEach } from 'vitest';
import { usePlayerProfileStore } from '../features/player/playerProfileStore';

function resetStore() {
  usePlayerProfileStore.setState({
    id: 'test-id',
    name: 'Speler',
    totalXp: 0,
    level: 1,
    quizzesCompleted: 0,
    _hasHydrated: true,
  });
}

describe('playerProfileStore - awardXp', () => {
  beforeEach(resetStore);

  test('awarding XP increases totalXp', () => {
    usePlayerProfileStore.getState().awardXp(50);
    expect(usePlayerProfileStore.getState().totalXp).toBe(50);
  });

  test('awarding XP increments quizzesCompleted', () => {
    usePlayerProfileStore.getState().awardXp(10);
    expect(usePlayerProfileStore.getState().quizzesCompleted).toBe(1);
  });

  test('multiple awards accumulate correctly', () => {
    usePlayerProfileStore.getState().awardXp(100);
    usePlayerProfileStore.getState().awardXp(200);
    expect(usePlayerProfileStore.getState().totalXp).toBe(300);
    expect(usePlayerProfileStore.getState().quizzesCompleted).toBe(2);
  });

  test('no level-up below threshold returns didLevelUp false', () => {
    // xpForLevel(2) = 400; gain 399 should NOT level up from 1
    const result = usePlayerProfileStore.getState().awardXp(399);
    expect(result.didLevelUp).toBe(false);
    expect(usePlayerProfileStore.getState().level).toBe(1);
  });

  test('reaching exact level threshold returns didLevelUp true', () => {
    // xpForLevel(2) = 400; award exactly 400 to reach level 2
    const result = usePlayerProfileStore.getState().awardXp(400);
    expect(result.didLevelUp).toBe(true);
    expect(usePlayerProfileStore.getState().level).toBe(2);
  });

  test('overshooting a level threshold still reports level-up', () => {
    const result = usePlayerProfileStore.getState().awardXp(500);
    expect(result.didLevelUp).toBe(true);
    expect(usePlayerProfileStore.getState().level).toBe(2);
  });

  test('level stays consistent with totalXp after multiple awards', () => {
    usePlayerProfileStore.getState().awardXp(200);
    usePlayerProfileStore.getState().awardXp(200);
    // totalXp = 400 → level 2
    expect(usePlayerProfileStore.getState().level).toBe(2);
  });
});

describe('playerProfileStore - setName', () => {
  beforeEach(resetStore);

  test('setName updates the name', () => {
    usePlayerProfileStore.getState().setName('Leon');
    expect(usePlayerProfileStore.getState().name).toBe('Leon');
  });
});
