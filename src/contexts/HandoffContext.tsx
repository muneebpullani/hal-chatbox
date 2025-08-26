import React, { createContext, useContext, useState, useEffect, useMemo, type ReactNode } from 'react';
import { useAuth } from './AuthContext';
import { useChatbox } from './ChatboxContext';
import { useParams } from 'react-router-dom';
import { handoffEventEmitter } from '@/lib/handoff-event-emitter';
import { getHandoffStatus } from '@/lib/api-service';

export interface HandoffStatus {
  requestId: string | null;
  status: 'none' | 'pending' | 'queued' | 'accepted' | 'recently_cancelled';
  reason: string;
  timestamp: Date | null;
  agentId?: string;
  agentName?: string;
  teamId?: string;
  priority?: string;
}

interface HandoffContextType {
  handoffStatus: HandoffStatus;
  updateHandoffStatus: (status: Partial<HandoffStatus>) => void;
  clearHandoffStatus: () => void;
  isHandoffPending: boolean;
  isHandoffActive: boolean;
}

const HandoffContext = createContext<HandoffContextType | undefined>(undefined);

interface HandoffProviderProps {
  children: ReactNode;
}

export function HandoffProvider({ children }: HandoffProviderProps) {
  const { user } = useAuth();
  const { tenantId } = useParams<{ tenantId: string }>();
  const { authToken } = useChatbox();
  
  const [handoffStatus, setHandoffStatus] = useState<HandoffStatus>({
    requestId: null,
    status: 'none',
    reason: '',
    timestamp: null,
  });

  // Update handoff status
  const updateHandoffStatus = (status: Partial<HandoffStatus>) => {
    setHandoffStatus(prev => {
      const newStatus = {
        ...prev,
        ...status,
        timestamp: status.timestamp || new Date(),
      };
      return newStatus;
    });
  };

  // Clear handoff status
  const clearHandoffStatus = () => {
    setHandoffStatus({
      requestId: null,
      status: 'none',
      reason: '',
      timestamp: null,
    });
  };

  // Computed properties
  const isHandoffPending = ['pending', 'queued'].includes(handoffStatus.status);
  const isHandoffActive = ['pending', 'queued', 'accepted'].includes(handoffStatus.status);

  // Fetch initial handoff status from backend
  useEffect(() => {
    if (!user?.uid || !tenantId || !authToken) return;

    const fetchInitialStatus = async () => {
      try {
        const status = await getHandoffStatus({
          chatId: user.uid,
          tenantId,
          authToken,
        });
        
        // Map backend status to frontend status
        const mappedStatus: Partial<HandoffStatus> = {
          status: status.handoff_status,
          reason: status.reason || '',
          timestamp: status.timestamp ? new Date(status.timestamp) : new Date(),
          teamId: status.team_id,
          priority: status.priority,
          agentId: status.assigned_agent_id,
        };
        
        // Only set requestId if we have one
        if (status.request_id) {
          mappedStatus.requestId = status.request_id;
        }
        
        updateHandoffStatus(mappedStatus);
      } catch (error) {
        console.error('HandoffContext: Error fetching initial status:', error);
        // If there's an error, assume no handoff is active
        updateHandoffStatus({
          status: 'none',
          reason: '',
          timestamp: new Date(),
        });
      }
    };

    fetchInitialStatus();
  }, [user?.uid, tenantId, authToken]);

  // Listen for handoff status updates from Firebase notifications
  useEffect(() => {
    if (!user?.uid) return;

    // Subscribe to handoff status updates from FCM notifications
    const unsubscribe = handoffEventEmitter.addListener((statusUpdate) => {
      updateHandoffStatus(statusUpdate);
    });

    return unsubscribe;
  }, [user?.uid]);



  const value: HandoffContextType = useMemo(() => ({
    handoffStatus,
    updateHandoffStatus,
    clearHandoffStatus,
    isHandoffPending,
    isHandoffActive,
  }), [handoffStatus, isHandoffPending, isHandoffActive]);

  return (
    <HandoffContext.Provider value={value}>
      {children}
    </HandoffContext.Provider>
  );
}

export function useHandoff() {
  const context = useContext(HandoffContext);
  if (context === undefined) {
    throw new Error('useHandoff must be used within a HandoffProvider');
  }
  return context;
}
