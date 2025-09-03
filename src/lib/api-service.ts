import axios, { type AxiosInstance, type AxiosResponse } from 'axios';
import type { ChatboxIdResponse, WebChatMessage, SendMessageResponse, ApiError, GuestUserRequest, GuestUserResponse, UserMessagesResponse, HandoffRequest, HandoffResponse, MediaUploadResponse, MediaUploadParams, MediaUpdateCaptionParams, MediaDeleteParams } from '@/types/api.d';
import { HandoffMode } from '@/types/api.d';
import { getAppConfig } from './env-validator';
import { auth } from './firebase';

// Get the API base URL from config
const { apiBaseUrl: API_BASE_URL } = getAppConfig();

// Create axios instance with default configuration
const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000, // 10 seconds timeout
  headers: {
    'Content-Type': 'application/json',
    // Add authorization header if needed
    // 'Authorization': `Bearer ${token}`,
  },
});

// Request interceptor for logging
apiClient.interceptors.request.use(
  (config) => {
    console.log(`🚀 API Request: ${config.method?.toUpperCase()} ${config.url}`);
    return config;
  },
  (error) => {
    console.error('❌ Request Error:', error);
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    console.log(`✅ API Response: ${response.status} ${response.config.url}`);
    return response;
  },
  (error) => {
    console.error('❌ Response Error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);

/**
 * Get Firebase ID token for authentication
 * @returns Promise with Firebase ID token or null
 */
export async function getFirebaseIdToken(): Promise<string | null> {
  try {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      console.log('No Firebase user available for ID token');
      return null;
    }
    
    const idToken = await currentUser.getIdToken();
    console.log('Firebase ID token obtained successfully');
    return idToken;
  } catch (error) {
    console.error('Error getting Firebase ID token:', error);
    return null;
  }
}

/**
 * Get chatbox ID for a specific tenant
 * @param tenantId - The tenant ID from the URL
 * @returns Promise with chatbox ID response
 */
export async function getChatboxId(tenantId: string): Promise<ChatboxIdResponse> {
  try {
    const response = await apiClient.get<ChatboxIdResponse>(`/chatbox/${tenantId}/id`);
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const errorData = error.response?.data as ApiError;
      throw new Error(errorData?.detail || error.message);
    }
    console.error('Error fetching chatbox ID:', error);
    throw error;
  }
}

/**
 * Send a message to the chatbox
 * @param messageData - The message data to send
 * @param authToken - Optional auth token for authorization
 * @returns Promise with send message response
 */
export async function sendMessage(messageData: WebChatMessage, authToken?: string): Promise<SendMessageResponse> {
  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    
    if (authToken) {
      headers['Authorization'] = `Bearer ${authToken}`;
    }
    
    // Get Firebase ID token for authentication
    const firebaseIdToken = await getFirebaseIdToken();
    if (firebaseIdToken) {
      messageData.firebase_token = firebaseIdToken;
      console.log('API Service - Firebase ID token included in message');
      console.log('API Service - Firebase ID token length:', firebaseIdToken.length);
    } else {
      console.log('API Service - No Firebase ID token available');
    }

    // Get FCM token from localStorage if not already set
    if (!messageData.fcm_token) {
      const storedFcmToken = localStorage.getItem('fcmToken');
      if (storedFcmToken) {
        messageData.fcm_token = storedFcmToken;
        console.log('API Service - FCM token loaded from localStorage');
      }
    }
    
    // Get session ID from localStorage (can be null)
    const sessionId = getSessionId();
    if (sessionId) {
      messageData.session_id = sessionId;
    }
    
    // Log FCM token status for debugging
    console.log('API Service - Sending message with FCM token:', messageData.fcm_token ? 'present' : 'not available');
    console.log('API Service - Device info included:', !!messageData.device_info);
    
    const response = await apiClient.post<SendMessageResponse>('/web-chat/send-message', messageData, {
      headers,
    });
    
    // Update session ID from response if provided
    if (response.data.session_id) {
      setSessionId(response.data.session_id);
      console.log('Updated session ID from response:', response.data.session_id);
    }
    
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const errorData = error.response?.data as ApiError;
      throw new Error(errorData?.detail || error.message);
    }
    console.error('Error sending message:', error);
    throw error;
  }
}

/**
 * Fetch messages for a chatbox session
 * @param params - Query parameters for fetching messages
 * @returns Promise with messages array
 */
export async function fetchMessages(params: {
  sessionId: string;
  chatboxId: string;
  limit?: number;
  before?: string;
  after?: string;
}): Promise<any[]> {
  try {
    const response = await apiClient.get(`/web-chat/messages`, {
      params: {
        session_id: params.sessionId,
        chatbox_id: params.chatboxId,
        limit: params.limit || 50,
        before: params.before,
        after: params.after,
      }
    });
    return response.data.messages || [];
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const errorData = error.response?.data as ApiError;
      throw new Error(errorData?.detail || error.message);
    }
    console.error('Error fetching messages:', error);
    throw error;
  }
}

/**
 * Get session ID from localStorage or return null if not exists
 * @returns Session ID string or null
 */
export function getSessionId(): string | null {
  return localStorage.getItem('chat_session_id');
}

/**
 * Set session ID in localStorage
 * @param sessionId - The session ID to store
 */
export function setSessionId(sessionId: string): void {
  localStorage.setItem('chat_session_id', sessionId);
}

/**
 * Clear session ID from localStorage
 */
export function clearSessionId(): void {
  localStorage.removeItem('chat_session_id');
}

/**
 * Get browser information for the current session
 * @returns Browser info object
 */
export function getBrowserInfo(): Record<string, any> {
  return {
    userAgent: navigator.userAgent,
    language: navigator.language,
    platform: navigator.platform,
    screenWidth: window.screen.width,
    screenHeight: window.screen.height,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    timestamp: Date.now(),
  };
} 

/**
 * Handle guest user request (create or find user)
 * @param requestData - The user request data
 * @param authToken - Auth token for authorization
 * @returns Promise with guest user response
 */
export async function handleGuestUserRequest(
  requestData: GuestUserRequest,
  authToken: string
): Promise<GuestUserResponse> {
  try {
    const response = await apiClient.post<GuestUserResponse>('/web-chat/user', requestData, {
      headers: {
        'Authorization': `Bearer ${authToken}`,
      },
    });
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const errorData = error.response?.data as ApiError;
      throw new Error(errorData?.detail || error.message);
    }
    console.error('Error handling guest user request:', error);
    throw error;
  }
} 

/**
 * Fetch user messages from the API
 * @param params - Parameters for fetching user messages
 * @returns Promise with user messages response
 */
export async function fetchUserMessages(params: {
  userId: string;
  userType?: string;
  limit?: number;
  offset?: number;
  includeAiResponses?: boolean;
  includeHumanResponses?: boolean;
  authToken: string;
}): Promise<UserMessagesResponse> {
  try {
    const response = await apiClient.get(`/web-chat/user/${params.userId}/messages`, {
      headers: {
        'Authorization': `Bearer ${params.authToken}`,
      },
      params: {
        user_type: params.userType || 'guest',
        limit: params.limit || 50,
        offset: params.offset || 0,
        include_ai_responses: params.includeAiResponses !== false,
        include_human_responses: params.includeHumanResponses !== false,
      }
    });
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const errorData = error.response?.data as ApiError;
      throw new Error(errorData?.detail || error.message);
    }
    console.error('Error fetching user messages:', error);
    throw error;
  }
}



/**
 * Request handoff to human agent
 * @param params - Parameters for handoff request
 * @returns Promise with handoff response
 */
export async function requestHandoff(params: {
  chatId: string;
  tenantId: string;
  reason: string;
  mode?: HandoffMode;
  teamId?: string;
  authToken: string;
}): Promise<HandoffResponse> {
  try {
    const handoffData: HandoffRequest = {
      tenant_id: params.tenantId,
      reason: params.reason,
      mode: params.mode || HandoffMode.REQUEST_WITH_AI_RESPONSE,
      team_id: params.teamId,
    };

    const response = await apiClient.post<HandoffResponse>(
      `/chat/${params.chatId}/handoff/request`,
      handoffData,
      {
        headers: {
          'Authorization': `Bearer ${params.authToken}`,
        },
      }
    );
    
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const errorData = error.response?.data as ApiError;
      throw new Error(errorData?.detail || error.message);
    }
    console.error('Error requesting handoff:', error);
    throw error;
  }
}

/**
 * Get current handoff status for a chat
 * @param params - Parameters for getting handoff status
 * @returns Promise with handoff status
 */
export async function getHandoffStatus(params: {
  chatId: string;
  tenantId: string;
  authToken: string;
}): Promise<{
  handoff_status: 'none' | 'pending' | 'queued' | 'accepted' | 'recently_cancelled';
  reason?: string;
  team_id?: string;
  priority?: string;
  assigned_agent_id?: string;
  request_id?: string;
  timestamp?: string;
}> {
  try {
    const response = await apiClient.get<{
      handoff_status: 'none' | 'pending' | 'queued' | 'accepted' | 'recently_cancelled';
      reason?: string;
      team_id?: string;
      priority?: string;
      assigned_agent_id?: string;
      request_id?: string;
      timestamp?: string;
    }>(
      `/chat/${params.chatId}/handoff/status?tenant_id=${params.tenantId}`,
      {
        headers: {
          'Authorization': `Bearer ${params.authToken}`,
        },
      }
    );
    
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const errorData = error.response?.data as ApiError;
      throw new Error(errorData?.detail || error.message);
    }
    console.error('Error getting handoff status:', error);
    throw error;
  }
}

/**
 * Cancel a pending handoff request
 * @param params - Parameters for canceling handoff
 * @returns Promise with cancel response
 */
export async function cancelHandoff(params: {
  chatId: string;
  tenantId: string;
  reason: string;
  authToken: string;
}): Promise<{ status: string; message: string }> {
  try {
    const response = await apiClient.post<{ status: string; message: string }>(
      `/chat/${params.chatId}/handoff/cancel`,
      {
        tenant_id: params.tenantId,
        reason: params.reason
      },
      {
        headers: {
          'Authorization': `Bearer ${params.authToken}`,
        },
      }
    );
    
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const errorData = error.response?.data as ApiError;
      throw new Error(errorData?.detail || error.message);
    }
    console.error('Error canceling handoff:', error);
    throw error;
  }
}

/**
 * Upload media file to the server
 * @param params - Parameters for media upload
 * @returns Promise with media upload response
 */
export async function uploadMedia(params: MediaUploadParams): Promise<MediaUploadResponse> {
  try {
    const formData = new FormData();
    formData.append('file', params.file);
    formData.append('chatbox_id', params.chatbox_id);
    formData.append('user_id', params.user_id);
    formData.append('quality', params.quality || 'auto');
    if (params.caption) {
      formData.append('caption', params.caption);
    }

    const response = await apiClient.post<MediaUploadResponse>('/web-chat/upload-media', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const errorData = error.response?.data as ApiError;
      throw new Error(errorData?.detail || error.message);
    }
    console.error('Error uploading media:', error);
    throw error;
  }
}

/**
 * Update media caption
 * @param params - Parameters for updating caption
 * @returns Promise with updated media response
 */
export async function updateMediaCaption(params: MediaUpdateCaptionParams): Promise<{ success: boolean }> {
  try {
    const response = await apiClient.put(`/web-chat/media/${params.media_id}/caption`, {
      caption: params.caption,
    });
    
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const errorData = error.response?.data as ApiError;
      throw new Error(errorData?.detail || error.message);
    }
    console.error('Error updating media caption:', error);
    throw error;
  }
}

/**
 * Delete media file
 * @param params - Parameters for deleting media
 * @returns Promise with deletion response
 */
export async function deleteMedia(params: MediaDeleteParams): Promise<{ success: boolean }> {
  try {
    const response = await apiClient.delete(`/web-chat/media/${params.media_id}`);
    
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const errorData = error.response?.data as ApiError;
      throw new Error(errorData?.detail || error.message);
    }
    console.error('Error deleting media:', error);
    throw error;
  }
}

/**
 * Get supported file types and size limits
 * @returns Object with file type restrictions
 */
export function getMediaRestrictions() {
  return {
    supportedTypes: {
      image: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
      audio: ['audio/mp3', 'audio/ogg', 'audio/wav', 'audio/m4a'],
      video: ['video/mp4', 'video/webm', 'video/mov', 'video/3gp'],
      document: ['application/pdf', 'text/plain', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
    },
    maxSizes: {
      image: 50 * 1024 * 1024, // 50MB
      audio: 50 * 1024 * 1024, // 50MB
      video: 100 * 1024 * 1024, // 100MB
      document: 50 * 1024 * 1024, // 50MB
    }
  };
}

/**
 * Temporary shim for React Query messages hook.
 * Replace with a real implementation that fetches messages for the given chat/user id.
 * Keeping it minimal to unblock runtime errors while we migrate to the new hooks.
 */
export async function getMessages(_chatId: string): Promise<any[]> {
  console.warn('getMessages not yet implemented. Returning empty message list.');
  return [];
}

/**
 * Validate file before upload
 * @param file - File to validate
 * @returns Validation result
 */
export function validateMediaFile(file: File): { isValid: boolean; error?: string; type?: string } {
  const restrictions = getMediaRestrictions();
  
  // Determine file type category
  let fileCategory: string | null = null;
  for (const [category, types] of Object.entries(restrictions.supportedTypes)) {
    if (types.includes(file.type)) {
      fileCategory = category;
      break;
    }
  }
  
  if (!fileCategory) {
    return {
      isValid: false,
      error: `Unsupported file type: ${file.type}. Supported types: Images (JPG, PNG, WebP, GIF), Audio (MP3, OGG, WAV, M4A), Video (MP4, WebM, MOV, 3GP), Documents (PDF, TXT, DOC, DOCX)`
    };
  }
  
  const maxSize = restrictions.maxSizes[fileCategory as keyof typeof restrictions.maxSizes];
  if (file.size > maxSize) {
    const maxSizeMB = Math.round(maxSize / (1024 * 1024));
    return {
      isValid: false,
      error: `File size too large. Maximum size for ${fileCategory} files: ${maxSizeMB}MB`
    };
  }
  
  return {
    isValid: true,
    type: fileCategory
  };
} 