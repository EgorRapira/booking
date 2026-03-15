# Booking Engine — Technical Architecture

> **Stack:** React 19 · TypeScript · Vite · SCSS Modules · Custom UI Kit

---

## 1. Overview

### 1.1 Goals & Guiding Principles

### 1.2 High-Level Diagram

---

## 2. Project Structure

### 2.1 Directory Layout

### 2.2 Module Boundaries

---

## 3. State Management

### 3.1 Strategy

Zustand for global booking wizard state (see § 6 for full store shape).
TanStack Query for all server state (availability, rooms, rates, extras) — handles caching, background refetch, and loading/error states.
React local state for ephemeral UI (open/close modals, hover, accordion).

### 3.2 Global State Shape

See **§ 6 — Booking Store (Zustand)** for the complete annotated type definition.

### 3.3 Local / Server State

| Data | Owner | Cache TTL |
|---|---|---|
| Availability results | TanStack Query | 3 min |
| Room details | TanStack Query | 10 min |
| Rates for room+dates | TanStack Query | 2 min |
| Extras list | TanStack Query | 10 min |
| Booking draft | Zustand + sessionStorage | Session |
| Confirmation | TanStack Query (by ref) | 30 min |

---

## 4. Routing

### 4.1 Route Map

```
/                                    → Step 0: Search
/results                             → Step 1: Room Selection
/rates/:roomId                       → Step 2: Rate Selection
/extras                              → Step 3: Guests & Extras
/guest-details                       → Step 4: Guest Form
/confirmation/:bookingRef            → Step 5: Confirmation
```

All search params (`checkIn`, `checkOut`, `adults`, `children`, `rooms`) are carried as URL search params through Steps 0–4 for shareability and refresh recovery.

### 4.2 Navigation Guards

- Steps 1–4: redirect to Step 0 if `BookingStore.searchParams` is null.
- Step 2+: redirect to Step 1 if no `selectedRoom`.
- Step 3+: redirect to Step 2 if no `selectedRate`.
- Step 5: re-fetch confirmation from API by `:bookingRef` if navigated to directly.
- Step 5 → back: blocked (replace history entry on confirmation mount).

---

## 5. API Integration

See **§ 5 — API Contracts** below for full endpoint definitions.

### 5.2 Data Fetching Strategy

- All GET requests via TanStack Query `useQuery`.
- Booking creation via TanStack Query `useMutation`.
- Optimistic update on extras toggle (see store notes in § 6).
- Rate and availability data re-validated on window focus if stale (configurable per query).

### 5.3 Error Handling

All API responses follow a typed error envelope (see `ApiError` in § 4.1). The client maps HTTP status codes to typed `ApiErrorCode` values for UI branching (e.g. `ROOM_UNAVAILABLE` triggers a modal, `VALIDATION_ERROR` maps errors to form fields).

### 5.4 Mocking & Stubs (dev/test)

MSW (Mock Service Worker) handlers mirror every endpoint contract defined in § 5. Fixture data lives in `src/mocks/fixtures/`. The Vite dev server conditionally starts MSW via `VITE_USE_MOCKS=true`.

---

## 5. API Contracts

> All endpoints are RESTful JSON. Base URL: `VITE_API_BASE_URL`.
> All responses are wrapped in the standard envelope below.
> Dates are ISO 8601 strings (`YYYY-MM-DD`). Prices are integers in minor currency units (cents/pence) unless noted.

### 5.0 Shared Types & Envelope

```typescript
// ─── Shared primitives ──────────────────────────────────────────────────────

/** ISO 8601 date string: "YYYY-MM-DD" */
type ISODate = string;

/** ISO 8601 datetime string: "YYYY-MM-DDTHH:mm:ssZ" */
type ISODateTime = string;

/** Price in minor currency units (e.g. cents). Never use floats for money. */
type MinorCurrencyAmount = number;

/** BCP 47 language tag, e.g. "en-GB", "de-DE" */
type LanguageCode = string;

/** ISO 4217 currency code, e.g. "EUR", "GBP" */
type CurrencyCode = string;

/** ISO 3166-1 alpha-2 country code, e.g. "DE", "GB" */
type CountryCode = string;

// ─── Standard response envelope ─────────────────────────────────────────────

interface ApiSuccessResponse<T> {
  data: T;
  meta?: ResponseMeta;
}

interface ResponseMeta {
  /** Total items available (for paginated lists) */
  total?: number;
  requestId: string;
  /** Server-side timestamp of the response, used for client-side cache validation */
  timestamp: ISODateTime;
}

interface ApiErrorResponse {
  error: ApiError;
}

interface ApiError {
  code: ApiErrorCode;
  message: string;
  /** Field-level validation errors, keyed by field path */
  fieldErrors?: Record<string, string>;
  /** Original HTTP status code */
  status: number;
}

type ApiErrorCode =
  | "VALIDATION_ERROR"        // 400 — request payload invalid
  | "NOT_FOUND"               // 404 — room / rate / booking ref not found
  | "ROOM_UNAVAILABLE"        // 409 — room sold out since search
  | "RATE_UNAVAILABLE"        // 409 — rate no longer offered
  | "RATE_PRICE_CHANGED"      // 409 — price changed; new price returned in meta
  | "MIN_STAY_NOT_MET"        // 422 — stay duration < rate minimum
  | "RATE_RESTRICTION"        // 422 — closed to arrival / departure
  | "SESSION_EXPIRED"         // 401 — booking session timed out
  | "DUPLICATE_BOOKING"       // 409 — same guest / dates / room already booked
  | "SERVER_ERROR";           // 500 — unexpected server fault
```

---

### 5.1 Core Domain Entities

```typescript
// ─── Search ─────────────────────────────────────────────────────────────────

interface SearchParams {
  checkIn: ISODate;
  checkOut: ISODate;
  /** Per-room occupancy. Array length = number of rooms requested. */
  rooms: RoomOccupancy[];
  /** BCP 47 locale for display strings returned by the API */
  locale?: LanguageCode;
  currency?: CurrencyCode;
  /** Opaque promo/corporate rate code supplied by the hotel */
  promoCode?: string;
}

interface RoomOccupancy {
  adults: number;
  /** Ages of children in this room. Must have one entry per child. */
  childAges: number[];
}

// ─── Room ────────────────────────────────────────────────────────────────────

interface RoomCategory {
  id: string;
  name: string;
  description: string;
  /** Floor area in square metres */
  sizeSqm: number;
  /** Maximum total guests (adults + children) */
  maxOccupancy: number;
  maxAdults: number;
  maxChildren: number;
  bedConfiguration: BedConfiguration[];
  view: RoomView | null;
  floor: number | null;
  photos: RoomPhoto[];
  amenities: AmenityGroup[];
  /** Starting-from price for the queried dates, in minor currency units */
  priceFrom: MinorCurrencyAmount;
  currency: CurrencyCode;
  /** Units remaining at time of search; used for urgency display ("Only 2 left") */
  availableUnits: number;
  /** "AVAILABLE" | "LIMITED" (≤3 units) | "SOLD_OUT" */
  availabilityStatus: AvailabilityStatus;
}

type AvailabilityStatus = "AVAILABLE" | "LIMITED" | "SOLD_OUT";

interface BedConfiguration {
  type: BedType;
  count: number;
}

type BedType =
  | "KING"
  | "QUEEN"
  | "DOUBLE"
  | "TWIN"
  | "SINGLE"
  | "SOFA_BED"
  | "BUNK";

type RoomView =
  | "CITY"
  | "GARDEN"
  | "POOL"
  | "SEA"
  | "MOUNTAIN"
  | "COURTYARD"
  | "INTERNAL";

interface RoomPhoto {
  id: string;
  url: string;
  /** Srcset-compatible URL variants keyed by width in pixels */
  srcSet: Record<number, string>;
  altText: string;
  /** Used to render skeleton at correct aspect ratio before image loads */
  aspectRatio: number;
  isPrimary: boolean;
}

interface AmenityGroup {
  category: AmenityCategory;
  items: Amenity[];
}

type AmenityCategory =
  | "CONNECTIVITY"
  | "BATHROOM"
  | "CLIMATE"
  | "ENTERTAINMENT"
  | "WORKSPACE"
  | "FOOD_DRINK"
  | "ACCESSIBILITY"
  | "OUTDOOR"
  | "GENERAL";

interface Amenity {
  id: string;
  name: string;
  /** Icon identifier in the UI kit icon set */
  iconKey: string;
  isHighlighted: boolean;
}

// ─── Rate ────────────────────────────────────────────────────────────────────

interface RoomRate {
  id: string;
  roomId: string;
  name: string;
  description: string;
  cancellationPolicy: CancellationPolicy;
  restrictions: RateRestriction[];
  inclusions: RateInclusion[];
  /** Total price for the entire stay (all nights), minor currency units */
  totalPrice: MinorCurrencyAmount;
  /** Price per night (totalPrice / nights), minor currency units */
  pricePerNight: MinorCurrencyAmount;
  currency: CurrencyCode;
  /** Taxes and fees already included in totalPrice */
  taxesIncluded: boolean;
  /** Itemised breakdown; shown on summary page */
  priceBreakdown: PriceLineItem[];
  /** Deadline to book this rate, null if no deadline */
  bookByDateTime: ISODateTime | null;
  isRefundable: boolean;
  /** True if this rate is highlighted as "best value" by the API */
  isFeatured: boolean;
}

interface CancellationPolicy {
  /** Human-readable summary for display */
  summary: string;
  /** Deadline for free cancellation; null if non-refundable from booking */
  freeCancellationDeadline: ISODateTime | null;
  /** Penalty applied after the deadline (minor currency units) */
  penaltyAmount: MinorCurrencyAmount | null;
  /** Penalty expressed as a percentage of totalPrice; provided for display */
  penaltyPercent: number | null;
  policyType: CancellationPolicyType;
}

type CancellationPolicyType =
  | "FREE_CANCELLATION"
  | "PARTIAL_REFUND"
  | "NON_REFUNDABLE";

interface RateRestriction {
  type: RestrictionType;
  /** Human-readable display label */
  label: string;
  /** Numeric value where applicable (e.g. minStayNights = 3) */
  value: number | null;
}

type RestrictionType =
  | "MIN_STAY"
  | "MAX_STAY"
  | "CLOSED_TO_ARRIVAL"
  | "CLOSED_TO_DEPARTURE"
  | "ADVANCE_PURCHASE_DAYS"
  | "SPECIFIC_DAYS_ONLY";

interface RateInclusion {
  type: InclusionType;
  label: string;
  /** Per-person or per-room */
  basis: "PER_PERSON" | "PER_ROOM";
}

type InclusionType =
  | "BREAKFAST"
  | "HALF_BOARD"
  | "FULL_BOARD"
  | "ALL_INCLUSIVE"
  | "PARKING"
  | "AIRPORT_TRANSFER"
  | "SPA_ACCESS"
  | "EARLY_CHECKIN"
  | "LATE_CHECKOUT"
  | "WIFI";

interface PriceLineItem {
  label: string;
  amount: MinorCurrencyAmount;
  /** Negative amounts represent discounts */
  isDiscount: boolean;
  /** True for taxes, resort fees, city tax — not part of the base rate price */
  isMandatoryFee: boolean;
}

// ─── Extras ──────────────────────────────────────────────────────────────────

interface Extra {
  id: string;
  name: string;
  description: string;
  category: ExtraCategory;
  photos: RoomPhoto[];
  pricing: ExtraPricing;
  /** Whether this extra can be added multiple times (e.g. airport transfer × 2) */
  isQuantifiable: boolean;
  maxQuantity: number | null;
  /** False = shown in list but cannot be toggled off once added (mandatory fee — avoid) */
  isOptional: boolean;
  /** Availability window: null means available for all requested dates */
  availableDates: ISODate[] | null;
}

type ExtraCategory =
  | "FOOD_DRINK"
  | "TRANSPORT"
  | "WELLNESS"
  | "ACTIVITIES"
  | "ROOM_ENHANCEMENTS"
  | "ACCESSIBILITY"
  | "OTHER";

interface ExtraPricing {
  /** Price basis determines how totalPrice is derived */
  basis: ExtraPricingBasis;
  /** Unit price in minor currency units */
  unitPrice: MinorCurrencyAmount;
  currency: CurrencyCode;
  /**
   * Pre-calculated total for the booking context (current guests × nights).
   * Always show this prominently; show unitPrice + basis as secondary.
   */
  totalForBooking: MinorCurrencyAmount;
}

type ExtraPricingBasis =
  | "PER_STAY"        // flat fee for the entire stay
  | "PER_NIGHT"       // × number of nights
  | "PER_PERSON"      // × total guests
  | "PER_PERSON_PER_NIGHT"; // × guests × nights

// ─── Guest Form ──────────────────────────────────────────────────────────────

interface GuestFormData {
  firstName: string;
  lastName: string;
  email: string;
  /** Optional in MVP; collected for operational contact */
  phone: string | null;
  /** ISO 3166-1 alpha-2 */
  countryOfResidence: CountryCode;
  /**
   * Estimated check-in hour as a string slot (e.g. "14:00–15:00").
   * Comes from a select with API-provided or fixed slots, not a time picker.
   */
  estimatedArrivalSlot: string | null;
  specialRequests: string | null;
  /** If true, invoiceDetails must be provided */
  requiresInvoice: boolean;
  invoiceDetails: InvoiceDetails | null;
  loyaltyMemberNumber: string | null;
}

interface InvoiceDetails {
  companyName: string;
  vatNumber: string;
  /** Street address */
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  postalCode: string;
  country: CountryCode;
}

// ─── Booking Draft (in-progress wizard state) ────────────────────────────────

interface BookingDraft {
  /** Unique client-side session identifier for server-side draft persistence */
  sessionId: string;
  searchParams: SearchParams;
  selectedRoom: RoomCategory | null;
  selectedRate: RoomRate | null;
  selectedExtras: SelectedExtra[];
  guestForm: GuestFormData | null;
  /**
   * Snapshot of the total at the time the user reached the Guest Form step.
   * Used to detect server-side price changes before final submission.
   */
  quotedTotalPrice: MinorCurrencyAmount | null;
  currency: CurrencyCode;
}

interface SelectedExtra {
  extra: Extra;
  /** Always ≥ 1; defaults to 1 for non-quantifiable extras */
  quantity: number;
}

// ─── Booking Confirmation ─────────────────────────────────────────────────────

interface BookingConfirmation {
  bookingRef: string;
  status: BookingStatus;
  hotel: HotelSummary;
  room: RoomCategory;
  rate: RoomRate;
  extras: SelectedExtra[];
  guestDetails: BookingGuestSummary;
  checkIn: ISODate;
  checkOut: ISODate;
  nights: number;
  totalGuests: number;
  /** Final charged total, minor currency units */
  totalPrice: MinorCurrencyAmount;
  currency: CurrencyCode;
  priceBreakdown: PriceLineItem[];
  cancellationPolicy: CancellationPolicy;
  /** Datetime the booking was created */
  createdAt: ISODateTime;
  /** Confirmation email was dispatched to this address */
  confirmationEmailSentTo: string;
}

type BookingStatus =
  | "CONFIRMED"
  | "PENDING"       // awaiting hotel confirmation
  | "CANCELLED"
  | "FAILED";

interface HotelSummary {
  id: string;
  name: string;
  address: string;
  checkInTime: string;    // e.g. "15:00"
  checkOutTime: string;   // e.g. "11:00"
  phone: string;
  email: string;
}

/** Subset of GuestFormData safe to return in confirmation (no raw invoice data) */
interface BookingGuestSummary {
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
}
```

---

### 5.2 Endpoint 1 — Search Availability

```typescript
// GET /availability
//
// Fetches all room categories available for the requested occupancy and dates.
// Results are sorted by priceFrom ascending by default.
//
// Query parameters mirror SearchParams fields (serialised as query string).
// Cache: TanStack Query staleTime 3 min; refetch on window focus.

type SearchAvailabilityRequest = SearchParams; // sent as query params

type SearchAvailabilityResponse = ApiSuccessResponse<{
  rooms: RoomCategory[];
  /** Nearest available check-in if current dates have zero availability */
  nearestAvailableCheckIn: ISODate | null;
  /** True when at least one room is returned */
  hasAvailability: boolean;
  /** The currency in which all prices are returned */
  currency: CurrencyCode;
}>;

// Error responses:
// 400 VALIDATION_ERROR  — invalid dates, past check-in, checkout ≤ checkin
// 500 SERVER_ERROR
```

---

### 5.3 Endpoint 2 — Get Room Details

```typescript
// GET /rooms/:roomId
//
// Returns full detail for a single room category (full photo set, full amenity list).
// Used when the user opens the room detail drawer/modal.
// Cache: TanStack Query staleTime 10 min; does not refetch on focus.

interface GetRoomDetailsRequest {
  roomId: string;
  /** Pass-through so API can return localised display strings */
  locale?: LanguageCode;
}

type GetRoomDetailsResponse = ApiSuccessResponse<RoomCategory>;

// Error responses:
// 404 NOT_FOUND         — roomId does not exist
// 500 SERVER_ERROR
```

---

### 5.4 Endpoint 3 — Get Rates for Room

```typescript
// GET /rooms/:roomId/rates
//
// Returns all rates available for the given room and search context.
// Must be called with the full search context so restriction checks are server-side.
// Cache: TanStack Query staleTime 2 min; refetch on window focus.

interface GetRatesRequest {
  roomId: string;
  checkIn: ISODate;
  checkOut: ISODate;
  rooms: RoomOccupancy[];
  currency?: CurrencyCode;
  promoCode?: string;
  locale?: LanguageCode;
}

type GetRatesResponse = ApiSuccessResponse<{
  rates: RoomRate[];
  /**
   * Indicates if the requested stay violates a property-level restriction
   * (e.g. all rates require min stay not met).
   * When true, rates array will be empty and this field explains why.
   */
  restrictionMessage: string | null;
}>;

// Error responses:
// 400 VALIDATION_ERROR  — invalid date range
// 404 NOT_FOUND         — roomId does not exist
// 422 MIN_STAY_NOT_MET  — stay shorter than all available rates' minimum
// 422 RATE_RESTRICTION  — closed to arrival/departure on requested dates
// 500 SERVER_ERROR
```

---

### 5.5 Endpoint 4 — Get Available Extras

```typescript
// GET /extras
//
// Returns all extras available for the current booking context.
// Pre-calculates totalForBooking based on supplied search context.
// Cache: TanStack Query staleTime 10 min.

interface GetExtrasRequest {
  checkIn: ISODate;
  checkOut: ISODate;
  rooms: RoomOccupancy[];
  /** Extras may differ by room type */
  roomId: string;
  rateId: string;
  currency?: CurrencyCode;
  locale?: LanguageCode;
}

type GetExtrasResponse = ApiSuccessResponse<{
  extras: Extra[];
  /** Grouped for display; groups are ordered by the API */
  categories: ExtraCategoryMeta[];
}>;

interface ExtraCategoryMeta {
  category: ExtraCategory;
  label: string;
  /** Ordered list of Extra ids belonging to this category */
  extraIds: string[];
}

// Error responses:
// 400 VALIDATION_ERROR  — missing required params
// 404 NOT_FOUND         — roomId / rateId not found
// 500 SERVER_ERROR
// Note: if extras are unavailable, the API returns { extras: [], categories: [] }
// rather than an error — the client skips the extras step in this case.
```

---

### 5.6 Endpoint 5 — Create Booking

```typescript
// POST /bookings
//
// Creates the booking. No payment step — the hotel handles payment separately.
// This is the only mutating endpoint in the funnel.
// No caching. Uses TanStack Query useMutation.

interface CreateBookingRequest {
  sessionId: string;
  checkIn: ISODate;
  checkOut: ISODate;
  rooms: RoomOccupancy[];
  roomId: string;
  rateId: string;
  extras: Array<{
    extraId: string;
    quantity: number;
  }>;
  guest: GuestFormData;
  /**
   * Price the user was shown at review step.
   * API uses this to detect and reject price changes before confirming.
   */
  quotedTotalPrice: MinorCurrencyAmount;
  currency: CurrencyCode;
  locale?: LanguageCode;
}

type CreateBookingResponse = ApiSuccessResponse<BookingConfirmation>;

// Error responses:
// 400 VALIDATION_ERROR  — fieldErrors map to GuestFormData keys
// 401 SESSION_EXPIRED   — sessionId no longer valid
// 409 ROOM_UNAVAILABLE  — room sold out since rate selection
// 409 RATE_UNAVAILABLE  — rate no longer offered
// 409 RATE_PRICE_CHANGED — price changed; meta.newPrice carries updated amount
//                          Client must re-confirm with user before retrying.
// 409 DUPLICATE_BOOKING — same guest / dates / room
// 422 MIN_STAY_NOT_MET  — should not happen if client validates; defensive check
// 500 SERVER_ERROR
```

---

### 5.7 Supplementary Endpoint — Get Confirmation

```typescript
// GET /bookings/:bookingRef
//
// Fetches a completed booking by reference. Used when the user refreshes
// the confirmation page or accesses it via a shared URL.
// Cache: TanStack Query staleTime 30 min.

interface GetConfirmationRequest {
  bookingRef: string;
  /** Optional: used to verify ownership without auth */
  email?: string;
}

type GetConfirmationResponse = ApiSuccessResponse<BookingConfirmation>;

// Error responses:
// 404 NOT_FOUND  — bookingRef does not exist or email does not match
// 500 SERVER_ERROR
```

---

## 6. Booking Store (Zustand)

```typescript
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

// ─── Step enum ───────────────────────────────────────────────────────────────

/**
 * Numeric step values map directly to route depth and progress indicator index.
 * SEARCH = 0 intentionally so truthiness checks on step > 0 work naturally.
 */
type BookingStep =
  | 0  // SEARCH
  | 1  // ROOM_SELECTION
  | 2  // RATE_SELECTION
  | 3  // GUESTS_AND_EXTRAS
  | 4  // GUEST_FORM
  | 5; // CONFIRMATION

// ─── Async operation status ───────────────────────────────────────────────────

type AsyncStatus = "idle" | "loading" | "success" | "error";

// ─── Form dirty tracking ──────────────────────────────────────────────────────

/** Tracks which GuestFormData fields have been touched (blurred at least once) */
type GuestFormTouched = Partial<Record<keyof GuestFormData, boolean>>;

/** Tracks field-level validation errors; keyed by GuestFormData field name */
type GuestFormErrors = Partial<Record<keyof GuestFormData, string>>;

// ─── Price change alert ───────────────────────────────────────────────────────

interface PriceChangedAlert {
  previousTotal: MinorCurrencyAmount;
  newTotal: MinorCurrencyAmount;
  currency: CurrencyCode;
}

// ─── Store state ──────────────────────────────────────────────────────────────

interface BookingState {
  // ── Navigation ──────────────────────────────────────────────────────────────

  currentStep: BookingStep;

  // ── Search (Step 0) ──────────────────────────────────────────────────────────

  searchParams: SearchParams | null;

  // ── Room Selection (Step 1) ───────────────────────────────────────────────────

  selectedRoom: RoomCategory | null;

  // ── Rate Selection (Step 2) ───────────────────────────────────────────────────

  selectedRate: RoomRate | null;

  // ── Guests & Extras (Step 3) ──────────────────────────────────────────────────

  /**
   * Selected extras with quantities.
   * Optimistic: toggling an extra updates this array immediately;
   * errors revert the entry and show a toast.
   */
  selectedExtras: SelectedExtra[];

  // ── Guest Form (Step 4) ───────────────────────────────────────────────────────

  guestForm: GuestFormData | null;
  guestFormTouched: GuestFormTouched;
  guestFormErrors: GuestFormErrors;

  // ── Submission ────────────────────────────────────────────────────────────────

  submissionStatus: AsyncStatus;
  submissionError: ApiError | null;
  /** Set when the API returns RATE_PRICE_CHANGED; cleared after user confirms */
  priceChangedAlert: PriceChangedAlert | null;

  // ── Confirmation (Step 5) ─────────────────────────────────────────────────────

  confirmation: BookingConfirmation | null;

  // ── Session ────────────────────────────────────────────────────────────────────

  /**
   * Client-generated UUID. Sent with CreateBookingRequest for server-side
   * idempotency and draft persistence.
   */
  sessionId: string;

  /**
   * Timestamp of last user interaction. Used by the session-timeout
   * warning timer (fire at T-2min).
   */
  lastActivityAt: ISODateTime;
}

// ─── Store actions ────────────────────────────────────────────────────────────

interface BookingActions {
  // ── Navigation ────────────────────────────────────────────────────────────────

  /** Advance to the next step. Validates prerequisites before advancing. */
  goToStep: (step: BookingStep) => void;

  // ── Step 0 ────────────────────────────────────────────────────────────────────

  setSearchParams: (params: SearchParams) => void;

  /**
   * Clears all downstream selections when search params change.
   * Called when the user modifies the search after Step 0.
   */
  resetFromSearch: () => void;

  // ── Step 1 ────────────────────────────────────────────────────────────────────

  selectRoom: (room: RoomCategory) => void;

  // ── Step 2 ────────────────────────────────────────────────────────────────────

  selectRate: (rate: RoomRate) => void;

  // ── Step 3 ────────────────────────────────────────────────────────────────────

  /**
   * Optimistically toggles an extra on/off.
   * Pass quantity = 0 to remove; quantity ≥ 1 to add/update.
   */
  toggleExtra: (extra: Extra, quantity: number) => void;

  /** Batch-replace the entire extras selection (used for revert on error) */
  setExtras: (extras: SelectedExtra[]) => void;

  // ── Step 4 ────────────────────────────────────────────────────────────────────

  setGuestFormField: <K extends keyof GuestFormData>(
    field: K,
    value: GuestFormData[K]
  ) => void;

  touchGuestFormField: (field: keyof GuestFormData) => void;

  setGuestFormErrors: (errors: GuestFormErrors) => void;

  clearGuestFormErrors: () => void;

  // ── Submission ────────────────────────────────────────────────────────────────

  setSubmissionStatus: (status: AsyncStatus, error?: ApiError) => void;

  confirmPriceChange: (newTotal: MinorCurrencyAmount) => void;

  dismissPriceChange: () => void;

  setConfirmation: (confirmation: BookingConfirmation) => void;

  // ── Session ────────────────────────────────────────────────────────────────────

  refreshActivity: () => void;

  resetSession: () => void;
}

// ─── Derived / selector helpers (not stored, computed on read) ────────────────

interface BookingSelectors {
  /**
   * Total price including selected extras.
   * Returns null if no rate selected yet.
   */
  totalPrice: (state: BookingState) => MinorCurrencyAmount | null;

  /**
   * Whether the user can proceed from the current step.
   * Used to enable/disable the primary CTA.
   */
  canAdvance: (state: BookingState) => boolean;

  /** True if the guest form has any validation errors */
  hasGuestFormErrors: (state: BookingState) => boolean;

  /** The BookingDraft snapshot sent to CreateBookingRequest */
  toBookingDraft: (state: BookingState) => BookingDraft | null;
}

// ─── Store factory type ───────────────────────────────────────────────────────

type BookingStore = BookingState & BookingActions;

// ─── Persistence config ───────────────────────────────────────────────────────

/**
 * Persisted to sessionStorage (not localStorage) so state is cleared
 * when the browser tab is closed. Only booking-critical fields are persisted;
 * transient UI state (submissionStatus, touched, errors) is excluded.
 */
type PersistedBookingState = Pick<
  BookingState,
  | "sessionId"
  | "searchParams"
  | "selectedRoom"
  | "selectedRate"
  | "selectedExtras"
  | "guestForm"
  | "currentStep"
  | "lastActivityAt"
>;

// ─── Store creation (illustrative — implementation in src/store/bookingStore.ts) ─

/*
export const useBookingStore = create<BookingStore>()(
  persist(
    (set, get) => ({
      // state
      currentStep: 0,
      searchParams: null,
      selectedRoom: null,
      selectedRate: null,
      selectedExtras: [],
      guestForm: null,
      guestFormTouched: {},
      guestFormErrors: {},
      submissionStatus: "idle",
      submissionError: null,
      priceChangedAlert: null,
      confirmation: null,
      sessionId: crypto.randomUUID(),
      lastActivityAt: new Date().toISOString(),

      // actions
      goToStep: (step) => set({ currentStep: step }),
      setSearchParams: (params) => set({ searchParams: params }),
      resetFromSearch: () =>
        set({
          selectedRoom: null,
          selectedRate: null,
          selectedExtras: [],
          guestForm: null,
          guestFormTouched: {},
          guestFormErrors: {},
          submissionStatus: "idle",
          submissionError: null,
          priceChangedAlert: null,
          currentStep: 1,
        }),
      selectRoom: (room) => set({ selectedRoom: room, selectedRate: null }),
      selectRate: (rate) => set({ selectedRate: rate }),
      toggleExtra: (extra, quantity) =>
        set((state) => {
          const existing = state.selectedExtras.findIndex(
            (e) => e.extra.id === extra.id
          );
          if (quantity === 0) {
            return {
              selectedExtras: state.selectedExtras.filter(
                (e) => e.extra.id !== extra.id
              ),
            };
          }
          if (existing >= 0) {
            const updated = [...state.selectedExtras];
            updated[existing] = { extra, quantity };
            return { selectedExtras: updated };
          }
          return {
            selectedExtras: [...state.selectedExtras, { extra, quantity }],
          };
        }),
      setExtras: (extras) => set({ selectedExtras: extras }),
      setGuestFormField: (field, value) =>
        set((state) => ({
          guestForm: { ...(state.guestForm ?? {} as GuestFormData), [field]: value },
        })),
      touchGuestFormField: (field) =>
        set((state) => ({
          guestFormTouched: { ...state.guestFormTouched, [field]: true },
        })),
      setGuestFormErrors: (errors) => set({ guestFormErrors: errors }),
      clearGuestFormErrors: () => set({ guestFormErrors: {} }),
      setSubmissionStatus: (status, error) =>
        set({ submissionStatus: status, submissionError: error ?? null }),
      confirmPriceChange: (newTotal) =>
        set((state) => ({
          selectedRate: state.selectedRate
            ? { ...state.selectedRate, totalPrice: newTotal }
            : null,
          priceChangedAlert: null,
        })),
      dismissPriceChange: () => set({ priceChangedAlert: null }),
      setConfirmation: (confirmation) =>
        set({ confirmation, currentStep: 5, submissionStatus: "success" }),
      refreshActivity: () =>
        set({ lastActivityAt: new Date().toISOString() }),
      resetSession: () =>
        set({
          sessionId: crypto.randomUUID(),
          searchParams: null,
          selectedRoom: null,
          selectedRate: null,
          selectedExtras: [],
          guestForm: null,
          guestFormTouched: {},
          guestFormErrors: {},
          submissionStatus: "idle",
          submissionError: null,
          priceChangedAlert: null,
          confirmation: null,
          currentStep: 0,
          lastActivityAt: new Date().toISOString(),
        }),
    }),
    {
      name: "booking-session",
      storage: createJSONStorage(() => sessionStorage),
      partialize: (state): PersistedBookingState => ({
        sessionId: state.sessionId,
        searchParams: state.searchParams,
        selectedRoom: state.selectedRoom,
        selectedRate: state.selectedRate,
        selectedExtras: state.selectedExtras,
        guestForm: state.guestForm,
        currentStep: state.currentStep,
        lastActivityAt: state.lastActivityAt,
      }),
    }
  )
);
*/
```

---

## 7. Performance

### 7.1 Code Splitting & Lazy Loading

_To be defined._

### 7.2 Asset Optimisation

_To be defined._

### 7.3 Caching Strategy

TanStack Query stale times are defined per query in § 5. Room photos use `srcSet` for responsive loading. All photo URLs should be served via a CDN with cache-control headers.

---

## 8. Testing Strategy

### 8.1 Unit Tests

_To be defined._

### 8.2 Integration / Component Tests

_To be defined._

### 8.3 E2E Tests

_To be defined._

---

## 9. Build & Deployment

### 9.1 Vite Configuration

_To be defined._

### 9.2 Environment Variables

| Variable | Description |
|---|---|
| `VITE_API_BASE_URL` | Base URL for all API requests |
| `VITE_USE_MOCKS` | `"true"` to start MSW in development |
| `VITE_SESSION_TIMEOUT_MS` | Session inactivity timeout in milliseconds |
| `VITE_SESSION_WARN_BEFORE_MS` | How early to show the session expiry warning |

### 9.3 CI/CD Pipeline

_To be defined._

---

## 10. Security Considerations

- All API requests over HTTPS only; `VITE_API_BASE_URL` must never be `http://` in production.
- No sensitive guest data (email, phone, invoice details) stored in `localStorage`; `sessionStorage` only.
- `sessionStorage` is cleared on tab close; no long-lived PII in the browser.
- `quotedTotalPrice` sent with `CreateBookingRequest` is validated server-side to prevent price manipulation.
- `promoCode` values are never logged or stored client-side beyond the active session.
- Form fields have correct `autocomplete` attributes to enable OS autofill without leaking to other origins.

---

## 11. Open Questions & ADRs

- **ADR-001 (open):** Zustand vs React Context for booking store — Zustand chosen for devtools support and selector-based re-render control. To be confirmed.
- **ADR-002 (open):** TanStack Query vs SWR — TanStack Query preferred for mutation support and per-query config. To be confirmed.
- **ADR-003 (open):** Are prices returned in minor currency units (cents) or decimals? Assumed minor units above; confirm with API team.
- **ADR-004 (open):** Does the API return `totalForBooking` on extras or does the client calculate it? Assumed server-side above to avoid currency arithmetic on the client.
- **ADR-005 (open):** Multi-room booking scope — interfaces support it (`rooms: RoomOccupancy[]`) but the UI flow for it is TBD.
- **ADR-006 (open):** Session management — does the API issue a session token on first search, or is `sessionId` purely client-generated for idempotency?

---

## 12. Revision History

| Version | Date | Author | Notes |
|---------|------|--------|-------|
| 1.0 | 2026-03-14 | Senior Backend/Frontend Architect | Full data layer: TypeScript entities, API contracts, Zustand store |
