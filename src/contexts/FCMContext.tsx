import React, { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { messaging, requestNotificationPermission } from '@/lib/firebase';
import { onMessage } from 'firebase/messaging';
import type { ChatMessage, FCMPayload } from '@/types/notification';
import { NotificationService } from '@/lib/notification-service';
import { BackgroundNotificationHandler } from '@/lib/background-notification-handler';
import { extractSentTimestamp } from '@/lib/utils';
import { NotificationTypeDetector } from '@/lib/notification-type-detector';
import { handoffEventEmitter } from '@/lib/handoff-event-emitter';
import { useAuth } from './AuthContext';
import { useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-client';

interface FCMContextType {
  messages: ChatMessage[];
  sendMessage: (text: string) => Promise<void>;
  fcmToken: string | null;
  notificationPermission: NotificationPermission | null;
  addNotificationMessage: (payload: FCMPayload) => void;
  addFCMessage: (payload: FCMPayload) => void;
}

const FCMContext = createContext<FCMContextType | undefined>(undefined);

export const useFCM = () => {
  const context = useContext(FCMContext);
  if (context === undefined) {
    throw new Error('useFCM must be used within a FCMProvider');
  }
  return context;
};

interface FCMProviderProps {
  children: ReactNode;
}

export const FCMProvider: React.FC<FCMProviderProps> = ({ children }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [fcmToken, setFcmToken] = useState<string | null>(null);
  const [notificationPermission, setNotificationPermission] = useState<NotificationPermission | null>(null);
  const { user } = useAuth();
  const queryClient = useQueryClient();
  
  // Note: useHandoff hook cannot be used here because FCMProvider is higher in the component tree
  // than HandoffProvider. We'll need to handle handoff updates differently.

  // Request notification permission and get FCM token
  useEffect(() => {
    const initializeNotifications = async () => {
      const permission = await Notification.requestPermission();
      setNotificationPermission(permission);
      
      if (permission === 'granted') {
        const token = await requestNotificationPermission();
        setFcmToken(token);
        
        // Store token locally for server-side notifications
        if (user && token) {
          localStorage.setItem('fcmToken', token);
          localStorage.setItem('userId', user.uid);
        }
      }
    };

    initializeNotifications();
  }, [user]);

  // Initialize with empty messages array and process background notifications
  useEffect(() => {
    setMessages([]);
    
    // Process any background notifications that were received while app was inactive
    const processBackgroundNotifications = async () => {
      console.log('Processing background notifications...');
      const count = await BackgroundNotificationHandler.processBackgroundNotifications(addNotificationMessage);
      if (count > 0) {
        console.log(`Processed ${count} background notifications`);
      } else {
        console.log('No background notifications to process');
      }
    };
    
    processBackgroundNotifications();
  }, []);

  // Handle foreground messages
  useEffect(() => {
    const unsubscribe = onMessage(messaging, (payload: any) => {
      console.log('Foreground message received:', payload);
      console.log('Payload notification:', payload.notification);
      console.log('Payload data:', payload.data);
      console.log('Message ID:', payload.messageId);
      
      // Add the notification as a regular message in the chat
      addFCMessage(payload as FCMPayload);
    });

    return () => unsubscribe();
  }, []);

  const sendMessage = async (text: string) => {
    if (!user) return;
    try {
      const newMessage: ChatMessage = {
        id: Date.now().toString(),
        text,
        sender: user.displayName || user.email || 'Anonymous',
        userId: user.uid,
        timestamp: new Date(),
        type: 'user'
      };
      
      setMessages(prev => [...prev, newMessage]);
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const addNotificationMessage = (payload: FCMPayload) => {
    console.log('FCMContext - Processing notification payload:', payload);
    
    // Parse and categorize the notification
    const parsedNotification = NotificationTypeDetector.detectType(payload);
    console.log('FCMContext - Parsed notification:', parsedNotification);
    
    // Get sent timestamp from FCM payload, fallback to current time
    const sentTimestamp = extractSentTimestamp(payload.data);
    
    // Get display content and sender based on notification type
    const displayContent = NotificationTypeDetector.getDisplayContent(parsedNotification);
    const senderName = NotificationTypeDetector.getSenderName(parsedNotification);
    const messageType = NotificationTypeDetector.getMessageType(parsedNotification);
    
    const newMessage: ChatMessage = {
      id: payload.messageId || `fcm-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      text: displayContent,
      sender: senderName,
      timestamp: sentTimestamp,
      type: messageType,
      // Add specific data based on notification type
      notificationData: parsedNotification.type === 'ai_response' && payload.notification ? {
        title: payload.notification.title,
        body: payload.notification.body,
        data: payload.data
      } : undefined,
      systemData: parsedNotification.systemInfo,
      workflowData: parsedNotification.workflowEvent,
    };
    
    console.log('FCMContext - Created new message:', newMessage);
    
    // Only add to message list if it should be rendered as a message
    if (NotificationTypeDetector.shouldRenderAsMessage(parsedNotification)) {
      // Update local state
      setMessages(prev => [...prev, newMessage]);
      
      // 🚨 Sync with React Query cache (single source of truth)
      if (user?.uid) {
        const queryKey = queryKeys.messages(user.uid);
        const existingMessages = queryClient.getQueryData<any[]>(queryKey) || [];
        
        // Convert ChatMessage to Message format for cache
        const messageForCache = {
          id: newMessage.id,
          text: newMessage.text,
          sender: newMessage.sender,
          userId: user.uid,
          type: newMessage.type,
          status: 'delivered' as const,
          timestamps: {
            sentAt: newMessage.timestamp,
            receivedAt: new Date(),
          },
          systemData: newMessage.systemData,
          workflowData: newMessage.workflowData,
          notificationData: newMessage.notificationData,
        };
        
        // Deduplicate by id
        const merged = [...existingMessages, messageForCache];
        const deduped = merged.filter((msg, idx, arr) => arr.findIndex(m => m.id === msg.id) === idx);
        queryClient.setQueryData(queryKey, deduped);
        console.log('FCMContext - Synced FCM message to React Query cache');
      }
      
      // Also store in notification service for AI responses
      if (user && parsedNotification.type === 'ai_response' && payload.notification) {
        NotificationService.sendNotificationToUser(user.uid, {
          title: payload.notification.title,
          body: payload.notification.body,
          data: payload.data,
          messageId: payload.messageId
        });
      }
    } else {
      // For system messages and workflow events, we might want to handle them differently
      // For now, just log them - in the future we might want to show toasts or other UI
      console.log('FCMContext - Non-message notification received:', {
        type: parsedNotification.type,
        content: displayContent,
        data: parsedNotification
      });
      
      // Show a toast notification for system messages
      if (parsedNotification.type === 'system_message') {
        NotificationService.handleFCMNotification(payload);
      }

      // Check if this is a handoff status update and emit event
      if (NotificationTypeDetector.isHandoffStatusUpdate(parsedNotification)) {
        console.log('FCMContext - Handoff status update detected');
        const handoffStatus = NotificationTypeDetector.extractHandoffStatus(parsedNotification);
        if (handoffStatus) {
          console.log('FCMContext - Emitting handoff status update:', handoffStatus);
          handoffEventEmitter.emit(handoffStatus);
        } else {
          console.log('FCMContext - Failed to extract handoff status from notification');
        }
      } else {
        console.log('FCMContext - Not a handoff status update');
      }
    }
  };

  const addFCMessage = (payload: FCMPayload) => {
    console.log('addFCMessage called with payload:', payload);
    
    // Use the same logic as addNotificationMessage for consistency
    addNotificationMessage(payload);
  };

  const value: FCMContextType = {
    messages,
    sendMessage,
    fcmToken,
    notificationPermission,
    addNotificationMessage,
    addFCMessage
  };

  return (
    <FCMContext.Provider value={value}>
      {children}
    </FCMContext.Provider>
  );
}; 