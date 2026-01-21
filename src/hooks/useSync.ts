/**
 * Hook for managing offline synchronization.
 */
import { useEffect, useRef, useCallback, useState } from 'react';
import { useNetworkState } from './useNetworkState';
import { syncService, getAuthToken } from '@services/syncService';
import { useEvaluationsStore } from '@stores/evaluationsStore';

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
  const safeQueue = syncQueue ?? [];
  const [pendingCount, setPendingCount] = useState(safeQueue.length);
  const wasOfflineRef = useRef(false);
  const syncInProgressRef = useRef(false);

  // Update pending count when sync queue changes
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

    const token = getAuthToken();
    if (!token) {
      return 0;
    }

    if (!networkState.isConnected) {
      return 0;
    }

    syncInProgressRef.current = true;
    try {
      return await syncService.syncPendingEvaluations(token);
    } finally {
      syncInProgressRef.current = false;
    }
  }, [networkState.isConnected]);

  /**
   * Auto-sync when connection is restored.
   */
  useEffect(() => {
    // Track offline state
    if (!networkState.isConnected && !networkState.isLoading) {
      wasOfflineRef.current = true;
    }

    // Sync when coming back online
    if (
      networkState.isConnected &&
      wasOfflineRef.current &&
      !networkState.isLoading
    ) {
      wasOfflineRef.current = false;
      // Trigger sync after a short delay to allow connection to stabilize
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
    // Only run on initial mount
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
