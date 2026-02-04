export interface Booking {
  id: string;
  userId: string;
  guestName: string;
  guestEmail: string;
  meetingTitle: string;
  meetingDescription: string;
  availableSlots: string;
  startTime: string;
  endTime: string;
  status: 'Confirmed' | 'Cancelled' | 'Pending';
}
