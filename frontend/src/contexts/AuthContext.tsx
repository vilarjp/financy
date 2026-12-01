import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useApolloClient } from '@apollo/client';
import {
  clearAuthSession,
  getStoredToken,
  getStoredUser,
  saveAuthSession,
  updateStoredUser,
  type AuthUser,
} from '@/lib/auth';
import { setOnUnauthenticatedCallback } from '@/lib/apollo';
import { ME_QUERY } from '@/graphql/operations';

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  setSession: (token: string, user: AuthUser, rememberMe: boolean) => void;
  updateUser: (user: AuthUser) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const apolloClient = useApolloClient();
  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [user, setUser] = useState<AuthUser | null>(() => getStoredUser());
  const [isLoading, setIsLoading] = useState<boolean>(() => Boolean(getStoredToken()));

  const handleForceLogout = useCallback(() => {
    clearAuthSession();
    setToken(null);
    setUser(null);
    setIsLoading(false);
    void apolloClient.clearStore();
  }, [apolloClient]);

  useEffect(() => {
    setOnUnauthenticatedCallback(handleForceLogout);
  }, [handleForceLogout]);

  useEffect(() => {
    let active = true;
    const storedToken = getStoredToken();
    if (!storedToken) {
      setIsLoading(false);
      return;
    }

    apolloClient
      .query<{ me: AuthUser }>({
        query: ME_QUERY,
        fetchPolicy: 'network-only',
      })
      .then(({ data }) => {
        if (!active) return;
        if (data?.me) {
          setUser(data.me);
          updateStoredUser(data.me);
        }
      })
      .catch(() => {
        // UNAUTHENTICATED is handled by Apollo errorLink
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [apolloClient]);

  const setSession = useCallback((newToken: string, newUser: AuthUser, rememberMe: boolean) => {
    saveAuthSession(newToken, newUser, rememberMe);
    setToken(newToken);
    setUser(newUser);
  }, []);

  const updateUser = useCallback((updatedUser: AuthUser) => {
    updateStoredUser(updatedUser);
    setUser(updatedUser);
  }, []);

  const logout = useCallback(async () => {
    clearAuthSession();
    setToken(null);
    setUser(null);
    await apolloClient.clearStore();
  }, [apolloClient]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(token),
        isLoading,
        setSession,
        updateUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
