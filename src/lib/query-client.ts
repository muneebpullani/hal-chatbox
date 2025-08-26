import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Don't refetch on window focus for better UX
      refetchOnWindowFocus: false,
      // Retry failed requests 3 times
      retry: 3,
      // Keep data for 5 minutes
      staleTime: 5 * 60 * 1000,
      // Cache data for 10 minutes
      gcTime: 10 * 60 * 1000,
    },
    mutations: {
      // Retry failed mutations once
      retry: 1,
      // Keep error state for 5 seconds
      retryDelay: 5000,
    },
  },
});

// Query keys for consistent caching
export const queryKeys = {
  messages: (chatId: string) => ['messages', chatId] as const,
  handoffStatus: (chatId: string) => ['handoffStatus', chatId] as const,
  user: (userId: string) => ['user', userId] as const,
  chatbox: (tenantId: string) => ['chatbox', tenantId] as const,
} as const;
