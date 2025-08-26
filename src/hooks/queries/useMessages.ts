import { useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-client';
import { fetchUserMessages } from '@/lib/api-service';
import { convertApiMessagesToMessages } from '@/lib/message-adapter';
import type { Message } from '@/types/message';
import type { UserMessagesResponse } from '@/types/api';

interface UseMessagesParams {
  userId: string;
  authToken: string;
  userType?: string;
  enabled?: boolean;
}

export function useMessages({ userId, authToken, userType = 'guest', enabled = true }: UseMessagesParams) {
  const queryClient = useQueryClient();

  const {
    data: messages = [],
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: queryKeys.messages(userId),
    queryFn: async () => {
      const response: UserMessagesResponse = await fetchUserMessages({
        userId,
        userType,
        authToken,
        limit: 50,
        offset: 0,
        includeAiResponses: true,
        includeHumanResponses: true,
      });
      const apiMessages = response.data?.messages || [];
      return convertApiMessagesToMessages(apiMessages);
    },
    enabled: enabled && !!userId && !!authToken,
    staleTime: 30 * 1000,
    gcTime: 5 * 60 * 1000,
  });

  // Helper function to add message to cache
  const addMessage = (message: Message) => {
    queryClient.setQueryData(queryKeys.messages(userId), (old: Message[] = []) => [
      ...old,
      message,
    ]);
  };

  // Helper function to update message in cache
  const updateMessage = (messageId: string, updates: Partial<Message>) => {
    queryClient.setQueryData(queryKeys.messages(userId), (old: Message[] = []) =>
      old.map(msg => (msg.id === messageId ? { ...msg, ...updates } : msg))
    );
  };

  // Helper function to remove message from cache
  const removeMessage = (messageId: string) => {
    queryClient.setQueryData(queryKeys.messages(userId), (old: Message[] = []) =>
      old.filter(msg => msg.id !== messageId)
    );
  };

  // Helper function to invalidate messages cache
  const invalidateMessages = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.messages(userId) });
  };

  return {
    messages,
    isLoading,
    error,
    refetch,
    addMessage,
    updateMessage,
    removeMessage,
    invalidateMessages,
  };
}
