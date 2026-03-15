/**
 * NoRoomsAvailable
 *
 * Empty state rendered when availability search returns zero rooms.
 * Shows the searched dates and a recovery CTA to go back and change them.
 * When nearestAvailableCheckIn is provided, hints the user towards it.
 *
 * Covers: FR-013 (no-availability state), FR-014 (nearest-available hint)
 */
import type { FC } from "react";
import { formatDisplayDate, formatDateRange } from "../../utils/dates";
import type { ISODate } from "../../types";
import styles from "./NoRoomsAvailable.module.scss";

export interface NoRoomsAvailableProps {
  checkIn: ISODate;
  checkOut: ISODate;
  nearestAvailableCheckIn: ISODate | null;
  onChangeDates: () => void;
  locale?: string;
}

const NoRoomsAvailable: FC<NoRoomsAvailableProps> = ({
  checkIn,
  checkOut,
  nearestAvailableCheckIn,
  onChangeDates,
  locale = "en-GB",
}) => {
  const rangeLabel = formatDateRange(checkIn, checkOut, locale);

  return (
    <section className={styles.root} aria-live="polite" aria-label="No rooms available">
      <div className={styles.icon} aria-hidden="true">
        {/* Calendar with X */}
        <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
          <rect x="6" y="10" width="36" height="32" rx="4" stroke="currentColor" strokeWidth="2" />
          <path d="M6 18h36" stroke="currentColor" strokeWidth="2" />
          <path d="M16 6v8M32 6v8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          <path d="M18 28l12 8M30 28l-12 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>

      <h2 className={styles.title}>No rooms available</h2>
      <p className={styles.body}>
        We don't have any rooms available for{" "}
        <strong>{rangeLabel}</strong>. Try different dates.
      </p>

      {nearestAvailableCheckIn && (
        <p className={styles.hint}>
          <strong>Nearest availability:</strong>{" "}
          {formatDisplayDate(nearestAvailableCheckIn, locale)}
        </p>
      )}

      <button
        type="button"
        className={styles.cta}
        onClick={onChangeDates}
        aria-label="Go back and change dates"
      >
        Change dates
      </button>
    </section>
  );
};

export default NoRoomsAvailable;
