/**
 * Hook for automatic registration sync when network becomes available.
 */
import { useEffect, useCallback, useRef } from 'react';
import { useNetworkState } from './useNetworkState';
import { useRegistrationStore } from '@stores/registrationStore';
import { registrationSyncService } from '@services/registrationSyncService';

interface UseRegistrationSyncOptions {
  /** Enable automatic sync when connection is restored */
  autoSync?: boolean;
  /** Callback when sync completes */
  onSyncComplete?: (syncedCount: number) => void;
  /** Callback when sync fails */
  onSyncError?: (error: Error) => void;
}

interface UseRegistrationSyncReturn {
  /** Whether there are pending registrations */
  hasPending: boolean;
  /** Number of pending registrations */
  pendingCount: number;
  /** Whether sync is in progress */
  isSyncing: boolean;
  /** Manually trigger sync */
  syncNow: () => Promise<number>;
}

/**
 * Hook to manage automatic registration synchronization.
 * Syncs pending registrations when network becomes available.
 */
export function useRegistrationSync(
  options: UseRegistrationSyncOptions = {}
): UseRegistrationSyncReturn {
  const { autoSync = true, onSyncComplete, onSyncError } = options;
  
  const { isConnected, isInternetReachable } = useNetworkState();
  const { pendingRegistrations, isSyncing } = useRegistrationStore();
  const wasOfflineRef = useRef(false);

  const syncNow = useCallback(async (): Promise<number> => {
    try {
      const syncedCount = await registrationSyncService.syncPendingRegistrations();
      onSyncComplete?.(syncedCount);
      return syncedCount;
    } catch (error) {
      onSyncError?.(error instanceof Error ? error : new Error('Sync failed'));
      return 0;
    }
  }, [onSyncComplete, onSyncError]);

  // Auto-sync when connection is restored
  useEffect(() => {
    if (!autoSync) return;

    const isOnline = isConnected && (isInternetReachable !== false);
    
    if (!isOnline) {
      wasOfflineRef.current = true;
      return;
    }

    // Connection restored and we have pending registrations
    if (wasOfflineRef.current && pendingRegistrations.length > 0) {
      wasOfflineRef.current = false;
      syncNow();
    }
  }, [isConnected, isInternetReachable, pendingRegistrations.length, autoSync, syncNow]);

  return {
    hasPending: pendingRegistrations.length > 0,
    pendingCount: pendingRegistrations.length,
    isSyncing,
    syncNow,
  };
}
