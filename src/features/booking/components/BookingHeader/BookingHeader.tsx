/**
 * BookingHeader
 *
 * Sticky summary sidebar (desktop) / collapsible bottom drawer (mobile).
 * Shows the selected room, rate, extras, dates, and running total.
 *
 * Layout behaviour:
 *   Desktop (≥768px): always-visible sidebar via CSS (no JS state needed)
 *   Mobile (<768px):  collapsed handle showing room name + price; tapping
 *                     expands the full summary panel
 *
 * Zero store access — receives everything as props.
 * Covers: FR-030 (persistent booking summary), FR-035 (price display)
 */
import { useState, type FC } from "react";
import type {
  RoomCategory,
  RoomRate,
  SelectedExtra,
  MinorCurrencyAmount,
  CurrencyCode,
  ISODate,
} from "../../types";
import PriceDisplay from "../PriceDisplay";
import CancellationBadge from "../CancellationBadge";
import styles from "./BookingHeader.module.scss";

export interface BookingHeaderProps {
  selectedRoom: RoomCategory | null;
  selectedRate: RoomRate | null;
  extras: SelectedExtra[];
  checkIn: ISODate;
  checkOut: ISODate;
  /** Pre-computed total (rate + extras). Pass null before a rate is chosen. */
  totalPrice: MinorCurrencyAmount | null;
  currency: CurrencyCode;
  /** BCP 47 locale for date and number formatting; defaults to "en-GB" */
  locale?: string;
  className?: string;
}

function formatDate(iso: ISODate, locale: string): string {
  // Parse as local midnight to avoid UTC-offset day-shift in western timezones
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${iso}T00:00:00`));
}

function calcNights(checkIn: ISODate, checkOut: ISODate): number {
  return Math.round(
    (new Date(`${checkOut}T00:00:00`).getTime() - new Date(`${checkIn}T00:00:00`).getTime()) / 86_400_000
  );
}

const BookingHeader: FC<BookingHeaderProps> = ({
  selectedRoom,
  selectedRate,
  extras,
  checkIn,
  checkOut,
  totalPrice,
  currency,
  locale = "en-GB",
  className,
}) => {
  const [expanded, setExpanded] = useState(false);

  const nights    = calcNights(checkIn, checkOut);
  const formattedCheckIn  = formatDate(checkIn, locale);
  const formattedCheckOut = formatDate(checkOut, locale);

  const primaryPhoto = selectedRoom?.photos.find((p) => p.isPrimary) ?? selectedRoom?.photos[0];
  const extraCount   = extras.length;

  // ── Shared summary content ────────────────────────────────────────────────

  const summary = (
    <div className={styles.content}>
      {/* Room */}
      {selectedRoom ? (
        <section className={styles.section} aria-label="Selected room">
          {primaryPhoto && (
            <img
              src={primaryPhoto.url}
              alt={primaryPhoto.altText}
              className={styles.roomPhoto}
              width={320}
              height={180}
              loading="lazy"
            />
          )}
          <h2 className={styles.roomName}>{selectedRoom.name}</h2>
          {selectedRoom.bedConfiguration.length > 0 && (
            <p className={styles.roomMeta}>
              {selectedRoom.bedConfiguration
                .map((b) => `${b.count} ${b.type.toLowerCase().replace("_", " ")}`)
                .join(", ")}
              {" · "}
              {selectedRoom.sizeSqm} m²
            </p>
          )}
        </section>
      ) : (
        <section className={styles.section}>
          <p className={styles.placeholder}>No room selected yet</p>
        </section>
      )}

      {/* Dates */}
      <section className={styles.section} aria-label="Stay dates">
        <dl className={styles.dateGrid}>
          <div className={styles.dateItem}>
            <dt className={styles.dateLabel}>Check-in</dt>
            <dd className={styles.dateValue}>{formattedCheckIn}</dd>
          </div>
          <div className={styles.dateItem}>
            <dt className={styles.dateLabel}>Check-out</dt>
            <dd className={styles.dateValue}>{formattedCheckOut}</dd>
          </div>
        </dl>
        <p className={styles.nightsNote}>
          {nights} {nights === 1 ? "night" : "nights"}
        </p>
      </section>

      {/* Rate */}
      {selectedRate && (
        <section className={styles.section} aria-label="Selected rate">
          <p className={styles.rateName}>{selectedRate.name}</p>
          <CancellationBadge
            policyType={selectedRate.cancellationPolicy.policyType}
            className={styles.cancellationBadge}
          />
          {selectedRate.inclusions.length > 0 && (
            <ul className={styles.inclusions} aria-label="Rate inclusions">
              {selectedRate.inclusions.map((inc) => (
                <li key={inc.type} className={styles.inclusion}>
                  {inc.label}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* Extras summary */}
      {extraCount > 0 && (
        <section className={styles.section} aria-label="Added extras">
          <p className={styles.extrasNote}>
            {extraCount} {extraCount === 1 ? "extra" : "extras"} added
          </p>
          <ul className={styles.extrasList} aria-label="Selected extras">
            {extras.map(({ extra, quantity }) => (
              <li key={extra.id} className={styles.extraItem}>
                <span>{extra.name}</span>
                {quantity > 1 && (
                  <span className={styles.extraQty} aria-label={`Quantity: ${quantity}`}>
                    ×{quantity}
                  </span>
                )}
                <PriceDisplay
                  amount={extra.pricing.totalForBooking * quantity}
                  currency={extra.pricing.currency}
                  locale={locale}
                  className={styles.extraPrice}
                />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Total */}
      <section className={styles.totalSection} aria-label="Booking total">
        <span className={styles.totalLabel}>Total</span>
        {totalPrice != null ? (
          <PriceDisplay
            amount={totalPrice}
            currency={currency}
            locale={locale}
            className={styles.totalPrice}
          />
        ) : (
          <span className={styles.totalPlaceholder} aria-label="Price not yet available">
            —
          </span>
        )}
      </section>
    </div>
  );

  // ── Mobile collapsed handle ───────────────────────────────────────────────

  const handle = (
    <button
      type="button"
      className={styles.handle}
      aria-expanded={expanded}
      aria-controls="booking-header-panel"
      onClick={() => setExpanded((v) => !v)}
    >
      <span className={styles.handleSummary}>
        <span className={styles.handleRoom}>
          {selectedRoom?.name ?? "Your booking"}
        </span>
        {totalPrice != null && (
          <PriceDisplay
            amount={totalPrice}
            currency={currency}
            locale={locale}
            className={styles.handlePrice}
          />
        )}
      </span>
      <svg
        className={[styles.handleChevron, expanded ? styles["handleChevron--up"] : null]
          .filter(Boolean)
          .join(" ")}
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M4 6l4 4 4-4"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );

  return (
    <aside
      className={[styles.root, className].filter(Boolean).join(" ")}
      aria-label="Booking summary"
    >
      {/* Mobile: handle + collapsible panel */}
      <div className={styles.mobile}>
        {handle}
        <div
          id="booking-header-panel"
          className={[styles.panel, expanded ? styles["panel--open"] : null]
            .filter(Boolean)
            .join(" ")}
          hidden={!expanded}
        >
          {summary}
        </div>
      </div>

      {/* Desktop: always-visible */}
      <div className={styles.desktop} aria-hidden="false">
        {summary}
      </div>
    </aside>
  );
};

export default BookingHeader;
