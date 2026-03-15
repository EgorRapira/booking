/**
 * GuestFormStep (Step 4)
 *
 * Collects guest details and submits the booking.
 *
 * Validation strategy:
 *   - Validate individual fields on blur (validateField)
 *   - Re-validate all on submit (validateGuestForm)
 *   - On any server-side VALIDATION_ERROR: field errors are injected into store
 *     by useCreateBooking and surfaced here
 *   - Focus is moved to the first invalid field on failed submit (FR-046)
 *
 * Error modals:
 *   RATE_PRICE_CHANGED  → inline alert with old/new price + "Accept & retry"
 *   ROOM_UNAVAILABLE    → redirect to step 1
 *   RATE_UNAVAILABLE    → redirect to step 2
 *   SESSION_EXPIRED     → handled by BookingWidget (step reset)
 *   DUPLICATE_BOOKING   → inline message
 *   SERVER_ERROR        → inline retry
 *
 * Covers: FR-041–FR-055
 */
import { useId, useRef, type FC } from "react";
import { useBookingStore, useGuestForm, useSubmission } from "../../store/bookingStore";
import { useCreateBooking } from "../../hooks/useCreateBooking";
import {
  validateField,
  validateGuestForm,
  firstErrorField,
  isFormValid,
} from "../../utils/validation";
import { DEFAULT_ARRIVAL_SLOTS } from "../../constants/arrivalSlots";
import PriceDisplay      from "../../components/PriceDisplay";
import GuestDetails      from "../../components/GuestDetails";
import SpecialRequests   from "../../components/SpecialRequests";
import type { GuestFormData, CreateBookingRequest } from "../../types";
import styles from "./GuestFormStep.module.scss";

// ─── Country list (curated subset for MVP) ─────────────────────────────────

const COUNTRIES = [
  { code: "AT", label: "Austria" },
  { code: "AU", label: "Australia" },
  { code: "BE", label: "Belgium" },
  { code: "CA", label: "Canada" },
  { code: "CH", label: "Switzerland" },
  { code: "CZ", label: "Czech Republic" },
  { code: "DE", label: "Germany" },
  { code: "DK", label: "Denmark" },
  { code: "ES", label: "Spain" },
  { code: "FI", label: "Finland" },
  { code: "FR", label: "France" },
  { code: "GB", label: "United Kingdom" },
  { code: "GR", label: "Greece" },
  { code: "HU", label: "Hungary" },
  { code: "IE", label: "Ireland" },
  { code: "IL", label: "Israel" },
  { code: "IT", label: "Italy" },
  { code: "JP", label: "Japan" },
  { code: "NL", label: "Netherlands" },
  { code: "NO", label: "Norway" },
  { code: "NZ", label: "New Zealand" },
  { code: "PL", label: "Poland" },
  { code: "PT", label: "Portugal" },
  { code: "RO", label: "Romania" },
  { code: "SE", label: "Sweden" },
  { code: "SG", label: "Singapore" },
  { code: "SK", label: "Slovakia" },
  { code: "TR", label: "Turkey" },
  { code: "US", label: "United States" },
  { code: "ZA", label: "South Africa" },
];

const GuestFormStep: FC = () => {
  const searchParams = useBookingStore((s) => s.searchParams);
  const selectedRate = useBookingStore((s) => s.selectedRate);
  const selectedExtras = useBookingStore((s) => s.selectedExtras);
  const sessionId    = useBookingStore((s) => s.sessionId);
  const setGuestFormField  = useBookingStore((s) => s.setGuestFormField);
  const touchGuestFormField = useBookingStore((s) => s.touchGuestFormField);
  const setGuestFormErrors = useBookingStore((s) => s.setGuestFormErrors);
  const confirmPriceChange = useBookingStore((s) => s.confirmPriceChange);
  const dismissPriceChange = useBookingStore((s) => s.dismissPriceChange);
  const goToStep     = useBookingStore((s) => s.goToStep);

  const { guestForm, guestFormTouched, guestFormErrors } = useGuestForm();
  const { submissionStatus, submissionError, priceChangedAlert } = useSubmission();

  const mutation = useCreateBooking();

  const formRef = useRef<HTMLFormElement>(null);
  const fieldId = useId();

  // Helper: read a form field value with a default
  const val = <K extends keyof GuestFormData>(key: K): GuestFormData[K] => {
    if (!guestForm) {
      // Return safe defaults per field type
      if (key === "requiresInvoice") return false as GuestFormData[K];
      if (key === "phone" || key === "estimatedArrivalSlot" || key === "specialRequests"
          || key === "invoiceDetails" || key === "loyaltyMemberNumber") {
        return null as GuestFormData[K];
      }
      return "" as GuestFormData[K];
    }
    return guestForm[key];
  };

  const handleChange = <K extends keyof GuestFormData>(
    field: K,
    value: GuestFormData[K]
  ) => {
    setGuestFormField(field, value);
  };

  const handleBlur = (field: keyof GuestFormData) => {
    touchGuestFormField(field);
    if (!guestForm) return;
    const error = validateField(field, guestForm[field]);
    const updated = { ...guestFormErrors };
    if (error) {
      updated[field] = error;
    } else {
      delete updated[field];
    }
    setGuestFormErrors(updated);
  };

  const handleSubmit = () => {
    if (!guestForm || !searchParams || !selectedRate) return;

    const errors = validateGuestForm(guestForm);
    setGuestFormErrors(errors);

    if (!isFormValid(errors)) {
      // Focus the first invalid field
      const firstField = firstErrorField(errors);
      if (firstField) {
        const el = formRef.current?.querySelector<HTMLElement>(
          `[name="${firstField}"]`
        );
        el?.focus();
      }
      return;
    }

    const extrasTotal = selectedExtras.reduce(
      (acc, { extra, quantity }) => acc + extra.pricing.totalForBooking * quantity,
      0
    );
    const quotedTotalPrice = selectedRate.totalPrice + extrasTotal;

    const payload: CreateBookingRequest = {
      sessionId,
      checkIn:  searchParams.checkIn,
      checkOut: searchParams.checkOut,
      rooms:    searchParams.rooms,
      roomId:   selectedRate.roomId,
      rateId:   selectedRate.id,
      extras:   selectedExtras.map(({ extra, quantity }) => ({
        extraId: extra.id,
        quantity,
      })),
      guest:    guestForm,
      quotedTotalPrice,
      currency: selectedRate.currency,
      locale:   searchParams.locale,
    };

    mutation.mutate(payload);
  };

  const handlePriceChangeAccept = () => {
    if (!priceChangedAlert) return;
    confirmPriceChange(priceChangedAlert.newTotal);
    // Re-submit with the updated price (store will have the new total after confirmPriceChange)
    handleSubmit();
  };

  const isSubmitting = submissionStatus === "loading";
  const showError    = submissionStatus === "error" && submissionError;

  // ── Submission error handlers ────────────────────────────────────────────

  if (showError && submissionError?.code === "ROOM_UNAVAILABLE") {
    return (
      <div className={styles.root} role="alert">
        <h2 className={styles.alertTitle}>Room no longer available</h2>
        <p className={styles.alertBody}>
          The room you selected has just sold out. Please choose another room.
        </p>
        <button type="button" className={styles.alertBtn} onClick={() => goToStep(1)}>
          Choose another room
        </button>
      </div>
    );
  }

  if (showError && submissionError?.code === "RATE_UNAVAILABLE") {
    return (
      <div className={styles.root} role="alert">
        <h2 className={styles.alertTitle}>Rate no longer available</h2>
        <p className={styles.alertBody}>
          The selected rate is no longer offered. Please choose a different rate.
        </p>
        <button type="button" className={styles.alertBtn} onClick={() => goToStep(2)}>
          Choose another rate
        </button>
      </div>
    );
  }

  return (
    <main className={styles.root} aria-label="Guest details">
      {/* Price changed alert */}
      {priceChangedAlert && selectedRate && (
        <div className={styles.priceAlert} role="alertdialog" aria-label="Price has changed">
          <h2 className={styles.priceAlertTitle}>Price updated</h2>
          <p className={styles.priceAlertBody}>
            The price for your selected rate has changed:
          </p>
          <div className={styles.priceAlertPrices}>
            <span className={styles.priceOld}>
              Was: <PriceDisplay amount={priceChangedAlert.previousTotal} currency={priceChangedAlert.currency} />
            </span>
            <span className={styles.priceNew}>
              Now: <PriceDisplay amount={priceChangedAlert.newTotal} currency={priceChangedAlert.currency} />
            </span>
          </div>
          <div className={styles.priceAlertActions}>
            <button type="button" className={styles.acceptBtn} onClick={handlePriceChangeAccept}>
              Accept new price &amp; confirm
            </button>
            <button type="button" className={styles.declineBtn} onClick={dismissPriceChange}>
              Cancel
            </button>
          </div>
        </div>
      )}

      <h1 className={styles.heading}>Your details</h1>

      <form
        ref={formRef}
        className={styles.form}
        onSubmit={(e) => { e.preventDefault(); handleSubmit(); }}
        aria-label="Guest details form"
        noValidate
      >
        {/* ── Name + Contact ───────────────────────────────────── */}
        <GuestDetails
          fieldId={fieldId}
          firstName={String(val("firstName") ?? "")}
          lastName={String(val("lastName") ?? "")}
          email={String(val("email") ?? "")}
          phone={val("phone") as string | null}
          countryOfResidence={String(val("countryOfResidence") ?? "")}
          errors={guestFormErrors}
          touched={guestFormTouched}
          onChange={handleChange}
          onBlur={handleBlur}
          countries={COUNTRIES}
        />

        {/* ── Arrival ────────────────────────────────────────────── */}
        <SpecialRequests
          fieldId={fieldId}
          arrivalSlot={val("estimatedArrivalSlot") as string | null}
          specialRequests={val("specialRequests") as string | null}
          arrivalSlots={DEFAULT_ARRIVAL_SLOTS}
          onChange={handleChange}
          onBlur={handleBlur}
        />

        {/* ── Generic submission error ─────────────────────────── */}
        {showError &&
          submissionError?.code !== "RATE_PRICE_CHANGED" &&
          submissionError?.code !== "ROOM_UNAVAILABLE" &&
          submissionError?.code !== "RATE_UNAVAILABLE" && (
            <div
              className={styles.submitError}
              role="alert"
              aria-live="assertive"
              aria-atomic="true"
            >
              {submissionError?.code === "DUPLICATE_BOOKING" ? (
                <>
                  <strong>Duplicate booking detected.</strong>{" "}
                  A booking for these dates and room already exists for your email address.
                </>
              ) : (
                <>
                  <strong>Something went wrong.</strong>{" "}
                  {submissionError?.message ?? "Please try again."}
                  {submissionError?.code === "SERVER_ERROR" && (
                    <button
                      type="button"
                      className={styles.retryBtn}
                      onClick={handleSubmit}
                    >
                      Try again
                    </button>
                  )}
                </>
              )}
            </div>
          )}

        {/* ── Submit ───────────────────────────────────────────── */}
        <div className={styles.actions}>
          <button type="button" className={styles.backBtn} onClick={() => goToStep(3)}>
            ← Back
          </button>

          <div className={styles.submitGroup}>
            {selectedRate && (
              <div className={styles.priceSummary} aria-label="Booking total">
                <span className={styles.priceLabel}>Total</span>
                <PriceDisplay
                  amount={
                    selectedRate.totalPrice +
                    selectedExtras.reduce(
                      (acc, { extra, quantity }) =>
                        acc + extra.pricing.totalForBooking * quantity,
                      0
                    )
                  }
                  currency={selectedRate.currency}
                  className={styles.priceAmount}
                />
              </div>
            )}
            <button
              type="submit"
              className={[styles.submitBtn, isSubmitting ? styles["submitBtn--loading"] : null]
                .filter(Boolean)
                .join(" ")}
              disabled={isSubmitting}
              aria-busy={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <span className={styles.spinner} aria-hidden="true" />
                  Confirming…
                </>
              ) : (
                "Confirm booking"
              )}
            </button>
          </div>
        </div>
      </form>
    </main>
  );
};

export default GuestFormStep;
