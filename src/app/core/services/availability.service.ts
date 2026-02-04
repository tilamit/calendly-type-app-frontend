import { Injectable } from '@angular/core';
import { Observable, map } from 'rxjs';
import { AvailabilityRule, TimeSlot } from '../models/availability.model';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class AvailabilityService {
  constructor(private api: ApiService) {}

  getRules(): Observable<AvailabilityRule[]> {
    return this.api.get<AvailabilityRule[]>('/api/Availability/rules');
  }

  getAvailableSlots(userId: string, date: string): Observable<string[]> {
    return this.api.get<string[]>(`/api/Availability/${userId}/available-slots`, {
      date: date
    });
  }

  getAvailableSlotsAsTimeSlots(userId: string, dateStr: string): Observable<TimeSlot[]> {
    return this.getAvailableSlots(userId, dateStr).pipe(
      map((dateStrings: string[]) => {
        return dateStrings.map(dateString => {
          const startTime = new Date(dateString);
          const endTime = new Date(startTime.getTime() + 30 * 60000); //30 minutes slots
          return {
            startTime: startTime.toISOString(),
            endTime: endTime.toISOString(),
            isAvailable: true
          } as TimeSlot;
        });
      })
    );
  }
}
