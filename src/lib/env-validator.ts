/**
 * Environment Variables Validator
 * Validates that all required Firebase environment variables are present
 */

interface FirebaseEnvVars {
  vapidKey: string;
}

export function validateFirebaseEnv(): FirebaseEnvVars {
  const vapidKey = import.meta.env.VITE_FIREBASE_VAPID_KEY;

  if (!vapidKey) {
    throw new Error(
      'Missing required Firebase VAPID key environment variable.\n' +
      'Please check your .env file and ensure VITE_FIREBASE_VAPID_KEY is set.'
    );
  }

  return { vapidKey };
}

export function getAppConfig() {
  return {
    name: import.meta.env.VITE_APP_NAME || 'HAL Chatbox',
    version: import.meta.env.VITE_APP_VERSION || '1.0.0',
    devMode: import.meta.env.VITE_DEV_MODE === 'true',
    enableLogging: import.meta.env.VITE_ENABLE_LOGGING === 'true',
    apiBaseUrl: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'
  };
} 