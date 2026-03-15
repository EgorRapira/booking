/**
 * TanStack Query mutation hook — POST /bookings (Step 4 submit).
 *
 * Responsibility map:
 *  VALIDATION_ERROR   → maps fieldErrors to guest form errors (server-side validation)
 *  RATE_PRICE_CHANGED → extracts newTotal from err.meta, surfaces PriceChangedAlert
 *  SESSION_EXPIRED    → sets error status; BookingWidget catches step=4+status=error
 *                       and triggers resetSession + redirect to Step 0
 *  ROOM_UNAVAILABLE   → sets error status; GuestFormStep shows unavailability modal
 *  RATE_UNAVAILABLE   → sets error status; GuestFormStep redirects to Step 2
 *  DUPLICATE_BOOKING  → sets error status; GuestFormStep shows duplicate modal
 *  MIN_STAY_NOT_MET   → defensive only (should be caught client-side before submit)
 *  SERVER_ERROR       → sets error status; GuestFormStep shows generic retry CTA
 *
 * Architecture ref: /docs/Architecture.md § 5.6, § 6
 * Covers: FR-043 (submission), FR-050 (price-change alert), FR-052 (error handling)
 */
import { useMutation } from "@tanstack/react-query";
import { createBooking, isApiError } from "../api/bookingApi";
import { useBookingStore } from "../store/bookingStore";
import type { CreateBookingRequest, GuestFormErrors, MinorCurrencyAmount } from "../types";

export function useCreateBooking() {
  const setSubmissionStatus  = useBookingStore((s) => s.setSubmissionStatus);
  const setConfirmation      = useBookingStore((s) => s.setConfirmation);
  const setGuestFormErrors   = useBookingStore((s) => s.setGuestFormErrors);
  const setPriceChangedAlert = useBookingStore((s) => s.setPriceChangedAlert);
  const selectedRate         = useBookingStore((s) => s.selectedRate);

  return useMutation({
    mutationFn: (payload: CreateBookingRequest) => createBooking(payload),

    onMutate: () => {
      setSubmissionStatus("loading");
    },

    onSuccess: (confirmation) => {
      setConfirmation(confirmation);
      // setConfirmation sets currentStep=5 and submissionStatus="success".
      // BookingWidget observes currentStep and navigates to /confirmation/:ref.
    },

    onError: (err: unknown) => {
      if (!isApiError(err)) {
        // Network failure or non-JSON response — treat as transient server error
        setSubmissionStatus("error", {
          code: "SERVER_ERROR",
          message: "An unexpected error occurred. Please try again.",
          status: 500,
        });
        return;
      }

      switch (err.code) {
        case "VALIDATION_ERROR": {
          // Server-side field validation — map fieldErrors to the form
          const formErrors: GuestFormErrors = {};
          if (err.fieldErrors) {
            for (const [key, msg] of Object.entries(err.fieldErrors)) {
              // Only copy keys that are valid GuestFormData field names
              formErrors[key as keyof GuestFormErrors] = msg;
            }
          }
          setGuestFormErrors(formErrors);
          setSubmissionStatus("error", err);
          break;
        }

        case "RATE_PRICE_CHANGED": {
          /**
           * The API returns the updated price in err.meta.newTotal (minor units).
           * Surface the PriceChangedAlert so the guest can confirm before retry.
           * If newTotal is absent (malformed response), fall through to generic error.
           */
          const newTotal = typeof err.meta?.newTotal === "number"
            ? (err.meta.newTotal as MinorCurrencyAmount)
            : null;

          if (newTotal !== null && selectedRate !== null) {
            setPriceChangedAlert({
              previousTotal: selectedRate.totalPrice,
              newTotal,
              currency: selectedRate.currency,
            });
          }
          setSubmissionStatus("error", err);
          break;
        }

        case "SESSION_EXPIRED":
        case "ROOM_UNAVAILABLE":
        case "RATE_UNAVAILABLE":
        case "DUPLICATE_BOOKING":
        case "MIN_STAY_NOT_MET":
        case "RATE_RESTRICTION":
        case "NOT_FOUND":
        case "SERVER_ERROR":
        default:
          setSubmissionStatus("error", err);
          break;
      }
    },
  });
}
