# Firebase Notification Types

This document describes the different types of Firebase notifications supported by the HAL Chatbox and how they are handled.

## Overview

The system now distinguishes between three main types of Firebase notifications:

1. **Response Messages** - AI responses to user queries
2. **System Messages** - System notifications (handoff requests, status updates)
3. **Workflow Events** - Structured workflow events

## Notification Types

### 1. Response Messages (AI Responses)

**Structure:** Contains both `notification` and `data` with `type: "ai_response"`

```json
{
  "notification": {
    "title": "HAL Assistant",
    "body": "Hello! How can I help you today?"
  },
  "data": {
    "type": "ai_response",
    "session_id": "web_guest_123", 
    "platform": "web_chat",
    "response": "Hello! How can I help you today?",
    "message_id": "msg_456",
    "timestamp": "1703123456"
  }
}
```

**Handling:**
- Rendered as regular message bubbles on the left side
- Stored in message history
- Shows as 'ai' message type

### 2. System Messages

**Structure:** Data-only payload with status/reason fields

```json
{
  "data": {
    "session_id": "web_guest_123",
    "user_id": "web_guest_123", 
    "request_id": "hof_789",
    "reason": "Customer needs billing support",
    "message": "Your request for human assistance has been received. Reason: Customer needs billing support",
    "timestamp": "1703123456",
    "platform": "web_chat",
    "status": "pending"
  }
}
```

**Handling:**
- Rendered using special `SystemMessage` component
- Displayed as centered cards with status indicators
- NOT stored in regular message history
- Shows toast notifications in foreground

### 3. Workflow Events

**Structure:** Data-only payload with structured event envelope

```json
{
  "data": {
    "type": "handoff.requested",
    "tenant_id": "tenant_123", 
    "chat_id": "web_guest_123",
    "seq": "42",
    "event": "{\"version\":\"v1\",\"type\":\"handoff.requested\",\"id\":\"uuid\"}"
  }
}
```

**Handling:**
- Rendered using special `WorkflowEvent` component
- Displayed as centered cards with expandable event details
- NOT stored in regular message history
- Primarily for debugging/monitoring workflow state

## Implementation Details

### NotificationTypeDetector

The `NotificationTypeDetector` class automatically categorizes notifications:

```typescript
import { NotificationTypeDetector } from '@/lib/notification-type-detector';

const parsedNotification = NotificationTypeDetector.detectType(fcmPayload);

// Check what type it is
console.log(parsedNotification.type); // 'ai_response' | 'system_message' | 'workflow_event' | 'unknown'

// Check if it should be rendered as a message bubble
const shouldShowInChat = NotificationTypeDetector.shouldRenderAsMessage(parsedNotification);

// Get appropriate message type for the system
const messageType = NotificationTypeDetector.getMessageType(parsedNotification);
```

### Message Rendering

The `MessageList` component automatically renders different UI components based on message type:

- **ai, user, human-agent, notification:** Regular `MessageBubble` component
- **system:** Special `SystemMessage` component (centered card with status)
- **workflow:** Special `WorkflowEvent` component (centered card with event details)

### Message Types

Updated message types:
```typescript
type MessageType = 'user' | 'ai' | 'human-agent' | 'notification' | 'system' | 'workflow';
```

### Message Data Fields

Messages now support additional data fields:

```typescript
interface Message {
  // ... existing fields
  systemData?: {
    status: string;
    reason?: string;
    message?: string;
    request_id?: string;
  };
  workflowData?: {
    type: string;
    tenant_id: string;
    chat_id: string;
    seq: string;
    event: any;
  };
}
```

## UI Components

### SystemMessage Component

Displays system notifications as centered cards with:
- Status indicators with appropriate colors and icons
- Request ID display
- Reason for the request
- Relative timestamps

### WorkflowEvent Component

Displays workflow events as centered cards with:
- Event type with appropriate icons
- Chat ID, tenant ID, and sequence number
- Expandable event details (JSON)
- Relative timestamps

## Migration Notes

- Existing AI response notifications continue to work unchanged
- New system and workflow notifications are automatically detected
- No breaking changes to existing message handling
- Background notifications work with all types

## Testing

The notification type detection can be tested using the provided test cases in:
`src/lib/__tests__/notification-type-detector.test.ts`

## Future Enhancements

Potential future improvements:
- Different toast styles for different system message types
- User actions for system messages (e.g., "Cancel Request")
- Workflow event filtering and search
- System message persistence options
