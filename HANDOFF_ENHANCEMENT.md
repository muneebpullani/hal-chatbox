# Enhanced Handoff System

This document describes the enhanced handoff system that provides real-time status updates and cancellation capabilities.

## Overview

The enhanced handoff system now provides:
- **Real-time status updates** via Firebase notifications
- **Cancel button** for pending handoff requests
- **Visual status indicators** showing current handoff state
- **Automatic UI updates** when handoff status changes

## How It Works

### 1. Handoff Request Flow

1. User clicks "Hand off to Human" button
2. User provides reason for handoff
3. System sends handoff request to API
4. Handoff status is set to "pending"
5. Handoff button is hidden, status indicator appears
6. User can cancel the request while pending

### 2. Real-time Status Updates

The system listens for Firebase notifications and automatically updates handoff status:

- **Workflow Events**: `handoff.accepted`, `handoff.completed`, `handoff.cancelled`, `handoff.failed`
- **System Messages**: Status updates with pending/accepted/completed status
- **Agent Assignment**: Messages indicating which human agent is assigned

### 3. Status States

- **idle**: No handoff active
- **pending**: Handoff requested, waiting for agent
- **accepted**: Agent assigned, conversation transferred
- **completed**: Handoff finished
- **cancelled**: User cancelled the request
- **failed**: Handoff failed

## Components

### HandoffContext

Manages handoff state across the application:

```typescript
interface HandoffStatus {
  requestId: string | null;
  status: 'idle' | 'pending' | 'accepted' | 'completed' | 'cancelled' | 'failed';
  reason: string;
  timestamp: Date | null;
  agentId?: string;
  agentName?: string;
}
```

### HandoffStatusIndicator

Displays current handoff status with:
- Status badge and icon
- Request ID
- Reason for handoff
- Agent information (when assigned)
- Cancel button (for pending requests)
- Relative timestamps

### HandoffButton

Enhanced handoff button that:
- Hides when handoff is active
- Integrates with handoff context
- Updates status via event emitter

## Firebase Notification Integration

### Supported Notification Types

1. **Workflow Events**:
   ```json
   {
     "data": {
       "type": "handoff.accepted",
       "event": "{\"agent_id\":\"agent_456\",\"agent_name\":\"John Smith\",\"request_id\":\"req_789\"}"
     }
   }
   ```

2. **System Messages**:
   ```json
   {
     "data": {
       "status": "accepted",
       "message": "Agent assigned: Sarah Johnson will assist you",
       "request_id": "hof_789"
     }
   }
   ```

### Automatic Status Detection

The `NotificationTypeDetector` automatically:
- Identifies handoff-related notifications
- Extracts status information
- Emits events for status updates
- Updates UI components in real-time

## API Integration

### Cancel Handoff Endpoint

```typescript
const response = await fetch(`/chat/${chatId}/handoff/cancel`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    tenant_id: tenantId,
    reason: reason
  })
});
```

### Handoff Status Updates

The system automatically calls the cancel endpoint when:
- User clicks cancel button
- User provides cancellation reason
- API confirms cancellation
- Status is updated to "cancelled"

## UI Behavior

### Status Indicator Display

- **Pending**: Yellow theme with clock icon, shows cancel button
- **Accepted**: Green theme with checkmark icon, shows agent info
- **Completed**: Blue theme with checkmark icon
- **Cancelled**: Gray theme with X icon
- **Failed**: Red theme with alert icon

### Button States

- **Handoff Button**: Hidden when handoff is active
- **Cancel Button**: Only visible for pending handoffs
- **Status Updates**: Real-time updates via Firebase notifications

## Event System

### HandoffEventEmitter

Uses a singleton event emitter to communicate across component boundaries:

```typescript
// Emit status update
updateHandoffStatus({ status: 'accepted', agentName: 'John Smith' });

// Listen for updates
const unsubscribe = handoffEventEmitter.addListener((status) => {
  // Handle status update
});
```

### Component Communication

1. **FCMContext** receives Firebase notifications
2. **NotificationTypeDetector** identifies handoff updates
3. **HandoffEventEmitter** broadcasts status changes
4. **HandoffContext** updates local state
5. **UI Components** re-render with new status

## Testing

### Test Coverage

- Handoff notification detection
- Status extraction from different payload types
- Event emitter functionality
- Component rendering for different states

### Test Files

- `notification-type-detector.test.ts` - Core detection logic
- `handoff-notifications.test.ts` - Handoff-specific scenarios

## Future Enhancements

### Potential Improvements

1. **User Actions**: Allow users to rate handoff experience
2. **Agent Information**: Show agent availability, expertise
3. **Handoff History**: Track previous handoff requests
4. **Auto-retry**: Automatically retry failed handoffs
5. **Priority Levels**: Support for urgent handoff requests

### Integration Points

- **CRM Systems**: Sync handoff data with customer records
- **Analytics**: Track handoff success rates and reasons
- **Agent Dashboard**: Real-time agent status and availability
- **Escalation Rules**: Automatic escalation for complex issues

## Configuration

### Environment Variables

No additional environment variables required. The system uses existing:
- Firebase configuration
- API base URLs
- Authentication tokens

### Customization

The system can be customized by:
- Modifying status colors and icons
- Adding new handoff states
- Customizing notification detection rules
- Extending agent information display

## Troubleshooting

### Common Issues

1. **Status not updating**: Check Firebase notification format
2. **Cancel button not working**: Verify API endpoint and authentication
3. **UI not reflecting changes**: Check component hierarchy and context providers

### Debug Information

Enable debug logging by checking console for:
- FCM notification payloads
- Handoff status updates
- Event emitter activity
- Component re-renders
