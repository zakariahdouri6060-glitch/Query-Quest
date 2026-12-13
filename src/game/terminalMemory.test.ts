import { describe, expect, test } from 'vitest';
import { openVisit, withHints } from './terminalMemory';

describe('terminal memory', () => {
  test('a first visit starts with no hints and the current time', () => {
    const [mem, visit] = openVisit({}, 'm1', 1000);
    expect(visit).toEqual({ hints: 0, startedAt: 1000 });
    expect(mem.m1).toEqual(visit);
  });

  test('reopening keeps bought hints and the original start time', () => {
    let [mem] = openVisit({}, 'm1', 1000);
    mem = withHints(mem, 'm1', 2);
    const [, again] = openVisit(mem, 'm1', 9000);
    expect(again).toEqual({ hints: 2, startedAt: 1000 });
  });

  test('levels are remembered separately', () => {
    let [mem] = openVisit({}, 'm1', 1000);
    mem = withHints(mem, 'm1', 3);
    const [, other] = openVisit(mem, 'm2', 5000);
    expect(other).toEqual({ hints: 0, startedAt: 5000 });
  });

  test('hints never go down', () => {
    let [mem] = openVisit({}, 'm1', 1000);
    mem = withHints(mem, 'm1', 2);
    mem = withHints(mem, 'm1', 1);
    expect(mem.m1.hints).toBe(2);
  });
});
