import { Component, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-week-view',
  standalone: true,
  imports: [CommonModule],
  template: `<div class="week-view"><h3>Week View</h3><div class="grid">Grid placeholder</div></div>`,
  styles: [`.week-view { border: 1px solid #eee; padding: 10px; }`],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class WeekViewComponent {}
