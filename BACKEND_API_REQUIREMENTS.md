# Backend API Requirements

This document outlines the backend API endpoints needed to support the enhanced message state management system.

## Current Status

✅ **Implemented Endpoints:**
- `GET /chatbox/{tenantId}/id` - Get chatbox ID
- `POST /web-chat/send-message` - Send a message

❌ **Missing Endpoints:**
- `GET /web-chat/messages` - Fetch message history
- `PATCH /web-chat/messages/{messageId}` - Update message status

## Required API Endpoints

### 1. GET /web-chat/messages

**Purpose:** Fetch message history for a chat session

**Query Parameters:**
- `session_id` (string, required) - Session identifier
- `chatbox_id` (string, required) - Chatbox identifier
- `limit` (number, optional) - Number of messages to return (default: 50)
- `before` (string, optional) - Message ID to fetch messages before
- `after` (string, optional) - Message ID to fetch messages after

**Response:**
```json
{
  "messages": [
    {
      "id": "msg_123",
      "text": "Hello world",
      "sender": "John Doe",
      "user_id": "user_123",
      "type": "user",
      "timestamp": "2024-01-01T12:00:00Z",
      "sent_at": "2024-01-01T12:00:00Z",
      "received_at": "2024-01-01T12:00:01Z",
      "delivered_at": "2024-01-01T12:00:02Z",
      "read_at": "2024-01-01T12:00:05Z",
      "status": "read"
    }
  ],
  "has_more": true,
  "next_cursor": "msg_456"
}
```

### 2. PATCH /web-chat/messages/{messageId}

**Purpose:** Update message status (delivery/read receipts)

**Request Body:**
```json
{
  "status": "delivered|read",
  "timestamps": {
    "delivered_at": "2024-01-01T12:00:02Z",
    "read_at": "2024-01-01T12:00:05Z"
  }
}
```

**Response:**
```json
{
  "message_id": "msg_123",
  "status": "read",
  "timestamps": {
    "sent_at": "2024-01-01T12:00:00Z",
    "received_at": "2024-01-01T12:00:01Z",
    "delivered_at": "2024-01-01T12:00:02Z",
    "read_at": "2024-01-01T12:00:05Z"
  }
}
```

## Message Status Flow

1. **Sending** → Message is being sent to server
2. **Sent** → Server confirmed receipt
3. **Delivered** → Recipient received the message
4. **Read** → Recipient read the message

## Database Schema Requirements

### Messages Table
```sql
CREATE TABLE messages (
  id VARCHAR(255) PRIMARY KEY,
  session_id VARCHAR(255) NOT NULL,
  chatbox_id VARCHAR(255) NOT NULL,
  text TEXT NOT NULL,
  sender VARCHAR(255) NOT NULL,
  user_id VARCHAR(255),
  type ENUM('user', 'ai', 'human-agent', 'notification') DEFAULT 'user',
  status ENUM('sending', 'sent', 'delivered', 'read', 'failed', 'retrying') DEFAULT 'sent',
  sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  received_at TIMESTAMP NULL,
  delivered_at TIMESTAMP NULL,
  read_at TIMESTAMP NULL,
  error TEXT NULL,
  retry_count INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  
  INDEX idx_session_chatbox (session_id, chatbox_id),
  INDEX idx_created_at (created_at),
  INDEX idx_status (status)
);
```

## Implementation Priority

### High Priority (Required for basic functionality)
1. **GET /web-chat/messages** - Enable message history loading
2. **Database schema** - Store messages with timestamps

### Medium Priority (Enhanced UX)
1. **PATCH /web-chat/messages/{messageId}** - Update delivery/read status
2. **Real-time updates** - WebSocket for live status updates

### Low Priority (Advanced features)
1. **Message reactions** - Store and retrieve emoji reactions
2. **Message threading** - Support for reply chains
3. **Message editing** - Edit sent messages
4. **Message deletion** - Soft delete messages

## Error Handling

### HTTP Status Codes
- `200` - Success
- `400` - Bad Request (invalid parameters)
- `401` - Unauthorized
- `404` - Not Found (message/session not found)
- `500` - Internal Server Error

### Error Response Format
```json
{
  "detail": "Error message",
  "status_code": 400,
  "error_code": "INVALID_PARAMETERS"
}
```

## Security Considerations

1. **Session Validation** - Verify session_id belongs to valid session
2. **Rate Limiting** - Prevent spam and abuse
3. **Input Sanitization** - Sanitize message content
4. **Access Control** - Ensure users can only access their messages

## Performance Considerations

1. **Pagination** - Use cursor-based pagination for large message lists
2. **Indexing** - Proper database indexes for query performance
3. **Caching** - Cache frequently accessed messages
4. **Compression** - Compress large message histories

## Testing Requirements

### Unit Tests
- Message creation and retrieval
- Status updates
- Error handling
- Pagination

### Integration Tests
- End-to-end message flow
- Real-time updates
- Error scenarios

### Load Tests
- High message volume
- Concurrent users
- Database performance 