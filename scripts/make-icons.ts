/**
 * Builds the app icon + splash sources and the web-app icons from the hi-res Pip.
 * Run: npx tsx scripts/make-icons.ts
 *   assets/icon.png, assets/icon-foreground.png, assets/icon-background.png,
 *   assets/splash.png, assets/splash-dark.png  → used by @capacitor/assets for Android
 *   public/pwa-192.png, pwa-512.png, pwa-maskable-512.png, apple-touch-icon.png → web app
 */
import { mkdirSync } from 'node:fs';
import sharp from 'sharp';

const PIP = 'public/assets/game/pip-hires/pip-hires-01-front.png';
const SAND = '#fff6de';

/** Square canvas of `size` with Pip centered at `scale` of the canvas height. */
async function pipOn(size: number, scale: number, background: string | null, out: string) {
  const pip = await sharp(PIP).resize({ height: Math.round(size * scale), kernel: 'lanczos3' }).png().toBuffer();
  const meta = await sharp(pip).metadata();
  await sharp({
    create: { width: size, height: size, channels: 4, background: background ?? { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite([{ input: pip, left: Math.round((size - meta.width!) / 2), top: Math.round((size - meta.height!) / 2) }])
    .png()
    .toFile(out);
}

mkdirSync('assets', { recursive: true });
await pipOn(1024, 0.78, SAND, 'assets/icon.png');
// Adaptive icon: Android crops to the middle ~66%, so Pip stays small on the foreground layer.
await pipOn(1024, 0.5, null, 'assets/icon-foreground.png');
await sharp({ create: { width: 1024, height: 1024, channels: 4, background: SAND } }).png().toFile('assets/icon-background.png');
await pipOn(2732, 0.3, SAND, 'assets/splash.png');
await pipOn(2732, 0.3, SAND, 'assets/splash-dark.png');

await pipOn(192, 0.78, SAND, 'public/pwa-192.png');
await pipOn(512, 0.78, SAND, 'public/pwa-512.png');
await pipOn(512, 0.55, SAND, 'public/pwa-maskable-512.png');
await pipOn(180, 0.78, SAND, 'public/apple-touch-icon.png');
console.log('icons written');
