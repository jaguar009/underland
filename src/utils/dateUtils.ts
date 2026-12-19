import { ISODate } from '../types/cycle';

/**
 * Pure local-calendar date utilities (YYYY-MM-DD).
 * Never relies on `new Date('YYYY-MM-DD')` UTC parsing which shifts dates across timezones.
 */

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export function toISODate(date: Date): ISODate {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function getTodayISO(): ISODate {
  return toISODate(new Date());
}

export function parseISODate(iso: ISODate): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

/** Convert YYYY-MM-DD to local integer day index (noon UTC of that exact calendar day) */
export function isoToDayNumber(iso: ISODate): number {
  const [y, m, d] = iso.split('-').map(Number);
  return Math.floor(Date.UTC(y, (m || 1) - 1, d || 1) / 86_400_000);
}

export function dayNumberToISO(dayNum: number): ISODate {
  const dt = new Date(dayNum * 86_400_000);
  return `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
}

/** Positive if b is after a */
export function diffDays(a: ISODate, b: ISODate): number {
  return isoToDayNumber(b) - isoToDayNumber(a);
}

export function addDays(iso: ISODate, days: number): ISODate {
  return dayNumberToISO(isoToDayNumber(iso) + days);
}

export function compareISO(a: ISODate, b: ISODate): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

export function isBetweenISO(target: ISODate, start: ISODate, end: ISODate): boolean {
  return target >= start && target <= end;
}

const MONTHS_SHORT = [
  'ene', 'feb', 'mar', 'abr', 'may', 'jun',
  'jul', 'ago', 'sep', 'oct', 'nov', 'dic',
];

const MONTHS_FULL = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

const WEEKDAYS_SHORT = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const WEEKDAYS_FULL = [
  'Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado',
];

export function formatShortDate(iso: ISODate): string {
  const [, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS_SHORT[(m || 1) - 1]}`;
}

export function formatFullDate(iso: ISODate): string {
  const dt = parseISODate(iso);
  const wd = WEEKDAYS_FULL[dt.getDay()];
  return `${wd}, ${dt.getDate()} de ${MONTHS_FULL[dt.getMonth()].toLowerCase()}`;
}

export function formatMonthYear(year: number, monthIndex0: number): string {
  return `${MONTHS_FULL[monthIndex0]} ${year}`;
}

export function formatDateRange(start: ISODate, end: ISODate): string {
  const [y1, m1, d1] = start.split('-').map(Number);
  const [y2, m2, d2] = end.split('-').map(Number);
  if (start === end) return formatShortDate(start);
  if (y1 === y2 && m1 === m2) {
    return `${d1} – ${d2} ${MONTHS_SHORT[m1 - 1]}`;
  }
  return `${d1} ${MONTHS_SHORT[m1 - 1]} – ${d2} ${MONTHS_SHORT[m2 - 1]}`;
}

export function getMonthGrid(year: number, monthIndex0: number): Array<{ date: ISODate; inCurrentMonth: boolean }> {
  const firstOfMonth = new Date(year, monthIndex0, 1, 12, 0, 0);
  // Monday = 0 ... Sunday = 6
  const startDow = (firstOfMonth.getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthIndex0 + 1, 0, 12, 0, 0).getDate();

  const cells: Array<{ date: ISODate; inCurrentMonth: boolean }> = [];

  // Leading days from previous month
  for (let i = startDow - 1; i >= 0; i--) {
    const dt = new Date(year, monthIndex0, -i, 12, 0, 0);
    cells.push({ date: toISODate(dt), inCurrentMonth: false });
  }

  // Days in current month
  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(year, monthIndex0, d, 12, 0, 0);
    cells.push({ date: toISODate(dt), inCurrentMonth: true });
  }

  // Trailing days to complete 5 or 6 weeks cleanly
  while (cells.length % 7 !== 0) {
    const nextIdx = cells.length - startDow - daysInMonth + 1;
    const dt = new Date(year, monthIndex0 + 1, nextIdx, 12, 0, 0);
    cells.push({ date: toISODate(dt), inCurrentMonth: false });
  }

  return cells;
}

export { WEEKDAYS_SHORT, MONTHS_SHORT, MONTHS_FULL };
