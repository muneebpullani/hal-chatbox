import React from 'react';
import { useQuery, useMutation, useQueryClient as useQueryClientHook } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-client';
import { fetchUserMessages } from '@/lib/api-service';
import type { 
  Message, 
  MessageQueryParams
} from '@/types/message';
import { convertApiMessagesToMessages, updateMessageStatus, convertChatMessageToMessage } from '@/lib/message-adapter';
import { useChatbox } from '@/contexts/ChatboxContext';
import { useUser } from '@/contexts/UserContext';
import { useAuth } from '@/contexts/AuthContext';
import { useFCM } from '@/contexts/FCMContext';
import { useCallback, useEffect, useRef, useState } from 'react'

// Unified query key helper (use the shared queryKeys from lib/query-client)

// Message deduplication utility
const deduplicateMessages = (existing: Message[], incoming: Message[]): Message[] => {
  const existingIds = new Set(existing.map(m => m.id));
  const newMessages = incoming.filter(m => !existingIds.has(m.id));
  return [...existing, ...newMessages].sort((a, b) => 
    a.timestamps.sentAt.getTime() - b.timestamps.sentAt.getTime()
  );
};

// Main messages hook using React Query
export function useMessages() {
  const queryClient = useQueryClientHook();
  const { user } = useUser();
  const { user: firebaseUser } = useAuth();
  const { authToken } = useChatbox();
  const { messages: firebaseMessages } = useFCM();
  
  // Use Firebase UID as primary identifier, fallback to web_user_id
  const userId = firebaseUser?.uid || user?.web_user_id || '';
  
  const queryKey = React.useMemo(() => queryKeys.messages(userId), [userId]);

  // Convert Firebase messages to Message format
  const convertedFirebaseMessages = React.useMemo(() => 
    firebaseMessages.map((fbMsg: any) => convertChatMessageToMessage(fbMsg)), 
    [firebaseMessages]
  );

  // Fetch messages from API
  const {
    isLoading: isLoadingHistory,
    error: fetchError,
    refetch: fetchMessageHistory,
  } = useQuery({
    queryKey,
    queryFn: async () => {
      if (!userId || !authToken) {
        throw new Error('User ID or auth token not available');
      }

      console.log('Fetching user messages');

      const response = await fetchUserMessages({
        userId: userId,
        userType: user?.user_type || 'guest',
        limit: 50,
        offset: 0,
        includeAiResponses: true,
        includeHumanResponses: true,
        authToken,
      });

      if (response.status === 'success' && response.data.messages) {
        const convertedMessages = convertApiMessagesToMessages(response.data.messages);
        console.log(`Fetched ${convertedMessages.length} messages`);
        return convertedMessages;
      }
      
      throw new Error('Failed to fetch messages');
    },
    enabled: !!userId && !!authToken,
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 10, // 10 minutes
    retry: (failureCount, error) => {
      // Retry up to 3 times for network errors, but not for auth errors
      if (failureCount >= 3) return false;
      if (error.message.includes('auth token not available')) return false;
      return true;
    },
  });

  // Sync Firebase messages to React Query cache
  React.useEffect(() => {
    if (userId && convertedFirebaseMessages.length > 0) {
      // Only add new response messages from Firebase (not user messages)
      const responseMessages = convertedFirebaseMessages.filter(fbMsg => 
        fbMsg.type !== 'user' // Only AI, human-agent, notification messages
      );
      
      if (responseMessages.length > 0) {
        console.log('useMessages - Adding response messages from Firebase:', responseMessages.length);
        const existingMessages = queryClient.getQueryData<Message[]>(queryKey) || [];
        const deduplicatedMessages = deduplicateMessages(existingMessages, responseMessages as Message[]);
        queryClient.setQueryData(queryKey, deduplicatedMessages);
      }
    }
  }, [convertedFirebaseMessages, userId, queryClient, queryKey]);

  // Get current messages from cache
  const messages = queryClient.getQueryData<Message[]>(queryKey) || [];

  return {
    messages,
    isLoading: false, // We'll handle loading states separately
    isLoadingHistory,
    error: fetchError?.message || null,
    hasMoreMessages: false, // TODO: Implement pagination
    fetchMessageHistory,
  };
}

// Send message mutation
export function useSendMessage() {
  const queryClient = useQueryClientHook();
  const { user } = useUser();
  const { user: firebaseUser } = useAuth();
  const { chatboxId, authToken, sendChatMessage } = useChatbox();
  const { fcmToken } = useFCM();
  
  // Use Firebase UID as primary identifier
  const userId = firebaseUser?.uid || user?.web_user_id || '';
  
  const queryKey = React.useMemo(() => queryKeys.messages(userId), [userId]);

  return useMutation({
    mutationFn: async (text: string) => {
      if (!chatboxId || !authToken) {
        throw new Error('Chatbox or auth token not available');
      }

      const response = await sendChatMessage(text, {
        userName: user?.name || 'Guest User',
        userType: user?.user_type || 'guest',
      }, undefined, undefined);

      if (response && response.status === 'accepted') {
        return { success: true };
      }
      
      throw new Error('Failed to send message');
    },
    onMutate: async (text) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey });

      // Create optimistic message
      const messageId = `temp-${Date.now()}-${Math.random()}`;
      const optimisticMessage: Message = {
        id: messageId,
        text,
        sender: 'user',
        userId: userId,
        type: 'user',
        status: 'sending',
        timestamps: {
          sentAt: new Date(),
        },
      };

      // Add optimistic message to cache
      const existingMessages = queryClient.getQueryData<Message[]>(queryKey) || [];
      queryClient.setQueryData(queryKey, [...existingMessages, optimisticMessage]);

      return { optimisticMessage };
    },
    onSuccess: (_, __, context) => {
      // Update optimistic message to sent status
      const existingMessages = queryClient.getQueryData<Message[]>(queryKey) || [];
      const updatedMessages = existingMessages.map(msg => 
        msg.id === context?.optimisticMessage.id 
          ? updateMessageStatus(msg, 'sent')
          : msg
      );
      queryClient.setQueryData(queryKey, updatedMessages);
    },
    onError: (_, __, context) => {
      // Update optimistic message to failed status
      const existingMessages = queryClient.getQueryData<Message[]>(queryKey) || [];
      const updatedMessages = existingMessages.map(msg => 
        msg.id === context?.optimisticMessage.id 
          ? updateMessageStatus(msg, 'failed')
          : msg
      );
      queryClient.setQueryData(queryKey, updatedMessages);
    },
  });
}

// Retry failed message
export function useRetryMessage() {
  const queryClient = useQueryClientHook();
  const { user } = useUser();
  const { user: firebaseUser } = useAuth();
  const sendMessageMutation = useSendMessage();
  
  const userId = firebaseUser?.uid || user?.web_user_id || '';
  
  const queryKey = React.useMemo(() => queryKeys.messages(userId), [userId]);

  return useMutation({
    mutationFn: async (messageId: string) => {
      const messages = queryClient.getQueryData<Message[]>(queryKey) || [];
      const message = messages.find(m => m.id === messageId);
      
      if (!message || message.status !== 'failed') {
        throw new Error('Message not found or not failed');
      }

      await sendMessageMutation.mutateAsync(message.text);
      
      // Remove the failed message
      const updatedMessages = messages.filter(msg => msg.id !== messageId);
      queryClient.setQueryData(queryKey, updatedMessages);
    },
  });
}

// Mark message as read
export function useMarkAsRead() {
  const queryClient = useQueryClientHook();
  const { user } = useUser();
  const { user: firebaseUser } = useAuth();
  
  const userId = firebaseUser?.uid || user?.web_user_id || '';
  
  const queryKey = React.useMemo(() => queryKeys.messages(userId), [userId]);

  return useMutation({
    mutationFn: async (messageId: string) => {
      // TODO: Implement API call to mark message as read
      return { messageId, status: 'read' };
    },
    onMutate: async (messageId) => {
      // Optimistically update the message status
      const existingMessages = queryClient.getQueryData<Message[]>(queryKey) || [];
      const updatedMessages = existingMessages.map(msg => 
        msg.id === messageId 
          ? updateMessageStatus(msg, 'read')
          : msg
      );
      queryClient.setQueryData(queryKey, updatedMessages);
    },
  });
}

// Load more messages (for pagination)
export function useLoadMoreMessages() {
  return useMutation({
    mutationFn: async () => {
      // TODO: Implement pagination when API supports it
      return { hasMore: false };
    },
  });
}

// Typing state management
export function useTypingState() {
  const [isTyping, setIsTyping] = React.useState(false);
  
  return {
    isTyping,
    setIsTyping,
  };
}

// Legacy hook for specific query parameters (kept for compatibility)
export function useMessagesWithParams(params: MessageQueryParams) {
  return useQuery({
    queryKey: queryKeys.messages(params.sessionId),
    queryFn: async () => {
      // TODO: Implement when API endpoint is available
      return [];
    },
    refetchInterval: 5000, // Poll every 5 seconds
    staleTime: 1000 * 30, // Consider data stale after 30 seconds
    enabled: false, // Disable for now since endpoint doesn't exist
  });
}

// Custom hook for smart scroll-to-bottom behavior
export function useSmartScrollToBottom() {
  const [isNearBottom, setIsNearBottom] = useState(true)
  const [isAtTop, setIsAtTop] = useState(true)
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const lastMessageCountRef = useRef(0)
  const isNearBottomRef = useRef(true)

  // Find the Radix ScrollArea viewport element
  const findViewport = useCallback(() => {
    // Try multiple selectors to find the viewport
    const viewport = scrollAreaRef.current?.closest('[data-radix-scroll-area-viewport]') ||
                    scrollAreaRef.current?.parentElement?.querySelector('[data-radix-scroll-area-viewport]') ||
                    scrollAreaRef.current?.parentElement?.querySelector('[data-slot="scroll-area-viewport"]') ||
                    scrollAreaRef.current?.closest('[data-slot="scroll-area-viewport"]')
    return viewport as HTMLElement
  }, [])

  // Check if user is near the bottom of the scroll area
  const checkIfNearBottom = useCallback(() => {
    const viewport = findViewport()
    if (!viewport) {
      return true
    }
    
    const { scrollTop, scrollHeight, clientHeight } = viewport
    const threshold = 200 // increased from 100 to 200 pixels from bottom
    const distanceFromBottom = scrollHeight - scrollTop - clientHeight
    const isNear = distanceFromBottom < threshold
    setIsNearBottom(isNear)
    isNearBottomRef.current = isNear
    setIsAtTop(scrollTop <= 4)
    return isNear
  }, [findViewport])

  // Scroll to bottom function
  const scrollToBottom = useCallback((behavior: ScrollBehavior = 'smooth') => {
    const viewport = findViewport()
    if (viewport) {
      // Hint the browser for smoother transform
      viewport.style.scrollBehavior = behavior
      if (behavior === 'auto') {
        viewport.scrollTop = viewport.scrollHeight
      } else {
        viewport.scrollTo({ top: viewport.scrollHeight, behavior: 'smooth' })
      }
    }
  }, [findViewport])

  // Manual scroll to bottom (can be called externally)
  const scrollToBottomNow = useCallback(() => {
    const viewport = findViewport()
    if (viewport) {
      viewport.scrollTop = viewport.scrollHeight
    }
  }, [findViewport])

  // Handle scroll events
  const handleScroll = useCallback(() => {
    checkIfNearBottom()
  }, [checkIfNearBottom])

  // Auto-scroll logic for messages
  const handleMessagesChange = useCallback((messageCount: number) => {
    const currentMessageCount = messageCount
    const previousMessageCount = lastMessageCountRef.current
    
    // On mount or when messages are first loaded, scroll to bottom
    if (currentMessageCount > 0 && previousMessageCount === 0) {
      // Use rAF to wait for layout, then jump without animation once
      requestAnimationFrame(() => scrollToBottom('auto'))
    }
    // When new messages are added and user is near bottom, scroll to bottom
    else if (currentMessageCount > previousMessageCount && isNearBottom) {
      // Smoothly scroll after layout commits
      requestAnimationFrame(() => scrollToBottom('smooth'))
    }
    
    lastMessageCountRef.current = currentMessageCount
  }, [isNearBottom, scrollToBottom, scrollToBottomNow])

  // Add scroll event listener to the viewport element with retry logic
  useEffect(() => {
    const attachScrollListener = () => {
      const viewport = findViewport()
      if (viewport) {
        viewport.addEventListener('scroll', handleScroll)

        // Observe size changes to auto-scroll when content grows
        const observer = new ResizeObserver(() => {
          if (isNearBottomRef.current) {
            requestAnimationFrame(() => scrollToBottom('smooth'))
          }
        })
        observer.observe(viewport)
        return () => {
          viewport.removeEventListener('scroll', handleScroll)
          observer.disconnect()
        }
      } else {
        // Retry after a short delay
        setTimeout(attachScrollListener, 100)
      }
    }

    // Initial attempt
    const cleanup = attachScrollListener()
    
    // Also try again after a delay to ensure DOM is ready
    const retryTimer = setTimeout(attachScrollListener, 500)
    
    return () => {
      cleanup?.()
      clearTimeout(retryTimer)
    }
  }, [handleScroll, findViewport])

  return {
    scrollAreaRef,
    isNearBottom,
    isAtTop,
    scrollToBottom,
    scrollToBottomNow,
    handleMessagesChange,
    handleScroll
  }
}

 