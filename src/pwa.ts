import { registerSW } from 'virtual:pwa-register';

/** Cache the game for offline play and make the website installable. */
export function registerPwa() {
  if ('serviceWorker' in navigator) registerSW({ immediate: true });
}
