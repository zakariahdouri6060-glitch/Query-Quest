import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.zakariahdouri.queryquest',
  appName: 'Query Quest',
  webDir: 'dist',
  android: {
    backgroundColor: '#fff6de',
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: false,
      backgroundColor: '#fff6de',
      showSpinner: false,
    },
  },
};

export default config;
