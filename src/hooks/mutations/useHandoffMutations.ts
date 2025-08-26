import { useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-client';
import { requestHandoff, cancelHandoff } from '@/lib/api-service';
import type { HandoffMode } from '@/types/api.d';

interface RequestHandoffData {
  chatId: string;
  tenantId: string;
  reason: string;
  mode: HandoffMode;
  authToken: string;
}

interface CancelHandoffData {
  chatId: string;
  tenantId: string;
  reason: string;
  authToken: string;
}

export function useRequestHandoff() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: RequestHandoffData) => requestHandoff(data),
    
    onMutate: async (handoffData) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: queryKeys.handoffStatus(handoffData.chatId) });
      
      // Snapshot the previous value
      const previousHandoffStatus = queryClient.getQueryData(queryKeys.handoffStatus(handoffData.chatId));
      
      // Create optimistic handoff status
      const optimisticStatus = {
        requestId: `temp-${Date.now()}`,
        status: 'pending' as const,
        reason: handoffData.reason,
        timestamp: new Date(),
        agentId: undefined,
        agentName: undefined,
        teamId: undefined,
        priority: undefined,
      };
      
      // Optimistically update the cache
      queryClient.setQueryData(queryKeys.handoffStatus(handoffData.chatId), optimisticStatus);
      
      // Return context with the snapshotted value
      return { previousHandoffStatus, optimisticStatus };
    },
    
    onError: (err, handoffData, context) => {
      // If the mutation fails, use the context returned from onMutate to roll back
      if (context?.previousHandoffStatus) {
        queryClient.setQueryData(queryKeys.handoffStatus(handoffData.chatId), context.previousHandoffStatus);
      }
    },
    
    onSuccess: (response, handoffData) => {
      // Update the optimistic status with real data
      queryClient.setQueryData(queryKeys.handoffStatus(handoffData.chatId), (old: any) => ({
        ...old,
        requestId: response.request_id,
        status: 'pending',
        timestamp: new Date(),
      }));
    },
    
    onSettled: (data, error, handoffData) => {
      // Always refetch after error or success to ensure we have the latest data
      queryClient.invalidateQueries({ queryKey: queryKeys.handoffStatus(handoffData.chatId) });
    },
  });
}

export function useCancelHandoff() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CancelHandoffData) => cancelHandoff(data),
    
    onMutate: async (cancelData) => {
      // Cancel any outgoing refetches
      await queryClient.cancelQueries({ queryKey: queryKeys.handoffStatus(cancelData.chatId) });
      
      // Snapshot the previous value
      const previousHandoffStatus = queryClient.getQueryData(queryKeys.handoffStatus(cancelData.chatId));
      
      // Create optimistic cancelled status
      const optimisticStatus = {
        requestId: null,
        status: 'recently_cancelled' as const,
        reason: cancelData.reason,
        timestamp: new Date(),
        agentId: undefined,
        agentName: undefined,
        teamId: undefined,
        priority: undefined,
      };
      
      // Optimistically update the cache
      queryClient.setQueryData(queryKeys.handoffStatus(cancelData.chatId), optimisticStatus);
      
      // Return context with the snapshotted value
      return { previousHandoffStatus, optimisticStatus };
    },
    
    onError: (err, cancelData, context) => {
      // If the mutation fails, use the context returned from onMutate to roll back
      if (context?.previousHandoffStatus) {
        queryClient.setQueryData(queryKeys.handoffStatus(cancelData.chatId), context.previousHandoffStatus);
      }
    },
    
    onSuccess: (response, cancelData) => {
      // Update the optimistic status with real data
      queryClient.setQueryData(queryKeys.handoffStatus(cancelData.chatId), (old: any) => ({
        ...old,
        status: 'recently_cancelled',
        timestamp: new Date(),
      }));
    },
    
    onSettled: (data, error, cancelData) => {
      // Always refetch after error or success to ensure we have the latest data
      queryClient.invalidateQueries({ queryKey: queryKeys.handoffStatus(cancelData.chatId) });
    },
  });
}
