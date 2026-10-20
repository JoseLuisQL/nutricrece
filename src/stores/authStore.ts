import { create } from 'zustand';
import { persist, createJSONStorage, StateStorage } from 'zustand/middleware';
import { Platform } from 'react-native';
import { secureStorage } from '@services/secureStorage';
import { appFetch } from '@services/mockBackend';
import type { User, AuthTokens } from '@/types';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

// Web storage using localStorage (non-sensitive data only for hydration state)
const webStorage: StateStorage = {
  getItem: (name: string): string | null => {
    if (typeof window === 'undefined') return null;
    return window.localStorage.getItem(name);
  },
  setItem: (name: string, value: string): void => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(name, value);
  },
  removeItem: (name: string): void => {
    if (typeof window === 'undefined') return;
    window.localStorage.removeItem(name);
  },
};

// Secure storage adapter for native platforms
const secureStorageAdapter: StateStorage = {
  getItem: async (_name: string): Promise<string | null> => {
    try {
      const [accessToken, refreshToken, userData] = await Promise.all([
        secureStorage.getAccessToken(),
        secureStorage.getRefreshToken(),
        secureStorage.getUserData<User>(),
      ]);
      
      const state = {
        state: {
          user: userData,
          token: accessToken,
          refreshToken: refreshToken,
          isAuthenticated: !!accessToken,
          isLoading: false,
        },
        version: 0,
      };
      
      return JSON.stringify(state);
    } catch {
      return null;
    }
  },
  setItem: async (_name: string, value: string): Promise<void> => {
    try {
      const parsed = JSON.parse(value);
      const { token, refreshToken, user } = parsed.state || {};
      
      await Promise.all([
        token ? secureStorage.setAccessToken(token) : secureStorage.removeAccessToken(),
        refreshToken ? secureStorage.setRefreshToken(refreshToken) : secureStorage.removeRefreshToken(),
        user ? secureStorage.setUserData(user) : secureStorage.removeUserData(),
      ]);
    } catch {
      // Ignore errors
    }
  },
  removeItem: async (_name: string): Promise<void> => {
    await secureStorage.clearAll();
  },
};

const getStorage = (): StateStorage => {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return webStorage;
  }
  return secureStorageAdapter;
};

interface AuthState {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

interface AuthActions {
  login: (tokens: AuthTokens, user?: User) => void;
  logout: () => void;
  setUser: (user: User | null) => void;
  setLoading: (loading: boolean) => void;
  refreshTokens: () => Promise<boolean>;
}

export type AuthStore = AuthState & AuthActions;

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      refreshToken: null,
      isAuthenticated: false,
      isLoading: false,

      login: (tokens: AuthTokens, user?: User) => {
        set({
          token: tokens.access_token,
          refreshToken: tokens.refresh_token,
          user: user ?? null,
          isAuthenticated: true,
          isLoading: false,
        });
      },

      logout: () => {
        set({
          user: null,
          token: null,
          refreshToken: null,
          isAuthenticated: false,
          isLoading: false,
        });
      },

      setUser: (user: User | null) => {
        set({ user });
      },

      setLoading: (loading: boolean) => {
        set({ isLoading: loading });
      },

      refreshTokens: async (): Promise<boolean> => {
        const { refreshToken } = get();

        if (!refreshToken) {
          return false;
        }

        try {
          const response = await appFetch(`${API_BASE_URL}/api/v1/auth/refresh`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ refresh_token: refreshToken }),
          });

          if (!response.ok) {
            get().logout();
            return false;
          }

          const tokens: AuthTokens = await response.json();

          set({
            token: tokens.access_token,
            refreshToken: tokens.refresh_token,
          });

          return true;
        } catch {
          get().logout();
          return false;
        }
      },
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => getStorage()),
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
