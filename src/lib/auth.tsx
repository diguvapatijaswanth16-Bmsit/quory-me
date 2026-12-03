import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { ApiError, get, post } from './api';

export interface AuthUser {
  id: string;
  role: 'student' | 'teacher' | 'parent';
  name: string;
  email: string;
  isDemo: boolean;
}

interface AuthState {
  user: AuthUser | null;
  profile: Record<string, any> | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (payload: Record<string, unknown>) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [profile, setProfile] = useState<Record<string, any> | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      const data = await get<{ user: AuthUser; profile: Record<string, any> | null }>('/auth/me');
      setUser(data.user);
      setProfile(data.profile);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setUser(null);
        setProfile(null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const login = useCallback(async (email: string, password: string) => {
    const data = await post<{ user: AuthUser }>('/auth/login', { email, password });
    setUser(data.user);
    await load();
    return data.user;
  }, [load]);

  const register = useCallback(async (payload: Record<string, unknown>) => {
    const data = await post<{ user: AuthUser }>('/auth/register', payload);
    setUser(data.user);
    await load();
    return data.user;
  }, [load]);

  const logout = useCallback(async () => {
    await post('/auth/logout');
    setUser(null);
    setProfile(null);
  }, []);

  const value = useMemo(
    () => ({ user, profile, loading, login, register, logout, refresh: load }),
    [user, profile, loading, login, register, logout, load],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
