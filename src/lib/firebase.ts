import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getMessaging, getToken, onMessage } from 'firebase/messaging';
import { validateFirebaseEnv } from './env-validator';

// Validate environment variables
const envVars = validateFirebaseEnv();

// Firebase configuration for authentication (hello-firebase)
const authFirebaseConfig = {
  apiKey: "AIzaSyBseKUyHqxoGFZDsL_iRP8oZG_Hv5YbFRA",
  authDomain: "hello-firebase-e1c7b.firebaseapp.com",
  projectId: "hello-firebase-e1c7b",
  storageBucket: "hello-firebase-e1c7b.firebasestorage.app",
  messagingSenderId: "360059463253",
  appId: "1:360059463253:web:78590b880fcfab4fc896dc",
  measurementId: "G-2638NWN2Q7"
};

// Firebase configuration for notifications (hal-ai)
const notificationFirebaseConfig = {
  apiKey: "AIzaSyD7u_6TWovErLpT3VABAKxsnumHDOQFRFo",
  authDomain: "hal-ai-30790.firebaseapp.com",
  projectId: "hal-ai-30790",
  storageBucket: "hal-ai-30790.firebasestorage.app",
  messagingSenderId: "304585171966",
  appId: "1:304585171966:web:d76e99af6786c81bce16af",
  measurementId: "G-CHSQNSS1DB"
};

// Initialize Firebase apps
const authApp = initializeApp(authFirebaseConfig, 'auth');
const notificationApp = initializeApp(notificationFirebaseConfig, 'notification');
console.log('Firebase apps initialized');

// Initialize Firebase services
export const auth = getAuth(authApp);
export const messaging = getMessaging(notificationApp);

// Request notification permission and get FCM token
export const requestNotificationPermission = async () => {
  try {
    console.log('Requesting notification permission...');
    const permission = await Notification.requestPermission();
    console.log('Notification permission:', permission);
    
    if (permission === 'granted') {
      console.log('Getting FCM token with VAPID key:', envVars.vapidKey);
      const token = await getToken(messaging, {
        vapidKey: envVars.vapidKey
      });
      console.log('Got FCM token from hal-ai project:', token);
      return token;
    }
    console.log('Notification permission not granted');
    return null;
  } catch (error) {
    console.error('Error getting notification permission:', error);
    console.error('Error details:', error.message);
    return null;
  }
};

// Handle foreground messages
export const onMessageListener = () => {
  return new Promise((resolve) => {
    onMessage(messaging, (payload) => {
      resolve(payload);
    });
  });
};

export default { authApp, notificationApp };