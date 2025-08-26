import React, { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { getBrowserInfo, handleGuestUserRequest } from '@/lib/api-service';
import type { GuestUserRequest } from '@/types/api';
import { useChatbox } from './ChatboxContext';
import { useAuth } from './AuthContext';

// User types
interface User {
  web_user_id: string;
  name: string;
  user_type: string;
  lastInteraction?: Date;
}

interface UserContextType {
  user: User | null;
  isLoading: boolean;
  error: string | null;
  initializeUser: () => Promise<void>;
  updateLastInteraction: () => void;
  clearUser: () => void;
  refreshUser: () => Promise<void>;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

interface UserProviderProps {
  children: ReactNode;
  tenantId: string;
}

// LocalStorage keys
const USER_STORAGE_KEY = 'hal_chatbox_user';
const LAST_INTERACTION_KEY = 'hal_chatbox_last_interaction';

// Storage utilities
const saveUserToStorage = (user: User) => {
  localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
  localStorage.setItem(LAST_INTERACTION_KEY, Date.now().toString());
};

const loadUserFromStorage = (): User | null => {
  const userData = localStorage.getItem(USER_STORAGE_KEY);
  const lastInteraction = localStorage.getItem(LAST_INTERACTION_KEY);
  
  if (!userData) return null;
  
  try {
    const user = JSON.parse(userData);
    if (lastInteraction) {
      user.lastInteraction = new Date(parseInt(lastInteraction));
    }
    return user;
  } catch (error) {
    console.error('Error parsing user data from storage:', error);
    return null;
  }
};

const clearUserFromStorage = () => {
  localStorage.removeItem(USER_STORAGE_KEY);
  localStorage.removeItem(LAST_INTERACTION_KEY);
};

export function UserProvider({ children, tenantId }: UserProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { authToken } = useChatbox();
  const { user: firebaseUser } = useAuth();

  const initializeUser = async () => {
    if (!authToken) {
      setError('Auth token not available');
      setIsLoading(false);
      return;
    }

    if (!firebaseUser) {
      setError('Firebase user not available');
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);

      // Check if user exists in localStorage
      const storedUser = loadUserFromStorage();
      
      let userResponse;
      
      if (storedUser?.web_user_id && storedUser.web_user_id === firebaseUser.uid) {
        // Use stored user if it matches Firebase UID
        console.log('Using stored user data');
        setUser(storedUser);
        setIsLoading(false);
        return;
      }
      
      // Try to find existing user with Firebase UID
      const requestData: GuestUserRequest = {
        web_user_id: firebaseUser.uid, // Use Firebase UID as web_user_id
        browser_info: getBrowserInfo(),
      };
      
      try {
        userResponse = await handleGuestUserRequest(requestData, authToken);
      } catch (error) {
        console.log('User not found with Firebase UID, creating new user...');
        // If user not found, create new user with Firebase UID
        const createRequestData: GuestUserRequest = {
          web_user_id: firebaseUser.uid, // Use Firebase UID
          browser_info: getBrowserInfo(),
        };
        userResponse = await handleGuestUserRequest(createRequestData, authToken);
      }

      if (userResponse.success) {
        const userData: User = {
          web_user_id: firebaseUser.uid, // Always use Firebase UID
          name: userResponse.data.name || 'Guest User',
          user_type: userResponse.user_type || 'guest',
          lastInteraction: new Date(),
        };

        setUser(userData);
        saveUserToStorage(userData);
        console.log('User initialized successfully');
      } else {
        throw new Error('Failed to initialize user');
      }

    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to initialize user';
      setError(errorMessage);
      console.error('Error initializing user:', err);
      clearUserFromStorage();
    } finally {
      setIsLoading(false);
    }
  };

  const updateLastInteraction = () => {
    if (user) {
      const updatedUser = { ...user, lastInteraction: new Date() };
      setUser(updatedUser);
      saveUserToStorage(updatedUser);
    }
  };

  const clearUser = () => {
    setUser(null);
    clearUserFromStorage();
  };

  const refreshUser = async () => {
    await initializeUser();
  };

  // Initialize user when both auth token and Firebase user are available
  useEffect(() => {
    if (authToken && firebaseUser) {
      initializeUser();
    } else {
      setIsLoading(false);
    }
  }, [authToken, firebaseUser]);

  const value: UserContextType = {
    user,
    isLoading,
    error,
    initializeUser,
    updateLastInteraction,
    clearUser,
    refreshUser,
  };

  return (
    <UserContext.Provider value={value}>
      {children}
    </UserContext.Provider>
  );
}

export function useUser() {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
} 