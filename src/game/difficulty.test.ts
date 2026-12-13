import { expect, test } from 'vitest';
import { RULES } from './difficulty';

test('easy rules match the spec', () => {
  expect(RULES.easy).toEqual({ hearts: 5, enemySpeed: 0.6, fallDamage: false, hintSteps: 3, hintGemCost: 0, timerSec: null, trapMode: 'warn' });
});

test('normal rules match the spec', () => {
  expect(RULES.normal).toEqual({ hearts: 3, enemySpeed: 1, fallDamage: true, hintSteps: 3, hintGemCost: 5, timerSec: null, trapMode: 'on' });
});

test('hard rules match the spec', () => {
  expect(RULES.hard).toEqual({ hearts: 3, enemySpeed: 1.4, fallDamage: true, hintSteps: 1, hintGemCost: 0, timerSec: 180, trapMode: 'fatal' });
});
