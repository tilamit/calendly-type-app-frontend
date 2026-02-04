import { Component, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-day-view',
  standalone: true,
  imports: [CommonModule],
  template: `<div class="day-view"><h3>Day View</h3><div class="grid">Grid placeholder</div></div>`,
  styles: [`.day-view { border: 1px solid #eee; padding: 10px; }`],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DayViewComponent {}
