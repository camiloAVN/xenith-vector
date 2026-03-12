'use client';

import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from 'react';
import type { JwtPayload } from '@xenith/shared-types';
import {
  getUserFromToken,
  isAuthenticated,
  saveTokens,
  clearTokens,
} from '@/lib/auth';
import { apiPost } from '@/lib/api-client';

interface LoginPayload {
  email: string;
  password: string;
  tenantSlug?: string;
}

interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    isSuperAdmin: boolean;
    role: string;
  };
}

interface AuthContextValue {
  user: JwtPayload | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (payload: LoginPayload) => Promise<{ isSuperAdmin: boolean }>;
  logout: () => Promise<void>;
  refreshAuth: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<JwtPayload | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshAuth = useCallback(() => {
    if (isAuthenticated()) {
      setUser(getUserFromToken());
    } else {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    refreshAuth();
    setIsLoading(false);
  }, [refreshAuth]);

  const login = useCallback(async (payload: LoginPayload) => {
    const res = await apiPost<LoginResponse>('/api/auth/login', payload);
    saveTokens(res.accessToken, res.refreshToken);
    const decoded = getUserFromToken();
    setUser(decoded);
    return { isSuperAdmin: res.user.isSuperAdmin };
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiPost('/api/auth/logout');
    } catch {
      // ignore — clear locally regardless
    }
    clearTokens();
    setUser(null);
    window.location.href = '/login';
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: user !== null,
        login,
        logout,
        refreshAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
