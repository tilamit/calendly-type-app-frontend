import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Observable } from 'rxjs';
import { GoogleSyncService } from '../../core/services/google-sync.service';
import { SyncStatus } from '../../core/models/calendar-sync.model';
// Import the dumb components
import { MonthViewComponent } from './month-view.component';
import { WeekViewComponent } from './week-view.component';
import { DayViewComponent } from './day-view.component';

@Component({
  selector: 'app-calendar-container',
  standalone: true,
  //Add the child components to the imports array
  imports: [CommonModule, MonthViewComponent, WeekViewComponent, DayViewComponent],
  template: `
    <div class="container">
      <header>
        <h1>Calendar</h1>
        <button (click)="sync()">Sync Google</button>
      </header>
      <div class="status">Status: {{ status$ | async }}</div>
      <div class="views">
        <app-month-view></app-month-view>
        <app-week-view></app-week-view>
        <app-day-view></app-day-view>
      </div>
    </div>`,
  styles: [`.container { padding: 20px; } .status { margin: 10px 0; }`]
})
export class CalendarContainerComponent implements OnInit {
  status$: Observable<SyncStatus>;

  constructor(private sync2: GoogleSyncService) {
    this.status$ = this.sync2.status$;
  }

  ngOnInit(): void { }

  sync(): void {
    this.sync2.syncWithGoogle().subscribe();
  }
}
