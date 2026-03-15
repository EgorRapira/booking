# Booking Engine — Project Structure & Implementation Sequence

---

## 1. Complete Folder Structure

```
src/
└── features/
    └── booking/
        │
        ├── BookingWidget.tsx              Root shell — layout, step router, session timer
        ├── BookingWidget.module.scss
        │
        ├── types/
        │   └── index.ts                   All domain types + API request/response types (✅ created)
        │
        ├── store/
        │   └── bookingStore.ts            Zustand store + selectors + convenience hooks (✅ created)
        │
        ├── api/
        │   └── bookingApi.ts              fetch wrapper + all 6 endpoints + query key factories (✅ created)
        │
        ├── hooks/
        │   ├── useAvailability.ts         TanStack Query — GET /availability (stale 3min)
        │   ├── useRoomDetail.ts           TanStack Query — GET /rooms/:id (stale 10min)
        │   ├── useRates.ts                TanStack Query — GET /rooms/:id/rates (stale 2min)
        │   ├── useExtras.ts               TanStack Query — GET /extras (stale 10min)
        │   ├── useCreateBooking.ts        TanStack Mutation — POST /bookings
        │   ├── useConfirmation.ts         TanStack Query — GET /bookings/:ref (stale 30min)
        │   ├── useSessionTimeout.ts       Session inactivity timer + warn/expire callbacks
        │   └── useNights.ts               Derives night count from searchParams
        │
        ├── constants/
        │   ├── steps.ts                   Step metadata (label, route, prerequisites)
        │   ├── queryConfig.ts             TanStack Query staleTime + refetchOnFocus per endpoint
        │   └── arrivalSlots.ts            Default arrival time slots for guest form select
        │
        ├── utils/
        │   ├── price.ts                   formatPrice(), perNightPrice(), grandTotal()
        │   ├── dates.ts                   countNights(), formatDisplayDate(), formatDateRange()
        │   ├── validation.ts              validateField(), validateGuestForm(), isFormValid()
        │   ├── ics.ts                     buildIcsContent(), downloadIcs() — .ics calendar file
        │   └── searchParams.ts            searchParamsToUrl(), urlToSearchParams()
        │
        ├── components/
        │   │
        │   ├── BookingHeader/             Persistent summary — sidebar (desktop) / drawer (mobile)
        │   ├── StepIndicator/             Progress bar (desktop) / step pill (mobile)
        │   │
        │   ├── DateRangePicker/           Dual-month inline (desktop) / bottom sheet (mobile)
        │   ├── GuestSelector/             Stepper popover — adults, children (+ages), rooms
        │   ├── SearchButton/              Thin Button wrapper with loading label
        │   │
        │   ├── RoomCard/                  Room result card — photo, info hierarchy, CTAs
        │   ├── RoomGallery/               Card thumbnail+lightbox (desktop) / carousel (mobile)
        │   ├── RoomAmenities/             Iconified amenity list — card (truncated) / detail (full)
        │   ├── SelectRoomButton/          Room CTA — handles AVAILABLE / LIMITED / SOLD_OUT states
        │   ├── NoRoomsAvailable/          3-tier recovery: alt date / modify search / contact
        │   │
        │   ├── RateCard/                  Rate card with accordion breakdown, featured badge
        │   ├── RateRestrictions/          Restriction chips with violation highlight
        │   ├── SelectRateButton/          Rate CTA — handles restriction blocks + tooltip
        │   ├── RateComparison/            Toggleable comparison table (≥2 rates)
        │   │
        │   ├── ExtraCategory/             Category heading + list of ExtraItem
        │   ├── ExtraItem/                 Toggle / stepper extra card with total pricing
        │   │
        │   ├── GuestDetails/             Personal details + invoice/loyalty gated groups
        │   ├── SpecialRequests/           Arrival slot select + free-text textarea
        │   ├── BookingSummary/            Review (pre-submit) and Confirmation (with ref) variants
        │   │
        │   ├── PriceDisplay/             Intl.NumberFormat wrapper — per-night / total / both
        │   ├── AvailabilityBadge/         AVAILABLE (hidden) / LIMITED (amber) / SOLD_OUT (muted)
        │   ├── CancellationBadge/         FREE (green) / PARTIAL (amber) / NON_REFUNDABLE (red)
        │   └── StepGuard/                 Prerequisite gate — redirects to correct step if unmet
        │
        └── steps/
            ├── SearchStep/                Step 0 — date + guest search form
            ├── RoomListStep/              Step 1 — room cards + detail drawer
            ├── RateSelectionStep/         Step 2 — rate cards + comparison + non-refundable modal
            ├── ExtrasStep/                Step 3 — categorised extras (auto-skips if empty)
            ├── GuestFormStep/             Step 4 — guest form + booking summary + submit
            └── ConfirmationStep/          Step 5 — confirmation card + ICS + print
```

---

## 2. Implementation Sequence

Dependencies flow downward. Each phase can begin only when the phase above it is complete.
Items at the same phase level can be built in parallel.

### Phase 0 — Foundation (no dependencies, build first)

These have no internal imports. Everything else depends on them.

| # | File | Rationale |
|---|---|---|
| 0.1 | `types/index.ts` ✅ | Every other file imports from here |
| 0.2 | `constants/steps.ts` ✅ | Store + components reference step metadata |
| 0.3 | `constants/queryConfig.ts` ✅ | All hooks import stale times |
| 0.4 | `utils/price.ts` ✅ | PriceDisplay + selectors depend on this |
| 0.5 | `utils/dates.ts` ✅ | DateRangePicker + SearchStep depend on this |
| 0.6 | `utils/validation.ts` ✅ | GuestFormStep depends on this |
| 0.7 | `utils/ics.ts` ✅ | ConfirmationStep depends on this |
| 0.8 | `utils/searchParams.ts` ✅ | BookingWidget URL sync depends on this |
| 0.9 | `constants/arrivalSlots.ts` ✅ | SpecialRequests depends on this |

### Phase 1 — Data layer (depends on Phase 0)

These can all be built in parallel once Phase 0 is done.

| # | File | Rationale |
|---|---|---|
| 1.1 | `api/bookingApi.ts` ✅ | All hooks depend on this |
| 1.2 | `store/bookingStore.ts` ✅ | All step components + hooks depend on this |

### Phase 2 — MSW Mocks (depends on Phase 1, parallel with Phase 3)

> Build mocks before components so every component can be developed without a live API.

| # | File | What to mock |
|---|---|---|
| 2.1 | `src/mocks/handlers/availability.ts` | `GET /availability` — happy path + no-availability |
| 2.2 | `src/mocks/handlers/rooms.ts` | `GET /rooms/:id` — full room detail |
| 2.3 | `src/mocks/handlers/rates.ts` | `GET /rooms/:id/rates` — 3 rates (free/partial/non-refundable) |
| 2.4 | `src/mocks/handlers/extras.ts` | `GET /extras` — 3 categories, 6 extras; also empty response |
| 2.5 | `src/mocks/handlers/bookings.ts` | `POST /bookings` — success + each error code |
| 2.6 | `src/mocks/handlers/confirmation.ts` | `GET /bookings/:ref` |
| 2.7 | `src/mocks/fixtures/` | Static fixture objects typed against domain interfaces |
| 2.8 | `src/mocks/browser.ts` | MSW service worker setup |

### Phase 3 — Query hooks (depends on Phase 1)

All can be built in parallel.

| # | File |
|---|---|
| 3.1 | `hooks/useAvailability.ts` ✅ |
| 3.2 | `hooks/useRoomDetail.ts` ✅ |
| 3.3 | `hooks/useRates.ts` ✅ |
| 3.4 | `hooks/useExtras.ts` ✅ |
| 3.5 | `hooks/useCreateBooking.ts` ✅ |
| 3.6 | `hooks/useConfirmation.ts` ✅ |
| 3.7 | `hooks/useSessionTimeout.ts` ✅ |
| 3.8 | `hooks/useNights.ts` ✅ |

### Phase 4 — Shared / atomic components (depends on Phase 0)

No store or API dependency. Build in parallel. These unblock all step components.

| # | Component | Unblocks |
|---|---|---|
| 4.1 | `PriceDisplay` | RoomCard, RateCard, BookingSummary |
| 4.2 | `AvailabilityBadge` | RoomCard |
| 4.3 | `CancellationBadge` | RoomCard, RateCard |
| 4.4 | `StepGuard` | All steps |
| 4.5 | `RoomAmenities` (card variant) | RoomCard |
| 4.6 | `RateRestrictions` | RateCard |
| 4.7 | `SelectRoomButton` | RoomCard |
| 4.8 | `SelectRateButton` | RateCard |
| 4.9 | `SearchButton` | SearchStep |

### Phase 5 — Composite components (depends on Phase 4 + Phase 1)

Build in parallel within this phase.

| # | Component | Depends on |
|---|---|---|
| 5.1 | `BookingHeader` | store, PriceDisplay |
| 5.2 | `StepIndicator` | constants/steps |
| 5.3 | `RoomGallery` | — |
| 5.4 | `RoomCard` | RoomGallery, RoomAmenities, AvailabilityBadge, CancellationBadge, PriceDisplay, SelectRoomButton |
| 5.5 | `NoRoomsAvailable` | — |
| 5.6 | `RateCard` | RateRestrictions, CancellationBadge, PriceDisplay, SelectRateButton |
| 5.7 | `RateComparison` | RateCard |
| 5.8 | `ExtraItem` | PriceDisplay |
| 5.9 | `ExtraCategory` | ExtraItem |
| 5.10 | `GuestDetails` | utils/validation |
| 5.11 | `SpecialRequests` | constants/arrivalSlots |
| 5.12 | `BookingSummary` | PriceDisplay, CancellationBadge |
| 5.13 | `DateRangePicker` | utils/dates |
| 5.14 | `GuestSelector` | — |

### Phase 6 — Step screens (depends on Phase 5 + Phase 3 + Phase 2 mocks)

Can be built in parallel once their composite components exist.

| # | Step | Key dependencies |
|---|---|---|
| 6.1 | `SearchStep` | DateRangePicker, GuestSelector, SearchButton, useAvailability |
| 6.2 | `RoomListStep` | RoomCard, NoRoomsAvailable, useAvailability |
| 6.3 | `RateSelectionStep` | RateCard, RateComparison, useRates |
| 6.4 | `ExtrasStep` | ExtraCategory, ExtraItem, useExtras |
| 6.5 | `GuestFormStep` | GuestDetails, SpecialRequests, BookingSummary, useCreateBooking, utils/validation |
| 6.6 | `ConfirmationStep` | BookingSummary, useConfirmation, utils/ics |

### Phase 7 — Root shell (depends on Phase 5 + Phase 6)

| # | File | Notes |
|---|---|---|
| 7.1 | `BookingWidget.tsx` | Wires all steps, session timer, URL sync, history API |

### Phase 8 — Integration & polish (final, sequential)

| # | Task |
|---|---|
| 8.1 | Wire `BookingWidget` into the host application entry point |
| 8.2 | E2E test: full happy path (Search → Confirmation) |
| 8.3 | E2E test: error paths (ROOM_UNAVAILABLE, RATE_PRICE_CHANGED, SESSION_EXPIRED) |
| 8.4 | Accessibility audit (keyboard nav, screen reader, colour contrast) |
| 8.5 | Performance audit (Core Web Vitals, lazy loading, image optimisation) |

---

## 3. What to Mock First (Phase 2 priority order)

1. **`GET /availability` — happy path** → unblocks RoomListStep development immediately.
2. **`GET /rooms/:id/rates` — 3 rate variants** → unblocks RateSelectionStep (most complex UX).
3. **`POST /bookings` — success + RATE_PRICE_CHANGED** → unblocks GuestFormStep + error handling.
4. **`GET /availability` — no-availability response** → unblocks NoRoomsAvailable component.
5. **`GET /extras` — with extras + empty** → unblocks ExtrasStep + auto-skip logic.
6. **`GET /rooms/:id`** → unblocks room detail drawer.
7. **`GET /bookings/:ref`** → unblocks ConfirmationStep refresh scenario.

---

## 4. Revision History

| Version | Date | Author | Notes |
|---|---|---|---|
| 1.0 | 2026-03-14 | Senior Frontend Engineer | Initial project structure, implementation sequence, stub files created |
