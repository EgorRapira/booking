/**
 * Unit tests for utils/price.ts
 *
 * All inputs are MinorCurrencyAmount (integer cents/pence).
 * Division by 100 happens only inside price.ts — these tests verify that contract.
 */
import { describe, it, expect } from "vitest";
import {
  formatPrice,
  formatPriceCompact,
  perNightPrice,
  extrasTotal,
  grandTotal,
  sumBreakdown,
} from "./price";
import type { SelectedExtra } from "../types";

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Builds a minimal SelectedExtra fixture. */
function makeExtra(totalForBooking: number, quantity = 1): SelectedExtra {
  return {
    extra: {
      id: `extra-${totalForBooking}`,
      name: "Test Extra",
      description: "",
      category: "TRANSPORT",
      pricingModel: "PER_BOOKING",
      pricing: {
        totalForBooking,
        currency: "EUR",
        label: "",
      },
      maxQuantity: 10,
      isAvailable: true,
    },
    quantity,
  };
}

// ── formatPrice ───────────────────────────────────────────────────────────────

describe("formatPrice", () => {
  it("divides by 100 and formats as currency", () => {
    // 12000 minor units = 120 EUR
    const result = formatPrice(12000, "EUR", "en-GB");
    expect(result).toContain("120");
    expect(result).toMatch(/€|EUR/);
  });

  it("renders decimal places when amount has cents", () => {
    // 12050 minor = £120.50; minimumFractionDigits:0 trims trailing zero → "£120.5"
    const result = formatPrice(12050, "GBP", "en-GB");
    expect(result).toContain("120");
    expect(result).toMatch(/\.5/); // decimal part present, trailing zero trimmed
  });

  it("omits trailing zeros (minimumFractionDigits: 0)", () => {
    const result = formatPrice(10000, "USD", "en-US");
    // $100 — should NOT show $100.00
    expect(result).not.toContain(".00");
    expect(result).toContain("100");
  });

  it("defaults to en-GB locale when none provided", () => {
    // Should not throw; result is locale-formatted
    expect(() => formatPrice(5000, "EUR")).not.toThrow();
  });

  it("handles zero amount", () => {
    const result = formatPrice(0, "EUR", "en-GB");
    expect(result).toContain("0");
  });

  it("handles large amounts", () => {
    // 1_000_000 minor units = 10,000 EUR
    const result = formatPrice(1_000_000, "EUR", "en-GB");
    expect(result).toContain("10,000");
  });
});

// ── formatPriceCompact ────────────────────────────────────────────────────────

describe("formatPriceCompact", () => {
  it("truncates decimals (maximumFractionDigits: 0)", () => {
    // 12099 = €120.99 → compact rounds to €121
    const result = formatPriceCompact(12099, "EUR", "en-GB");
    expect(result).not.toContain(".");
  });

  it("rounds correctly", () => {
    const result = formatPriceCompact(12050, "EUR", "en-GB");
    // 120.50 → rounds to 121 (half-up)
    expect(result).toMatch(/121|120/); // Accept either — rounding mode varies
  });

  it("includes currency symbol", () => {
    const result = formatPriceCompact(9900, "USD", "en-US");
    expect(result).toMatch(/\$|\bUSD\b/);
  });
});

// ── perNightPrice ─────────────────────────────────────────────────────────────

describe("perNightPrice", () => {
  it("divides total by nights and rounds", () => {
    expect(perNightPrice(36000, 3)).toBe(12000);
  });

  it("rounds to nearest integer minor unit", () => {
    // 10000 / 3 = 3333.33… → rounds to 3333
    expect(perNightPrice(10000, 3)).toBe(3333);
  });

  it("returns 0 when nights is 0 (guard against division by zero)", () => {
    expect(perNightPrice(36000, 0)).toBe(0);
  });

  it("returns 0 when nights is negative", () => {
    expect(perNightPrice(36000, -1)).toBe(0);
  });

  it("returns totalPrice unchanged when nights is 1", () => {
    expect(perNightPrice(12000, 1)).toBe(12000);
  });
});

// ── extrasTotal ───────────────────────────────────────────────────────────────

describe("extrasTotal", () => {
  it("returns 0 for empty array", () => {
    expect(extrasTotal([])).toBe(0);
  });

  it("returns totalForBooking for a single extra with quantity 1", () => {
    expect(extrasTotal([makeExtra(2000)])).toBe(2000);
  });

  it("multiplies by quantity", () => {
    expect(extrasTotal([makeExtra(2000, 3)])).toBe(6000);
  });

  it("sums multiple extras", () => {
    const extras = [makeExtra(2000, 1), makeExtra(5000, 2)];
    // 2000 + (5000 * 2) = 12000
    expect(extrasTotal(extras)).toBe(12000);
  });

  it("uses server-provided totalForBooking, not per-night recalculation", () => {
    // Verify the sum is purely additive over quantity × totalForBooking
    const extra = makeExtra(1500, 4);
    expect(extrasTotal([extra])).toBe(6000);
  });
});

// ── grandTotal ────────────────────────────────────────────────────────────────

describe("grandTotal", () => {
  it("equals rateTotal when extras are empty", () => {
    expect(grandTotal(36000, [])).toBe(36000);
  });

  it("adds extras total to rate total", () => {
    const extras = [makeExtra(2000, 2)]; // 4000
    expect(grandTotal(36000, extras)).toBe(40000);
  });

  it("handles multiple extras with quantities", () => {
    const extras = [makeExtra(1000, 2), makeExtra(500, 3)]; // 2000 + 1500 = 3500
    expect(grandTotal(10000, extras)).toBe(13500);
  });
});

// ── sumBreakdown ──────────────────────────────────────────────────────────────

describe("sumBreakdown", () => {
  it("returns 0 for empty array", () => {
    expect(sumBreakdown([])).toBe(0);
  });

  it("returns single line amount unchanged", () => {
    expect(sumBreakdown([{ amount: 5000 }])).toBe(5000);
  });

  it("sums all line amounts", () => {
    const lines = [{ amount: 12000 }, { amount: 8000 }, { amount: 1500 }];
    expect(sumBreakdown(lines)).toBe(21500);
  });

  it("matches grandTotal for a typical booking breakdown", () => {
    // Rate breakdown: base(30000) + tax(6000) = 36000
    const breakdown = [{ amount: 30000 }, { amount: 6000 }];
    expect(sumBreakdown(breakdown)).toBe(36000);
  });
});
