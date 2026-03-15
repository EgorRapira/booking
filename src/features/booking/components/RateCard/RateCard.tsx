/**
 * RateCard
 *
 * Displays a single rate plan for a room. Prominently shows the total price
 * and per-night equivalent. CancellationBadge + inclusions + restrictions inline.
 *
 * An optional "featured" banner is shown when rate.isFeatured is true.
 * Covers: FR-021 (rate display), FR-022 (restrictions), FR-023 (featured rate)
 */
import { memo, type FC } from "react";
import type { RoomRate } from "../../types";
import CancellationBadge  from "../CancellationBadge";
import PriceDisplay       from "../PriceDisplay";
import RateRestrictions   from "../RateRestrictions";
import SelectRateButton   from "../SelectRateButton";
import styles from "./RateCard.module.scss";

export interface RateCardProps {
  rate: RoomRate;
  nights: number;
  onSelect: (rate: RoomRate) => void;
  isSelected?: boolean;
}

const RateCard: FC<RateCardProps> = memo(({ rate, nights, onSelect, isSelected = false }) => {
  const minStayRestriction = rate.restrictions.find((r) => r.type === "MIN_STAY");
  const minStayViolated =
    minStayRestriction != null &&
    minStayRestriction.value != null &&
    nights < minStayRestriction.value;

  const rootClass = [
    styles.root,
    isSelected    ? styles["root--selected"] : null,
    rate.isFeatured ? styles["root--featured"] : null,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <article className={rootClass} aria-label={rate.name}>
      {/* Featured banner */}
      {rate.isFeatured && (
        <div className={styles.featuredBanner} aria-label="Best value rate">
          Best value
        </div>
      )}

      <div className={styles.inner}>
        {/* Left column */}
        <div className={styles.details}>
          <h3 className={styles.rateName}>{rate.name}</h3>
          <p className={styles.rateDesc}>{rate.description}</p>

          {/* Cancellation */}
          <CancellationBadge
            policyType={rate.cancellationPolicy.policyType}
            className={styles.badge}
          />
          <p className={styles.cancellationSummary}>
            {rate.cancellationPolicy.summary}
          </p>

          {/* Inclusions */}
          {rate.inclusions.length > 0 && (
            <ul className={styles.inclusions} aria-label="Included in rate">
              {rate.inclusions.map((inc) => (
                <li key={inc.type} className={styles.inclusion}>
                  ✓ {inc.label}
                </li>
              ))}
            </ul>
          )}

          {/* Restrictions */}
          <RateRestrictions
            restrictions={rate.restrictions}
            className={styles.restrictions}
          />

          {/* Book-by deadline */}
          {rate.bookByDateTime && (
            <p className={styles.deadline} aria-live="polite">
              Book by{" "}
              {new Date(rate.bookByDateTime).toLocaleDateString(undefined, {
                day: "numeric",
                month: "short",
              })}
            </p>
          )}
        </div>

        {/* Right column: price + CTA */}
        <div className={styles.pricing}>
          {/* Total price */}
          <PriceDisplay
            amount={rate.totalPrice}
            currency={rate.currency}
            period="total"
            className={styles.totalPrice}
          />
          {/* Per night */}
          {nights > 0 && (
            <PriceDisplay
              amount={rate.pricePerNight}
              currency={rate.currency}
              period="per-night"
              className={styles.perNight}
            />
          )}

          {!rate.taxesIncluded && (
            <p className={styles.taxNote}>excl. taxes</p>
          )}

          <SelectRateButton
            onSelect={() => onSelect(rate)}
            isSelected={isSelected}
            disabled={minStayViolated}
            className={styles.cta}
          />
          {minStayViolated && minStayRestriction?.value != null && (
            <p className={styles.minStayWarning} role="alert">
              Minimum stay is {minStayRestriction.value} night{minStayRestriction.value !== 1 ? "s" : ""}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}) as FC<RateCardProps>;

export default RateCard;
