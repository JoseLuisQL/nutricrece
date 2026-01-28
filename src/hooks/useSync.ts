/**
 * Hook for managing offline synchronization.
 */
import { useEffect, useRef, useCallback, useState } from 'react';
import { useNetworkState } from './useNetworkState';
import { syncService } from '@services/syncService';
import { useEvaluationsStore } from '@stores/evaluationsStore';
import { useAuthStore } from '@stores/authStore';

export interface SyncState {
  /** Whether sync is currently in progress */
  isSyncing: boolean;
  /** Number of pending evaluations to sync */
  pendingCount: number;
  /** Last sync timestamp */
  lastSyncAt: string | null;
  /** Whether the device is online */
  isOnline: boolean;
  /** Trigger manual sync */
  triggerSync: () => Promise<number>;
}

/**
 * Hook to manage automatic offline synchronization.
 * Automatically syncs pending evaluations when connection is restored.
 *
 * @returns Sync state and control functions
 */
export function useSync(): SyncState {
  const networkState = useNetworkState();
  const { isSyncing, lastSyncAt, syncQueue } = useEvaluationsStore();
  const { isAuthenticated } = useAuthStore();
  const safeQueue = syncQueue ?? [];
  const [pendingCount, setPendingCount] = useState(safeQueue.length);
  const wasOfflineRef = useRef(false);
  const syncInProgressRef = useRef(false);

  useEffect(() => {
    setPendingCount(safeQueue.length);
  }, [safeQueue.length]);

  /**
   * Trigger synchronization.
   */
  const triggerSync = useCallback(async (): Promise<number> => {
    if (syncInProgressRef.current) {
      return 0;
    }

    if (!isAuthenticated) {
      return 0;
    }

    if (!networkState.isConnected) {
      return 0;
    }

    syncInProgressRef.current = true;
    try {
      return await syncService.syncPendingEvaluations();
    } finally {
      syncInProgressRef.current = false;
    }
  }, [networkState.isConnected, isAuthenticated]);

  /**
   * Auto-sync when connection is restored.
   */
  useEffect(() => {
    if (!networkState.isConnected && !networkState.isLoading) {
      wasOfflineRef.current = true;
    }

    if (
      networkState.isConnected &&
      wasOfflineRef.current &&
      !networkState.isLoading
    ) {
      wasOfflineRef.current = false;
      const timeout = setTimeout(() => {
        triggerSync();
      }, 1000);
      return () => clearTimeout(timeout);
    }
  }, [networkState.isConnected, networkState.isLoading, triggerSync]);

  /**
   * Initial sync on mount if there are pending items.
   */
  useEffect(() => {
    if (
      networkState.isConnected &&
      !networkState.isLoading &&
      safeQueue.length > 0
    ) {
      triggerSync();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [networkState.isLoading]);

  return {
    isSyncing,
    pendingCount,
    lastSyncAt,
    isOnline: networkState.isConnected,
    triggerSync,
  };
}
