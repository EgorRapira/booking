/**
 * MSW handler — GET /extras
 *
 * Scenarios:
 *
 *  Happy path    — returns 5 extras across 3 categories
 *
 *  Empty extras  — triggered when rateId ends with "nonref"
 *                  (simulates a rate that offers no extras).
 *                  Returns { extras: [], categories: [] } — NOT a 404.
 *                  ExtrasStep should auto-skip in this case (FR-027).
 */
import { http, HttpResponse } from "msw";
import type { GetExtrasResponse } from "../../features/booking/types";
import { mockExtras, mockExtraCategories } from "../fixtures/extras";

export const extrasHandlers = [
  http.get("*/extras", ({ request }) => {
    const url    = new URL(request.url);
    const rateId = url.searchParams.get("rateId") ?? "";

    // ── Empty extras — non-refundable rates carry no add-ons in mock ──────
    if (rateId.includes("nonref")) {
      const payload: GetExtrasResponse = {
        data: { extras: [], categories: [] },
        meta: { requestId: "mock-extras-empty", timestamp: new Date().toISOString() },
      };
      return HttpResponse.json(payload);
    }

    // ── Happy path ─────────────────────────────────────────────────────────
    const payload: GetExtrasResponse = {
      data: {
        extras:     mockExtras,
        categories: mockExtraCategories,
      },
      meta: {
        requestId: "mock-extras-full",
        timestamp: new Date().toISOString(),
      },
    };

    return HttpResponse.json(payload);
  }),
];
