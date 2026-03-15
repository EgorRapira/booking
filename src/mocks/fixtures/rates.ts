/**
 * Rate fixtures — 3 rates per room covering all cancellation policy types.
 *
 * All prices are for the standard test stay: 3 nights, 2 adults.
 * Base nightly price per room:
 *   Deluxe King  →  €180 / night  (3 nights = €540  = 54 000 minor units)
 *   Superior Twin → €140 / night  (3 nights = €420  = 42 000 minor units)
 *   Junior Suite  → €280 / night  (3 nights = €840  = 84 000 minor units)
 *
 * Rate discount levels:
 *   Flexible (rate-flex-*)    — full price, FREE_CANCELLATION
 *   Advance Purchase (rate-adv-*) — 10% off, PARTIAL_REFUND, ADVANCE_PURCHASE_DAYS:7
 *   Non-Refundable (rate-nonref-*) — 20% off, NON_REFUNDABLE, MIN_STAY:2
 *
 * FR-021 coverage:
 *   - rate-adv-001 carries ADVANCE_PURCHASE_DAYS (value: 7) restriction
 *   - rate-nonref-001 carries MIN_STAY (value: 2) + CLOSED_TO_ARRIVAL restriction
 */
import type {
  RoomRate,
  CancellationPolicy,
  PriceLineItem,
  RateRestriction,
  RateInclusion,
} from "../../features/booking/types";

// ─── Cancellation policy builders ─────────────────────────────────────────────

const freeCancellation: CancellationPolicy = {
  summary: "Free cancellation until 48 hours before check-in",
  freeCancellationDeadline: "2026-06-13T12:00:00Z",
  penaltyAmount: null,
  penaltyPercent: null,
  policyType: "FREE_CANCELLATION",
};

const partialRefund: CancellationPolicy = {
  summary: "50% penalty if cancelled within 7 days of check-in",
  freeCancellationDeadline: "2026-06-08T12:00:00Z",
  penaltyAmount: null,   // populated per-rate below
  penaltyPercent: 50,
  policyType: "PARTIAL_REFUND",
};

const nonRefundable: CancellationPolicy = {
  summary: "Non-refundable — no cancellation after booking",
  freeCancellationDeadline: null,
  penaltyAmount: null,   // populated per-rate below (100% penalty = full amount)
  penaltyPercent: 100,
  policyType: "NON_REFUNDABLE",
};

// ─── Restriction builders ─────────────────────────────────────────────────────

const advancePurchaseDays7: RateRestriction = {
  type: "ADVANCE_PURCHASE_DAYS",
  label: "Must book at least 7 days in advance",
  value: 7,
};

const minStay2: RateRestriction = {
  type: "MIN_STAY",
  label: "Minimum stay: 2 nights",
  value: 2,
};

/** FR-021 — closed to arrival restriction example */
const closedToArrivalSunday: RateRestriction = {
  type: "CLOSED_TO_ARRIVAL",
  label: "No check-in on Sundays",
  value: null,
};

// ─── Inclusion builders ───────────────────────────────────────────────────────

const wifiInclusion: RateInclusion = {
  type: "WIFI",
  label: "Free Wi-Fi included",
  basis: "PER_ROOM",
};

const breakfastInclusion: RateInclusion = {
  type: "BREAKFAST",
  label: "Breakfast included",
  basis: "PER_PERSON",
};

// ─── Price breakdown builder ──────────────────────────────────────────────────

function buildBreakdown(
  basePerNight: number,
  nights: number,
  discountPercent = 0
): PriceLineItem[] {
  const baseTotal = basePerNight * nights;
  const lines: PriceLineItem[] = [
    {
      label: `Room rate × ${nights} nights`,
      amount: baseTotal,
      isDiscount: false,
      isMandatoryFee: false,
    },
  ];
  if (discountPercent > 0) {
    const discountAmount = Math.round(baseTotal * (discountPercent / 100));
    lines.push({
      label: `Discount (${discountPercent}%)`,
      amount: -discountAmount,
      isDiscount: true,
      isMandatoryFee: false,
    });
  }
  return lines;
}

// ─── Rate factory ─────────────────────────────────────────────────────────────

function makeRates(
  roomId: string,
  basePerNight: number,
  nights = 3
): RoomRate[] {
  const fullTotal = basePerNight * nights;
  const advTotal  = Math.round(fullTotal * 0.90);  // 10% off
  const nonrefTotal = Math.round(fullTotal * 0.80); // 20% off

  return [
    // ── Flexible (featured) ──────────────────────────────────────────────────
    {
      id:          `rate-flex-${roomId}`,
      roomId,
      name:        "Flexible Rate",
      description: "Our most flexible option. Cancel or modify up to 48 hours before arrival at no charge.",
      cancellationPolicy: freeCancellation,
      restrictions: [],
      inclusions:  [wifiInclusion],
      totalPrice:  fullTotal,
      pricePerNight: basePerNight,
      currency:    "EUR",
      taxesIncluded: true,
      priceBreakdown: buildBreakdown(basePerNight, nights, 0),
      bookByDateTime: null,
      isRefundable: true,
      isFeatured:  true,
    },

    // ── Advance Purchase ──────────────────────────────────────────────────────
    {
      id:          `rate-adv-${roomId}`,
      roomId,
      name:        "Advance Purchase",
      description: "Save 10% by booking at least 7 days ahead. 50% penalty applies within 7 days of arrival.",
      cancellationPolicy: {
        ...partialRefund,
        penaltyAmount: Math.round(advTotal * 0.5),
      },
      restrictions: [advancePurchaseDays7],
      inclusions:  [wifiInclusion, breakfastInclusion],
      totalPrice:  advTotal,
      pricePerNight: Math.round(advTotal / nights),
      currency:    "EUR",
      taxesIncluded: true,
      priceBreakdown: buildBreakdown(basePerNight, nights, 10),
      bookByDateTime: "2026-06-08T12:00:00Z",
      isRefundable: true,
      isFeatured:  false,
    },

    // ── Non-Refundable ────────────────────────────────────────────────────────
    {
      id:          `rate-nonref-${roomId}`,
      roomId,
      name:        "Non-Refundable",
      description: "Save 20% with our best-value non-refundable rate. Not eligible for cancellation or modification after booking.",
      cancellationPolicy: {
        ...nonRefundable,
        penaltyAmount: nonrefTotal,
      },
      /** FR-021: MIN_STAY + CLOSED_TO_ARRIVAL restrictions */
      restrictions: [minStay2, closedToArrivalSunday],
      inclusions:  [wifiInclusion],
      totalPrice:  nonrefTotal,
      pricePerNight: Math.round(nonrefTotal / nights),
      currency:    "EUR",
      taxesIncluded: true,
      priceBreakdown: buildBreakdown(basePerNight, nights, 20),
      bookByDateTime: null,
      isRefundable: false,
      isFeatured:  false,
    },
  ];
}

// ─── Per-room rate sets ───────────────────────────────────────────────────────

export const ratesForKing  = makeRates("room-king-001",  18_000);
export const ratesForTwin  = makeRates("room-twin-001",  14_000);
export const ratesForSuite = makeRates("room-suite-001", 28_000);

/** Flat lookup: rateId → RoomRate (across all rooms) */
export const mockRateMap: Record<string, RoomRate> = Object.fromEntries(
  [...ratesForKing, ...ratesForTwin, ...ratesForSuite].map((r) => [r.id, r])
);

/** All rates indexed by roomId */
export const mockRatesByRoom: Record<string, RoomRate[]> = {
  "room-king-001":  ratesForKing,
  "room-twin-001":  ratesForTwin,
  "room-suite-001": ratesForSuite,
};
