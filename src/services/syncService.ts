/**
 * Sync service for offline evaluation synchronization.
 */
import {
  readAsStringAsync,
  EncodingType,
} from 'expo-file-system/legacy';
import { useEvaluationsStore, LocalEvaluation } from '@stores/evaluationsStore';
import { useAuthStore } from '@stores/authStore';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';

/**
 * Sync request item for batch synchronization.
 */
export interface SyncRequestItem {
  local_id: string;
  child_id: string;
  diagnosis: string;
  probability: number;
  risk_level: string;
  is_simulation: boolean;
  notes: string | null;
  evaluated_at: string;
  image_base64: string;
}

/**
 * Sync response item from the server.
 */
export interface SyncResponseItem {
  local_id: string;
  server_id: string | null;
  status: 'created' | 'conflict' | 'error';
  server_data?: {
    id: string;
    diagnosis: string;
    probability: number;
    risk_level: string;
    evaluated_at: string;
  };
  error?: string;
}

/**
 * Batch sync response from the server.
 */
export interface BatchSyncResponse {
  results: SyncResponseItem[];
  synced_count: number;
  conflict_count: number;
  error_count: number;
}

/**
 * Maximum number of evaluations to sync in one batch.
 */
const BATCH_SIZE = 10;

/**
 * Maximum number of retry attempts before giving up on an evaluation.
 */
const MAX_RETRY_ATTEMPTS = 3;

/**
 * Convert a file URI to base64 string.
 * Note: In React Native, this requires the file system API.
 */
async function fileToBase64(uri: string): Promise<string> {
  try {
    const base64 = await readAsStringAsync(uri, {
      encoding: EncodingType.Base64,
    });
    return base64;
  } catch {
    throw new Error('Failed to read image file');
  }
}

/**
 * Sync service class for managing offline synchronization.
 */
class SyncService {
  private isSyncing = false;

  /**
   * Perform synchronization of pending evaluations.
   *
   * @param token - JWT access token for authentication
   * @returns Number of successfully synced evaluations
   */
  async syncPendingEvaluations(token: string): Promise<number> {
    if (this.isSyncing) {
      return 0;
    }

    this.isSyncing = true;
    const store = useEvaluationsStore.getState();
    store.setSyncing(true);

    try {
      const unsyncedEvaluations = store.getUnsyncedEvaluations();

      if (unsyncedEvaluations.length === 0) {
        return 0;
      }

      // Filter out evaluations that have exceeded max retry attempts
      const evaluationsToSync = unsyncedEvaluations.filter(
        (e) => e.syncAttempts < MAX_RETRY_ATTEMPTS
      );

      if (evaluationsToSync.length === 0) {
        return 0;
      }

      let totalSynced = 0;

      // Process in batches
      for (let i = 0; i < evaluationsToSync.length; i += BATCH_SIZE) {
        const batch = evaluationsToSync.slice(i, i + BATCH_SIZE);
        const synced = await this.syncBatch(batch, token);
        totalSynced += synced;
      }

      if (totalSynced > 0) {
        store.updateLastSyncAt();
      }

      return totalSynced;
    } finally {
      this.isSyncing = false;
      useEvaluationsStore.getState().setSyncing(false);
    }
  }

  /**
   * Sync a batch of evaluations.
   */
  private async syncBatch(
    evaluations: LocalEvaluation[],
    token: string
  ): Promise<number> {
    const store = useEvaluationsStore.getState();

    // Mark all items as in progress
    evaluations.forEach((e) => {
      store.markQueueItemInProgress(e.localId, true);
    });

    try {
      // Prepare sync request items
      const syncItems = await Promise.all(
        evaluations.map(async (e) => {
          const imageBase64 = await fileToBase64(e.imageUri);
          return {
            local_id: e.localId,
            child_id: e.childId,
            diagnosis: e.diagnosis,
            probability: e.probability,
            risk_level: e.riskLevel,
            is_simulation: e.isSimulation,
            notes: e.notes,
            evaluated_at: e.evaluatedAt,
            image_base64: imageBase64,
          } as SyncRequestItem;
        })
      );

      // Send batch sync request
      const response = await fetch(`${API_BASE_URL}/api/v1/evaluations/sync`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ evaluations: syncItems }),
      });

      if (!response.ok) {
        // Mark all as failed
        evaluations.forEach((e) => {
          store.markSyncFailed(e.localId, `HTTP ${response.status}`);
          store.markQueueItemInProgress(e.localId, false);
        });
        return 0;
      }

      const result: BatchSyncResponse = await response.json();
      let syncedCount = 0;

      // Process each result
      for (const item of result.results) {
        if (item.status === 'created' && item.server_id) {
          // Successfully created on server
          store.markSynced(item.local_id, item.server_id);
          syncedCount++;
        } else if (item.status === 'conflict' && item.server_data) {
          // Server wins - update local data with server data
          this.applyServerData(item.local_id, item.server_data);
          store.markSynced(item.local_id, item.server_data.id);
          syncedCount++;
        } else {
          // Error
          store.markSyncFailed(item.local_id, item.error || 'Unknown error');
          store.markQueueItemInProgress(item.local_id, false);
        }
      }

      return syncedCount;
    } catch (error) {
      // Mark all as failed
      evaluations.forEach((e) => {
        store.markSyncFailed(
          e.localId,
          error instanceof Error ? error.message : 'Sync failed'
        );
        store.markQueueItemInProgress(e.localId, false);
      });
      return 0;
    }
  }

  /**
   * Apply server data to a local evaluation (server wins conflict resolution).
   */
  private applyServerData(
    localId: string,
    serverData: NonNullable<SyncResponseItem['server_data']>
  ): void {
    const store = useEvaluationsStore.getState();
    const state = store;

    // Find and update the local evaluation with server data
    const evaluations = state.evaluations.map((e) => {
      if (e.localId === localId) {
        return {
          ...e,
          serverId: serverData.id,
          diagnosis: serverData.diagnosis as LocalEvaluation['diagnosis'],
          probability: serverData.probability,
          riskLevel: serverData.risk_level as LocalEvaluation['riskLevel'],
          evaluatedAt: serverData.evaluated_at,
          synced: true,
          lastSyncError: null,
        };
      }
      return e;
    });

    // Update the store directly (we need to add this action)
    useEvaluationsStore.setState({ evaluations });
  }

  /**
   * Check if there are pending evaluations to sync.
   */
  hasPendingSync(): boolean {
    const store = useEvaluationsStore.getState();
    return store.getSyncQueueLength() > 0;
  }

  /**
   * Get the count of pending sync items.
   */
  getPendingSyncCount(): number {
    return useEvaluationsStore.getState().getSyncQueueLength();
  }

  /**
   * Check if sync is currently in progress.
   */
  isSyncInProgress(): boolean {
    return this.isSyncing;
  }
}

// Export singleton instance
export const syncService = new SyncService();

/**
 * Get the authentication token from the auth store.
 */
export function getAuthToken(): string | null {
  return useAuthStore.getState().token;
}
