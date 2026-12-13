import Phaser from 'phaser';
import type { StageDef } from './stages';
import { TILE, WORLD_H_TILES } from './physics';

/** Colours per island, matching ISLANDS[i].color in spirit. */
interface Palette {
  sky: [string, string];
  layers: [string, string, string];
  top: string;
  body: string;
  liquid: string;
  shape: 'dunes' | 'islets' | 'trees' | 'cones' | 'stalactites' | 'peaks';
}

export const PALETTES: Palette[] = [
  { sky: ['#7FD3F7', '#D9F4FF'], layers: ['#BFE8F5', '#9ED9C9', '#6CC3A0'], top: '#F7E1A0', body: '#E2B872', liquid: '#2FB7D6', shape: 'dunes' },
  { sky: ['#9BE3E0', '#E8FBF8'], layers: ['#B9EDE6', '#7FD6C6', '#3FAF9A'], top: '#7ED957', body: '#8A6A4A', liquid: '#1FB5A8', shape: 'islets' },
  { sky: ['#8FD18F', '#E3F7D9'], layers: ['#9FD69B', '#5FB56A', '#2F8A47'], top: '#58C46B', body: '#6B4E2E', liquid: '#3E7D5A', shape: 'trees' },
  { sky: ['#3B1F2B', '#FF9A6B'], layers: ['#6B3A3A', '#4A2A2A', '#2A1A1A'], top: '#6A5656', body: '#3A2C2C', liquid: '#FF6B5B', shape: 'cones' },
  { sky: ['#1C1733', '#3B2F66'], layers: ['#3A3170', '#2C2557', '#1E1940'], top: '#8E7CF0', body: '#352C5E', liquid: '#4B3C9A', shape: 'stalactites' },
  { sky: ['#7FB2EA', '#EAF3FF'], layers: ['#C9DBF2', '#A6C0E3', '#6F93C6'], top: '#F4F8FF', body: '#8CA3BF', liquid: '#9FD3F0', shape: 'peaks' },
];

const hex = (c: string) => Phaser.Display.Color.HexStringToColor(c).color;
const NAVY = hex('#1E2A4A');

/** Pixel y of the top of something `h` tiles above the bottom of the world. */
export const topY = (h: number) => (WORLD_H_TILES - h) * TILE;

/** Sky gradient fixed to the camera, plus three silhouette layers that scroll slower than the world. */
export function drawParallax(scene: Phaser.Scene, island: number, worldW: number) {
  const pal = PALETTES[island];
  const { width, height } = scene.scale;
  const sky = scene.add.graphics().setScrollFactor(0).setDepth(-100);
  sky.fillGradientStyle(hex(pal.sky[0]), hex(pal.sky[0]), hex(pal.sky[1]), hex(pal.sky[1]), 1);
  sky.fillRect(0, 0, width, height);

  const worldH = WORLD_H_TILES * TILE;
  [0.2, 0.45, 0.7].forEach((f, i) => {
    const g = scene.add.graphics().setScrollFactor(f, 1).setDepth(-90 + i);
    g.fillStyle(hex(pal.layers[i]), 1);
    const span = worldW * f + width + 200;
    const base = worldH - TILE * (5 - i) - 40;
    const step = 220 - i * 40;
    let n = 0;
    for (let x = -100; x < span; x += step) {
      const s = 0.7 + ((n++ * 37) % 10) / 20; // deterministic size variation
      drawShape(g, pal.shape, x, base, step * s, (140 - i * 25) * s, i, hex(pal.layers[i]));
    }
    g.fillRect(-100, base, span + 200, worldH);
  });
}

function drawShape(g: Phaser.GameObjects.Graphics, shape: Palette['shape'], x: number, base: number, w: number, h: number, layer: number, color: number) {
  switch (shape) {
    case 'dunes':
    case 'islets':
      g.fillEllipse(x + w / 2, base, w * 1.4, h * (shape === 'islets' ? 0.8 : 1.1));
      break;
    case 'trees':
      g.fillRect(x + w / 2 - 6, base - h * 0.6, 12, h * 0.6);
      g.fillCircle(x + w / 2, base - h * 0.75, h * 0.42);
      g.fillCircle(x + w / 2 - h * 0.3, base - h * 0.55, h * 0.3);
      g.fillCircle(x + w / 2 + h * 0.3, base - h * 0.55, h * 0.3);
      break;
    case 'cones':
    case 'peaks':
      g.fillTriangle(x, base, x + w / 2, base - h * 1.3, x + w, base);
      if (shape === 'peaks') {
        g.fillStyle(0xffffff, 0.85);
        g.fillTriangle(x + w * 0.35, base - h * 0.9, x + w / 2, base - h * 1.3, x + w * 0.65, base - h * 0.9);
        g.fillStyle(color, 1);
      }
      break;
    case 'stalactites':
      g.fillTriangle(x, 0, x + w / 4, h * (1.2 - layer * 0.2), x + w / 2, 0);
      g.fillTriangle(x + w / 3, base, x + w / 2, base - h * 0.8, x + (w * 2) / 3, base);
      break;
  }
}

/** Water/lava along the bottom, then rounded ground blocks with a lighter top band. */
export function drawGround(scene: Phaser.Scene, stage: StageDef) {
  const pal = PALETTES[stage.island];
  const worldH = WORLD_H_TILES * TILE;
  const liquid = scene.add.graphics().setDepth(-10);
  liquid.fillStyle(hex(pal.liquid), 0.9);
  liquid.fillRect(-200, worldH - TILE * 0.6, stage.width * TILE + 400, TILE * 2);

  const g = scene.add.graphics().setDepth(-5);
  for (const b of stage.ground) drawBlock(g, b.x * TILE, topY(b.h), b.w * TILE, worldH - topY(b.h) + TILE, pal);
  return g;
}

export function drawBlock(g: Phaser.GameObjects.Graphics, x: number, y: number, w: number, h: number, pal: Palette, alpha = 1) {
  g.fillStyle(hex(pal.body), alpha);
  g.fillRoundedRect(x, y, w, h, 10);
  g.fillStyle(hex(pal.top), alpha);
  g.fillRoundedRect(x, y, w, Math.min(18, h), { tl: 10, tr: 10, bl: 4, br: 4 });
  g.lineStyle(3, NAVY, alpha);
  g.strokeRoundedRect(x, y, w, h, 10);
}

/** A ghostly see-through platform (reveal blocker). */
export function drawGhost(scene: Phaser.Scene, x: number, y: number, w: number) {
  const g = scene.add.graphics().setDepth(-4);
  g.fillStyle(hex('#7FE0D6'), 0.6);
  g.fillRoundedRect(0, 0, w, TILE * 0.5, 8);
  g.lineStyle(2, hex('#1FB5A8'), 1);
  for (let gx = TILE / 2; gx < w; gx += TILE / 2) g.lineBetween(gx, 0, gx, TILE * 0.5);
  g.strokeRoundedRect(0, 0, w, TILE * 0.5, 8);
  g.setPosition(x, y);
  return g;
}
