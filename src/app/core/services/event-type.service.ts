import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { EventType } from '../models/event-type.model';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class EventTypeService {
  constructor(private api: ApiService) {}

  getEventTypes(): Observable<EventType[]> {
    return this.api.get<EventType[]>('/api/EventTypes');
  }

  createEventType(eventType: Partial<EventType>): Observable<EventType> {
    return this.api.post<EventType>('/api/EventTypes', eventType);
  }
}
