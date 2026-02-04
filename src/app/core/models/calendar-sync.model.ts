export interface SyncResult {
  success: boolean;
  syncedAt: string;
  eventsCount: number;
  error?: string;
}

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error' | 'complete';
