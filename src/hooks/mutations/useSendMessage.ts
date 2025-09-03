import { useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-client';
import { sendMessage } from '@/lib/api-service';
import type { Message, MessageType } from '@/types/message';

interface SendMessageData {
  text: string;
  chatId: string;
  tenantId: string;
  authToken: string;
  type?: MessageType;
  userId?: string;
  fcm_token?: string;
  device_info?: Record<string, any>;
  browser_info?: Record<string, any>;
  referrer?: string;
  user_name?: string;
  user_type?: string;
  media_id?: string;
  media_caption?: string;
}

export function useSendMessage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: SendMessageData) => sendMessage(data),
    
    onMutate: async (newMessageData) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: queryKeys.messages(newMessageData.chatId) });
      
      // Snapshot the previous value
      const previousMessages = queryClient.getQueryData(queryKeys.messages(newMessageData.chatId));
      
      // Create optimistic message
      const optimisticMessage: Message = {
        id: `temp-${Date.now()}`,
        text: newMessageData.text,
        sender: 'user',
        userId: newMessageData.userId,
        type: newMessageData.type || 'user',
        status: 'sending',
        timestamps: {
          created: new Date(),
          updated: new Date(),
        },
        error: undefined,
        retryCount: 0,
      };
      
      // Optimistically update the cache
      queryClient.setQueryData(queryKeys.messages(newMessageData.chatId), (old: Message[] = []) => [
        ...old,
        optimisticMessage,
      ]);
      
      // Return context with the snapshotted value
      return { previousMessages, optimisticMessage };
    },
    
    onError: (err, newMessageData, context) => {
      // If the mutation fails, use the context returned from onMutate to roll back
      if (context?.previousMessages) {
        queryClient.setQueryData(queryKeys.messages(newMessageData.chatId), context.previousMessages);
      }
      
      // Update the optimistic message to show error
      if (context?.optimisticMessage) {
        queryClient.setQueryData(queryKeys.messages(newMessageData.chatId), (old: Message[] = []) =>
          old.map(msg => 
            msg.id === context.optimisticMessage.id 
              ? { ...msg, status: 'error', error: err.message }
              : msg
          )
        );
      }
    },
    
    onSuccess: (response, newMessageData) => {
      // Update the optimistic message with real data
      queryClient.setQueryData(queryKeys.messages(newMessageData.chatId), (old: Message[] = []) =>
        old.map(msg => 
          msg.id.startsWith('temp-') && msg.text === newMessageData.text
            ? {
                ...msg,
                id: response.message_id || response.id || msg.id,
                status: 'sent',
                timestamps: {
                  created: new Date(response.timestamp || Date.now()),
                  updated: new Date(response.timestamp || Date.now()),
                },
              }
            : msg
        )
      );
    },
    
    onSettled: (data, error, newMessageData) => {
      // Always refetch after error or success to ensure we have the latest data
      queryClient.invalidateQueries({ queryKey: queryKeys.messages(newMessageData.chatId) });
    },
  });
}
