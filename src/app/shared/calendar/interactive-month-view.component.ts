import { Component, Input, Output, EventEmitter, OnInit, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CalendarDate, BookingFormData } from 'src/app/core/models/calendar-enhanced.model';
import { CalendarEnhancedService } from 'src/app/core/services/calendar-enhanced.service';

@Component({
  selector: 'app-interactive-month-view',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="calendar-container">
      <div class="calendar-header">
        <button (click)="previousMonth()"><</button>
        <h2>{{ currentMonth | date:'MMMM yyyy' }}</h2>
        <button (click)="nextMonth()">></button>
      </div>
      
      <div class="calendar-weekdays">
        <div *ngFor="let day of weekDays" class="weekday">{{ day }}</div>
      </div>
      
      <div class="calendar-grid">
        <div 
          *ngFor="let date of calendarDates" 
          class="calendar-day"
          [class.current-month]="date.isCurrentMonth"
          [class.today]="date.isToday"
          [class.has-bookings]="date.hasBookings"
          [class.selected]="selectedDate?.getDate() === date.date.getDate() && 
                           selectedDate?.getMonth() === date.date.getMonth()"
          (click)="onDateClick(date)"
        >
          <div class="date-number">{{ date.date.getDate() }}</div>
          <div class="booking-indicator" *ngIf="date.hasBookings">â€¢</div>
         
        </div>
      </div>
    </div>
  `,
  styles: [`
    .calendar-container {
      background: white;
      border-radius: 8px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.1);
      padding: 20px;
    }
    
    .calendar-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 20px;
    }
    
    .calendar-header button {
      background: #f5f5f5;
      border: none;
      border-radius: 4px;
      padding: 8px 12px;
      cursor: pointer;
      font-size: 1.2rem;
    }
    
    .calendar-header h2 {
      margin: 0;
      font-size: 1.5rem;
      color: #333;
    }
    
    .calendar-weekdays {
      display: grid;
      grid-template-columns: repeat(7, 1fr);
      gap: 5px;
      margin-bottom: 10px;
      text-align: center;
      font-weight: 600;
      color: #666;
    }
    
    .calendar-grid {
      display: grid;
      grid-template-columns: repeat(7, 1fr);
      gap: 5px;
    }
    
    .calendar-day {
      aspect-ratio: 1;
      border: 1px solid #e0e0e0;
      border-radius: 4px;
      padding: 8px;
      cursor: pointer;
      position: relative;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      transition: all 0.2s;
    }
    
    .calendar-day.current-month {
      background: white;
    }
    
    .calendar-day:not(.current-month) {
      background: #f9f9f9;
      color: #999;
    }
    
    .calendar-day.today {
      background: #e3f2fd;
      border-color: #2196f3;
    }
    
    .calendar-day.has-bookings {
      border-color: #4caf50;
    }
    
    .calendar-day.selected {
      background: #2196f3;
      color: white;
      border-color: #1976d2;
    }
    
    .calendar-day:hover {
      background: #f0f0f0;
      transform: translateY(-2px);
    }
    
    .calendar-day.selected:hover {
      background: #1976d2;
    }
    
    .date-number {
      font-size: 1.2rem;
      font-weight: 600;
    }
    
    .booking-indicator {
      color: #4caf50;
      font-size: 1.5rem;
      line-height: 0.5;
      margin-top: 2px;
    }
    
    .availability-badge {
      background: #ff9800;
      color: white;
      font-size: 0.7rem;
      padding: 2px 6px;
      border-radius: 10px;
      margin-top: 4px;
    }
  `]
})
export class InteractiveMonthViewComponent implements OnInit, OnChanges {
  @Input() currentMonth: Date = new Date();
  @Output() dateSelected = new EventEmitter<Date>();
  @Output() monthChanged = new EventEmitter<Date>();
  
  calendarDates: CalendarDate[] = [];
  weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  selectedDate: Date | null = null;
  
  constructor(private calendarService: CalendarEnhancedService) {}
  
  ngOnInit(): void {
    this.loadCalendarData();
  }
  
  ngOnChanges(changes: SimpleChanges): void {
    if (changes['currentMonth']) {
      this.loadCalendarData();
    }
  }
  
  private loadCalendarData(): void {
    const year = this.currentMonth.getFullYear();
    const month = this.currentMonth.getMonth();
    
    this.calendarService.getCalendarMonth(year, month).subscribe({
      next: (dates) => {
        this.calendarDates = dates;
      },
      error: (err) => {
        console.error('Error loading calendar data:', err);
        // Fallback to generating calendar dates locally
        this.generateCalendarDates();
      }
    });
  }
  
  private generateCalendarDates(): void {
    const year = this.currentMonth.getFullYear();
    const month = this.currentMonth.getMonth();
    
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const today = new Date();
    
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - startDate.getDay());
    
    const endDate = new Date(lastDay);
    endDate.setDate(endDate.getDate() + (6 - endDate.getDay()));
    
    this.calendarDates = [];
    const currentDate = new Date(startDate);
    
    while (currentDate <= endDate) {
      const isCurrentMonth = currentDate.getMonth() === month;
      const isToday = currentDate.toDateString() === today.toDateString();
      
      this.calendarDates.push({
        date: new Date(currentDate),
        isCurrentMonth,
        isToday,
        hasBookings: false,
        availableSlots: []
      });
      
      currentDate.setDate(currentDate.getDate() + 1);
    }
  }
  
  onDateClick(date: CalendarDate): void {
    this.selectedDate = date.date;
    this.dateSelected.emit(date.date);
  }
  
  previousMonth(): void {
    const newDate = new Date(this.currentMonth);
    newDate.setMonth(newDate.getMonth() - 1);
    this.currentMonth = newDate;
    this.monthChanged.emit(newDate);
    this.loadCalendarData();
  }
  
  nextMonth(): void {
    const newDate = new Date(this.currentMonth);
    newDate.setMonth(newDate.getMonth() + 1);
    this.currentMonth = newDate;
    this.monthChanged.emit(newDate);
    this.loadCalendarData();
  }
}
