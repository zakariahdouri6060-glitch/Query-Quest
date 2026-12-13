import type { DifficultyRules } from '../game/difficulty';
import type { PickupKind } from './stages';

export interface RunState {
  hearts: number;
  maxHearts: number;
  checkpointX: number;
  gems: number;
  invulnerableUntil: number;
}

export type RunEvent =
  | { t: 'hit'; now: number }
  | { t: 'fall'; now: number }
  | { t: 'checkpoint'; x: number }
  | { t: 'pickup'; kind: PickupKind };

const INVULNERABLE_MS = 1200;

export function startRun(rules: DifficultyRules, startX: number): RunState {
  return { hearts: rules.hearts, maxHearts: rules.hearts, checkpointX: startX, gems: 0, invulnerableUntil: 0 };
}

/** Losing the last heart refills them and sends Pip back to the checkpoint. */
function loseHeart(s: RunState, respawn: boolean): { s: RunState; respawn: boolean } {
  const hearts = s.hearts - 1;
  return hearts <= 0 ? { s: { ...s, hearts: s.maxHearts }, respawn: true } : { s: { ...s, hearts }, respawn };
}

export function step(s: RunState, e: RunEvent, rules: DifficultyRules): { s: RunState; respawn: boolean } {
  switch (e.t) {
    case 'hit':
      if (e.now < s.invulnerableUntil) return { s, respawn: false };
      return loseHeart({ ...s, invulnerableUntil: e.now + INVULNERABLE_MS }, false);
    case 'fall':
      return rules.fallDamage ? loseHeart(s, true) : { s, respawn: true };
    case 'checkpoint':
      return { s: { ...s, checkpointX: Math.max(s.checkpointX, e.x) }, respawn: false };
    case 'pickup':
      if (e.kind === 'heart') return { s: { ...s, hearts: Math.min(s.maxHearts, s.hearts + 1) }, respawn: false };
      if (e.kind === 'gem') return { s: { ...s, gems: s.gems + 1 }, respawn: false };
      return { s, respawn: false };
  }
}

/** Grace periods that make jumps forgiving. */
export const COYOTE_MS = 110;
export const JUMP_BUFFER_MS = 130;

/** Jump if the press is recent and Pip was on the ground recently (coyote time + jump buffer). */
export function shouldJump(t: { now: number; lastGroundAt: number; lastJumpPressAt: number }): boolean {
  return t.now - t.lastJumpPressAt <= JUMP_BUFFER_MS && t.now - t.lastGroundAt <= COYOTE_MS;
}
