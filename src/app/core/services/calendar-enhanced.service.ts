import { Injectable, OnDestroy } from '@angular/core';
import {
  BehaviorSubject,
  Observable,
  catchError,
  map,
  tap,
  throwError,
  combineLatest,
  Subject,
  distinctUntilChanged,
  debounceTime
} from 'rxjs';
import { ApiService } from './api.service';
import { BookingFormData, CalendarDate } from 'src/app/core/models/calendar-enhanced.model';
import { TimeSlot } from '../models/availability.model';
import { BookingDetailsDto } from '../models/booking-details.model';

// Interface for optimistic state
interface OptimisticBooking {
  id: string;
  data: any;
  type: 'create' | 'update' | 'delete';
}

export interface BookingDto {
  id: string;
  userId: string;
  availabilitySlotId: string;
  guestName: string;
  guestEmail: string;
  startTime: string;
  endTime: string;
  meetingTitle: string;
  meetingDescription: string;
  status: string;
}

// Interface for conflict detection
interface ConflictResult {
  hasConflict: boolean;
  conflictingEvents: BookingDto[];
  suggestions: TimeSlot[]; // Changed from BookingDto[] to TimeSlot[]
}

@Injectable({ providedIn: 'root' })
export class CalendarEnhancedService implements OnDestroy {
  private optimisticState = new BehaviorSubject<OptimisticBooking[]>([]);
  optimisticState$ = this.optimisticState.asObservable();

  private existingBookings = new BehaviorSubject<BookingDto[]>([]);
  private newBooking = new BehaviorSubject<BookingDto | null>(null);
  private conflicts$ = new BehaviorSubject<ConflictResult>({
    hasConflict: false,
    conflictingEvents: [],
    suggestions: []
  });

  // Public observables for conflict detection
  conflictsObservable$ = this.conflicts$.asObservable();
  existingBookings$ = this.existingBookings.asObservable();

  // For cleanup
  private destroy$ = new Subject<void>();

  constructor(private api: ApiService) {
    this.setupConflictDetection();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // Helper: Produce an ISO-like string in the given IANA timezone
  private toTimeZoneIso(input: Date | string, timeZone = 'Europe/London'): string {
    const date = typeof input === 'string' ? new Date(input) : input;
    const dtf = new Intl.DateTimeFormat('en-GB', {
      timeZone,
      hour12: false,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
    const parts = dtf.formatToParts(date);
    const partMap: Record<string, string> = {};
    for (const p of parts) {
      if (p.type !== 'literal') partMap[p.type] = p.value;
    }

    const y = partMap['year'];
    const m = partMap['month'];
    const d = partMap['day'];
    const h = partMap['hour'];
    const min = partMap['minute'];
    const s = partMap['second'];

    // Timestamp for the target-zone wall time interpreted as UTC
    const utcTimestampForTarget = Date.UTC(Number(y), Number(m) - 1, Number(d), Number(h), Number(min), Number(s));
    // Actual instant timestamp
    const actualTimestamp = date.getTime();
    // Offset in minutes: positive when target timezone is ahead of UTC (e.g., BST -> +60)
    const offsetMinutes = Math.round((utcTimestampForTarget - actualTimestamp) / 60000);

    const sign = offsetMinutes >= 0 ? '+' : '-';
    const absOffset = Math.abs(offsetMinutes);
    const offsetH = String(Math.floor(absOffset / 60)).padStart(2, '0');
    const offsetM = String(absOffset % 60).padStart(2, '0');

    return `${y}-${m}-${d}T${h}:${min}:${s}${sign}${offsetH}:${offsetM}`;
  }

  // Helper: Extract date part from ISO string
  private extractDatePart(isoString: string): string {
    return isoString.split('T')[0];
  }

  // Helper: Extract time part from ISO string
  private extractTimePart(isoString: string): string {
    const timePart = isoString.split('T')[1];
    return timePart ? timePart.substring(0, 5) : '00:00'; // HH:MM format
  }

  // Get available slots for a specific date
  getAvailableSlots(date: Date): Observable<TimeSlot[]> {
    const dateStr = this.toTimeZoneIso(date).split('T')[0];
    const userId = this.getCurrentUserId();
    return this.api.get<TimeSlot[]>('/api/Availability/slots', {
      date: dateStr,
      userId: userId
    });
  }

  // Get all bookings for a date range
  getBookings(startDate: Date, endDate: Date): Observable<BookingDto[]> {
    const params = {
      startDate: this.toTimeZoneIso(startDate),
      endDate: this.toTimeZoneIso(endDate),
      userId: this.getCurrentUserId()
    };
    return this.api.get<BookingDto[]>('/api/Bookings/range', params).pipe(
      tap(bookings => {
        // Update existing bookings for conflict detection
        this.existingBookings.next(bookings);
      })
    );
  }

  // Create a new booking
  createBooking(bookingData: BookingFormData): Observable<BookingDto> {
    const payload = {
      userId: this.getCurrentUserId(),
      guestName: bookingData.guestName,
      guestEmail: bookingData.guestEmail,
      startTime: this.toTimeZoneIso(bookingData.startTime),
      endTime: this.toTimeZoneIso(bookingData.endTime),
      meetingTitle: bookingData.meetingTitle,
      meetingDescription: bookingData.meetingDescription
    };
    return this.api.post<BookingDto>('/api/Bookings', payload);
  }

  // Update an existing booking
  updateBooking(bookingId: string, bookingData: Partial<BookingFormData>): Observable<BookingDto> {
    const payload: any = {};

    if (bookingData.meetingTitle) payload.meetingTitle = bookingData.meetingTitle;
    if (bookingData.meetingDescription) payload.meetingDescription = bookingData.meetingDescription;
    if (bookingData.startTime) payload.startTime = this.toTimeZoneIso(bookingData.startTime);
    if (bookingData.endTime) payload.endTime = this.toTimeZoneIso(bookingData.endTime);
    if (bookingData.guestName) payload.guestName = bookingData.guestName;
    if (bookingData.guestEmail) payload.guestEmail = bookingData.guestEmail;

    return this.api.put<BookingDto>(`/api/Bookings/${bookingId}`, payload);
  }

  // Delete a booking
  deleteBooking(bookingId: string): Observable<boolean> {
    return this.api.delete<boolean>(`/api/Bookings/${bookingId}`);
  }

  // Get calendar data for a specific month
  getCalendarMonth(year: number, month: number): Observable<CalendarDate[]> {
    const userId = this.getCurrentUserId();
    return this.api.get<CalendarDate[]>('/api/Calendar/month', {
      year,
      month: month + 1, // API expects 1-based month
      userId
    }).pipe(
      map(dates => dates.map(date => ({
        ...date,
        date: new Date(date.date)
      })))
    );
  }

  checkSlotAvailability(startTime: Date, endTime: Date): Observable<boolean> {
    const payload = {
      userId: this.getCurrentUserId(),
      startTime: this.toTimeZoneIso(startTime),
      endTime: this.toTimeZoneIso(endTime)
    };
    return this.api.post<{ available: boolean }>('/api/Bookings/check-availability', payload)
      .pipe(map(response => response.available));
  }

  // Optimistic create (Enhanced with conflict check)
  createBookingOptimistic(bookingData: BookingFormData): Observable<BookingDto> {
    const tempId = `temp-${Date.now()}`;

    const payload = {
      userId: this.getCurrentUserId(),
      guestName: bookingData.guestName,
      guestEmail: bookingData.guestEmail,
      startTime: this.toTimeZoneIso(bookingData.startTime),
      endTime: this.toTimeZoneIso(bookingData.endTime),
      meetingTitle: bookingData.meetingTitle,
      meetingDescription: bookingData.meetingDescription,
      availabilitySlotId: bookingData.availabilitySlotId
    };

    // Create a BookingDto for conflict detection
    const tempBookingDto: BookingDto = {
      id: tempId,
      userId: this.getCurrentUserId(),
      guestName: bookingData.guestName,
      guestEmail: bookingData.guestEmail,
      startTime: this.toTimeZoneIso(bookingData.startTime),
      endTime: this.toTimeZoneIso(bookingData.endTime),
      meetingTitle: bookingData.meetingTitle,
      meetingDescription: bookingData.meetingDescription || '',
      status: 'optimistic',
      availabilitySlotId: bookingData.availabilitySlotId || ''
    };

    // Check for conflicts before proceeding
    const conflicts = this.checkBookingConflict(tempBookingDto);
    if (conflicts.hasConflict) {
      console.warn('Conflict detected before optimistic create:', conflicts);
    }

    // Add to optimistic state
    const currentState = this.optimisticState.value;
    this.optimisticState.next([
      ...currentState,
      {
        id: tempId,
        data: { ...payload, id: tempId, status: 'optimistic' },
        type: 'create'
      }
    ]);

    // Add to existing bookings for real-time conflict detection
    const currentBookings = this.existingBookings.value;
    this.existingBookings.next([...currentBookings, tempBookingDto]);

    return this.api.post<BookingDto>('/api/Bookings', payload).pipe(
      tap(serverResponse => {
        // Remove from optimistic state on success
        const updatedState = currentState.filter(item => item.id !== tempId);
        this.optimisticState.next(updatedState);

        // Update existing bookings with real data
        const updatedBookings = currentBookings.map(b =>
          b.id === tempId ? serverResponse : b
        );
        this.existingBookings.next(updatedBookings);
      }),
      catchError(error => {
        // Remove from optimistic state on error (rollback)
        const updatedState = currentState.filter(item => item.id !== tempId);
        this.optimisticState.next(updatedState);

        // Remove from existing bookings on error
        const updatedBookings = currentBookings.filter(b => b.id !== tempId);
        this.existingBookings.next(updatedBookings);

        return throwError(() => error);
      })
    );
  }

  // Optimistic update (Enhanced with conflict check)
  updateBookingOptimistic(bookingId: string, bookingData: Partial<BookingFormData>): Observable<BookingDto> {
    const payload: any = {};

    if (bookingData.meetingTitle) payload.meetingTitle = bookingData.meetingTitle;
    if (bookingData.meetingDescription) payload.meetingDescription = bookingData.meetingDescription;
    if (bookingData.startTime) payload.startTime = this.toTimeZoneIso(bookingData.startTime);
    if (bookingData.endTime) payload.endTime = this.toTimeZoneIso(bookingData.endTime);
    if (bookingData.guestName) payload.guestName = bookingData.guestName;
    if (bookingData.guestEmail) payload.guestEmail = bookingData.guestEmail;
    if (bookingData.availabilitySlotId) payload.availabilitySlotId = bookingData.availabilitySlotId;

    // Create updated BookingDto for conflict detection
    const currentBookings = this.existingBookings.value;
    const existingBooking = currentBookings.find(b => b.id === bookingId);

    const updatedBookingDto: BookingDto = {
      id: bookingId,
      userId: this.getCurrentUserId(),
      guestName: bookingData.guestName || existingBooking?.guestName || '',
      guestEmail: bookingData.guestEmail || existingBooking?.guestEmail || '',
      startTime: bookingData.startTime ? this.toTimeZoneIso(bookingData.startTime) : existingBooking?.startTime || '',
      endTime: bookingData.endTime ? this.toTimeZoneIso(bookingData.endTime) : existingBooking?.endTime || '',
      meetingTitle: bookingData.meetingTitle || existingBooking?.meetingTitle || '',
      meetingDescription: bookingData.meetingDescription || existingBooking?.meetingDescription || '',
      status: 'updating',
      availabilitySlotId: bookingData.availabilitySlotId || ''
    };

    // Check for conflicts
    const conflicts = this.checkBookingConflict(updatedBookingDto, bookingId);
    if (conflicts.hasConflict) {
      console.warn('Conflict detected before optimistic update:', conflicts);
    }

    // Store current state for rollback
    const currentState = this.optimisticState.value;
    this.optimisticState.next([
      ...currentState,
      {
        id: bookingId,
        data: payload,
        type: 'update'
      }
    ]);

    // Update existing bookings for conflict detection
    const updatedBookings = currentBookings.map(b =>
      b.id === bookingId ? updatedBookingDto : b
    );
    this.existingBookings.next(updatedBookings);

    return this.api.put<BookingDto>(`/api/Bookings/${bookingId}`, payload).pipe(
      tap(serverResponse => {
        // Remove from optimistic state on success
        const updatedState = currentState.filter(item => item.id !== bookingId);
        this.optimisticState.next(updatedState);

        // Update existing bookings with real data
        const finalBookings = updatedBookings.map(b =>
          b.id === bookingId ? serverResponse : b
        );
        this.existingBookings.next(finalBookings);
      }),
      catchError(error => {
        // Remove from optimistic state on error (Rollback)
        const updatedState = currentState.filter(item => item.id !== bookingId);
        this.optimisticState.next(updatedState);

        // Rollback existing bookings
        this.existingBookings.next(currentBookings);

        return throwError(() => error);
      })
    );
  }

  // Optimistic delete
  deleteBookingOptimistic(bookingId: string): Observable<boolean> {
    // Store for rollback
    const currentState = this.optimisticState.value;
    const currentBookings = this.existingBookings.value;

    this.optimisticState.next([
      ...currentState,
      {
        id: bookingId,
        data: null,
        type: 'delete'
      }
    ]);

    // Remove from existing bookings for conflict detection
    const updatedBookings = currentBookings.filter(b => b.id !== bookingId);
    this.existingBookings.next(updatedBookings);

    return this.api.delete<boolean>(`/api/Bookings/${bookingId}`).pipe(
      catchError(error => {
        // Remove from optimistic state on error (rollback)
        const updatedState = currentState.filter(item => item.id !== bookingId);
        this.optimisticState.next(updatedState);

        // Rollback existing bookings
        this.existingBookings.next(currentBookings);

        return throwError(() => error);
      })
    );
  }

  // Public method to check conflicts
  checkForConflicts(booking: BookingDto, excludeBookingId?: string): ConflictResult {
    return this.checkBookingConflict(booking, excludeBookingId);
  }

  // Public method to set new booking for real-time detection
  setNewBookingForConflictDetection(booking: BookingDto | null): void {
    this.newBooking.next(booking);
  }

  // Public method to manually refresh existing bookings
  refreshExistingBookings(): void {
    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
    const oneMonthLater = new Date();
    oneMonthLater.setMonth(oneMonthLater.getMonth() + 1);

    this.getBookings(oneMonthAgo, oneMonthLater).subscribe();
  }

  // Public method to get available time slots suggestions
  getAvailableTimeSlots(startDate: Date, durationMinutes: number): Observable<TimeSlot[]> {
    const endDate = new Date(startDate);
    endDate.setMinutes(endDate.getMinutes() + durationMinutes);

    return this.checkSlotAvailability(startDate, endDate).pipe(
      map(isAvailable => {
        const dateStr = this.extractDatePart(this.toTimeZoneIso(startDate));
        const startTimeStr = this.extractTimePart(this.toTimeZoneIso(startDate));
        const endTimeStr = this.extractTimePart(this.toTimeZoneIso(endDate));

        if (isAvailable) {
          return [{
            date: dateStr,
            startTime: startTimeStr,
            endTime: endTimeStr,
            isAvailable: true
          }];
        }

        // Generate alternative suggestions
        const suggestions: TimeSlot[] = [];

        const sameTimeTomorrow = new Date(startDate);
        sameTimeTomorrow.setDate(sameTimeTomorrow.getDate() + 1);
        const endTimeTomorrow = new Date(endDate);
        endTimeTomorrow.setDate(endTimeTomorrow.getDate() + 1);

        const tomorrowDateStr = this.extractDatePart(this.toTimeZoneIso(sameTimeTomorrow));
        const tomorrowStartStr = this.extractTimePart(this.toTimeZoneIso(sameTimeTomorrow));
        const tomorrowEndStr = this.extractTimePart(this.toTimeZoneIso(endTimeTomorrow));

        // One hour later today
        const oneHourLater = new Date(startDate);
        oneHourLater.setHours(oneHourLater.getHours() + 1);
        const endTimeOneHourLater = new Date(endDate);
        endTimeOneHourLater.setHours(endTimeOneHourLater.getHours() + 1);

        const laterDateStr = this.extractDatePart(this.toTimeZoneIso(oneHourLater));
        const laterStartStr = this.extractTimePart(this.toTimeZoneIso(oneHourLater));
        const laterEndStr = this.extractTimePart(this.toTimeZoneIso(endTimeOneHourLater));

        suggestions.push({
          date: tomorrowDateStr,
          startTime: tomorrowStartStr,
          endTime: tomorrowEndStr,
          isAvailable: true
        });

        suggestions.push({
          date: laterDateStr,
          startTime: laterStartStr,
          endTime: laterEndStr,
          isAvailable: true
        });

        return suggestions;
      })
    );
  }

  private setupConflictDetection(): void {
    // Use combineLatest to merge current bookings with the new booking being created
    combineLatest([
      this.existingBookings.pipe(distinctUntilChanged()),
      this.newBooking.pipe(distinctUntilChanged())
    ]).pipe(
      debounceTime(100), // Small debounce for performance
      map(([existingBookings, newBooking]) => {
        if (!newBooking) {
          return {
            hasConflict: false,
            conflictingEvents: [],
            suggestions: []
          };
        }

        return this.detectBookingConflicts(existingBookings, newBooking);
      })
    ).subscribe(conflictResult => {
      this.conflicts$.next(conflictResult);
    });
  }

  private detectBookingConflicts(existingBookings: BookingDto[], newBooking: BookingDto): ConflictResult {
    const conflictingEvents: BookingDto[] = [];

    for (const booking of existingBookings) {
      if (this.isBookingOverlapping(booking, newBooking) && booking.id !== newBooking.id) {
        conflictingEvents.push(booking);
      }
    }

    const hasConflict = conflictingEvents.length > 0;

    // Generate TimeSlot suggestions if there's a conflict
    const suggestions = hasConflict ? this.generateTimeSlotSuggestions(newBooking, existingBookings) : [];

    return {
      hasConflict,
      conflictingEvents,
      suggestions
    };
  }

  private checkBookingConflict(booking: BookingDto, excludeBookingId?: string): ConflictResult {
    const existingBookings = this.existingBookings.value;
    return this.detectBookingConflicts(
      existingBookings.filter(b => b.id !== excludeBookingId),
      booking
    );
  }

  private isBookingOverlapping(booking1: BookingDto, booking2: BookingDto): boolean {
    const start1 = new Date(booking1.startTime).getTime();
    const end1 = new Date(booking1.endTime).getTime();
    const start2 = new Date(booking2.startTime).getTime();
    const end2 = new Date(booking2.endTime).getTime();

    return start1 < end2 && start2 < end1;
  }

  private generateTimeSlotSuggestions(newBooking: BookingDto, existingBookings: BookingDto[]): TimeSlot[] {
    const suggestions: TimeSlot[] = [];
    const duration = new Date(newBooking.endTime).getTime() - new Date(newBooking.startTime).getTime();

    // Generate alternative times
    const sameTimeTomorrow = new Date(newBooking.startTime);
    sameTimeTomorrow.setDate(sameTimeTomorrow.getDate() + 1);

    const oneHourLater = new Date(newBooking.startTime);
    oneHourLater.setHours(oneHourLater.getHours() + 1);

    // Create TimeSlot suggestions
    const suggestion1Date = this.extractDatePart(this.toTimeZoneIso(sameTimeTomorrow));
    const suggestion1Start = this.extractTimePart(this.toTimeZoneIso(sameTimeTomorrow));
    const suggestion1End = this.extractTimePart(this.toTimeZoneIso(new Date(sameTimeTomorrow.getTime() + duration)));

    const suggestion2Date = this.extractDatePart(this.toTimeZoneIso(oneHourLater));
    const suggestion2Start = this.extractTimePart(this.toTimeZoneIso(oneHourLater));
    const suggestion2End = this.extractTimePart(this.toTimeZoneIso(new Date(oneHourLater.getTime() + duration)));

    // Create TimeSlot objects
    const suggestion1: TimeSlot = {
      date: suggestion1Date,
      startTime: suggestion1Start,
      endTime: suggestion1End,
      isAvailable: true
    };

    const suggestion2: TimeSlot = {
      date: suggestion2Date,
      startTime: suggestion2Start,
      endTime: suggestion2End,
      isAvailable: true
    };

    // Only add if they don't conflict with existing bookings
    if (!this.hasTimeSlotConflict(suggestion1, existingBookings)) {
      suggestions.push(suggestion1);
    }

    if (!this.hasTimeSlotConflict(suggestion2, existingBookings)) {
      suggestions.push(suggestion2);
    }

    return suggestions;
  }

  private hasTimeSlotConflict(timeSlot: TimeSlot, bookings: BookingDto[]): boolean {
    // Convert TimeSlot to a date range for comparison
    const timeSlotStart = new Date(`${timeSlot.date}T${timeSlot.startTime}:00`);
    const timeSlotEnd = new Date(`${timeSlot.date}T${timeSlot.endTime}:00`);

    return bookings.some(booking => {
      const bookingStart = new Date(booking.startTime);
      const bookingEnd = new Date(booking.endTime);
      return timeSlotStart < bookingEnd && bookingStart < timeSlotEnd;
    });
  }

  private getCurrentUserId(): string {
    const userStr = localStorage.getItem('current_user');
    if (userStr) {
      const user = JSON.parse(userStr);
      return user.id || 'default-user-id';
    }
    return 'default-user-id';
  }

  // Get current conflict state
  getCurrentConflictState(): ConflictResult {
    return this.conflicts$.value;
  }

  // Manually trigger conflict check
  triggerConflictCheck(): void {
    const newBooking = this.newBooking.value;
    if (newBooking) {
      const conflictResult = this.checkBookingConflict(newBooking);
      this.conflicts$.next(conflictResult);
    }
  }

  // Get all optimistic bookings
  getOptimisticBookings(): OptimisticBooking[] {
    return this.optimisticState.value;
  }

  getBookingByLink(bookingLink: string): Observable<BookingDetailsDto> {
    return this.api.get<BookingDetailsDto>(`/api/Bookings/link/${bookingLink}`);
  }
}
