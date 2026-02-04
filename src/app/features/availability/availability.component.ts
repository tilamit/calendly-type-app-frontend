import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AvailabilityService } from '../../core/services/availability.service';
import { AvailabilityRule } from '../../core/models/availability.model';
import { TimeFormatPipe } from '../../core/pipes/time-format.pipe';

@Component({
  selector: 'app-availability',
  standalone: true,
  imports: [CommonModule, TimeFormatPipe],
  template: `
    <div class="availability-page">
      <h1>Availability</h1>
      <div *ngFor="let rule of rules" class="rule-card">
        <span>{{ rule.dayOfWeek }}</span>
        <span>{{ rule.startTime | timeFormat }} - {{ rule.endTime | timeFormat }}</span>
        <span>{{ rule.isActive ? 'Active' : 'Inactive' }}</span>
      </div>
    </div>`,
  styles: [`.availability-page { padding: 20px; } .rule-card { background: white; padding: 15px; margin-bottom: 10px; border: 1px solid #eee; display: flex; justify-content: space-between; }`]
})
export class AvailabilityComponent implements OnInit {
  rules: AvailabilityRule[] = [];
  constructor(private service: AvailabilityService) {}

  ngOnInit(): void {}
}
