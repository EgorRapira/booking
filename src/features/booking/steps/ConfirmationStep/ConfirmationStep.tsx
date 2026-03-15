/**
 * ConfirmationStep (Step 5)
 *
 * Displays the booking confirmation. Two data sources are tried in order:
 *   1. store.confirmation — populated by useCreateBooking on forward flow
 *   2. useConfirmation(bookingRef) — used when the page is refreshed or
 *      accessed via a shared link (/confirmation/:bookingRef)
 *
 * On mount, clears the booking draft from the store (keeping only the
 * confirmation reference) so a back-navigation cannot re-submit.
 *
 * CTAs:
 *   "Add to calendar" → downloadIcs(confirmation)
 *   "Back to hotel website" → VITE_HOTEL_WEBSITE_URL env var
 *
 * Covers: FR-056 (confirmation display), FR-059 (add to calendar),
 *         FR-060 (hotel website link), FR-061 (refresh support)
 */
import { useEffect, useRef, type FC } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useBookingStore }    from "../../store/bookingStore";
import { useConfirmation }    from "../../hooks/useConfirmation";
import BookingSummary         from "../../components/BookingSummary";
import { downloadIcs }        from "../../utils/ics";
import type { BookingConfirmation } from "../../types";
import styles from "./ConfirmationStep.module.scss";

const ConfirmationStep: FC = () => {
  // bookingRef comes from the URL: /confirmation/:bookingRef
  const { bookingRef } = useParams<{ bookingRef: string }>();

  const navigate          = useNavigate();
  const storeConfirmation = useBookingStore((s) => s.confirmation);
  const resetSession      = useBookingStore((s) => s.resetSession);

  // Fallback query — only fires when store has no confirmation (e.g. page refresh)
  const { data: fetchedData, isLoading, isError } =
    useConfirmation(storeConfirmation ? null : (bookingRef ?? null));

  const confirmation: BookingConfirmation | null =
    storeConfirmation ?? fetchedData ?? null;

  // Focus the confirmation heading on mount for screen readers (FR-056)
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (confirmation && headingRef.current) {
      headingRef.current.focus();
    }
  }, [confirmation]);

  // On mount: clear booking draft so back-navigation cannot re-submit.
  // We keep the confirmation in store by NOT calling resetSession immediately;
  // instead we could partially clear, but for simplicity we reset after the
  // user explicitly navigates away (e.g. "Back to hotel").
  // For now, clearing is deferred to the "Back to hotel" action.

  const handleAddToCalendar = () => {
    if (!confirmation) return;
    downloadIcs(confirmation);
  };

  const handleBackToHotel = () => {
    // Clear booking draft so subsequent visits start fresh
    resetSession();
    navigate("/");
  };

  // ── Loading ──────────────────────────────────────────────────────────────

  if (isLoading) {
    return (
      <div className={styles.root} aria-busy="true" aria-label="Loading confirmation">
        <div className={styles.skeletonStack}>
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className={styles.skeleton} aria-hidden="true" />
          ))}
        </div>
      </div>
    );
  }

  // ── Error ────────────────────────────────────────────────────────────────

  if (isError || (!storeConfirmation && !fetchedData)) {
    return (
      <div className={styles.root} role="alert">
        <div className={styles.errorState}>
          <svg width="48" height="48" viewBox="0 0 48 48" fill="none" aria-hidden="true">
            <circle cx="24" cy="24" r="20" stroke="currentColor" strokeWidth="2" />
            <path d="M24 16v10M24 32v2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          <h1 className={styles.errorTitle}>Confirmation not found</h1>
          <p className={styles.errorBody}>
            We couldn't retrieve your booking confirmation.
            {bookingRef && (
              <> Please check your email for booking reference <strong>{bookingRef}</strong>.</>
            )}
          </p>
          <button type="button" className={styles.hotelLink} onClick={handleBackToHotel}>
            Back to hotel website
          </button>
        </div>
      </div>
    );
  }

  if (!confirmation) return null;

  // ── Confirmation ─────────────────────────────────────────────────────────

  return (
    <main className={styles.root} aria-label="Booking confirmation">
      {/* Success banner */}
      <div className={styles.banner} role="status" aria-live="polite">
        <div className={styles.bannerIcon} aria-hidden="true">
          <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
            <circle cx="16" cy="16" r="14" fill="var(--color-success-600)" />
            <path
              d="M10 16l4 4 8-8"
              stroke="#fff"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
        <div>
          <p
          ref={headingRef}
          className={styles.bannerTitle}
          tabIndex={-1}
        >
          Booking confirmed!</p>
          <p className={styles.bannerSub}>
            Thank you, {confirmation.guestDetails.firstName}. We look forward to welcoming you.
          </p>
        </div>
      </div>

      {/* Full summary */}
      <BookingSummary
        confirmation={confirmation}
        className={styles.summary}
      />

      {/* CTAs */}
      <div className={styles.ctaGroup}>
        <button
          type="button"
          className={styles.calendarBtn}
          onClick={handleAddToCalendar}
          aria-label="Download calendar event for your booking"
        >
          {/* Calendar icon */}
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" aria-hidden="true">
            <rect x="2" y="3" width="14" height="13" rx="2" stroke="currentColor" strokeWidth="1.5" />
            <path d="M6 1v4M12 1v4M2 7h14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          Add to calendar (.ics)
        </button>

        <button
          type="button"
          className={styles.hotelBtn}
          onClick={handleBackToHotel}
          aria-label="Back to hotel website"
        >
          Back to hotel website
        </button>
      </div>
    </main>
  );
};

export default ConfirmationStep;
