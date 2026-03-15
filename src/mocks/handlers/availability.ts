/**
 * MSW handler — GET /availability
 *
 * Scenarios (selected by query params):
 *
 *  Happy path  — any future checkIn/checkOut → returns all 3 rooms
 *                (AVAILABLE, LIMITED, SOLD_OUT), hasAvailability: true
 *
 *  No availability — triggered when checkIn === "2026-12-31"
 *                    (magic test date) → returns empty rooms array,
 *                    hasAvailability: false, nearestAvailableCheckIn set
 *
 *  Validation error — triggered when checkIn is a past date
 *                     (< today's ISO date at handler run time)
 *
 * Query params read: checkIn, checkOut, rooms (JSON string)
 */
import { http, HttpResponse } from "msw";
import type { SearchAvailabilityResponse } from "../../features/booking/types";
import { mockRooms } from "../fixtures/rooms";

const NO_AVAIL_TRIGGER_DATE = "2026-12-31";

export const availabilityHandlers = [
  http.get("*/availability", ({ request }) => {
    const url      = new URL(request.url);
    const checkIn  = url.searchParams.get("checkIn")  ?? "";
    const checkOut = url.searchParams.get("checkOut") ?? "";

    // ── Validation error — past check-in ───────────────────────────────────
    const todayIso = new Date().toISOString().slice(0, 10);
    if (checkIn && checkIn < todayIso) {
      return HttpResponse.json(
        {
          error: {
            code:    "VALIDATION_ERROR",
            message: "Check-in date must be today or in the future.",
            fieldErrors: { checkIn: "Check-in date must be today or in the future." },
            status:  400,
          },
        },
        { status: 400 }
      );
    }

    // ── No availability scenario ───────────────────────────────────────────
    if (checkIn === NO_AVAIL_TRIGGER_DATE) {
      const payload: SearchAvailabilityResponse = {
        data: {
          rooms:                    [],
          nearestAvailableCheckIn:  "2027-01-05",
          hasAvailability:          false,
          currency:                 "EUR",
        },
        meta: {
          requestId: "mock-req-no-avail",
          timestamp: new Date().toISOString(),
        },
      };
      return HttpResponse.json(payload);
    }

    // ── Happy path ─────────────────────────────────────────────────────────
    // Recalculate priceFrom relative to number of requested nights
    const nights = checkIn && checkOut
      ? Math.max(
          1,
          Math.round(
            (new Date(checkOut).getTime() - new Date(checkIn).getTime()) /
              (1000 * 60 * 60 * 24)
          )
        )
      : 3;

    const rooms = mockRooms.map((room) => ({
      ...room,
      priceFrom: Math.round((room.priceFrom / 3) * nights), // scale to actual nights
    }));

    const payload: SearchAvailabilityResponse = {
      data: {
        rooms,
        nearestAvailableCheckIn: null,
        hasAvailability:         true,
        currency:                "EUR",
      },
      meta: {
        requestId: "mock-req-avail",
        timestamp: new Date().toISOString(),
      },
    };

    return HttpResponse.json(payload);
  }),
];
