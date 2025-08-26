# Firebase Setup Guide for HAL Chatbox

This guide will help you set up Firebase for managing message responses through notifications in your chat application.

## Prerequisites

1. A Firebase project (create one at [Firebase Console](https://console.firebase.google.com/))
2. Node.js and npm installed
3. Your chat application running

## Step 1: Firebase Project Setup

### 1.1 Create Firebase Project
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Add project"
3. Enter your project name (e.g., "hal-chatbox")
4. Follow the setup wizard

### 1.2 Enable Services
In your Firebase project, enable these services:

#### Authentication
1. Go to Authentication in the sidebar
2. Click "Get started"
3. Enable Email/Password authentication
4. Add your domain to authorized domains

#### Cloud Messaging
1. Go to Project Settings (gear icon)
2. Go to "Cloud Messaging" tab
3. Generate a new Web Push certificate
4. Copy the VAPID key

## Step 2: Environment Configuration

### 2.1 Create Environment File
Create a `.env` file in your project root:

```bash
# Firebase Configuration
VITE_FIREBASE_API_KEY=your_api_key_here
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
VITE_FIREBASE_MEASUREMENT_ID=your_measurement_id

# Firebase Cloud Messaging (FCM) - VAPID Key
VITE_FIREBASE_VAPID_KEY=your_vapid_key_here

# Optional: App Configuration
VITE_APP_NAME=HAL Chatbox
VITE_APP_VERSION=1.0.0
```

### 2.2 Get Firebase Config
1. In Firebase Console, go to Project Settings
2. Scroll down to "Your apps"
3. Click the web app icon (</>)
4. Register your app with a nickname
5. Copy the config object and update your `.env` file

## Step 3: Service Worker Configuration

### 3.1 Update Service Worker
Update `public/firebase-messaging-sw.js` with your Firebase config:

```javascript
const firebaseConfig = {
  apiKey: "your_actual_api_key",
  authDomain: "your_project.firebaseapp.com",
  projectId: "your_project_id",
  storageBucket: "your_project.appspot.com",
  messagingSenderId: "your_sender_id",
  appId: "your_app_id",
  measurementId: "your_measurement_id"
};
```

### 3.2 Register Service Worker
The service worker is automatically registered when the app loads. Make sure it's accessible at `/firebase-messaging-sw.js`.

## Step 4: Local Storage Setup

Since we're not using Firestore, notifications and FCM tokens will be stored locally:

### 4.1 Local Storage Structure
```javascript
// FCM Token storage
localStorage.setItem('fcmToken', 'your_fcm_token');
localStorage.setItem('userId', 'user_id');

// Notifications storage
localStorage.setItem('notifications', JSON.stringify([
  {
    userId: 'user_id',
    title: 'Notification Title',
    body: 'Notification Body',
    timestamp: '2024-01-01T00:00:00.000Z',
    read: false
  }
]));
```

## Step 5: Backend Integration (Optional)

For production, you'll want a backend to handle push notifications:

### 5.1 Firebase Admin SDK
```javascript
// Example Node.js backend
const admin = require('firebase-admin');
const serviceAccount = require('./path/to/serviceAccountKey.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount)
});

// Send notification to specific user
async function sendNotificationToUser(userId, notification) {
  // Get user's FCM token from your database or storage
  const userToken = await getUserToken(userId);
  
  const message = {
    notification: {
      title: notification.title,
      body: notification.body
    },
    data: notification.data,
    token: userToken
  };
  
  const response = await admin.messaging().send(message);
  return response;
}
```

## Step 6: Testing

### 6.1 Test Notifications
1. Start your development server: `npm run dev`
2. Open the app in your browser
3. Accept notification permissions when prompted
4. Send a test message
5. Check that notifications appear

### 6.2 Test Background Notifications
1. Open browser dev tools
2. Go to Application > Service Workers
3. Verify the Firebase service worker is registered
4. Minimize the browser and send a message
5. Check that background notifications appear

## Step 7: Production Deployment

### 7.1 Update Local Storage Security
For production, ensure proper data validation and sanitization:

```javascript
// Validate and sanitize data before storing
function validateNotification(notification) {
  return {
    userId: String(notification.userId).trim(),
    title: String(notification.title).trim().substring(0, 100),
    body: String(notification.body).trim().substring(0, 500),
    timestamp: new Date().toISOString(),
    read: Boolean(notification.read)
  };
}
```

### 7.2 Environment Variables
Make sure to set up environment variables in your hosting platform:
- Vercel: Add environment variables in project settings
- Netlify: Add environment variables in site settings
- Firebase Hosting: Use Firebase Functions for backend logic

## Troubleshooting

### Common Issues

1. **Notifications not working**
   - Check browser permissions
   - Verify service worker is registered
   - Check Firebase console for errors

2. **FCM token not generated**
   - Ensure VAPID key is correct
   - Check that service worker is accessible
   - Verify HTTPS in production

3. **Messages not syncing**
   - Check Firestore security rules
   - Verify authentication state
   - Check browser console for errors

### Debug Commands

```bash
# Check Firebase connection
npm run dev
# Open browser console and check for Firebase errors

# Test service worker
# In browser dev tools: Application > Service Workers
```

## Next Steps

1. Implement user authentication
2. Add message persistence (local storage or external database)
3. Set up real-time message syncing (WebSocket or Server-Sent Events)
4. Implement notification preferences
5. Add message reactions and replies

## Resources

- [Firebase Documentation](https://firebase.google.com/docs)
- [Firebase Messaging Guide](https://firebase.google.com/docs/cloud-messaging)
- [Firestore Security Rules](https://firebase.google.com/docs/firestore/security/get-started) 