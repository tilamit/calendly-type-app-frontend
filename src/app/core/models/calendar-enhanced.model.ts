import { TimeSlot } from './availability.model';

export interface CalendarDate {
  date: Date;
  isCurrentMonth: boolean;
  isToday: boolean;
  hasBookings: boolean;
  availableSlots: TimeSlot[];
}

export interface BookingFormData {
  id?: string;
  guestName: string;
  guestEmail: string;
  //availableSlots: string;
  startTime: Date;
  endTime: Date;
  meetingTitle: string;
  meetingDescription: string;
  userId?: string;
  availabilitySlotId?: string | null;
}

export interface CalendarViewEvent {
  id: string;
  title: string;
  start: Date;
  end: Date;
  status: string;
  guestName: string;
  color: string;
}
