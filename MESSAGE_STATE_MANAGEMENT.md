# Message State Management

This document describes the enhanced message state management system implemented with React Query.

## Features

### 1. Message Status Tracking
- **Sending**: Message is being sent to server
- **Sent**: Server confirmed receipt
- **Delivered**: Recipient received the message
- **Read**: Recipient read the message
- **Failed**: Send failed (with retry option)
- **Retrying**: Automatic retry in progress

### 2. Timestamps
- **Sent At**: When user sent the message
- **Received At**: When server received it
- **Delivered At**: When recipient received it
- **Read At**: When recipient read it

### 3. Optimistic Updates
- Messages appear immediately in UI
- Status updates in real-time
- Automatic error handling and retry

### 4. React Query Integration
- Automatic caching and background refetching
- Request deduplication
- Built-in loading/error states
- DevTools for debugging

## Architecture

### Message Types
```typescript
interface Message {
  id: string;
  text: string;
  sender: string;
  userId?: string;
  type: MessageType;
  status: MessageStatus;
  timestamps: MessageTimestamps;
  error?: string;
  retryCount?: number;
}
```

### Hooks
- `useMessages()`: Fetch and cache messages
- `useSendMessage()`: Send messages with optimistic updates
- `useUpdateMessage()`: Update message status

### Components
- `EnhancedMessageBubble`: Shows status, timestamps, and retry options
- `ChatInput`: Uses React Query for sending
- `MessageList`: Displays messages with loading states

## Usage

### Sending Messages
```typescript
const sendMessageMutation = useSendMessage();

await sendMessageMutation.mutateAsync({
  text: "Hello world",
  type: "user",
  sender: "John Doe",
  userId: "user123"
});
```

### Fetching Messages
```typescript
const { data: messages, isLoading, error } = useMessages({
  sessionId: "session123",
  chatboxId: "chatbox456"
});
```

### Message Status Updates
```typescript
const updateMessageMutation = useUpdateMessage();

await updateMessageMutation.mutateAsync({
  id: "message123",
  status: "delivered",
  timestamps: {
    deliveredAt: new Date()
  }
});
```

## Future Enhancements

### Planned Features
1. **Real-time Updates**: WebSocket integration for live status updates
2. **Message Reactions**: Emoji reactions on messages
3. **Message Threading**: Reply to specific messages
4. **Message Editing**: Edit sent messages
5. **Message Deletion**: Delete messages
6. **File Attachments**: Support for images, documents, etc.
7. **Voice Messages**: Audio recording and playback
8. **Message Search**: Search through message history
9. **Message Encryption**: End-to-end encryption
10. **Offline Support**: Queue messages when offline

### Performance Optimizations
1. **Virtual Scrolling**: For large message lists
2. **Message Pagination**: Load messages in chunks
3. **Image Lazy Loading**: For attachments
4. **Message Compression**: For long conversations

### Security Features
1. **Input Sanitization**: Prevent XSS attacks
2. **Rate Limiting**: Prevent spam
3. **Message Validation**: Sanitize input
4. **Session Management**: Secure session handling

## API Endpoints

### Send Message
```
POST /web-chat/send-message
{
  "chatbox_id": "string",
  "session_id": "string",
  "message": "string",
  "user_type": "string",
  "browser_info": "object",
  "referrer": "string"
}
```

### Fetch Messages
```
GET /web-chat/messages?session_id=string&chatbox_id=string&limit=number&before=string&after=string
```

### Update Message Status
```
PATCH /web-chat/messages/{message_id}
{
  "status": "string",
  "timestamps": "object"
}
```

## Error Handling

### Network Errors
- Automatic retry with exponential backoff
- User-friendly error messages
- Retry button for failed messages

### Validation Errors
- Input sanitization
- Message length limits
- Rate limiting feedback

### Server Errors
- Graceful degradation
- Offline message queuing
- Error reporting

## Monitoring

### Metrics to Track
1. **Message Delivery Rate**: Percentage of successful deliveries
2. **Response Time**: Time from send to delivery
3. **Error Rate**: Failed message percentage
4. **User Engagement**: Message frequency, response times
5. **Performance**: API response times, UI render times

### Logging
- Message send/receive events
- Error details with context
- User interaction patterns
- Performance metrics 