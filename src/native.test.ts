import { beforeEach, expect, test } from 'vitest';
import { _clearBackStack, pushBack } from './backStack';
import { onNativeBack } from './native';

beforeEach(() => _clearBackStack());

test('Back with nothing listening exits the app', () => {
  let exited = false;
  onNativeBack(() => (exited = true));
  expect(exited).toBe(true);
});

test('Back with a screen listening runs it and does not exit', () => {
  let exited = false;
  let backed = false;
  pushBack(() => (backed = true));
  onNativeBack(() => (exited = true));
  expect(backed).toBe(true);
  expect(exited).toBe(false);
});
