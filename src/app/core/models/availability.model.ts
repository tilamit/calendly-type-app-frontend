export interface AvailabilityRule {
  id: string;
  userId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isActive: boolean;
}

export interface TimeSlot {
  date: string;
  startTime: string;
  endTime: string;
  isAvailable: boolean;
  availabilitySlotId?: string;
}

export interface AvailableSlotDto {
  startTime: string;
  availabilitySlotId: string;
}
