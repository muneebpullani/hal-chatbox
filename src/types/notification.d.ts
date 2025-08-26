// FCM Notification Types
export interface FCMNotification {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  tag?: string;
  data?: Record<string, any>;
}

export interface FCMPayload {
  from: string;
  collapseKey?: string;
  messageId?: string;
  notification?: FCMNotification;
  data?: Record<string, any>;
  fcm_options?: {
    link?: string;
  };
  // FCM timestamp fields
  sentTimestamp?: string; // ISO string of when message was sent
  storedTimestamp?: string; // ISO string of when we received/stored it
}

// Chat Message Types
export interface ChatMessage {
  id: string;
  text: string;
  sender: string;
  timestamp: Date;
  userId?: string;
  type: 'user' | 'ai' | 'human-agent' | 'notification' | 'system' | 'workflow';
  notificationData?: {
    title: string;
    body: string;
    data?: Record<string, any>;
  };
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

// Notification Service Types
export interface NotificationData {
  title: string;
  body: string;
  data?: Record<string, any>;
  userId?: string;
  messageId?: string;
  timestamp?: string;
  read?: boolean;
  global?: boolean;
}

// Message Bubble Props
export interface MessageBubbleProps {
  type: 'user' | 'ai' | 'human-agent' | 'notification' | 'system' | 'workflow';
  content: string;
  sender: {
    name: string;
    avatar?: string;
  };
  onHandoff?: () => void;
  notificationData?: {
    title: string;
    body: string;
    data?: Record<string, any>;
  };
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