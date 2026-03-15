/**
 * Booking Engine — API Client
 *
 * All HTTP calls for the booking funnel.
 * Every function returns the unwrapped `data` field from ApiSuccessResponse<T>.
 * On error, throws a typed ApiError — callers / TanStack Query handle it.
 *
 * Architecture ref: /docs/Architecture.md § 5.2 – § 5.7
 *
 * TODO: Replace BASE_URL with the actual env variable once Vite is configured.
 * TODO: Add request interceptor for locale / currency headers when confirmed with API team.
 * TODO: Confirm with API team whether prices are minor currency units (assumed: yes).
 */

import type {
  ApiError,
  ApiErrorResponse,
  ApiSuccessResponse,
  SearchAvailabilityRequest,
  SearchAvailabilityResponse,
  GetRoomDetailsRequest,
  GetRoomDetailsResponse,
  GetRatesRequest,
  GetRatesResponse,
  GetExtrasRequest,
  GetExtrasResponse,
  CreateBookingRequest,
  CreateBookingResponse,
  GetConfirmationRequest,
  GetConfirmationResponse,
  RoomCategory,
  RoomRate,
  Extra,
  ExtraCategoryMeta,
  BookingConfirmation,
  RoomOccupancy,
  ISODate,
  CurrencyCode,
} from "../types";

// ─── Helpers ──────────────────────────────────────────────────────────────────

/**
 * Serialises RoomOccupancy[] to a JSON string for use as a single query param.
 * The format is `rooms=[{"adults":2,"childAges":[]}]`.
 * When the API team confirms a different format (e.g. index-based), update here only.
 */
function serializeRoomOccupancies(rooms: RoomOccupancy[]): string {
  return JSON.stringify(rooms);
}

// ─── Base client ──────────────────────────────────────────────────────────────

const BASE_URL = import.meta.env.VITE_API_BASE_URL as string;

/**
 * Core fetch wrapper.
 * - Attaches JSON content-type header on POST/PUT/PATCH.
 * - Parses the ApiSuccessResponse envelope and returns `data`.
 * - On non-2xx, parses the ApiErrorResponse envelope and throws ApiError.
 */
async function request<T>(
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  path: string,
  options?: {
    params?: Record<string, string | number | boolean | string[]>;
    body?: unknown;
  }
): Promise<T> {
  const url = new URL(`${BASE_URL}${path}`);

  if (options?.params) {
    for (const [key, value] of Object.entries(options.params)) {
      if (Array.isArray(value)) {
        // Defensive branch: all array params are pre-serialised by helpers
        // (e.g. serializeRoomOccupancies) before reaching here.
        url.searchParams.set(key, JSON.stringify(value));
      } else {
        url.searchParams.set(key, String(value));
      }
    }
  }

  const headers: HeadersInit = {
    "Accept": "application/json",
  };

  if (options?.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(url.toString(), {
    method,
    headers,
    body: options?.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (!response.ok) {
    let errorPayload: ApiErrorResponse;
    try {
      errorPayload = (await response.json()) as ApiErrorResponse;
    } catch {
      // API returned non-JSON error body (e.g. 502 from a proxy)
      throw {
        code: "SERVER_ERROR",
        message: `HTTP ${response.status}: ${response.statusText}`,
        status: response.status,
      } satisfies ApiError;
    }
    throw errorPayload.error;
  }

  const envelope = (await response.json()) as ApiSuccessResponse<T>;
  return envelope.data;
}

// ─── Endpoint 1 — Search Availability ────────────────────────────────────────

/**
 * GET /availability
 *
 * Fetches all room categories available for the requested occupancy and dates.
 * TanStack Query staleTime: 3 min. Refetch on window focus.
 *
 * @throws ApiError (VALIDATION_ERROR | SERVER_ERROR)
 */
export async function searchAvailability(
  params: SearchAvailabilityRequest
): Promise<SearchAvailabilityResponse["data"]> {
  return request<SearchAvailabilityResponse["data"]>("GET", "/availability", {
    params: {
      checkIn: params.checkIn,
      checkOut: params.checkOut,
      rooms: serializeRoomOccupancies(params.rooms),
      ...(params.locale && { locale: params.locale }),
      ...(params.currency && { currency: params.currency }),
      ...(params.promoCode && { promoCode: params.promoCode }),
    },
  });
}

/** Typed return shape for convenience */
export interface AvailabilityResult {
  rooms: RoomCategory[];
  nearestAvailableCheckIn: ISODate | null;
  hasAvailability: boolean;
  currency: CurrencyCode;
}

// ─── Endpoint 2 — Get Room Details ────────────────────────────────────────────

/**
 * GET /rooms/:roomId
 *
 * Returns full detail for a single room (full photo set, full amenity list).
 * TanStack Query staleTime: 10 min. Does not refetch on focus.
 *
 * @throws ApiError (NOT_FOUND | SERVER_ERROR)
 */
export async function getRoomDetails(
  params: GetRoomDetailsRequest
): Promise<GetRoomDetailsResponse["data"]> {
  return request<GetRoomDetailsResponse["data"]>(
    "GET",
    `/rooms/${encodeURIComponent(params.roomId)}`,
    {
      params: {
        ...(params.locale && { locale: params.locale }),
      },
    }
  );
}

// ─── Endpoint 3 — Get Rates for Room ──────────────────────────────────────────

/**
 * GET /rooms/:roomId/rates
 *
 * Returns all rates available for the room + search context.
 * Restriction checks are server-side.
 * TanStack Query staleTime: 2 min. Refetch on window focus.
 *
 * @throws ApiError (VALIDATION_ERROR | NOT_FOUND | MIN_STAY_NOT_MET | RATE_RESTRICTION | SERVER_ERROR)
 */
export async function getRates(
  params: GetRatesRequest
): Promise<{ rates: RoomRate[]; restrictionMessage: string | null }> {
  return request<GetRatesResponse["data"]>(
    "GET",
    `/rooms/${encodeURIComponent(params.roomId)}/rates`,
    {
      params: {
        checkIn: params.checkIn,
        checkOut: params.checkOut,
        rooms: serializeRoomOccupancies(params.rooms),
        ...(params.currency && { currency: params.currency }),
        ...(params.promoCode && { promoCode: params.promoCode }),
        ...(params.locale && { locale: params.locale }),
      },
    }
  );
}

// ─── Endpoint 4 — Get Available Extras ────────────────────────────────────────

/**
 * GET /extras
 *
 * Returns extras available for the current booking context.
 * totalForBooking is pre-calculated server-side.
 * TanStack Query staleTime: 10 min.
 *
 * Note: if no extras are available, the API returns { extras: [], categories: [] }
 * rather than an error. The ExtrasStep auto-skips in this case.
 *
 * @throws ApiError (VALIDATION_ERROR | NOT_FOUND | SERVER_ERROR)
 */
export async function getExtras(
  params: GetExtrasRequest
): Promise<{ extras: Extra[]; categories: ExtraCategoryMeta[] }> {
  return request<GetExtrasResponse["data"]>("GET", "/extras", {
    params: {
      checkIn: params.checkIn,
      checkOut: params.checkOut,
      rooms: serializeRoomOccupancies(params.rooms),
      roomId: params.roomId,
      rateId: params.rateId,
      ...(params.currency && { currency: params.currency }),
      ...(params.locale && { locale: params.locale }),
    },
  });
}

// ─── Endpoint 5 — Create Booking ──────────────────────────────────────────────

/**
 * POST /bookings
 *
 * Creates the booking. No payment step — hotel handles payment separately.
 * This is the only mutating endpoint. Uses TanStack Query useMutation.
 *
 * The quotedTotalPrice field allows the API to detect and reject price drift
 * that occurred between rate selection and submission.
 *
 * @throws ApiError (
 *   VALIDATION_ERROR | SESSION_EXPIRED | ROOM_UNAVAILABLE | RATE_UNAVAILABLE |
 *   RATE_PRICE_CHANGED | DUPLICATE_BOOKING | MIN_STAY_NOT_MET | SERVER_ERROR
 * )
 */
export async function createBooking(
  payload: CreateBookingRequest
): Promise<CreateBookingResponse["data"]> {
  return request<CreateBookingResponse["data"]>("POST", "/bookings", {
    body: payload,
  });
}

// ─── Supplementary — Get Confirmation ─────────────────────────────────────────

/**
 * GET /bookings/:bookingRef
 *
 * Fetches a completed booking by reference.
 * Used when the user refreshes the confirmation page or accesses it via shared URL.
 * TanStack Query staleTime: 30 min.
 *
 * @throws ApiError (NOT_FOUND | SERVER_ERROR)
 */
export async function getConfirmation(
  params: GetConfirmationRequest
): Promise<BookingConfirmation> {
  return request<GetConfirmationResponse["data"]>(
    "GET",
    `/bookings/${encodeURIComponent(params.bookingRef)}`,
    {
      params: {
        ...(params.email && { email: params.email }),
      },
    }
  );
}

// ─── TanStack Query key factories ─────────────────────────────────────────────
//
// Centralised query key definitions prevent key duplication across hooks.
// Import these in useQuery / useQueries calls — never hard-code strings.

export const bookingQueryKeys = {
  all: ["booking"] as const,

  availability: (params: SearchAvailabilityRequest) =>
    [...bookingQueryKeys.all, "availability", params] as const,

  roomDetail: (roomId: string, locale?: string) =>
    [...bookingQueryKeys.all, "room", roomId, locale] as const,

  rates: (params: GetRatesRequest) =>
    [...bookingQueryKeys.all, "rates", params] as const,

  extras: (params: GetExtrasRequest) =>
    [...bookingQueryKeys.all, "extras", params] as const,

  confirmation: (bookingRef: string) =>
    [...bookingQueryKeys.all, "confirmation", bookingRef] as const,
} as const;

// ─── Type guard for ApiError ──────────────────────────────────────────────────

/**
 * Narrows an unknown caught value to ApiError.
 * Use in catch blocks before accessing .code or .fieldErrors.
 *
 * @example
 * try { await createBooking(payload); }
 * catch (err) {
 *   if (isApiError(err)) { handleApiError(err); }
 * }
 */
export function isApiError(err: unknown): err is ApiError {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    "status" in err &&
    "message" in err
  );
}
