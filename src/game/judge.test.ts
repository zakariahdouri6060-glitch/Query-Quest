import { beforeAll, expect, test } from 'vitest';
import { SqlEngine } from './engine';
import { judge } from './judge';
import { LEVELS } from './levels';

const engine = new SqlEngine();
beforeAll(async () => {
  await engine.load();
});

const s1 = LEVELS.find((l) => l.id === 's1')!;
const DELETE_ON_READ_ONLY = 'DELETE FROM oficinas;';
const TYPO = 'SELECT cuota FROM empleados;';

test('by default a read-only violation is a trap', () => {
  expect(judge(engine, s1, DELETE_ON_READ_ONLY, 'en', s1.tables).status).toBe('trap');
});

test("trapMode 'warn' keeps the trap as a warning and does not stop the query", () => {
  const v = judge(engine, s1, DELETE_ON_READ_ONLY, 'en', s1.tables, { trapMode: 'warn' });
  expect(v.status).not.toBe('trap');
  expect(v.trap?.code).toBe('READ_ONLY_VIOLATION');
});

test("by default a soft warning (deductHp false) is not a trap", () => {
  expect(judge(engine, s1, TYPO, 'en', s1.tables).status).not.toBe('trap');
});

test("trapMode 'fatal' turns a soft warning into a trap", () => {
  const v = judge(engine, s1, TYPO, 'en', s1.tables, { trapMode: 'fatal' });
  expect(v.status).toBe('trap');
  expect(v.trap?.code).toBe('COUTA_TYPO');
});

test("every level's solution still passes under 'fatal'", () => {
  for (const l of LEVELS) expect(judge(engine, l, l.solution, 'en', l.tables, { trapMode: 'fatal' }).status, l.id).toBe('pass');
});
