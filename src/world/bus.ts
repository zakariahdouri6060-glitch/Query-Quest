import type { RunState } from './playerRules';

/** Events the game sends to React. */
export type ToReact = { t: 'ready' } | { t: 'terminal'; levelId: string } | { t: 'run'; state: RunState } | { t: 'exit' };

/** Events React sends to the game. */
export type ToGame =
  | { t: 'solved'; levelId: string }
  | { t: 'pause'; paused: boolean }
  | { t: 'input'; left: boolean; right: boolean; jump: boolean; use: boolean };

type Any = ToReact | ToGame;
type Of<T extends Any['t']> = Extract<Any, { t: T }>;
type Handler<T extends Any['t']> = (e: Of<T>) => void;

export interface Bus {
  on<T extends Any['t']>(t: T, h: Handler<T>): void;
  off<T extends Any['t']>(t: T, h: Handler<T>): void;
  emit(e: Any): void;
}

export function createBus(): Bus {
  const handlers = new Map<string, Set<(e: Any) => void>>();
  return {
    on(t, h) {
      if (!handlers.has(t)) handlers.set(t, new Set());
      handlers.get(t)!.add(h as (e: Any) => void);
    },
    off(t, h) {
      handlers.get(t)?.delete(h as (e: Any) => void);
    },
    emit(e) {
      for (const h of [...(handlers.get(e.t) ?? [])]) h(e);
    },
  };
}
