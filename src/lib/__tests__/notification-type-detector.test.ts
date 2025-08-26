import { NotificationTypeDetector } from '../notification-type-detector';
import type { FCMPayload } from '@/types/notification';

describe('NotificationTypeDetector', () => {
  describe('detectType', () => {
    it('should detect AI response messages', () => {
      const payload: FCMPayload = {
        from: 'sender',
        notification: {
          title: "HAL Assistant",
          body: "Hello! How can I help you today?"
        },
        data: {
          type: "ai_response",
          session_id: "web_guest_123", 
          platform: "web_chat",
          response: "Hello! How can I help you today?",
          message_id: "msg_456",
          timestamp: "1703123456"
        }
      };

      const result = NotificationTypeDetector.detectType(payload);
      
      expect(result.type).toBe('ai_response');
      expect(result.messageContent).toBe("Hello! How can I help you today!");
      expect(NotificationTypeDetector.shouldRenderAsMessage(result)).toBe(true);
      expect(NotificationTypeDetector.getMessageType(result)).toBe('ai');
    });

    it('should detect system messages', () => {
      const payload: FCMPayload = {
        from: 'sender',
        data: {
          session_id: "web_guest_123",
          user_id: "web_guest_123", 
          request_id: "hof_789",
          reason: "Customer needs billing support",
          message: "Your request for human assistance has been received. Reason: Customer needs billing support",
          timestamp: "1703123456",
          platform: "web_chat",
          status: "pending"
        }
      };

      const result = NotificationTypeDetector.detectType(payload);
      
      expect(result.type).toBe('system_message');
      expect(result.systemInfo?.status).toBe('pending');
      expect(result.systemInfo?.reason).toBe('Customer needs billing support');
      expect(NotificationTypeDetector.shouldRenderAsMessage(result)).toBe(false);
      expect(NotificationTypeDetector.getMessageType(result)).toBe('system');
    });

    it('should detect workflow events', () => {
      const payload: FCMPayload = {
        from: 'sender',
        data: {
          type: "handoff.requested",
          tenant_id: "tenant_123", 
          chat_id: "web_guest_123",
          seq: "42",
          event: "{\"version\":\"v1\",\"type\":\"handoff.requested\",\"id\":\"uuid\"}"
        }
      };

      const result = NotificationTypeDetector.detectType(payload);
      
      expect(result.type).toBe('workflow_event');
      expect(result.workflowEvent?.type).toBe('handoff.requested');
      expect(result.workflowEvent?.tenant_id).toBe('tenant_123');
      expect(result.workflowEvent?.chat_id).toBe('web_guest_123');
      expect(NotificationTypeDetector.shouldRenderAsMessage(result)).toBe(false);
      expect(NotificationTypeDetector.getMessageType(result)).toBe('workflow');
    });

    it('should handle unknown notification types', () => {
      const payload: FCMPayload = {
        from: 'sender',
        notification: {
          title: "Unknown",
          body: "Unknown message"
        },
        data: {
          someField: "someValue"
        }
      };

      const result = NotificationTypeDetector.detectType(payload);
      
      expect(result.type).toBe('unknown');
      expect(result.messageContent).toBe('Unknown message');
      expect(NotificationTypeDetector.shouldRenderAsMessage(result)).toBe(true);
    });
  });
});
