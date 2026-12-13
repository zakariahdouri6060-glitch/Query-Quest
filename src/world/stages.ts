import { LEVELS } from '../game/levels';
import { effectFor, type Effect } from './effects';
import { MAX_GAP_TILES } from './physics';

export interface Platform {
  x: number;
  y: number;
  w: number;
}

export type Blocker =
  | { type: 'ghost-platforms'; platforms: Platform[] }
  | { type: 'gap'; x: number; w: number }
  | { type: 'ledge'; x: number; h: number }
  | { type: 'enemy-wall'; x: number; count: number }
  | { type: 'gate'; x: number };

export type EnemyKind = 'ghost' | 'bug' | 'slime';
export type PickupKind = 'gem' | 'heart' | 'star';

/** A side-scrolling stage. Units are tiles; heights/y are tiles above the bottom of the world. */
export interface StageDef {
  id: string;
  island: number;
  width: number;
  ground: { x: number; w: number; h: number }[];
  platforms: Platform[];
  enemies: { kind: EnemyKind; x: number; y: number; range: number }[];
  pickups: { kind: PickupKind; x: number; y: number }[];
  checkpoints: number[];
  terminals: { levelId: string; x: number; effect: Effect; blocker: Blocker }[];
  exitX: number;
}

const ENEMY_BY_ISLAND: EnemyKind[] = ['bug', 'ghost', 'slime', 'bug', 'ghost', 'slime'];
const MIN_H = 2;
const MAX_H = 7;

/** Deterministic PRNG (mulberry32) seeded from a string. */
function rng(seed: string) {
  let a = 0;
  for (const c of seed) a = (Math.imul(a ^ c.charCodeAt(0), 2654435761) + 1) | 0;
  return {
    next() {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    int(lo: number, hi: number) {
      return lo + Math.floor(this.next() * (hi - lo + 1));
    },
  };
}

/** Split n items into ceil(n/3) groups as evenly as possible, bigger groups first. */
export function splitLands(n: number): number[] {
  const k = Math.ceil(n / 3);
  return Array.from({ length: k }, (_, i) => Math.floor(n / k) + (i < n % k ? 1 : 0));
}

export function stagesFor(island: number): StageDef[] {
  const levels = LEVELS.filter((l) => l.island === island);
  let start = 0;
  return splitLands(levels.length).map((size, i) => {
    const ids = levels.slice(start, start + size).map((l) => l.id);
    start += size;
    return buildStage(island, i + 1, ids);
  });
}

function buildStage(island: number, n: number, levelIds: string[]): StageDef {
  const id = `${island}-${n}`;
  const r = rng(id);
  const s: StageDef = { id, island, width: 0, ground: [], platforms: [], enemies: [], pickups: [], checkpoints: [], terminals: [], exitX: 0 };
  let x = 0;
  let h = 2;
  const addGround = (w: number) => {
    s.ground.push({ x, w, h });
    x += w;
  };

  addGround(8);
  s.checkpoints.push(1);

  levelIds.forEach((levelId, ti) => {
    // Run section: segments with up to two small gaps, enemies and gems.
    const target = x + r.int(14, 20);
    let gaps = 0;
    while (x < target) {
      if (gaps < 2 && s.ground.length && r.next() < 0.45) {
        x += r.int(2, MAX_GAP_TILES);
        gaps++;
      }
      h = Math.min(MAX_H, Math.max(MIN_H, h + r.int(-1, 1)));
      const w = r.int(4, 7);
      if (w >= 5 && r.next() < 0.6) s.enemies.push({ kind: ENEMY_BY_ISLAND[island], x: x + 2, y: h, range: w - 3 });
      for (let g = 0; g < r.int(1, 2); g++) s.pickups.push({ kind: 'gem', x: x + 1 + g, y: h + 2 });
      addGround(w);
    }
    if (ti === 1) s.pickups.push({ kind: 'heart', x: x - 2, y: h + 3 });

    // Terminal pad: checkpoint, then the terminal.
    const padX = x;
    addGround(6);
    s.checkpoints.push(padX + 1);
    const level = LEVELS.find((l) => l.id === levelId)!;
    const effect = effectFor(level);
    const tx = padX + 3;

    // Blocker section that cannot be passed until the terminal is solved.
    const bx = x;
    let blocker: Blocker;
    switch (effect) {
      case 'reveal':
        blocker = { type: 'ghost-platforms', platforms: [{ x: bx + 1, y: h, w: 2 }, { x: bx + 4, y: h + 1, w: 1 }] };
        x += 6;
        break;
      case 'bridge':
        blocker = { type: 'gap', x: bx, w: 5 };
        x += 5;
        break;
      case 'raise':
        blocker = { type: 'ledge', x: bx, h: 4 };
        h = Math.min(MAX_H + 2, h + 4);
        break;
      case 'clear':
        blocker = { type: 'enemy-wall', x: bx + 2, count: 3 };
        break;
      case 'gate':
        blocker = { type: 'gate', x: bx + 2 };
        break;
    }
    addGround(effect === 'clear' ? 6 : effect === 'gate' ? 4 : 5);
    s.terminals.push({ levelId, x: tx, effect, blocker });
  });

  // Final run-out and the exit.
  addGround(8);
  s.pickups.push({ kind: 'star', x: x - 6, y: h + 3 });
  s.exitX = x - 3;
  s.width = x;
  return s;
}
