export interface BookingDetailsDto {
  id: string;
  userId: string;
  userName: string;
  guestName: string;
  guestEmail: string;
  startTime: string;
  endTime: string;
  meetingTitle: string;
  meetingDescription: string;
  status: string;
  bookingLink: string;
  createdAt: string;
  availabilitySlotId?: string;
}
