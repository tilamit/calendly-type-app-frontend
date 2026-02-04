export interface CalendarEvent {
  id: string;
  title: string;
  startTime: Date;
  endTime: Date;
  source: 'local' | 'google';
  isConflict?: boolean;
}
