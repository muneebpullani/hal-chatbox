export interface ChatboxIdResponse {
  success: boolean;
  data: {
    auth_token: string | null;
    chatbox_id: string | null;
    status: 'not_configured' | 'no_token' | 'configured';
    message?: string;
    enabled?: boolean;
  };
}

export interface GuestUserRequest {
  web_user_id?: string;
  name?: string;
  browser_info?: Record<string, any>;
}

export interface GuestUserResponse {
  success: boolean;
  action: 'found' | 'created';
  user_type: string;
  data: {
    web_user_id: string;
    name: string;
    status: 'existing' | 'new';
  };
}

export interface WebChatMessage {
  chatbox_id: string;
  session_id?: string;
  message: string;
  firebase_token?: string; // Firebase ID token - backend verifies this and extracts UID
  user_name?: string;
  user_type?: string;
  browser_info?: Record<string, any>;
  referrer?: string;
  fcm_token?: string; // Firebase Cloud Messaging token for notifications
  device_info?: Record<string, any>; // Device information for FCM
  media_id?: string; // Media ID for uploaded files
  media_caption?: string; // Caption for media files
  user_id?: string; // User ID for media uploads
}

export interface SendMessageResponse {
  status: string;
  session_id: string;
  user_id: string;
  user_type: string;
  platform: string;
  session_status: string;
  session_created_at: number;
  message_count: number;
  message: string;
  note: string;
}

export interface ApiError {
  detail: string;
  status_code?: number;
}

export interface UserMessage {
  message_id: string;
  content: string;
  content_type: string;
  sender: {
    source: string;
    id: string;
    name: string;
  };
  timestamp: {
    sent: number;
    delivered: boolean;
    read: boolean;
  };
  platform: string;
  response_time: number | null;
  reactions: Record<string, any>;
  metadata: Record<string, any>;
}

export interface UserMessagesResponse {
  status: string;
  data: {
    user_id: string;
    user_type: string;
    chatbox_id: string;
    messages: UserMessage[];
    pagination: {
      total: number;
      limit: number;
      offset: number;
      has_more: boolean;
      total_pages: number;
      current_page: number;
    };
    filters: {
      include_ai_responses: boolean;
      include_human_responses: boolean;
      user_type: string;
    };
  };
}

// Handoff types
export enum HandoffMode {
  REQUEST_WITH_AI_RESPONSE = "request_with_ai_response",
  IMMEDIATE_ASSIGN = "immediate_assign"
}

export interface HandoffRequest {
  tenant_id: string;
  reason: string;
  mode: HandoffMode;
  team_id?: string;
}

export interface HandoffResponse {
  status: string;
  request_id: string;
}

// Media Upload Types
export interface MediaUploadResponse {
  success: boolean;
  media_id: string;
  preview_url: string;
  file_info: {
    filename: string;
    size: number;
    type: string;
    mime_type: string;
  };
  processing: {
    status: string;
    quality: string;
  };
}

export interface MediaUploadParams {
  file: File;
  chatbox_id: string;
  user_id: string;
  quality?: 'high' | 'auto' | 'compressed';
  caption?: string;
}

export interface MediaUpdateCaptionParams {
  media_id: string;
  caption: string;
}

export interface MediaDeleteParams {
  media_id: string;
}

export interface MediaProgressResponse {
  progress: number;
  status: 'uploading' | 'uploaded' | 'processing' | 'ready' | 'error';
  message?: string;
}

export type MediaQuality = 'high' | 'auto' | 'compressed';
export type MediaType = 'image' | 'video' | 'audio' | 'document';

export interface MediaFile {
  id: string;
  filename: string;
  size: number;
  type: MediaType;
  mime_type: string;
  preview_url?: string;
  download_url?: string;
  caption?: string;
  processing_status?: 'uploading' | 'uploaded' | 'processing' | 'ready' | 'error';
  upload_progress?: number;
} 