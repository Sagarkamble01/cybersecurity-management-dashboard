import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiFetch, getCookie, setAccessToken } from '../lib/api';
import type { AuthTokenResponse, User } from '../types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (email: string, fullName: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const restoreSession = useCallback(async () => {
    try {
      const csrf = getCookie('aegis_csrf_token');
      if (!csrf) {
        setLoading(false);
        return;
      }
      const res = await fetch(`${import.meta.env.VITE_API_BASE_URL || '/api/v1'}/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrf,
        },
      });
      if (res.ok) {
        const data: AuthTokenResponse = await res.json();
        setAccessToken(data.access_token);
        setUser(data.user);
      }
    } catch {
      setAccessToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void restoreSession();
  }, [restoreSession]);

  const login = useCallback(async (email: string, password: string): Promise<User> => {
    const data = await apiFetch<AuthTokenResponse>(
      '/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      },
      false
    );
    setAccessToken(data.access_token);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (email: string, fullName: string, password: string): Promise<void> => {
    await apiFetch<User>(
      '/auth/register',
      {
        method: 'POST',
        body: JSON.stringify({ email, full_name: fullName, password }),
      },
      false
    );
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    try {
      await apiFetch('/auth/logout', { method: 'POST' }, false);
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  }, []);

  const refreshUser = useCallback(async (): Promise<void> => {
    const me = await apiFetch<User>('/auth/me');
    setUser(me);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
