/**
 * MSW handler — GET /rooms/:roomId/rates
 *
 * Scenarios:
 *
 *  Happy path          — returns 3 rates (flex / advance / non-refundable)
 *                        scaled to the requested number of nights
 *
 *  No rates (trigger)  — promoCode === "NORATE" → empty rates array with
 *                        a restrictionMessage (not a HTTP error)
 *
 *  404                 — unknown roomId
 *
 * Rates carry:
 *   - ADVANCE_PURCHASE_DAYS restriction (rate-adv-*)   → FR-021
 *   - MIN_STAY + CLOSED_TO_ARRIVAL restriction (rate-nonref-*) → FR-021
 */
import { http, HttpResponse } from "msw";
import type { GetRatesResponse } from "../../features/booking/types";
import { mockRatesByRoom } from "../fixtures/rates";
import { mockRoomMap } from "../fixtures/rooms";

export const ratesHandlers = [
  http.get("*/rooms/:roomId/rates", ({ params, request }) => {
    const { roomId }   = params as { roomId: string };
    const url          = new URL(request.url);
    const checkIn      = url.searchParams.get("checkIn")  ?? "2026-06-15";
    const checkOut     = url.searchParams.get("checkOut") ?? "2026-06-18";
    const promoCode    = url.searchParams.get("promoCode");

    // ── 404 — unknown room ─────────────────────────────────────────────────
    if (!mockRoomMap[roomId]) {
      return HttpResponse.json(
        {
          error: {
            code:    "NOT_FOUND",
            message: `Room "${roomId}" does not exist.`,
            status:  404,
          },
        },
        { status: 404 }
      );
    }

    // ── No-rates scenario via promo code ───────────────────────────────────
    if (promoCode === "NORATE") {
      const payload: GetRatesResponse = {
        data: {
          rates:              [],
          restrictionMessage: "No rates are available for the selected dates. Please choose different dates.",
        },
        meta: { requestId: "mock-rates-empty", timestamp: new Date().toISOString() },
      };
      return HttpResponse.json(payload);
    }

    // ── Scale prices to actual requested nights ────────────────────────────
    const requestedNights = Math.max(
      1,
      Math.round(
        (new Date(checkOut).getTime() - new Date(checkIn).getTime()) /
          (1000 * 60 * 60 * 24)
      )
    );

    const baseRates = mockRatesByRoom[roomId] ?? [];
    const scaledRates = baseRates.map((rate) => {
      // The fixture rates are built for 3 nights; scale linearly.
      const fixtureNights = 3;
      const scaleFactor   = requestedNights / fixtureNights;
      const newTotal      = Math.round(rate.totalPrice * scaleFactor);
      const newPerNight   = Math.round(newTotal / requestedNights);

      return {
        ...rate,
        totalPrice:    newTotal,
        pricePerNight: newPerNight,
        priceBreakdown: rate.priceBreakdown.map((line) => ({
          ...line,
          amount: Math.round(line.amount * scaleFactor),
        })),
        // Update partial penalty to match scaled total
        cancellationPolicy: {
          ...rate.cancellationPolicy,
          penaltyAmount:
            rate.cancellationPolicy.penaltyAmount !== null
              ? Math.round(rate.cancellationPolicy.penaltyAmount * scaleFactor)
              : null,
        },
      };
    });

    const payload: GetRatesResponse = {
      data: {
        rates:              scaledRates,
        restrictionMessage: null,
      },
      meta: {
        requestId: `mock-rates-${roomId}`,
        timestamp: new Date().toISOString(),
      },
    };

    return HttpResponse.json(payload);
  }),
];
