import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from 'vitest';
import { ASSETS, PROPS_BY_ISLAND } from './assets';

const root = path.resolve(__dirname, '../../public/assets/game');

test('every ASSETS path exists on disk', () => {
  const paths = [...Object.values(ASSETS.images), ...Object.values(ASSETS.anims).flatMap((a) => a.frames)];
  const missing = paths.filter((p) => !fs.existsSync(path.join(root, p)));
  expect(missing).toEqual([]);
});

test('every island has at least one prop key that exists in ASSETS', () => {
  for (let i = 0; i < 6; i++) {
    expect(PROPS_BY_ISLAND[i].length).toBeGreaterThan(0);
    for (const k of PROPS_BY_ISLAND[i]) expect(ASSETS.images[k]).toBeDefined();
  }
});
