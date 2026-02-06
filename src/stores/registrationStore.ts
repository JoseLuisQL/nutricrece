/**
 * Store for managing offline registration queue.
 * Handles registration attempts when offline and syncs when connection is restored.
 */
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';

export interface PendingRegistration {
  id: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  consentGiven: boolean;
  createdAt: string;
  syncAttempts: number;
  lastSyncError: string | null;
}

interface RegistrationState {
  pendingRegistrations: PendingRegistration[];
  isSyncing: boolean;
  lastSyncAt: string | null;
}

interface RegistrationActions {
  addPendingRegistration: (data: Omit<PendingRegistration, 'id' | 'createdAt' | 'syncAttempts' | 'lastSyncError'>) => string;
  removePendingRegistration: (id: string) => void;
  markSyncFailed: (id: string, error: string) => void;
  incrementSyncAttempts: (id: string) => void;
  clearAllPending: () => void;
  setSyncing: (syncing: boolean) => void;
  updateLastSyncAt: () => void;
  getPendingCount: () => number;
  getPendingByEmail: (email: string) => PendingRegistration | undefined;
}

export type RegistrationStore = RegistrationState & RegistrationActions;

// Web storage
const webStorage = {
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

// Native storage
const nativeStorage = {
  getItem: async (name: string): Promise<string | null> => {
    return await AsyncStorage.getItem(name);
  },
  setItem: async (name: string, value: string): Promise<void> => {
    await AsyncStorage.setItem(name, value);
  },
  removeItem: async (name: string): Promise<void> => {
    await AsyncStorage.removeItem(name);
  },
};

const getStorage = () => {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return webStorage;
  }
  return nativeStorage;
};

function generateId(): string {
  return `reg_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

export const useRegistrationStore = create<RegistrationStore>()(
  persist(
    (set, get) => ({
      pendingRegistrations: [],
      isSyncing: false,
      lastSyncAt: null,

      addPendingRegistration: (data) => {
        const id = generateId();
        const registration: PendingRegistration = {
          id,
          email: data.email,
          password: data.password,
          firstName: data.firstName,
          lastName: data.lastName,
          consentGiven: data.consentGiven,
          createdAt: new Date().toISOString(),
          syncAttempts: 0,
          lastSyncError: null,
        };

        set((state) => ({
          pendingRegistrations: [...state.pendingRegistrations, registration],
        }));

        return id;
      },

      removePendingRegistration: (id) => {
        set((state) => ({
          pendingRegistrations: state.pendingRegistrations.filter((r) => r.id !== id),
        }));
      },

      markSyncFailed: (id, error) => {
        set((state) => ({
          pendingRegistrations: state.pendingRegistrations.map((r) =>
            r.id === id
              ? { ...r, lastSyncError: error, syncAttempts: r.syncAttempts + 1 }
              : r
          ),
        }));
      },

      incrementSyncAttempts: (id) => {
        set((state) => ({
          pendingRegistrations: state.pendingRegistrations.map((r) =>
            r.id === id ? { ...r, syncAttempts: r.syncAttempts + 1 } : r
          ),
        }));
      },

      clearAllPending: () => {
        set({ pendingRegistrations: [] });
      },

      setSyncing: (syncing) => {
        set({ isSyncing: syncing });
      },

      updateLastSyncAt: () => {
        set({ lastSyncAt: new Date().toISOString() });
      },

      getPendingCount: () => {
        return get().pendingRegistrations.length;
      },

      getPendingByEmail: (email) => {
        return get().pendingRegistrations.find(
          (r) => r.email.toLowerCase() === email.toLowerCase()
        );
      },
    }),
    {
      name: 'registration-storage',
      storage: createJSONStorage(() => getStorage()),
      partialize: (state) => ({
        pendingRegistrations: state.pendingRegistrations,
        lastSyncAt: state.lastSyncAt,
      }),
    }
  )
);
