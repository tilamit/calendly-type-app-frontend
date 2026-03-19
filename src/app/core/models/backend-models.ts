export interface CreateBookingDto {
  userId: string;
  availabilitySlotId?: string;
  guestName: string;
  guestEmail: string;
  startTime: string;
  endTime: string;
  meetingTitle: string;
  meetingDescription: string;
}

export interface UpdateBookingDto {
  meetingTitle?: string;
  meetingDescription?: string;
  startTime?: string;
  guestName?: string;
  guestEmail?: string;
  endTime?: string;
  status?: string;
}

export interface BookingDto {
  availabilitySlotId: string;
  id: string;
  userId: string;
  userName: string;
  guestName: string;
  guestEmail: string;
  availableSlots: string;
  startTime: string;
  endTime: string;
  meetingTitle: string;
  meetingDescription: string;
  status: string;
  bookingLink: string;
  createdAt: string;
}

export interface BookingResponseDto {
  success: boolean;
  message: string;
  booking: BookingDto;
}

export interface AvailabilitySlotDto {
  id: string;
  userId: string;
  dayOfWeek: number; // 0 = Sunday, 1 = Monday etc.
  startTime: string; // "HH:mm:ss"
  endTime: string; // "HH:mm:ss"
  isRecurring: boolean;
  validFrom?: string;
  validTo?: string;
}

export interface TimeSlot {
  date: string;
  startTime: Date;
  endTime: Date;
  isAvailable: boolean;
}

export interface CalendarDate {
  date: Date;
  isCurrentMonth: boolean;
  isToday: boolean;
  hasBookings: boolean;
  availableSlots: TimeSlot[];
}
