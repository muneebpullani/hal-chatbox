import { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import type { ReactNode } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useFCM } from './FCMContext';
import { useUser } from './UserContext';
import { useChatbox } from './ChatboxContext';
import type { Message, CreateMessageData, UpdateMessageData } from '@/types/message';
import { convertChatMessageToMessage, updateMessageStatus, convertApiMessagesToMessages } from '@/lib/message-adapter';
import { fetchUserMessages } from '@/lib/api-service';

interface MessageContextType {
  messages: Message[];
  isLoading: boolean;
  isLoadingHistory: boolean;
  error: string | null;
  sendMessage: (text: string) => Promise<void>;
  retryMessage: (messageId: string) => Promise<void>;
  markAsRead: (messageId: string) => Promise<void>;
  loadMoreMessages: () => Promise<void>;
  hasMoreMessages: boolean;
  isTyping: boolean;
  setIsTyping: (typing: boolean) => void;
  fetchMessageHistory: () => Promise<void>;
  addSystemMessage: (text: string) => void;
}

const MessageContext = createContext<MessageContextType | undefined>(undefined);

interface MessageProviderProps {
  children: ReactNode;
}

// Message deduplication utility
const deduplicateMessages = (existing: Message[], incoming: Message[]): Message[] => {
  const existingIds = new Set(existing.map(m => m.id));
  const newMessages = incoming.filter(m => !existingIds.has(m.id));
  return [...existing, ...newMessages].sort((a, b) => 
    a.timestamps.sentAt.getTime() - b.timestamps.sentAt.getTime()
  );
};

// Convert Firebase message to Message format using the adapter
const convertFirebaseMessage = (firebaseMsg: any): Message => {
  return convertChatMessageToMessage(firebaseMsg);
};

export function MessageProvider({ children }: MessageProviderProps) {
  const queryClient = useQueryClient();
  const { messages: firebaseMessages, sendMessage: firebaseSendMessage } = useFCM();
  const { user } = useUser();
  const { chatboxId, authToken, sendChatMessage } = useChatbox();
  
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMoreMessages, setHasMoreMessages] = useState(true);
  const [isTyping, setIsTyping] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [hasFetchedHistory, setHasFetchedHistory] = useState(false);

  // Convert Firebase messages to Message format
  const convertedFirebaseMessages = useMemo(() => 
    firebaseMessages.map(convertChatMessageToMessage), 
    [firebaseMessages]
  );

  // Fetch message history on start
  const fetchMessageHistory = useCallback(async () => {
    if (!user?.web_user_id || !authToken || hasFetchedHistory) {
      console.log('MessageContext - Cannot fetch history: missing user/auth token or already fetched');
      return;
    }

    try {
      setIsLoadingHistory(true);
      setError(null);
      console.log('MessageContext - Fetching message history for user:', user.web_user_id);

      const response = await fetchUserMessages({
        userId: user.web_user_id,
        userType: user.user_type,
        limit: 50,
        offset: 0,
        includeAiResponses: true,
        includeHumanResponses: true,
        authToken,
      });

      if (response.status === 'success' && response.data.messages) {
        const apiMessages = convertApiMessagesToMessages(response.data.messages);
        console.log('MessageContext - Fetched', apiMessages.length, 'messages from API');

        // Update cache with fetched messages
        const queryKey = ['messages', user.web_user_id];
        queryClient.setQueryData(queryKey, apiMessages);
        setMessages(apiMessages);
        setHasMoreMessages(response.data.pagination.has_more);
      } else {
        console.warn('MessageContext - API response was not successful:', response);
      }
      
      setHasFetchedHistory(true);
    } catch (err) {
      console.error('MessageContext - Error fetching message history:', err);
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch message history';
      setError(errorMessage);
    } finally {
      setIsLoadingHistory(false);
    }
  }, [user?.web_user_id, user?.user_type, authToken, queryClient, hasFetchedHistory]);

  // Fetch history when user is available (only once)
  useEffect(() => {
    if (user?.web_user_id && authToken && !isLoadingHistory && !hasFetchedHistory) {
      fetchMessageHistory();
    }
  }, [user?.web_user_id, authToken, isLoadingHistory, hasFetchedHistory]);

  // Debug logs - only when messages actually change
  useEffect(() => {
    if (firebaseMessages.length > 0) {
      console.log('MessageContext - Firebase messages:', firebaseMessages.length);
      console.log('MessageContext - User ID:', user?.web_user_id);
    }
  }, [firebaseMessages.length, user?.web_user_id]);

  // Sync Firebase messages to React Query cache (only for new response messages)
  useEffect(() => {
    if (user?.web_user_id && convertedFirebaseMessages.length > 0) {
      const queryKey = ['messages', user.web_user_id];
      
      // Get existing messages from cache
      const existingMessages = queryClient.getQueryData<Message[]>(queryKey) || [];
      
      // Only add new response messages from Firebase (not user messages)
      const responseMessages = convertedFirebaseMessages.filter(fbMsg => 
        fbMsg.type !== 'user' // Only AI, human-agent, notification messages
      );
      
      if (responseMessages.length > 0) {
        console.log('MessageContext - Adding response messages from Firebase:', responseMessages.length);
        const deduplicatedMessages = deduplicateMessages(existingMessages, responseMessages);
        queryClient.setQueryData(queryKey, deduplicatedMessages);
        setMessages(deduplicatedMessages);
      }
    }
  }, [convertedFirebaseMessages, user?.web_user_id, queryClient]);

  // Firebase only handles response messages (AI, human-agent, notifications)
  // User message status updates are handled by API response
  useEffect(() => {
    if (user?.web_user_id && convertedFirebaseMessages.length > 0) {
      const queryKey = ['messages', user.web_user_id];
      const existingMessages = queryClient.getQueryData<Message[]>(queryKey) || [];
      
      // Only add new response messages from Firebase (not user messages)
      const responseMessages = convertedFirebaseMessages.filter(fbMsg => 
        fbMsg.type !== 'user' // Only AI, human-agent, notification messages
      );
      
      if (responseMessages.length > 0) {
        console.log('MessageContext - Adding response messages from Firebase:', responseMessages.length);
        const deduplicatedMessages = deduplicateMessages(existingMessages, responseMessages);
        queryClient.setQueryData(queryKey, deduplicatedMessages);
        setMessages(deduplicatedMessages);
      }
    }
  }, [convertedFirebaseMessages, user?.web_user_id, queryClient]);

  // Send message function
  const sendMessage = useCallback(async (text: string) => {
    if (!user?.web_user_id || !chatboxId || !authToken) {
      throw new Error('User, chatbox, or auth token not available');
    }

    console.log('MessageContext - Sending message:', text);

    setIsLoading(true);
    setError(null);

    try {
      // Create optimistic message with unique ID
      const messageId = `temp-${Date.now()}-${Math.random()}`;
      const optimisticMessage: Message = {
        id: messageId,
        text,
        sender: 'user',
        userId: user.web_user_id,
        type: 'user',
        status: 'sending',
        timestamps: {
          sentAt: new Date(),
        },
      };

      // Add optimistic message to cache
      const queryKey = ['messages', user.web_user_id];
      const existingMessages = queryClient.getQueryData<Message[]>(queryKey) || [];
      const updatedMessages = [...existingMessages, optimisticMessage];
      
      queryClient.setQueryData(queryKey, updatedMessages);
      setMessages(updatedMessages);

      // Send via API for persistence (NOT Firebase)
      const response = await sendChatMessage(text, {
        userName: user.name,
        userType: user.user_type,
      });

      // Update status to 'sent' on successful API response
      if (response && response.status === 'accepted') {
        console.log('MessageContext - API call successful, updating status to sent');
        const finalMessages = queryClient.getQueryData<Message[]>(queryKey) || [];
        const updatedFinalMessages = finalMessages.map(msg => 
          msg.id === messageId 
            ? updateMessageStatus(msg, 'sent')
            : msg
        );
        queryClient.setQueryData(queryKey, updatedFinalMessages);
        setMessages(updatedFinalMessages);
      } else {
        throw new Error('API call failed');
      }

      console.log('MessageContext - Message sent successfully');

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to send message';
      setError(errorMessage);
      
      console.error('MessageContext - Error sending message:', err);
      
      // Update optimistic message to failed status
      const queryKey = ['messages', user.web_user_id];
      const existingMessages = queryClient.getQueryData<Message[]>(queryKey) || [];
      const updatedMessages = existingMessages.map(msg => 
        msg.id.startsWith('temp-') 
          ? updateMessageStatus(msg, 'failed')
          : msg
      );
      queryClient.setQueryData(queryKey, updatedMessages);
      setMessages(updatedMessages);
      
      throw err;
    } finally {
      setIsLoading(false);
    }
  }, [user?.web_user_id, chatboxId, authToken, sendChatMessage, queryClient]);

  // Retry failed message
  const retryMessage = useCallback(async (messageId: string) => {
    const message = messages.find(m => m.id === messageId);
    if (!message || message.status !== 'failed') return;

    try {
      await sendMessage(message.text);
      
      // Remove the failed message
      const queryKey = ['messages', user?.web_user_id];
      const existingMessages = queryClient.getQueryData<Message[]>(queryKey) || [];
      const updatedMessages = existingMessages.filter(msg => msg.id !== messageId);
      queryClient.setQueryData(queryKey, updatedMessages);
      setMessages(updatedMessages);
    } catch (err) {
      console.error('Failed to retry message:', err);
    }
  }, [messages, sendMessage, user?.web_user_id, queryClient]);

  // Mark message as read
  const markAsRead = useCallback(async (messageId: string) => {
    const queryKey = ['messages', user?.web_user_id];
    const existingMessages = queryClient.getQueryData<Message[]>(queryKey) || [];
    const updatedMessages = existingMessages.map(msg => 
      msg.id === messageId 
        ? updateMessageStatus(msg, 'read')
        : msg
    );
    queryClient.setQueryData(queryKey, updatedMessages);
    setMessages(updatedMessages);
  }, [user?.web_user_id, queryClient]);

  // Update AI message status when user reads it
  const updateAIMessageStatus = useCallback((messageId: string, newStatus: 'delivered' | 'read') => {
    const queryKey = ['messages', user?.web_user_id];
    const existingMessages = queryClient.getQueryData<Message[]>(queryKey) || [];
    const updatedMessages = existingMessages.map(msg => 
      msg.id === messageId 
        ? updateMessageStatus(msg, newStatus)
        : msg
    );
    queryClient.setQueryData(queryKey, updatedMessages);
    setMessages(updatedMessages);
  }, [user?.web_user_id, queryClient]);

  // Load more messages (for pagination)
  const loadMoreMessages = useCallback(async () => {
    // TODO: Implement pagination when API supports it
    setHasMoreMessages(false);
  }, []);

  // Add system message to chat
  const addSystemMessage = useCallback((text: string) => {
    if (!user?.web_user_id) return;

    const systemMessage: Message = {
      id: `system-${Date.now()}-${Math.random()}`,
      text,
      sender: 'system',
      userId: 'system',
      type: 'notification',
      status: 'sent',
      timestamps: {
        sentAt: new Date(),
      },
    };

    const queryKey = ['messages', user.web_user_id];
    const existingMessages = queryClient.getQueryData<Message[]>(queryKey) || [];
    const updatedMessages = [...existingMessages, systemMessage];
    
    queryClient.setQueryData(queryKey, updatedMessages);
    setMessages(updatedMessages);
  }, [user?.web_user_id, queryClient]);

  // Memoize the context value to prevent unnecessary re-renders
  const value = useMemo<MessageContextType>(() => ({
    messages,
    isLoading,
    isLoadingHistory,
    error,
    sendMessage,
    retryMessage,
    markAsRead,
    loadMoreMessages,
    hasMoreMessages,
    isTyping,
    setIsTyping,
    fetchMessageHistory,
    addSystemMessage,
  }), [
    messages,
    isLoading,
    isLoadingHistory,
    error,
    sendMessage,
    retryMessage,
    markAsRead,
    loadMoreMessages,
    hasMoreMessages,
    isTyping,
    fetchMessageHistory,
    addSystemMessage,
  ]);

  return (
    <MessageContext.Provider value={value}>
      {children}
    </MessageContext.Provider>
  );
}

export function useMessages() {
  const context = useContext(MessageContext);
  if (context === undefined) {
    throw new Error('useMessages must be used within a MessageProvider');
  }
  return context;
} 