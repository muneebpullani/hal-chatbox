import { toast } from 'sonner';

// Error messages for media uploads
export const MEDIA_ERROR_MESSAGES = {
  INVALID_FILE_TYPE: 'Unsupported file type. Please upload images, videos, audio files, or documents.',
  FILE_TOO_LARGE: 'File size too large. Please check the size limits.',
  UPLOAD_FAILED: 'Upload failed. Please try again.',
  NETWORK_ERROR: 'Network error. Please check your connection and try again.',
  QUOTA_EXCEEDED: 'Storage quota exceeded. Please try again later.',
  PROCESSING_FAILED: 'File processing failed. Please try again.',
  INVALID_RESPONSE: 'Invalid response from server. Please try again.',
  UNAUTHORIZED: 'You are not authorized to upload files.',
  FORBIDDEN: 'File upload is not allowed for this chatbox.',
  RATE_LIMITED: 'Too many upload requests. Please wait and try again.',
  SERVER_ERROR: 'Server error. Please try again later.',
} as const;

// Success messages
export const MEDIA_SUCCESS_MESSAGES = {
  UPLOAD_SUCCESS: 'File uploaded successfully',
  UPLOAD_PROCESSING: 'File uploaded, processing...',
  PROCESSING_COMPLETE: 'File processing complete',
  CAPTION_UPDATED: 'Caption updated successfully',
  FILE_REMOVED: 'File removed successfully',
} as const;

// Helper to show media-related toasts
export class MediaToast {
  static success(message: string, options?: { duration?: number }) {
    toast.success(message, {
      duration: options?.duration || 3000,
    });
  }

  static error(message: string, options?: { duration?: number; action?: { label: string; onClick: () => void } }) {
    toast.error(message, {
      duration: options?.duration || 5000,
      action: options?.action,
    });
  }

  static loading(message: string, options?: { id?: string }) {
    return toast.loading(message, {
      id: options?.id,
    });
  }

  static dismiss(id?: string) {
    toast.dismiss(id);
  }

  static promise<T>(
    promise: Promise<T>,
    messages: {
      loading: string;
      success: string | ((data: T) => string);
      error: string | ((error: any) => string);
    }
  ) {
    return toast.promise(promise, messages);
  }
}

// Parse error messages from API responses
export function parseMediaError(error: any): string {
  if (!error) return MEDIA_ERROR_MESSAGES.UPLOAD_FAILED;

  // Handle API error responses
  if (error.response?.status) {
    switch (error.response.status) {
      case 400:
        if (error.response.data?.detail?.includes('Unsupported file type')) {
          return MEDIA_ERROR_MESSAGES.INVALID_FILE_TYPE;
        }
        if (error.response.data?.detail?.includes('File too large')) {
          return MEDIA_ERROR_MESSAGES.FILE_TOO_LARGE;
        }
        return error.response.data?.detail || MEDIA_ERROR_MESSAGES.UPLOAD_FAILED;
      
      case 401:
        return MEDIA_ERROR_MESSAGES.UNAUTHORIZED;
      
      case 403:
        return MEDIA_ERROR_MESSAGES.FORBIDDEN;
      
      case 413:
        return MEDIA_ERROR_MESSAGES.FILE_TOO_LARGE;
      
      case 429:
        return MEDIA_ERROR_MESSAGES.RATE_LIMITED;
      
      case 500:
      case 502:
      case 503:
      case 504:
        return MEDIA_ERROR_MESSAGES.SERVER_ERROR;
      
      default:
        return error.response.data?.detail || MEDIA_ERROR_MESSAGES.UPLOAD_FAILED;
    }
  }

  // Handle network errors
  if (error.code === 'NETWORK_ERROR' || error.message?.includes('Network')) {
    return MEDIA_ERROR_MESSAGES.NETWORK_ERROR;
  }

  // Handle quota errors
  if (error.message?.includes('quota') || error.message?.includes('storage')) {
    return MEDIA_ERROR_MESSAGES.QUOTA_EXCEEDED;
  }

  // Handle timeout errors
  if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
    return MEDIA_ERROR_MESSAGES.NETWORK_ERROR;
  }

  // Return error message if available, otherwise generic message
  return error.message || MEDIA_ERROR_MESSAGES.UPLOAD_FAILED;
}

// File size formatting utility
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// Generate a unique ID for media files
export function generateMediaId(): string {
  return `media_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// Check if a file is an image
export function isImageFile(mimeType: string): boolean {
  return mimeType.startsWith('image/');
}

// Check if a file is a video
export function isVideoFile(mimeType: string): boolean {
  return mimeType.startsWith('video/');
}

// Check if a file is an audio file
export function isAudioFile(mimeType: string): boolean {
  return mimeType.startsWith('audio/');
}

// Check if a file is a document
export function isDocumentFile(mimeType: string): boolean {
  return mimeType.startsWith('application/') || mimeType.startsWith('text/');
}

// Get file type category
export function getFileTypeCategory(mimeType: string): 'image' | 'video' | 'audio' | 'document' | 'unknown' {
  if (isImageFile(mimeType)) return 'image';
  if (isVideoFile(mimeType)) return 'video';
  if (isAudioFile(mimeType)) return 'audio';
  if (isDocumentFile(mimeType)) return 'document';
  return 'unknown';
}

// Create a media file object from File
export function createMediaFileFromFile(file: File): {
  id: string;
  filename: string;
  size: number;
  type: 'image' | 'video' | 'audio' | 'document';
  mime_type: string;
  processing_status: 'uploading';
  upload_progress: 0;
} {
  return {
    id: generateMediaId(),
    filename: file.name,
    size: file.size,
    type: getFileTypeCategory(file.type) as any,
    mime_type: file.type,
    processing_status: 'uploading',
    upload_progress: 0,
  };
}


