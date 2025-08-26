import { useQuery, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-client';
import { getHandoffStatus } from '@/lib/api-service';
import type { HandoffStatus } from '@/types/message';

export function useHandoff(chatId: string, tenantId: string, authToken: string, enabled: boolean = true) {
  const queryClient = useQueryClient();

  const {
    data: handoffStatus,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: queryKeys.handoffStatus(chatId),
    queryFn: () => getHandoffStatus({ chatId, tenantId, authToken }),
    enabled: enabled && !!chatId && !!tenantId && !!authToken,
    staleTime: 10 * 1000, // 10 seconds
    gcTime: 2 * 60 * 1000, // 2 minutes
    select: (data) => {
      // Transform backend data to frontend format
      return {
        requestId: data.request_id || null,
        status: data.handoff_status || 'none',
        reason: data.reason || '',
        timestamp: data.timestamp ? new Date(data.timestamp) : new Date(),
        agentId: data.assigned_agent_id,
        agentName: data.assigned_agent_name,
        teamId: data.team_id,
        priority: data.priority,
      } as HandoffStatus;
    },
  });

  // Helper function to update handoff status in cache
  const updateHandoffStatus = (updates: Partial<HandoffStatus>) => {
    queryClient.setQueryData(queryKeys.handoffStatus(chatId), (old: HandoffStatus | undefined) => {
      if (!old) return old;
      return {
        ...old,
        ...updates,
        timestamp: updates.timestamp || new Date(),
      };
    });
  };

  // Helper function to clear handoff status
  const clearHandoffStatus = () => {
    queryClient.setQueryData(queryKeys.handoffStatus(chatId), {
      requestId: null,
      status: 'none' as const,
      reason: '',
      timestamp: null,
    });
  };

  // Helper function to invalidate handoff cache
  const invalidateHandoff = () => {
    queryClient.invalidateQueries({ queryKey: queryKeys.handoffStatus(chatId) });
  };

  // Computed properties
  const isHandoffPending = handoffStatus ? ['pending', 'queued'].includes(handoffStatus.status) : false;
  const isHandoffActive = handoffStatus ? ['pending', 'queued', 'accepted'].includes(handoffStatus.status) : false;

  return {
    handoffStatus: handoffStatus || {
      requestId: null,
      status: 'none' as const,
      reason: '',
      timestamp: null,
    },
    isLoading,
    error,
    refetch,
    updateHandoffStatus,
    clearHandoffStatus,
    invalidateHandoff,
    isHandoffPending,
    isHandoffActive,
  };
}
