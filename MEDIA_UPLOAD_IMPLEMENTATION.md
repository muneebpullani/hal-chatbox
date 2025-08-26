# Media Upload Implementation

This document outlines the complete media upload functionality that has been implemented in the HAL Chatbox application.

## 🚀 Features Implemented

### 1. Core Media Upload API Integration
- **File Upload Endpoint**: Integrated with `/web-chat/upload-media` endpoint
- **Media Management**: Support for caption updates and file deletion
- **File Validation**: Client-side validation for file types and sizes
- **Quality Settings**: Support for 'high', 'auto', and 'compressed' quality options

### 2. Supported File Types
- **Images**: JPG, PNG, WebP, GIF (max 50MB)
- **Audio**: MP3, OGG, WAV, M4A (max 50MB) 
- **Video**: MP4, WebM, MOV, 3GP (max 100MB)
- **Documents**: PDF, TXT, DOC, DOCX (max 50MB)

### 3. UI/UX Components

#### MediaPreview Component (`src/components/chat/media-preview.tsx`)
- **Individual Media Preview**: Shows uploaded files with processing status
- **Caption Editing**: Click-to-edit captions for media files
- **Progress Indicators**: Visual feedback for upload and processing status
- **Media Type Icons**: Different icons for different file types
- **Compact Mode**: Condensed view for chat input area

#### Enhanced AttachmentHandler (`src/components/chat/attachment-handler.tsx`)
- **File Selection**: Multi-file upload support
- **Immediate Upload**: Files are uploaded as soon as they're selected
- **Progress Tracking**: Real-time upload progress with Firebase integration
- **Error Handling**: Comprehensive error messages and retry capabilities
- **Preview Functionality**: Modal previews for different media types

#### Updated MessageBubble (`src/components/chat/message-bubble.tsx`)
- **Media Display**: Renders different media types appropriately
- **Image Previews**: Click to expand images
- **Video Players**: Embedded video controls
- **Audio Players**: Custom audio controls with play/pause
- **Document Links**: Download buttons for documents
- **Caption Display**: Shows media captions below content

### 4. Enhanced Chat Input (`src/components/chat/chat-input.tsx`)
- **Media Integration**: Supports sending messages with media attachments
- **Upload Validation**: Prevents sending messages with failed uploads
- **Progress Awareness**: Waits for uploads to complete before sending
- **Multi-media Support**: Can send multiple media files in one message

### 5. Backend Progress Tracking

#### useMediaProgress Hook (`src/hooks/useMediaProgress.ts`)
- **Server-Sent Events**: Uses EventSource to connect to `/web-chat/progress-stream/{media_id}`
- **Real-time Updates**: Streams progress updates directly from your backend
- **Status Tracking**: Monitors upload, processing, and completion states
- **Error Handling**: Captures and reports connection issues

### 6. Enhanced Error Handling (`src/lib/media-utils.ts`)
- **Comprehensive Error Messages**: User-friendly error descriptions
- **Error Classification**: Different messages for different error types
- **Toast Notifications**: Consistent notification system using Sonner
- **Retry Mechanisms**: Ability to retry failed operations

### 7. Type Safety
- **MediaFile Interface**: Comprehensive type definitions for media files
- **API Types**: Extended existing API types to support media uploads
- **Message Types**: Enhanced message interface to include media attachments

## 🔧 Technical Implementation Details

### API Service Extensions (`src/lib/api-service.ts`)
```typescript
// New functions added:
- uploadMedia(params: MediaUploadParams): Promise<MediaUploadResponse>
- updateMediaCaption(params: MediaUpdateCaptionParams): Promise<{success: boolean}>
- deleteMedia(params: MediaDeleteParams): Promise<{success: boolean}>
- validateMediaFile(file: File): {isValid: boolean; error?: string; type?: string}
- getMediaRestrictions(): Object with file type and size limits
```

### Context Updates (`src/contexts/ChatboxContext.tsx`)
```typescript
// Enhanced sendChatMessage to support media:
sendChatMessage(message: string, userData?: {...}, mediaId?: string, mediaCaption?: string)
```

### Utility Functions (`src/lib/media-utils.ts`)
```typescript
// Helper functions for media handling:
- MediaToast: Enhanced toast notification system
- parseMediaError(): Intelligent error message parsing
- formatFileSize(): Human-readable file size formatting
- createMediaFileFromFile(): Convert File to MediaFile object
- File type detection utilities
```

## 🎯 Usage Flow

### For Users:
1. **Upload**: Click the paperclip icon and select files
2. **Monitor**: Watch upload progress and processing status
3. **Caption**: Add captions to uploaded media files
4. **Send**: Click send to deliver message with media
5. **View**: Received messages display media content appropriately

### For Developers:
1. **File Selection**: Files are validated on selection
2. **Immediate Upload**: Files upload to server immediately
3. **Firebase Tracking**: Progress tracked via Firebase real-time database
4. **Local State**: Upload status reflected in local component state
5. **Message Integration**: Media IDs sent with messages to backend

## 📋 Configuration Requirements

### Environment Variables
Ensure these are properly configured:
- Firebase configuration for progress tracking
- API base URL for media endpoints
- FCM tokens for notifications

### Backend Requirements
The backend should support:
- `/web-chat/upload-media` endpoint
- `/web-chat/media/{id}/caption` endpoint (PUT)
- `/web-chat/media/{id}` endpoint (DELETE)
- Firebase real-time database for progress tracking

## 🔒 Security Features

- **File Type Validation**: Strict validation of allowed file types
- **Size Limits**: Enforced file size restrictions
- **User Authorization**: Media uploads tied to authenticated users
- **Temporary Storage**: Files automatically cleaned up after 2 hours if not sent

## 🚨 Error Scenarios Handled

- **Network Failures**: Retry mechanisms and user feedback
- **File Type Errors**: Clear messaging about supported formats
- **Size Limit Errors**: Specific messages about file size limits
- **Upload Failures**: Detailed error information and retry options
- **Processing Errors**: Status updates for background processing failures

## 🔄 Future Enhancements

The implementation is designed to support future features:
- **Drag & Drop**: Easy to add drag-and-drop file selection
- **Multiple Quality Options**: UI for selecting upload quality
- **Batch Operations**: Select and manage multiple files at once
- **Media Gallery**: History of uploaded media files
- **Advanced Previews**: PDF viewers, advanced audio/video controls

This implementation provides a complete, production-ready media upload system that integrates seamlessly with the existing HAL Chatbox application while maintaining excellent user experience and robust error handling.
