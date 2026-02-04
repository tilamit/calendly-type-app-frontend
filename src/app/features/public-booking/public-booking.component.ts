import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AvailabilityService } from '../../core/services/availability.service';
import { BookingService } from '../../core/services/booking.service';
import { TimeSlot } from '../../core/models/availability.model';

@Component({
  selector: 'app-public-booking',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="booking-wrapper">
      <div class="card" *ngIf="!isConfirmed">
        <h2>Select a Time</h2>
        <div class="slots-grid">
          <button *ngFor="let slot of slots" 
            [disabled]="!slot.isAvailable" 
            [class.selected]="selectedSlot === slot"
            (click)="selectSlot(slot)">
            {{ slot.startTime }} - {{ slot.endTime }}
          </button>
        </div>
        <div *ngIf="selectedSlot" class="form">
          <input [(ngModel)]="guestName" placeholder="Name">
          <input [(ngModel)]="guestEmail" placeholder="Email">
          <button (click)="submit()">Confirm Booking</button>
        </div>
      </div>
      <div class="card confirmed" *ngIf="isConfirmed">
        <h2>Booking Confirmed!</h2>
        <p>Check your email for details.</p>
      </div>
    </div>`,
  styles: [`
    .booking-wrapper { padding: 40px; display: flex; justify-content: center; }
    .card { background: white; padding: 30px; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); width: 400px; }
    .slots-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin: 20px 0; }
    button { padding: 10px; border: 1px solid #ddd; background: white; cursor: pointer; border-radius: 4px; }
    button.selected { background: #007bff; color: white; border-color: #007bff; }
    button:disabled { background: #eee; cursor: not-allowed; }
    .form input { display: block; width: 100%; padding: 10px; margin-bottom: 10px; box-sizing: border-box; border: 1px solid #ccc; border-radius: 4px; }
    .form button { width: 100%; background: #28a745; color: white; border: none; }
    .confirmed { text-align: center; }
  `]
})
export class PublicBookingComponent implements OnInit {
  slots: TimeSlot[] = [];
  selectedSlot: TimeSlot | null = null;
  guestName = '';
  guestEmail = '';
  isConfirmed = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private availability: AvailabilityService,
    private booking: BookingService
  ) {}

  ngOnInit(): void {
    const date = new Date().toISOString().split('T')[0];
    //this.availability.getAvailableSlots(date, 30).subscribe(s => this.slots = s);
  }

  selectSlot(slot: TimeSlot): void {
    if (slot.isAvailable) this.selectedSlot = slot;
  }

  submit(): void {
    if (this.selectedSlot === null) return;
    const payload = {
      guestName: this.guestName,
      guestEmail: this.guestEmail,
      startTime: `${this.selectedSlot.date}T${this.selectedSlot.startTime}`,
      endTime: `${this.selectedSlot.date}T${this.selectedSlot.endTime}`
    };
    this.booking.createBooking(payload).subscribe(() => {
      this.isConfirmed = true;
    });
  }
}
