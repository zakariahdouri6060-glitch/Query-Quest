import { useCallback, useEffect, useState } from 'react';
import { LEVELS, ISLANDS, type Lang } from './game/levels';

export interface Progress {
  lang: Lang;
  sound: boolean;
  levels: Record<string, number>; // best stars
  quizzes: Record<number, number>; // best score
  xp: number;
  streak: { count: number; last: string };
  tourDone: boolean;
  drafts: Record<string, string>;
}

const KEY = 'query-quest-progress-v1';

const initial = (): Progress => ({
  lang: navigator.language?.startsWith('es') ? 'es' : 'en',
  sound: true,
  levels: {},
  quizzes: {},
  xp: 0,
  streak: { count: 0, last: '' },
  tourDone: false,
  drafts: {},
});

function load(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...initial(), ...JSON.parse(raw) };
  } catch {
    /* fall through */
  }
  return initial();
}

const today = () => new Date().toISOString().slice(0, 10);

export function useProgress() {
  const [p, setP] = useState<Progress>(load);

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

  const reset = useCallback(() => setP({ ...initial(), lang: p.lang, sound: p.sound, tourDone: true }), [p.lang, p.sound]);

  return { p, update, completeLevel, completeQuiz, reset };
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
