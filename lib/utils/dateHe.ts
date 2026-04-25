import { format, startOfWeek, endOfWeek, eachDayOfInterval, addDays, parseISO, isToday, isSameDay } from 'date-fns';
import { he } from 'date-fns/locale';

export const DAY_LABELS_SHORT = ['א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ש'];
export const DAY_LABELS_FULL = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];

/** Format a date for display (e.g. "ב׳ 25 אפריל") */
export function formatDateHe(date: Date | string): string {
  const d = typeof date === 'string' ? parseISO(date) : date;
  return format(d, 'EEEE, d בMMMM yyyy', { locale: he });
}

/** Short date format: "25/04" */
export function formatShortDateHe(date: Date | string): string {
  const d = typeof date === 'string' ? parseISO(date) : date;
  return format(d, 'dd/MM', { locale: he });
}

/** Format time from "HH:mm:ss" or "HH:mm" → "HH:mm" */
export function formatTime(time: string): string {
  return time.slice(0, 5);
}

/** ISO date string from a Date object */
export function toISODateStr(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

/** Get the current week (Sun–Sat) dates */
export function getCurrentWeekDays(referenceDate: Date = new Date()): Date[] {
  const start = startOfWeek(referenceDate, { weekStartsOn: 0 }); // 0 = Sunday
  const end = endOfWeek(referenceDate, { weekStartsOn: 0 });
  return eachDayOfInterval({ start, end });
}

/** Day-of-week index (0=Sun, 6=Sat) for JS Date */
export function getDayIndex(date: Date): number {
  return date.getDay();
}

/** Hebrew day label for a Date */
export function getDayLabelShort(date: Date): string {
  return DAY_LABELS_SHORT[date.getDay()];
}

/** Full Hebrew day label for a Date */
export function getDayLabelFull(date: Date): string {
  return DAY_LABELS_FULL[date.getDay()];
}

/** True if an active_days[7] boolean array is active on this date */
export function isTaskActiveOnDate(activeDays: boolean[], date: Date): boolean {
  return activeDays[getDayIndex(date)] === true;
}

export { isToday, isSameDay, addDays, parseISO, format };
