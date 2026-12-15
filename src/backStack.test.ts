import { beforeEach, expect, test } from 'vitest';
import { handleBack, pushBack, _clearBackStack } from './backStack';

beforeEach(() => _clearBackStack());

test('handleBack returns false when nothing is listening', () => {
  expect(handleBack()).toBe(false);
});

test('the newest handler runs first, and only it', () => {
  const calls: string[] = [];
  pushBack(() => calls.push('screen'));
  pushBack(() => calls.push('modal'));
  expect(handleBack()).toBe(true);
  expect(calls).toEqual(['modal']);
});

test('removing a handler falls back to the previous one', () => {
  const calls: string[] = [];
  pushBack(() => calls.push('screen'));
  const remove = pushBack(() => calls.push('modal'));
  remove();
  handleBack();
  expect(calls).toEqual(['screen']);
});

test('removing twice is harmless and keeps other handlers', () => {
  const calls: string[] = [];
  pushBack(() => calls.push('a'));
  const removeB = pushBack(() => calls.push('b'));
  removeB();
  removeB();
  expect(handleBack()).toBe(true);
  expect(calls).toEqual(['a']);
});
