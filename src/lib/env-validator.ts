/**
 * Environment Variables Validator
 * Validates that all required Firebase environment variables are present
 */

interface FirebaseEnvVars {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
  measurementId: string;
  vapidKey: string;
}

export function validateFirebaseEnv(): FirebaseEnvVars {
  const requiredVars = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
    measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
    vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY
  };

  const missingVars = Object.entries(requiredVars)
    .filter(([key, value]) => !value)
    .map(([key]) => key);

  if (missingVars.length > 0) {
    throw new Error(
      `Missing required Firebase environment variables: ${missingVars.join(', ')}\n` +
      'Please check your .env file and ensure all required variables are set.'
    );
  }

  return requiredVars;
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