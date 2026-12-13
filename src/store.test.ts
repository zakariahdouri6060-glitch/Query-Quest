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
