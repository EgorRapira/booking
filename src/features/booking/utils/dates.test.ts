/**
 * Unit tests for utils/dates.ts
 *
 * Covers: today, toISODate, isValidCheckIn, isValidCheckOut, countNights,
 *         addDays, isBetween, isPast, formatDisplayDate, formatShortDate,
 *         formatDateRange, formatDateTime, toMonthLabel, getDaysInMonth,
 *         getMonthStartWeekday, nextMonth, prevMonth
 */
import { describe, it, expect } from "vitest";
import {
  today,
  toISODate,
  isValidCheckIn,
  isValidCheckOut,
  countNights,
  addDays,
  isBetween,
  isPast,
  formatDisplayDate,
  formatShortDate,
  formatDateRange,
  formatDateTime,
  toMonthLabel,
  getDaysInMonth,
  getMonthStartWeekday,
  nextMonth,
  prevMonth,
} from "./dates";

// ── today ─────────────────────────────────────────────────────────────────────

describe("today", () => {
  it("returns a string in YYYY-MM-DD format", () => {
    expect(today()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("is never in the past", () => {
    // today() must equal the current local date
    const result = today();
    const now = new Date();
    const local = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    expect(result).toBe(local);
  });
});

// ── toISODate ─────────────────────────────────────────────────────────────────

describe("toISODate", () => {
  it("converts a Date to YYYY-MM-DD using local time", () => {
    // Construct in local time to avoid UTC offset surprises
    const d = new Date(2026, 2, 10); // March 10, 2026 local midnight
    expect(toISODate(d)).toBe("2026-03-10");
  });

  it("zero-pads month and day", () => {
    const d = new Date(2026, 0, 5); // January 5, 2026
    expect(toISODate(d)).toBe("2026-01-05");
  });
});

// ── isValidCheckIn ────────────────────────────────────────────────────────────

describe("isValidCheckIn", () => {
  it("accepts today's date", () => {
    expect(isValidCheckIn(today())).toBe(true);
  });

  it("accepts a future date", () => {
    expect(isValidCheckIn("2099-12-31")).toBe(true);
  });

  it("rejects a past date", () => {
    expect(isValidCheckIn("2020-01-01")).toBe(false);
  });
});

// ── isValidCheckOut ───────────────────────────────────────────────────────────

describe("isValidCheckOut", () => {
  it("accepts checkOut strictly after checkIn", () => {
    expect(isValidCheckOut("2026-03-10", "2026-03-13")).toBe(true);
  });

  it("rejects checkOut equal to checkIn", () => {
    expect(isValidCheckOut("2026-03-10", "2026-03-10")).toBe(false);
  });

  it("rejects checkOut before checkIn", () => {
    expect(isValidCheckOut("2026-03-13", "2026-03-10")).toBe(false);
  });
});

// ── countNights ───────────────────────────────────────────────────────────────

describe("countNights", () => {
  it("returns correct night count for a typical stay", () => {
    expect(countNights("2026-03-10", "2026-03-13")).toBe(3);
  });

  it("returns 1 for a single-night stay", () => {
    expect(countNights("2026-06-15", "2026-06-16")).toBe(1);
  });

  it("returns 0 when dates are equal", () => {
    expect(countNights("2026-03-10", "2026-03-10")).toBe(0);
  });

  it("returns 0 when checkOut is before checkIn", () => {
    expect(countNights("2026-03-13", "2026-03-10")).toBe(0);
  });

  it("handles month boundaries correctly", () => {
    expect(countNights("2026-01-30", "2026-02-02")).toBe(3);
  });
});

// ── addDays ───────────────────────────────────────────────────────────────────

describe("addDays", () => {
  it("adds positive days", () => {
    expect(addDays("2026-03-10", 3)).toBe("2026-03-13");
  });

  it("adds zero days (identity)", () => {
    expect(addDays("2026-03-10", 0)).toBe("2026-03-10");
  });

  it("subtracts days with negative argument", () => {
    expect(addDays("2026-03-10", -3)).toBe("2026-03-07");
  });

  it("crosses month boundaries forward", () => {
    expect(addDays("2026-01-30", 5)).toBe("2026-02-04");
  });

  it("crosses month boundaries backward", () => {
    expect(addDays("2026-03-02", -3)).toBe("2026-02-27");
  });

  it("crosses year boundaries", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
  });
});

// ── isBetween ─────────────────────────────────────────────────────────────────

describe("isBetween", () => {
  it("returns true for a date inside the range", () => {
    expect(isBetween("2026-03-11", "2026-03-10", "2026-03-13")).toBe(true);
  });

  it("returns true for date equal to start (inclusive)", () => {
    expect(isBetween("2026-03-10", "2026-03-10", "2026-03-13")).toBe(true);
  });

  it("returns false for date equal to end (exclusive)", () => {
    expect(isBetween("2026-03-13", "2026-03-10", "2026-03-13")).toBe(false);
  });

  it("returns false for date before range", () => {
    expect(isBetween("2026-03-09", "2026-03-10", "2026-03-13")).toBe(false);
  });

  it("returns false for date after range", () => {
    expect(isBetween("2026-03-14", "2026-03-10", "2026-03-13")).toBe(false);
  });
});

// ── isPast ────────────────────────────────────────────────────────────────────

describe("isPast", () => {
  it("returns false for today", () => {
    expect(isPast(today())).toBe(false);
  });

  it("returns false for a future date", () => {
    expect(isPast("2099-01-01")).toBe(false);
  });

  it("returns true for a past date", () => {
    expect(isPast("2020-01-01")).toBe(true);
  });
});

// ── formatDisplayDate ─────────────────────────────────────────────────────────

describe("formatDisplayDate", () => {
  it("does not throw for a valid date", () => {
    expect(() => formatDisplayDate("2026-03-10", "en-GB")).not.toThrow();
  });

  it("contains the year", () => {
    expect(formatDisplayDate("2026-03-10", "en-GB")).toContain("2026");
  });

  it("contains the day number", () => {
    expect(formatDisplayDate("2026-03-10", "en-GB")).toContain("10");
  });

  it("does not render the raw ISO string (NFR-I-2)", () => {
    const result = formatDisplayDate("2026-03-10", "en-GB");
    expect(result).not.toContain("2026-03-10");
  });

  it("parses as local time — day is never shifted by UTC offset", () => {
    // The T00:00:00 guard in the implementation means the displayed day must
    // match the ISO day regardless of timezone.
    // In any timezone west of UTC (e.g. UTC-5), new Date("2026-03-10") would
    // be March 9 locally — the implementation guards against this.
    const result = formatDisplayDate("2026-06-15", "en-GB");
    expect(result).toContain("15"); // must show 15, not 14
  });
});

// ── formatShortDate ───────────────────────────────────────────────────────────

describe("formatShortDate", () => {
  it("does not throw", () => {
    expect(() => formatShortDate("2026-03-10", "en-GB")).not.toThrow();
  });

  it("contains the day number", () => {
    expect(formatShortDate("2026-03-10", "en-GB")).toContain("10");
  });

  it("does not include the year", () => {
    expect(formatShortDate("2026-03-10", "en-GB")).not.toContain("2026");
  });
});

// ── formatDateRange ───────────────────────────────────────────────────────────

describe("formatDateRange", () => {
  it("formats same-year range without repeating year on start", () => {
    const result = formatDateRange("2026-03-10", "2026-03-13", "en-GB");
    // Should contain separator
    expect(result).toContain("–");
    // Should NOT include year twice (same-year: year omitted from start date)
    const yearMatches = result.match(/2026/g) ?? [];
    expect(yearMatches.length).toBeLessThanOrEqual(1);
  });

  it("formats cross-year range with year on both sides", () => {
    const result = formatDateRange("2026-12-28", "2027-01-02", "en-GB");
    expect(result).toContain("2026");
    expect(result).toContain("2027");
  });

  it("does not render raw ISO strings", () => {
    const result = formatDateRange("2026-03-10", "2026-03-13", "en-GB");
    expect(result).not.toContain("2026-03-10");
    expect(result).not.toContain("2026-03-13");
  });
});

// ── formatDateTime ────────────────────────────────────────────────────────────

describe("formatDateTime", () => {
  it("does not throw for a valid ISO datetime", () => {
    expect(() => formatDateTime("2026-03-10T14:00:00Z", "en-GB")).not.toThrow();
  });

  it("contains the year", () => {
    expect(formatDateTime("2026-03-10T14:00:00Z", "en-GB")).toContain("2026");
  });
});

// ── toMonthLabel ──────────────────────────────────────────────────────────────

describe("toMonthLabel", () => {
  it("returns month name and year for en-GB", () => {
    const result = toMonthLabel("2026-03-01", "en-GB");
    expect(result).toContain("2026");
    expect(result.toLowerCase()).toContain("march");
  });

  it("handles December correctly", () => {
    const result = toMonthLabel("2026-12-01", "en-GB");
    expect(result.toLowerCase()).toContain("december");
  });
});

// ── getDaysInMonth ────────────────────────────────────────────────────────────

describe("getDaysInMonth", () => {
  it("returns 31 items for March", () => {
    expect(getDaysInMonth("2026-03-01")).toHaveLength(31);
  });

  it("returns 28 items for February in a non-leap year", () => {
    expect(getDaysInMonth("2026-02-01")).toHaveLength(28);
  });

  it("returns 29 items for February in a leap year", () => {
    expect(getDaysInMonth("2024-02-01")).toHaveLength(29);
  });

  it("returns items as YYYY-MM-DD strings", () => {
    const days = getDaysInMonth("2026-03-01");
    expect(days[0]).toBe("2026-03-01");
    expect(days[30]).toBe("2026-03-31");
  });

  it("returns 30 items for April", () => {
    expect(getDaysInMonth("2026-04-01")).toHaveLength(30);
  });
});

// ── getMonthStartWeekday ──────────────────────────────────────────────────────

describe("getMonthStartWeekday", () => {
  it("returns a value in 0–6 (Mon=0 … Sun=6)", () => {
    const result = getMonthStartWeekday("2026-03-01");
    expect(result).toBeGreaterThanOrEqual(0);
    expect(result).toBeLessThanOrEqual(6);
  });

  it("returns 6 (Sunday) for March 2026 (starts on Sunday)", () => {
    // March 1, 2026 = Sunday → getDay()=0 → (0+6)%7 = 6
    expect(getMonthStartWeekday("2026-03-01")).toBe(6);
  });

  it("returns 0 (Monday) for June 2026 (starts on Monday)", () => {
    // June 1, 2026 = Monday → getDay()=1 → (1+6)%7 = 0
    expect(getMonthStartWeekday("2026-06-01")).toBe(0);
  });
});

// ── nextMonth ─────────────────────────────────────────────────────────────────

describe("nextMonth", () => {
  it("advances to the next month", () => {
    expect(nextMonth("2026-03-15")).toBe("2026-04-01");
  });

  it("wraps December to January of the next year", () => {
    expect(nextMonth("2026-12-15")).toBe("2027-01-01");
  });

  it("result is always the 1st of the month", () => {
    const result = nextMonth("2026-06-20");
    expect(result.endsWith("-01")).toBe(true);
  });
});

// ── prevMonth ─────────────────────────────────────────────────────────────────

describe("prevMonth", () => {
  it("goes back to the previous month", () => {
    expect(prevMonth("2026-03-15")).toBe("2026-02-01");
  });

  it("wraps January to December of the previous year", () => {
    expect(prevMonth("2026-01-15")).toBe("2025-12-01");
  });

  it("result is always the 1st of the month", () => {
    const result = prevMonth("2026-06-20");
    expect(result.endsWith("-01")).toBe(true);
  });
});
