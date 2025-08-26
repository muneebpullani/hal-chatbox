# Migration from React Context to React Query for Message Management

## Overview

This document outlines the migration from using React Context (`MessageContext`) to React Query cache for managing messages in the chatbox application.

## Key Changes

### 1. Message State Management

**Before (React Context):**
- Messages were stored in React Context state
- State updates were managed through context providers
- Firebase messages were synced to context state

**After (React Query):**
- Messages are stored in React Query cache
- Cache updates are handled through mutations and queries
- Firebase messages are synced directly to React Query cache

### 2. Hook Structure

**New Hooks Created:**

```typescript
// Main messages hook
useMessages() - Fetches and manages message list from cache

// Message mutations
useSendMessage() - Handles sending messages with optimistic updates
useRetryMessage() - Handles retrying failed messages
useMarkAsRead() - Handles marking messages as read
useLoadMoreMessages() - Handles pagination (future)

// Typing state
useTypingState() - Manages typing indicators
```

### 3. Cache Management

**Query Keys:**
```typescript
messageKeys = {
  all: ['messages'],
  lists: () => [...messageKeys.all, 'list'],
  list: (userId: string) => [...messageKeys.lists(), userId],
  details: () => [...messageKeys.all, 'detail'],
  detail: (id: string) => [...messageKeys.details(), id],
}
```

**Cache Operations:**
- Messages are stored with key `['messages', 'list', userId]`
- Optimistic updates for sending messages
- Automatic deduplication of Firebase messages
- Status updates (sent, delivered, read, failed)

### 4. Firebase Integration

**Message Flow:**
1. User sends message → Optimistic update in cache
2. API call succeeds → Update status to 'sent'
3. Firebase receives response → Add to cache with deduplication
4. Message receipts → Update status in cache

**Deduplication Logic:**
```typescript
const deduplicateMessages = (existing: Message[], incoming: Message[]): Message[] => {
  const existingIds = new Set(existing.map(m => m.id));
  const newMessages = incoming.filter(m => !existingIds.has(m.id));
  return [...existing, ...newMessages].sort((a, b) => 
    a.timestamps.sentAt.getTime() - b.timestamps.sentAt.getTime()
  );
};
```

### 5. Component Updates

**ChatInput Component:**
- Now uses `useSendMessage()` mutation
- Handles loading states through `isPending`
- Optimistic updates for better UX

**MessageList Component:**
- Uses `useMessages()` for message list
- Uses `useRetryMessage()` and `useMarkAsRead()` for actions
- Maintains same interface for message display

### 6. Removed Dependencies

**Removed:**
- `MessageContext.tsx` - No longer needed
- `MessageProvider` - Removed from component tree
- Context-based message state management

**Updated:**
- `useMessages.ts` - Completely rewritten for React Query
- Component imports updated to use new hooks

## Benefits

### 1. Better Performance
- React Query provides automatic caching and deduplication
- Reduced re-renders through optimized cache updates
- Background refetching and stale-while-revalidate

### 2. Improved Developer Experience
- Automatic loading and error states
- Optimistic updates for better UX
- Built-in retry logic and error handling

### 3. Scalability
- Easier to implement pagination
- Better separation of concerns
- More predictable state management

### 4. Real-time Updates
- Firebase messages automatically sync to cache
- No manual state synchronization needed
- Consistent message ordering and deduplication

## Usage Examples

### Sending a Message
```typescript
const sendMessageMutation = useSendMessage();

const handleSend = async (text: string) => {
  await sendMessageMutation.mutateAsync(text);
};
```

### Retrying a Failed Message
```typescript
const retryMutation = useRetryMessage();

const handleRetry = (messageId: string) => {
  retryMutation.mutate(messageId);
};
```

### Marking as Read
```typescript
const markAsReadMutation = useMarkAsRead();

const handleRead = (messageId: string) => {
  markAsReadMutation.mutate(messageId);
};
```

### Accessing Messages
```typescript
const { messages, isLoading, error } = useMessages();
```

## Migration Checklist

- [x] Created new React Query hooks
- [x] Updated component imports
- [x] Removed MessageContext dependencies
- [x] Updated message sending logic
- [x] Updated message retry logic
- [x] Updated message read status logic
- [x] Maintained Firebase integration
- [x] Preserved optimistic updates
- [x] Maintained error handling
- [x] Updated loading states

## Future Enhancements

1. **Pagination**: Implement `useLoadMoreMessages()` for message history
2. **Real-time Status**: Add WebSocket support for real-time message status updates
3. **Offline Support**: Add offline queue for failed messages
4. **Message Search**: Add search functionality using React Query cache
5. **Message Reactions**: Add support for message reactions and emojis

## Testing

To test the migration:

1. Send a message and verify it appears immediately (optimistic update)
2. Check that the message status updates correctly
3. Test retry functionality with failed messages
4. Verify Firebase messages are received and displayed
5. Check that message history loads correctly
6. Test typing indicators (if implemented) 