// Firebase messaging service worker
importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-messaging-compat.js');

// Firebase configuration
// Note: Service workers can't access environment variables directly
// You'll need to replace these values with your actual Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyD7u_6TWovErLpT3VABAKxsnumHDOQFRFo",
  authDomain: "hal-ai-30790.firebaseapp.com",
  projectId: "hal-ai-30790",
  storageBucket: "hal-ai-30790.firebasestorage.app",
  messagingSenderId: "304585171966",
  appId: "1:304585171966:web:d76e99af6786c81bce16af",
  measurementId: "G-CHSQNSS1DB"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Initialize Firebase Messaging
const messaging = firebase.messaging();

// Helper function to extract sent timestamp from FCM payload
const extractSentTimestamp = (data) => {
  if (data?.['google.c.a.ts']) {
    // Convert from seconds to milliseconds
    return new Date(parseInt(data['google.c.a.ts']) * 1000);
  }
  return new Date();
};

// Helper function to store notifications using IndexedDB
const storeNotification = async (payload) => {
  try {
    const db = await indexedDB.open('NotificationsDB', 1);
    
    db.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains('notifications')) {
        db.createObjectStore('notifications', { keyPath: 'id', autoIncrement: true });
      }
    };
    
    db.onsuccess = (event) => {
      const db = event.target.result;
      const transaction = db.transaction(['notifications'], 'readwrite');
      const store = transaction.objectStore('notifications');
      
      // Get sent timestamp from FCM payload, fallback to current time
      const sentTimestamp = extractSentTimestamp(payload.data);
      
      const notification = {
        ...payload,
        sentTimestamp: sentTimestamp.toISOString(),
        storedTimestamp: new Date().toISOString() // Also store when we received it
      };
      
      store.add(notification);
    };
  } catch (error) {
    console.error('Error storing notification:', error);
  }
};

// Handle background messages
messaging.onBackgroundMessage((payload) => {
  console.log('Received background message:', payload);

  // Store the notification for when the app becomes active
  storeNotification(payload);

  const notificationTitle = payload.notification?.title || 'New Message';
  const notificationOptions = {
    body: payload.notification?.body || 'You have a new message',
    icon: '/vite.svg',
    badge: '/vite.svg',
    data: payload.data,
    tag: payload.messageId || 'default',
    requireInteraction: true
  };

  return self.registration.showNotification(notificationTitle, notificationOptions);
});

// Handle notification click
self.addEventListener('notificationclick', (event) => {
  console.log('Notification clicked:', event);
  
  event.notification.close();
  
  // Open the app when notification is clicked
  event.waitUntil(
    clients.openWindow('/')
  );
}); 