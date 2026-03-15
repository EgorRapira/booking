/**
 * Date utilities for the booking engine.
 *
 * Contract:
 *  - All inputs/outputs are ISODate strings ("YYYY-MM-DD").
 *  - All display formatting uses Intl.DateTimeFormat — raw "YYYY-MM-DD" strings
 *    are NEVER rendered directly to the user (NFR-I-2).
 *  - Zero React dependencies — pure functions, safe to test in isolation.
 *
 * Covers: FR-001, FR-002, NFR-I-2
 */
import type { ISODate } from "../types";

// ─── Today ────────────────────────────────────────────────────────────────────

/** Returns today's date as an ISODate string ("YYYY-MM-DD") in local time. */
export function today(): ISODate {
  const d = new Date();
  return toISODate(d);
}

/** Converts a Date object to an ISODate string in local time. */
export function toISODate(d: Date): ISODate {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// ─── Validation ───────────────────────────────────────────────────────────────

/**
 * Returns true if checkIn is today or later (FR-001).
 * Comparison is date-only — time component is ignored.
 */
export function isValidCheckIn(checkIn: ISODate): boolean {
  return checkIn >= today();
}

/**
 * Returns true if checkOut is strictly after checkIn (FR-002).
 * String comparison works correctly for ISO dates.
 */
export function isValidCheckOut(checkIn: ISODate, checkOut: ISODate): boolean {
  return checkOut > checkIn;
}

// ─── Arithmetic ───────────────────────────────────────────────────────────────

/**
 * Counts the number of nights between two ISODate strings.
 * Returns 0 if checkOut ≤ checkIn.
 *
 * @example countNights("2026-03-10", "2026-03-13") // 3
 */
export function countNights(checkIn: ISODate, checkOut: ISODate): number {
  const inMs = new Date(checkIn).getTime();
  const outMs = new Date(checkOut).getTime();
  const diff = outMs - inMs;
  if (diff <= 0) return 0;
  return Math.round(diff / (1000 * 60 * 60 * 24));
}

/**
 * Adds N days to an ISODate string. N may be negative.
 * Uses UTC to avoid DST-related off-by-one errors.
 *
 * @example addDays("2026-03-10", 3) // "2026-03-13"
 * @example addDays("2026-03-10", -1) // "2026-03-09"
 */
export function addDays(date: ISODate, days: number): ISODate {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Returns true if `date` falls between `start` (inclusive) and `end` (exclusive).
 * Used to highlight the selected date range in the calendar.
 */
export function isBetween(
  date: ISODate,
  start: ISODate,
  end: ISODate
): boolean {
  return date >= start && date < end;
}

/**
 * Returns true if `date` is strictly before today.
 * Used to disable past dates in the date picker.
 */
export function isPast(date: ISODate): boolean {
  return date < today();
}

// ─── Display formatting ───────────────────────────────────────────────────────

/**
 * Formats an ISODate for display with full context.
 * e.g. "2026-03-10" → "Mon, 10 Mar 2026"
 *
 * Covers: NFR-I-2 — raw ISODate strings must NOT be rendered directly.
 */
export function formatDisplayDate(date: ISODate, locale = "en-GB"): string {
  // Append T00:00:00 to avoid timezone offset shifting the date
  return new Date(`${date}T00:00:00`).toLocaleDateString(locale, {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/**
 * Formats a date for short display (no year, no weekday).
 * e.g. "2026-03-10" → "10 Mar"
 */
export function formatShortDate(date: ISODate, locale = "en-GB"): string {
  return new Date(`${date}T00:00:00`).toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
  });
}

/**
 * Formats a date range as a compact string for BookingHeader.
 * Same-year: "10 Mar – 13 Mar"
 * Cross-year: "28 Dec 2026 – 2 Jan 2027"
 */
export function formatDateRange(
  checkIn: ISODate,
  checkOut: ISODate,
  locale = "en-GB"
): string {
  const inYear = checkIn.slice(0, 4);
  const outYear = checkOut.slice(0, 4);
  const sameYear = inYear === outYear;

  const inStr = new Date(`${checkIn}T00:00:00`).toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
  });
  const outStr = new Date(`${checkOut}T00:00:00`).toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
  });

  return `${inStr} – ${outStr}`;
}

/**
 * Formats an ISODateTime for display (e.g. cancellation deadline).
 * e.g. "2026-03-10T14:00:00Z" → "10 Mar 2026, 14:00"
 */
export function formatDateTime(dateTime: string, locale = "en-GB"): string {
  return new Date(dateTime).toLocaleString(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Returns the month name + year for a calendar month header.
 * e.g. toMonthLabel("2026-03-01") → "March 2026"
 */
export function toMonthLabel(date: ISODate, locale = "en-GB"): string {
  return new Date(`${date}T00:00:00`).toLocaleDateString(locale, {
    month: "long",
    year: "numeric",
  });
}

/**
 * Returns an array of ISODate strings for every day in the same month as `date`.
 * Used to render a calendar month grid.
 */
export function getDaysInMonth(date: ISODate): ISODate[] {
  const [year, month] = date.split("-").map(Number);
  const daysInMonth = new Date(year, month, 0).getDate();
  return Array.from({ length: daysInMonth }, (_, i) => {
    const day = String(i + 1).padStart(2, "0");
    return `${year}-${String(month).padStart(2, "0")}-${day}`;
  });
}

/**
 * Returns the ISO weekday index (0 = Monday … 6 = Sunday) for the first day
 * of the month containing `date`. Used to offset calendar grids.
 */
export function getMonthStartWeekday(date: ISODate): number {
  const [year, month] = date.split("-").map(Number);
  const firstDay = new Date(year, month - 1, 1);
  // getDay(): 0=Sun…6=Sat → convert to Mon=0…Sun=6
  return (firstDay.getDay() + 6) % 7;
}

/**
 * Returns the ISODate for the first day of the month following `date`.
 * Used for dual-month calendar pagination.
 */
export function nextMonth(date: ISODate): ISODate {
  const [year, month] = date.split("-").map(Number);
  const next = month === 12
    ? new Date(year + 1, 0, 1)
    : new Date(year, month, 1);
  return toISODate(next);
}

/**
 * Returns the ISODate for the first day of the month preceding `date`.
 */
export function prevMonth(date: ISODate): ISODate {
  const [year, month] = date.split("-").map(Number);
  const prev = month === 1
    ? new Date(year - 1, 11, 1)
    : new Date(year, month - 2, 1);
  return toISODate(prev);
}
