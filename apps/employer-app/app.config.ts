import { ExpoConfig, ConfigContext } from 'expo/config';

/**
 * Dynamic Expo Config — Employer App
 *
 * Bundle identifier & app name vary by APP_ENV:
 *   development → com.uberjob.employer.dev   (UberJob Employer [DEV])
 *   staging     → com.uberjob.employer.stg   (UberJob Employer [STG])
 *   production  → com.uberjob.employer       (UberJob Employer)
 */

const APP_ENV = process.env.APP_ENV ?? 'development';

function getBundleId(): string {
  switch (APP_ENV) {
    case 'staging':
      return 'com.uberjob.employer.stg';
    case 'production':
      return 'com.uberjob.employer';
    default:
      return 'com.uberjob.employer.dev';
  }
}

function getAppName(): string {
  switch (APP_ENV) {
    case 'staging':
      return 'UberJob Employer [STG]';
    case 'production':
      return 'UberJob Employer';
    default:
      return 'UberJob Employer [DEV]';
  }
}

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: getAppName(),
  slug: 'uber-job-employer',
  version: '0.1.0',
  runtimeVersion: '0.1.0',
  scheme: 'employer',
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
