import { ExpoConfig, ConfigContext } from 'expo/config';

/**
 * Dynamic Expo Config — Worker App
 *
 * Bundle identifier & app name vary by APP_ENV:
 *   development → com.uberjob.worker.dev   (UberJob Worker [DEV])
 *   staging     → com.uberjob.worker.stg   (UberJob Worker [STG])
 *   production  → com.uberjob.worker       (UberJob Worker)
 */

const APP_ENV = process.env.APP_ENV ?? 'development';

function getBundleId(): string {
  switch (APP_ENV) {
    case 'staging':
      return 'com.uberjob.worker.stg';
    case 'production':
      return 'com.uberjob.worker';
    default:
      return 'com.uberjob.worker.dev';
  }
}

function getAppName(): string {
  switch (APP_ENV) {
    case 'staging':
      return 'UberJob Worker [STG]';
    case 'production':
      return 'UberJob Worker';
    default:
      return 'UberJob Worker [DEV]';
  }
}

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: getAppName(),
  slug: 'uber-job-worker',
  version: '0.1.0',
  runtimeVersion: '0.1.0',
  scheme: 'worker',
  platforms: ['ios', 'android', 'web'],
  web: {
    bundler: 'metro',
  },
  ios: {
    bundleIdentifier: getBundleId(),
    supportsTablet: false,
    buildNumber: process.env.BUILD_NUMBER ?? '1',
    infoPlist: {
      // No protected API permissions required.
      // Add NSCameraUsageDescription etc. here if features are added.
    },
  },
  android: {
    package: getBundleId(),
    versionCode: parseInt(process.env.VERSION_CODE ?? '1', 10),
    adaptiveIcon: {
      backgroundColor: '#ffffff',
    },
    permissions: [],
  },
  plugins: ['expo-router', 'expo-secure-store', 'expo-notifications', '@sentry/react-native/expo'],
  extra: {
    appEnv: APP_ENV,
    privacyPolicyUrl: 'https://uberjob.dev/privacy',
    termsOfServiceUrl: 'https://uberjob.dev/terms',
    supportUrl: 'https://uberjob.dev/support',
    eas: {
      projectId: process.env.EAS_PROJECT_ID ?? '',
    },
  },
});
