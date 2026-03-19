import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { BookingFormData } from 'src/app/core/models/calendar-enhanced.model';
import { CalendarEnhancedService } from 'src/app/core/services/calendar-enhanced.service';
import { TimeSlot } from 'src/app/core/models/availability.model';
import { AvailabilityService } from '../../core/services/availability.service';
import { format } from 'date-fns/format';

@Component({
  selector: 'app-booking-form',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="booking-form-container" *ngIf="showForm">
      <div class="booking-form-overlay" (click)="closeForm()"></div>
      <div class="booking-form">
        <div class="form-header">
          <h3>{{ isEditing ? 'Edit Booking' : 'New Booking' }}</h3>
          <button class="close-btn" (click)="closeForm()">X</button>
        </div>
        
        <div class="form-content">
          <div class="selected-date">
            <strong>Selected Date:</strong> {{ selectedDate | date:'fullDate' }}
          </div>
          
<div class="time-selection" *ngIf="availableSlots.length > 0">
  <label>Select Time Slot:</label>
  <div class="slot-options">
    <label *ngFor="let slot of availableSlots; let first = first" class="slot-option">
      <input
        type="radio"
        name="timeSlot"
        [value]="slot.availabilitySlotId"
        [(ngModel)]="formData.availabilitySlotId"
        [checked]="first && !formData.availabilitySlotId && !isEditing"
        (change)="selectSlot(slot)"
      >
      <span class="slot-display">
        {{ slot.startTime | date:'shortTime' }} - {{ slot.endTime | date:'shortTime' }}
      </span>
    </label>
  </div>
</div>
          
          <div *ngIf="availableSlots.length === 0" class="no-slots">
            No available time slots for this date.
          </div>
          
          <form (ngSubmit)="submitForm()" *ngIf="availableSlots.length > 0">
            <div class="form-group">
              <label for="meetingTitle">Meeting Title *</label>
              <input 
                type="text" 
                id="meetingTitle" 
                [(ngModel)]="formData.meetingTitle" 
                name="meetingTitle"
                required
                placeholder="Enter meeting title"
              >
            </div>
            
            <div class="form-group">
              <label for="guestName">Guest Name *</label>
              <input 
                type="text" 
                id="guestName" 
                [(ngModel)]="formData.guestName" 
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
                [(ngModel)]="formData.guestEmail" 
                name="guestEmail"
                required
                placeholder="Enter guest email"
              >
            </div>
            
            <div class="form-group">
              <label for="meetingDescription">Description</label>
              <textarea 
                id="meetingDescription" 
                [(ngModel)]="formData.meetingDescription" 
                name="meetingDescription"
                rows="3"
                placeholder="Enter meeting description"
              ></textarea>
            </div>
            
            <!--<div class="selected-time" *ngIf="selectedSlot">
              <strong>Selected Time:</strong> 
              {{ selectedSlot.startTime | date:'shortTime' }} - {{ selectedSlot.endTime | date:'shortTime' }}
            </div>-->
            
            <div class="form-actions">
              <button type="button" class="btn-cancel" (click)="closeForm()">Cancel</button>
              <button type="submit" class="btn-submit" [disabled]="!isFormValid()">
                {{ isEditing ? 'Update' : 'Create' }} Booking
              </button>
              <button 
                type="button" 
                class="btn-delete" 
                *ngIf="isEditing" 
                (click)="deleteBooking()"
              >
                Delete
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .booking-form-container {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      display: flex;
      align-items: center;
      justify-content: center;
      z-index: 1000;
    }
    
    .booking-form-overlay {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: rgba(0, 0, 0, 0.5);
    }
    
    .booking-form {
      position: relative;
      background: white;
      width: 90%;
      max-width: 500px;
      max-height: 90vh;
      border-radius: 8px;
      box-shadow: 0 4px 20px rgba(0,0,0,0.2);
      overflow-y: auto;
      z-index: 1001;
    }
    
    .form-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 20px;
      border-bottom: 1px solid #e0e0e0;
    }
    
    .form-header h3 {
      margin: 0;
      color: #333;
    }
    
    .close-btn {
      background: none;
      border: none;
      font-size: 1.5rem;
      cursor: pointer;
      color: #666;
      padding: 0;
      width: 30px;
      height: 30px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    
    .close-btn:hover {
      color: #333;
    }
    
    .form-content {
      padding: 20px;
    }
    
    .selected-date {
      margin-bottom: 20px;
      padding: 10px;
      background: #f5f5f5;
      border-radius: 4px;
      color: #666;
    }
    
    .time-selection {
      margin-bottom: 20px;
    }
    
    .time-selection label {
      display: block;
      margin-bottom: 10px;
      font-weight: 600;
      color: #333;
    }
    
    .slot-buttons {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    
    .slot-btn {
      padding: 8px 12px;
      background: #f0f0f0;
      border: 1px solid #ddd;
      border-radius: 4px;
      cursor: pointer;
      font-size: 0.9rem;
      transition: all 0.2s;
    }
    
    .slot-btn:hover {
      background: #e0e0e0;
    }
    
    .slot-btn.selected {
      background: #2196f3;
      color: white;
      border-color: #1976d2;
    }
    
    .no-slots {
      padding: 20px;
      text-align: center;
      color: #666;
      background: #f9f9f9;
      border-radius: 4px;
      margin-bottom: 20px;
    }
    
    .form-group {
      margin-bottom: 15px;
    }
    
    .form-group label {
      display: block;
      margin-bottom: 5px;
      font-weight: 600;
      color: #333;
    }
    
    .form-group input,
    .form-group textarea {
      width: 100%;
      padding: 10px;
      border: 1px solid #ddd;
      border-radius: 4px;
      font-size: 1rem;
      box-sizing: border-box;
    }
    
    .form-group textarea {
      resize: vertical;
    }
    
    .selected-time {
      margin: 15px 0;
      padding: 10px;
      background: #e8f5e9;
      border-radius: 4px;
      color: #2e7d32;
    }
    
    .form-actions {
      display: flex;
      gap: 10px;
      margin-top: 20px;
    }
    
    .form-actions button {
      padding: 10px 20px;
      border: none;
      border-radius: 4px;
      cursor: pointer;
      font-size: 1rem;
      flex: 1;
    }
    
    .btn-cancel {
      background: #f5f5f5;
      color: #666;
    }
    
    .btn-cancel:hover {
      background: #e0e0e0;
    }
    
    .btn-submit {
      background: #2196f3;
      color: white;
    }
    
    .btn-submit:hover:not(:disabled) {
      background: #1976d2;
    }
    
    .btn-submit:disabled {
      background: #ccc;
      cursor: not-allowed;
    }
    
    .btn-delete {
      background: #f44336;
      color: white;
    }
    
    .btn-delete:hover {
      background: #d32f2f;
    }
  `]
})
export class BookingFormComponent implements OnInit {
  @Input() selectedDate: Date | null = null;
  @Input() showForm = false;
  @Input() isEditing = false;
  @Input() existingBookingId: string | null = null;
  @Output() formClosed = new EventEmitter<void>();
  @Output() bookingCreated = new EventEmitter<any>();
  @Output() bookingUpdated = new EventEmitter<any>();
  @Output() bookingDeleted = new EventEmitter<string>();

  isProcessing = false;

  availableSlots: TimeSlot[] = [];
  selectedSlot: TimeSlot | null = null;
  @Input() formData: BookingFormData = {
    guestName: '',
    guestEmail: '',
    userId: '22222222-2222-2222-2222-222222222222',
    startTime: new Date(),
    endTime: new Date(),
    meetingTitle: '',
    meetingDescription: '',
    availabilitySlotId: ''
  };

  constructor(private calendarService: CalendarEnhancedService, private service: AvailabilityService) { }

  ngOnInit(): void {
    if (this.selectedDate) {
      this.loadAvailableSlots();
    }
  }

  private loadAvailableSlots(): void {
    if (!this.selectedDate) return;

    // Extract id
    const userString = localStorage.getItem('current_user') ?? '{}';
    const user = JSON.parse(userString);
    const userId = user?.id;

    // Format the date directly without timezone issues
    const dateStr = format(this.selectedDate, 'yyyy-MM-dd');
    console.log(dateStr);

    this.service.getAvailableSlotsAsTimeSlots(userId, dateStr).subscribe({
      next: (slots) => {
        this.availableSlots = slots;

        console.log('Available slots received:', slots);

        // Auto-select first slot if available
        if (this.availableSlots.length > 0 && !this.isEditing) {
          this.selectSlot(this.availableSlots[0]);
        }
      },
      error: (err) => {
        console.error('Error loading available slots:', err);
        this.availableSlots = [];
      }
    });
  }

  selectSlot(slot: TimeSlot): void {
    this.selectedSlot = slot;
    if (slot && this.selectedDate) {

      // Get year, month, day from Date object
      const year = this.selectedDate.getFullYear();
      const month = this.selectedDate.getMonth(); // 0-11 (Jan = 0)
      const day = this.selectedDate.getDate();

      // Extract time from the ISO strings
      const startDate = new Date(slot.startTime);
      const endDate = new Date(slot.endTime);

      // Create new dates with selected date + time from slot
      this.formData.startTime = new Date(
        year,
        month,  // Month is already 0-indexed from getMonth()
        day,
        startDate.getHours(),
        startDate.getMinutes(),
        startDate.getSeconds()
      );

      this.formData.endTime = new Date(
        year,
        month,
        day,
        endDate.getHours(),
        endDate.getMinutes(),
        endDate.getSeconds()
      );

      this.formData.availabilitySlotId = slot.availabilitySlotId;
    }
  }

  extractTimeFromDateTime(dateTimeStr: string): string {
    const parts = dateTimeStr.split(' ');
    if (parts.length >= 3) {
      return `${parts[1]} ${parts[2]}`;
    } else if (parts.length === 2) {
      return parts[1];
    }
    return dateTimeStr;
  }

  private convertTo24HourFormat(timeStr: string): string {
    timeStr = timeStr.trim().toLowerCase();

    // Handle "02:30:00pm" or "02:30:00 pm"
    const match = timeStr.match(/(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?\s*([ap]m)?/);

    if (!match) return timeStr;

    let hours = parseInt(match[1], 10);
    const minutes = match[2];
    const seconds = match[3] || '00';
    const ampm = match[4];

    if (ampm === 'pm' && hours < 12) hours += 12;
    if (ampm === 'am' && hours === 12) hours = 0;

    return `${hours.toString().padStart(2, '0')}:${minutes}:${seconds}`;
  }

  isSlotSelected(slot: TimeSlot): boolean {
    return this.selectedSlot?.startTime === slot.startTime &&
      this.selectedSlot?.endTime === slot.endTime;
  }

  isFormValid(): boolean {
    return !!(
      this.formData.meetingTitle &&
      this.formData.guestName &&
      this.formData.guestEmail &&
      this.selectedSlot
    );
  }

  submitForm(): void {
    if (!this.isFormValid()) return;

    // Add this flag to track processing
    this.isProcessing = true;

    if (this.isEditing && this.existingBookingId) {
      // Optimistic update
      const tempBooking = {
        id: this.existingBookingId,
        ...this.formData,
        status: 'updating'
      };

      // Emit optimistic update immediately
      this.bookingUpdated.emit(tempBooking);

      // Call optimistic service
      this.calendarService.updateBookingOptimistic(this.existingBookingId, this.formData).subscribe({
        next: (updatedBooking) => {
          this.isProcessing = false;
          // Emit again with real data
          this.bookingUpdated.emit(updatedBooking);
          this.closeForm();
        },
        error: (err) => {
          this.isProcessing = false;
          console.error('Error updating booking:', err);
          alert('Failed to update booking. Changes have been reverted.');
        }
      });
    } else {
      // Optimistic create
      const tempId = `temp-${Date.now()}`;
      const tempBooking = {
        id: tempId,
        ...this.formData,
        status: 'creating'
      };

      // Emit optimistic create immediately
      this.bookingCreated.emit(tempBooking);

      console.log('Optimistically created booking:', this.formData);

      // Call optimistic service
      this.calendarService.createBookingOptimistic(this.formData).subscribe({
        next: (newBooking) => {

          console.log('Booking created successfully:', newBooking);

          this.isProcessing = false;
          console.log(newBooking.startTime + ' ' + newBooking.endTime);
          // Emit again with real data
          this.bookingCreated.emit(newBooking);
          this.closeForm();
        },
        error: (err) => {
          this.isProcessing = false;
          console.error('Error creating booking:', err);
          alert('Failed to create booking. Please try again.');
        }
      });
    }
  }

  deleteBooking(): void {
    if (!this.existingBookingId || !confirm('Are you sure you want to delete this booking?')) {
      return;
    }

    this.calendarService.deleteBooking(this.existingBookingId).subscribe({
      next: (success) => {
        if (success) {
          this.bookingDeleted.emit(this.existingBookingId!);
          this.closeForm();
        }
      },
      error: (err) => {
        console.error('Error deleting booking:', err);
        alert('Failed to delete booking. Please try again.');
      }
    });
  }

  closeForm(): void {
    this.formClosed.emit();
  }
}
