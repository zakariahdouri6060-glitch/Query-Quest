import { expect, test } from 'vitest';
import { RULES, TIME_BONUS_XP, timerOutcome } from './difficulty';

test('easy rules match the spec', () => {
  expect(RULES.easy).toEqual({ hearts: 5, enemySpeed: 0.6, fallDamage: false, hintSteps: 3, hintGemCost: 0, timerSec: null, trapMode: 'warn' });
});

test('normal rules match the spec', () => {
  expect(RULES.normal).toEqual({ hearts: 3, enemySpeed: 1, fallDamage: true, hintSteps: 3, hintGemCost: 5, timerSec: null, trapMode: 'on' });
});

test('hard rules match the spec', () => {
  expect(RULES.hard).toEqual({ hearts: 3, enemySpeed: 1.4, fallDamage: true, hintSteps: 1, hintGemCost: 0, timerSec: 180, trapMode: 'fatal' });
});


test('running out of time never locks the terminal, it only loses the bonus', () => {
  expect(timerOutcome(200, 180)).toEqual({ bonus: false, locked: false });
});

test('solving before the timer ends earns the time bonus', () => {
  expect(timerOutcome(100, 180)).toEqual({ bonus: true, locked: false });
  expect(TIME_BONUS_XP).toBe(15);
});

test('with no timer there is no bonus', () => {
  expect(timerOutcome(5, null)).toEqual({ bonus: false, locked: false });
});
