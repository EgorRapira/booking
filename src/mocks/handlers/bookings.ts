/**
 * MSW handler — POST /bookings
 *
 * Artificial delay: 200 ms (simulates network + server processing time).
 *
 * Error scenarios — triggered by guest.email value:
 *
 *   trigger.duplicate@test.com    → 409 DUPLICATE_BOOKING
 *   trigger.unavailable@test.com  → 409 ROOM_UNAVAILABLE
 *   trigger.pricechange@test.com  → 409 RATE_PRICE_CHANGED
 *                                    (meta.newTotal = original + 1 000)
 *   trigger.expired@test.com      → 401 SESSION_EXPIRED
 *   trigger.validation@test.com   → 400 VALIDATION_ERROR (email field error)
 *   trigger.server@test.com       → 500 SERVER_ERROR
 *   Any other email               → 201 BookingConfirmation (success)
 *
 * The `quotedTotalPrice` from the request is echoed back in the confirmation
 * `totalPrice` so the price-change test can compare correctly.
 */
import { http, HttpResponse, delay } from "msw";
import type { CreateBookingRequest, CreateBookingResponse } from "../../features/booking/types";
import { mockConfirmation, MOCK_BOOKING_REF } from "../fixtures/confirmation";

const MOCK_DELAY_MS = 200;

export const bookingsHandlers = [
  http.post("*/bookings", async ({ request }) => {
    await delay(MOCK_DELAY_MS);

    let body: CreateBookingRequest;
    try {
      body = (await request.json()) as CreateBookingRequest;
    } catch {
      return HttpResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Invalid JSON body.", status: 400 } },
        { status: 400 }
      );
    }

    const email = body.guest?.email ?? "";

    // ── Error scenarios ────────────────────────────────────────────────────
    if (email === "trigger.duplicate@test.com") {
      return HttpResponse.json(
        {
          error: {
            code:    "DUPLICATE_BOOKING",
            message: "A booking for these dates and room already exists for this guest.",
            status:  409,
          },
        },
        { status: 409 }
      );
    }

    if (email === "trigger.unavailable@test.com") {
      return HttpResponse.json(
        {
          error: {
            code:    "ROOM_UNAVAILABLE",
            message: "This room is no longer available for the selected dates.",
            status:  409,
          },
        },
        { status: 409 }
      );
    }

    if (email === "trigger.pricechange@test.com") {
      const newTotal = (body.quotedTotalPrice ?? 54_000) + 1_000;
      return HttpResponse.json(
        {
          error: {
            code:    "RATE_PRICE_CHANGED",
            message: "The rate price has changed since you last viewed it. Please review the updated total.",
            status:  409,
            meta:    { newTotal },
          },
        },
        { status: 409 }
      );
    }

    if (email === "trigger.expired@test.com") {
      return HttpResponse.json(
        {
          error: {
            code:    "SESSION_EXPIRED",
            message: "Your booking session has expired. Please start a new search.",
            status:  401,
          },
        },
        { status: 401 }
      );
    }

    if (email === "trigger.validation@test.com") {
      return HttpResponse.json(
        {
          error: {
            code:       "VALIDATION_ERROR",
            message:    "Request validation failed.",
            fieldErrors: { email: "This email address is not accepted." },
            status:     400,
          },
        },
        { status: 400 }
      );
    }

    if (email === "trigger.server@test.com") {
      return HttpResponse.json(
        {
          error: {
            code:    "SERVER_ERROR",
            message: "An unexpected server error occurred. Please try again.",
            status:  500,
          },
        },
        { status: 500 }
      );
    }

    // ── Success ────────────────────────────────────────────────────────────
    // Build a personalised confirmation from the request payload
    const confirmation = {
      ...mockConfirmation,
      bookingRef:               MOCK_BOOKING_REF,
      checkIn:                  body.checkIn,
      checkOut:                 body.checkOut,
      totalPrice:               body.quotedTotalPrice,
      guestDetails: {
        firstName: body.guest.firstName,
        lastName:  body.guest.lastName,
        email:     body.guest.email,
        phone:     body.guest.phone,
      },
      confirmationEmailSentTo:  body.guest.email,
      createdAt:                new Date().toISOString(),
    };

    const payload: CreateBookingResponse = {
      data: confirmation,
      meta: {
        requestId: "mock-booking-created",
        timestamp: new Date().toISOString(),
      },
    };

    return HttpResponse.json(payload, { status: 201 });
  }),
];
