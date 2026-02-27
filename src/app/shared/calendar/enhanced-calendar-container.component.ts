import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Observable } from 'rxjs';
import { GoogleSyncService } from '../../core/services/google-sync.service';
import { CalendarEnhancedService } from '../../core/services/calendar-enhanced.service';
import { SyncStatus } from '../../core/models/calendar-sync.model';
import { InteractiveMonthViewComponent } from './interactive-month-view.component';
import { BookingFormComponent } from './booking-form.component';
import { BookingDto } from '../../core/services/calendar-enhanced.service';
import { BookingService } from '../../core/services/booking.service';
import { BookingFormData } from 'src/app/core/models/calendar-enhanced.model';
import { format, addDays } from 'date-fns';

@Component({
  selector: 'app-enhanced-calendar-container',
  standalone: true,
  imports: [CommonModule, InteractiveMonthViewComponent, BookingFormComponent],
  template: `
    <div class="enhanced-calendar-container">
      <header class="calendar-header">
        <h1>Calendar</h1>
      </header>
      
      <div class="calendar-main">
        <div class="calendar-view">
          <app-interactive-month-view
            [currentMonth]="currentMonth"
            (dateSelected)="onDateSelected($event)"
            (monthChanged)="onMonthChanged($event)"
          ></app-interactive-month-view>
        </div>
        
        <div class="calendar-sidebar" *ngIf="selectedDate">
          <div class="sidebar-header">
            <h3>Bookings for {{ selectedDate | date:'fullDate' }}</h3>
            <button class="new-booking-btn" (click)="showNewBookingForm()">+ New Booking</button>
          </div>
          
          <div class="bookings-list" *ngIf="dailyBookings.length > 0">
            <div *ngFor="let booking of dailyBookings" class="booking-item">
              <div class="booking-time">
                {{ booking.startTime | date:'shortTime' }} - {{ booking.endTime | date:'shortTime' }}
              </div>
              <div class="booking-title">{{ booking.meetingTitle }}</div>
              <div class="booking-guest">with {{ booking.guestName }}</div>
              <div class="booking-actions">
                <button class="btn-edit" (click)="editBooking(booking)">Edit</button>
                <button class="btn-delete" (click)="deleteBooking(booking.id)">Delete</button>
              </div>
            </div>
          </div>
          
          <div class="no-bookings" *ngIf="dailyBookings.length === 0">
            No bookings for this date.
          </div>
        </div>
      </div>
      
      <app-booking-form
        [formData]="formData"
        [selectedDate]="selectedDate"
        [showForm]="showBookingForm"
        [isEditing]="isEditingBooking"
        [existingBookingId]="editingBookingId"
        (formClosed)="onFormClosed()"
        (bookingCreated)="onBookingCreated($event)"
        (bookingUpdated)="onBookingUpdated($event)"
        (bookingDeleted)="onBookingDeleted($event)"
      ></app-booking-form>
    </div>
  `,
  styles: [`
    .enhanced-calendar-container {
      padding: 20px;
      height: 100%;
      display: flex;
      flex-direction: column;
    }
    
    .calendar-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
    }
    
    .calendar-header h1 {
      margin: 0;
      color: #333;
    }
    
    .header-actions {
      display: flex;
      gap: 10px;
    }
    
    .sync-btn {
      padding: 10px 20px;
      background: #4285f4;
      color: white;
      border: none;
      border-radius: 4px;
      cursor: pointer;
      font-size: 1rem;
    }
    
    .sync-btn:hover:not(:disabled) {
      background: #357ae8;
    }
    
    .sync-btn:disabled {
      background: #ccc;
      cursor: not-allowed;
    }
    
    .status-bar {
      margin-bottom: 20px;
      padding: 10px;
      background: #f5f5f5;
      border-radius: 4px;
      color: #666;
    }
    
    .status-bar span {
      font-weight: 600;
    }
    
    .status-idle {
      color: #666;
    }
    
    .status-syncing {
      color: #ff9800;
    }
    
    .status-synced {
      color: #4caf50;
    }
    
    .status-error {
      color: #f44336;
    }
    
    .current-month {
      color: #2196f3;
    }
    
    .calendar-main {
      display: flex;
      gap: 20px;
      flex: 1;
    }
    
    .calendar-view {
      flex: 3;
    }
    
    .calendar-sidebar {
      flex: 1;
      min-width: 300px;
      background: white;
      border-radius: 8px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.1);
      padding: 20px;
      display: flex;
      flex-direction: column;
    }
    
    .sidebar-header {
      margin-bottom: 20px;
    }
    
    .sidebar-header h3 {
      margin: 0 0 10px 0;
      color: #333;
    }
    
    .new-booking-btn {
      width: 100%;
      padding: 10px;
      background: #4caf50;
      color: white;
      border: none;
      border-radius: 4px;
      cursor: pointer;
      font-size: 1rem;
    }
    
    .new-booking-btn:hover {
      background: #45a049;
    }
    
    .bookings-list {
      flex: 1;
      overflow-y: auto;
    }
    
    .booking-item {
      background: #f9f9f9;
      border: 1px solid #e0e0e0;
      border-radius: 4px;
      padding: 15px;
      margin-bottom: 10px;
    }
    
    .booking-time {
      font-weight: 600;
      color: #333;
      margin-bottom: 5px;
    }
    
    .booking-title {
      font-size: 1.1rem;
      color: #2196f3;
      margin-bottom: 5px;
    }
    
    .booking-guest {
      color: #666;
      font-size: 0.9rem;
      margin-bottom: 10px;
    }
    
    .booking-actions {
      display: flex;
      gap: 5px;
    }
    
    .btn-edit, .btn-delete {
      padding: 5px 10px;
      border: none;
      border-radius: 3px;
      cursor: pointer;
      font-size: 0.9rem;
    }
    
    .btn-edit {
      background: #ff9800;
      color: white;
    }
    
    .btn-edit:hover {
      background: #f57c00;
    }
    
    .btn-delete {
      background: #f44336;
      color: white;
    }
    
    .btn-delete:hover {
      background: #d32f2f;
    }
    
    .no-bookings {
      flex: 1;
      display: flex;
      align-items: center;
      justify-content: center;
      color: #999;
      font-style: italic;
    }
  `]
})
export class EnhancedCalendarContainerComponent implements OnInit {
  status$: Observable<SyncStatus>;
  currentMonth: Date = new Date();
  selectedDate: Date | null = null;
  showBookingForm = false;
  isEditingBooking = false;
  editingBookingId: string | null = null;
  dailyBookings: BookingDto[] = [];

  formData: BookingFormData = {
    guestName: '',
    guestEmail: '',
    //availableSlots: '',
    startTime: new Date(),
    endTime: new Date(),
    meetingTitle: '',
    meetingDescription: '',
    availabilitySlotId: '',
    userId: '22222222-2222-2222-2222-222222222222'
  };


  constructor(
    private syncService: GoogleSyncService,
    private calendarService: CalendarEnhancedService,
    private bookingService: BookingService
  ) {
    this.status$ = this.syncService.status$;
  }

  ngOnInit(): void {
    this.selectedDate = new Date();
    this.loadDailyBookings();
  }

  sync(): void {
    this.syncService.syncWithGoogle().subscribe();
  }

  getStatusClass(status: SyncStatus | null): string {
    return status ? `status-${status}` : 'status-idle';
  }

  onDateSelected(date: Date): void {
    this.selectedDate = date;
    this.loadDailyBookings();
  }

  onMonthChanged(date: Date): void {
    this.currentMonth = date;
  }

  loadDailyBookings(): void {
    if (!this.selectedDate) return;

    //Extract id
    const userString = localStorage.getItem('current_user') ?? '{}';
    const user = JSON.parse(userString);
    const userId = user?.id;

    //Format date as "2026-02-04" (Just the date part)
    //const dateStr = this.selectedDate.toISOString().split('T')[0];

    // Format the date directly without timezone issues
    const dateStr = format(this.selectedDate, 'yyyy-MM-dd');
    console.log(dateStr);

    this.bookingService.getUserBookingsByDateRange(userId, dateStr, dateStr).subscribe({
      next: (bookings) => {
        this.dailyBookings = bookings; //Keep as-is, dates are strings
      },
      error: (err) => {
        console.error('Error loading daily bookings:', err);
        this.dailyBookings = [];
      }
    });
  }

  //loadDailyBookings(): void {
  //  if (!this.selectedDate) return;

  //  const startDate = new Date(this.selectedDate);
  //  startDate.setHours(0, 0, 0, 0);

  //  const endDate = new Date(this.selectedDate);
  //  endDate.setHours(23, 59, 59, 999);

  //  this.calendarService.getBookings(startDate, endDate).subscribe({
  //    next: (bookings) => {
  //      //this.dailyBookings = bookings.map(booking => ({
  //      //  ...booking,
  //      //  startTime: new Date(booking.startTime),
  //      //  endTime: new Date(booking.endTime)
  //      //}));
  //    },
  //    error: (err) => {
  //      console.error('Error loading daily bookings:', err);
  //      this.dailyBookings = [];
  //    }
  //  });
  //}

  showNewBookingForm(): void {
    this.isEditingBooking = false;
    this.editingBookingId = null;
    this.showBookingForm = true;
  }

  //editBooking(booking: BookingDto): void {
  //  this.isEditingBooking = true;
  //  this.editingBookingId = booking.id;
  //  this.showBookingForm = true;
  //}

  editBooking(booking: BookingDto): void {
    //Clear form first
    //this.resetForm();

    //Load booking details from backend
    this.bookingService.getBookingById(booking.id).subscribe({
      next: (response) => {
        if (response.success && response.booking) {
          const booking = response.booking;

          console.log(booking);

          //Set editing mode
          this.isEditingBooking = true;
          this.editingBookingId = booking.id;

          //Set form values
          this.formData = {
            meetingTitle: booking.meetingTitle,
            guestName: booking.guestName,
            guestEmail: booking.guestEmail,
            meetingDescription: booking.meetingDescription || '',
            availabilitySlotId: booking.availabilitySlotId,
            startTime: new Date(booking.startTime),
            endTime: new Date(booking.endTime)
          };

          //Set selected date from booking
          this.selectedDate = new Date(booking.startTime);

          //Load available slots for this date
          //this.loadAvailableSlots();

          ////Try to select the time slot that matches the booking
          //setTimeout(() => {
          //  this.selectMatchingTimeSlot(booking.startTime, booking.endTime);
          //}, 100); // Small delay to ensure slots are loaded

          this.showBookingForm = true;
        } else {
          alert('Error loading booking: ' + response.message);
        }
      },
      error: (err) => {
        console.error('Error loading booking:', err);
        alert('Failed to load booking details. Please try again.');
      }
    });
  }

  deleteBooking(bookingId: string): void {
    if (confirm('Are you sure you want to delete this booking?')) {
      this.calendarService.deleteBooking(bookingId).subscribe({
        next: (success) => {
          if (success) {
            this.loadDailyBookings();
          }
        },
        error: (err) => {
          console.error('Error deleting booking:', err);
          alert('Failed to delete booking. Please try again.');
        }
      });
    }
  }

  onFormClosed(): void {
    this.showBookingForm = false;
    this.isEditingBooking = false;
    this.editingBookingId = null;

    //Reset form data
    this.formData = {
      guestName: '',
      guestEmail: '',
      //availableSlots: '',
      startTime: new Date(),
      endTime: new Date(),
      meetingTitle: '',
      meetingDescription: '',
      availabilitySlotId: ''
    };
  }

  onBookingCreated(booking: BookingDto): void {
    this.loadDailyBookings();
  }

  onBookingUpdated(booking: BookingDto): void {
    this.loadDailyBookings();
  }

  onBookingDeleted(bookingId: string): void {
    this.loadDailyBookings();
  }
}
