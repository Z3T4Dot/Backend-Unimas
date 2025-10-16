// src/utils/timeHelpers.ts
import { parse, addMinutes, format, isAfter, isBefore, isEqual } from 'date-fns';

export class TimeHelpers {
  /**
   * Convert HH:mm string to minutes since midnight
   */
  static timeToMinutes(time: string): number {
    const [hours, minutes] = time.split(':').map(Number);
    return hours * 60 + minutes;
  }

  /**
   * Convert minutes since midnight to HH:mm string
   */
  static minutesToTime(minutes: number): string {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
  }

  /**
   * Calculate end time given start time and duration
   */
  static calculateEndTime(startTime: string, durationMinutes: number): string {
    const startMinutes = this.timeToMinutes(startTime);
    const endMinutes = startMinutes + durationMinutes;
    return this.minutesToTime(endMinutes);
  }

  /**
   * Check if two time ranges overlap
   */
  static timesOverlap(
    start1: string,
    end1: string,
    start2: string,
    end2: string
  ): boolean {
    const start1Min = this.timeToMinutes(start1);
    const end1Min = this.timeToMinutes(end1);
    const start2Min = this.timeToMinutes(start2);
    const end2Min = this.timeToMinutes(end2);

    return start1Min < end2Min && end1Min > start2Min;
  }

  /**
   * Check if a time range is within another time range
   */
  static isTimeWithinRange(
    checkStart: string,
    checkEnd: string,
    rangeStart: string,
    rangeEnd: string
  ): boolean {
    const checkStartMin = this.timeToMinutes(checkStart);
    const checkEndMin = this.timeToMinutes(checkEnd);
    const rangeStartMin = this.timeToMinutes(rangeStart);
    const rangeEndMin = this.timeToMinutes(rangeEnd);

    return checkStartMin >= rangeStartMin && checkEndMin <= rangeEndMin;
  }

  /**
   * Get day of week from date (0 = Sunday, 6 = Saturday)
   */
  static getDayOfWeek(date: Date): number {
    return date.getDay();
  }

  /**
   * Format date to YYYY-MM-DD
   */
  static formatDate(date: Date): string {
    return format(date, 'yyyy-MM-dd');
  }

  /**
   * Parse date string YYYY-MM-DD
   */
  static parseDate(dateString: string): Date {
    return parse(dateString, 'yyyy-MM-dd', new Date());
  }

  /**
   * Generate available time slots from a work schedule
   * Given start and end times, split into slots of given duration
   */
  static generateTimeSlots(
    startTime: string,
    endTime: string,
    slotDurationMinutes: number
  ): { start_time: string; end_time: string }[] {
    const slots: { start_time: string; end_time: string }[] = [];
    const startMinutes = this.timeToMinutes(startTime);
    const endMinutes = this.timeToMinutes(endTime);

    let currentMinutes = startMinutes;
    while (currentMinutes + slotDurationMinutes <= endMinutes) {
      const slotStart = this.minutesToTime(currentMinutes);
      const slotEnd = this.minutesToTime(currentMinutes + slotDurationMinutes);
      slots.push({ start_time: slotStart, end_time: slotEnd });
      currentMinutes += slotDurationMinutes;
    }

    return slots;
  }
}
