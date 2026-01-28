/**
 * Zustand store for ML Model offline management
 */
import { create } from 'zustand';
import { persist, createJSONStorage, StateStorage } from 'zustand/middleware';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { MLModel } from '@/types';

// Web storage using localStorage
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

// Native storage using AsyncStorage
const nativeStorage: StateStorage = {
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

const getStorage = (): StateStorage => {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    return webStorage;
  }
  return nativeStorage;
};

export interface LocalModelInfo {
  id: string;
  name: string;
  version: string;
  modelFormat: string;
  localPath: string;
  fileHash: string;
  fileSize: number;
  downloadedAt: string;
  inputShape: {
    width: number;
    height: number;
    channels: number;
  };
  labels: string[];
  preprocessing: Record<string, unknown> | null;
}

interface MLModelState {
  // Currently downloaded model info
  localModel: LocalModelInfo | null;

  // Download state
  downloadProgress: number;
  isDownloading: boolean;
  downloadError: string | null;

  // Last sync timestamp
  lastSyncAt: string | null;
}

interface MLModelActions {
  // Set the downloaded model info
  setLocalModel: (model: LocalModelInfo | null) => void;

  // Update download progress
  setDownloadProgress: (progress: number) => void;
  setIsDownloading: (isDownloading: boolean) => void;
  setDownloadError: (error: string | null) => void;

  // Update sync timestamp
  updateLastSync: () => void;

  // Clear the local model
  clearLocalModel: () => void;

  // Check if model needs update
  needsUpdate: (serverModel: MLModel) => boolean;
}

export type MLModelStore = MLModelState & MLModelActions;

export const useMLModelStore = create<MLModelStore>()(
  persist(
    (set, get) => ({
      // Initial state
      localModel: null,
      downloadProgress: 0,
      isDownloading: false,
      downloadError: null,
      lastSyncAt: null,

      setLocalModel: (model: LocalModelInfo | null) => {
        set({ localModel: model, downloadError: null });
      },

      setDownloadProgress: (progress: number) => {
        set({ downloadProgress: progress });
      },

      setIsDownloading: (isDownloading: boolean) => {
        set({ isDownloading });
        if (!isDownloading) {
          set({ downloadProgress: 0 });
        }
      },

      setDownloadError: (error: string | null) => {
        set({ downloadError: error, isDownloading: false, downloadProgress: 0 });
      },

      updateLastSync: () => {
        set({ lastSyncAt: new Date().toISOString() });
      },

      clearLocalModel: () => {
        set({
          localModel: null,
          downloadProgress: 0,
          isDownloading: false,
          downloadError: null,
        });
      },

      needsUpdate: (serverModel: MLModel): boolean => {
        const { localModel } = get();

        if (!localModel) return true;

        // Check if the model ID or version changed
        if (localModel.id !== serverModel.id) return true;
        if (localModel.version !== serverModel.version) return true;

        // Check if file hash changed
        if (localModel.fileHash !== serverModel.file_hash) return true;

        return false;
      },
    }),
    {
      name: 'ml-model-storage',
      storage: createJSONStorage(() => getStorage()),
      partialize: (state) => ({
        localModel: state.localModel,
        lastSyncAt: state.lastSyncAt,
      }),
    }
  )
);
