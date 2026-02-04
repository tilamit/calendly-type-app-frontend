import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { EventTypeService } from '../../core/services/event-type.service';
import { EventType } from '../../core/models/event-type.model';
import { DurationPipe } from '../../core/pipes/duration.pipe';

@Component({
  selector: 'app-event-types',
  standalone: true,
  imports: [CommonModule, DurationPipe],
  template: `
    <div class="event-types-page">
      <div class="header">
        <h1>Event Types</h1>
        <button (click)="new()">+ New</button>
      </div>
      <div class="list">
        <div *ngFor="let et of eventTypes" class="card">
          <h3>{{ et.title }}</h3>
          <p>{{ et.durationMinutes | duration }}</p>
        </div>
      </div>
    </div>`,
  styles: [`.event-types-page { padding: 20px; } .header { display: flex; justify-content: space-between; } .list { margin-top: 20px; } .card { background: white; padding: 15px; margin-bottom: 10px; border: 1px solid #eee; }`]
})
export class EventTypesComponent implements OnInit {
  eventTypes: EventType[] = [];
  constructor(private service: EventTypeService, private router: Router) {}

  ngOnInit(): void {
    this.service.getEventTypes().subscribe(e => this.eventTypes = e);
  }

  new(): void {
    this.router.navigate(['/event-types/new']);
  }
}
