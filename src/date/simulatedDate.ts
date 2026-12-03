/**
 * Pure helpers for the (dev-only) simulated date. A simulated date is stored
 * as a civil day, "YYYY-MM-DD", and applied to the real current time so the
 * time of day stays real: we only ever move by whole days.
 */
import { HDate, months } from "@hebcal/core";

/** A local civil day, "YYYY-MM-DD" (the format of `<input type="date">`) */
export type DayKey = string;

const pad = (n: number) => String(n).padStart(2, "0");

export const toDayKey = (date: Date): DayKey =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

const DAY_KEY = /^(\d{4})-(\d{2})-(\d{2})$/;

/** [year, monthIndex, day], or null if `key` isn't a valid day */
function parseDayKey(key: string): [number, number, number] | null {
  const match = DAY_KEY.exec(key);
  if (!match) return null;
  const [y, m, d] = [+match[1], +match[2] - 1, +match[3]];
  const check = new Date(y, m, d, 12);
  return check.getFullYear() === y && check.getMonth() === m && check.getDate() === d
    ? [y, m, d]
    : null;
}

export const isDayKey = (key: unknown): key is DayKey =>
  typeof key === "string" && parseDayKey(key) !== null;

/**
 * `real`, moved to the civil day `day` at the same local time of day.
 * (Uses calendar arithmetic, so a DST change in between doesn't shift the hour.)
 */
export function onDay(real: Date, day: DayKey): Date {
  const parsed = parseDayKey(day);
  if (!parsed) return new Date(real);
  const moved = new Date(real);
  moved.setFullYear(...parsed);
  return moved;
}

/** The civil day `n` days after `day` (n may be negative) */
export function addDays(day: DayKey, n: number): DayKey {
  const parsed = parseDayKey(day);
  if (!parsed) return day;
  const [y, m, d] = parsed;
  return toDayKey(new Date(y, m, d + n, 12));
}

/**
 * The civil day whose evening is the first night of Chanukah (24 Kislev) in
 * Gregorian `year`. Kislev always falls in Nov/Dec, in Hebrew year year+3761.
 */
export function firstNightOfChanukah(year: number): DayKey {
  return toDayKey(new HDate(24, months.KISLEV, year + 3761).greg());
}
