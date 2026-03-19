import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Observable } from 'rxjs';
import { GoogleSyncService } from '../../core/services/google-sync.service';
import { SyncStatus } from '../../core/models/calendar-sync.model';
import { BookingService } from '../../core/services/booking.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="dashboard">
      <h1>Dashboard</h1>
      <div class="stats">
        <div class="card">Bookings: {{ bookingCount }}</div>
        <div class="card">Sync Status: <span>{{ status$ | async }}</span></div>
      </div>
      <button (click)="sync()">Sync Now</button>
    </div>`,
  styles: [`.dashboard { padding: 20px; } .stats { display: flex; gap: 20px; margin: 20px 0; } .card { padding: 20px; background: #fff; border-radius: 8px; box-shadow: 0 2px 5px rgba(0,0,0,0.1); flex: 1; } button { padding: 10px 20px; cursor: pointer; }`]
})
export class DashboardComponent implements OnInit {
  status$: Observable<SyncStatus>;

  bookingCount: number = 0;

  constructor(private sync2: GoogleSyncService, private bookingService: BookingService) {
    this.status$ = this.sync2.status$;
  }

  ngOnInit(): void {
    // Extract id
    const userString = localStorage.getItem('current_user') ?? '{}';
    const user = JSON.parse(userString);
    const userId = user?.id;

    this.bookingService.getUserBookings(userId).subscribe(b => this.bookingCount = b.length);
  }

  sync(): void {
    alert("Hello World!");
  }
}
