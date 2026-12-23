import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  // معرّف التطبيق في المتاجر: لا يمكن تغييره بعد أول نشر
  appId: 'com.fos7a.kids',
  appName: 'فسحة',
  webDir: 'out',
  backgroundColor: '#FFF4D9',
  plugins: {
    SplashScreen: { launchAutoHide: true, launchShowDuration: 3000, backgroundColor: '#FFB703' },
    // أيقونات شريط الحالة داكنة لأن خلفية التطبيق فاتحة
    SystemBars: { style: 'LIGHT', initialViewportFitValueHint: 'cover' },
  },
}

export default config
