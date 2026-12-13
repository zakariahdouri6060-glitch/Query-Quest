import { beforeAll, expect, test } from 'vitest';

beforeAll(() => {
  // store.ts reads navigator.language for the default language.
  if (!('navigator' in globalThis)) Object.defineProperty(globalThis, 'navigator', { value: { language: 'en-US' } });
});

test('an old save without the new fields loads with defaults', async () => {
  const { load } = await import('./store');
  const p = load('{"xp":50}');
  expect(p.difficulty).toBeNull();
  expect(p.gems).toBe(0);
  expect(p.stages).toEqual({});
  expect(p.xp).toBe(50);
});

test('a broken save falls back to a fresh one', async () => {
  const { load } = await import('./store');
  expect(load('{not json').xp).toBe(0);
});

test('spend returns null and changes nothing when there are not enough gems', async () => {
  const { load, spend } = await import('./store');
  const p = { ...load(null), gems: 3 };
  expect(spend(p, 5)).toBeNull();
  expect(spend(p, 2)?.gems).toBe(1);
});

test('markTerminal records a solved level once per stage', async () => {
  const { load, withTerminal } = await import('./store');
  const p1 = withTerminal(load(null), '0-1', 's1');
  const p2 = withTerminal(p1, '0-1', 's1');
  expect(p2.stages['0-1']).toEqual({ solved: ['s1'], cleared: false });
});

test('island 0 is always unlocked; island 1 needs both beach lands cleared and the beach quiz done', async () => {
  const { load, islandUnlocked, withStageCleared } = await import('./store');
  const fresh = load(null);
  expect(islandUnlocked(fresh, 0)).toBe(true);
  expect(islandUnlocked(fresh, 1)).toBe(false);
  const lands = withStageCleared(withStageCleared(fresh, '0-1'), '0-2');
  expect(islandUnlocked(lands, 1)).toBe(false);
  expect(islandUnlocked({ ...lands, quizzes: { 0: 3 } }, 1)).toBe(true);
  expect(islandUnlocked({ ...withStageCleared(fresh, '0-1'), quizzes: { 0: 3 } }, 1)).toBe(false);
});

test('firstOpenStage returns the first land not yet cleared, or the last one', async () => {
  const { load, firstOpenStage, withStageCleared } = await import('./store');
  expect(firstOpenStage(load(null), 1)).toBe(0);
  expect(firstOpenStage(withStageCleared(load(null), '1-1'), 1)).toBe(1);
  const all = ['1-1', '1-2', '1-3'].reduce((p, id) => withStageCleared(p, id), load(null));
  expect(firstOpenStage(all, 1)).toBe(2);
});
