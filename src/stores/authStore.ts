import { create } from 'zustand';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import type { User, AuthTokens } from '@/types';

const ACCESS_TOKEN_KEY = 'access_token';
const REFRESH_TOKEN_KEY = 'refresh_token';
const USER_KEY = 'user';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

/**
 * Secure storage wrapper for cross-platform support.
 * Uses SecureStore on native, localStorage on web.
 */
const secureStorage = {
  async getItem(key: string): Promise<string | null> {
    if (Platform.OS === 'web') {
      return localStorage.getItem(key);
    }
    return SecureStore.getItemAsync(key);
  },
  async setItem(key: string, value: string): Promise<void> {
    if (Platform.OS === 'web') {
      localStorage.setItem(key, value);
      return;
    }
    await SecureStore.setItemAsync(key, value);
  },
  async deleteItem(key: string): Promise<void> {
    if (Platform.OS === 'web') {
      localStorage.removeItem(key);
      return;
    }
    await SecureStore.deleteItemAsync(key);
  },
};

interface AuthState {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

interface AuthActions {
  login: (tokens: AuthTokens, user?: User) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (user: User | null) => void;
  refreshTokens: () => Promise<boolean>;
  initialize: () => Promise<void>;
}

export type AuthStore = AuthState & AuthActions;

export const useAuthStore = create<AuthStore>((set, get) => ({
  // Initial state
  user: null,
  token: null,
  refreshToken: null,
  isAuthenticated: false,
  isLoading: true,

  /**
   * Login action - stores tokens and user in state and SecureStore.
   */
  login: async (tokens: AuthTokens, user?: User) => {
    await secureStorage.setItem(ACCESS_TOKEN_KEY, tokens.access_token);
    await secureStorage.setItem(REFRESH_TOKEN_KEY, tokens.refresh_token);
    if (user) {
      await secureStorage.setItem(USER_KEY, JSON.stringify(user));
    }

    set({
      token: tokens.access_token,
      refreshToken: tokens.refresh_token,
      user: user ?? null,
      isAuthenticated: true,
      isLoading: false,
    });
  },

  /**
   * Logout action - clears tokens and user from state and SecureStore.
   */
  logout: async () => {
    await secureStorage.deleteItem(ACCESS_TOKEN_KEY);
    await secureStorage.deleteItem(REFRESH_TOKEN_KEY);
    await secureStorage.deleteItem(USER_KEY);

    set({
      user: null,
      token: null,
      refreshToken: null,
      isAuthenticated: false,
      isLoading: false,
    });
  },

  /**
   * Set user in state and persist to SecureStore.
   */
  setUser: (user: User | null) => {
    if (user) {
      secureStorage.setItem(USER_KEY, JSON.stringify(user));
    } else {
      secureStorage.deleteItem(USER_KEY);
    }
    set({ user });
  },

  /**
   * Refresh tokens using the refresh_token endpoint.
   * Returns true if successful, false otherwise.
   */
  refreshTokens: async (): Promise<boolean> => {
    const { refreshToken } = get();

    if (!refreshToken) {
      return false;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });

      if (!response.ok) {
        await get().logout();
        return false;
      }

      const tokens: AuthTokens = await response.json();

      await secureStorage.setItem(ACCESS_TOKEN_KEY, tokens.access_token);
      await secureStorage.setItem(REFRESH_TOKEN_KEY, tokens.refresh_token);

      set({
        token: tokens.access_token,
        refreshToken: tokens.refresh_token,
      });

      return true;
    } catch {
      await get().logout();
      return false;
    }
  },

  /**
   * Initialize auth state from SecureStore on app start.
   */
  initialize: async () => {
    set({ isLoading: true });

    try {
      const [accessToken, refreshToken, userJson] = await Promise.all([
        secureStorage.getItem(ACCESS_TOKEN_KEY),
        secureStorage.getItem(REFRESH_TOKEN_KEY),
        secureStorage.getItem(USER_KEY),
      ]);

      if (accessToken && refreshToken) {
        let user: User | null = null;
        if (userJson) {
          try {
            user = JSON.parse(userJson) as User;
          } catch {
            // Invalid JSON, ignore
          }
        }

        set({
          token: accessToken,
          refreshToken: refreshToken,
          user,
          isAuthenticated: true,
          isLoading: false,
        });
      } else {
        set({
          token: null,
          refreshToken: null,
          user: null,
          isAuthenticated: false,
          isLoading: false,
        });
      }
    } catch {
      set({
        token: null,
        refreshToken: null,
        user: null,
        isAuthenticated: false,
        isLoading: false,
      });
    }
  },
}));
