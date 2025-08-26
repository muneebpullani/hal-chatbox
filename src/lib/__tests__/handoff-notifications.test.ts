import { NotificationTypeDetector } from '../notification-type-detector';
import type { FCMPayload } from '@/types/notification';

describe('Handoff Notification Handling', () => {
  describe('handoff status detection', () => {
    it('should detect handoff workflow events', () => {
      const handoffAcceptedPayload: FCMPayload = {
        from: 'sender',
        data: {
          type: "handoff.accepted",
          tenant_id: "tenant_123", 
          chat_id: "web_guest_123",
          seq: "42",
          event: "{\"version\":\"v1\",\"type\":\"handoff.accepted\",\"id\":\"uuid\",\"agent_id\":\"agent_456\",\"agent_name\":\"John Smith\",\"request_id\":\"req_789\"}"
        }
      };

      const result = NotificationTypeDetector.detectType(handoffAcceptedPayload);
      
      expect(NotificationTypeDetector.isHandoffStatusUpdate(result)).toBe(true);
      
      const handoffStatus = NotificationTypeDetector.extractHandoffStatus(result);
      expect(handoffStatus).toEqual({
        status: 'accepted',
        agentId: 'agent_456',
        agentName: 'John Smith',
        requestId: 'req_789'
      });
    });

    it('should detect handoff system messages', () => {
      const handoffPendingPayload: FCMPayload = {
        from: 'sender',
        data: {
          session_id: "web_guest_123",
          user_id: "web_guest_123", 
          request_id: "hof_789",
          reason: "Customer needs billing support",
          message: "Your handoff request is pending. Please wait while we connect you with a human support agent.",
          timestamp: "1703123456",
          platform: "web_chat",
          status: "pending"
        }
      };

      const result = NotificationTypeDetector.detectType(handoffPendingPayload);
      
      expect(NotificationTypeDetector.isHandoffStatusUpdate(result)).toBe(true);
      
      const handoffStatus = NotificationTypeDetector.extractHandoffStatus(result);
      expect(handoffStatus).toEqual({
        status: 'pending',
        requestId: 'hof_789'
      });
    });

    it('should detect agent assignment messages', () => {
      const agentAssignedPayload: FCMPayload = {
        from: 'sender',
        data: {
          session_id: "web_guest_123",
          user_id: "web_guest_123", 
          request_id: "hof_789",
          reason: "Customer needs billing support",
          message: "Agent assigned: Sarah Johnson will assist you with your billing inquiry.",
          timestamp: "1703123456",
          platform: "web_chat",
          status: "accepted"
        }
      };

      const result = NotificationTypeDetector.detectType(agentAssignedPayload);
      
      expect(NotificationTypeDetector.isHandoffStatusUpdate(result)).toBe(true);
      
      const handoffStatus = NotificationTypeDetector.extractHandoffStatus(result);
      expect(handoffStatus).toEqual({
        status: 'accepted',
        agentId: 'hof_789',
        agentName: 'Sarah Johnson',
        requestId: 'hof_789'
      });
    });

    it('should not detect non-handoff notifications', () => {
      const aiResponsePayload: FCMPayload = {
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

      const result = NotificationTypeDetector.detectType(aiResponsePayload);
      
      expect(NotificationTypeDetector.isHandoffStatusUpdate(result)).toBe(false);
      expect(NotificationTypeDetector.extractHandoffStatus(result)).toBeNull();
    });
  });

  describe('handoff status extraction', () => {
    it('should handle handoff.completed workflow events', () => {
      const payload: FCMPayload = {
        from: 'sender',
        data: {
          type: "handoff.completed",
          tenant_id: "tenant_123", 
          chat_id: "web_guest_123",
          seq: "42",
          event: "{\"version\":\"v1\",\"type\":\"handoff.completed\",\"id\":\"uuid\",\"request_id\":\"req_789\"}"
        }
      };

      const result = NotificationTypeDetector.detectType(payload);
      const handoffStatus = NotificationTypeDetector.extractHandoffStatus(result);
      
      expect(handoffStatus).toEqual({
        status: 'completed',
        requestId: 'req_789'
      });
    });

    it('should handle handoff.cancelled workflow events', () => {
      const payload: FCMPayload = {
        from: 'sender',
        data: {
          type: "handoff.cancelled",
          tenant_id: "tenant_123", 
          chat_id: "web_guest_123",
          seq: "42",
          event: "{\"version\":\"v1\",\"type\":\"handoff.cancelled\",\"id\":\"uuid\",\"request_id\":\"req_789\"}"
        }
      };

      const result = NotificationTypeDetector.detectType(payload);
      const handoffStatus = NotificationTypeDetector.extractHandoffStatus(result);
      
      expect(handoffStatus).toEqual({
        status: 'cancelled',
        requestId: 'req_789'
      });
    });

    it('should handle handoff.failed workflow events', () => {
      const payload: FCMPayload = {
        from: 'sender',
        data: {
          type: "handoff.failed",
          tenant_id: "tenant_123", 
          chat_id: "web_guest_123",
          seq: "42",
          event: "{\"version\":\"v1\",\"type\":\"handoff.failed\",\"id\":\"uuid\",\"request_id\":\"req_789\"}"
        }
      };

      const result = NotificationTypeDetector.detectType(payload);
      const handoffStatus = NotificationTypeDetector.extractHandoffStatus(result);
      
      expect(handoffStatus).toEqual({
        status: 'failed',
        requestId: 'req_789'
      });
    });
  });
});
