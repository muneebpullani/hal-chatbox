# FCM Token Integration for HAL Chatbox

This document describes the implementation of Firebase Cloud Messaging (FCM) token integration for sending push notifications in the HAL Chatbox application.

## Overview

The FCM token integration allows the backend to send push notifications to users when they receive responses to their messages. This is implemented by including the FCM token in the message payload when sending messages to the backend.

## Changes Made

### 1. Updated API Types (`src/types/api.d.ts`)

Added FCM token and device info fields to the `WebChatMessage` interface:

```typescript
export interface WebChatMessage {
  chatbox_id: string;
  session_id?: string;
  message: string;
  user_id?: string;
  user_name?: string;
  user_type?: string;
  browser_info?: Record<string, any>;
  referrer?: string;
  fcm_token?: string; // Firebase Cloud Messaging token for notifications
  device_info?: Record<string, any>; // Device information for FCM
}
```

### 2. Enhanced ChatboxContext (`src/contexts/ChatboxContext.tsx`)

#### Added FCM Token Integration:
- Imported `useFirebase` hook to access FCM token
- Added FCM token to message payload when sending messages
- Added comprehensive device information collection

#### Device Information Collection:
```typescript
const getDeviceInfo = (): Record<string, any> => {
  return {
    userAgent: navigator.userAgent,
    language: navigator.language,
    platform: navigator.platform,
    screenWidth: window.screen.width,
    screenHeight: window.screen.height,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    timestamp: Date.now(),
    deviceType: 'web',
    browser: getBrowserName(),
    browserVersion: getBrowserVersion(),
    os: getOperatingSystem(),
    connection: getConnectionInfo(),
  };
};
```

#### Enhanced Message Sending:
```typescript
const messageData: WebChatMessage = {
  chatbox_id: chatboxId,
  message,
  user_id: userData?.userId,
  user_name: userData?.userName,
  user_type: userData?.userType || 'guest',
  browser_info: getBrowserInfo(),
  referrer: document.referrer,
  fcm_token: fcmToken || undefined, // Include FCM token if available
  device_info: getDeviceInfo(), // Include device information
};
```

### 3. Enhanced API Service (`src/lib/api-service.ts`)

Added logging to track FCM token transmission:

```typescript
// Log FCM token status for debugging
console.log('API Service - Sending message with FCM token:', messageData.fcm_token ? 'present' : 'not available');
console.log('API Service - Device info included:', !!messageData.device_info);
```

## Backend Integration

The backend endpoint `/web-chat/send-message` now receives and processes:

### FCM Token Registration:
```python
if message_data.fcm_token:
    notification_backend = FirebaseNotificationBackend(firebase_config)
    success = notification_backend.register_fcm_token(
        user_id=message_data.user_id,
        session_id=message_data.session_id,
        fcm_token=message_data.fcm_token,
        platform="web_chat",
        device_info=message_data.device_info or {}
    )
```

### Device Information:
The backend receives comprehensive device information including:
- Browser details (name, version)
- Operating system
- Screen dimensions
- Connection information
- Timezone and language settings

## How It Works

### 1. FCM Token Generation
- When the app loads, Firebase requests notification permission
- If granted, a unique FCM token is generated
- Token is stored in Firebase context and localStorage

### 2. Message Sending Process
1. User sends a message through the chat interface
2. `ChatboxContext.sendChatMessage()` is called
3. FCM token is retrieved from Firebase context
4. Device information is collected
5. Message payload includes both FCM token and device info
6. Backend receives the message and registers the FCM token
7. Backend can now send push notifications to this user

### 3. Push Notification Flow
1. Backend processes the message and generates a response
2. Backend uses the registered FCM token to send a push notification
3. User receives the notification even if the app is in the background
4. When user clicks the notification, the app opens and shows the response

## Debugging

### Console Logs
The implementation includes comprehensive logging:

```javascript
// In ChatboxContext
console.log('Sending message with FCM token:', fcmToken ? 'present' : 'not available');
console.log('Device info:', getDeviceInfo());
console.log('Full message data being sent:', { /* message data */ });

// In API Service
console.log('API Service - Sending message with FCM token:', messageData.fcm_token ? 'present' : 'not available');
console.log('API Service - Device info included:', !!messageData.device_info);
```

### Testing
1. Open browser developer tools
2. Navigate to the chat interface
3. Accept notification permissions when prompted
4. Send a test message
5. Check console logs for FCM token status
6. Verify that device information is being collected

## Error Handling

### FCM Token Not Available
- If FCM token is not available (permission denied, not loaded), the message is still sent
- Backend gracefully handles missing FCM token
- No impact on core messaging functionality

### Device Information
- Device information is always collected and sent
- Fallback values are provided for unsupported browser APIs
- No impact on message sending if device info collection fails

## Security Considerations

### FCM Token Security
- FCM tokens are unique per device/app instance
- Tokens are transmitted over HTTPS
- Backend validates and stores tokens securely
- Tokens can be revoked if needed

### Device Information
- Only non-sensitive device information is collected
- No personal data is included in device info
- Information is used only for notification delivery optimization

## Future Enhancements

### Planned Features
1. **Token Refresh**: Automatic FCM token refresh when needed
2. **Multiple Devices**: Support for multiple devices per user
3. **Notification Preferences**: User-configurable notification settings
4. **Offline Support**: Queue notifications when device is offline
5. **Rich Notifications**: Support for rich media in notifications

### Performance Optimizations
1. **Token Caching**: Cache FCM tokens locally
2. **Batch Registration**: Batch FCM token registrations
3. **Connection Optimization**: Optimize for different connection types

## Troubleshooting

### Common Issues

1. **FCM Token Not Generated**
   - Check browser notification permissions
   - Verify Firebase configuration
   - Check service worker registration

2. **Notifications Not Received**
   - Verify FCM token is being sent to backend
   - Check backend FCM configuration
   - Verify notification permissions

3. **Device Info Missing**
   - Check browser compatibility
   - Verify JavaScript is enabled
   - Check for console errors

### Debug Commands
```javascript
// Check FCM token status
console.log('FCM Token:', localStorage.getItem('fcmToken'));

// Check notification permission
console.log('Notification Permission:', Notification.permission);

// Check device info
console.log('Device Info:', getDeviceInfo());
```

## Dependencies

### Required Firebase Services
- Firebase Authentication
- Firebase Cloud Messaging
- Firebase Service Worker

### Browser Requirements
- HTTPS (required for service workers)
- Notification API support
- IndexedDB support (for background notifications)

## API Endpoint

The backend endpoint `/web-chat/send-message` now accepts:

```json
{
  "chatbox_id": "string",
  "session_id": "string",
  "message": "string",
  "user_id": "string",
  "user_name": "string",
  "user_type": "string",
  "browser_info": "object",
  "referrer": "string",
  "fcm_token": "string",
  "device_info": "object"
}
```

This implementation ensures that push notifications work seamlessly with the existing chat functionality while providing comprehensive device information for optimal notification delivery. 