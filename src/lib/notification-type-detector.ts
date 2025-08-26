import type { FCMPayload } from '@/types/notification';

export type NotificationType = 'ai_response' | 'system_message' | 'workflow_event' | 'unknown';

export interface ParsedNotification {
  type: NotificationType;
  payload: FCMPayload;
  messageContent?: string;
  systemInfo?: {
    status: string;
    reason?: string;
    message?: string;
    request_id?: string;
  };
  workflowEvent?: {
    type: string;
    tenant_id: string;
    chat_id: string;
    seq: string;
    event: any;
  };
}

/**
 * Detects and categorizes Firebase notification types based on payload structure
 */
export class NotificationTypeDetector {
  
  /**
   * Analyzes FCM payload and determines notification type
   */
  static detectType(payload: FCMPayload): ParsedNotification {
    const { notification, data } = payload;
    
    // RESPONSE MESSAGE: Has notification object + data with type "ai_response"
    if (notification && data?.type === 'ai_response') {
      return {
        type: 'ai_response',
        payload,
        messageContent: notification.body || data.response,
      };
    }
    
    // WORKFLOW EVENT: Data-only with structured event envelope
    if (!notification && data?.type && data.event) {
      let parsedEvent;
      try {
        parsedEvent = typeof data.event === 'string' ? JSON.parse(data.event) : data.event;
      } catch (e) {
        console.warn('Failed to parse workflow event:', e);
        parsedEvent = data.event;
      }
      
      return {
        type: 'workflow_event',
        payload,
        workflowEvent: {
          type: data.type,
          tenant_id: data.tenant_id,
          chat_id: data.chat_id,
          seq: data.seq,
          event: parsedEvent,
        },
      };
    }
    
    // SYSTEM MESSAGE: Data-only with status/reason but no structured event
    if (!notification && data && (data.status || data.reason || data.message)) {
      return {
        type: 'system_message',
        payload,
        systemInfo: {
          status: data.status,
          reason: data.reason,
          message: data.message,
          request_id: data.request_id,
        },
      };
    }
    
    // FALLBACK: Unknown type
    console.warn('Unknown notification type detected:', payload);
    return {
      type: 'unknown',
      payload,
      messageContent: notification?.body || 'Unknown notification',
    };
  }
  
  /**
   * Determines if a notification should be rendered as a message bubble
   */
  static shouldRenderAsMessage(parsedNotification: ParsedNotification): boolean {
    switch (parsedNotification.type) {
      case 'ai_response':
        return true; // Regular AI response, show as message bubble
      case 'system_message':
        return false; // System messages need special UI treatment
      case 'workflow_event':
        return false; // Workflow events may need special handling
      case 'unknown':
        return true; // Default to showing as message for unknown types
      default:
        return true;
    }
  }
  
  /**
   * Gets the appropriate message type for the message system
   */
  static getMessageType(parsedNotification: ParsedNotification): 'ai' | 'system' | 'workflow' {
    switch (parsedNotification.type) {
      case 'ai_response':
        return 'ai';
      case 'system_message':
        return 'system';
      case 'workflow_event':
        return 'workflow';
      default:
        return 'ai'; // Default fallback
    }
  }

  /**
   * Checks if a notification is related to handoff status updates
   */
  static isHandoffStatusUpdate(parsedNotification: ParsedNotification): boolean {
    if (parsedNotification.type === 'workflow_event') {
      const eventType = parsedNotification.workflowEvent?.type || '';
      return eventType.includes('handoff');
    }
    
    if (parsedNotification.type === 'system_message') {
      const message = parsedNotification.systemInfo?.message || '';
      return message.toLowerCase().includes('handoff') || 
             message.toLowerCase().includes('human agent') ||
             message.toLowerCase().includes('agent assigned');
    }
    
    return false;
  }

  /**
   * Extracts handoff status from notification
   */
  static extractHandoffStatus(parsedNotification: ParsedNotification): {
    status: 'none' | 'pending' | 'queued' | 'accepted' | 'recently_cancelled';
    agentId?: string;
    agentName?: string;
    requestId?: string;
    teamId?: string;
    priority?: string;
  } | null {
    if (!this.isHandoffStatusUpdate(parsedNotification)) {
      return null;
    }

    // Extract from workflow events
    if (parsedNotification.type === 'workflow_event') {
      const eventType = parsedNotification.workflowEvent?.type || '';
      const eventData = parsedNotification.workflowEvent?.event;
      
      if (eventType === 'handoff.accepted') {
        return {
          status: 'accepted',
          agentId: eventData?.agent_id,
          agentName: eventData?.agent_name,
          requestId: eventData?.request_id,
        };
      } else       if (eventType === 'handoff.completed') {
        return {
          status: 'accepted', // Map completed to accepted for now
          requestId: eventData?.request_id,
        };
      } else if (eventType === 'handoff.cancelled') {
        return {
          status: 'recently_cancelled',
          requestId: eventData?.request_id,
        };
      } else if (eventType === 'handoff.failed') {
        return {
          status: 'none', // Map failed to none
          requestId: eventData?.request_id,
        };
      }
    }

    // Extract from system messages
    if (parsedNotification.type === 'system_message') {
      const message = parsedNotification.systemInfo?.message || '';
      const status = parsedNotification.systemInfo?.status;
      
      if (message.toLowerCase().includes('agent assigned') || status === 'accepted') {
        return {
          status: 'accepted',
          agentId: parsedNotification.systemInfo?.request_id,
          agentName: message.match(/agent[:\s]+([^,\.]+)/i)?.[1] || 'Human Agent',
          requestId: parsedNotification.systemInfo?.request_id,
        };
      } else       if (message.toLowerCase().includes('handoff completed') || status === 'completed') {
        return {
          status: 'accepted', // Map completed to accepted
          requestId: parsedNotification.systemInfo?.request_id,
        };
      } else if (status === 'pending') {
        return {
          status: 'pending',
          requestId: parsedNotification.systemInfo?.request_id,
        };
      }
    }

    return null;
  }
  
  /**
   * Extracts display content from parsed notification
   */
  static getDisplayContent(parsedNotification: ParsedNotification): string {
    switch (parsedNotification.type) {
      case 'ai_response':
        return parsedNotification.messageContent || 'AI response received';
      case 'system_message':
        return parsedNotification.systemInfo?.message || 
               `System notification: ${parsedNotification.systemInfo?.status || 'Unknown'}`;
      case 'workflow_event':
        const eventType = parsedNotification.workflowEvent?.type || 'unknown';
        return `Workflow event: ${eventType}`;
      default:
        return parsedNotification.messageContent || 'Unknown notification';
    }
  }
  
  /**
   * Gets sender name based on notification type
   */
  static getSenderName(parsedNotification: ParsedNotification): string {
    switch (parsedNotification.type) {
      case 'ai_response':
        return parsedNotification.payload.data?.sender || 'HAL Assistant';
      case 'system_message':
        return 'System';
      case 'workflow_event':
        return 'Workflow';
      default:
        return 'Unknown';
    }
  }
}
