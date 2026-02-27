import { Injectable } from '@angular/core';
import { Observable, map, of } from 'rxjs';
import { ApiService } from './api.service';
import { 
  BookingDto, 
  CreateBookingDto, 
  UpdateBookingDto, 
  BookingResponseDto,
  AvailabilitySlotDto,
  CalendarDate,
  TimeSlot
} from '../models/backend-models';

@Injectable({ providedIn: 'root' })
export class IntegratedCalendarService {
  constructor(private api: ApiService) {}

  getAvailableSlots(date: Date): Observable<Date[]> {
    const userId = this.getCurrentUserId();
    const dateStr = date.toISOString().split('T')[0];
    
    return this.api.get<Date[]>(`/api/Availability/${userId}/available-slots`, { 
      date: dateStr 
    });
  }

  //Convert available Date[] to TimeSlot[]
  getAvailableSlotsAsTimeSlots(date: Date): Observable<TimeSlot[]> {
    return this.getAvailableSlots(date).pipe(
      map(dateTimes => dateTimes.map(dt => {
        const startTime = new Date(dt);
        const endTime = new Date(startTime.getTime() + 30 * 60000); //30 minutes slots
        return {
          date: date.toISOString().split('T')[0],
          startTime,
          endTime,
          isAvailable: true
        };
      }))
    );
  }

  getUserBookings(): Observable<BookingDto[]> {
    const userId = this.getCurrentUserId();
    return this.api.get<BookingDto[]>(`/api/Bookings/user/${userId}`);
  }

  //Get bookings for a specific date
  getBookingsForDate(date: Date): Observable<BookingDto[]> {
    return this.getUserBookings().pipe(
      map(bookings => bookings.filter(booking => {
        const bookingDate = new Date(booking.startTime).toDateString();
        return bookingDate === date.toDateString();
      }))
    );
  }

  //Create a new booking
  createBooking(bookingData: CreateBookingDto): Observable<BookingResponseDto> {
    //Add userId if not provided
    if (!bookingData.userId) {
      bookingData.userId = this.getCurrentUserId();
    }
    
    const payload: any = { ...bookingData };
    
    //if (bookingData.startTime instanceof Date) {
    //  payload.startTime = (bookingData.startTime as Date).toISOString();
    //}
    
    //if (bookingData.endTime instanceof Date) {
    //  payload.endTime = (bookingData.endTime as Date).toISOString();
    //}
    
    return this.api.post<BookingResponseDto>('/api/Bookings', payload);
  }

  updateBooking(bookingId: string, bookingData: UpdateBookingDto): Observable<BookingResponseDto> {
    const payload: any = {};
    
    if (bookingData.meetingTitle !== undefined) payload.meetingTitle = bookingData.meetingTitle;
    if (bookingData.meetingDescription !== undefined) payload.meetingDescription = bookingData.meetingDescription;
    //if (bookingData.startTime !== undefined) {
    //  payload.startTime = bookingData.startTime instanceof Date 
    //    ? (bookingData.startTime as Date).toISOString()
    //    : bookingData.startTime;
    //}
    //if (bookingData.endTime !== undefined) {
    //  payload.endTime = bookingData.endTime instanceof Date 
    //    ? (bookingData.endTime as Date).toISOString()
    //    : bookingData.endTime;
    //}
    if (bookingData.status !== undefined) payload.status = bookingData.status;
    
    return this.api.put<BookingResponseDto>(`/api/Bookings/${bookingId}`, payload);
  }

  //Delete a booking
  deleteBooking(bookingId: string): Observable<{ message: string }> {
    return this.api.delete<{ message: string }>(`/api/Bookings/${bookingId}`);
  }

  //Get availability slots for a user
  getAvailabilitySlots(): Observable<AvailabilitySlotDto[]> {
    const userId = this.getCurrentUserId();
    return this.api.get<AvailabilitySlotDto[]>(`/api/Availability/${userId}`);
  }

  getCalendarMonth(year: number, month: number): Observable<CalendarDate[]> {
    const userId = this.getCurrentUserId();
    
    return this.getUserBookings().pipe(
      map(bookings => {
        const dates: CalendarDate[] = [];
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const today = new Date();
        
        //Start from the first Sunday of the calendar grid
        const startDate = new Date(firstDay);
        startDate.setDate(startDate.getDate() - startDate.getDay());
        
        //End at the last Saturday of the calendar grid
        const endDate = new Date(lastDay);
        endDate.setDate(endDate.getDate() + (6 - endDate.getDay()));
        
        const currentDate = new Date(startDate);
        
        while (currentDate <= endDate) {
          const isCurrentMonth = currentDate.getMonth() === month;
          const isToday = currentDate.toDateString() === today.toDateString();
          
          //Check if this date has any bookings
          const dateBookings = bookings.filter(booking => {
            const bookingDate = new Date(booking.startTime).toDateString();
            return bookingDate === currentDate.toDateString();
          });
          
          const hasBookings = dateBookings.length > 0;
          
          dates.push({
            date: new Date(currentDate),
            isCurrentMonth,
            isToday,
            hasBookings,
            availableSlots: [] //Will be loaded when date is clicked
          });
          
          currentDate.setDate(currentDate.getDate() + 1);
        }
        
        return dates;
      })
    );
  }

  checkSlotAvailability(startTime: Date, endTime: Date): Observable<boolean> {
    return this.getAvailableSlots(startTime).pipe(
      map(availableSlots => {
        //Check if the startTime is in the available slots (Rounded to nearest 30 min)
        const startRounded = new Date(startTime);
        startRounded.setMinutes(Math.floor(startRounded.getMinutes() / 30) * 30);
        startRounded.setSeconds(0, 0);
        
        return availableSlots.some(slot => {
          const slotTime = new Date(slot);
          return slotTime.getTime() === startRounded.getTime();
        });
      })
    );
  }

  private getCurrentUserId(): string {
    const userStr = localStorage.getItem('current_user');
    if (userStr) {
      const user = JSON.parse(userStr);
      return user.id || '22222222-2222-2222-2222-222222222222'; //Default user id
    }
    return '22222222-2222-2222-2222-222222222222'; //Default user id
  }
}
