import { create } from 'zustand';
import { persist, createJSONStorage, StateStorage } from 'zustand/middleware';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Diagnosis, RiskLevel } from '@/types';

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

/**
 * Local evaluation interface with synced flag for offline support.
 */
export interface LocalEvaluation {
  /** Unique local ID (UUID generated on device) */
  localId: string;
  /** Server ID (null if not yet synced) */
  serverId: string | null;
  /** Child ID this evaluation belongs to */
  childId: string;
  /** Local image URI */
  imageUri: string;
  /** Diagnosis result */
  diagnosis: Diagnosis;
  /** Probability percentage (0-100) */
  probability: number;
  /** Risk level based on probability */
  riskLevel: RiskLevel;
  /** Whether this is a simulated evaluation */
  isSimulation: boolean;
  /** Optional notes */
  notes: string | null;
  /** When the evaluation was performed */
  evaluatedAt: string;
  /** Whether this evaluation has been synced to the server */
  synced: boolean;
  /** Timestamp when the evaluation was created locally */
  createdAt: string;
  /** Number of sync attempts (for retry logic) */
  syncAttempts: number;
  /** Last sync error message (if any) */
  lastSyncError: string | null;
}

/**
 * Pending sync item in the queue.
 */
export interface SyncQueueItem {
  /** Local evaluation ID to sync */
  localId: string;
  /** When this item was added to the queue */
  addedAt: string;
  /** Whether sync is currently in progress */
  inProgress: boolean;
}

interface EvaluationsState {
  /** All locally stored evaluations */
  evaluations: LocalEvaluation[];
  /** Queue of evaluations pending sync */
  syncQueue: SyncQueueItem[];
  /** Whether sync is currently running */
  isSyncing: boolean;
  /** Last successful sync timestamp */
  lastSyncAt: string | null;
}

interface EvaluationsActions {
  /** Add a new local evaluation */
  addEvaluation: (evaluation: Omit<LocalEvaluation, 'synced' | 'createdAt' | 'syncAttempts' | 'lastSyncError'>) => void;
  /** Mark an evaluation as synced with server ID */
  markSynced: (localId: string, serverId: string) => void;
  /** Mark an evaluation sync as failed */
  markSyncFailed: (localId: string, error: string) => void;
  /** Get all unsynced evaluations */
  getUnsyncedEvaluations: () => LocalEvaluation[];
  /** Get evaluations for a specific child */
  getEvaluationsByChild: (childId: string) => LocalEvaluation[];
  /** Add an evaluation to the sync queue */
  addToSyncQueue: (localId: string) => void;
  /** Remove an evaluation from the sync queue */
  removeFromSyncQueue: (localId: string) => void;
  /** Mark a queue item as in progress */
  markQueueItemInProgress: (localId: string, inProgress: boolean) => void;
  /** Set syncing state */
  setSyncing: (isSyncing: boolean) => void;
  /** Update last sync timestamp */
  updateLastSyncAt: () => void;
  /** Clear all local data (for logout) */
  clearAll: () => void;
  /** Remove an evaluation by local ID */
  removeEvaluation: (localId: string) => void;
  /** Get sync queue length */
  getSyncQueueLength: () => number;
}

export type EvaluationsStore = EvaluationsState & EvaluationsActions;

/**
 * Type for the persisted state (excludes isSyncing which is transient).
 */
type PersistedEvaluationsState = Pick<EvaluationsState, 'evaluations' | 'syncQueue' | 'lastSyncAt'>;

export const useEvaluationsStore = create<EvaluationsStore>()(
  persist(
    (set, get) => ({
      // Initial state
      evaluations: [],
      syncQueue: [],
      isSyncing: false,
      lastSyncAt: null,

      /**
       * Add a new local evaluation.
       * Automatically sets synced=false and adds to sync queue.
       */
      addEvaluation: (evaluation) => {
        const newEvaluation: LocalEvaluation = {
          ...evaluation,
          synced: false,
          createdAt: new Date().toISOString(),
          syncAttempts: 0,
          lastSyncError: null,
        };

        set((state) => ({
          evaluations: [newEvaluation, ...state.evaluations],
        }));

        // Add to sync queue
        get().addToSyncQueue(evaluation.localId);
      },

      /**
       * Mark an evaluation as successfully synced.
       */
      markSynced: (localId, serverId) => {
        set((state) => ({
          evaluations: state.evaluations.map((e) =>
            e.localId === localId
              ? { ...e, synced: true, serverId, lastSyncError: null }
              : e
          ),
        }));

        // Remove from sync queue
        get().removeFromSyncQueue(localId);
      },

      /**
       * Mark an evaluation sync as failed.
       */
      markSyncFailed: (localId, error) => {
        set((state) => ({
          evaluations: state.evaluations.map((e) =>
            e.localId === localId
              ? { ...e, syncAttempts: e.syncAttempts + 1, lastSyncError: error }
              : e
          ),
        }));
      },

      /**
       * Get all unsynced evaluations.
       */
      getUnsyncedEvaluations: () => {
        return get().evaluations.filter((e) => !e.synced);
      },

      /**
       * Get evaluations for a specific child.
       */
      getEvaluationsByChild: (childId) => {
        return get().evaluations.filter((e) => e.childId === childId);
      },

      /**
       * Add an evaluation to the sync queue.
       */
      addToSyncQueue: (localId) => {
        set((state) => {
          // Don't add if already in queue
          if (state.syncQueue.some((item) => item.localId === localId)) {
            return state;
          }

          const newItem: SyncQueueItem = {
            localId,
            addedAt: new Date().toISOString(),
            inProgress: false,
          };

          return {
            syncQueue: [...state.syncQueue, newItem],
          };
        });
      },

      /**
       * Remove an evaluation from the sync queue.
       */
      removeFromSyncQueue: (localId) => {
        set((state) => ({
          syncQueue: state.syncQueue.filter((item) => item.localId !== localId),
        }));
      },

      /**
       * Mark a queue item as in progress.
       */
      markQueueItemInProgress: (localId, inProgress) => {
        set((state) => ({
          syncQueue: state.syncQueue.map((item) =>
            item.localId === localId ? { ...item, inProgress } : item
          ),
        }));
      },

      /**
       * Set syncing state.
       */
      setSyncing: (isSyncing) => {
        set({ isSyncing });
      },

      /**
       * Update last sync timestamp.
       */
      updateLastSyncAt: () => {
        set({ lastSyncAt: new Date().toISOString() });
      },

      /**
       * Clear all local data.
       */
      clearAll: () => {
        set({
          evaluations: [],
          syncQueue: [],
          isSyncing: false,
          lastSyncAt: null,
        });
      },

      /**
       * Remove an evaluation by local ID.
       */
      removeEvaluation: (localId) => {
        set((state) => ({
          evaluations: state.evaluations.filter((e) => e.localId !== localId),
          syncQueue: state.syncQueue.filter((item) => item.localId !== localId),
        }));
      },

      /**
       * Get sync queue length.
       */
      getSyncQueueLength: () => {
        return get().syncQueue.length;
      },
    }),
    {
      name: 'evaluations-storage',
      storage: createJSONStorage<PersistedEvaluationsState>(() => getStorage()),
      partialize: (state): PersistedEvaluationsState => ({
        evaluations: state.evaluations,
        syncQueue: state.syncQueue,
        lastSyncAt: state.lastSyncAt,
      }),
    }
  )
);
