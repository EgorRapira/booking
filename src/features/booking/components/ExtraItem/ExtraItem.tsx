/**
 * ExtraItem
 *
 * Renders a single extra in the ExtrasStep.
 *
 * - Non-quantifiable extras (isQuantifiable = false): checkbox toggle pattern.
 * - Quantifiable extras (isQuantifiable = true): stepper from 0 to maxQuantity.
 * - Shows unit price basis label and the booking-context total from the API.
 *
 * Covers: FR-032 (extra toggle), FR-033 (quantity stepper), FR-034 (price display)
 */
import type { FC } from "react";
import type { Extra } from "../../types";
import PriceDisplay from "../PriceDisplay";
import styles from "./ExtraItem.module.scss";

export interface ExtraItemProps {
  extra: Extra;
  /** Number of nights in the booking context (for label only, not recalculation) */
  nights: number;
  /** Current selected quantity; 0 = not selected */
  selectedQuantity: number;
  /** Called with 0 to deselect, or ≥1 to select/update quantity */
  onToggle: (quantity: number) => void;
}

const BASIS_LABEL: Record<string, string> = {
  PER_STAY:             "per stay",
  PER_NIGHT:            "per night",
  PER_PERSON:           "per person",
  PER_PERSON_PER_NIGHT: "per person / night",
};

const ExtraItem: FC<ExtraItemProps> = ({
  extra,
  nights,
  selectedQuantity,
  onToggle,
}) => {
  const isSelected = selectedQuantity > 0;
  const basisLabel = BASIS_LABEL[extra.pricing.basis] ?? extra.pricing.basis;
  const maxQty = extra.maxQuantity ?? 10;
  const checkboxId = `extra-${extra.id}`;

  const handleDecrement = () => {
    onToggle(Math.max(0, selectedQuantity - 1));
  };

  const handleIncrement = () => {
    onToggle(Math.min(maxQty, selectedQuantity + 1));
  };

  return (
    <div
      className={[styles.root, isSelected ? styles["root--selected"] : null]
        .filter(Boolean)
        .join(" ")}
    >
      <div className={styles.body}>
        {/* Title row */}
        <div className={styles.titleRow}>
          <span className={styles.name}>{extra.name}</span>
          <div className={styles.pricing}>
            <PriceDisplay
              amount={extra.pricing.totalForBooking}
              currency={extra.pricing.currency}
              className={styles.total}
            />
            <span className={styles.basis} aria-hidden="true">
              {basisLabel}
            </span>
          </div>
        </div>

        {/* Description */}
        {extra.description && (
          <p className={styles.description}>{extra.description}</p>
        )}

        {/* Per-night breakdown hint */}
        {(extra.pricing.basis === "PER_NIGHT" ||
          extra.pricing.basis === "PER_PERSON_PER_NIGHT") &&
          nights > 1 && (
            <p className={styles.nightsNote} aria-label={`× ${nights} nights`}>
              ×{nights} nights
            </p>
          )}
      </div>

      {/* Control */}
      <div className={styles.control}>
        {extra.isQuantifiable ? (
          // Stepper
          <div className={styles.stepper} role="group" aria-label={`Quantity for ${extra.name}`}>
            <button
              type="button"
              className={styles.stepBtn}
              onClick={handleDecrement}
              disabled={selectedQuantity === 0}
              aria-label={`Remove one ${extra.name}`}
            >
              −
            </button>
            <span className={styles.qty} aria-live="polite" aria-atomic="true">
              {selectedQuantity}
            </span>
            <button
              type="button"
              className={styles.stepBtn}
              onClick={handleIncrement}
              disabled={selectedQuantity >= maxQty}
              aria-label={`Add one ${extra.name}`}
            >
              +
            </button>
          </div>
        ) : (
          // Checkbox
          <label className={styles.checkLabel} htmlFor={checkboxId}>
            <input
              id={checkboxId}
              type="checkbox"
              className={styles.checkbox}
              checked={isSelected}
              onChange={(e) => onToggle(e.target.checked ? 1 : 0)}
              aria-label={`Add ${extra.name}`}
            />
            <span className={styles.checkMark} aria-hidden="true" />
          </label>
        )}
      </div>
    </div>
  );
};

export default ExtraItem;
