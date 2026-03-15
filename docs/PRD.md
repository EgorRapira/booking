# Hotel Booking Engine — Product Requirements Document

> **Version:** 1.0 — 2026-03-14
> **Status:** Approved for implementation
> **Stack:** React 19 · TypeScript · Vite · SCSS Modules · Custom UI Kit
> **Scope:** Search → Room → Rate → Extras → Guest Details → Confirmation (no payment step)

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Goals & Non-Goals](#2-goals--non-goals)
3. [User Personas](#3-user-personas)
4. [Complete User Flow](#4-complete-user-flow)
5. [Functional Requirements](#5-functional-requirements)
6. [Non-Functional Requirements](#6-non-functional-requirements)
7. [Data Models](#7-data-models)
8. [API Requirements](#8-api-requirements)
9. [Component Architecture](#9-component-architecture)
10. [State Management Strategy](#10-state-management-strategy)
11. [Edge Cases & Error Handling](#11-edge-cases--error-handling)
12. [Accessibility Requirements](#12-accessibility-requirements-wcag-21-aa)
13. [Future Improvements](#13-future-improvements-post-mvp)

---

## 1. Executive Summary

The Hotel Booking Engine is a mobile-first, single-page application that enables guests to search for room availability, select a room and rate, add optional extras, complete their guest details, and receive an instant booking confirmation — all without leaving the hotel's own website and without a payment step. The engine is built as a self-contained React 19 feature module, designed to be embedded into any hotel website by injecting a `hotelId` prop, and it communicates exclusively with a RESTful JSON API. The flow covers six steps: Search, Room Selection, Rate Selection, Guests & Extras, Guest Details Form, and Confirmation.

The primary objective is to reduce booking abandonment through a frictionless, transparent, and trust-building experience. This means showing cancellation policies prominently on every rate card, displaying both per-night and total prices at all times, preserving the user's progress across browser navigation and page refreshes, and providing clear, actionable recovery paths for every failure state — from no availability to price changes mid-flow. Payment is handled separately by the hotel; this engine's responsibility ends at booking confirmation.

---

## 2. Goals & Non-Goals

### 2.1 Goals

| # | Goal |
|---|---|
| G-1 | Allow a hotel guest to complete a booking from search to confirmation in a single, uninterrupted SPA flow. |
| G-2 | Provide a mobile-first experience that is fully functional on viewports from 320px wide. |
| G-3 | Display all pricing information (per-night, total, taxes, cancellation penalties) before the user commits to a rate. |
| G-4 | Preserve booking progress across browser back-navigation and full page refreshes. |
| G-5 | Recover gracefully from all API error states without data loss or dead-end screens. |
| G-6 | Meet WCAG 2.1 AA accessibility standard throughout the entire funnel. |
| G-7 | Support optional extras (add-on services) that can be added or skipped without blocking progress. |
| G-8 | Confirm bookings via a persistent booking reference accessible via a shareable URL. |

### 2.2 Non-Goals (explicitly out of scope for MVP)

| # | Non-Goal | Rationale |
|---|---|---|
| NG-1 | **Payment processing** | Handled externally by the hotel's payment system. |
| NG-2 | **User authentication / accounts** | Guests book as anonymous visitors; loyalty number is an optional form field. |
| NG-3 | **Multi-property search** | The engine is scoped to a single hotel per deployment (`hotelId` is fixed). |
| NG-4 | **Admin / back-office interface** | This is a guest-facing frontend only. |
| NG-5 | **Real-time chat / concierge** | Post-MVP. |
| NG-6 | **Loyalty programme management** | Loyalty number collection only; no points display or redemption. |
| NG-7 | **Cancellation / modification flows** | Post-MVP; confirmation page links to hotel contact. |
| NG-8 | **Dynamic package builder** | Extras are add-ons to a fixed rate, not composable packages. |

---

## 3. User Personas

### 3.1 Persona A — The Direct Booker

**Name:** Maria, 38, Marketing Manager
**Device:** Desktop (primary), mobile (secondary)
**Context:** Books business trips directly on hotel websites to collect loyalty points and ensure a direct cancellation policy. Prefers to avoid OTAs.

**Booking scenario:**
Maria needs to book 3 nights for a conference. She arrives on the hotel website, opens the booking engine, selects her dates, chooses a Superior Room, and evaluates two rates — Free Cancellation and Non-Refundable. She selects Free Cancellation despite the higher price, adds breakfast as an extra, fills in her details and company invoice information, and receives an instant confirmation email. She saves the booking reference and adds it to her calendar with the "Add to Calendar" button.

**Key UX needs:**
- Cancellation policy clearly visible before committing to a rate.
- Invoice details (company VAT) collectible in the form.
- Confirmation accessible via a shareable URL for her PA.

---

### 3.2 Persona B — The Leisure Traveller

**Name:** James, 27, Software Engineer
**Device:** Mobile (primary)
**Context:** Books leisure trips on mobile, often during commutes. Price-sensitive; compares rates carefully. Likely to abandon if the flow is slow or confusing.

**Booking scenario:**
James searches for a weekend stay (2 nights) with his partner (2 adults). He opens the date picker on mobile (bottom sheet), selects his dates, and navigates the room list. He taps "View Details" on the Deluxe Room to see photos before selecting. He compares two rates, picks the Non-Refundable one for its lower price, and sees the confirmation modal reminding him the booking is non-refundable before proceeding. He skips extras, fills in his first name, last name, email, and country, then submits. He returns to the confirmation page the next day from the email link.

**Key UX needs:**
- Fast, swipe-friendly photo gallery on mobile.
- Non-refundable confirmation nudge without hard-blocking progress.
- "Continue without extras" clearly visible — no hidden skip path.
- Confirmation page accessible via direct URL without re-authentication.

---

### 3.3 Persona C — The Group / Family Coordinator

**Name:** Sandra, 52, School Administrator
**Device:** Tablet / desktop
**Context:** Books for 2 rooms (herself + adult child). Careful planner; reads all conditions. Likely to use the rate comparison feature.

**Booking scenario:**
Sandra opens the booking engine and requests 2 rooms (Room 1: 2 adults; Room 2: 1 adult). She reviews the room list and selects a Family Room. She opens the rate comparison table to review all rates side-by-side. She selects the Free Cancellation rate, adds airport transfer extras for 3 people (quantifiable extra), fills in her guest details with special requests ("High floor if possible"), and completes the booking. She prints the confirmation page for her records.

**Key UX needs:**
- Multi-room occupancy selection in the guest selector.
- Rate comparison table visible when multiple rates exist.
- Quantifiable extras (transfer × 3) with clear per-person total pricing.
- Print-friendly confirmation page.

---

## 4. Complete User Flow

### 4.1 Flow Diagram

```
STEP 0          STEP 1            STEP 2          STEP 3              STEP 4         STEP 5
[Search]  ───▶  [Room Selection]  ───▶  [Rate Selection]  ───▶  [Guests & Extras]  ───▶  [Guest Form]  ───▶  [Confirmation]
    ▲                 │ ▲                    │ ▲                       │ ▲                    │
    │                 ▼ │                    ▼ │                       ▼ │                    ▼
  (modify         Room Detail            (back to              (add/remove            (back allowed,
  search)         drawer/modal           room list)             extras)               no data loss)
```

**URL Scheme:**
```
/                                    → Step 0: Search
/results?checkIn=…&checkOut=…&rooms=…  → Step 1: Room Selection
/rates/:roomId                       → Step 2: Rate Selection
/extras                              → Step 3: Guests & Extras
/guest-details                       → Step 4: Guest Form
/confirmation/:bookingRef            → Step 5: Confirmation
```

All search parameters (`checkIn`, `checkOut`, `rooms`) are carried as URL query parameters through Steps 0–4.

### 4.2 Step 0 — Search

| Attribute | Detail |
|---|---|
| **Screen state** | Full-page search panel: date range picker, guest/room selector, optional promo code, "Check Availability" CTA. |
| **User goal** | Set trip parameters and initiate an availability search. |
| **Primary action** | "Check Availability" → API call → navigate to Step 1 on success. |
| **Data captured** | `checkIn`, `checkOut`, `rooms[]` (adults + childAges per room), `promoCode` (optional). |
| **Validation** | Check-in ≥ today; check-out > check-in; ≥ 1 adult per room; child ages provided for every child. |
| **Loading state** | "Check Availability" button shows spinner + disabled; Step 1 skeleton pre-mounts. |
| **Error state** | Inline error beneath the form; no navigation. Search params preserved. |
| **No availability** | Stay on Step 0; inline message with nearest available date suggestion. |

### 4.3 Step 1 — Room Selection

| Attribute | Detail |
|---|---|
| **Screen state** | List of `RoomCard` components. Each card: photo(s), room name, size, bed type, top 5 amenities, availability badge, cancellation badge, price-from, "View Details" + "Select Room" CTAs. |
| **User goal** | Compare room types and choose one. |
| **Primary action** | "Select Room" → store room → navigate to Step 2. |
| **Secondary action** | "View Details" → room detail drawer (desktop) / full-screen modal (mobile). |
| **Loading state** | 3 room card skeletons at correct aspect ratio. |
| **Error state** | Inline error with "Try again" CTA; search params preserved. |
| **Empty state** | `NoRoomsAvailable` with nearest available date CTA and "Modify search" link. |
| **Sold-out rooms** | Rendered last in the list with a disabled "Sold Out" button. |

### 4.4 Step 2 — Rate Selection

| Attribute | Detail |
|---|---|
| **Screen state** | Selected room mini-summary + list of `RateCard` components. Each card: rate name, cancellation badge, inclusions, restrictions, expandable price breakdown, per-night price, total price, "Select Rate" CTA. |
| **User goal** | Understand rate conditions (especially cancellation) and commit to a rate. |
| **Primary action** | "Select Rate" → store rate → navigate to Step 3. (Non-refundable rates show a confirmation modal first.) |
| **Secondary action** | "← Back to Rooms"; "Compare all rates" (when ≥ 2 rates). |
| **Restriction block** | "Select Rate" is disabled with tooltip if stay violates a min-stay restriction. |
| **Loading state** | 2–3 rate card skeletons. |
| **Error state** | Inline restriction message if all rates fail a property-level restriction. |

### 4.5 Step 3 — Guests & Extras

| Attribute | Detail |
|---|---|
| **Screen state** | Categorised list of optional add-on extras. Total price updates live as extras are toggled. |
| **User goal** | Optionally enhance the stay. This step is never required. |
| **Primary action** | "Continue" (always enabled). |
| **Secondary action** | "Skip — I don't need anything extra" (text link, same as "Continue"). |
| **Auto-skip** | If the API returns an empty extras list, this step is skipped automatically. |
| **Loading state** | Category heading skeletons + 2 `ExtraItem` skeletons per category. |
| **API unavailable** | Non-blocking notice; "Continue" CTA shown immediately. |

### 4.6 Step 4 — Guest Form

| Attribute | Detail |
|---|---|
| **Screen state** | Personal details form + stay preferences + booking summary above the CTA. |
| **User goal** | Provide contact details to complete the booking. |
| **Primary action** | "Complete Booking" → `POST /bookings` → navigate to Step 5 on success. |
| **Secondary action** | "← Back to Extras". |
| **Data captured** | First name, last name, email, phone (optional), country, arrival slot, special requests, optional invoice details, optional loyalty number. |
| **Validation** | On blur per field; all fields validated on submit; scroll + focus to first error on failure. |
| **Loading state** | "Complete Booking" enters spinner + "Submitting…"; form remains visible. |

### 4.7 Step 5 — Confirmation

| Attribute | Detail |
|---|---|
| **Screen state** | Booking reference, full stay summary, cancellation policy, confirmation email notice, "Print", "Add to Calendar", "Back to website" CTAs. |
| **User goal** | Receive proof of booking and record next steps. |
| **Back navigation** | Blocked — `history.replaceState` on mount prevents returning to the submitted form. |
| **Direct URL access** | Confirmation re-fetched from API by `:bookingRef` in URL. |

### 4.8 Persistent Elements (Steps 0–4)

**Booking Summary Panel:**
- Desktop: sticky right sidebar (≥ 1024px), always visible.
- Mobile: sticky bottom bar (collapsed by default); tap to expand full summary.
- Shows: hotel name, dates, nights, adults; Room name (Step 1+); Rate name + cancellation badge (Step 2+); Extras subtotal (Step 3+, if any); Grand total (incl. taxes); "Modify search" link.
- Grand total updates in real time as extras are toggled (`aria-live="polite"`).

**Progress Indicator:**
- Desktop: labelled horizontal step bar. Completed steps are clickable back-links.
- Mobile: compact pill "Step 2 of 5 · Room Selection".
- Future steps are not interactive.

---

## 5. Functional Requirements

> Format: `The system SHALL [do X] when [condition Y].`
> All requirements are testable by automated test or manual QA procedure.

### 5.1 Search (FR-001 – FR-012)

**FR-001**
The system SHALL prevent the user from selecting a check-in date in the past by disabling past dates in the date picker UI and rejecting them with an inline validation message when manually entered.

**FR-002**
The system SHALL prevent the user from selecting a check-out date equal to or earlier than the check-in date, displaying an inline error "Check-out must be after check-in" beneath the date picker.

**FR-003**
The system SHALL require at least one adult per room in the guest selector and disable the room's adult stepper below the minimum of 1.

**FR-004**
The system SHALL require an age value for every child added to a room before the guest selector's "Done" button is enabled.

**FR-005**
The system SHALL disable the + stepper for adults or children in a room when adding one more would exceed the room's `maxOccupancy`, and display a tooltip "Maximum X guests per room".

**FR-006**
The system SHALL encode all search parameters (`checkIn`, `checkOut`, `rooms`) as URL query parameters when navigating to Step 1, such that loading the URL directly on Step 1 restores the identical search state.

**FR-007**
The system SHALL display a loading indicator on the "Check Availability" button and pre-render a skeleton of the room list while the availability API call is in progress.

**FR-008**
The system SHALL display the `NoRoomsAvailable` component when the API responds with `hasAvailability: false`, showing the `nearestAvailableCheckIn` date as a recovery option when provided.

**FR-009**
The system SHALL preserve all entered search field values when the availability API call returns an error, and display an inline error with a "Try again" CTA without navigating away from Step 0.

**FR-010**
The system SHALL accept and pass through an optional promo code to the availability API when entered by the user.

**FR-011**
The system SHALL support multi-room booking by allowing the user to add up to the API-defined maximum number of rooms in the guest selector, each with independent adult/child configuration.

**FR-012**
The system SHALL pre-fill the search form with the values stored in `searchParams` from the Zustand store when the user navigates back to Step 0 from a later step.

---

### 5.2 Room Selection (FR-013 – FR-022)

**FR-013**
The system SHALL display room cards in ascending order of `priceFrom` by default, with `SOLD_OUT` rooms shown last regardless of price.

**FR-014**
The system SHALL display the following information on each `RoomCard` in this visual order: primary photo, room name, floor area (m²), bed type, up to 5 highlighted amenities, max occupancy, cancellation policy badge, price per night, and total price for the selected stay.

**FR-015**
The system SHALL display an `AvailabilityBadge` on room cards with status `LIMITED` (showing "Only X left" where X is `availableUnits`) and no badge on `AVAILABLE` rooms.

**FR-016**
The system SHALL render `SOLD_OUT` room cards with a disabled "Sold Out" button (not a primary CTA) and at the bottom of the room list.

**FR-017**
The system SHALL open a full-screen modal (mobile) or a right-panel drawer (desktop ≥ 1024px) containing the full room detail when the user activates "View Details" on a room card.

**FR-018**
The system SHALL display a photo gallery on the room card as a horizontally swipeable carousel on mobile (< 768px) and as a thumbnail with lightbox trigger on desktop (≥ 768px).

**FR-019**
The system SHALL revalidate availability data in the background when the browser tab regains focus after being inactive, and display a toast notification "Availability has been updated" if any room's status has changed.

**FR-020**
The system SHALL navigate to Step 2 and store the selected `RoomCategory` in the Zustand store when the user activates "Select Room" on a non-sold-out room card.

**FR-021**
The system SHALL display the `NoRoomsAvailable` recovery component — not an empty list — when the availability API returns zero rooms.

**FR-022**
The system SHALL present a confirmation dialog "Changing your search will clear your room and rate selection. Continue?" when the user activates "Modify search" from the `BookingHeader` after Step 0.

---

### 5.3 Rate Selection (FR-023 – FR-034)

**FR-023**
The system SHALL display all available rates for the selected room, fetched via `GET /rooms/:roomId/rates` using the current search context, as individual `RateCard` components.

**FR-024**
The system SHALL display on each `RateCard`, in visible (non-tooltip) text: rate name, cancellation policy, all inclusions (breakfast, etc.), all rate restrictions, price per night, and total price for the stay.

**FR-025**
The system SHALL display a `CancellationBadge` on every rate card using both colour and text label: green + "Free cancellation until [date]" for `FREE_CANCELLATION`; amber + "Partial refund" for `PARTIAL_REFUND`; red + "Non-refundable" for `NON_REFUNDABLE`. Colour alone SHALL NOT be used as the sole differentiator.

**FR-026**
The system SHALL display the full price breakdown (`priceBreakdown[]`) in an expandable accordion section on each rate card, listing all line items including mandatory fees and taxes.

**FR-027**
The system SHALL disable the "Select Rate" button and display an inline tooltip with the restriction reason when the current stay duration violates the rate's `MIN_STAY` restriction.

**FR-028**
The system SHALL display a confirmation modal "This rate is non-refundable. Proceed with this rate?" when the user activates "Select Rate" on a rate with `policyType: "NON_REFUNDABLE"`. The booking SHALL NOT proceed until the user explicitly confirms.

**FR-029**
The system SHALL display an urgency notice on a rate card when `bookByDateTime` is within 24 hours of the current time, showing the deadline in the user's local time.

**FR-030**
The system SHALL display a "Compare all rates" toggle button when two or more rates are available, which reveals a horizontally scrollable comparison table with one column per rate and rows for: rate name, cancellation policy, inclusions, total price, and a "Select Rate" CTA.

**FR-031**
The system SHALL navigate to Step 3 and store the selected `RoomRate` in the Zustand store when the user confirms a rate selection.

**FR-032**
The system SHALL display a modal "This rate is no longer available. Current rates have been refreshed." and refresh the rate list when the user attempts to select a rate that the API returns as `RATE_UNAVAILABLE`.

**FR-033**
The system SHALL display a `StepGuard` redirect to Step 1 if `selectedRoom` is null when the user navigates to Step 2 directly.

**FR-034**
The system SHALL clear `selectedRate` from the store when the user selects a different room (navigates back to Step 1 and selects a new room), as rates are room-specific.

---

### 5.4 Extras (FR-035 – FR-042)

**FR-035**
The system SHALL automatically skip the Extras step (navigate directly from Step 2 to Step 4) when the `GET /extras` API response returns an empty `extras` array.

**FR-036**
The system SHALL display extras grouped by category, using the order and labels provided by `categories[]` in the API response.

**FR-037**
The system SHALL display for each extra: name, short description, total price for the booking context (`totalForBooking`) as the primary price, and the unit basis (e.g. "€15 · per person · per night") as secondary text.

**FR-038**
The system SHALL allow the user to toggle any optional extra on or off using an add/remove control, updating the grand total in `BookingHeader` in real time via an optimistic update.

**FR-039**
The system SHALL display a quantity stepper (not a toggle) for extras where `isQuantifiable: true`, with the stepper minimum at 1 (adding) and removing the extra when decremented below 1.

**FR-040**
The system SHALL never block progress on the Extras step; the "Continue" primary CTA and a "Skip — I don't need anything extra" text link SHALL both always be enabled regardless of extras selection state.

**FR-041**
The system SHALL display a non-blocking inline notice "Extras are currently unavailable" and render only the "Continue" CTA if the `GET /extras` API call fails, without preventing the user from proceeding to Step 4.

**FR-042**
The system SHALL revert an optimistically added extra and display a toast notification if the extra becomes unavailable after being added (detected on step mount or focus revalidation).

---

### 5.5 Guest Form (FR-043 – FR-058)

**FR-043**
The system SHALL require the following fields before allowing form submission: first name (≥ 2 chars), last name (≥ 2 chars), email address (valid RFC 5322 format), and country of residence (selected from a list).

**FR-044**
The system SHALL treat phone number, estimated arrival slot, special requests, loyalty number, and invoice details as optional fields that do not block submission when empty.

**FR-045**
The system SHALL validate each field on blur (when focus leaves the field) and display an inline error message directly below the field in error. The system SHALL NOT validate on every keystroke.

**FR-046**
The system SHALL scroll the viewport to and move keyboard focus to the first invalid field when the user submits the form with validation errors present.

**FR-047**
The system SHALL display an error summary in an `aria-live="assertive"` region at the top of the form listing all current errors when the form is submitted with errors, for screen reader users.

**FR-048**
The system SHALL never clear a field's entered value when that field fails validation.

**FR-049**
The system SHALL reveal the invoice details sub-form (company name, VAT number, billing address) with an animated expand when the user checks "I need a company invoice", and hide it when unchecked.

**FR-050**
The system SHALL apply correct `autocomplete` attribute values to all form inputs (`given-name`, `family-name`, `email`, `tel`, `country`, etc.) to enable browser/OS autofill.

**FR-051**
The system SHALL persist all entered form field values to `sessionStorage` via the Zustand persist middleware, such that restoring the browser tab or refreshing the page recovers all previously entered values.

**FR-052**
The system SHALL display a `beforeunload` browser dialog when the user attempts to close or navigate away from the page after any form field has been touched and before submission.

**FR-053**
The system SHALL display the `BookingSummary` component (read-only recap of room, rate, extras, and total) above the "Complete Booking" CTA on the Guest Form step.

**FR-054**
The system SHALL show the "Complete Booking" button in a loading/disabled state labelled "Submitting…" during the API call, keeping the form visible and all entered values intact.

**FR-055**
The system SHALL map `fieldErrors` from a `VALIDATION_ERROR` API response to the corresponding form fields and display them as inline field errors, without clearing any field values.

**FR-056**
The system SHALL display a modal "This room is no longer available" with a "Return to room selection" CTA when `POST /bookings` returns `ROOM_UNAVAILABLE` or `RATE_UNAVAILABLE`.

**FR-057**
The system SHALL display a modal "The price for your booking has changed to €X. Do you want to continue at the new price?" when `POST /bookings` returns `RATE_PRICE_CHANGED`, requiring explicit user confirmation before retrying.

**FR-058**
The system SHALL display a toast "Something went wrong. Your details were not lost — please try again." and keep the user on Step 4 when `POST /bookings` returns `SERVER_ERROR`.

---

### 5.6 Confirmation (FR-059 – FR-066)

**FR-059**
The system SHALL navigate to `/confirmation/:bookingRef` and render the `ConfirmationStep` with the full `BookingConfirmation` data when `POST /bookings` returns a success response.

**FR-060**
The system SHALL prevent backward navigation from the Confirmation step by calling `history.replaceState` on mount, so the browser back button does not return the user to the submitted form.

**FR-061**
The system SHALL re-fetch the booking confirmation from `GET /bookings/:bookingRef` when the Confirmation page is accessed directly by URL (e.g. from the confirmation email link) and render the same `ConfirmationStep` view.

**FR-062**
The system SHALL display on the Confirmation step: booking reference, hotel name, check-in / check-out dates, number of nights, guest count, room name, rate name, extras selected, itemised price breakdown, grand total, cancellation policy summary, and confirmation email address.

**FR-063**
The system SHALL provide a "Copy" button adjacent to the booking reference that writes the reference to the clipboard via the `navigator.clipboard` API and announces "Copied!" via an `aria-live` region.

**FR-064**
The system SHALL provide an "Add to Calendar" button that generates and triggers a browser download of a valid `.ics` file containing the hotel name, check-in/check-out dates, address, and booking reference.

**FR-065**
The system SHALL provide a "Print / Save as PDF" button that calls `window.print()`, with a `@media print` stylesheet that hides non-summary elements and formats the confirmation for A4 paper.

**FR-066**
The system SHALL display an inline notice "We couldn't send a confirmation email. Please save your booking reference: [REF]." when `confirmationEmailSentTo` is null in the confirmation response.

---

### 5.7 Navigation & Session (FR-067 – FR-075)

**FR-067**
The system SHALL update the browser URL via `history.pushState` on every step transition, such that each step has a distinct, bookmarkable URL.

**FR-068**
The system SHALL restore the correct step and all associated selections from the Zustand store when the user presses the browser back button, without resetting the entire session.

**FR-069**
The system SHALL restore booking state from `sessionStorage` on page refresh for Steps 0–4, and display a banner "We've restored your previous details" on the Guest Form step when form values are recovered.

**FR-070**
The system SHALL redirect to Step 0 with all field values cleared when `sessionStorage` is empty and the URL does not contain valid search parameters on any step above Step 0.

**FR-071**
The system SHALL display a session timeout warning modal at two minutes before expiry when the user has been inactive for `VITE_SESSION_TIMEOUT_MS - VITE_SESSION_WARN_BEFORE_MS` milliseconds, offering "Keep my session" and "Start over" actions.

**FR-072**
The system SHALL display a session expired modal (not a full page redirect) when the session expires, preserving the current URL and form values, with a "Start again" CTA that navigates to Step 0 with dates pre-filled.

**FR-073**
The system SHALL silently revalidate availability data in the background when the browser tab regains focus after more than 5 minutes of inactivity, reverting only selections that are no longer valid and showing a non-blocking toast for each reverted item.

**FR-074**
The system SHALL redirect to Step 0 if `searchParams` is null when the user navigates directly to Step 1 or any later step.

**FR-075**
The system SHALL redirect to Step 1 if `selectedRoom` is null when the user navigates directly to Step 2 or later; and redirect to Step 2 if `selectedRate` is null when navigating directly to Step 3 or later.

---

## 6. Non-Functional Requirements

### 6.1 Performance

| ID | Requirement |
|---|---|
| NFR-P-1 | The Largest Contentful Paint (LCP) on Step 0 (Search) SHALL be < 2.5 seconds on a 4G mobile connection. |
| NFR-P-2 | The Time to Interactive (TTI) on Step 1 (Room List) SHALL be < 3.5 seconds on a 4G mobile connection. |
| NFR-P-3 | Step transitions (clicking a CTA to next step rendering) SHALL complete within 300ms for transitions that do not require an API call. |
| NFR-P-4 | All step components other than Step 0 SHALL be code-split and lazy-loaded to minimise initial bundle size. |
| NFR-P-5 | Room and rate data SHALL be cached via TanStack Query with the stale times defined in `/src/features/booking/constants/queryConfig.ts`. |
| NFR-P-6 | Room photos SHALL be served with `srcSet` for responsive image loading, and SHALL use `loading="lazy"` on all cards except the first visible card. |
| NFR-P-7 | Photo skeleton placeholders SHALL use the `aspectRatio` value from the API to reserve the correct dimensions and prevent Cumulative Layout Shift (CLS). |
| NFR-P-8 | The Zustand store SHALL use selector-based subscriptions (not full-store subscriptions) to prevent unnecessary component re-renders. |

### 6.2 Reliability

| ID | Requirement |
|---|---|
| NFR-R-1 | The booking engine SHALL not lose entered form data on any unhandled JavaScript error. An error boundary SHALL catch render errors and show a recovery UI without clearing `sessionStorage`. |
| NFR-R-2 | All API calls SHALL include the `Accept: application/json` header and parse the response envelope before accessing `data`. |
| NFR-R-3 | A non-JSON error response (e.g. 502 from a proxy) SHALL be caught and presented as a `SERVER_ERROR` toast rather than an unhandled exception. |
| NFR-R-4 | The `isApiError()` type guard SHALL be used in all `catch` blocks before accessing typed error fields. |

### 6.3 Browser & Device Support

| Platform | Minimum version |
|---|---|
| Chrome (desktop + Android) | Latest 2 major versions |
| Safari (macOS + iOS) | Latest 2 major versions |
| Firefox (desktop) | Latest 2 major versions |
| Edge (Chromium) | Latest 2 major versions |
| iOS Safari | iOS 16+ |
| Android Chrome | Android 11+ |
| Minimum viewport width | 320px |
| Touch input | Fully supported; all tap targets ≥ 44 × 44px |

### 6.4 Internationalisation

| ID | Requirement |
|---|---|
| NFR-I-1 | All prices SHALL be formatted using `Intl.NumberFormat` with the active locale and currency code. Minor currency units (cents) SHALL only be divided by 100 inside `utils/price.ts`. |
| NFR-I-2 | All dates SHALL be formatted using `Intl.DateTimeFormat` with the active locale. Raw `YYYY-MM-DD` strings SHALL NOT be rendered directly to users. |
| NFR-I-3 | The `locale` parameter SHALL be passed to all API calls so that the API can return pre-localised display strings for rate names, amenity labels, and restriction messages. |

### 6.5 Security

| ID | Requirement |
|---|---|
| NFR-S-1 | All API requests SHALL be made over HTTPS. `VITE_API_BASE_URL` with an `http://` scheme SHALL cause a build-time error in production mode. |
| NFR-S-2 | No sensitive guest data (email, phone, invoice details) SHALL be written to `localStorage`. `sessionStorage` only. |
| NFR-S-3 | `sessionStorage` SHALL be cleared on browser tab close by default (no cross-tab persistence of PII). |
| NFR-S-4 | The `quotedTotalPrice` field submitted with `CreateBookingRequest` SHALL be validated server-side to prevent client-side price manipulation. |
| NFR-S-5 | Promo codes SHALL not be logged to the browser console or persisted beyond the active session. |

---

## 7. Data Models

> Prices are always `MinorCurrencyAmount` (integer cents/pence). Division by 100 occurs only in `utils/price.ts`.
> Dates are always `ISODate` strings (`"YYYY-MM-DD"`). Full types defined in `src/features/booking/types/index.ts`.

### 7.1 Core Entities

#### SearchParams
```typescript
interface SearchParams {
  checkIn: ISODate;          // "YYYY-MM-DD"
  checkOut: ISODate;
  rooms: RoomOccupancy[];    // one entry per room requested
  locale?: LanguageCode;     // BCP 47
  currency?: CurrencyCode;   // ISO 4217
  promoCode?: string;
}

interface RoomOccupancy {
  adults: number;            // min 1
  childAges: number[];       // one age (0–17) per child
}
```

#### RoomCategory
Key fields: `id`, `name`, `sizeSqm`, `maxOccupancy`, `bedConfiguration[]`, `view`, `photos[]`, `amenities[]`, `priceFrom` (minor units), `availableUnits`, `availabilityStatus` (`"AVAILABLE" | "LIMITED" | "SOLD_OUT"`).

#### RoomRate
Key fields: `id`, `roomId`, `name`, `cancellationPolicy` (with `policyType`, `freeCancellationDeadline`, `penaltyAmount`), `restrictions[]`, `inclusions[]`, `totalPrice` (minor units), `pricePerNight` (minor units), `priceBreakdown[]`, `isRefundable`, `isFeatured`.

#### Extra
Key fields: `id`, `name`, `category`, `pricing` (`basis`, `unitPrice`, `totalForBooking`), `isQuantifiable`, `maxQuantity`, `isOptional`.

#### GuestFormData
Key fields: `firstName`, `lastName`, `email`, `phone` (nullable), `countryOfResidence` (ISO 3166-1 alpha-2), `estimatedArrivalSlot` (nullable), `specialRequests` (nullable), `requiresInvoice`, `invoiceDetails` (nullable), `loyaltyMemberNumber` (nullable).

#### BookingDraft
In-progress state snapshot sent to the booking API: `sessionId`, `searchParams`, `selectedRoom`, `selectedRate`, `selectedExtras[]`, `guestForm`, `quotedTotalPrice`, `currency`.

#### BookingConfirmation
API response on success: `bookingRef`, `status` (`"CONFIRMED" | "PENDING" | "CANCELLED" | "FAILED"`), `hotel`, `room`, `rate`, `extras[]`, `guestDetails`, `checkIn`, `checkOut`, `nights`, `totalPrice`, `priceBreakdown[]`, `cancellationPolicy`, `createdAt`, `confirmationEmailSentTo`.

### 7.2 API Error Envelope

```typescript
interface ApiError {
  code: ApiErrorCode;
  message: string;
  fieldErrors?: Record<string, string>;  // keyed by field path
  status: number;
}

type ApiErrorCode =
  | "VALIDATION_ERROR" | "NOT_FOUND" | "ROOM_UNAVAILABLE"
  | "RATE_UNAVAILABLE" | "RATE_PRICE_CHANGED" | "MIN_STAY_NOT_MET"
  | "RATE_RESTRICTION" | "SESSION_EXPIRED" | "DUPLICATE_BOOKING"
  | "SERVER_ERROR";
```

---

## 8. API Requirements

> All endpoints are RESTful JSON. Base URL: `VITE_API_BASE_URL`.
> All responses follow `ApiSuccessResponse<T>` or `ApiErrorResponse`.

### 8.1 Endpoint Summary

| Method | Path | Use | Cache |
|---|---|---|---|
| `GET` | `/availability` | Search room availability | 3 min, refetch on focus |
| `GET` | `/rooms/:roomId` | Room detail (drawer/modal) | 10 min, no focus refetch |
| `GET` | `/rooms/:roomId/rates` | Rates for room + search context | 2 min, refetch on focus |
| `GET` | `/extras` | Available extras for room + rate | 10 min, no focus refetch |
| `POST` | `/bookings` | Create booking | No cache (mutation) |
| `GET` | `/bookings/:bookingRef` | Fetch confirmation by ref | 30 min, no focus refetch |

### 8.2 Critical Contract Requirements

**`GET /availability`:**
- Request: `SearchParams` as query parameters.
- Response MUST include `nearestAvailableCheckIn: ISODate | null` when `hasAvailability: false`.
- Error codes: `VALIDATION_ERROR` (400), `SERVER_ERROR` (500).

**`GET /rooms/:roomId/rates`:**
- Response MUST include `restrictionMessage: string | null` explaining why rates are empty when all rates fail a property-level restriction check.
- Error codes: `VALIDATION_ERROR` (400), `NOT_FOUND` (404), `MIN_STAY_NOT_MET` (422), `RATE_RESTRICTION` (422), `SERVER_ERROR` (500).

**`GET /extras`:**
- Response returns `{ extras: [], categories: [] }` (not an error) when no extras are available. The client uses this to auto-skip the Extras step.
- All `Extra.pricing.totalForBooking` values MUST be pre-calculated server-side for the supplied booking context.

**`POST /bookings`:**
- Request MUST include `quotedTotalPrice` (the total shown to the user at review) for server-side drift detection.
- On `RATE_PRICE_CHANGED`: response MUST include the updated price so the client can present it to the user before retry.
- On `VALIDATION_ERROR`: response MUST include `fieldErrors` keyed by `GuestFormData` field path.
- This is the only mutating endpoint; no idempotency key is required (client uses `sessionId` for duplicate detection).

**`GET /bookings/:bookingRef`:**
- MUST be accessible without authentication (read-only; used for shared confirmation URLs and email links).
- Accepts optional `email` query parameter for ownership verification without an auth token.

---

## 9. Component Architecture

> Full specifications in `/docs/Components.md`. This section summarises the architecture.

### 9.1 Component Tree

```
BookingWidget (root shell)
├── BookingHeader          persistent summary — sidebar (desktop) / bottom drawer (mobile)
├── StepIndicator          labelled step bar (desktop) / compact pill (mobile)
├── SearchStep             Step 0
│   ├── DateRangePicker    dual-month inline (desktop) / bottom sheet (mobile)
│   ├── GuestSelector      stepper popover with per-room occupancy cap
│   └── SearchButton
├── RoomListStep           Step 1
│   ├── RoomCard           photo → name/bed/size → amenities → badge → price → CTAs
│   │   ├── RoomGallery    thumbnail+lightbox (desktop) / swipe carousel (mobile)
│   │   ├── RoomAmenities  card: top 5 iconified / detail: full grouped list
│   │   └── SelectRoomButton
│   └── NoRoomsAvailable   3-tier recovery: alt date / modify search / contact
├── RateSelectionStep      Step 2
│   ├── RateCard           name → cancellation badge → inclusions → restrictions → breakdown → price
│   │   ├── RateRestrictions  chips with violation highlight + tooltip
│   │   └── SelectRateButton  handles restriction blocks
│   └── RateComparison     toggleable table (≥ 2 rates)
├── ExtrasStep             Step 3 (auto-skipped if empty)
│   ├── ExtraCategory      category grouping
│   └── ExtraItem          toggle/stepper + total-prominent pricing
├── GuestFormStep          Step 4
│   ├── GuestDetails       personal details + animated invoice/loyalty reveals
│   ├── SpecialRequests    arrival slot select + free-text
│   └── BookingSummary     variant="review"
└── ConfirmationStep       Step 5
    └── BookingSummary     variant="confirmation" (with booking ref + copy)

Shared:
├── PriceDisplay           Intl.NumberFormat wrapper, per-night / total / both
├── AvailabilityBadge      AVAILABLE (hidden) / LIMITED (amber) / SOLD_OUT (muted)
├── CancellationBadge      FREE (green) / PARTIAL (amber) / NON_REFUNDABLE (red)
└── StepGuard              prerequisite gate — redirects before child hooks fire
```

### 9.2 Design Principles

- **Every component has a single SCSS Module.** No global class names in feature code.
- **No `any` types.** All props are typed against domain interfaces from `src/features/booking/types/index.ts`.
- **Presentation / container split.** Step components own data fetching (TanStack Query) and store interaction. Leaf components receive typed props only.
- **Skeleton-first loading.** Every data-dependent component renders a skeleton at the correct dimensions before data arrives to prevent layout shift.
- **Custom UI Kit.** Booking-engine-specific compositions wrap UI Kit base components. New variants required from the kit team are tracked in `Components.md § 11`.

---

## 10. State Management Strategy

### 10.1 State Ownership

| Data | Owner | Persistence | TTL |
|---|---|---|---|
| Booking wizard progress (step, selections, form) | Zustand store | `sessionStorage` | Browser tab session |
| Availability results | TanStack Query | Memory + QueryCache | 3 min |
| Room details | TanStack Query | Memory + QueryCache | 10 min |
| Rates | TanStack Query | Memory + QueryCache | 2 min |
| Extras | TanStack Query | Memory + QueryCache | 10 min |
| Booking confirmation | TanStack Query | Memory + QueryCache | 30 min |
| Ephemeral UI (modal open, hover, accordion) | React `useState` | None — component lifetime | — |

### 10.2 Zustand Store

**Persisted fields** (written to `sessionStorage`, cleared on tab close):
`sessionId`, `currentStep`, `searchParams`, `selectedRoom`, `selectedRate`, `selectedExtras`, `guestForm`, `lastActivityAt`.

**Transient fields** (in-memory only, not persisted):
`guestFormTouched`, `guestFormErrors`, `submissionStatus`, `submissionError`, `priceChangedAlert`, `confirmation`.

**Key action contracts:**
- `resetFromSearch()` — clears all downstream selections when the user modifies search after Step 0.
- `selectRoom(room)` — stores room and clears `selectedRate` (rates are room-specific).
- `toggleExtra(extra, quantity)` — optimistic update; `setExtras(extras)` reverts on API error.
- `confirmPriceChange(newTotal)` — accepts a server-confirmed new price and clears the alert.
- `resetSession()` — generates a new `sessionId` and clears all state (called on session expiry).

### 10.3 Selector Pattern

Convenience selectors are exported as named functions from `bookingStore.ts` and used as `useBookingStore(selector)` arguments to subscribe only to the slices a component needs, preventing unrelated state changes from triggering re-renders:

```typescript
// Only BookingHeader re-renders when these 5 fields change:
const useBookingSummary = () => useBookingStore((s) => ({
  searchParams: s.searchParams,
  selectedRoom: s.selectedRoom,
  selectedRate: s.selectedRate,
  selectedExtras: s.selectedExtras,
  currentStep: s.currentStep,
}));
```

### 10.4 Optimistic Updates

The extras toggle uses an optimistic update pattern:
1. Store `selectedExtras` snapshot as `previousExtras`.
2. Call `store.toggleExtra(extra, quantity)` immediately (UI reflects change instantly).
3. If the downstream operation fails, call `store.setExtras(previousExtras)` to revert.
4. Display a toast explaining the revert.

---

## 11. Edge Cases & Error Handling

### 11.1 Availability & Room Errors

| Scenario | System Behaviour |
|---|---|
| No availability for requested dates | Stay on Step 0; show `NoRoomsAvailable` with `nearestAvailableCheckIn` date CTA. |
| All rooms sold out after navigating to Step 1 | Refresh query on focus; show toast "Availability updated"; `SOLD_OUT` rooms moved to bottom. |
| Guest count exceeds room capacity | Guest selector `+` button disabled; tooltip shown. Only rooms that match occupancy shown. |
| Room detail API fails | Inline error inside drawer/modal with "Retry" CTA; modal stays open. |
| Availability API fails | Inline error beneath search form; all field values preserved; "Try again" CTA. |

### 11.2 Rate & Pricing Errors

| Scenario | System Behaviour |
|---|---|
| Rate no longer available on selection | Modal: "Rate no longer available. Rates have been refreshed." Refresh rate list in place. |
| All rates blocked by property restriction | Inline `restrictionMessage` from API; "← Back to Rooms" as primary CTA. |
| Min-stay restriction violation | "Select Rate" disabled with tooltip; restriction chip rendered in error colour. |
| Closed to arrival on selected date | Rate card + calendar cell disabled; tooltip explains the restriction. |
| Price changed since rate selection | `RATE_PRICE_CHANGED` modal: shows old vs. new price; requires explicit "Continue at €X" or "Go back". |

### 11.3 Guest Form & Submission Errors

| Scenario | System Behaviour |
|---|---|
| Field validation failure | Inline error below field on blur; error summary on submit for screen readers. |
| `VALIDATION_ERROR` from API | `fieldErrors` mapped to form fields inline; no navigation; values preserved. |
| `SESSION_EXPIRED` | Session expired modal; navigate to Step 0 with dates pre-filled. |
| `ROOM_UNAVAILABLE` | Modal with "Return to Room Selection" CTA → Step 1. |
| `RATE_UNAVAILABLE` | Modal with "Return to Room Selection" CTA → Step 1. |
| `RATE_PRICE_CHANGED` | Modal showing old and new price; explicit user confirmation required. |
| `DUPLICATE_BOOKING` | Confirmation dialog "You may already have a booking for these dates. Proceed?" before retrying. |
| `SERVER_ERROR` | Toast: "Something went wrong. Your details were not lost — please try again." Stay on Step 4. |
| Network timeout | Same as `SERVER_ERROR` treatment. |

### 11.4 Session & Navigation

| Scenario | System Behaviour |
|---|---|
| Browser back from Step 5 | Blocked by `history.replaceState`; back navigates out of the funnel. |
| Page refresh on Steps 0–4 | Restore from `sessionStorage` via Zustand persist middleware. |
| Page refresh on Step 4 | Restore form values; show "We've restored your previous details" banner. |
| Page refresh on Step 5 | Re-fetch confirmation from API by `:bookingRef`. |
| Direct URL access to Step 1+ | `StepGuard` redirects to appropriate earlier step if prerequisites are missing. |
| Tab return after > 5 min | Silent background revalidation; revert stale selections; toast per reverted item. |
| Session timeout warning | Modal at T−2 min with "Keep session" / "Start over". Session extension API call on "Keep session". |
| Session expired | Modal (not redirect); form values preserved in `sessionStorage`; "Start again" → Step 0. |

---

## 12. Accessibility Requirements (WCAG 2.1 AA)

### 12.1 Keyboard Navigation

| Component | Requirement |
|---|---|
| Date picker | Arrow keys navigate between calendar days; `Enter`/`Space` selects; `Escape` closes; `Tab` moves between months. |
| Guest selector | Stepper `+`/`−` buttons are `<button>` elements operable by `Enter`/`Space`; `Escape` discards and closes. |
| Room card | "View Details" and "Select Room" are distinct `<button>` elements. The card container is NOT itself interactive. |
| Lightbox / modals | Focus trapped on open; focus returns to trigger on close; `Escape` closes. |
| Rate comparison table | Horizontally scrollable table navigable by keyboard; column headers are `<th scope="col">`. |
| Guest form | Standard `Tab` / `Shift+Tab` navigation; submit via `Enter` in any field. |
| Step indicator | Completed steps are `<button>` elements; current and future steps are `<span>` elements. |

### 12.2 Screen Readers

| Requirement | Implementation |
|---|---|
| Form field labels | All inputs and selects have an associated `<label>` element. `placeholder` alone is NOT sufficient. |
| Required fields | `aria-required="true"` on required inputs in addition to visual `*`. |
| Error messages | Linked to their input via `aria-describedby`; rendered as `role="alert"` or inside an `aria-live="assertive"` region. |
| Error summary on submit | `aria-live="assertive"` region at form top lists all errors when submission fails with validation errors. |
| Price updates | Booking summary total wrapped in `aria-live="polite"` region to announce changes as extras are toggled. |
| Calendar cells | `role="button"`, `aria-label="[Weekday, Day Month Year]"`, `aria-disabled` for unavailable dates, `aria-pressed` for selected dates. |
| Cancellation badges | `aria-label` provides the full policy text regardless of visual variant (colour is supplementary, not the sole indicator). |
| Stepper buttons | `aria-label="Increase adults in Room 1, currently 2"` — includes the current value and context. |
| Lightbox / dialogs | `role="dialog"`, `aria-modal="true"`, `aria-labelledby` pointing to the dialog heading. |
| Loading states | Skeleton containers use `aria-busy="true"` or are `aria-hidden`; a `role="status"` live region announces when loading is complete. |
| Confirmation success | The success heading receives programmatic focus on mount so screen readers announce arrival at the confirmation page. |

### 12.3 Colour & Contrast

| Requirement |
|---|
| Text/background contrast ratio ≥ 4.5:1 for normal text (< 18pt / < 14pt bold). |
| Text/background contrast ratio ≥ 3:1 for large text (≥ 18pt / ≥ 14pt bold) and UI component boundaries. |
| Colour SHALL NOT be the sole visual means of conveying information. Every colour-coded element (availability badge, cancellation badge, calendar cell state) SHALL also carry a text label or icon. |
| Focus indicators SHALL meet a contrast ratio of ≥ 3:1 against adjacent colours and have an area ≥ the perimeter of the component × 2px (WCAG 2.2 Focus Appearance). |

### 12.4 Responsive & Touch

| Requirement |
|---|
| All interactive tap targets SHALL be ≥ 44 × 44px CSS pixels. |
| The engine SHALL be fully operable on iOS Safari with AssistiveTouch and on Android with TalkBack. |
| Pinch-to-zoom SHALL NOT be disabled (`user-scalable=no` is prohibited). |
| The layout SHALL reflow at any viewport width ≥ 320px without horizontal scrolling. |

---

## 13. Future Improvements (Post-MVP)

The following features are explicitly out of scope for the current implementation but are logged here for roadmap planning.

### 13.1 Cancellation & Modification Flow
Allow authenticated guests to view, cancel, or modify an existing booking via the `/confirmation/:bookingRef` page. Requires an authenticated session model not in the current scope.

### 13.2 Flexible Dates
A "Flexible dates" toggle in the Search step that shows a price-by-date heatmap calendar, allowing users to self-select to cheaper or more available date windows.

### 13.3 Multi-Property Search
Extend `SearchParams` to accept an optional `destinationId` instead of (or in addition to) `hotelId`, enabling the engine to serve hotel groups and search across properties.

### 13.4 Loyalty Programme Integration
Display loyalty points balance, allow points redemption against the booking total, and surface tier-specific rate discounts — beyond the current scope of collecting a membership number.

### 13.5 Saved Searches & Wish Lists
Allow logged-in users to save a search or a specific room + rate combination to compare across sessions.

### 13.6 Rate Package Builder
Allow guests to compose a custom package by selecting meal plan, room, and extras in a single combined step rather than the current linear extras add-on model.

### 13.7 Group Bookings
Booking of 5+ rooms with a group coordinator flow, bulk guest detail entry, and a group rate code negotiation path.

### 13.8 Accessibility Audit & Usability Testing
Conduct formal WCAG 2.1 AA audit with an assistive technology specialist, followed by moderated usability testing with participants across the three defined personas, to validate and iterate on the implemented patterns.

### 13.9 Progressive Web App (PWA)
Add a service worker for offline confirmation page viewing and push notification reminders (check-in day reminder, cancellation deadline reminder).

### 13.10 Analytics & Funnel Instrumentation
Instrument step entry/exit events, CTA clicks, error code frequency, and extras add/remove events to enable data-driven funnel optimisation in future iterations.

---

## 14. Open Questions

The following decisions are unresolved and must be confirmed before or during implementation.

| # | Question | Owner | Impact |
|---|---|---|---|
| OQ-1 | Are mandatory fees (resort fee, city tax) surfaced by the API at search/rate time, or only at booking time? If at booking time only, the rate card design must be adjusted. | API team | FR-026, Rate Card design |
| OQ-2 | Does the API serialise `rooms[]` as JSON-encoded query params or as indexed params (`rooms[0][adults]=2`)? | API team | `bookingApi.ts` serialisation |
| OQ-3 | Are all prices in minor currency units (integer cents)? Or does the API return decimals? | API team | `utils/price.ts`, all price rendering |
| OQ-4 | Does the API issue a session token on first availability search, or is `sessionId` a client-generated UUID used purely for idempotency? | API team | `useSessionTimeout`, session model |
| OQ-5 | Is the Extras step in scope for MVP or deferred to Phase 2? | Product | FR-035–FR-042, implementation sequence |
| OQ-6 | Is multi-room booking (rooms > 1) in scope for MVP? | Product | Guest selector complexity, Step 3 room allocation UI |
| OQ-7 | What is the session timeout duration (`VITE_SESSION_TIMEOUT_MS`)? Is there a session-extension API endpoint? | API team | `useSessionTimeout` hook |
| OQ-8 | Is phone number required or optional in the guest form? The current spec treats it as optional. | Product / Legal | FR-043, `GuestFormData.phone` |
| OQ-9 | Should rate selection be a separate step/page or inline within the room results list (both room and rates on one screen)? | UX / Product | Step count, URL scheme, StepIndicator |
| OQ-10 | Is a `pre-confirmation` / booking review step needed between Guest Form and Confirmation, or does the Summary in Step 4 suffice? | Product | FR-053, step count |

---

## 15. Revision History

| Version | Date | Author | Notes |
|---|---|---|---|
| 0.1 | 2026-03-14 | Senior Frontend Architect | Project scaffold created |
| 0.2 | 2026-03-14 | UX Researcher | UX pattern analysis completed (`UX-Research.md`) |
| 0.3 | 2026-03-14 | UX Architect | Ideal booking flow specification added (`UX-Research.md § 11`) |
| 0.4 | 2026-03-14 | Senior Backend/Frontend Architect | Data layer, API contracts, Zustand store defined (`Architecture.md`) |
| 0.5 | 2026-03-14 | Senior React Architect | Full component architecture specified (`Components.md`) |
| 0.6 | 2026-03-14 | Senior Frontend Engineer | Project structure, implementation sequence, stub files created (`ProjectStructure.md`) |
| 1.0 | 2026-03-14 | Technical Writer / Product Architect | Full PRD compiled from all source documents |
