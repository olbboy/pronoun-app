import type { CapacitorConfig } from '@capacitor/cli';

/** Sunlit paper background (`--background` in src/index.css) so launch, web view and app match. */
const PAPER = '#FDFBF6';

const config: CapacitorConfig = {
  appId: 'vn.vanvui.app',
  appName: 'Vần Vui',
  webDir: 'dist',
  backgroundColor: PAPER,
  ios: {
    // The web layer owns safe areas through env(safe-area-inset-*).
    contentInset: 'never',
    backgroundColor: PAPER,
    allowsLinkPreview: false,
    // Keep the phone-style responsive layout on iPad instead of a desktop user agent.
    preferredContentMode: 'mobile',
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: false,
      backgroundColor: PAPER,
      showSpinner: false,
    },
  },
};

export default config;
