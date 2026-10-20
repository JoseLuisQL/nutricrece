/**
 * Registration sync service for offline registration synchronization.
 */
import { useRegistrationStore, PendingRegistration } from '@stores/registrationStore';
import { appFetch } from './mockBackend';

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:8000';
const MAX_RETRY_ATTEMPTS = 3;

interface SyncResult {
  success: boolean;
  registrationId: string;
  error?: string;
  isEmailTaken?: boolean;
}

class RegistrationSyncService {
  private isSyncing = false;

  /**
   * Sync all pending registrations.
   * @returns Number of successfully synced registrations
   */
  async syncPendingRegistrations(): Promise<number> {
    if (this.isSyncing) {
      return 0;
    }

    this.isSyncing = true;
    const store = useRegistrationStore.getState();
    store.setSyncing(true);

    try {
      const pending = store.pendingRegistrations.filter(
        (r) => r.syncAttempts < MAX_RETRY_ATTEMPTS
      );

      if (pending.length === 0) {
        return 0;
      }

      let syncedCount = 0;

      for (const registration of pending) {
        const result = await this.syncSingleRegistration(registration);
        
        if (result.success) {
          store.removePendingRegistration(registration.id);
          syncedCount++;
        } else if (result.isEmailTaken) {
          // Email already exists - remove from queue
          store.removePendingRegistration(registration.id);
        } else {
          store.markSyncFailed(registration.id, result.error || 'Unknown error');
        }
      }

      if (syncedCount > 0) {
        store.updateLastSyncAt();
      }

      return syncedCount;
    } finally {
      this.isSyncing = false;
      useRegistrationStore.getState().setSyncing(false);
    }
  }

  /**
   * Sync a single registration.
   */
  private async syncSingleRegistration(
    registration: PendingRegistration
  ): Promise<SyncResult> {
    try {
      const response = await appFetch(`${API_BASE_URL}/api/v1/auth/register`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: registration.email,
          password: registration.password,
          first_name: registration.firstName,
          last_name: registration.lastName,
          consent_given: registration.consentGiven,
        }),
      });

      if (response.ok) {
        return {
          success: true,
          registrationId: registration.id,
        };
      }

      if (response.status === 400) {
        const data = await response.json();
        if (data.detail === 'Email already registered') {
          return {
            success: false,
            registrationId: registration.id,
            isEmailTaken: true,
            error: 'Email already registered',
          };
        }
      }

      return {
        success: false,
        registrationId: registration.id,
        error: `Server error: ${response.status}`,
      };
    } catch (error) {
      return {
        success: false,
        registrationId: registration.id,
        error: error instanceof Error ? error.message : 'Network error',
      };
    }
  }

  /**
   * Check if there are pending registrations to sync.
   */
  hasPendingSync(): boolean {
    return useRegistrationStore.getState().getPendingCount() > 0;
  }

  /**
   * Get the count of pending registrations.
   */
  getPendingSyncCount(): number {
    return useRegistrationStore.getState().getPendingCount();
  }

  /**
   * Check if sync is currently in progress.
   */
  isSyncInProgress(): boolean {
    return this.isSyncing;
  }
}

export const registrationSyncService = new RegistrationSyncService();
