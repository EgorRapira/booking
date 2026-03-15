/**
 * RateComparison
 *
 * Side-by-side comparison table for multiple rates on the same room.
 * Columns: Rate name · Cancellation · Inclusions · Total price · Select CTA.
 *
 * Selected row is visually highlighted. Screen readers receive the
 * selected state via SelectRateButton's aria-pressed.
 *
 * The outer div is scrollable on narrow viewports so the table never
 * overflows the layout.
 *
 * Covers: FR-024 (rate comparison view)
 */
import type { FC } from "react";
import type { RoomRate } from "../../types";
import CancellationBadge from "../CancellationBadge";
import PriceDisplay      from "../PriceDisplay";
import SelectRateButton  from "../SelectRateButton";
import styles from "./RateComparison.module.scss";

export interface RateComparisonProps {
  rates: RoomRate[];
  nights: number;
  /** id of the currently-selected rate, or null */
  selectedRateId: string | null;
  onSelect: (rate: RoomRate) => void;
  className?: string;
}

const RateComparison: FC<RateComparisonProps> = ({
  rates,
  nights,
  selectedRateId,
  onSelect,
  className,
}) => {
  void nights; // available for future per-night column

  return (
    <div
      className={[styles.root, className].filter(Boolean).join(" ")}
      role="region"
      aria-label="Rate comparison table"
    >
      <table className={styles.table}>
        <thead>
          <tr>
            <th scope="col" className={styles.thRate}>Rate</th>
            <th scope="col" className={styles.thCancel}>Cancellation</th>
            <th scope="col" className={styles.thInclusions}>Inclusions</th>
            <th scope="col" className={styles.thPrice}>Total</th>
            <th scope="col" className={styles.thAction}>
              <span className={styles.srOnly}>Select</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rates.map((rate) => {
            const isSelected = rate.id === selectedRateId;
            return (
              <tr
                key={rate.id}
                className={[
                  styles.row,
                  isSelected ? styles["row--selected"] : null,
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                {/* Rate name + description */}
                <td className={styles.tdRate}>
                  <span className={styles.rateName}>{rate.name}</span>
                  {rate.isFeatured && (
                    <span className={styles.featuredChip} aria-label="Best value">
                      Best value
                    </span>
                  )}
                </td>

                {/* Cancellation badge */}
                <td className={styles.tdCancel}>
                  <CancellationBadge
                    policyType={rate.cancellationPolicy.policyType}
                  />
                  <span className={styles.cancelSummary}>
                    {rate.cancellationPolicy.summary}
                  </span>
                </td>

                {/* Inclusions */}
                <td className={styles.tdInclusions}>
                  {rate.inclusions.length > 0
                    ? rate.inclusions.map((inc) => inc.label).join(", ")
                    : <span className={styles.none}>—</span>}
                </td>

                {/* Total price */}
                <td className={styles.tdPrice}>
                  <PriceDisplay
                    amount={rate.totalPrice}
                    currency={rate.currency}
                    period="total"
                    className={styles.totalPrice}
                  />
                  {!rate.taxesIncluded && (
                    <span className={styles.taxNote}>excl. taxes</span>
                  )}
                </td>

                {/* Select CTA */}
                <td className={styles.tdAction}>
                  <SelectRateButton
                    onSelect={() => onSelect(rate)}
                    isSelected={isSelected}
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default RateComparison;
