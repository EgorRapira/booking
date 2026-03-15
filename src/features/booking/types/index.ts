/**
 * Booking Engine — Domain Types
 *
 * Single source of truth for every TypeScript type used in the booking funnel.
 * All other modules import from here; never duplicate types inline.
 *
 * Rules:
 *  - No `any`. No implicit `any`.
 *  - Prices are always MinorCurrencyAmount (integer cents). Never floats.
 *  - Dates are always ISODate strings ("YYYY-MM-DD").
 *  - Every exported interface/type has a JSDoc comment.
 *  - Every field in every interface has a JSDoc comment.
 *
 * Architecture ref: /docs/Architecture.md §5
 */

// ─── Shared primitives ────────────────────────────────────────────────────────

/** ISO 8601 date string: "YYYY-MM-DD". Never pass raw Date objects across boundaries. */
export type ISODate = string;

/** ISO 8601 datetime string: "YYYY-MM-DDTHH:mm:ssZ". Used for timestamps and deadlines. */
export type ISODateTime = string;

/**
 * Price in minor currency units (e.g. Euro cents, GBP pence).
 * Always an integer. Division by 100 happens ONLY in utils/price.ts at render time.
 * Never store or pass prices as floats.
 */
export type MinorCurrencyAmount = number;

/** BCP 47 language tag, e.g. "en-GB", "de-DE". Used for Intl formatting and API localisation. */
export type LanguageCode = string;

/** ISO 4217 currency code, e.g. "EUR", "GBP", "USD". */
export type CurrencyCode = string;

/** ISO 3166-1 alpha-2 country code, e.g. "DE", "GB", "US". */
export type CountryCode = string;

// ─── API response envelope ────────────────────────────────────────────────────

/**
 * Standard success envelope wrapping every API response body.
 * Consumers receive the unwrapped `data` field — the envelope is parsed in bookingApi.ts.
 */
export interface ApiSuccessResponse<T> {
  /** The typed payload returned by the endpoint. */
  data: T;
  /** Optional metadata about the response (pagination, request tracing). */
  meta?: ResponseMeta;
}

/** Metadata attached to every API success response. */
export interface ResponseMeta {
  /** Total items available when the response represents a paginated list. */
  total?: number;
  /** Unique identifier for this request, used for tracing and support. */
  requestId: string;
  /** Server-side timestamp of the response, used for client-side cache validation. */
  timestamp: ISODateTime;
}

/** Standard error envelope. All non-2xx responses have this shape. */
export interface ApiErrorResponse {
  /** Typed error descriptor. */
  error: ApiError;
}

/**
 * Typed API error thrown by the bookingApi fetch wrapper.
 * Use `isApiError(err)` to narrow `unknown` caught values.
 */
export interface ApiError {
  /** Machine-readable code that drives UI branching (modals, field errors, redirects). */
  code: ApiErrorCode;
  /** Human-readable description for logging and debugging. Never show raw to the user. */
  message: string;
  /**
   * Field-level validation errors, keyed by dot-notated field path (e.g. "guest.email").
   * Present only when code === "VALIDATION_ERROR".
   */
  fieldErrors?: Record<string, string>;
  /** Original HTTP status code. */
  status: number;
  /**
   * Arbitrary extra data for specific error codes.
   * RATE_PRICE_CHANGED sets `meta.newPrice: number` (minor currency units).
   */
  meta?: Record<string, unknown>;
}

/**
 * Exhaustive union of machine-readable API error codes.
 * Each code maps to a distinct UI recovery path.
 */
export type ApiErrorCode =
  | "VALIDATION_ERROR"    // 400 — request payload invalid
  | "NOT_FOUND"           // 404 — room / rate / booking ref not found
  | "ROOM_UNAVAILABLE"    // 409 — room sold out since the search
  | "RATE_UNAVAILABLE"    // 409 — rate no longer offered
  | "RATE_PRICE_CHANGED"  // 409 — price changed; new price returned in ApiError.meta
  | "MIN_STAY_NOT_MET"    // 422 — stay duration < rate minimum nights
  | "RATE_RESTRICTION"    // 422 — closed to arrival / departure on the requested dates
  | "SESSION_EXPIRED"     // 401 — booking session timed out
  | "DUPLICATE_BOOKING"   // 409 — same guest / dates / room already confirmed
  | "SERVER_ERROR";       // 500 — unexpected server fault

// ─── Search ───────────────────────────────────────────────────────────────────

/**
 * The search context entered by the guest in Step 0.
 * Carried as URL search params through all subsequent steps for shareability
 * and page-refresh recovery.
 */
export interface SearchParams {
  /** First night of the stay, inclusive ("YYYY-MM-DD"). Must not be in the past. */
  checkIn: ISODate;
  /** Departure date, exclusive — the last night + 1 ("YYYY-MM-DD"). Must be after checkIn. */
  checkOut: ISODate;
  /** Per-room occupancy. Array length equals the number of rooms requested. */
  rooms: RoomOccupancy[];
  /** BCP 47 locale for display strings returned by the API. Defaults to "en-GB" if omitted. */
  locale?: LanguageCode;
  /** ISO 4217 currency in which prices should be returned. Defaults to hotel base currency. */
  currency?: CurrencyCode;
  /** Opaque promo or corporate rate code supplied by the hotel. Not logged or stored beyond session. */
  promoCode?: string;
}

/** Occupancy spec for a single room within a multi-room search request. */
export interface RoomOccupancy {
  /** Number of adult guests in this room. Must be ≥ 1. */
  adults: number;
  /**
   * Ages of child guests in this room at time of check-in.
   * Must have exactly one entry per child (empty array = adults only).
   */
  childAges: number[];
}

// ─── Room ─────────────────────────────────────────────────────────────────────

/**
 * A room category returned by the availability search.
 * Represents a class of rooms (e.g. "Deluxe King"), not an individual room.
 */
export interface RoomCategory {
  /** Unique identifier for the room category, stable across requests. */
  id: string;
  /** Display name shown on room cards and detail views (e.g. "Deluxe King Room"). */
  name: string;
  /** Marketing description shown below the room name. */
  description: string;
  /** Floor area of the room in square metres. */
  sizeSqm: number;
  /** Maximum total guests (adults + children) allowed in this room. */
  maxOccupancy: number;
  /** Maximum number of adult guests allowed. */
  maxAdults: number;
  /** Maximum number of child guests allowed. */
  maxChildren: number;
  /** All bed types in the room with their counts. */
  bedConfiguration: BedConfiguration[];
  /** View from the primary window; null when the hotel has not specified one. */
  view: RoomView | null;
  /** Floor number; null when not applicable or not specified. */
  floor: number | null;
  /** Ordered photo gallery. The first photo with isPrimary=true is shown as the hero image. */
  photos: RoomPhoto[];
  /** Grouped amenity lists. Each group corresponds to an amenity category. */
  amenities: AmenityGroup[];
  /** Starting-from price for the queried dates, in minor currency units. */
  priceFrom: MinorCurrencyAmount;
  /** ISO 4217 currency code that applies to all prices on this room. */
  currency: CurrencyCode;
  /** Units remaining at time of search. Used for urgency messaging ("Only 2 left!"). */
  availableUnits: number;
  /** Availability classification driving CTA state and badge display. */
  availabilityStatus: AvailabilityStatus;
}

/** Availability classification for a room category at the time of search. */
export type AvailabilityStatus =
  | "AVAILABLE"  // Normal availability
  | "LIMITED"    // ≤3 units remaining — show urgency badge
  | "SOLD_OUT";  // No units available — CTA disabled

/** One bed type with its count within a room configuration. */
export interface BedConfiguration {
  /** Category of bed (e.g. KING, TWIN). */
  type: BedType;
  /** Number of beds of this type in the room. */
  count: number;
}

/** All bed types that may appear in a room. */
export type BedType =
  | "KING"
  | "QUEEN"
  | "DOUBLE"
  | "TWIN"
  | "SINGLE"
  | "SOFA_BED"
  | "BUNK";

/** View direction / scene from the primary window of the room. */
export type RoomView =
  | "CITY"
  | "GARDEN"
  | "POOL"
  | "SEA"
  | "MOUNTAIN"
  | "COURTYARD"
  | "INTERNAL";

/** A single photo asset in a room's gallery. */
export interface RoomPhoto {
  /** Unique identifier for the photo asset, stable across requests. */
  id: string;
  /** Default image URL used as src fallback when srcSet is unavailable. */
  url: string;
  /** Responsive URL variants keyed by width in pixels (e.g. {640: "…640w.jpg", 1280: "…"}). */
  srcSet: Record<number, string>;
  /** Accessible alternative text for screen readers. */
  altText: string;
  /** Intrinsic width/height ratio (width ÷ height). Used to size skeletons correctly. */
  aspectRatio: number;
  /** True for the hero image shown first on the card and in the lightbox. */
  isPrimary: boolean;
}

/** A group of amenities sharing a category, for sectioned display. */
export interface AmenityGroup {
  /** Category slug used to select the section heading and icon style. */
  category: AmenityCategory;
  /** Amenities belonging to this category, ordered for display. */
  items: Amenity[];
}

/** Top-level amenity categories used to group items under section headings. */
export type AmenityCategory =
  | "CONNECTIVITY"
  | "BATHROOM"
  | "CLIMATE"
  | "ENTERTAINMENT"
  | "WORKSPACE"
  | "FOOD_DRINK"
  | "ACCESSIBILITY"
  | "OUTDOOR"
  | "GENERAL";

/** A single amenity feature of a room. */
export interface Amenity {
  /** Unique identifier for this amenity. */
  id: string;
  /** Human-readable label displayed next to the icon (e.g. "Free Wi-Fi"). */
  name: string;
  /** Icon identifier in the UI kit icon set. */
  iconKey: string;
  /**
   * True for amenities that should be surfaced prominently on the room card.
   * The component shows the first 5 highlighted amenities in truncated view.
   */
  isHighlighted: boolean;
}

// ─── Rate ─────────────────────────────────────────────────────────────────────

/** A rate plan available for a room category within the searched dates and occupancy. */
export interface RoomRate {
  /** Unique identifier for this rate plan, stable across requests. */
  id: string;
  /** ID of the room category this rate belongs to. */
  roomId: string;
  /** Display name of the rate plan (e.g. "Flexible Rate", "Advance Purchase"). */
  name: string;
  /** Marketing description of the rate plan shown on the rate card. */
  description: string;
  /** Cancellation terms for this rate. */
  cancellationPolicy: CancellationPolicy;
  /** Stay restrictions applicable to this rate. Empty array = no restrictions. */
  restrictions: RateRestriction[];
  /** Inclusions bundled into the rate price (e.g. breakfast, parking). */
  inclusions: RateInclusion[];
  /** Total price for the entire stay (all nights), minor currency units. */
  totalPrice: MinorCurrencyAmount;
  /** Average price per night (totalPrice ÷ nights), minor currency units. */
  pricePerNight: MinorCurrencyAmount;
  /** ISO 4217 currency code that applies to all prices on this rate. */
  currency: CurrencyCode;
  /** True when taxes and service fees are already included in totalPrice. */
  taxesIncluded: boolean;
  /** Itemised price breakdown shown on the summary and confirmation pages. */
  priceBreakdown: PriceLineItem[];
  /** Deadline to book this rate at the current price. Null = no deadline. */
  bookByDateTime: ISODateTime | null;
  /** True when the guest can receive at least a partial refund on cancellation. */
  isRefundable: boolean;
  /** True when this rate is highlighted by the API as the best-value option. */
  isFeatured: boolean;
}

/** Cancellation terms for a rate plan. */
export interface CancellationPolicy {
  /** Human-readable summary for display (e.g. "Free cancellation until 14 Mar 2026"). */
  summary: string;
  /** Deadline for penalty-free cancellation. Null = non-refundable from the moment of booking. */
  freeCancellationDeadline: ISODateTime | null;
  /** Penalty amount charged after the free-cancellation deadline, minor currency units. Null = non-refundable. */
  penaltyAmount: MinorCurrencyAmount | null;
  /** Penalty as a percentage of totalPrice. Provided for display alongside the amount. */
  penaltyPercent: number | null;
  /** Classification used to colour the CancellationBadge. */
  policyType: CancellationPolicyType;
}

/** Cancellation policy classification driving badge colour and messaging. */
export type CancellationPolicyType =
  | "FREE_CANCELLATION"  // Green — no penalty within the deadline
  | "PARTIAL_REFUND"     // Amber — partial penalty applies
  | "NON_REFUNDABLE";    // Red — no refund under any circumstances

/**
 * A restriction that limits when or how a rate may be booked.
 * Displayed as chips on the rate card; violations disable the rate CTA.
 */
export interface RateRestriction {
  /** Machine-readable type used to select the icon and compute violation state. */
  type: RestrictionType;
  /** Human-readable label shown on the restriction chip. */
  label: string;
  /** Numeric value where applicable (e.g. 3 for "Min. 3 nights"). Null for boolean restrictions. */
  value: number | null;
}

/** All restriction types that may appear on a rate plan. */
export type RestrictionType =
  | "MIN_STAY"             // Minimum nights — nights < value blocks the rate
  | "MAX_STAY"             // Maximum nights — nights > value blocks the rate
  | "CLOSED_TO_ARRIVAL"    // Check-in on the requested date is not permitted
  | "CLOSED_TO_DEPARTURE"  // Check-out on the requested date is not permitted
  | "ADVANCE_PURCHASE_DAYS"// Must be booked at least `value` days before check-in
  | "SPECIFIC_DAYS_ONLY";  // Rate available only on specific days of the week

/** A service or feature included in the rate price (e.g. breakfast). */
export interface RateInclusion {
  /** Machine-readable type used to select the inclusion icon. */
  type: InclusionType;
  /** Human-readable label displayed on the inclusion chip. */
  label: string;
  /** Whether the inclusion is priced per person or per room (informational). */
  basis: "PER_PERSON" | "PER_ROOM";
}

/** All inclusion types that may appear on a rate plan. */
export type InclusionType =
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

/** A single line item in an itemised price breakdown. */
export interface PriceLineItem {
  /** Display label for this line (e.g. "Room × 3 nights", "City tax"). */
  label: string;
  /** Amount in minor currency units. Negative values represent discounts. */
  amount: MinorCurrencyAmount;
  /** True when this line represents a discount or reduction. */
  isDiscount: boolean;
  /** True for taxes, resort fees, city tax — not part of the base rate price. */
  isMandatoryFee: boolean;
}

// ─── Extras ───────────────────────────────────────────────────────────────────

/**
 * An optional add-on the guest can include with their booking (e.g. airport transfer).
 * Non-optional extras (mandatory fees) must NOT appear in the extras step.
 */
export interface Extra {
  /** Unique identifier for this extra, stable across requests. */
  id: string;
  /** Display name of the extra (e.g. "Airport Transfer", "Romantic Package"). */
  name: string;
  /** Marketing description shown on the extra card. */
  description: string;
  /** Category used to group extras under section headings. */
  category: ExtraCategory;
  /** Photo gallery for the extra. May be empty. */
  photos: RoomPhoto[];
  /** Pricing details including unit price, basis, and pre-calculated booking total. */
  pricing: ExtraPricing;
  /** True when the guest may add this extra multiple times (e.g. airport transfer × 2). */
  isQuantifiable: boolean;
  /** Maximum quantity the guest may add. Null = unlimited. */
  maxQuantity: number | null;
  /**
   * False for mandatory fees. Mandatory extras must NOT be surfaced in the extras step —
   * they are added automatically and shown only in the price breakdown.
   */
  isOptional: boolean;
  /** Dates on which this extra is available. Null = available for all requested dates. */
  availableDates: ISODate[] | null;
}

/** Top-level extra categories used to group add-ons under section headings. */
export type ExtraCategory =
  | "FOOD_DRINK"
  | "TRANSPORT"
  | "WELLNESS"
  | "ACTIVITIES"
  | "ROOM_ENHANCEMENTS"
  | "ACCESSIBILITY"
  | "OTHER";

/** Pricing details for a single extra, pre-calculated for the current booking context. */
export interface ExtraPricing {
  /** How the price is calculated (e.g. per stay, per person per night). */
  basis: ExtraPricingBasis;
  /** Unit price in minor currency units before multiplying by guests/nights. */
  unitPrice: MinorCurrencyAmount;
  /** ISO 4217 currency code for all prices on this extra. */
  currency: CurrencyCode;
  /**
   * Pre-calculated total for the current booking context (guests × nights × quantity=1).
   * Always show this figure prominently; show unitPrice + basis as secondary context.
   * This is server-side to avoid currency arithmetic on the client.
   */
  totalForBooking: MinorCurrencyAmount;
}

/** Pricing basis controls how totalForBooking is derived server-side. */
export type ExtraPricingBasis =
  | "PER_STAY"               // Flat fee — one charge for the entire stay
  | "PER_NIGHT"              // × number of nights
  | "PER_PERSON"             // × total guest count
  | "PER_PERSON_PER_NIGHT";  // × total guest count × number of nights

/**
 * Metadata for a group of extras sharing a category.
 * Returned by the API alongside the extras array to define display order.
 */
export interface ExtraCategoryMeta {
  /** Category slug corresponding to Extra.category. */
  category: ExtraCategory;
  /** Human-readable section heading (e.g. "Food & Drink"). */
  label: string;
  /** Ordered list of Extra IDs belonging to this category. */
  extraIds: string[];
}

/**
 * An extra that has been selected by the guest, with its quantity.
 * Also referred to as "ExtraSelection" in the UX spec.
 */
export interface SelectedExtra {
  /** Full Extra entity, kept in store to avoid re-lookups during price calculations. */
  extra: Extra;
  /** How many units the guest has selected. Always ≥ 1. Defaults to 1 for non-quantifiable extras. */
  quantity: number;
}

// ─── Guest Form ───────────────────────────────────────────────────────────────

/**
 * All data collected in Step 4 (Guest Form).
 * GuestFormErrors keys into this type; GuestFormTouched tracks blur state per field.
 */
export interface GuestFormData {
  /** Guest's given (first) name. Required. */
  firstName: string;
  /** Guest's family (last) name. Required. */
  lastName: string;
  /** Guest's email address. Required. Used to dispatch the confirmation email. */
  email: string;
  /** Phone number. Optional in MVP — collected for operational contact. Null if not provided. */
  phone: string | null;
  /** Guest's country of residence as an ISO 3166-1 alpha-2 code. Required. */
  countryOfResidence: CountryCode;
  /**
   * Estimated check-in time as a display slot string (e.g. "14:00–16:00").
   * Comes from a select with fixed slots, not a free-form time picker.
   * Null = guest has not specified.
   */
  estimatedArrivalSlot: string | null;
  /** Free-text field for special requests (e.g. "High floor, cot required"). Null if not provided. */
  specialRequests: string | null;
  /** When true, the invoice sub-form (invoiceDetails) must be completed. */
  requiresInvoice: boolean;
  /** Invoice billing details. Required when requiresInvoice is true; null otherwise. */
  invoiceDetails: InvoiceDetails | null;
  /** Loyalty programme membership number. Null if not a member or left blank. */
  loyaltyMemberNumber: string | null;
}

/** Billing details for an invoice request. Required when GuestFormData.requiresInvoice is true. */
export interface InvoiceDetails {
  /** Legal company name for the invoice header. */
  companyName: string;
  /** VAT / tax registration number. */
  vatNumber: string;
  /** Primary street address line. */
  addressLine1: string;
  /** Secondary address line (suite, floor, c/o). Null if not provided. */
  addressLine2: string | null;
  /** City or locality. */
  city: string;
  /** Postal or ZIP code. */
  postalCode: string;
  /** ISO 3166-1 alpha-2 country code for the billing address. */
  country: CountryCode;
}

// ─── Booking draft ────────────────────────────────────────────────────────────

/**
 * Snapshot of the in-progress booking wizard state.
 * Used to build the CreateBookingRequest payload; also returned by the
 * selectBookingDraft selector.
 */
export interface BookingDraft {
  /** Client-generated UUID for server-side idempotency. Regenerated on resetSession(). */
  sessionId: string;
  /** The search context that initiated this booking flow. */
  searchParams: SearchParams;
  /** Room selected in Step 1. Null until the guest selects a room. */
  selectedRoom: RoomCategory | null;
  /** Rate selected in Step 2. Null until the guest selects a rate. */
  selectedRate: RoomRate | null;
  /** Extras added in Step 3. Empty array when no extras are selected. */
  selectedExtras: SelectedExtra[];
  /** Guest details captured in Step 4. Null until the form is submitted. */
  guestForm: GuestFormData | null;
  /**
   * Total price snapshot at the time the guest reached Step 4.
   * Sent with CreateBookingRequest so the server can detect and reject price drift.
   * Null until the guest reaches Step 4.
   */
  quotedTotalPrice: MinorCurrencyAmount | null;
  /** ISO 4217 currency code for all prices in this draft. */
  currency: CurrencyCode;
}

// ─── Booking confirmation ─────────────────────────────────────────────────────

/**
 * The confirmed booking returned by POST /bookings on success.
 * Also fetched by GET /bookings/:bookingRef for the refresh / shared-link scenario.
 */
export interface BookingConfirmation {
  /** Hotel-issued unique booking reference (e.g. "BK-2026-00123"). */
  bookingRef: string;
  /** Current status of the booking. CONFIRMED is the success state. */
  status: BookingStatus;
  /** Identifying details of the hotel property. */
  hotel: HotelSummary;
  /** Full room category details as confirmed. */
  room: RoomCategory;
  /** Rate details as confirmed by the hotel. */
  rate: RoomRate;
  /** Extras included in the booking. */
  extras: SelectedExtra[];
  /** Subset of guest details safe to display on the confirmation screen. */
  guestDetails: BookingGuestSummary;
  /** Check-in date ("YYYY-MM-DD"). */
  checkIn: ISODate;
  /** Check-out date ("YYYY-MM-DD"). */
  checkOut: ISODate;
  /** Number of nights (derived from checkIn / checkOut). */
  nights: number;
  /** Total guest count across all rooms in the booking. */
  totalGuests: number;
  /** Final charged total, minor currency units. */
  totalPrice: MinorCurrencyAmount;
  /** ISO 4217 currency code in which the booking was charged. */
  currency: CurrencyCode;
  /** Itemised price breakdown shown on the confirmation page. */
  priceBreakdown: PriceLineItem[];
  /** Cancellation terms applicable to the confirmed booking. */
  cancellationPolicy: CancellationPolicy;
  /** Datetime the booking record was created on the server. */
  createdAt: ISODateTime;
  /** Email address to which the confirmation email was dispatched. */
  confirmationEmailSentTo: string;
}

/** Lifecycle status of a booking record. */
export type BookingStatus =
  | "CONFIRMED"  // Hotel has confirmed the booking — normal success state
  | "PENDING"    // Awaiting hotel confirmation (async flow)
  | "CANCELLED"  // Booking was cancelled after confirmation
  | "FAILED";    // Booking attempt failed at the hotel system level

/** Hotel property details included in the confirmation. */
export interface HotelSummary {
  /** Unique identifier for the hotel property. */
  id: string;
  /** Hotel trading name displayed in the confirmation header. */
  name: string;
  /** Full postal address for the ICS LOCATION field and guest reference. */
  address: string;
  /** Earliest permitted check-in time in local hotel time (e.g. "15:00"). */
  checkInTime: string;
  /** Latest permitted check-out time in local hotel time (e.g. "11:00"). */
  checkOutTime: string;
  /** Hotel front-desk telephone number. */
  phone: string;
  /** Hotel contact email address. */
  email: string;
}

/**
 * Subset of GuestFormData safe to return in API responses.
 * Invoice details, loyalty numbers, and other sensitive fields are excluded.
 */
export interface BookingGuestSummary {
  /** Guest's given name. */
  firstName: string;
  /** Guest's family name. */
  lastName: string;
  /** Email address the confirmation was sent to. */
  email: string;
  /** Phone number if provided; null otherwise. */
  phone: string | null;
}

// ─── API request / response types ─────────────────────────────────────────────

/** GET /availability — query parameters mirror SearchParams fields. */
export type SearchAvailabilityRequest = SearchParams;

/**
 * GET /availability — response payload.
 * Also referred to as "RoomAvailability" in the UX spec.
 */
export type SearchAvailabilityResponse = ApiSuccessResponse<{
  /** All room categories matching the search, sorted by priceFrom ascending. */
  rooms: RoomCategory[];
  /** Nearest available check-in when the requested dates have zero availability. Null when rooms are available. */
  nearestAvailableCheckIn: ISODate | null;
  /** True when at least one room is returned. False signals the no-availability state. */
  hasAvailability: boolean;
  /** ISO 4217 currency code in which all prices are returned. */
  currency: CurrencyCode;
}>;

/** GET /rooms/:roomId — query parameters. */
export interface GetRoomDetailsRequest {
  /** ID of the room category to fetch. */
  roomId: string;
  /** Pass-through so the API can return localised display strings. */
  locale?: LanguageCode;
}

/** GET /rooms/:roomId — response payload (full room detail). */
export type GetRoomDetailsResponse = ApiSuccessResponse<RoomCategory>;

/** GET /rooms/:roomId/rates — query parameters. */
export interface GetRatesRequest {
  /** ID of the room category for which rates are requested. */
  roomId: string;
  /** Check-in date for the rate query. */
  checkIn: ISODate;
  /** Check-out date for the rate query. */
  checkOut: ISODate;
  /** Occupancy context required for server-side restriction checks. */
  rooms: RoomOccupancy[];
  /** ISO 4217 currency code for price display. */
  currency?: CurrencyCode;
  /** Promo or corporate code to apply to the rate search. */
  promoCode?: string;
  /** Locale for display strings in rate names and descriptions. */
  locale?: LanguageCode;
}

/** GET /rooms/:roomId/rates — response payload. */
export type GetRatesResponse = ApiSuccessResponse<{
  /** All available rates for the room and search context. Empty when a property-level restriction blocks the stay. */
  rates: RoomRate[];
  /**
   * Human-readable explanation when no rates are available due to a property-level restriction.
   * Null when rates are present. Distinct from an API error — this is a valid 200 response.
   */
  restrictionMessage: string | null;
}>;

/** GET /extras — query parameters. */
export interface GetExtrasRequest {
  /** Check-in date of the booking. */
  checkIn: ISODate;
  /** Check-out date of the booking. */
  checkOut: ISODate;
  /** Occupancy context used by the server to pre-calculate totalForBooking. */
  rooms: RoomOccupancy[];
  /** Room type affects which extras are offered. */
  roomId: string;
  /** Rate context for extras availability filtering. */
  rateId: string;
  /** ISO 4217 currency code for price display. */
  currency?: CurrencyCode;
  /** Locale for display strings. */
  locale?: LanguageCode;
}

/** GET /extras — response payload. */
export type GetExtrasResponse = ApiSuccessResponse<{
  /** All available optional extras. Empty array = no extras offered; client auto-skips Step 3. */
  extras: Extra[];
  /** Grouped for display. Order is determined by the API. */
  categories: ExtraCategoryMeta[];
}>;

/** POST /bookings — request body. */
export interface CreateBookingRequest {
  /** Client session UUID for server-side idempotency. */
  sessionId: string;
  /** Check-in date. */
  checkIn: ISODate;
  /** Check-out date. */
  checkOut: ISODate;
  /** Room occupancy as supplied in the original search. */
  rooms: RoomOccupancy[];
  /** Room category being booked. */
  roomId: string;
  /** Rate plan being booked. */
  rateId: string;
  /** Extras to include. Pass an empty array if none selected. */
  extras: Array<{
    /** ID of the extra. */
    extraId: string;
    /** How many units to add. Always ≥ 1. */
    quantity: number;
  }>;
  /** Guest details captured in the form. */
  guest: GuestFormData;
  /**
   * Total price shown to the guest at review step, minor currency units.
   * The API validates this against current prices to detect and reject price drift.
   */
  quotedTotalPrice: MinorCurrencyAmount;
  /** ISO 4217 currency code in which the booking is being made. */
  currency: CurrencyCode;
  /** Locale for display strings in the confirmation response. */
  locale?: LanguageCode;
}

/** POST /bookings — response payload (on success). */
export type CreateBookingResponse = ApiSuccessResponse<BookingConfirmation>;

/** GET /bookings/:bookingRef — query parameters. */
export interface GetConfirmationRequest {
  /** Hotel-issued booking reference. */
  bookingRef: string;
  /** Optional email address used to verify ownership without authentication. */
  email?: string;
}

/** GET /bookings/:bookingRef — response payload. */
export type GetConfirmationResponse = ApiSuccessResponse<BookingConfirmation>;

// ─── Store-specific types ─────────────────────────────────────────────────────

/**
 * Numeric step index for the booking wizard.
 * Maps directly to route depth and progress indicator position.
 * SEARCH = 0 intentionally — truthiness checks like `step > 0` work naturally.
 */
export type BookingStep = 0 | 1 | 2 | 3 | 4 | 5;

/** Lifecycle state for the booking submission mutation. */
export type AsyncStatus = "idle" | "loading" | "success" | "error";

/**
 * Tracks which GuestFormData fields have been touched (blurred at least once).
 * Only touched fields show validation errors — prevents showing errors before interaction.
 */
export type GuestFormTouched = Partial<Record<keyof GuestFormData, boolean>>;

/**
 * Field-level validation errors for the guest form.
 * Keyed by GuestFormData field name; absent key means no error.
 */
export type GuestFormErrors = Partial<Record<keyof GuestFormData, string>>;

/** Alert shown to the guest when the API returns RATE_PRICE_CHANGED during submission. */
export interface PriceChangedAlert {
  /** The total the guest was shown before the submission attempt. */
  previousTotal: MinorCurrencyAmount;
  /** The updated total returned by the API. */
  newTotal: MinorCurrencyAmount;
  /** ISO 4217 currency code for both totals. */
  currency: CurrencyCode;
}
