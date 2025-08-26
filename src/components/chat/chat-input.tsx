import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Send, Paperclip } from "lucide-react"
import { useState, useCallback, useRef } from "react"
import { VoiceRecorder } from "./voice-recorder"
import { AttachmentHandler } from "./attachment-handler"
import { useSendMessage } from "@/hooks/useMessages"
import { useUser } from "@/contexts/UserContext"
import { useChatbox } from "@/contexts/ChatboxContext"
import type { MediaFile } from "@/types/api.d"
import { MediaToast, parseMediaError } from "@/lib/media-utils"

interface FileAttachment {
  id: string
  file: File
  name: string
  size: string
  type: string
  url?: string
}

interface VoiceNote {
  id: string
  file: File
  duration: number
  blob: Blob
}

interface ChatInputProps {
  tenantId?: string;
}

export function ChatInput({}: ChatInputProps) {
  const [message, setMessage] = useState("")
  const [attachments, setAttachments] = useState<FileAttachment[]>([])
  const [mediaFiles, setMediaFiles] = useState<MediaFile[]>([])
  const [voiceNote, setVoiceNote] = useState<VoiceNote | null>(null)
  const [isRecording, setIsRecording] = useState(false)
  const [recordingTime, setRecordingTime] = useState(0)
  const [isSending, setIsSending] = useState(false)
  
  // Ref for attachment file input
  const attachmentFileInputRef = useRef<HTMLInputElement>(null)
  
  // Shared refs for voice recording
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const recordingIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const currentRecordingTimeRef = useRef<number>(0)
  
  const sendMessageMutation = useSendMessage()
  const { user, updateLastInteraction } = useUser()
  const { chatboxId, sendChatMessage } = useChatbox()

  const handleSend = useCallback(async () => {
    if (message.trim() || attachments.length > 0 || mediaFiles.length > 0 || voiceNote) {
      if (sendMessageMutation.isPending || isSending) return;
      
      console.log('ChatInput - Sending message:', message.trim());
      console.log('ChatInput - User:', user?.web_user_id);
      console.log('ChatInput - Media files:', mediaFiles);
      
      try {
        setIsSending(true);
        
        // Update user's last interaction
        updateLastInteraction();
        
        // Check if there are any media files that are still uploading
        const uploadingFiles = mediaFiles.filter(media => 
          media.processing_status === 'uploading' || media.processing_status === 'processing'
        );
        
        if (uploadingFiles.length > 0) {
          MediaToast.error('Please wait for all files to finish uploading before sending.');
          return;
        }
        
        // Check if there are any failed uploads
        const failedFiles = mediaFiles.filter(media => media.processing_status === 'error');
        if (failedFiles.length > 0) {
          MediaToast.error('Please remove failed uploads before sending.');
          return;
        }
        
        // Send message with media if available
        if (mediaFiles.length > 0) {
          // For now, send one message per media file with caption
          // TODO: Support multiple media files in a single message
          for (const mediaFile of mediaFiles) {
            if (!chatboxId || !user?.web_user_id) {
              throw new Error('Missing chatbox ID or user ID');
            }
            
            await sendChatMessage(
              message.trim() || '',
              {
                userName: user.name,
                userType: 'guest'
              },
              mediaFile.id,
              mediaFile.caption || ''
            );
            
            console.log('ChatInput - Message with media sent successfully');
          }
        } else if (message.trim()) {
          // Send text-only message
          await sendMessageMutation.mutateAsync(message.trim());
          console.log('ChatInput - Text message sent successfully');
        }
        
        // TODO: Handle voice notes and legacy attachments
        
        // Clear form after successful send
        setMessage("")
        setAttachments([])
        setMediaFiles([])
        setVoiceNote(null)
      } catch (error) {
        console.error("ChatInput - Error sending message:", error);
        MediaToast.error(`Failed to send message: ${parseMediaError(error)}`);
      } finally {
        setIsSending(false);
      }
    }
  }, [message, attachments, mediaFiles, voiceNote, sendMessageMutation, isSending, user, updateLastInteraction, chatboxId, sendChatMessage])

  const handleKeyPress = useCallback((e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }, [handleSend])

  return (
    <div className="px-2 md:px-4 mt-2 mb-4">
      {/* Unified Input Container */}
      <div className="border rounded-2xl w-full min-h-0 bg-background shadow-sm overflow-hidden"
           style={{
             display: 'flex',
             flexDirection: 'column',
              gap: (mediaFiles.length > 0 || attachments.length > 0) ? '6px' : '0px'
           }}>
        {/* Media Files Preview Area - Only show when there are media files */}
        {(mediaFiles.length > 0 || attachments.length > 0) && (
          <AttachmentHandler 
            attachments={attachments}
            onAttachmentsChange={setAttachments}
            mediaFiles={mediaFiles}
            onMediaFilesChange={setMediaFiles}
            chatboxId={chatboxId || ''}
            userId={user?.web_user_id || ''}
            disabled={isSending || !chatboxId || !user?.web_user_id}
            fileInputRef={attachmentFileInputRef}
            compact={true}
          />
        )}
        
        {/* Hidden AttachmentHandler for file input when no media */}
        {(mediaFiles.length === 0 && attachments.length === 0) && (
          <div className="hidden">
            <AttachmentHandler 
              attachments={attachments}
              onAttachmentsChange={setAttachments}
              mediaFiles={mediaFiles}
              onMediaFilesChange={setMediaFiles}
              chatboxId={chatboxId || ''}
              userId={user?.web_user_id || ''}
              disabled={isSending || !chatboxId || !user?.web_user_id}
              fileInputRef={attachmentFileInputRef}
            />
          </div>
        )}

        {/* Main Input Area - Text OR Voice (Mutually Exclusive) */}
        <div className="min-h-[40px] flex items-center w-full px-3 py-1">
          {(!voiceNote && !isRecording) ? (
            <Input
              placeholder="Ask anything"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              className="w-full border-0 shadow-none focus-visible:ring-0 px-3 py-2 flex-1 bg-transparent placeholder:text-base"
              style={{ backgroundColor: 'inherit' }}
            />
          ) : (
            <div className="w-full">
              <VoiceRecorder 
                onVoiceNoteChange={setVoiceNote}
                onRecordingChange={setIsRecording}
                showButton={false}
                isRecording={isRecording}
                voiceNote={voiceNote}
                recordingTime={recordingTime}
                onIsRecordingChange={setIsRecording}
                onVoiceNoteChangeInternal={setVoiceNote}
                onRecordingTimeChange={setRecordingTime}
                mediaRecorderRef={mediaRecorderRef}
                recordingIntervalRef={recordingIntervalRef}
                audioChunksRef={audioChunksRef}
                currentRecordingTimeRef={currentRecordingTimeRef}
              />
            </div>
          )}
        </div>

        {/* Bottom Action Bar */}
        <div className="flex items-center justify-between px-3 py-1 w-full">
          <div className="flex items-center gap-2">
            {/* Attachment Button */}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => attachmentFileInputRef.current?.click()}
              disabled={isSending || !chatboxId || !user?.web_user_id}
              className="h-9 w-9"
            >
              <Paperclip className="h-4 w-4" />
            </Button>
          </div>

          <div className="flex items-center gap-2">
            {/* Voice Button - Show when not recording and no voice note, disabled when text present */}
            {(!voiceNote && !isRecording) && (
              <VoiceRecorder 
                onVoiceNoteChange={setVoiceNote}
                onRecordingChange={setIsRecording}
                showButton={true}
                isRecording={isRecording}
                voiceNote={voiceNote}
                recordingTime={recordingTime}
                onIsRecordingChange={setIsRecording}
                onVoiceNoteChangeInternal={setVoiceNote}
                onRecordingTimeChange={setRecordingTime}
                mediaRecorderRef={mediaRecorderRef}
                recordingIntervalRef={recordingIntervalRef}
                audioChunksRef={audioChunksRef}
                currentRecordingTimeRef={currentRecordingTimeRef}
                disabled={!!message.trim()}
              />
            )}

            {/* Send Button - Always show, disabled when no content */}
            <Button
              size="icon"
              onClick={handleSend}
              disabled={
                sendMessageMutation.isPending || 
                isSending || 
                !chatboxId || 
                !user?.web_user_id ||
                (!message.trim() && attachments.length === 0 && mediaFiles.length === 0 && !voiceNote)
              }
              className="flex-shrink-0 h-9 w-9"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
} 