/**
 * Secure storage service for sensitive data like tokens.
 * Uses expo-secure-store on native platforms and localStorage on web.
 */
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

const STORAGE_KEYS = {
  ACCESS_TOKEN: 'nutricrece_access_token',
  REFRESH_TOKEN: 'nutricrece_refresh_token',
  USER_DATA: 'nutricrece_user_data',
} as const;

type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

/**
 * Check if secure storage is available on the current platform.
 */
async function isSecureStoreAvailable(): Promise<boolean> {
  if (Platform.OS === 'web') {
    return false;
  }
  return await SecureStore.isAvailableAsync();
}

/**
 * Save a value securely.
 * Uses SecureStore on native, localStorage on web.
 */
async function setItem(key: StorageKey, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(key, value);
    }
    return;
  }

  const available = await isSecureStoreAvailable();
  if (available) {
    await SecureStore.setItemAsync(key, value);
  } else {
    // Fallback to AsyncStorage if SecureStore not available
    const AsyncStorage = await import('@react-native-async-storage/async-storage');
    await AsyncStorage.default.setItem(key, value);
  }
}

/**
 * Get a value from secure storage.
 */
async function getItem(key: StorageKey): Promise<string | null> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') {
      return window.localStorage.getItem(key);
    }
    return null;
  }

  const available = await isSecureStoreAvailable();
  if (available) {
    return await SecureStore.getItemAsync(key);
  } else {
    const AsyncStorage = await import('@react-native-async-storage/async-storage');
    return await AsyncStorage.default.getItem(key);
  }
}

/**
 * Remove a value from secure storage.
 */
async function removeItem(key: StorageKey): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') {
      window.localStorage.removeItem(key);
    }
    return;
  }

  const available = await isSecureStoreAvailable();
  if (available) {
    await SecureStore.deleteItemAsync(key);
  } else {
    const AsyncStorage = await import('@react-native-async-storage/async-storage');
    await AsyncStorage.default.removeItem(key);
  }
}

/**
 * Token-specific functions for convenience.
 */
export const secureStorage = {
  // Access token
  async setAccessToken(token: string): Promise<void> {
    await setItem(STORAGE_KEYS.ACCESS_TOKEN, token);
  },

  async getAccessToken(): Promise<string | null> {
    return await getItem(STORAGE_KEYS.ACCESS_TOKEN);
  },

  async removeAccessToken(): Promise<void> {
    await removeItem(STORAGE_KEYS.ACCESS_TOKEN);
  },

  // Refresh token
  async setRefreshToken(token: string): Promise<void> {
    await setItem(STORAGE_KEYS.REFRESH_TOKEN, token);
  },

  async getRefreshToken(): Promise<string | null> {
    return await getItem(STORAGE_KEYS.REFRESH_TOKEN);
  },

  async removeRefreshToken(): Promise<void> {
    await removeItem(STORAGE_KEYS.REFRESH_TOKEN);
  },

  // User data
  async setUserData(user: object): Promise<void> {
    await setItem(STORAGE_KEYS.USER_DATA, JSON.stringify(user));
  },

  async getUserData<T>(): Promise<T | null> {
    const data = await getItem(STORAGE_KEYS.USER_DATA);
    if (data) {
      try {
        return JSON.parse(data) as T;
      } catch {
        return null;
      }
    }
    return null;
  },

  async removeUserData(): Promise<void> {
    await removeItem(STORAGE_KEYS.USER_DATA);
  },

  // Clear all auth data
  async clearAll(): Promise<void> {
    await Promise.all([
      removeItem(STORAGE_KEYS.ACCESS_TOKEN),
      removeItem(STORAGE_KEYS.REFRESH_TOKEN),
      removeItem(STORAGE_KEYS.USER_DATA),
    ]);
  },

  // Check availability
  isSecureStoreAvailable,
};
