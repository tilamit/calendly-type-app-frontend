import { Injectable } from '@angular/core';
import { Subject, Observable, of, BehaviorSubject } from 'rxjs';
import { debounceTime, distinctUntilChanged, switchMap, tap, catchError } from 'rxjs/operators';
import { CalendarEvent } from '../models/calendar-event.model';
import { ApiService } from './api.service';

interface SearchState {
  results: CalendarEvent[];
  isLoading: boolean;
  error: string | null;
}

@Injectable({ providedIn: 'root' })
export class SearchService {
  private readonly searchInput = new Subject<string>();
  private readonly state = new BehaviorSubject<SearchState>({ results: [], isLoading: false, error: null });
  public readonly searchState$ = this.state.asObservable();

  constructor(private api: ApiService) {
    this.initSearch();
  }

  onSearchInput(value: string): void {
    this.searchInput.next(value);
  }

  private initSearch(): void {
    this.searchInput.pipe(
      debounceTime(300),
      distinctUntilChanged(),
      tap(() => this.updateState({ isLoading: true, error: null })),
      switchMap(q => this.fetchResults(q)),
      catchError(e => this.handleError(e))
    ).subscribe(r => this.updateState({ results: r, isLoading: false }));
  }

  private fetchResults(query: string): Observable<CalendarEvent[]> {
    return this.api.get<CalendarEvent[]>('/api/Calendar/search', { q: query });
  }

  private handleError(error: any): Observable<CalendarEvent[]> {
    this.updateState({ isLoading: false, error: error.message });
    return of([]);
  }

  private updateState(partial: Partial<SearchState>): void {
    this.state.next({ ...this.state.value, ...partial });
  }
}
