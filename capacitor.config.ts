import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.lovable.25a01bc86afc4da890c3ec4e5a3a1d67',
  appName: 'vibe-forge-play',
  webDir: 'dist',
  server: {
    url: 'https://25a01bc8-6afc-4da8-90c3-ec4e5a3a1d67.lovableproject.com?forceHideBadge=true',
    cleartext: true
  },
  bundledWebRuntime: false
};

export default config;