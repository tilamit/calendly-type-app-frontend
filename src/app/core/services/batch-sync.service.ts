import { Injectable, OnDestroy } from '@angular/core';
import { Subject, of, forkJoin, Observable } from 'rxjs';
import { debounceTime, switchMap, takeUntil, tap } from 'rxjs/operators';
import { CalendarEvent } from '../models/calendar-event.model';
import { ApiService } from './api.service';

interface PendingChange {
  event: CalendarEvent;
  action: 'create' | 'update';
  timestamp: number;
}

@Injectable({ providedIn: 'root' })
export class BatchSyncService implements OnDestroy {
  private readonly BATCH_DELAY = 500;
  private readonly destroy$ = new Subject<void>();
  private readonly queue$ = new Subject<PendingChange>();
  private readonly buffer: PendingChange[] = [];
  private isSyncing = false;

  constructor(private api: ApiService) {
    this.initProcessor();
  }

  queueChange(change: PendingChange): void {
    this.buffer.push(change);
    this.queue$.next(change);
  }

  private initProcessor(): void {
    this.queue$.pipe(
      debounceTime(this.BATCH_DELAY),
      takeUntil(this.destroy$),
      switchMap(() => this.processBatch())
    ).subscribe();
  }

  private processBatch(): Observable<void> {
    if (this.isSyncing || this.buffer.length === 0) return of(undefined);
    this.isSyncing = true;
    const batch = [...this.buffer];
    this.buffer.length = 0;
    const requests = batch.map(c => this.api.post(`/api/Calendar/events`, c.event));
    return forkJoin(requests).pipe(
      tap(() => { this.isSyncing = false; }),
      switchMap(() => of(undefined))
    );
  }

  ngOnDestroy(): void {
    this.destroy$.next();
  }
}
