import type { Difficulty } from './difficulty';
import type { L, Level } from './levels';

/** Normal and Hard (and Practice before a difficulty is picked) start every level with an empty editor. */
export const isBlank = (d: Difficulty | null): boolean => d !== 'easy';

export const starterFor = (level: Level, blank: boolean): string => (blank ? '' : level.starter);

export const goalFor = (level: Level, blank: boolean): L => (blank && level.blank?.goal) || level.goal;

export const hintsFor = (level: Level, blank: boolean): [L, L] => (blank && level.blank?.hints) || level.hints;
