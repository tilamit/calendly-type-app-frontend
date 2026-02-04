import { Component, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-month-view',
  standalone: true,
  imports: [CommonModule],
  template: `<div class="month-view"><h3>Month View</h3><div class="grid">Grid placeholder</div></div>`,
  styles: [`.month-view { border: 1px solid #eee; padding: 10px; }`],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class MonthViewComponent {}
