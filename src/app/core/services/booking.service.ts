import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, throwError } from 'rxjs';
import { tap, catchError } from 'rxjs/operators';
import { Booking } from '../models/booking.model';
import { ApiService } from './api.service';
import { BookingDto, BookingResponseDto } from '../models/backend-models';

@Injectable({ providedIn: 'root' })
export class BookingService {
  constructor(private api: ApiService) { }

  // Track optimistic state
  private readonly optimisticBookings = new BehaviorSubject<Booking[]>([]);
  public optimisticBookings$ = this.optimisticBookings.asObservable();

  getAllBookings(): Observable<Booking[]> {
    return this.api.get<Booking[]>('/api/Bookings');
  }

  getBookingById(bookingId: string): Observable<BookingResponseDto> {
    return this.api.get<BookingResponseDto>(`/api/Bookings/${bookingId}`);
  }

  getUserBookings(userId: string): Observable<Booking[]> {
    return this.api.get<Booking[]>(`/api/Bookings/user/${userId}`);
  }

  getUserBookingsByDateRange(userId: string, startDate: string, endDate: string): Observable<BookingDto[]> {
    return this.api.get<BookingDto[]>(`/api/Bookings/user/${userId}/range`, {
      startDate: startDate,
      endDate: endDate
    });
  }

  createBooking(booking: Partial<Booking>): Observable<Booking> {
    return this.api.post<Booking>('/api/Bookings', booking);
  }
}
