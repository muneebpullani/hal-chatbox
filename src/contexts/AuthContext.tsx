import React, { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { auth } from '@/lib/firebase';
import { 
  onAuthStateChanged, 
  createUserWithEmailAndPassword, 
  sendSignInLinkToEmail, 
  isSignInWithEmailLink, 
  signInWithEmailLink,
  signInAnonymously
} from 'firebase/auth';
import type { User } from 'firebase/auth';

interface AuthContextType {
  user: User | null;
  signUpWithEmailAndPassword: (email: string, password: string) => Promise<void>;
  signInWithEmailLink: (email: string) => Promise<void>;
  signInAnonymously: () => Promise<User>;
  signOut: () => Promise<void>;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [hasAttemptedAnonymousSignIn, setHasAttemptedAnonymousSignIn] = useState(false);

  // Handle authentication state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      console.log('User state changed: ', user);
      
      // If no user is signed in and we haven't attempted anonymous sign-in yet
      if (!user && !hasAttemptedAnonymousSignIn) {
        try {
          console.log('No user found, signing in anonymously...');
          setHasAttemptedAnonymousSignIn(true);
          const userCredential = await signInAnonymously(auth);
          console.log('Anonymous sign-in successful');
        } catch (error) {
          console.error('Error signing in anonymously:', error);
          setHasAttemptedAnonymousSignIn(true);
        }
      } else if (user) {
        setUser(user);
        // Reset the flag when we have a user (either anonymous or authenticated)
        setHasAttemptedAnonymousSignIn(false);
      }
    });
    return () => unsubscribe();
  }, [hasAttemptedAnonymousSignIn]);

  // Authentication methods
  const handleSignUpWithEmailAndPassword = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      // If user is currently anonymous, sign out first
      if (user?.isAnonymous) {
        await auth.signOut();
      }
      
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      console.log('Email/password sign-up successful');
    } catch (error) {
      console.error('Error signing up with email and password:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignInWithEmailLink = async (email: string) => {
    setIsLoading(true);
    try {
      // Check if this is a sign-in link
      if (isSignInWithEmailLink(auth, window.location.href)) {
        // If user is currently anonymous, sign out first
        if (user?.isAnonymous) {
          await auth.signOut();
        }
        
        // The client SDK will automatically handle the sign-in
        await signInWithEmailLink(auth, email, window.location.href);
      } else {
        // Send the sign-in link
        const actionCodeSettings = {
          url: window.location.href,
          handleCodeInApp: true,
        };
        await sendSignInLinkToEmail(auth, email, actionCodeSettings);
        // Save the email for later use
        window.localStorage.setItem('emailForSignIn', email);
      }
    } catch (error) {
      console.error('Error with email link sign-in:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignInAnonymously = async () => {
    setIsLoading(true);
    try {
      const userCredential = await signInAnonymously(auth);
      console.log('Anonymous sign-in successful');
      return userCredential.user;
    } catch (error) {
      console.error('Error signing in anonymously:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignOut = async () => {
    setIsLoading(true);
    try {
      await auth.signOut();
      // After sign out, attempt anonymous sign-in again
      setHasAttemptedAnonymousSignIn(false);
    } catch (error) {
      console.error('Error signing out:', error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const value: AuthContextType = {
    user,
    signUpWithEmailAndPassword: handleSignUpWithEmailAndPassword,
    signInWithEmailLink: handleSignInWithEmailLink,
    signInAnonymously: handleSignInAnonymously,
    signOut: handleSignOut,
    isLoading
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}; 