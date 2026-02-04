import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, combineLatest } from 'rxjs';
import { map, distinctUntilChanged } from 'rxjs/operators';
import { TimeSlot } from '../models/availability.model';
import { CalendarEvent } from '../models/calendar-event.model';

interface ConflictResult {
  hasConflict: boolean;
  conflictingEvents: CalendarEvent[];
  suggestions: TimeSlot[];
}

@Injectable({ providedIn: 'root' })
export class ConflictDetectionService {
  private readonly existing$ = new BehaviorSubject<CalendarEvent[]>([]);
  private readonly newEvent$ = new BehaviorSubject<CalendarEvent | null>(null);
  public readonly conflicts$ = this.buildConflictStream();

  updateExisting(events: CalendarEvent[]): void {
    this.existing$.next(events);
  }

  setNewEvent(event: CalendarEvent | null): void {
    this.newEvent$.next(event);
  }

  private buildConflictStream(): Observable<ConflictResult> {
    return combineLatest([this.existing$, this.newEvent$]).pipe(
      map(([e, n]) => this.detectConflicts(e, n)),
      distinctUntilChanged((a, b) => a.hasConflict === b.hasConflict)
    );
  }

  private detectConflicts(existing: CalendarEvent[], newEvent: CalendarEvent | null): ConflictResult {
    if (newEvent === null) return { hasConflict: false, conflictingEvents: [], suggestions: [] };
    const conflicts = existing.filter(e => this.isOverlapping(e, newEvent));
    return { hasConflict: conflicts.length > 0, conflictingEvents: conflicts, suggestions: [] };
  }

  private isOverlapping(a: CalendarEvent, b: CalendarEvent): boolean {
    const aStart = new Date(a.startTime).getTime();
    const aEnd = new Date(a.endTime).getTime();
    const bStart = new Date(b.startTime).getTime();
    const bEnd = new Date(b.endTime).getTime();
    return aStart < bEnd && bStart < aEnd;
  }
}
