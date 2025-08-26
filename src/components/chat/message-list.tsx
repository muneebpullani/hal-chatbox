import { useState, useEffect } from "react"
import { MessageBubble } from "./message-bubble"
import { AuthBubble } from "./auth-bubble"
import { SystemMessage } from "./system-message"
import { WorkflowEvent } from "./workflow-event"
// Legacy mutations kept for now
import { useRetryMessage, useSmartScrollToBottom } from "@/hooks/useMessages"
// New React Query messages hook
import { useMessages as useMessagesQuery } from "@/hooks"
import { useUser } from "@/contexts/UserContext"
import { useAuth } from "@/contexts/AuthContext"
import { useChatbox } from "@/contexts/ChatboxContext"

interface MessageListProps {
  tenantId?: string;
  onScrollToBottom?: () => void;
  isNearBottom?: boolean;
  showAuthPrompt?: boolean;
  onAuthPromptClose?: () => void;
}

export function MessageList({ 
  tenantId: _tenantId, 
  onScrollToBottom: _onScrollToBottom, 
  isNearBottom: _isNearBottom = true,
  showAuthPrompt: externalShowAuthPrompt,
  onAuthPromptClose
}: MessageListProps) {
  const { user } = useUser()
  const { user: firebaseUser } = useAuth()
  const { authToken } = useChatbox()
  const {
    messages,
    isLoading,
    error,
  } = useMessagesQuery({
    userId: user?.web_user_id || firebaseUser?.uid || '',
    authToken: authToken || '',
    userType: user?.user_type || 'guest',
    enabled: !!(user?.web_user_id || firebaseUser?.uid) && !!authToken,
  })
  const { signUpWithEmailAndPassword, signInWithEmailLink, isLoading: authLoading } = useAuth()
  const retryMessageMutation = useRetryMessage()
  // const markAsReadMutation = useMarkAsRead()
  const { scrollAreaRef, handleMessagesChange } = useSmartScrollToBottom()
  
  const [showAuthPrompt, setShowAuthPrompt] = useState(false)
  const [hasShownAuthPrompt, setHasShownAuthPrompt] = useState(false)
  
  // Debug logs - only when messages actually change
  useEffect(() => {
    // Log message statuses for debugging
    messages.forEach(msg => {
      if (msg.status === 'sending' || msg.status === 'sent' || msg.status === 'failed') {
        
      } else if (msg.status === 'delivered' || msg.status === 'read') {
        
      }
    });
  }, [messages.length, user?.web_user_id]);
  
  // Check if we should show auth prompt
  // Show for anonymous users after first message, or for any user if externally triggered
  const userMessages = messages.filter((msg) => msg.type === "user")
  const isAnonymous = firebaseUser?.isAnonymous || false
  const shouldShowAuthPrompt = (
    (isAnonymous && userMessages.length > 0 && !hasShownAuthPrompt && !showAuthPrompt) ||
    externalShowAuthPrompt
  )
  const finalShowAuthPrompt = externalShowAuthPrompt || showAuthPrompt

  const handleDismissAuth = () => {
    setShowAuthPrompt(false)
    setHasShownAuthPrompt(true)
    onAuthPromptClose?.()
  }

  // const handleSignUp = () => {
  //   console.log("Sign up clicked")
  //   setShowAuthPrompt(false)
  //   setHasShownAuthPrompt(true)
  // }

  const handleContinueAsGuest = () => {
    setShowAuthPrompt(false)
    setHasShownAuthPrompt(true)
  }

  const handleRetry = (messageId: string) => {
    console.log('MessageList - Retrying message:', messageId);
    retryMessageMutation.mutate(messageId)
  }

  // const handleMessageRead = (messageId: string) => {
  //   console.log('MessageList - Marking message as read:', messageId);
  //   markAsReadMutation.mutate(messageId)
  // }

  // Show auth prompt after first user message for anonymous users
  useEffect(() => {
    if (shouldShowAuthPrompt) {
      setShowAuthPrompt(true)
    }
  }, [shouldShowAuthPrompt])

  // Auto-scroll when message count changes
  useEffect(() => {
    handleMessagesChange(messages.length)
  }, [messages.length, handleMessagesChange])

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-4">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-2"></div>
          <p className="text-sm text-muted-foreground">Loading messages...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center justify-center p-4">
        <div className="text-center">
          <p className="text-sm text-destructive">Error loading messages: {error.toString()}</p>
        </div>
      </div>
    )
  }

  return (
    <div ref={scrollAreaRef} className="py-1 md:py-2 space-y-2">
      {messages.map((message) => {
        // Render different components based on message type
        switch (message.type) {
          case 'system':
            return <SystemMessage key={message.id} message={message} />
          case 'workflow':
            return <WorkflowEvent key={message.id} message={message} />
          default:
            return (
              <MessageBubble
                key={message.id}
                message={message}
                isOwnMessage={message.userId === user?.web_user_id}
                onRetry={handleRetry}
              />
            )
        }
      })}
      
      {finalShowAuthPrompt && (
        <AuthBubble
          onClose={handleDismissAuth}
          onSignUp={signUpWithEmailAndPassword}
          onSignInWithEmailLink={signInWithEmailLink}
          onContinueAsGuest={handleContinueAsGuest}
          isLoading={authLoading}
        />
      )}
    </div>
  )
} 