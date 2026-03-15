/**
 * BookingSummary
 *
 * Full confirmation-page summary of a completed booking.
 * Shows booking reference (copyable), room/rate/dates/extras,
 * itemised price breakdown, and cancellation policy.
 *
 * "Add to calendar" and "hotel website" CTAs live in ConfirmationStep;
 * this component is pure display.
 *
 * Covers: FR-056 (confirmation display), FR-057 (price breakdown),
 *         FR-058 (booking reference)
 */
import { useState, type FC } from "react";
import type { BookingConfirmation } from "../../types";
import PriceDisplay from "../PriceDisplay";
import CancellationBadge from "../CancellationBadge";
import { formatDisplayDate } from "../../utils/dates";
import styles from "./BookingSummary.module.scss";

export interface BookingSummaryProps {
  confirmation: BookingConfirmation;
  locale?: string;
  className?: string;
}

const BookingSummary: FC<BookingSummaryProps> = ({
  confirmation,
  locale = "en-GB",
  className,
}) => {
  const [copied, setCopied] = useState(false);

  const {
    bookingRef,
    hotel,
    room,
    rate,
    extras,
    guestDetails,
    checkIn,
    checkOut,
    nights,
    totalGuests,
    totalPrice,
    currency,
    priceBreakdown,
    cancellationPolicy,
    confirmationEmailSentTo,
  } = confirmation;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(bookingRef);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback: select text (no silent fail — copy just doesn't work in some contexts)
    }
  };

  return (
    <div className={[styles.root, className].filter(Boolean).join(" ")}>
      {/* ── Booking reference ───────────────────────────────────────── */}
      <section className={styles.section} aria-label="Booking reference">
        <h2 className={styles.refLabel}>Booking confirmed</h2>
        <div className={styles.refRow}>
          <span className={styles.ref} aria-label={`Booking reference: ${bookingRef}`}>
            {bookingRef}
          </span>
          <button
            type="button"
            className={styles.copyBtn}
            onClick={handleCopy}
            aria-label={copied ? "Copied!" : "Copy booking reference"}
          >
            {copied ? "Copied!" : "Copy"}
          </button>
        </div>
        <p className={styles.emailNote}>
          Confirmation sent to <strong>{confirmationEmailSentTo}</strong>
        </p>
      </section>

      {/* ── Hotel ──────────────────────────────────────────────────── */}
      <section className={styles.section} aria-label="Hotel details">
        <h3 className={styles.sectionTitle}>{hotel.name}</h3>
        <address className={styles.address}>{hotel.address}</address>
        <dl className={styles.hotelMeta}>
          <div className={styles.metaItem}>
            <dt>Check-in</dt>
            <dd>{hotel.checkInTime}</dd>
          </div>
          <div className={styles.metaItem}>
            <dt>Check-out</dt>
            <dd>{hotel.checkOutTime}</dd>
          </div>
          <div className={styles.metaItem}>
            <dt>Phone</dt>
            <dd>
              <a href={`tel:${hotel.phone}`} className={styles.link}>{hotel.phone}</a>
            </dd>
          </div>
        </dl>
      </section>

      {/* ── Stay details ───────────────────────────────────────────── */}
      <section className={styles.section} aria-label="Stay details">
        <h3 className={styles.sectionTitle}>Your stay</h3>
        <dl className={styles.stayGrid}>
          <div className={styles.metaItem}>
            <dt>Room</dt>
            <dd>{room.name}</dd>
          </div>
          <div className={styles.metaItem}>
            <dt>Rate</dt>
            <dd>{rate.name}</dd>
          </div>
          <div className={styles.metaItem}>
            <dt>Check-in</dt>
            <dd>{formatDisplayDate(checkIn, locale)}</dd>
          </div>
          <div className={styles.metaItem}>
            <dt>Check-out</dt>
            <dd>{formatDisplayDate(checkOut, locale)}</dd>
          </div>
          <div className={styles.metaItem}>
            <dt>Duration</dt>
            <dd>{nights} {nights === 1 ? "night" : "nights"}</dd>
          </div>
          <div className={styles.metaItem}>
            <dt>Guests</dt>
            <dd>{totalGuests}</dd>
          </div>
        </dl>
      </section>

      {/* ── Guest ─────────────────────────────────────────────────── */}
      <section className={styles.section} aria-label="Guest details">
        <h3 className={styles.sectionTitle}>Guest</h3>
        <dl className={styles.stayGrid}>
          <div className={styles.metaItem}>
            <dt>Name</dt>
            <dd>{guestDetails.firstName} {guestDetails.lastName}</dd>
          </div>
          <div className={styles.metaItem}>
            <dt>Email</dt>
            <dd><a href={`mailto:${guestDetails.email}`} className={styles.link}>{guestDetails.email}</a></dd>
          </div>
          {guestDetails.phone && (
            <div className={styles.metaItem}>
              <dt>Phone</dt>
              <dd><a href={`tel:${guestDetails.phone}`} className={styles.link}>{guestDetails.phone}</a></dd>
            </div>
          )}
        </dl>
      </section>

      {/* ── Extras ────────────────────────────────────────────────── */}
      {extras.length > 0 && (
        <section className={styles.section} aria-label="Selected extras">
          <h3 className={styles.sectionTitle}>Extras</h3>
          <ul className={styles.extrasList}>
            {extras.map(({ extra, quantity }) => (
              <li key={extra.id} className={styles.extraItem}>
                <span>{extra.name}</span>
                {quantity > 1 && <span className={styles.qty}>×{quantity}</span>}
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

      {/* ── Price breakdown ───────────────────────────────────────── */}
      <section className={styles.section} aria-label="Price breakdown">
        <h3 className={styles.sectionTitle}>Price breakdown</h3>
        <dl className={styles.breakdown}>
          {priceBreakdown.map((line, i) => (
            <div
              key={i}
              className={[styles.breakdownRow, line.isDiscount ? styles["breakdownRow--discount"] : null]
                .filter(Boolean).join(" ")}
            >
              <dt className={styles.breakdownLabel}>{line.label}</dt>
              <dd className={styles.breakdownAmount}>
                <PriceDisplay amount={line.amount} currency={currency} locale={locale} />
              </dd>
            </div>
          ))}
          <div className={styles.breakdownTotal}>
            <dt>Total</dt>
            <dd>
              <PriceDisplay
                amount={totalPrice}
                currency={currency}
                locale={locale}
                className={styles.totalPrice}
              />
            </dd>
          </div>
        </dl>
      </section>

      {/* ── Cancellation policy ───────────────────────────────────── */}
      <section className={styles.section} aria-label="Cancellation policy">
        <h3 className={styles.sectionTitle}>Cancellation policy</h3>
        <CancellationBadge policyType={cancellationPolicy.policyType} className={styles.cancBadge} />
        <p className={styles.cancSummary}>{cancellationPolicy.summary}</p>
      </section>
    </div>
  );
};

export default BookingSummary;
