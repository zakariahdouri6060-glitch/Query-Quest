import { describe, expect, test } from 'vitest';
import { LEVELS, type Level } from './levels';
import { goalFor, hintsFor, isBlank, starterFor } from './blankMode';

const byId = (id: string) => LEVELS.find((l) => l.id === id)!;

test('isBlank: only Easy keeps the starter query', () => {
  expect(isBlank('easy')).toBe(false);
  expect(isBlank('normal')).toBe(true);
  expect(isBlank('hard')).toBe(true);
  expect(isBlank(null)).toBe(true);
});

test('starterFor empties the editor in blank mode', () => {
  const s1 = byId('s1');
  expect(starterFor(s1, true)).toBe('');
  expect(starterFor(s1, false)).toBe(s1.starter);
});

test('goalFor and hintsFor use blank overrides only in blank mode', () => {
  const s1 = byId('s1');
  expect(goalFor(s1, false)).toBe(s1.goal);
  expect(hintsFor(s1, false)).toBe(s1.hints);
  expect(goalFor(s1, true)).toBe(s1.blank!.goal);
  expect(hintsFor(s1, true)).toBe(s1.blank!.hints);
  const m18 = byId('m18');
  expect(hintsFor(m18, true)[1]).toEqual(m18.hints[1]);
});

describe('no level talks about a pre-written query in blank mode', () => {
  // Phrases that only make sense when part of the query is already in the editor.
  const STARTER_TALK =
    /already written|starter|already correct|ya está escrita|código inicial|ya es correcta|the (ON|WHERE|SELECT|SET) line|línea del|only the \w+ is missing|solo falta|the slow query|consulta lenta|add an? \w+ line|añade una línea|column list|lista de columnas|one word|una palabra|the (comment|placeholder|blank)|\/\*/i;
  const texts = (l: Level) => [goalFor(l, true), ...hintsFor(l, true)].flatMap((x) => [x.en, x.es]);
  test.each(LEVELS.map((l) => [l.id, l] as const))('%s', (_id, l) => {
    for (const t of texts(l)) expect(t).not.toMatch(STARTER_TALK);
  });
});
