import { expect, test } from 'vitest';
import { RULES } from '../game/difficulty';
import { COYOTE_MS, JUMP_BUFFER_MS, shouldJump, startRun, step } from './playerRules';

const easy = RULES.easy;
const normal = RULES.normal;

test('a run starts with the difficulty hearts at the start checkpoint', () => {
  expect(startRun(easy, 1)).toEqual({ hearts: 5, maxHearts: 5, checkpointX: 1, gems: 0, invulnerableUntil: 0 });
  expect(startRun(normal, 1).hearts).toBe(3);
});

test('a hit costs one heart and makes Pip briefly invulnerable', () => {
  const { s, respawn } = step(startRun(normal, 1), { t: 'hit', now: 1000 }, normal);
  expect(s.hearts).toBe(2);
  expect(s.invulnerableUntil).toBe(2200);
  expect(respawn).toBe(false);
});

test('a hit during invulnerability is ignored', () => {
  const a = step(startRun(normal, 1), { t: 'hit', now: 1000 }, normal).s;
  expect(step(a, { t: 'hit', now: 1500 }, normal).s.hearts).toBe(2);
});

test('on easy a fall keeps hearts and respawns', () => {
  const { s, respawn } = step(startRun(easy, 1), { t: 'fall', now: 0 }, easy);
  expect(s.hearts).toBe(5);
  expect(respawn).toBe(true);
});

test('on normal a fall costs a heart and respawns', () => {
  const { s, respawn } = step(startRun(normal, 1), { t: 'fall', now: 0 }, normal);
  expect(s.hearts).toBe(2);
  expect(respawn).toBe(true);
});

test('losing the last heart refills hearts and respawns', () => {
  const one = { ...startRun(normal, 1), hearts: 1 };
  const { s, respawn } = step(one, { t: 'hit', now: 5000 }, normal);
  expect(s.hearts).toBe(3);
  expect(respawn).toBe(true);
});

test('heart pickups never go above the maximum and gems add up', () => {
  const full = startRun(normal, 1);
  expect(step(full, { t: 'pickup', kind: 'heart' }, normal).s.hearts).toBe(3);
  const hurt = { ...full, hearts: 2 };
  expect(step(hurt, { t: 'pickup', kind: 'heart' }, normal).s.hearts).toBe(3);
  expect(step(full, { t: 'pickup', kind: 'gem' }, normal).s.gems).toBe(1);
});

test('checkpoints only move forward', () => {
  const at20 = step(startRun(normal, 1), { t: 'checkpoint', x: 20 }, normal).s;
  expect(step(at20, { t: 'checkpoint', x: 10 }, normal).s.checkpointX).toBe(20);
});

test('a jump pressed shortly after leaving the ground still counts (coyote time)', () => {
  expect(shouldJump({ now: 1000, lastGroundAt: 1000 - COYOTE_MS + 10, lastJumpPressAt: 1000 })).toBe(true);
  expect(shouldJump({ now: 1000, lastGroundAt: 1000 - COYOTE_MS - 10, lastJumpPressAt: 1000 })).toBe(false);
});

test('a jump pressed just before landing fires on landing (jump buffer)', () => {
  expect(shouldJump({ now: 1000, lastGroundAt: 1000, lastJumpPressAt: 1000 - JUMP_BUFFER_MS + 10 })).toBe(true);
  expect(shouldJump({ now: 1000, lastGroundAt: 1000, lastJumpPressAt: 1000 - JUMP_BUFFER_MS - 10 })).toBe(false);
});
