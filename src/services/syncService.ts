/**
 * Sync service for offline evaluation synchronization.
 */
import {
  readAsStringAsync,
  EncodingType,
} from 'expo-file-system/legacy';
import { useEvaluationsStore, LocalEvaluation } from '@stores/evaluationsStore';
import { useAuthStore } from '@stores/authStore';
import { api } from './apiClient';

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
   * @returns Number of successfully synced evaluations
   */
  async syncPendingEvaluations(): Promise<number> {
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

      const evaluationsToSync = unsyncedEvaluations.filter(
        (e) => e.syncAttempts < MAX_RETRY_ATTEMPTS
      );

      if (evaluationsToSync.length === 0) {
        return 0;
      }

      let totalSynced = 0;

      for (let i = 0; i < evaluationsToSync.length; i += BATCH_SIZE) {
        const batch = evaluationsToSync.slice(i, i + BATCH_SIZE);
        const synced = await this.syncBatch(batch);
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
    evaluations: LocalEvaluation[]
  ): Promise<number> {
    const store = useEvaluationsStore.getState();

    evaluations.forEach((e) => {
      store.markQueueItemInProgress(e.localId, true);
    });

    try {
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

      const response = await api.post<BatchSyncResponse>(
        '/api/v1/evaluations/sync',
        { evaluations: syncItems }
      );

      if (response.error) {
        evaluations.forEach((e) => {
          store.markSyncFailed(e.localId, response.error!);
          store.markQueueItemInProgress(e.localId, false);
        });
        return 0;
      }

      const result = response.data!;
      let syncedCount = 0;

      for (const item of result.results) {
        if (item.status === 'created' && item.server_id) {
          store.markSynced(item.local_id, item.server_id);
          syncedCount++;
        } else if (item.status === 'conflict' && item.server_data) {
          this.applyServerData(item.local_id, item.server_data);
          store.markSynced(item.local_id, item.server_data.id);
          syncedCount++;
        } else {
          store.markSyncFailed(item.local_id, item.error || 'Unknown error');
          store.markQueueItemInProgress(item.local_id, false);
        }
      }

      return syncedCount;
    } catch (error) {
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
    const state = useEvaluationsStore.getState();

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

export const syncService = new SyncService();

/**
 * Get the authentication token from the auth store.
 */
export function getAuthToken(): string | null {
  return useAuthStore.getState().token;
}
