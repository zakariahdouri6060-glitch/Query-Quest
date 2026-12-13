import { expect, test } from 'vitest';
import { PNG } from 'pngjs';
import { despill } from './clean-assets';

type RGBA = [number, number, number, number];

function make(size: number, at: (x: number, y: number) => RGBA): PNG {
  const png = new PNG({ width: size, height: size });
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const [r, g, b, a] = at(x, y);
      png.data[i] = r;
      png.data[i + 1] = g;
      png.data[i + 2] = b;
      png.data[i + 3] = a;
    }
  return png;
}

const get = (png: PNG, x: number, y: number): RGBA => {
  const i = (y * png.width + x) * 4;
  return [png.data[i], png.data[i + 1], png.data[i + 2], png.data[i + 3]];
};

const pinkness = ([r, g, b]: RGBA) => Math.min(r, b) - g;

test('despill removes edge magenta and keeps an interior lilac', () => {
  const lilac: RGBA = [200, 160, 240, 255];
  const png = make(5, (x, y) => {
    if (x === 0 || y === 0 || x === 4 || y === 4) return [0, 0, 0, 0];
    if (x === 2 && y === 2) return lilac;
    return [255, 0, 255, 255];
  });
  const out = despill(png);
  for (let y = 1; y < 4; y++)
    for (let x = 1; x < 4; x++) {
      if (x === 2 && y === 2) continue;
      const px = get(out, x, y);
      expect(px[3] === 0 || pinkness(px) <= 40).toBe(true);
    }
  expect(get(out, 2, 2)).toEqual(lilac);
});

test('despill leaves a coral edge pixel unchanged', () => {
  const coral: RGBA = [255, 107, 91, 255];
  const png = make(3, (x, y) => (x === 1 && y === 1 ? coral : [0, 0, 0, 0]));
  expect(get(despill(png), 1, 1)).toEqual(coral);
});

test('despill treats pixels beside an opaque magenta band as edge pixels', () => {
  // 9x9: transparent border, then a 3-px opaque magenta band, then a pinkish rim, then yellow.
  const png = make(11, (x, y) => {
    const d = Math.min(x, y, 10 - x, 10 - y);
    if (d === 0) return [0, 0, 0, 0];
    if (d <= 3) return [255, 0, 255, 255];
    if (d === 4) return [251, 86, 206, 255];
    return [250, 220, 90, 255];
  });
  const out = despill(png);
  const rim = get(out, 4, 5);
  expect(rim[3] === 0 || pinkness(rim) <= 40).toBe(true);
  expect(get(out, 5, 5)).toEqual([250, 220, 90, 255]);
});

test('despill softens a semi-transparent pink glow at the edge', () => {
  const png = make(4, (x, y) => (x === 0 ? [0, 0, 0, 0] : x === 1 ? [240, 90, 230, 200] : [250, 220, 90, 255]));
  const px = get(despill(png), 1, 1);
  expect(px[3] === 0 || pinkness(px) <= 40).toBe(true);
  expect(get(despill(png), 3, 1)).toEqual([250, 220, 90, 255]);
});
