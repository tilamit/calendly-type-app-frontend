import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { EventTypeService } from '../../core/services/event-type.service';

@Component({
  selector: 'app-new-event-type',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="new-event-page">
      <h1>Create Event Type</h1>
      <div class="form">
        <label>Title</label>
        <input [(ngModel)]="title">
        <label>Duration (min)</label>
        <input type="number" [(ngModel)]="duration">
        <button (click)="save()">Save</button>
      </div>
    </div>`,
  styles: [`.new-event-page { padding: 20px; } .form { display: flex; flex-direction: column; gap: 10px; width: 300px; } input { padding: 8px; } button { padding: 10px; background: #007bff; color: white; border: none; }`]
})
export class NewEventTypeComponent {
  title = '';
  duration = 30;
  constructor(private service: EventTypeService, private router: Router) {}

  save(): void {
    this.service.createEventType({ title: this.title, durationMinutes: this.duration, isActive: true }).subscribe(() => {
      this.router.navigate(['/event-types']);
    });
  }
}
