import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Observable, forkJoin, of } from 'rxjs';
import { map, catchError } from 'rxjs/operators';
import { GoogleSyncService } from '../../core/services/google-sync.service';
import { IntegratedCalendarService } from '../../core/services/integrated-calendar.service';
import { SyncStatus } from '../../core/models/calendar-sync.model';
import { 
  BookingDto, 
  CreateBookingDto, 
  UpdateBookingDto,
  BookingResponseDto,
  TimeSlot 
} from '../../core/models/backend-models';

@Component({
  selector: 'app-fixed-calendar',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="calendar-page">
      <header class="calendar-header">
        <h1>Calendar</h1>
        <div class="header-actions">
          <button class="sync-btn" (click)="sync()" [disabled]="(status$ | async) === 'syncing'">
            {{ (status$ | async) === 'syncing' ? 'Syncing...' : 'Sync Google' }}
          </button>
        </div>
      </header>
      
      <div class="status-bar">
        Status: <span [class]="getStatusClass(status$ | async)">{{ status$ | async }}</span>
      </div>
      
      <div class="calendar-main">
        <!-- Calendar Navigation -->
        <div class="calendar-navigation">
          <button class="nav-btn prev-btn" (click)="previousMonth()" title="Previous month">
            <span class="nav-icon">â®</span>
            <span class="nav-text">Prev</span>
          </button>
          
          <h2 class="current-month">{{ currentMonth | date:'MMMM yyyy' }}</h2>
          
          <button class="nav-btn next-btn" (click)="nextMonth()" title="Next month">
            <span class="nav-text">Next</span>
            <span class="nav-icon">â¯</span>
          </button>
        </div>
        
        <!-- Calendar Grid -->
        <div class="calendar-grid">
          <div class="weekdays">
            <div class="weekday" *ngFor="let day of weekDays">{{ day }}</div>
          </div>
          
          <div class="days-grid">
            <div 
              *ngFor="let day of calendarDays" 
              class="day-cell"
              [class.current-month]="day.isCurrentMonth"
              [class.today]="day.isToday"
              [class.has-bookings]="day.hasBookings"
              [class.selected]="isSelected(day.date)"
              (click)="selectDate(day)"
            >
              <div class="day-number">{{ day.date.getDate() }}</div>
              <div class="day-indicators">
                <span class="booking-indicator" *ngIf="day.hasBookings">â—</span>
                <span class="slot-indicator" *ngIf="day.availableSlots?.length > 0">
                  {{ day.availableSlots.length }}
                </span>
              </div>
            </div>
          </div>
        </div>
        
        <!-- Selected Date Info & Bookings -->
        <div class="selected-date-section" *ngIf="selectedDate">
          <div class="selected-date-header">
            <h3>Bookings for {{ selectedDate | date:'fullDate' }}</h3>
            <button class="new-booking-btn" (click)="showBookingForm = true">+ New Booking</button>
          </div>
          
          <div class="bookings-list" *ngIf="selectedDateBookings.length > 0">
            <div class="booking-card" *ngFor="let booking of selectedDateBookings">
              <div class="booking-time">
                {{ formatTime(booking.startTime) }} - {{ formatTime(booking.endTime) }}
              </div>
              <div class="booking-title">{{ booking.meetingTitle }}</div>
              <div class="booking-guest">Guest: {{ booking.guestName }}</div>
              <div class="booking-actions">
                <button class="btn-edit" (click)="editBooking(booking)">Edit</button>
                <button class="btn-delete" (click)="deleteBooking(booking.id)">Delete</button>
              </div>
            </div>
          </div>
          
          <div class="no-bookings" *ngIf="selectedDateBookings.length === 0">
            <p>No bookings for this date.</p>
            <button class="add-first-booking" (click)="showBookingForm = true">
              + Add your first booking
            </button>
          </div>
        </div>
      </div>
      
      <!-- Booking Form Modal -->
      <div class="modal-overlay" *ngIf="showBookingForm" (click)="closeBookingForm()"></div>
      
      <div class="booking-form-modal" *ngIf="showBookingForm">
        <div class="modal-header">
          <h3>{{ editingBooking ? 'Edit Booking' : 'New Booking' }}</h3>
          <button class="close-btn" (click)="closeBookingForm()">Ã—</button>
        </div>
        
        <div class="modal-body">
          <div class="form-section">
            <label>Selected Date: <strong>{{ selectedDate | date:'fullDate' }}</strong></label>
          </div>
          
          <!-- Time Slots -->
          <div class="form-section" *ngIf="availableTimeSlots.length > 0">
            <label>Available Time Slots:</label>
            <div class="time-slots">
              <button 
                *ngFor="let slot of availableTimeSlots" 
                class="time-slot-btn"
                [class.selected]="isSlotSelected(slot)"
                (click)="selectTimeSlot(slot)"
              >
                {{ slot.startTime | date:'shortTime' }} - {{ slot.endTime | date:'shortTime' }}
              </button>
            </div>
          </div>
          
          <div class="form-section" *ngIf="availableTimeSlots.length === 0">
            <div class="no-slots-message">
              <p>No available time slots for this date.</p>
              <p>Please check your availability settings.</p>
            </div>
          </div>
          
          <!-- Booking Form -->
          <form *ngIf="availableTimeSlots.length > 0 && selectedTimeSlot" (ngSubmit)="saveBooking()">
            <div class="form-group">
              <label for="meetingTitle">Meeting Title *</label>
              <input 
                type="text" 
                id="meetingTitle" 
                [(ngModel)]="bookingForm.meetingTitle" 
                name="meetingTitle"
                required
                placeholder="Team Meeting, Client Call, etc."
              >
            </div>
            
            <div class="form-group">
              <label for="guestName">Guest Name *</label>
              <input 
                type="text" 
                id="guestName" 
                [(ngModel)]="bookingForm.guestName" 
                name="guestName"
                required
                placeholder="Enter guest name"
              >
            </div>
            
            <div class="form-group">
              <label for="guestEmail">Guest Email *</label>
              <input 
                type="email" 
                id="guestEmail" 
                [(ngModel)]="bookingForm.guestEmail" 
                name="guestEmail"
                required
                placeholder="guest@example.com"
              >
            </div>
            
            <div class="form-group">
              <label for="meetingDescription">Description</label>
              <textarea 
                id="meetingDescription" 
                [(ngModel)]="bookingForm.meetingDescription" 
                name="meetingDescription"
                rows="3"
                placeholder="Meeting agenda, discussion points, etc."
              ></textarea>
            </div>
            
            <div class="selected-time-info">
              <strong>Selected Time:</strong> 
              {{ selectedTimeSlot.startTime | date:'shortTime' }} - {{ selectedTimeSlot.endTime | date:'shortTime' }}
            </div>
            
            <div class="form-actions">
              <button type="button" class="btn-cancel" (click)="closeBookingForm()">Cancel</button>
              <button type="submit" class="btn-save" [disabled]="!isFormValid()">
                {{ editingBooking ? 'Update' : 'Save' }} Booking
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .calendar-page {
      padding: 20px;
      max-width: 1200px;
      margin: 0 auto;
    }
    
    .calendar-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
      padding-bottom: 15px;
      border-bottom: 2px solid #e0e0e0;
    }
    
    .calendar-header h1 {
      margin: 0;
      color: #2c3e50;
      font-size: 2rem;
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
      border-radius: 6px;
      cursor: pointer;
      font-size: 1rem;
      font-weight: 500;
      transition: all 0.2s;
    }
    
    .sync-btn:hover:not(:disabled) {
      background: #357ae8;
      transform: translateY(-1px);
      box-shadow: 0 2px 5px rgba(0,0,0,0.1);
    }
    
    .sync-btn:disabled {
      background: #b0bec5;
      cursor: not-allowed;
      transform: none;
    }
    
    .status-bar {
      padding: 12px 16px;
      background: #f8f9fa;
      border-radius: 8px;
      margin-bottom: 25px;
      font-size: 0.95rem;
      color: #5f6368;
      border: 1px solid #e0e0e0;
    }
    
    .status-bar span {
      font-weight: 600;
      padding: 3px 8px;
      border-radius: 4px;
    }
    
    .status-idle {
      color: #5f6368;
      background: #f1f3f4;
    }
    
    .status-syncing {
      color: #f57c00;
      background: #fff3e0;
    }
    
    .status-synced {
      color: #388e3c;
      background: #e8f5e9;
    }
    
    .status-error {
      color: #d32f2f;
      background: #ffebee;
    }
    
    .calendar-main {
      background: white;
      border-radius: 12px;
      box-shadow: 0 4px 20px rgba(0,0,0,0.08);
      padding: 25px;
    }
    
    .calendar-navigation {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 25px;
      padding-bottom: 15px;
      border-bottom: 1px solid #eaeaea;
    }
    
    .nav-btn {
      display: flex;
      align-items: center;
      gap: 8px;
      background: #f8f9fa;
      border: 1px solid #dadce0;
      border-radius: 8px;
      padding: 10px 16px;
      cursor: pointer;
      font-size: 0.95rem;
      font-weight: 500;
      color: #3c4043;
      transition: all 0.2s;
      min-width: 100px;
    }
    
    .nav-btn:hover {
      background: #e8f0fe;
      border-color: #8ab4f8;
      color: #1a73e8;
      transform: translateY(-1px);
      box-shadow: 0 2px 5px rgba(0,0,0,0.1);
    }
    
    .nav-icon {
      font-size: 18px;
      line-height: 1;
      font-weight: bold;
    }
    
    .nav-text {
      font-size: 0.95rem;
    }
    
    .prev-btn {
      justify-content: flex-start;
    }
    
    .next-btn {
      justify-content: flex-end;
    }
    
    .current-month {
      margin: 0;
      font-size: 1.75rem;
      font-weight: 600;
      color: #202124;
      text-align: center;
      flex: 1;
    }
    
    .calendar-grid {
      margin-bottom: 30px;
    }
    
    .weekdays {
      display: grid;
      grid-template-columns: repeat(7, 1fr);
      gap: 2px;
      margin-bottom: 8px;
      text-align: center;
      font-weight: 600;
      color: #5f6368;
      font-size: 0.9rem;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    
    .weekday {
      padding: 10px 4px;
    }
    
    .days-grid {
      display: grid;
      grid-template-columns: repeat(7, 1fr);
      gap: 2px;
    }
    
    .day-cell {
      aspect-ratio: 1;
      border: 2px solid transparent;
      border-radius: 8px;
      padding: 8px;
      cursor: pointer;
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: flex-start;
      transition: all 0.2s;
      background: white;
      min-height: 80px;
    }
    
    .day-cell.current-month {
      background: white;
    }
    
    .day-cell:not(.current-month) {
      background: #f8f9fa;
      color: #9aa0a6;
    }
    
    .day-cell.today {
      background: linear-gradient(135deg, #e3f2fd 0%, #bbdefb 100%);
      border-color: #2196f3;
    }
    
    .day-cell.has-bookings {
      border-color: #4caf50;
      background: #f1f8e9;
    }
    
    .day-cell.selected {
      background: linear-gradient(135deg, #2196f3 0%, #1976d2 100%);
      color: white;
      border-color: #1976d2;
      transform: scale(1.05);
      box-shadow: 0 4px 12px rgba(33, 150, 243, 0.3);
      z-index: 1;
    }
    
    .day-cell:hover:not(.selected) {
      background: #f0f7ff;
      border-color: #90caf9;
      transform: translateY(-2px);
      box-shadow: 0 4px 8px rgba(0,0,0,0.1);
    }
    
    .day-cell.selected:hover {
      background: linear-gradient(135deg, #1976d2 0%, #1565c0 100%);
      box-shadow: 0 6px 16px rgba(33, 150, 243, 0.4);
    }
    
    .day-number {
      font-size: 1.1rem;
      font-weight: 600;
      margin-bottom: 4px;
    }
    
    .day-cell.selected .day-number {
      color: white;
      font-weight: 700;
    }
    
    .day-indicators {
      margin-top: auto;
      display: flex;
      gap: 4px;
      justify-content: center;
    }
    
    .booking-indicator {
      color: #4caf50;
      font-size: 0.8rem;
    }
    
    .day-cell.selected .booking-indicator {
      color: white;
    }
    
    .slot-indicator {
      background: #ff9800;
      color: white;
      font-size: 0.7rem;
      font-weight: 600;
      width: 18px;
      height: 18px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    
    .day-cell.selected .slot-indicator {
      background: white;
      color: #1976d2;
    }
    
    .selected-date-section {
      background: #f8f9fa;
      border-radius: 10px;
      padding: 20px;
      border: 1px solid #e0e0e0;
    }
    
    .selected-date-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 20px;
    }
    
    .selected-date-header h3 {
      margin: 0;
      color: #3c4043;
      font-size: 1.3rem;
    }
    
    .new-booking-btn {
      padding: 10px 20px;
      background: #1a73e8;
      color: white;
      border: none;
      border-radius: 6px;
      cursor: pointer;
      font-size: 0.95rem;
      font-weight: 500;
      transition: all 0.2s;
    }
    
    .new-booking-btn:hover {
      background: #0d62d9;
      transform: translateY(-1px);
      box-shadow: 0 2px 5px rgba(0,0,0,0.1);
    }
    
    .bookings-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    
    .booking-card {
      background: white;
      border: 1px solid #e0e0e0;
      border-radius: 8px;
      padding: 16px;
      transition: all 0.2s;
    }
    
    .booking-card:hover {
      border-color: #8ab4f8;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    }
    
    .booking-time {
      font-weight: 600;
      color: #1a73e8;
      margin-bottom: 6px;
      font-size: 0.95rem;
    }
    
    .booking-title {
      font-size: 1.1rem;
      font-weight: 500;
      color: #202124;
      margin-bottom: 4px;
    }
    
    .booking-guest {
      color: #5f6368;
      font-size: 0.9rem;
      margin-bottom: 10px;
    }
    
    .booking-actions {
      display: flex;
      gap: 8px;
    }
    
    .btn-edit, .btn-delete {
      padding: 6px 12px;
      border: none;
      border-radius: 4px;
      cursor: pointer;
      font-size: 0.85rem;
      font-weight: 500;
      transition: all 0.2s;
    }
    
    .btn-edit {
      background: #f57c00;
      color: white;
    }
    
    .btn-edit:hover {
      background: #e65100;
    }
    
    .btn-delete {
      background: #d32f2f;
      color: white;
    }
    
    .btn-delete:hover {
      background: #b71c1c;
    }
    
    .no-bookings {
      text-align: center;
      padding: 40px 20px;
      color: #5f6368;
    }
    
    .no-bookings p {
      margin-bottom: 16px;
      font-size: 1rem;
    }
    
    .add-first-booking {
      padding: 12px 24px;
      background: #1a73e8;
      color: white;
      border: none;
      border-radius: 6px;
      cursor: pointer;
      font-size: 1rem;
      font-weight: 500;
      transition: all 0.2s;
    }
    
    .add-first-booking:hover {
      background: #0d62d9;
      transform: translateY(-1px);
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    }
    
    /* Modal Styles */
    .modal-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(0, 0, 0, 0.5);
      z-index: 1000;
    }
    
    .booking-form-modal {
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: white;
      width: 90%;
      max-width: 500px;
      max-height: 90vh;
      border-radius: 12px;
      box-shadow: 0 10px 40px rgba(0,0,0,0.2);
      z-index: 1001;
      display: flex;
      flex-direction: column;
    }
    
    .modal-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 20px 24px;
      border-bottom: 1px solid #e0e0e0;
    }
    
    .modal-header h3 {
      margin: 0;
      color: #202124;
      font-size: 1.5rem;
    }
    
    .close-btn {
      background: none;
      border: none;
      font-size: 1.8rem;
      cursor: pointer;
      color: #5f6368;
      padding: 0;
      width: 36px;
      height: 36px;
      display: flex;
      align-items: center;
      justify-content: center;
      border-radius: 50%;
      transition: all 0.2s;
    }
    
    .close-btn:hover {
      background: #f5f5f5;
      color: #202124;
    }
    
    .modal-body {
      padding: 24px;
      overflow-y: auto;
      flex: 1;
    }
    
    .form-section {
      margin-bottom: 20px;
    }
    
    .form-section label {
      display: block;
      margin-bottom: 10px;
      font-weight: 500;
      color: #3c4043;
    }
    
    .time-slots {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 8px;
    }
    
    .time-slot-btn {
      padding: 10px;
      background: #f8f9fa;
      border: 1px solid #dadce0;
      border-radius: 6px;
      cursor: pointer;
      font-size: 0.9rem;
      transition: all 0.2s;
    }
    
    .time-slot-btn:hover {
      background: #e8f0fe;
      border-color: #8ab4f8;
    }
    
    .time-slot-btn.selected {
      background: #1a73e8;
      color: white;
      border-color: #1a73e8;
    }
    
    .no-slots-message {
      padding: 20px;
      text-align: center;
      background: #f5f5f5;
      border-radius: 8px;
      color: #5f6368;
    }
    
    .no-slots-message p {
      margin: 0 0 8px 0;
    }
    
    .form-group {
      margin-bottom: 16px;
    }
    
    .form-group label {
      display: block;
      margin-bottom: 6px;
      font-weight: 500;
      color: #3c4043;
    }
    
    .form-group input,
    .form-group textarea {
      width: 100%;
      padding: 10px 12px;
      border: 1px solid #dadce0;
      border-radius: 6px;
      font-size: 1rem;
      box-sizing: border-box;
      transition: border 0.2s;
    }
    
    .form-group input:focus,
    .form-group textarea:focus {
      outline: none;
      border-color: #1a73e8;
      box-shadow: 0 0 0 2px rgba(26, 115, 232, 0.2);
    }
    
    .form-group textarea {
      resize: vertical;
      min-height: 80px;
    }
    
    .selected-time-info {
      margin: 16px 0;
      padding: 12px;
      background: #e8f5e9;
      border-radius: 6px;
      color: #2e7d32;
      font-size: 0.95rem;
    }
    
    .form-actions {
      display: flex;
      gap: 12px;
      margin-top: 24px;
    }
    
    .form-actions button {
      flex: 1;
      padding: 12px;
      border: none;
      border-radius: 6px;
      cursor: pointer;
      font-size: 1rem;
      font-weight: 500;
      transition: all 0.2s;
    }
    
    .btn-cancel {
      background: #f5f5f5;
      color: #5f6368;
    }
    
    .btn-cancel:hover {
      background: #e0e0e0;
    }
    
    .btn-save {
      background: #1a73e8;
      color: white;
    }
    
    .btn-save:hover:not(:disabled) {
      background: #0d62d9;
      transform: translateY(-1px);
      box-shadow: 0 2px 5px rgba(0,0,0,0.1);
    }
    
    .btn-save:disabled {
      background: #b0bec5;
      cursor: not-allowed;
    }
    
    @media (max-width: 768px) {
      .calendar-page {
        padding: 10px;
      }
      
      .calendar-main {
        padding: 15px;
      }
      
      .current-month {
        font-size: 1.5rem;
      }
      
      .nav-btn {
        min-width: 80px;
        padding: 8px 12px;
      }
      
      .nav-text {
        display: none;
      }
      
      .time-slots {
        grid-template-columns: 1fr;
      }
      
      .booking-form-modal {
        width: 95%;
        max-height: 95vh;
      }
    }
  `]
})
export class FixedCalendarComponent implements OnInit {
  status$: Observable<SyncStatus>;
  currentMonth: Date = new Date();
  selectedDate: Date | null = null;
  selectedDateBookings: BookingDto[] = [];
  availableTimeSlots: TimeSlot[] = [];
  selectedTimeSlot: TimeSlot | null = null;
  
  showBookingForm = false;
  editingBooking: BookingDto | null = null;
  
  bookingForm = {
    meetingTitle: '',
    guestName: '',
    guestEmail: '',
    meetingDescription: '',
    startTime: '',
    endTime: ''
  };
  
  calendarDays: any[] = [];
  weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  
  constructor(
    private syncService: GoogleSyncService,
    private calendarService: IntegratedCalendarService
  ) {
    this.status$ = this.syncService.status$;
  }
  
  ngOnInit(): void {
    this.selectedDate = new Date();
    this.loadCalendarData();
    this.loadSelectedDateData();
  }
  
  sync(): void {
    this.syncService.syncWithGoogle().subscribe();
  }
  
  getStatusClass(status: SyncStatus | null): string {
    return status ? `status-${status}` : 'status-idle';
  }
  
  loadCalendarData(): void {
    const year = this.currentMonth.getFullYear();
    const month = this.currentMonth.getMonth();
    
    this.calendarService.getCalendarMonth(year, month).subscribe({
      next: (dates) => {
        this.calendarDays = dates;
      },
      error: (err) => {
        console.error('Error loading calendar data:', err);
        this.generateCalendarDays();
      }
    });
  }
  
  generateCalendarDays(): void {
    const year = this.currentMonth.getFullYear();
    const month = this.currentMonth.getMonth();
    
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const today = new Date();
    
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - startDate.getDay());
    
    const endDate = new Date(lastDay);
    endDate.setDate(endDate.getDate() + (6 - endDate.getDay()));
    
    this.calendarDays = [];
    const currentDate = new Date(startDate);
    
    while (currentDate <= endDate) {
      const isCurrentMonth = currentDate.getMonth() === month;
      const isToday = currentDate.toDateString() === today.toDateString();
      
      this.calendarDays.push({
        date: new Date(currentDate),
        isCurrentMonth,
        isToday,
        hasBookings: false,
        availableSlots: []
      });
      
      currentDate.setDate(currentDate.getDate() + 1);
    }
  }
  
  selectDate(day: any): void {
    this.selectedDate = day.date;
    this.loadSelectedDateData();
    this.showBookingForm = false;
    this.editingBooking = null;
  }
  
  isSelected(date: Date): boolean {
    return this.selectedDate?.toDateString() === date.toDateString();
  }
  
  loadSelectedDateData(): void {
    if (!this.selectedDate) return;
    
    //Load bookings for selected date
    this.calendarService.getBookingsForDate(this.selectedDate).subscribe({
      next: (bookings) => {
        this.selectedDateBookings = bookings;
      },
      error: (err) => {
        console.error('Error loading bookings:', err);
        this.selectedDateBookings = [];
      }
    });
    
    //Load available time slots for selected date
    this.calendarService.getAvailableSlotsAsTimeSlots(this.selectedDate).subscribe({
      next: (slots) => {
        this.availableTimeSlots = slots;
        if (slots.length > 0) {
          this.selectedTimeSlot = slots[0];
        }
      },
      error: (err) => {
        console.error('Error loading available slots:', err);
        this.availableTimeSlots = [];
        this.selectedTimeSlot = null;
      }
    });
  }
  
  previousMonth(): void {
    const newDate = new Date(this.currentMonth);
    newDate.setMonth(newDate.getMonth() - 1);
    this.currentMonth = newDate;
    this.loadCalendarData();
    this.selectedDate = null;
    this.selectedDateBookings = [];
    this.showBookingForm = false;
  }
  
  nextMonth(): void {
    const newDate = new Date(this.currentMonth);
    newDate.setMonth(newDate.getMonth() + 1);
    this.currentMonth = newDate;
    this.loadCalendarData();
    this.selectedDate = null;
    this.selectedDateBookings = [];
    this.showBookingForm = false;
  }
  
  selectTimeSlot(slot: TimeSlot): void {
    this.selectedTimeSlot = slot;
  }
  
  isSlotSelected(slot: TimeSlot): boolean {
    return this.selectedTimeSlot?.startTime.getTime() === slot.startTime.getTime() &&
           this.selectedTimeSlot?.endTime.getTime() === slot.endTime.getTime();
  }
  
  editBooking(booking: BookingDto): void {
    this.editingBooking = booking;
    this.bookingForm = {
      meetingTitle: booking.meetingTitle,
      guestName: booking.guestName,
      guestEmail: booking.guestEmail,
      meetingDescription: booking.meetingDescription,
      startTime: booking.startTime,
      endTime: booking.endTime
    };
    this.showBookingForm = true;
  }
  
  saveBooking(): void {
    if (!this.selectedTimeSlot) return;
    
    const bookingData: CreateBookingDto = {
      userId: '', // Will be filled by service
      guestName: this.bookingForm.guestName,
      guestEmail: this.bookingForm.guestEmail,
      startTime: this.selectedTimeSlot.startTime.toISOString(),
      endTime: this.selectedTimeSlot.endTime.toISOString(),
      meetingTitle: this.bookingForm.meetingTitle,
      meetingDescription: this.bookingForm.meetingDescription
    };
    
    if (this.editingBooking) {
      const updateData: UpdateBookingDto = {
        meetingTitle: this.bookingForm.meetingTitle,
        meetingDescription: this.bookingForm.meetingDescription,
        guestName: this.bookingForm.guestName,
        guestEmail: this.bookingForm.guestEmail,
        startTime: this.selectedTimeSlot.startTime.toISOString(),
        endTime: this.selectedTimeSlot.endTime.toISOString()
      };
      
      this.calendarService.updateBooking(this.editingBooking.id, updateData).subscribe({
        next: (response) => {
          if (response.success) {
            this.loadSelectedDateData();
            this.closeBookingForm();
          } else {
            alert('Error updating booking: ' + response.message);
          }
        },
        error: (err) => {
          console.error('Error updating booking:', err);
          alert('Failed to update booking. Please try again.');
        }
      });
    } else {
      this.calendarService.createBooking(bookingData).subscribe({
        next: (response) => {
          if (response.success) {
            this.loadSelectedDateData();
            this.closeBookingForm();
          } else {
            alert('Error creating booking: ' + response.message);
          }
        },
        error: (err) => {
          console.error('Error creating booking:', err);
          alert('Failed to create booking. Please try again.');
        }
      });
    }
  }
  
  deleteBooking(bookingId: string): void {
    if (confirm('Are you sure you want to delete this booking?')) {
      this.calendarService.deleteBooking(bookingId).subscribe({
        next: (response) => {
          this.loadSelectedDateData();
        },
        error: (err) => {
          console.error('Error deleting booking:', err);
          alert('Failed to delete booking. Please try again.');
        }
      });
    }
  }
  
  closeBookingForm(): void {
    this.showBookingForm = false;
    this.editingBooking = null;
    this.bookingForm = {
      meetingTitle: '',
      guestName: '',
      guestEmail: '',
      meetingDescription: '',
      startTime: '',
      endTime: ''
    };
  }
  
  isFormValid(): boolean {
    return !!(
      this.bookingForm.meetingTitle &&
      this.bookingForm.guestName &&
      this.bookingForm.guestEmail &&
      this.selectedTimeSlot
    );
  }
  
  formatTime(timeString: string): string {
    const date = new Date(timeString);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
}
