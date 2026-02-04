// optimistic-update.service.ts
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, throwError } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { CalendarEvent } from '../models/calendar-event.model';
import { ApiService } from './api.service';

interface OptimisticState {
  events: CalendarEvent[];
  error: string | null;
}

@Injectable({ providedIn: 'root' })
export class OptimisticUpdateService {
  private readonly state = new BehaviorSubject<OptimisticState>({ events: [], error: null });
  public readonly events$ = this.state.asObservable();

  constructor(private api: ApiService) { }

  addEventOptimistically(event: CalendarEvent): Observable<CalendarEvent> {
    const previous = this.state.value;
    this.applyUpdate({ events: [...previous.events, event] });
    return this.api.post<CalendarEvent>('/api/Calendar/events', event).pipe(
      tap(serverEvent => {
        //Replace temporary event with server event
        const updatedEvents = previous.events.map(e =>
          e.id === event.id ? serverEvent : e
        );
        this.applyUpdate({ events: updatedEvents, error: null });
      }),
      catchError(e => this.rollback(previous, e))
    );
  }

  updateEventOptimistically(event: CalendarEvent): Observable<CalendarEvent> {
    const previous = this.state.value;

    //Immediately update UI with new event
    const updatedEvents = previous.events.map(e =>
      e.id === event.id ? event : e
    );

    this.applyUpdate({ events: updatedEvents });

    //Call backend API
    return this.api.put<CalendarEvent>(`/api/Calendar/events/${event.id}`, event).pipe(
      tap(serverEvent => {
        //Update with server response
        const finalEvents = updatedEvents.map(e =>
          e.id === event.id ? serverEvent : e
        );
        this.applyUpdate({ events: finalEvents, error: null });
      }),
      catchError(error => this.rollback(previous, error))
    );
  }

  deleteEventOptimistically(eventId: string): Observable<boolean> {
    const previous = this.state.value;

    //Immediately remove from UI
    const updatedEvents = previous.events.filter(event => event.id !== eventId);
    this.applyUpdate({ events: updatedEvents });

    //Call backend API
    return this.api.delete<boolean>(`/api/Calendar/events/${eventId}`).pipe(
      tap(success => {
        if (success) {
          this.applyUpdate({ error: null });
        }
      }),
      catchError(error => this.rollback(previous, error))
    );
  }

  private applyUpdate(partial: Partial<OptimisticState>): void {
    this.state.next({ ...this.state.value, ...partial, error: null });
  }

  private rollback(previous: OptimisticState, error: any): Observable<never> {
    this.state.next({ ...previous, error: error.message });
    return throwError(() => error);
  }

  //Add this public method to OptimisticUpdateService
  //This allows components to manually update the state
  updateEvents(events: CalendarEvent[]): void {
    this.state.next({ events, error: null });
  }
}
