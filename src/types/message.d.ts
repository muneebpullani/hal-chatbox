// Message Status Types
export type MessageStatus = 'sending' | 'sent' | 'delivered' | 'read' | 'failed' | 'retrying';

// Message Types
export type MessageType = 'user' | 'ai' | 'human-agent' | 'notification' | 'system' | 'workflow';

// Message Timestamps
export interface MessageTimestamps {
  sentAt: Date;
  receivedAt?: Date;
  deliveredAt?: Date;
  readAt?: Date;
}

// Enhanced Message Interface
export interface Message {
  id: string;
  text: string;
  sender: string;
  userId?: string;
  type: MessageType;
  status: MessageStatus;
  timestamps: MessageTimestamps;
  error?: string;
  retryCount?: number;
  notificationData?: {
    title: string;
    body: string;
    data?: Record<string, any>;
  };
  // System message data
  systemData?: {
    status: string;
    reason?: string;
    message?: string;
    request_id?: string;
  };
  // Workflow event data
  workflowData?: {
    type: string;
    tenant_id: string;
    chat_id: string;
    seq: string;
    event: any;
  };
  // Media attachments
  media?: MediaAttachment[];
  // For future features
  replyTo?: string;
  reactions?: Record<string, string[]>; // emoji -> userIds
  editedAt?: Date;
  deletedAt?: Date;
}

// Media Attachment Interface
export interface MediaAttachment {
  id: string;
  filename: string;
  size: number;
  type: 'image' | 'video' | 'audio' | 'document';
  mime_type: string;
  preview_url?: string;
  download_url?: string;
  caption?: string;
  processing_status?: 'uploading' | 'uploaded' | 'processing' | 'ready' | 'error';
  upload_progress?: number;
}

// Message Creation Interface
export interface CreateMessageData {
  text: string;
  type: MessageType;
  sender: string;
  userId?: string;
  replyTo?: string;
  media?: MediaAttachment[];
}

// Message Update Interface
export interface UpdateMessageData {
  id: string;
  status?: MessageStatus;
  timestamps?: Partial<MessageTimestamps>;
  error?: string;
  retryCount?: number;
}

// Message Query Parameters
export interface MessageQueryParams {
  sessionId: string;
  chatboxId: string;
  limit?: number;
  before?: string;
  after?: string;
}

// Message Response from API
export interface MessageResponse {
  id: string;
  text: string;
  sender: string;
  type: MessageType;
  timestamps: MessageTimestamps;
  status: MessageStatus;
}

// Message Send Response
export interface SendMessageResponse {
  messageId: string;
  status: MessageStatus;
  timestamps: MessageTimestamps;
} 