export type Difficulty = 'easy' | 'normal' | 'hard';
export type TrapMode = 'warn' | 'on' | 'fatal';

export interface DifficultyRules {
  hearts: number;
  enemySpeed: number;
  fallDamage: boolean;
  hintSteps: 1 | 3;
  hintGemCost: number;
  timerSec: number | null;
  trapMode: TrapMode;
}

export const RULES: Record<Difficulty, DifficultyRules> = {
  easy: { hearts: 5, enemySpeed: 0.6, fallDamage: false, hintSteps: 3, hintGemCost: 0, timerSec: null, trapMode: 'warn' },
  normal: { hearts: 3, enemySpeed: 1, fallDamage: true, hintSteps: 3, hintGemCost: 5, timerSec: null, trapMode: 'on' },
  hard: { hearts: 3, enemySpeed: 1.4, fallDamage: true, hintSteps: 1, hintGemCost: 0, timerSec: 180, trapMode: 'fatal' },
};

export const DIFFICULTIES: Difficulty[] = ['easy', 'normal', 'hard'];

export const TIME_BONUS_XP = 15;

/** Hard-mode terminal timer: beating it earns a bonus; running out never locks the terminal. */
export function timerOutcome(elapsedSec: number, timerSec: number | null): { bonus: boolean; locked: false } {
  return { bonus: timerSec !== null && elapsedSec < timerSec, locked: false };
}
