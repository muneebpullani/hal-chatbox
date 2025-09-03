import { Card } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { ChatHeader } from "./chat-header"
import { MessageList } from "./message-list"
import { ChatInput } from "./chat-input"
import { useChatbox } from "@/contexts/ChatboxContext"
import { useSmartScrollToBottom } from "@/hooks/useMessages"
import { AlertCircle, Loader2 } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { useEffect, useRef, useState } from "react"
import { useMessages } from "@/hooks/useMessages"
import { Button } from "@/components/ui/button"
import { ChevronDown } from "lucide-react"
import { NotificationPrompt } from "./notification-prompt"
import { useFCM } from "@/contexts/FCMContext"

interface ChatContainerProps {
  tenantId?: string;
}

export function ChatContainer({ tenantId }: ChatContainerProps) {
  const { isLoading, error } = useChatbox()
  const { messages } = useMessages()
  const { scrollAreaRef, handleMessagesChange, scrollToBottomNow, scrollToBottom, isNearBottom } = useSmartScrollToBottom()
  const { showNotificationPrompt, requestNotifications, dismissNotificationPrompt } = useFCM()
  const [newMessageCount, setNewMessageCount] = useState(0)
  const lastCountRef = useRef(0)
  const didInitRef = useRef(false)
  const [showAuthPrompt, setShowAuthPrompt] = useState(false)

  // Handle message count changes for auto-scroll and badge
  useEffect(() => {
    const prev = lastCountRef.current
    const curr = messages.length
    const delta = Math.max(0, curr - prev)

    handleMessagesChange(curr)

    if (delta > 0) {
      if (!isNearBottom) setNewMessageCount((c) => c + delta)
      else setNewMessageCount(0)
    }
    lastCountRef.current = curr
  }, [messages.length, handleMessagesChange, isNearBottom])

  // Initial scroll once when first messages arrive
  useEffect(() => {
    if (!didInitRef.current && messages.length > 0) {
      didInitRef.current = true
      scrollToBottomNow()
    }
  }, [messages.length, scrollToBottomNow])

  // Clear badge when user returns to bottom
  useEffect(() => {
    if (isNearBottom && newMessageCount > 0) setNewMessageCount(0)
  }, [isNearBottom, newMessageCount])

  const shouldShowScrollButton = !isNearBottom && messages.length > 0;

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center p-2">
        <Card className="w-full max-w-4xl h-full flex flex-col overflow-hidden">
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">Loading chatbox...</p>
            </div>
          </div>
        </Card>
      </div>
    )
  }

  if (error) {
    return (
      <div className="h-screen flex items-center justify-center p-2">
        <Card className="w-full max-w-4xl h-full flex flex-col overflow-hidden">
          <div className="flex-1 flex items-center justify-center p-4">
            <Alert className="max-w-md">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                {error}
              </AlertDescription>
            </Alert>
          </div>
        </Card>
      </div>
    )
  }

  return (
    <div className="h-screen flex items-center justify-center p-0 md:p-2">
      <Card className="w-full max-w-4xl h-full flex flex-col overflow-hidden relative rounded-none md:rounded-lg gap-0 py-0 md:py-1">
        <ChatHeader 
          tenantId={tenantId} 
          onShowAuthPrompt={() => setShowAuthPrompt(true)}
        />
        <ScrollArea className="flex-1 min-h-[300px] relative px-2 md:px-4">
          <div ref={scrollAreaRef} className="">
            {showNotificationPrompt && (
              <NotificationPrompt
                onDismiss={dismissNotificationPrompt}
                onEnable={requestNotifications}
                onSkip={dismissNotificationPrompt}
              />
            )}
            <MessageList 
              tenantId={tenantId} 
              onScrollToBottom={scrollToBottomNow}
              isNearBottom={isNearBottom}
              showAuthPrompt={showAuthPrompt}
              onAuthPromptClose={() => setShowAuthPrompt(false)}
            />
          </div>
          {!isNearBottom && (
            <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-4 bg-gradient-to-t from-background/80 via-background/40 to-transparent" />
          )}

          {/* Scroll to bottom button inside the scroll area to avoid overlapping input */}
          {shouldShowScrollButton && (
            <div className="absolute bottom-3 md:bottom-4 left-0 right-0 z-30 pointer-events-none">
              <div className="flex justify-end pr-2 md:pr-4 pointer-events-auto">
                <Button
                  onClick={() => { scrollToBottom('smooth'); setNewMessageCount(0) }}
                  size="sm"
                  className="rounded-full w-9 h-9 p-0 shadow-lg bg-primary hover:bg-primary/90 text-primary-foreground transition-all duration-200 hover:scale-110"
                  title="Scroll to bottom"
                >
                  <ChevronDown className="h-4 w-4" />
                </Button>
                {newMessageCount > 0 && (
                  <span className="-ml-3 -mt-2 inline-flex items-center justify-center h-4 min-w-4 px-1 rounded-full bg-destructive text-destructive-foreground text-[10px] font-medium shadow">
                    {newMessageCount > 99 ? '99+' : newMessageCount}
                  </span>
                )}
              </div>
            </div>
          )}
        </ScrollArea>
        
        <div className="flex-shrink-0 px-0 relative z-30 mt-1 md:mt-2">
          <ChatInput tenantId={tenantId} />
        </div>
      </Card>
    </div>
  )
} 