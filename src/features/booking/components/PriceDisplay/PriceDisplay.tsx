/**
 * PriceDisplay
 *
 * Formats a MinorCurrencyAmount for display using Intl.NumberFormat via
 * the price utility — ensuring division by 100 never happens outside utils/.
 *
 * Variants:
 *   compact    — integer only, used on calendar cells ("€120")
 *   per-night  — full format + "/ night" suffix, used on RoomCard price hint
 *   total      — full format + "total" suffix, used on BookingHeader
 *   (none)     — full format, no suffix, used inline in summaries
 *
 * Zero React dependencies on store — pure props.
 * Covers: NFR-I-1 (Intl.NumberFormat only), FR-035 (per-night display)
 */
import type { FC } from "react";
import { formatPrice, formatPriceCompact } from "../../utils/price";
import type { MinorCurrencyAmount, CurrencyCode } from "../../types";
import styles from "./PriceDisplay.module.scss";

export interface PriceDisplayProps {
  /** Amount in minor currency units (integer cents/pence) */
  amount: MinorCurrencyAmount;
  /** ISO 4217 currency code, e.g. "EUR" */
  currency: CurrencyCode;
  /** BCP 47 locale for number formatting; defaults to "en-GB" */
  locale?: string;
  /** Optional period label rendered after the amount */
  period?: "per-night" | "total";
  /** Use compact format (no decimals) — suitable for calendar cells */
  compact?: boolean;
  /** Additional class applied to the root span */
  className?: string;
}

const PriceDisplay: FC<PriceDisplayProps> = ({
  amount,
  currency,
  locale = "en-GB",
  period,
  compact = false,
  className,
}) => {
  const formatted = compact
    ? formatPriceCompact(amount, currency, locale)
    : formatPrice(amount, currency, locale);

  const rootClass = [styles.root, className].filter(Boolean).join(" ");

  return (
    <span className={rootClass}>
      <span className={styles.amount}>{formatted}</span>
      {period === "per-night" && (
        <span className={styles.period} aria-hidden="true">
          {" "}/ night
        </span>
      )}
      {period === "total" && (
        <span className={styles.period} aria-hidden="true">
          {" "}total
        </span>
      )}
    </span>
  );
};

export default PriceDisplay;
