import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { getChatboxId, getBrowserInfo, sendMessage } from '@/lib/api-service';
import type { WebChatMessage, SendMessageResponse } from '@/types/api';
import { useFCM } from './FCMContext';

interface ChatboxContextType {
  chatboxId: string | null;
  authToken: string | null;
  isLoading: boolean;
  error: string | null;
  sendChatMessage: (message: string, userData?: { userName?: string; userType?: string }, mediaId?: string, mediaCaption?: string) => Promise<SendMessageResponse>;
  refreshChatboxId: () => Promise<void>;
}

const ChatboxContext = createContext<ChatboxContextType | undefined>(undefined);

interface ChatboxProviderProps {
  children: ReactNode;
  tenantId: string;
}

// LocalStorage keys
const CHATBOX_AUTH_TOKEN_KEY = 'hal_chatbox_auth_token';

// Storage utilities
const saveAuthToken = (token: string) => {
  localStorage.setItem(CHATBOX_AUTH_TOKEN_KEY, token);
};

const loadAuthToken = (): string | null => {
  return localStorage.getItem(CHATBOX_AUTH_TOKEN_KEY);
};

const clearAuthToken = () => {
  localStorage.removeItem(CHATBOX_AUTH_TOKEN_KEY);
};

// Helper function to get device information
const getDeviceInfo = (): Record<string, any> => {
  return {
    userAgent: navigator.userAgent,
    language: navigator.language,
    platform: navigator.platform,
    screenWidth: window.screen.width,
    screenHeight: window.screen.height,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    timestamp: Date.now(),
    // Additional device info for FCM
    deviceType: 'web',
    browser: getBrowserName(),
    browserVersion: getBrowserVersion(),
    os: getOperatingSystem(),
    connection: getConnectionInfo(),
  };
};

// Helper functions for device info
const getBrowserName = (): string => {
  const userAgent = navigator.userAgent;
  if (userAgent.includes('Chrome')) return 'Chrome';
  if (userAgent.includes('Firefox')) return 'Firefox';
  if (userAgent.includes('Safari')) return 'Safari';
  if (userAgent.includes('Edge')) return 'Edge';
  return 'Unknown';
};

const getBrowserVersion = (): string => {
  const userAgent = navigator.userAgent;
  const match = userAgent.match(/(chrome|firefox|safari|edge)\/(\d+)/i);
  return match ? match[2] : 'Unknown';
};

const getOperatingSystem = (): string => {
  const userAgent = navigator.userAgent;
  if (userAgent.includes('Windows')) return 'Windows';
  if (userAgent.includes('Mac')) return 'macOS';
  if (userAgent.includes('Linux')) return 'Linux';
  if (userAgent.includes('Android')) return 'Android';
  if (userAgent.includes('iOS')) return 'iOS';
  return 'Unknown';
};

const getConnectionInfo = (): Record<string, any> => {
  const connection = (navigator as any).connection;
  return {
    effectiveType: connection?.effectiveType || 'unknown',
    downlink: connection?.downlink || null,
    rtt: connection?.rtt || null,
    saveData: connection?.saveData || false,
  };
};

export function ChatboxProvider({ children, tenantId }: ChatboxProviderProps) {
  const [chatboxId, setChatboxId] = useState<string | null>(null);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Get FCM token from FCM context
  const { fcmToken } = useFCM();

  const fetchChatboxId = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      const response = await getChatboxId(tenantId);
      
      if (response.data.status === 'not_configured') {
        setError('No chatbox configured for this tenant');
        setChatboxId(null);
        setAuthToken(null);
        clearAuthToken();
        return;
      }
      
      if (response.data.status === 'no_token') {
        setError('Chatbox is configured but no auth token is available');
        setChatboxId(response.data.chatbox_id);
        setAuthToken(null);
        clearAuthToken();
        return;
      }
      
      if (response.data.status === 'configured' && response.data.auth_token) {
        setChatboxId(response.data.chatbox_id);
        setAuthToken(response.data.auth_token);
        saveAuthToken(response.data.auth_token);
      } else {
        setError('Invalid chatbox configuration');
        setChatboxId(null);
        setAuthToken(null);
        clearAuthToken();
      }
      
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch chatbox ID';
      setError(errorMessage);
      console.error('Error fetching chatbox ID:', err);
      setChatboxId(null);
      setAuthToken(null);
      clearAuthToken();
    } finally {
      setIsLoading(false);
    }
  };

  const sendChatMessage = async (
    message: string, 
    userData?: { userName?: string; userType?: string },
    mediaId?: string,
    mediaCaption?: string
  ): Promise<SendMessageResponse> => {
    if (!chatboxId) {
      throw new Error('Chatbox ID not available');
    }

    if (!authToken) {
      throw new Error('Auth token not available');
    }

    // Debug log FCM token
    console.log('ChatboxContext - Current FCM token:', fcmToken);
    console.log('ChatboxContext - Stored FCM token:', localStorage.getItem('fcmToken'));

    // Get the FCM token with fallback to localStorage
    const currentFcmToken = fcmToken || localStorage.getItem('fcmToken');
    console.log('ChatboxContext - Building message with:', {
      currentFcmToken: currentFcmToken ? 'present' : 'not available',
      fcmContextToken: fcmToken ? 'present' : 'not available',
      storedToken: localStorage.getItem('fcmToken') ? 'present' : 'not available',
      notificationPermission: Notification.permission
    });

    const messageData: WebChatMessage = {
      chatbox_id: chatboxId,
      message,
      user_name: userData?.userName,
      user_type: userData?.userType || 'guest',
      browser_info: getBrowserInfo(),
      referrer: document.referrer,
      fcm_token: currentFcmToken || undefined, // Use the token we just got
      device_info: getDeviceInfo(), // Include device information
      media_id: mediaId,
      media_caption: mediaCaption,
    };

    // Debug log the final message data
    console.log('ChatboxContext - Final message data:', {
      ...messageData,
      fcm_token: messageData.fcm_token ? 'present' : 'not available'
    });

    console.log('Sending message with FCM token:', fcmToken ? 'present' : 'not available');
    console.log('Device info:', getDeviceInfo());
    console.log('Media info:', { media_id: mediaId, media_caption: mediaCaption });
    console.log('Full message data being sent:', {
      chatbox_id: chatboxId,
      message,
      user_name: userData?.userName,
      user_type: userData?.userType || 'guest',
      fcm_token: fcmToken || undefined,
      device_info: getDeviceInfo(),
      media_id: mediaId,
      media_caption: mediaCaption,
    });

    return await sendMessage(messageData, authToken);
  };

  const refreshChatboxId = async () => {
    await fetchChatboxId();
  };

  // Load auth token from localStorage on mount
  useEffect(() => {
    const storedToken = loadAuthToken();
    if (storedToken) {
      setAuthToken(storedToken);
    }
  }, []);

  useEffect(() => {
    fetchChatboxId();
  }, [tenantId]);

  const value: ChatboxContextType = {
    chatboxId,
    authToken,
    isLoading,
    error,
    sendChatMessage,
    refreshChatboxId,
  };

  return (
    <ChatboxContext.Provider value={value}>
      {children}
    </ChatboxContext.Provider>
  );
}

export function useChatbox() {
  const context = useContext(ChatboxContext);
  if (context === undefined) {
    throw new Error('useChatbox must be used within a ChatboxProvider');
  }
  return context;
} 