import { Pipe, PipeTransform } from "@angular/core";

@Pipe({ name: "timeFormat", standalone: true })
export class TimeFormatPipe implements PipeTransform {
  transform(timeStr: string): string {
    const [hours, minutes] = timeStr.split(':').map(Number);
    const period = hours >= 12 ? 'PM' : 'AM';
    const displayHour = hours % 12 || 12;
    const displayMin = minutes.toString().padStart(2, '0');
    return `${displayHour}:${displayMin} ${period}`;
  }
}
