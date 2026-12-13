import { describe, expect, test } from 'vitest';
import { LEVELS } from '../game/levels';
import { effectFor, firstKeyword } from './effects';
import { stagesFor, type StageDef } from './stages';
import { GRAVITY, JUMP_V, MAX_GAP_TILES, MAX_STEP_TILES, RUN_V, TILE } from './physics';
import { COYOTE_MS } from './playerRules';

const byId = (id: string) => LEVELS.find((l) => l.id === id)!;
const all = () => [0, 1, 2, 3, 4, 5].flatMap(stagesFor);

describe('effectFor', () => {
  test('first keyword skips whitespace and -- comments', () => {
    expect(firstKeyword('  -- note\n\n  select 1')).toBe('SELECT');
    expect(firstKeyword('CREATE OR REPLACE VIEW v AS SELECT 1')).toBe('CREATE OR');
    expect(firstKeyword('CREATE TABLE t AS SELECT 1')).toBe('CREATE TABLE');
  });

  test('real levels map to the spec effects', () => {
    expect(effectFor(byId('s1'))).toBe('reveal');
    expect(effectFor(byId('m14'))).toBe('raise');
    expect(effectFor(byId('m17'))).toBe('clear');
    expect(effectFor(byId('m18'))).toBe('clear');
    expect(effectFor(byId('m18r'))).toBe('bridge');
    expect(effectFor(byId('m13'))).toBe('bridge');
    expect(effectFor(byId('m25'))).toBe('gate');
    expect(effectFor(byId('m26'))).toBe('gate');
    expect(effectFor(byId('m28'))).toBe('gate');
  });

  test('every SELECT-solution level reveals', () => {
    for (const l of LEVELS) if (firstKeyword(l.solution) === 'SELECT') expect(effectFor(l)).toBe('reveal');
  });
});

describe('stagesFor', () => {
  test('there are 14 stages and every level is in exactly one terminal, in order', () => {
    const stages = all();
    expect(stages.length).toBe(14);
    expect(stages.flatMap((s) => s.terminals.map((t) => t.levelId))).toEqual(LEVELS.map((l) => l.id));
  });

  test('islands split into 2,3,2,3,2,2 lands with ids from 1', () => {
    expect([0, 1, 2, 3, 4, 5].map((i) => stagesFor(i).length)).toEqual([2, 3, 2, 3, 2, 2]);
    expect(stagesFor(1).map((s) => s.id)).toEqual(['1-1', '1-2', '1-3']);
  });

  test('stages are deterministic', () => {
    expect(stagesFor(3)).toEqual(stagesFor(3));
  });

  test('each terminal carries its level effect and a matching blocker', () => {
    const want = { reveal: 'ghost-platforms', bridge: 'gap', raise: 'ledge', clear: 'enemy-wall', gate: 'gate' } as const;
    for (const s of all())
      for (const t of s.terminals) {
        expect(t.effect).toBe(effectFor(byId(t.levelId)));
        expect(t.blocker.type).toBe(want[t.effect]);
      }
  });

  test('outside blocker sections, gaps and steps are jumpable and no enemy stands in a gap', () => {
    for (const s of all()) checkReachable(s);
  });

  test('checkpoints sit before each terminal and the exit is at the end', () => {
    for (const s of all()) {
      for (const t of s.terminals) expect(s.checkpoints.some((c) => c < t.x && t.x - c <= 4)).toBe(true);
      expect(s.exitX).toBeLessThan(s.width);
      expect(s.exitX).toBeGreaterThan(Math.max(...s.terminals.map((t) => t.x)));
    }
  });
});

test('physics: the jump clears the largest step and gap with margin', () => {
  expect((JUMP_V * JUMP_V) / (2 * GRAVITY)).toBeGreaterThanOrEqual(MAX_STEP_TILES * TILE + 8);
  expect((RUN_V * 2 * JUMP_V) / GRAVITY).toBeGreaterThanOrEqual(MAX_GAP_TILES * TILE + 24);
});

/** Ground runs are sorted; a gap between runs (outside blocker spans) must be ≤ MAX_GAP_TILES and steps ≤ MAX_STEP_TILES. */
function checkReachable(s: StageDef) {
  const spans = s.terminals.map((t) => blockerSpan(t.blocker));
  const inBlocker = (a: number, b: number) => spans.some(([x0, x1]) => a >= x0 && b <= x1);
  const ground = [...s.ground].sort((a, b) => a.x - b.x);
  for (let i = 1; i < ground.length; i++) {
    const prev = ground[i - 1];
    const cur = ground[i];
    const gapFrom = prev.x + prev.w;
    if (inBlocker(gapFrom, cur.x)) continue;
    expect(cur.x - gapFrom, `${s.id} gap at ${gapFrom}`).toBeLessThanOrEqual(MAX_GAP_TILES);
    expect(cur.h - prev.h, `${s.id} step at ${cur.x}`).toBeLessThanOrEqual(MAX_STEP_TILES);
  }
  for (const e of s.enemies) {
    const onGround = ground.some((g) => e.x >= g.x && e.x < g.x + g.w);
    expect(onGround, `${s.id} enemy at ${e.x} is over a gap`).toBe(true);
  }
}

function blockerSpan(b: StageDef['terminals'][number]['blocker']): [number, number] {
  switch (b.type) {
    case 'ghost-platforms':
      return [Math.min(...b.platforms.map((p) => p.x)) - 1, Math.max(...b.platforms.map((p) => p.x + p.w)) + 1];
    case 'gap':
      return [b.x, b.x + b.w];
    case 'ledge':
      return [b.x - 2, b.x + 2];
    case 'enemy-wall':
      return [b.x, b.x + b.count];
    case 'gate':
      return [b.x, b.x + 1];
  }
}

describe('blockers cannot be skipped', () => {
  // Longest same-height jump: full airtime at run speed, plus the coyote window
  // spent running off the edge, plus Pip's body width (only an overlap is needed).
  const BODY_W = 26;
  const reachPx = RUN_V * (COYOTE_MS / 1000 + (2 * JUMP_V) / GRAVITY) + BODY_W;
  const jumpHeightPx = (JUMP_V * JUMP_V) / (2 * GRAVITY);
  const MARGIN = 24;

  test('gap and ghost-platform blockers are wider than Pip can jump', () => {
    for (const s of all()) {
      for (const t of s.terminals) {
        const b = t.blocker;
        if (b.type !== 'gap' && b.type !== 'ghost-platforms') continue;
        const start = b.type === 'gap' ? b.x : b.platforms[0].x - 1;
        const far = s.ground.find((g) => g.x > start)!;
        expect((far.x - start) * TILE, `${s.id} ${t.levelId}`).toBeGreaterThan(reachPx + MARGIN);
      }
    }
  });

  test('ledge blockers are taller than Pip can jump', () => {
    for (const s of all()) {
      for (const t of s.terminals) {
        if (t.blocker.type !== 'ledge') continue;
        const bx = t.blocker.x;
        const below = s.ground.find((g) => g.x + g.w === bx)!;
        const above = s.ground.find((g) => g.x === bx)!;
        expect((above.h - below.h) * TILE, `${s.id} ${t.levelId}`).toBeGreaterThan(jumpHeightPx + MARGIN);
      }
    }
  });
});
