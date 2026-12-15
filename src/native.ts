import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { StatusBar } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';
import { handleBack } from './backStack';

export const isNativeApp = () => Capacitor.isNativePlatform();

/** Android Back: let the open modal / screen handle it; with nothing to go back to, leave the app. */
export function onNativeBack(exit: () => void): void {
  if (!handleBack()) exit();
}

/** Phone-app setup; does nothing on the website. */
export async function initNative(): Promise<void> {
  if (!isNativeApp()) return;
  App.addListener('backButton', () => onNativeBack(() => App.exitApp()));
  await StatusBar.hide().catch(() => {});
  // Let the first frame paint before revealing it.
  requestAnimationFrame(() => SplashScreen.hide());
}
