# API Integration Guide

This document outlines the API integration for the HAL Chatbox application, including authentication, message sending, and user management.

## Authentication

### Firebase ID Token Authentication
The application now uses Firebase ID tokens for backend authentication. The backend verifies the Firebase ID token and extracts the user UID for processing.

**Key Changes:**
- All message requests include a `firebase_token` field
- Backend verifies the token and extracts user UID
- No need to send `user_id` separately (backend extracts from token)

### Message Payload Schema

```typescript
interface WebChatMessage {
  chatbox_id: string;           // Required - for tenant resolution
  session_id?: string;          // Optional - backend generates if not provided
  message: string;              // Required - the message content
  firebase_token?: string;      // Firebase ID token - backend verifies and extracts UID
  user_name?: string;           // Optional - display name
  user_type?: string;           // Optional - "guest" or "registered"
  browser_info?: Record<string, any>;  // Optional - browser information
  referrer?: string;            // Optional - referrer URL
  fcm_token?: string;           // Optional - Firebase Cloud Messaging token
  device_info?: Record<string, any>;   // Optional - device information
}
```

## Message Sending

### Updated sendMessage Function
The `sendMessage` function now automatically includes the Firebase ID token:

```typescript
export async function sendMessage(messageData: WebChatMessage, authToken?: string): Promise<SendMessageResponse> {
  // Get Firebase ID token for authentication
  const firebaseIdToken = await getFirebaseIdToken();
  if (firebaseIdToken) {
    messageData.firebase_token = firebaseIdToken;
  }
  
  // Send message with Firebase ID token included
  const response = await apiClient.post('/web-chat/send-message', messageData, {
    headers: { 'Authorization': `Bearer ${authToken}` }
  });
  
  return response.data;
}
```

### Firebase ID Token Helper
A helper function is available to get the current user's Firebase ID token:

```typescript
export async function getFirebaseIdToken(): Promise<string | null> {
  const currentUser = auth.currentUser;
  if (!currentUser) return null;
  
  return await currentUser.getIdToken();
}
```

## User Management

### Anonymous Authentication
- Users are automatically signed in anonymously when they visit the app
- Firebase UID is used as the persistent user identifier
- Anonymous users can still send messages and have chat history

### User Registration
- Users can sign up with email/password for full account features
- Registration converts anonymous user to authenticated user
- All chat history is preserved during the conversion

## Backend Integration

### Token Verification
The backend should:
1. Verify the Firebase ID token
2. Extract the user UID from the token
3. Use the UID for user identification and message processing
4. Return appropriate responses based on token validity

### Error Handling
- Handle cases where Firebase ID token is missing or invalid
- Provide clear error messages for authentication failures
- Gracefully handle anonymous vs authenticated users

## Migration Notes

### Breaking Changes
- `user_id` field removed from message payload
- Backend must now extract UID from Firebase ID token
- All message requests must include valid Firebase ID token

### Backward Compatibility
- Session-based authentication still supported via `authToken`
- FCM token and device info fields remain unchanged
- Browser info and referrer fields remain unchanged 