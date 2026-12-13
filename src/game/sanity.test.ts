import { expect, test } from 'vitest';
import { LEVELS } from './levels';

test('the game ships 34 levels', () => {
  expect(LEVELS.length).toBe(34);
});
