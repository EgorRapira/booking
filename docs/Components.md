# Booking Engine — Component Specifications

> Built on React 19 + TypeScript (strict) + SCSS Modules + Custom UI Kit.
> All type references (`SearchParams`, `RoomCategory`, etc.) are defined in `/docs/Architecture.md § 5.1`.
> Store references (`useBookingStore`) refer to the Zustand store defined in `/docs/Architecture.md § 6`.

---

## 1. Component Inventory

| Component | File path | UI Kit base | Step |
|---|---|---|---|
| `BookingWidget` | `src/features/booking/BookingWidget.tsx` | — | Root shell |
| `BookingHeader` | `src/features/booking/components/BookingHeader/` | Card, Drawer | Persistent 0–4 |
| `StepIndicator` | `src/features/booking/components/StepIndicator/` | — | Persistent 0–4 |
| `SearchStep` | `src/features/booking/steps/SearchStep/` | — | Step 0 |
| `DateRangePicker` | `src/features/booking/components/DateRangePicker/` | Popover, BottomSheet | Step 0 |
| `GuestSelector` | `src/features/booking/components/GuestSelector/` | Popover, Stepper | Step 0 |
| `SearchButton` | `src/features/booking/components/SearchButton/` | Button | Step 0 |
| `RoomListStep` | `src/features/booking/steps/RoomListStep/` | — | Step 1 |
| `RoomCard` | `src/features/booking/components/RoomCard/` | Card | Step 1 |
| `RoomGallery` | `src/features/booking/components/RoomGallery/` | Lightbox, Carousel | Step 1 |
| `RoomAmenities` | `src/features/booking/components/RoomAmenities/` | Icon, Tag | Step 1 |
| `SelectRoomButton` | `src/features/booking/components/SelectRoomButton/` | Button | Step 1 |
| `NoRoomsAvailable` | `src/features/booking/components/NoRoomsAvailable/` | EmptyState | Step 1 |
| `RateSelectionStep` | `src/features/booking/steps/RateSelectionStep/` | — | Step 2 |
| `RateCard` | `src/features/booking/components/RateCard/` | Card | Step 2 |
| `RateRestrictions` | `src/features/booking/components/RateRestrictions/` | Badge, Tooltip | Step 2 |
| `SelectRateButton` | `src/features/booking/components/SelectRateButton/` | Button | Step 2 |
| `RateComparison` | `src/features/booking/components/RateComparison/` | Table | Step 2 |
| `ExtrasStep` | `src/features/booking/steps/ExtrasStep/` | — | Step 3 |
| `ExtraCategory` | `src/features/booking/components/ExtraCategory/` | — | Step 3 |
| `ExtraItem` | `src/features/booking/components/ExtraItem/` | Card, Toggle | Step 3 |
| `GuestFormStep` | `src/features/booking/steps/GuestFormStep/` | — | Step 4 |
| `GuestDetails` | `src/features/booking/components/GuestDetails/` | Form, Input, Select | Step 4 |
| `SpecialRequests` | `src/features/booking/components/SpecialRequests/` | Textarea | Step 4 |
| `BookingSummary` | `src/features/booking/components/BookingSummary/` | Card | Steps 4–5 |
| `ConfirmationStep` | `src/features/booking/steps/ConfirmationStep/` | — | Step 5 |
| `PriceDisplay` | `src/features/booking/components/PriceDisplay/` | — | Shared |
| `AvailabilityBadge` | `src/features/booking/components/AvailabilityBadge/` | Badge | Shared |
| `CancellationBadge` | `src/features/booking/components/CancellationBadge/` | Badge | Shared |
| `StepGuard` | `src/features/booking/components/StepGuard/` | — | Shared |

---

## 2. Root Shell

### 2.1 `BookingWidget`

**File:** `src/features/booking/BookingWidget.tsx`

```typescript
// No external props — this is the SPA entry point mounted by the router.
// Reads all state from useBookingStore.

interface BookingWidgetProps {
  /**
   * Hotel identifier injected by the host page (e.g. from a data attribute).
   * Stored in the Zustand store on mount; passed to all API calls.
   */
  hotelId: string;
  /** BCP 47 locale; defaults to navigator.language */
  locale?: string;
  /** ISO 4217 currency code; defaults to hotel's base currency from config */
  currency?: string;
}

// Local state: none — all state lives in the store.
```

**Renders:**
- Outer layout shell: two-column on desktop (content column + summary sidebar), single column on mobile.
- `<BookingHeader />` — sticky summary, rendered on steps 0–4.
- `<StepIndicator />` — progress bar, rendered on steps 0–4.
- Current step component via a step→component map (no router `<Switch>` inside — step is in store).
- `<SessionTimeoutModal />` — triggered by session timer, overlaid on any step.
- `<PriceChangedModal />` — shown when `store.priceChangedAlert` is non-null.

**Behavior:**
- On mount: initialises `sessionId` if absent, restores state from `sessionStorage` via Zustand persist middleware.
- Syncs `currentStep` to the URL (`history.pushState`) on every step change.
- Listens to `popstate` to restore the correct step when the user hits browser back.
- Sets up an inactivity timer; fires `store.refreshActivity()` on any user interaction. At T−2 min fires the session warning.
- On `visibilitychange` (tab return after > 5 min): re-validates availability silently via TanStack Query `invalidateQueries`.

**Responsive:**
- `< 768px`: single column; `BookingHeader` is a bottom drawer.
- `≥ 1024px`: two-column; `BookingHeader` is a sticky right sidebar.

**SCSS:** `BookingWidget.module.scss` — grid layout only; step content is unstyled by this component.

---

## 3. Persistent Components (Steps 0–4)

### 3.1 `BookingHeader`

**File:** `src/features/booking/components/BookingHeader/BookingHeader.tsx`

```typescript
interface BookingHeaderProps {
  /** Controls collapsed/expanded state on mobile (drawer). */
  isExpanded: boolean;
  onToggle: () => void;
}

// Local state: none — reads from store.
// Store fields consumed:
//   searchParams, selectedRoom, selectedRate, selectedExtras, currentStep
// Store selectors consumed:
//   totalPrice(state)
```

**Renders:**

```
Hotel name
Check-in  →  Check-out   (formatted dates)
N nights · X adults

─────────────────────────
Room name           (Step 1+)
Rate name           (Step 2+)
Extras subtotal     (Step 3+, only if extras selected)
─────────────────────────
Total  €XXX
       incl. taxes & fees

[Modify search ↗]   (Steps 1–4)
```

**Behavior:**
- **Desktop:** always-visible sticky right sidebar (position: sticky, top: 0). Never collapses.
- **Mobile:** sticky bottom bar showing dates + total only. Tap anywhere on the bar to expand a bottom drawer with full summary. Expand/collapse controlled by `isExpanded` prop (state owned by `BookingWidget`).
- "Modify search" calls `store.resetFromSearch()` after a confirmation dialog ("Changing your search will clear your room and rate selection. Continue?"). Dialog is managed as local state inside this component.
- Total price updates in real time as extras are toggled (Zustand subscription).
- `aria-live="polite"` on the total price element so screen readers announce updates.
- On step 5 (Confirmation): this component is not rendered; `BookingSummary` inside `ConfirmationStep` takes its role.

**SCSS:** `BookingHeader.module.scss` — separate classes for `--desktop` (sidebar) and `--mobile` (drawer handle + sheet).

---

### 3.2 `StepIndicator`

**File:** `src/features/booking/components/StepIndicator/StepIndicator.tsx`

```typescript
interface StepConfig {
  step: 0 | 1 | 2 | 3 | 4 | 5;
  label: string;
}

interface StepIndicatorProps {
  /** All steps with their display labels. */
  steps: StepConfig[];
  currentStep: number;
  /**
   * Steps the user has already completed and can navigate back to.
   * Clicking a completed step calls onStepClick.
   */
  completedSteps: number[];
  onStepClick: (step: number) => void;
}

// Local state: none.
```

**Renders:**
- **Desktop:** Horizontal bar. Completed steps = filled circle + label, clickable. Current step = highlighted, not a link. Future steps = muted, not interactive.
- **Mobile:** Compact pill — `"← Step 2 of 5 · Room Selection"`. Tapping the back arrow calls `onStepClick(currentStep - 1)`.

**Behavior:**
- `onStepClick` is only callable for `completedSteps`. `BookingWidget` validates the target step before calling `store.goToStep`.
- Keyboard: completed step items are `<button>` elements; current and future steps are `<span>`.
- `aria-current="step"` on the current step item.
- `aria-disabled="true"` on future step items.

**SCSS:** `StepIndicator.module.scss`

---

## 4. Step 0 — Search

### 4.1 `SearchStep`

**File:** `src/features/booking/steps/SearchStep/SearchStep.tsx`

```typescript
// No props — reads/writes searchParams from store.
// Local state:
interface SearchStepState {
  /** Draft dates before the user confirms; committed to store on search */
  draftCheckIn: string | null;
  draftCheckOut: string | null;
  /** Draft occupancy; committed to store on search */
  draftRooms: RoomOccupancy[];
  promoCode: string;
  promoCodeVisible: boolean;
}
```

**Renders:**
- Hero area (hotel name, optional background image — static, not from API).
- `<DateRangePicker />` — check-in / check-out.
- `<GuestSelector />` — adults, children, rooms.
- Optional promo code text input (toggled via "Have a promo code?" link).
- `<SearchButton />`.

**Behavior:**
- Form validation runs on `SearchButton` click, not on individual field changes.
- Validation errors shown inline beneath each field group.
- On valid submit: commits draft values to store (`store.setSearchParams`), triggers TanStack Query fetch for availability, navigates to Step 1 on success.
- On API error: shows inline error beneath the search form; does not navigate.
- If `store.searchParams` is already set (user returns from step 1+): pre-fills fields from store.

**Loading state:**
- `SearchButton` enters loading state. A full-page `RoomListStep` skeleton pre-mounts beneath the search form while the query resolves (avoids flash of empty state on navigation).

**Responsive:**
- Mobile: fields stack vertically; date picker and guest selector each open full-screen bottom sheets.
- Desktop: fields are inline in a single row if viewport permits; otherwise two rows.

---

### 4.2 `DateRangePicker`

**File:** `src/features/booking/components/DateRangePicker/DateRangePicker.tsx`

```typescript
interface DateRangePickerProps {
  checkIn: string | null;
  checkOut: string | null;
  onChange: (checkIn: string | null, checkOut: string | null) => void;
  /** Dates to render as unavailable (greyed, unselectable) */
  unavailableDates?: string[];
  /**
   * Min-stay hint per date cell.
   * Key = ISO date, value = minimum nights required from that date.
   * Renders a small indicator on the calendar cell.
   */
  minStayHints?: Record<string, number>;
  /** Earliest selectable date; defaults to today */
  minDate?: string;
  disabled?: boolean;
  /** ID for the label association */
  id?: string;
}

// Local state:
interface DateRangePickerState {
  isOpen: boolean;
  /** "check-in" = awaiting check-in click, "check-out" = awaiting check-out click */
  selectionPhase: "check-in" | "check-out";
  /** Hovered date for range highlight preview */
  hoveredDate: string | null;
  /** Viewport: drives inline vs bottom-sheet rendering */
  isMobile: boolean;
}
```

**Renders:**
- Trigger: two read-only inputs ("Check-in" / "Check-out") side by side.
- **Desktop panel:** inline dual-month calendar, no modal overlay. Appears below the trigger row.
- **Mobile panel:** full-screen bottom sheet with vertically scrollable single-month list (12 months rendered).
- Selected range rendered as a continuous highlight band between check-in and check-out dates.
- Past dates: visually disabled (lower opacity, cursor: not-allowed). Not just validation — disabled in the DOM (`aria-disabled`).
- Min-stay hint cells: small dot indicator + tooltip on hover/focus ("3-night minimum from this date").

**Behavior:**
- Phase 1 (check-in selection): clicking any valid date sets check-in, advances phase to "check-out".
- Phase 2 (check-out selection): clicking any date after check-in sets check-out and calls `onChange`. Clicking before check-in resets to phase 1 with the clicked date as new check-in.
- Pressing `Escape` closes the panel without committing changes.
- Pressing `Tab` out of the panel closes it.
- Arrow key navigation within a calendar month (left/right for day, up/down for week).
- `Enter` / `Space` selects the focused date.
- Mobile "Done" button required to close; tapping outside the sheet closes it.

**Accessibility:**
- `role="application"` on the calendar grid with `aria-label="Date range picker"`.
- Each day cell: `role="button"`, `aria-label="[Day, Month Date]"`, `aria-disabled` for past/unavailable dates, `aria-pressed="true"` for selected dates, `aria-selected` for range days.
- `aria-live="polite"` region announces the selected range: "Check-in: 10 March. Check-out: 13 March. 3 nights."

---

### 4.3 `GuestSelector`

**File:** `src/features/booking/components/GuestSelector/GuestSelector.tsx`

```typescript
interface GuestSelectorProps {
  rooms: RoomOccupancy[];
  onChange: (rooms: RoomOccupancy[]) => void;
  /**
   * Maximum occupancy enforced at the stepper level.
   * Disables the + button when the per-room total would exceed this.
   */
  maxOccupancyPerRoom?: number;
  maxAdultsPerRoom?: number;
  maxChildrenPerRoom?: number;
  /** Max total number of rooms */
  maxRooms?: number;
  disabled?: boolean;
}

// Local state:
interface GuestSelectorState {
  isOpen: boolean;
  /** Draft copy of rooms; committed to parent only on "Done" */
  draftRooms: RoomOccupancy[];
}
```

**Renders:**
- Trigger field: read-only input showing a summary e.g. "2 Adults · 1 Child · 1 Room". Chevron icon toggles the popover.
- **Popover / bottom sheet** (mobile = bottom sheet, desktop = popover below the trigger):
  - Room count stepper row.
  - Per-room sections (when rooms > 1, each room is a labelled group: "Room 1", "Room 2", etc.):
    - Adults stepper: min 1, max `maxAdultsPerRoom`.
    - Children stepper: min 0, max `maxChildrenPerRoom`.
    - Per-child age selector row (shown when children > 0 for that room): one `<select>` per child, values 0–17, labelled "Child N age".
  - "Done" button — commits `draftRooms` to parent.

**Behavior:**
- `+` stepper button is disabled when the per-room occupancy cap would be exceeded; shows a tooltip "Maximum X guests per room".
- Room `−` button: removing a room that already has occupancy set shows a confirmation: "Remove room 2?" (UI Kit confirm popover).
- Children age selects are required when a child is present; "Done" is disabled until all ages are filled.
- Pressing `Escape` discards draft and closes.

**Accessibility:**
- Stepper buttons: `aria-label="Increase adults in Room 1, currently 2"`.
- Child age selects: `aria-label="Age of Child 1 in Room 1"`.
- `aria-expanded` on the trigger input.
- Focus trap inside the popover/sheet.

---

### 4.4 `SearchButton`

**File:** `src/features/booking/components/SearchButton/SearchButton.tsx`

```typescript
interface SearchButtonProps {
  isLoading: boolean;
  isDisabled: boolean;
  onClick: () => void;
  /** Full-width on mobile by default; can be constrained on desktop */
  fullWidth?: boolean;
}
```

**Renders:** UI Kit `<Button variant="primary" size="lg">`. Label: "Check Availability". Loading label: "Searching…" with a spinner. Wraps the UI Kit loading state pattern.

**Behavior:** Purely presentational; click handling and loading state are owned by `SearchStep`.

---

## 5. Step 1 — Room List

### 5.1 `RoomListStep`

**File:** `src/features/booking/steps/RoomListStep/RoomListStep.tsx`

```typescript
// No props — reads searchParams from store.
// TanStack Query: useAvailabilityQuery(searchParams)
// Local state:
interface RoomListStepState {
  detailRoomId: string | null; // which room has the detail drawer open
}
```

**Renders:**
- Room summary bar (recap of dates + guests — not the full `BookingHeader`).
- List of `<RoomCard />` components, one per `RoomCategory` in the query result.
- Room detail drawer/modal: `<RoomDetailDrawer roomId={detailRoomId} />` (desktop: right-panel drawer; mobile: full-screen modal). Contains full gallery, full amenity list, full description.
- `<NoRoomsAvailable />` when the query returns `hasAvailability: false`.
- Skeleton: 3 `<RoomCard.Skeleton />` placeholders while loading.

**Behavior:**
- `useAvailabilityQuery` is initialised with `store.searchParams`. If searchParams is null, the `StepGuard` redirects to Step 0 before this component mounts.
- When a room's "Select Room" is clicked: `store.selectRoom(room)` + navigate to Step 2.
- When a room's "View Details" is clicked: opens the detail drawer (`detailRoomId = room.id`).
- On query stale (window focus): silently re-fetches. If any previously `AVAILABLE` room becomes `SOLD_OUT`, shows a toast: "Availability has been updated."
- Rooms with `availabilityStatus === "SOLD_OUT"` are rendered at the bottom of the list with a disabled "Sold Out" state.

**Responsive:**
- Mobile: single-column card list.
- Desktop: single-column cards (wide cards) with the right-panel drawer occupying ~40% of the viewport when open.

---

### 5.2 `RoomCard`

**File:** `src/features/booking/components/RoomCard/RoomCard.tsx`

```typescript
interface RoomCardProps {
  room: RoomCategory;
  nights: number;
  currency: CurrencyCode;
  /** Opens the room detail drawer/modal */
  onViewDetails: (roomId: string) => void;
  onSelect: (room: RoomCategory) => void;
  isSelected?: boolean;
}

// Local state: none — purely presentational.
```

**Renders (information hierarchy per UX spec):**

```
┌─────────────────────────────────────────┐
│  [RoomGallery] — photo(s) + count badge │
├─────────────────────────────────────────┤
│  Room name           [AvailabilityBadge]│
│  Size m²  ·  Bed type  ·  View          │
│  [RoomAmenities] — top 5 iconified      │
│  Max occupancy icon + label             │
│  [CancellationBadge]                    │
├─────────────────────────────────────────┤
│  From  €XXX / night                     │
│        €XXX total (N nights)            │
│  [View Details]    [SelectRoomButton]   │
└─────────────────────────────────────────┘
```

**Behavior:**
- `SOLD_OUT` rooms: card rendered with reduced opacity, `SelectRoomButton` replaced by a disabled "Sold Out" button, `AvailabilityBadge` shows "Sold Out".
- `LIMITED` rooms: `AvailabilityBadge` shows "Only X left" in amber.
- "View Details" is a secondary text button — triggers `onViewDetails`.
- `isSelected` applies a visual highlight border (for when the user navigates back to this step).

**Accessibility:**
- Card is not itself interactive; the two CTAs are `<button>` elements.
- `aria-label` on `SelectRoomButton` includes room name: "Select Superior Room".

---

### 5.3 `RoomGallery`

**File:** `src/features/booking/components/RoomGallery/RoomGallery.tsx`

```typescript
interface RoomGalleryProps {
  photos: RoomPhoto[];
  roomName: string;
  /**
   * "card" = compact thumbnail(s) shown on the room card.
   * "detail" = full lightbox / carousel shown in the detail drawer.
   */
  variant: "card" | "detail";
}

// Local state:
interface RoomGalleryState {
  activeIndex: number;
  isLightboxOpen: boolean; // only used in variant="card"
}
```

**Renders:**
- `variant="card"` **desktop**: single primary photo (16:9 crop). Photo count badge bottom-right ("1 / 12"). Clicking the photo opens the lightbox overlay.
- `variant="card"` **mobile**: horizontally swipeable carousel within the card. Photo counter badge.
- `variant="detail"`: full-width hero image + thumbnail strip below. Arrows navigate. Supports swipe on touch.
- Lightbox (variant="card", desktop): full-screen overlay, arrows, keyboard navigation, Escape to close. Renders as a `<dialog>` element.
- Photo skeleton: aspect-ratio box with shimmer while the image loads (`aspectRatio` from `RoomPhoto` drives the placeholder dimensions to prevent layout shift).

**Behavior:**
- Images are lazy-loaded. The primary photo is `loading="eager"` only for the first card in the list; all others `loading="lazy"`.
- `srcSet` from `RoomPhoto.srcSet` is used to serve appropriately sized images.
- Lightbox: traps focus, closes on `Escape`, closes on backdrop click.

**Accessibility:**
- Each `<img>` uses `RoomPhoto.altText`.
- Lightbox: `role="dialog"`, `aria-modal="true"`, `aria-label="Photos of [roomName]"`.
- Arrow buttons: `aria-label="Next photo"` / `"Previous photo"`.
- Photo count live region: `aria-live="polite"` announces "Photo 3 of 12" on navigation.

---

### 5.4 `RoomAmenities`

**File:** `src/features/booking/components/RoomAmenities/RoomAmenities.tsx`

```typescript
interface RoomAmenitiesProps {
  amenities: AmenityGroup[];
  /**
   * "card" = show top N highlighted amenities, iconified, inline.
   * "detail" = show all groups with category headings.
   */
  variant: "card" | "detail";
  /** Max amenities shown in card variant before truncation. Default: 5 */
  maxVisible?: number;
}
```

**Renders:**
- `variant="card"`: horizontal row of `maxVisible` amenity icons (UI Kit `<Icon iconKey={...} />`) with short labels. If total amenities > `maxVisible`, shows "+N more" text link that calls `onViewDetails` on the parent card.
- `variant="detail"`: grouped list with `AmenityCategory` as a heading per group. Each item: icon + label. Full list, no truncation.

**Behavior:** Purely presentational.

**Accessibility:**
- Each amenity icon: `aria-hidden="true"`. Visible text label alongside the icon carries the accessible name.
- If icon-only is rendered (no label), the wrapping element has `aria-label`.

---

### 5.5 `SelectRoomButton`

**File:** `src/features/booking/components/SelectRoomButton/SelectRoomButton.tsx`

```typescript
interface SelectRoomButtonProps {
  room: RoomCategory;
  onSelect: (room: RoomCategory) => void;
  isLoading?: boolean;
  isDisabled?: boolean;
  /** "sold-out" renders a non-interactive badge instead of a button */
  availabilityStatus: AvailabilityStatus;
}
```

**Renders:**
- `AVAILABLE` / `LIMITED`: UI Kit `<Button variant="primary">` labelled "Select Room". Loading state when `isLoading`.
- `SOLD_OUT`: UI Kit `<Button variant="ghost" disabled>` labelled "Sold Out". Not a CTA — purely informational.

**Accessibility:** `aria-label="Select [room.name]"` to disambiguate multiple "Select Room" buttons on the page.

---

### 5.6 `NoRoomsAvailable`

**File:** `src/features/booking/components/NoRoomsAvailable/NoRoomsAvailable.tsx`

```typescript
interface NoRoomsAvailableProps {
  searchParams: SearchParams;
  /**
   * Nearest available check-in date returned by the API.
   * If provided, an alternative date CTA is shown.
   */
  nearestAvailableCheckIn: string | null;
  onModifySearch: () => void;
  onSelectAlternativeDate?: (date: string) => void;
}
```

**Renders:**
- Clear heading: "No rooms available for these dates."
- If `nearestAvailableCheckIn` is provided: "Rooms are available from [date]" + "Search from [date]" CTA.
- "Modify your search" secondary CTA (calls `onModifySearch`).
- Contact hotel tertiary link.

**Behavior:** `onModifySearch` navigates back to Step 0 with current search params pre-filled.

**Accessibility:** `role="status"` on the container so the message is announced when the component mounts.

---

## 6. Step 2 — Rate Selection

### 6.1 `RateSelectionStep`

**File:** `src/features/booking/steps/RateSelectionStep/RateSelectionStep.tsx`

```typescript
// No props — reads selectedRoom, searchParams from store.
// TanStack Query: useRatesQuery({ roomId, ...searchParams })
// Local state:
interface RateSelectionStepState {
  isComparisonOpen: boolean;
}
```

**Renders:**
- Selected room mini-summary bar (thumbnail, name, dates — not the full `BookingHeader`).
- "← Back to Rooms" back navigation link.
- List of `<RateCard />` components.
- `<RateComparison />` — expandable comparison table (toggled by "Compare all rates" link, shown only when ≥ 2 rates exist).
- Rate list skeleton while loading.
- Inline error state if API returns `restrictionMessage` (e.g. min-stay not met for all rates).
- `<NonRefundableConfirmModal />` — local UI Kit modal, shown when a non-refundable rate is selected (before navigating forward). Local state controls visibility.

**Behavior:**
- `StepGuard` ensures `selectedRoom` is non-null before mount; redirects to Step 1 otherwise.
- When "Select Rate" is clicked on a non-refundable rate: show confirmation modal before committing. On confirm: `store.selectRate(rate)` + navigate to Step 3.
- When "Select Rate" is clicked on a refundable rate: `store.selectRate(rate)` + navigate to Step 3 immediately.
- If the API returns `RATE_PRICE_CHANGED` error after rate selection attempt: store sets `priceChangedAlert`; `BookingWidget` renders `<PriceChangedModal />`.
- Rates with `bookByDateTime` within 24h show an urgency banner: "Book by [time] to secure this rate."

---

### 6.2 `RateCard`

**File:** `src/features/booking/components/RateCard/RateCard.tsx`

```typescript
interface RateCardProps {
  rate: RoomRate;
  nights: number;
  onSelect: (rate: RoomRate) => void;
  isSelected?: boolean;
}

// Local state:
interface RateCardState {
  isDetailsExpanded: boolean; // toggles full conditions/breakdown
}
```

**Renders:**

```
┌────────────────────────────────────────────┐
│ [isFeatured badge]                          │
│ Rate name              [CancellationBadge] │
│ Description (1–2 lines)                    │
│ ─────────────────────────────────────────  │
│ Included: [icon] Breakfast  [icon] WiFi    │
│ ─────────────────────────────────────────  │
│ [RateRestrictions]                         │
│ ─────────────────────────────────────────  │
│ [▸ Rate details / price breakdown]         │  ← expandable
│ ─────────────────────────────────────────  │
│                      €XXX / night           │
│                      €XXX total (N nights) │
│                      [SelectRateButton]    │
└────────────────────────────────────────────┘
```

**Behavior:**
- "Rate details" accordion: expands to show `PriceLineItem[]` breakdown (taxes, mandatory fees itemised).
- `isSelected` applies a highlighted border (user back-navigated to this step).
- `isFeatured`: renders a "Best Value" badge (UI Kit `<Badge variant="featured">`).

**Accessibility:**
- Accordion trigger: `aria-expanded`, `aria-controls` pointing to the details panel.
- Price values: wrapped in `<span aria-label="€120 per night, €360 total for 3 nights">` to give screen readers a natural reading.

---

### 6.3 `RateRestrictions`

**File:** `src/features/booking/components/RateRestrictions/RateRestrictions.tsx`

```typescript
interface RateRestrictionsProps {
  restrictions: RateRestriction[];
  /**
   * When true, a restriction that blocks the current stay duration
   * is rendered as an error (red) rather than informational (grey).
   */
  hasViolation?: boolean;
  violatingRestrictionType?: RestrictionType;
}
```

**Renders:** Inline list of restriction chips/badges. Each chip:
- Icon (lock, calendar, clock, etc. — keyed from `RestrictionType`).
- Label from `RateRestriction.label` (API-provided, localised).
- If `hasViolation` and `restriction.type === violatingRestrictionType`: renders in error colour with a `<Tooltip>` explaining the violation.

**Behavior:** Purely presentational. Violation state is computed by the parent `RateCard` by comparing the current stay length against the restriction value.

**Accessibility:** Each chip has `aria-label` combining the icon meaning and the label text (since icons are `aria-hidden`).

---

### 6.4 `SelectRateButton`

**File:** `src/features/booking/components/SelectRateButton/SelectRateButton.tsx`

```typescript
interface SelectRateButtonProps {
  rate: RoomRate;
  onSelect: (rate: RoomRate) => void;
  isLoading?: boolean;
  /** True when the current stay violates a rate restriction */
  isBlocked?: boolean;
  blockReason?: string;
}
```

**Renders:**
- Default: UI Kit `<Button variant="primary">` "Select Rate".
- `isBlocked`: UI Kit `<Button variant="primary" disabled>` with a `<Tooltip content={blockReason}>` wrapper. Tooltip explains the restriction without hiding it behind a wall of text on the card.
- `isLoading`: spinner + "Selecting…" label.

**Accessibility:** `aria-disabled="true"` + `aria-describedby` pointing to the restriction message when blocked.

---

### 6.5 `RateComparison`

**File:** `src/features/booking/components/RateComparison/RateComparison.tsx`

```typescript
interface RateComparisonProps {
  rates: RoomRate[];
  nights: number;
  currency: CurrencyCode;
  onSelectRate: (rate: RoomRate) => void;
}

// Local state:
interface RateComparisonState {
  isOpen: boolean;
}
```

**Renders:**
- "Compare all rates" toggle button (shows only when `rates.length >= 2`).
- When open: a scrollable comparison table.
  - Columns: one per rate.
  - Rows: Rate name | Cancellation policy | Inclusions | Total price | CTA.
- On mobile: horizontally scrollable table.

**Behavior:** Selecting a rate from the comparison table calls `onSelectRate` — same flow as selecting from a `RateCard`.

**Accessibility:**
- `<table>` with proper `<thead>` / `<tbody>`. Rate names as `<th scope="col">`.
- "Compare all rates" button: `aria-expanded`, `aria-controls` on the table container.

---

## 7. Step 3 — Extras

### 7.1 `ExtrasStep`

**File:** `src/features/booking/steps/ExtrasStep/ExtrasStep.tsx`

```typescript
// No props — reads selectedRoom, selectedRate, searchParams, selectedExtras from store.
// TanStack Query: useExtrasQuery({ roomId, rateId, ...searchParams })
// Local state: none.
```

**Renders:**
- Step heading: "Enhance your stay" (or similar — copy TBD).
- List of `<ExtraCategory />` components, one per `ExtraCategoryMeta` returned by the API.
- "Continue" primary CTA (always enabled).
- "Skip — I don't need anything extra" text link (same action as Continue; explicit affordance for users who want to bypass).
- Running extras total below the CTA: "Extras: +€XX" — live update on toggle.
- Skeleton: category headings + 2 `<ExtraItem.Skeleton />` placeholders per category while loading.
- If `extras.length === 0` after fetch: this step is auto-skipped (`store.goToStep(4)`) before rendering.

**Behavior:**
- `StepGuard` ensures `selectedRate` is non-null.
- On extra toggle: calls `store.toggleExtra(extra, quantity)` (optimistic update).
- On API unavailability for extras endpoint: shows a non-blocking inline notice ("Extras are currently unavailable") and renders a "Continue" CTA immediately. Does not block the flow.
- On mount: if the API returns extras that were previously selected but are no longer available, show a toast: "The following extras are no longer available and have been removed: [name]." Then call `store.setExtras(validExtras)`.

**Responsive:**
- Mobile: single-column stacked `ExtraItem` list.
- Desktop: 2-column grid within each category.

---

### 7.2 `ExtraCategory`

**File:** `src/features/booking/components/ExtraCategory/ExtraCategory.tsx`

```typescript
interface ExtraCategoryProps {
  meta: ExtraCategoryMeta;
  extras: Extra[];
  selectedExtras: SelectedExtra[];
  onToggle: (extra: Extra, quantity: number) => void;
}
```

**Renders:**
- Category heading (e.g. "Breakfast & Dining", "Transfers", "Wellness").
- List of `<ExtraItem />` for each extra in `meta.extraIds`.

**Behavior:** Purely compositional — passes toggle callbacks down to `ExtraItem`.

---

### 7.3 `ExtraItem`

**File:** `src/features/booking/components/ExtraItem/ExtraItem.tsx`

```typescript
interface ExtraItemProps {
  extra: Extra;
  selectedQuantity: number; // 0 = not selected
  onToggle: (extra: Extra, quantity: number) => void;
}

// Local state:
interface ExtraItemState {
  /** For quantifiable extras, tracks the input before confirming */
  draftQuantity: number;
}
```

**Renders:**

```
┌──────────────────────────────────────────────┐
│ [Photo thumbnail]  Extra name                │
│                    Short description         │
│                    ─────────────────         │
│                    €90 total                 │
│                    €15 · per person · /night │
│                    [Toggle: Add / Added ✓]   │
│                    (quantifiable: [- 2 +])   │
└──────────────────────────────────────────────┘
```

**Behavior:**
- Non-quantifiable: toggle button ("Add" / "Added ✓"). Clicking "Added ✓" removes with quantity = 0.
- Quantifiable: stepper appears when added. Stepper `−` at quantity 1 removes the extra (calls `onToggle(extra, 0)`).
- `isOptional === false`: renders as a locked "Included" chip, no toggle. This scenario should be rare (mandatory fees should be in rate price).
- Price display: `extra.pricing.totalForBooking` as primary (`€90 total`), unit basis as secondary (`€15 · per person · per night`).
- Optimistic update: the toggle/stepper state updates immediately in the store; a revert + toast happens if the action fails.

**Accessibility:**
- Toggle button: `aria-pressed={selectedQuantity > 0}`, `aria-label="Add [extra.name]"` / `"Remove [extra.name]"`.
- Stepper buttons follow the same pattern as `GuestSelector` steppers.
- Photo thumbnail: `aria-hidden="true"` (decorative).

---

## 8. Step 4 — Guest Form

### 8.1 `GuestFormStep`

**File:** `src/features/booking/steps/GuestFormStep/GuestFormStep.tsx`

```typescript
// No props — reads/writes guestForm, guestFormTouched, guestFormErrors from store.
// TanStack Query: useCreateBookingMutation()
// Local state:
interface GuestFormStepState {
  isDuplicateWarningVisible: boolean;
  isSessionExpiredVisible: boolean;
}
```

**Renders:**
- `<GuestDetails />` — personal details + invoice/loyalty optional groups.
- `<SpecialRequests />` — arrival time + free-text requests.
- `<BookingSummary />` — full booking recap above the submit CTA.
- "Complete Booking" submit `<Button variant="primary" size="lg">`.
- "← Back to Extras" secondary back link.
- Legal copy / terms link beneath the CTA.

**Behavior:**
- `StepGuard` ensures `selectedRate` is non-null.
- `BookingHeader` bottom drawer is auto-expanded on mobile when this step mounts.
- On field blur: runs field-level validation, sets `guestFormErrors` in store via `store.touchGuestFormField` + `store.setGuestFormErrors`.
- On "Complete Booking" click:
  1. Validates all fields. Scrolls to + focuses first error if any.
  2. Calls `useCreateBookingMutation.mutate(toBookingDraft(state))`.
  3. On success: `store.setConfirmation(data)` + navigate to Step 5.
  4. On `ROOM_UNAVAILABLE` / `RATE_UNAVAILABLE`: modal prompting return to Step 1.
  5. On `RATE_PRICE_CHANGED`: sets `store.priceChangedAlert`; `PriceChangedModal` renders.
  6. On `VALIDATION_ERROR`: maps `fieldErrors` to `store.setGuestFormErrors`.
  7. On `DUPLICATE_BOOKING`: shows `isDuplicateWarningVisible` confirmation modal.
  8. On `SESSION_EXPIRED`: shows session-expired modal.
  9. On `SERVER_ERROR`: toast — form values preserved.
- Form values are persisted to `sessionStorage` via the Zustand persist middleware.
- `beforeunload` warning fires if `guestForm` is touched and booking not submitted.

---

### 8.2 `GuestDetails`

**File:** `src/features/booking/components/GuestDetails/GuestDetails.tsx`

```typescript
interface GuestDetailsProps {
  values: GuestFormData;
  touched: GuestFormTouched;
  errors: GuestFormErrors;
  onFieldChange: <K extends keyof GuestFormData>(field: K, value: GuestFormData[K]) => void;
  onFieldBlur: (field: keyof GuestFormData) => void;
}
```

**Renders:**

```
[Personal Details]                    ← <fieldset> with <legend>
  First name *      Last name *       ← 2-col on desktop, stacked on mobile
  Email address *
  Phone number      (optional label)

[Billing (optional)]                  ← revealed by checkbox
  [ ] I need a company invoice
    └─ Company name, VAT, Address fields (animated reveal)

[Loyalty (optional)]
  [ ] I have a membership number
    └─ Membership number field
```

**Behavior:**
- All fields use `autocomplete` attributes: `given-name`, `family-name`, `email`, `tel`, `country`, etc.
- Inline error messages rendered below each field: `<span role="alert" id="fieldName-error">`.
- `aria-describedby` on each input points to its error element.
- Invoice / loyalty sections use CSS `max-height` transition for smooth reveal (not `display: none` — avoids layout jump).
- Country of residence: `<select>` populated from a static ISO 3166 country list (not API-dependent).

**Accessibility:**
- `<fieldset>` + `<legend>` for each group (Personal Details, Billing).
- `<label>` for every `<input>` and `<select>`. No placeholder-as-label.
- Required fields: `aria-required="true"` + visible `*` with a legend note "* Required field" at the top of the form.
- Error summary: when form is submitted with errors, an `aria-live="assertive"` region at the top of the form lists all error messages for screen readers.

---

### 8.3 `SpecialRequests`

**File:** `src/features/booking/components/SpecialRequests/SpecialRequests.tsx`

```typescript
interface SpecialRequestsProps {
  arrivalSlot: string | null;
  specialRequests: string | null;
  /** API-provided or fixed time slots for arrival time select */
  arrivalSlots: Array<{ value: string; label: string }>;
  onArrivalSlotChange: (value: string | null) => void;
  onSpecialRequestsChange: (value: string) => void;
}
```

**Renders:**

```
[Stay Preferences]                    ← <fieldset>
  Estimated arrival time   [select]   ← optional
  Special requests         [textarea] ← optional
  Note: "Special requests are not guaranteed and subject to availability."
```

**Behavior:** Purely presentational; change handlers are passed in from `GuestFormStep`.

**Accessibility:** `<label>` for both the select and textarea. The disclaimer note uses `role="note"` or is visually associated via proximity.

---

### 8.4 `BookingSummary`

**File:** `src/features/booking/components/BookingSummary/BookingSummary.tsx`

```typescript
interface BookingSummaryProps {
  /**
   * "review" = shown in GuestFormStep above the submit CTA.
   * "confirmation" = shown in ConfirmationStep (read-only, includes booking ref).
   */
  variant: "review" | "confirmation";
  searchParams: SearchParams;
  room: RoomCategory;
  rate: RoomRate;
  extras: SelectedExtra[];
  currency: CurrencyCode;
  /** Only in "confirmation" variant */
  confirmation?: BookingConfirmation;
}
```

**Renders:**

```
Hotel name
[Check-in]  →  [Check-out]   (formatted, e.g. "Mon 10 Mar – Thu 13 Mar")
N nights · X adults · Y children

Room:  [name]
Rate:  [name]  [CancellationBadge]
Extras:
  - [Extra name]  +€XX   (one line per selected extra)

─────────────────────────────
Base rate:           €XXX
[Extra name]:        +€XX
─────────────────────────────
Total:               €XXX
Taxes included

(confirmation variant only)
Booking ref: [REF-XXXXXX]   [Copy button]
```

**Behavior:**
- `variant="review"`: read-only recap. Provides reassurance before submission.
- `variant="confirmation"`: same data + booking ref. Copy button uses `navigator.clipboard.writeText`.
- `PriceLineItem[]` from `rate.priceBreakdown` + extras are merged for the itemised total section.

**Accessibility:**
- Prices wrapped in `<span aria-label="...">` for natural reading.
- Copy button: `aria-label="Copy booking reference"`, announces "Copied!" via `aria-live` on success.

---

## 9. Step 5 — Confirmation

### 9.1 `ConfirmationStep`

**File:** `src/features/booking/steps/ConfirmationStep/ConfirmationStep.tsx`

```typescript
interface ConfirmationStepProps {
  /** Present when navigated from Step 4 (passed via router state) */
  bookingRef?: string;
}

// TanStack Query: useConfirmationQuery(bookingRef) — used when accessed via direct URL.
// Store: reads store.confirmation first; falls back to query if null.
```

**Renders:**

```
✓  Booking Confirmed                 ← success icon + heading

<BookingSummary variant="confirmation" />

A confirmation email has been sent to [email@…]

[Print / Save as PDF]   [Add to Calendar]

[← Back to hotel website]
```

**Behavior:**
- On mount: replaces the current history entry (`history.replaceState`) to prevent back-navigation into the submitted booking flow.
- `BookingHeader` is not rendered on this step.
- `StepIndicator` is not rendered on this step.
- If `store.confirmation` is null and `bookingRef` is provided: fires `useConfirmationQuery` to re-fetch from the API. Shows a skeleton while loading.
- If both are null: redirects to Step 0 with a toast: "No booking found. Start a new search."
- "Print / Save as PDF": calls `window.print()`. A `@media print` stylesheet hides all non-summary elements.
- "Add to Calendar": generates and triggers download of a `.ics` file constructed from `checkIn`, `checkOut`, `hotel.name`, `bookingRef`.
- On confirmation email failure (`confirmationEmailSentTo` is null): inline notice: "We couldn't send a confirmation email. Please save your booking reference: [REF]."

**Accessibility:**
- Success heading receives focus on mount (`autoFocus` or `useEffect` + `ref.focus()`).
- `role="status"` on the confirmation container to announce to screen readers.

---

## 10. Shared Components

### 10.1 `PriceDisplay`

**File:** `src/features/booking/components/PriceDisplay/PriceDisplay.tsx`

```typescript
interface PriceDisplayProps {
  /** Amount in minor currency units */
  amount: MinorCurrencyAmount;
  currency: CurrencyCode;
  /**
   * "per-night" renders a secondary "/night" label.
   * "total" renders a secondary "total" label.
   * "unit" renders no secondary label.
   */
  variant: "per-night" | "total" | "unit";
  /** When true, renders both per-night and total stacked */
  showBoth?: boolean;
  perNightAmount?: MinorCurrencyAmount;
  nights?: number;
  size?: "sm" | "md" | "lg";
}
```

**Renders:** Formats `amount` using `Intl.NumberFormat` with the correct `currency` and locale. Never uses floats — divides minor units by 100 only at render time.

**Accessibility:** `aria-label` provides a complete spoken description: "€120 per night, €360 total for 3 nights."

---

### 10.2 `AvailabilityBadge`

**File:** `src/features/booking/components/AvailabilityBadge/AvailabilityBadge.tsx`

```typescript
interface AvailabilityBadgeProps {
  status: AvailabilityStatus;
  availableUnits?: number;
}
```

**Renders:**
- `AVAILABLE`: no badge rendered (default state — no noise).
- `LIMITED`: amber badge "Only X left".
- `SOLD_OUT`: muted badge "Sold Out".

**Accessibility:** Badge text is the accessible label. Never colour-only.

---

### 10.3 `CancellationBadge`

**File:** `src/features/booking/components/CancellationBadge/CancellationBadge.tsx`

```typescript
interface CancellationBadgeProps {
  policy: CancellationPolicy;
  /** "compact" = icon + short label. "full" = full summary text. */
  variant?: "compact" | "full";
}
```

**Renders:**
- `FREE_CANCELLATION`: green badge "Free cancellation until [date]".
- `PARTIAL_REFUND`: amber badge "Partial refund".
- `NON_REFUNDABLE`: red badge "Non-refundable".
- All variants pair the colour with a text label and an icon. Never colour-only.

**Accessibility:** `aria-label` provides the full policy summary regardless of visual variant.

---

### 10.4 `StepGuard`

**File:** `src/features/booking/components/StepGuard/StepGuard.tsx`

```typescript
interface StepGuardProps {
  /** The minimum store state required to render this step */
  requires: Array<"searchParams" | "selectedRoom" | "selectedRate">;
  /** Step to redirect to if requirements are not met */
  redirectToStep: 0 | 1 | 2;
  children: React.ReactNode;
}
```

**Renders:** Either `children` (if all requirements are met) or `null` (while triggering a step redirect via `store.goToStep`).

**Behavior:** Checks `useBookingStore` state on every render. If requirements are not met, calls `store.goToStep(redirectToStep)` in a `useEffect`. Avoids rendering the step's data-fetching hooks before prerequisites are ready.

---

## 11. UI Kit Extension Requests

> Components or variants needed from the UI Kit team to support the Booking Engine.

| Component | Requested Variant / Extension | Reason | Priority |
|---|---|---|---|
| `Badge` | `variant="featured"` (gold) | "Best Value" rate badge | High |
| `Badge` | `variant="availability-limited"` (amber) | "Only X left" urgency | High |
| `Button` | `size="lg"` full-width sticky footer variant | Mobile "Complete Booking" CTA | High |
| `BottomSheet` | Swipe-to-dismiss + snap points | Date picker + Guest selector on mobile | High |
| `Stepper` | `+`/`−` numeric input with min/max enforcement | Guest selector, extra quantities | High |
| `Lightbox` | Full-screen photo viewer with swipe + keyboard | Room gallery | Medium |
| `Tooltip` | Trigger on focus (not just hover) | Rate restriction + calendar cell hints | Medium |
| `Accordion` | Single-item expand (no group) | Rate card details panel | Medium |
| `Table` | Horizontally scrollable on mobile | Rate comparison | Medium |
| `Dialog` (modal) | Persistent (not dismissible by backdrop click) | Price-changed alert, sold-out alert | High |

---

## 12. Revision History

| Version | Date | Author | Notes |
|---------|------|--------|-------|
| 1.0 | 2026-03-14 | Senior React Architect | Full component architecture — all 26 components specified |
