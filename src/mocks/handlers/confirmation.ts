/**
 * MSW handler — GET /bookings/:bookingRef
 *
 * Scenarios:
 *
 *  Happy path   — bookingRef === MOCK_BOOKING_REF ("BK-2026-00042")
 *                 or any ref that starts with "BK-" → returns fixture confirmation
 *
 *  404          — any other ref → NOT_FOUND
 *
 * Optional ?email query param is accepted but not validated in mocks
 * (real API uses it for ownership verification without auth).
 */
import { http, HttpResponse } from "msw";
import type { GetConfirmationResponse } from "../../features/booking/types";
import { mockConfirmation, MOCK_BOOKING_REF } from "../fixtures/confirmation";

export const confirmationHandlers = [
  http.get("*/bookings/:bookingRef", ({ params }) => {
    const { bookingRef } = params as { bookingRef: string };

    // Accept the canonical mock ref or any ref matching the BK- pattern
    const isKnown =
      bookingRef === MOCK_BOOKING_REF ||
      /^BK-\d{4}-\d{5}$/.test(bookingRef);

    if (!isKnown) {
      return HttpResponse.json(
        {
          error: {
            code:    "NOT_FOUND",
            message: `Booking reference "${bookingRef}" was not found. Please check the reference and try again.`,
            status:  404,
          },
        },
        { status: 404 }
      );
    }

    const payload: GetConfirmationResponse = {
      data: {
        ...mockConfirmation,
        bookingRef,  // echo the requested ref back
      },
      meta: {
        requestId: `mock-conf-${bookingRef}`,
        timestamp: new Date().toISOString(),
      },
    };

    return HttpResponse.json(payload);
  }),
];
