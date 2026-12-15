import { useCallback, useEffect, useState } from 'react';
import { LEVELS, ISLANDS, QUIZZES, type Lang } from './game/levels';
import type { Difficulty } from './game/difficulty';
import { splitLands } from './world/stages';

export interface Progress {
  lang: Lang;
  sound: boolean;
  levels: Record<string, number>; // best stars
  quizzes: Record<number, number>; // best score
  xp: number;
  streak: { count: number; last: string };
  tourDone: boolean;
  drafts: Record<string, string>;
  difficulty: Difficulty | null;
  gems: number;
  stages: Record<string, StageProgress>;
}

export interface StageProgress {
  solved: string[];
  cleared: boolean;
}

const KEY = 'query-quest-progress-v1';

const initial = (): Progress => ({
  difficulty: null,
  gems: 0,
  stages: {},
  lang: navigator.language?.startsWith('es') ? 'es' : 'en',
  sound: true,
  levels: {},
  quizzes: {},
  xp: 0,
  streak: { count: 0, last: '' },
  tourDone: false,
  drafts: {},
});

/** Parse a saved progress string; missing fields get defaults, broken saves start fresh. */
export function load(raw: string | null): Progress {
  try {
    if (raw) return { ...initial(), ...JSON.parse(raw) };
  } catch {
    /* fall through */
  }
  return initial();
}

/** A fresh save for replaying everything; keeps language, sound and the finished tour. */
export const resetProgress = (p: Progress): Progress => ({ ...initial(), lang: p.lang, sound: p.sound, tourDone: true });

const loadSaved = () => load(localStorage.getItem(KEY));

/** Spend gems; null when there are not enough. */
export function spend(p: Progress, n: number): Progress | null {
  return p.gems < n ? null : { ...p, gems: p.gems - n };
}

const stageOf = (p: Progress, id: string): StageProgress => p.stages[id] ?? { solved: [], cleared: false };

export function withTerminal(p: Progress, stageId: string, levelId: string): Progress {
  const s = stageOf(p, stageId);
  if (s.solved.includes(levelId)) return p;
  return { ...p, stages: { ...p.stages, [stageId]: { ...s, solved: [...s.solved, levelId] } } };
}

export function withStageCleared(p: Progress, stageId: string): Progress {
  return { ...p, stages: { ...p.stages, [stageId]: { ...stageOf(p, stageId), cleared: true } } };
}

const today = () => new Date().toISOString().slice(0, 10);

export function useProgress() {
  const [p, setP] = useState<Progress>(loadSaved);

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(p));
  }, [p]);

  const update = useCallback((fn: (p: Progress) => Progress) => setP((prev) => fn(prev)), []);

  /** Record a solved level; returns XP gained. */
  const completeLevel = useCallback((id: string, stars: number): number => {
    const before = p.levels[id] ?? 0;
    const gained = before === 0 ? 20 + stars * 10 : Math.max(0, stars - before) * 10;
    setP((prev) => {
      const d = today();
      const y = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      const streak =
        prev.streak.last === d ? prev.streak : { count: prev.streak.last === y ? prev.streak.count + 1 : 1, last: d };
      return { ...prev, levels: { ...prev.levels, [id]: Math.max(prev.levels[id] ?? 0, stars) }, xp: prev.xp + gained, streak };
    });
    return gained;
  }, [p.levels]);

  const completeQuiz = useCallback((island: number, score: number) => {
    setP((prev) => {
      const before = prev.quizzes[island] ?? 0;
      return { ...prev, quizzes: { ...prev.quizzes, [island]: Math.max(before, score) }, xp: prev.xp + Math.max(0, score - before) * 15 };
    });
  }, []);

  const reset = useCallback(() => setP(resetProgress), []);

  const setDifficulty = useCallback((difficulty: Difficulty) => setP((prev) => ({ ...prev, difficulty })), []);
  const addGems = useCallback((n: number) => setP((prev) => ({ ...prev, gems: prev.gems + n })), []);
  /** Spend gems if there are enough; returns whether it happened. */
  const spendGems = useCallback(
    (n: number): boolean => {
      const next = spend(p, n);
      if (!next) return false;
      setP((prev) => spend(prev, n) ?? prev);
      return true;
    },
    [p],
  );
  const markTerminal = useCallback((stageId: string, levelId: string) => setP((prev) => withTerminal(prev, stageId, levelId)), []);
  const clearStage = useCallback((stageId: string) => setP((prev) => withStageCleared(prev, stageId)), []);

  return { p, update, completeLevel, completeQuiz, reset, setDifficulty, addGems, spendGems, markTerminal, clearStage };
}

export function isUnlocked(p: Progress, index: number) {
  return index === 0 || (p.levels[LEVELS[index - 1].id] ?? 0) > 0;
}

export function nextLevelIndex(p: Progress) {
  const i = LEVELS.findIndex((l) => !(p.levels[l.id] > 0));
  return i === -1 ? LEVELS.length - 1 : i;
}

export function islandDone(p: Progress, island: number) {
  return LEVELS.filter((l) => l.island === island).every((l) => (p.levels[l.id] ?? 0) > 0);
}

export function rankIndex(p: Progress) {
  if (LEVELS.every((l) => p.levels[l.id] > 0)) return ISLANDS.length;
  return ISLANDS.filter((i) => islandDone(p, i.id)).length;
}

/** Stage ids of an island, in order (`0-1`, `0-2`, …). */
export function stageIdsOf(island: number): string[] {
  const n = splitLands(LEVELS.filter((l) => l.island === island).length).length;
  return Array.from({ length: n }, (_, i) => `${island}-${i + 1}`);
}

export const islandCleared = (p: Progress, island: number) => stageIdsOf(island).every((id) => p.stages[id]?.cleared);

/** Not every island has a boss quiz (the beach has none). */
export const hasBossQuiz = (island: number) => (QUIZZES[island]?.length ?? 0) > 0;

/** Lands cleared, and the boss quiz done when the island has one. */
export const islandComplete = (p: Progress, island: number) => islandCleared(p, island) && (!hasBossQuiz(island) || (p.quizzes[island] ?? 0) > 0);

/** An island opens once the island before it is complete. */
export function islandUnlocked(p: Progress, island: number): boolean {
  return island === 0 || islandComplete(p, island - 1);
}

/** Index of the first land not yet cleared (the last land when all are). */
export function firstOpenStage(p: Progress, island: number): number {
  const ids = stageIdsOf(island);
  const i = ids.findIndex((id) => !p.stages[id]?.cleared);
  return i === -1 ? ids.length - 1 : i;
}
