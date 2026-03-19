import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BookingService } from '../../core/services/booking.service';
import { Booking } from '../../core/models/booking.model';

@Component({
  selector: 'app-bookings',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="bookings-page">
      <h1>My Bookings</h1>
      <table *ngIf="bookings.length > 0">
        <thead><tr><th>Guest</th><th>Date</th><th>Status</th></tr></thead>
        <tbody>
          <tr *ngFor="let b of bookings">
            <td>{{ b.guestName }}</td>
            <td>{{ b.startTime | date:'short' }}</td>
            <td>{{ b.status }}</td>
          </tr>
        </tbody>
      </table>
      <p *ngIf="bookings.length === 0">No bookings found.</p>
    </div>`,
  styles: [`.bookings-page { padding: 20px; } table { width: 100%; border-collapse: collapse; } th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }`]
})
export class BookingsComponent implements OnInit {
  bookings: Booking[] = [];
  constructor(private bookingService: BookingService) { }

  ngOnInit(): void {
    // Extract id
    const userString = localStorage.getItem('current_user') ?? '{}';
    const user = JSON.parse(userString);
    const userId = user?.id;

    this.bookingService.getUserBookings(userId).subscribe(b => this.bookings = b);
  }
}
