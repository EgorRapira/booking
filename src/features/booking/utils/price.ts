/**
 * Price formatting utilities.
 *
 * Contract:
 *  - All inputs are MinorCurrencyAmount (integer cents/pence).
 *  - Division by 100 happens ONLY inside this module — never elsewhere.
 *  - Zero React dependencies — pure functions, safe to test in isolation.
 *
 * Covers: NFR-I-1
 */
import type { MinorCurrencyAmount, CurrencyCode, SelectedExtra } from "../types";

// ─── Formatting ───────────────────────────────────────────────────────────────

/**
 * Formats a minor currency amount as a localised currency string.
 *
 * @example
 *   formatPrice(12000, "EUR", "en-DE") // "120 €"
 *   formatPrice(12050, "GBP", "en-GB") // "£120.50"
 *   formatPrice(12000, "EUR", "en-GB") // "€120"
 */
export function formatPrice(
  amount: MinorCurrencyAmount,
  currency: CurrencyCode,
  locale = "en-GB"
): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount / 100);
}

/**
 * Formats a price as a compact integer string without decimal places.
 * Useful for calendar cell price hints ("from €120").
 *
 * @example formatPriceCompact(12099, "EUR", "en-GB") // "€120"
 */
export function formatPriceCompact(
  amount: MinorCurrencyAmount,
  currency: CurrencyCode,
  locale = "en-GB"
): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount / 100);
}

// ─── Arithmetic ───────────────────────────────────────────────────────────────

/**
 * Returns the average per-night price for a total amount over N nights.
 * Rounds to nearest integer minor unit.
 *
 * @example perNightPrice(36000, 3) // 12000
 */
export function perNightPrice(
  totalPrice: MinorCurrencyAmount,
  nights: number
): MinorCurrencyAmount {
  if (nights <= 0) return 0;
  return Math.round(totalPrice / nights);
}

/**
 * Sums the booking-context total across all selected extras, accounting for quantity.
 * Uses `extra.pricing.totalForBooking` (pre-calculated server-side) — never recalculates
 * per-person-per-night on the client.
 */
export function extrasTotal(selectedExtras: SelectedExtra[]): MinorCurrencyAmount {
  return selectedExtras.reduce(
    (acc, { extra, quantity }) => acc + extra.pricing.totalForBooking * quantity,
    0
  );
}

/**
 * Grand total = rate total + extras total.
 * Safe to call with an empty extras array.
 */
export function grandTotal(
  rateTotal: MinorCurrencyAmount,
  selectedExtras: SelectedExtra[]
): MinorCurrencyAmount {
  return rateTotal + extrasTotal(selectedExtras);
}

/**
 * Calculates the total from a price breakdown array.
 * Used to verify the sum on the summary page.
 */
export function sumBreakdown(
  lines: Array<{ amount: MinorCurrencyAmount }>
): MinorCurrencyAmount {
  return lines.reduce((acc, line) => acc + line.amount, 0);
}
