import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { Subject, takeUntil, catchError, of, finalize } from 'rxjs';
import { CalendarEnhancedService } from 'src/app/core/services/calendar-enhanced.service';
import { BookingDetailsDto } from '../../core/models/booking-details.model';

@Component({
  selector: 'app-public-booking-details',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './public-booking-details.component.html',
  styleUrls: ['./public-booking-details.component.scss']
})
export class PublicBookingDetailsComponent implements OnInit, OnDestroy {
  booking: BookingDetailsDto | null = null;
  loading = true;
  error: string | null = null;
  isExpired = false;
  expiredMessage = '';
  private destroy$ = new Subject<void>();

  isIdExpanded = false;
  copySuccess = false;
  private copyTimeout: any;

  constructor(
    private route: ActivatedRoute,
    private publicBookingService: CalendarEnhancedService
  ) { }

  ngOnInit(): void {
    const bookingLink = this.route.snapshot.paramMap.get('bookingLink');

    if (bookingLink) {
      this.loadBookingDetails(bookingLink);
    } else {
      this.error = 'Invalid booking link';
      this.loading = false;
    }
  }

  ngOnDestroy(): void {
    // Clean up timeout
    if (this.copyTimeout) {
      clearTimeout(this.copyTimeout);
    }

    this.destroy$.next();
    this.destroy$.complete();
  }

  private loadBookingDetails(bookingLink: string): void {
    this.publicBookingService.getBookingByLink(bookingLink)
      .pipe(
        takeUntil(this.destroy$),
        catchError(err => {
          console.error('Error loading booking:', err);
          this.error = err.status === 404
            ? 'Booking not found'
            : 'Unable to load booking details. Please try again later.';
          return of(null);
        }),
        finalize(() => {
          this.loading = false;
        })
      )
      .subscribe(booking => {
        if (booking) {
          this.booking = booking;
          this.checkExpiration(booking);
        }
      });
  }

  private checkExpiration(booking: BookingDetailsDto): void {
    const endTime = new Date(booking.endTime);
    const now = new Date();

    if (endTime < now) {
      this.isExpired = true;

      // Calculate how long ago it expired
      const diffMs = now.getTime() - endTime.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMs / 3600000);
      const diffDays = Math.floor(diffMs / 86400000);

      if (diffDays > 0) {
        this.expiredMessage = `This booking expired ${diffDays} ${diffDays === 1 ? 'day' : 'days'} ago`;
      } else if (diffHours > 0) {
        this.expiredMessage = `This booking expired ${diffHours} ${diffHours === 1 ? 'hour' : 'hours'} ago`;
      } else {
        this.expiredMessage = `This booking expired ${diffMins} ${diffMins === 1 ? 'minute' : 'minutes'} ago`;
      }
    }
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  }

  formatTime(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      timeZoneName: 'short'
    });
  }

  getDuration(): string {
    if (!this.booking) return '';

    const start = new Date(this.booking.startTime);
    const end = new Date(this.booking.endTime);
    const durationMs = end.getTime() - start.getTime();
    const durationMins = Math.floor(durationMs / 60000);

    if (durationMins < 60) {
      return `${durationMins} min`;
    } else {
      const hours = Math.floor(durationMins / 60);
      const mins = durationMins % 60;
      return mins > 0 ? `${hours} hr ${mins} min` : `${hours} hr`;
    }
  }

  copyBookingLink(): void {
    if (this.booking?.bookingLink) {
      const fullUrl = window.location.href;
      navigator.clipboard.writeText(fullUrl).then(() => {
        // You could add a toast notification here
        console.log('Link copied to clipboard');
      }).catch(err => {
        console.error('Failed to copy link:', err);
      });
    }
  }

  addToCalendar(): void {
    if (!this.booking) return;

    const startDate = new Date(this.booking.startTime);
    const endDate = new Date(this.booking.endTime);

    // Format for Google Calendar URL
    const formatDate = (date: Date) => {
      return date.toISOString().replace(/-|:|\.\d+/g, '');
    };

    const googleCalendarUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(this.booking.meetingTitle)}&dates=${formatDate(startDate)}/${formatDate(endDate)}&details=${encodeURIComponent(this.booking.meetingDescription || '')}&location=Online&sf=true&output=xml`;

    window.open(googleCalendarUrl, '_blank');
  }

  copyIdToClipboard(): void {
    if (this.booking?.id) {
      navigator.clipboard.writeText(this.booking.id).then(() => {
        this.copySuccess = true;

        // Clear any existing timeout
        if (this.copyTimeout) {
          clearTimeout(this.copyTimeout);
        }

        // Reset after 2 seconds
        this.copyTimeout = setTimeout(() => {
          this.copySuccess = false;
        }, 2000);
      });
    }
  }

  toggleId(): void {
    this.isIdExpanded = !this.isIdExpanded;
  }
}
