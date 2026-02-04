import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, of, throwError } from 'rxjs';
import { switchMap, retry, catchError, finalize, tap } from 'rxjs/operators';
import { ApiService } from './api.service';
import { AuthService } from './auth.service';
import { SyncResult, SyncStatus } from '../models/calendar-sync.model';

@Injectable({ providedIn: 'root' })
export class GoogleSyncService {
  private readonly statusSubject = new BehaviorSubject<SyncStatus>('idle');
  public readonly status$ = this.statusSubject.asObservable();

  constructor(private api: ApiService, private auth: AuthService) {}

  syncWithGoogle(): Observable<SyncResult> {
    return this.checkConnection().pipe(
      switchMap(connected => connected === true ? this.performSync() : this.promptConnect()),
      retry({ count: 3, delay: 1000 }),
      catchError(this.handleSyncError),
      finalize(() => this.updateStatus('complete'))
    );
  }

  private checkConnection(): Observable<boolean> {
    return of(this.auth.isAuthenticated());
  }

  private performSync(): Observable<SyncResult> {
    this.updateStatus('syncing');
    return this.api.post<SyncResult>('/api/Calendar/sync', {}).pipe(
      tap(() => this.updateStatus('synced'))
    );
  }

  private promptConnect(): Observable<never> {
    this.updateStatus('error');
    return throwError(() => new Error('Not connected'));
  }

  private handleSyncError = (error: any): Observable<SyncResult> => {
    this.updateStatus('error');
    return of({ success: false, syncedAt: new Date().toISOString(), eventsCount: 0, error: error.message });
  }

  private updateStatus(status: SyncStatus): void {
    this.statusSubject.next(status);
  }
}
