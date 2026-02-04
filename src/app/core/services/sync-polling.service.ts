import { Injectable, OnDestroy } from '@angular/core';
import { BehaviorSubject, Subject, timer, of, Observable } from 'rxjs';
import { switchMap, takeUntil, tap, catchError, delay } from 'rxjs/operators';
import { ApiService } from './api.service';
import { SyncStatus, SyncResult } from '../models/calendar-sync.model';

@Injectable({ providedIn: 'root' })
export class SyncPollingService implements OnDestroy {
  private readonly POLL_INTERVAL = 30000;
  private readonly MAX_BACKOFF = 30000;
  private readonly destroy$ = new Subject<void>();
  private readonly status$ = new BehaviorSubject<SyncStatus>('idle');
  private currentBackoff = 1000;

  constructor(private api: ApiService) {
    this.setupVisibilityListener();
  }

  startPolling(): void {
    timer(0, this.POLL_INTERVAL).pipe(
      takeUntil(this.destroy$),
      switchMap(() => this.syncCycle())
    ).subscribe();
  }

  stopPolling(): void {
    this.destroy$.next();
  }

  private syncCycle(): Observable<SyncResult | null> {
    this.status$.next('syncing');
    return this.api.post<SyncResult>('/api/Calendar/sync', {}).pipe(
      tap(this.onSuccess),
      catchError(e => this.onError(e))
    );
  }

  private onSuccess = (): void => {
    this.currentBackoff = 1000;
    this.status$.next('synced');
  }

  private onError = (error: any): Observable<null> => {
    this.status$.next('error');
    this.currentBackoff = Math.min(this.currentBackoff * 2, this.MAX_BACKOFF);
    return of(null).pipe(delay(this.currentBackoff));
  }

  private setupVisibilityListener(): void {
    const handler = () => document.visibilityState === 'visible' ? this.startPolling() : this.stopPolling();
    document.addEventListener('visibilitychange', handler);
  }

  ngOnDestroy(): void {
    this.stopPolling();
  }
}
