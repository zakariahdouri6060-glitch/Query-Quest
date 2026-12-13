import { expect, test } from 'vitest';
import { createBus, type ToReact } from './bus';

test('emit reaches every handler of that type and only that type', () => {
  const bus = createBus();
  const got: string[] = [];
  bus.on('terminal', (e) => got.push(`a:${e.levelId}`));
  bus.on('terminal', (e) => got.push(`b:${e.levelId}`));
  bus.on('exit', () => got.push('exit'));
  bus.emit({ t: 'terminal', levelId: 's1' });
  expect(got).toEqual(['a:s1', 'b:s1']);
});

test('off removes a handler', () => {
  const bus = createBus();
  const got: ToReact[] = [];
  const h = (e: ToReact) => got.push(e);
  bus.on('exit', h);
  bus.off('exit', h);
  bus.emit({ t: 'exit' });
  expect(got).toEqual([]);
});

test('emitting with no handlers does not throw', () => {
  expect(() => createBus().emit({ t: 'pause', paused: true })).not.toThrow();
});
