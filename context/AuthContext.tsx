/**
 * Authentication Context Provider
 * 
 * Provides authentication state and actions throughout the app.
 * Manages user session, login/logout, and auth state.
 * 
 * @module context/AuthContext
 */

'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { User, AuthContextType, LoginCredentials, AuthState } from '@/types/auth';
import { loginAction, logoutAction, getCurrentUserAction } from '@/actions/auth-actions';

/**
 * Default auth state
 */
const defaultAuthState: AuthState = {
  user: null,
  isLoading: true,
  isAuthenticated: false,
  error: null,
};

/**
 * Auth Context
 */
const AuthContext = createContext<AuthContextType | undefined>(undefined);

/**
 * Auth Provider Props
 */
interface AuthProviderProps {
  children: React.ReactNode;
  initialUser?: User | null;
}

/**
 * Auth Provider Component
 * 
 * Wraps the application and provides auth state to all components.
 * Handles session checking on mount and provides login/logout functions.
 */
export function AuthProvider({ children, initialUser = null }: AuthProviderProps) {
  const router = useRouter();
  const [state, setState] = useState<AuthState>({
    ...defaultAuthState,
    user: initialUser,
    isAuthenticated: !!initialUser,
    isLoading: !initialUser, // Only loading if no initial user
  });

  /**
   * Check session on mount
   */
  const checkSession = useCallback(async () => {
    try {
      const user = await getCurrentUserAction();
      setState({
        user,
        isLoading: false,
        isAuthenticated: !!user,
        error: null,
      });
    } catch (error) {
      setState({
        user: null,
        isLoading: false,
        isAuthenticated: false,
        error: 'Session check failed',
      });
    }
  }, []);

  useEffect(() => {
    // Skip check if we have an initial user
    if (!initialUser) {
      checkSession();
    }
  }, [checkSession, initialUser]);

  /**
   * Login function
   * 
   * Kullanıcı girişi yapar ve authentication state'i günceller.
   * NOT: Yönlendirme işlemi login sayfası tarafından yapılır (useEffect ile).
   */
  const login = useCallback(async (credentials: LoginCredentials): Promise<boolean> => {
    setState(prev => ({ ...prev, isLoading: true, error: null }));

    try {
      const result = await loginAction(credentials);

      if (result.success) {
        // Session'ı refresh et ve user data'yı al
        await checkSession();
        return true;
      } else {
        setState(prev => ({
          ...prev,
          isLoading: false,
          error: result.error || 'Login failed',
        }));
        return false;
      }
    } catch (error) {
      setState(prev => ({
        ...prev,
        isLoading: false,
        error: 'An error occurred',
      }));
      return false;
    }
  }, [checkSession]);

  /**
   * Logout function
   * 
   * Oturum kapatma işlemi:
   * 1. Server-side session destroy et
   * 2. Client-side state'i temizle
   * 3. Login sayfasına yönlendir
   * 
   * NOT: await logoutAction() yaparken error olsa bile,
   * client state'i temizle ve login'e git (server'da zaten session kapanmıştır)
   */
  const logout = useCallback(async (): Promise<void> => {
    // Hemen state'i temizle (optimistic update)
    setState({
      user: null,
      isLoading: false,
      isAuthenticated: false,
      error: null,
    });

    try {
      // Server-side session destroy et
      await logoutAction();
    } catch (error) {
      // Server error olsa bile client state zaten temizlendi
      console.error('[Logout] Server error:', error);
    }
    
    // Login sayfasına yönlendir (back button ile geri dönüşü engelle)
    router.replace('/login');
  }, [router]);

  /**
   * Refresh session
   */
  const refreshSession = useCallback(async (): Promise<void> => {
    await checkSession();
  }, [checkSession]);

  const value: AuthContextType = {
    ...state,
    login,
    logout,
    refreshSession,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

/**
 * Hook to access auth context
 * 
 * @throws Error if used outside AuthProvider
 */
export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  
  return context;
}

/**
 * Hook to get current user
 * Convenience wrapper around useAuth
 */
export function useCurrentUser(): User | null {
  const { user } = useAuth();
  return user;
}

/**
 * Hook to check if user is admin
 */
export function useIsAdmin(): boolean {
  const { user } = useAuth();
  return user?.role === 'admin';
}
