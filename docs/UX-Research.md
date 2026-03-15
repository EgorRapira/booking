# Booking Engine — UX Research

> **Scope:** Pattern analysis based on established hotel booking engine conventions.
> All patterns documented here reflect industry-standard UX practices, not proprietary UI details of specific products.

---

## 1. Research Goals

- Identify effective UX patterns across each stage of the hotel booking funnel.
- Document anti-patterns that increase drop-off or cause user confusion.
- Produce actionable recommendations for each flow section to guide design and implementation.

---

## 2. Methodology

### 2.1 Research Methods Used

- Heuristic analysis of established booking engine UX conventions.
- Pattern review from published UX research (Nielsen Norman Group, Baymard Institute).
- Funnel-stage decomposition: Search → Results → Rate Selection → Extras → Guest Form → Confirmation.

### 2.2 Participants

_To be populated when primary research (user interviews, usability tests) is conducted._

### 2.3 Timeline

_To be populated when a research sprint is scheduled._

---

## 3. Competitive Analysis

### 3.1 Benchmarked Products

_Specific UI details of named competitors are intentionally not documented here to avoid fabrication.
When a formal competitive audit is conducted, screenshots and annotated flows will be added._

### 3.2 Key Takeaways

_To be populated after formal benchmarking._

---

## 4. User Journey Maps

### 4.1 Primary Journey — Search to Confirmation

```
[Landing / Search Bar]
        │
        ▼
[Date + Guest Selection] ──── Availability Check (API)
        │
        ▼
[Room Results List]
        │
        ├── [Room Detail / Gallery]
        │
        ▼
[Rate Selection]
        │
        ▼
[Extras / Upsell]
        │
        ▼
[Guest Details Form]
        │
        ▼
[Booking Summary / Review]
        │
        ▼
[Confirmation]
```

**Key decision points:**
1. No availability → Recovery flow (alternative dates, room types).
2. Rate restriction mismatch (min stay, closed to arrival) → Inline feedback before proceeding.
3. Extras step → Skippable; must not gate progress.
4. Form validation → Inline, never block on submit only.

### 4.2 Edge Cases & Alternative Paths

| Trigger | Path |
|---|---|
| No availability for selected dates | Show alternative date suggestions or "Notify me" option |
| Guest count exceeds room capacity | Prompt to add a second room or show only eligible rooms |
| Date change mid-flow | Re-validate rate + extras availability; warn user of changes |
| Rate restriction (min stay not met) | Block selection with clear inline explanation, suggest compliant dates |
| Session timeout | Preserve search params in URL; show re-auth prompt, not blank state |
| Browser back during flow | Restore previous step state; do not reset the entire session |

---

## 5. Pain Points & Insights

### 5.1 Identified Pain Points

**Search & Availability**
- Users do not understand why certain date ranges are greyed out without a tooltip explanation.
- Guest/room selector is a frequent source of confusion when rooms have occupancy limits.
- "No availability" dead ends with no alternative path cause immediate drop-off.

**Room & Rate Selection**
- Showing price-per-night without a visible total creates distrust at checkout when numbers don't match expectations.
- Rate names that are marketing-speak ("Saver", "Flex", "Best") without clear condition summaries force users to read fine print, slowing decisions.
- Long amenity lists without hierarchy obscure the most decision-relevant features (bed type, view, cancellation).

**Extras / Upsell**
- Burying mandatory extras (e.g. resort fee, city tax) in the extras step — rather than surfacing them in the rate card — causes rage-clicks and cart abandonment at summary.
- Pricing displayed per-person per-night for multi-night stays requires mental arithmetic; show the total cost per extra prominently.

**Guest Form**
- Asking for information already captured (e.g. room count, dates) in the form feels redundant.
- Aggressive validation on blur (before a field is complete) is a top friction source.
- Unclear which fields are truly required vs. optional at a glance.

**General Flow**
- No persistent booking summary sidebar during form steps forces users to scroll back to verify their selection.
- Progress indicators absent or non-descriptive ("Step 3 of 5" without step labels).

### 5.2 Opportunities

- Persistent sticky summary panel (room, dates, total) reduces anxiety throughout the flow.
- Showing cancellation policy as a badge on the room/rate card shortens the path to the most common trust signal.
- Pre-filling guest form from a loyalty account or browser autofill increases conversion meaningfully.
- Date flexibility UI ("± 1 day", "Flexible dates") can recover users who hit no-availability.

---

## 6. Information Architecture

### 6.1 Site/Flow Map

```
/                          → Landing (Search Bar)
/results                   → Room Results List
/rooms/:id                 → Room Detail (optional deep-link)
/rates                     → Rate Selection (or inline within results)
/extras                    → Extras / Upsell
/guest-details             → Guest Form
/summary                   → Booking Summary & Review
/confirmation/:bookingRef  → Confirmation
```

> URL params should carry `checkIn`, `checkOut`, `adults`, `children`, `rooms` at every step so the user can share or bookmark mid-flow.

### 6.2 Navigation Model

- **Linear funnel** with a visible step indicator (labelled steps, not just numbers).
- Back navigation always allowed; forward navigation only after step is valid.
- Step indicator links should be navigable back (not forward) without data loss.
- No global site navigation inside the funnel — reduce exit paths intentionally.

---

## 7. Interaction Patterns

### 7.1 Date Picker

#### Pattern A — Inline Dual-Month Calendar (Recommended)

**Description:** Two calendar months displayed side-by-side. Check-in selection locks, then check-out is picked in the same component. Available on desktop by default; collapses to single-month on mobile.

**Rationale:**
- Users can see a full week's context without modal overlay.
- Dual-month eliminates the need to paginate when a stay crosses a month boundary.
- Embedded in the search bar row reduces interaction depth.

**Implementation notes:**
- Highlight the selected range as a continuous band (not just two dots).
- Disable past dates visually (not just via validation).
- Show minimum-stay restrictions directly on calendar cells (e.g. greyed cell + tooltip "3-night minimum").
- Show "price from" per night on calendar cells if the API supports it (high conversion uplift).

#### Pattern B — Modal Calendar (Acceptable on mobile)

**Description:** A full-screen bottom sheet on mobile with a single scrollable month list.

**Rationale:** Mobile viewports cannot comfortably render a dual-month inline calendar. A sheet preserves thumb-reachability.

**Anti-patterns to avoid:**
- Separate date-input fields (text boxes for DD/MM/YYYY) — high error rate, poor mobile UX.
- Requiring users to open two separate pickers for check-in and check-out.
- Closing the picker after check-in is selected before check-out is chosen.

**Recommendation:** Inline dual-month calendar on desktop; bottom-sheet single-month scroll on mobile. Same component, responsive behaviour.

---

### 7.2 Guest / Room Selector

#### Pattern A — Stepper Popover (Recommended)

**Description:** A single trigger field ("2 Adults · 1 Room") opens a popover/dropdown with `+`/`-` steppers per category (Adults, Children, Rooms). Children trigger an age-per-child selector.

**Rationale:**
- Low cognitive load — users see their current selection at a glance.
- Steppers prevent invalid free-text input.
- Children's ages are collected here (needed for rate eligibility), not buried in the guest form.

**Implementation notes:**
- Enforce room occupancy max per stepper (disable `+` when max reached, show tooltip "Max X guests per room").
- When rooms > 1, show a per-room breakdown (Room 1: 2 adults, Room 2: 1 adult, 1 child).
- "Done" button to close popover (do not auto-close on last stepper change).

#### Pattern B — Inline Steppers in Search Bar

**Description:** Adults/Children/Rooms steppers are always visible in the search bar row.

**Anti-patterns to avoid:**
- Free-text input for guest counts.
- Collecting children's ages in the guest form (too late — affects availability).
- No occupancy cap enforcement at this step.

**Recommendation:** Stepper popover. Inline steppers consume too much horizontal space and are awkward on mobile.

---

### 7.3 Availability Display

#### Pattern A — Inventory Status on Room Cards

**Description:** Each room card displays availability state: "Available", "Only 2 left", "Sold out". "Only X left" creates urgency without false scarcity.

**Rationale:** Signals to users which rooms need a quick decision vs. which are safe to compare at leisure.

#### Pattern B — Calendar Availability Heatmap

**Description:** Colour-coded calendar cells (green/amber/red) indicating availability level for each date.

**Rationale:** Helps users self-select to dates with better availability before committing, reducing no-availability dead ends.

#### "No Availability" Recovery Flow

1. Show the dead-end message immediately and clearly ("No rooms available for these dates").
2. Offer **alternative date suggestions** (± 1–2 days with availability shown).
3. Offer **room type relaxation** ("We have availability in a Superior Room for these dates").
4. Offer **"Notify me"** or contact CTA as last resort.

**Anti-patterns:**
- Showing an empty results list with no explanation.
- Showing unavailable rooms as greyed cards with no actionable recovery.
- Redirecting to a generic error page.

---

### 7.4 Room Card Information Hierarchy

**Recommended hierarchy (top to bottom):**

1. **Photo** (primary, 16:9, gallery indicator)
2. **Room name** + **size (m²)** + **bed type**
3. **View / floor** (if relevant to positioning)
4. **Top 4–5 amenities** (iconified: WiFi, AC, Bathtub, Balcony, etc.)
5. **Max occupancy**
6. **Cancellation policy badge** (most searched trust signal)
7. **Price** (per night + total) + **CTA** ("Select" or "View Rates")

**Anti-patterns:**
- Long unordered amenity lists (>8 items) without grouping or truncation.
- Price shown without a total (users re-calculate, lose trust at checkout).
- CTA labelled "Book Now" when the step only selects a room (premature commitment language).

---

### 7.5 Photo Gallery Patterns

#### Pattern A — Card Thumbnail + Lightbox (Recommended)

**Description:** 1–2 photos visible on the card. Clicking opens a full-screen lightbox with swipe/arrow navigation and a photo counter.

**Rationale:** Keeps the results list compact while allowing deep inspection on demand.

#### Pattern B — Card Carousel

**Description:** Horizontally swipeable photo strip within the card itself.

**Rationale:** Good for mobile results lists. Reduces need for a separate gallery step.

**Recommendation:** Card thumbnail + lightbox on desktop; in-card carousel on mobile.

---

### 7.6 Rate Card Structure

**Recommended structure per rate:**

```
┌─────────────────────────────────────────────┐
│ RATE NAME          [Cancellation badge]      │
│ Short description (1–2 lines max)            │
│ ─────────────────────────────────────────── │
│ Included: Breakfast · Early check-in         │
│ Conditions: Non-refundable · Min 2 nights    │
│ ─────────────────────────────────────────── │
│                  €120 / night                │
│                  €360 total (3 nights)       │
│                          [Select Rate]       │
└─────────────────────────────────────────────┘
```

**Implementation notes:**
- Rate name + cancellation policy badge must be immediately scannable.
- "Conditions" (restrictions) must be visible before selection, not in a tooltip.
- Show both per-night and total price simultaneously.
- Visually distinguish free-cancellation vs. non-refundable rates (colour or icon system).
- If rates include breakfast or other inclusions, list them inline — do not hide behind "Details".

**Anti-patterns:**
- Rate names without condition summaries ("Advance Purchase" tells the user nothing about restrictions).
- Price displayed per-night only; total revealed only at summary.
- More than 2 levels of nesting to find cancellation terms.

---

### 7.7 Rate Restriction Display

| Restriction | Recommended display |
|---|---|
| Non-refundable | Red/amber badge on rate card: "Non-refundable" |
| Free cancellation | Green badge: "Free cancellation until [date]" |
| Minimum stay | Inline text under conditions: "Minimum 3 nights" |
| Closed to arrival | Disable date on calendar + tooltip: "Arrival not available on this date" |
| Closed to departure | Disable departure date on calendar + tooltip |
| Advance purchase | Inline: "Must book X days in advance" |
| Max stay | Inline under conditions |

---

### 7.8 Extras / Upsell Patterns

#### Pattern A — Categorised List with Toggles (Recommended)

**Description:** Extras grouped by category (Breakfast, Transfers, Activities, Spa). Each extra has: name, short description, price display, and an add/remove toggle.

**Rationale:** Grouping reduces cognitive load. Toggles give a clear added/not-added state.

#### Pattern B — Card Grid

**Description:** Visual cards per extra with photo, name, price, and CTA.

**Rationale:** Better for experiential extras (spa, tours) where imagery drives purchase intent.

**Pricing display rules:**
- Always show the **total cost** for the full stay prominently.
- Show the per-unit basis (per person, per night, per stay) as secondary text.
- Example: **€90 total** _(€15 per person · per night · 3 nights · 2 guests)_

**Mandatory vs. optional extras:**
- Mandatory fees (resort fee, city tax) must **not** appear in the extras step.
- They must be disclosed in the rate card or search results as "included fees".
- Optional extras: always skippable; "Continue without extras" CTA must be prominent.

**Anti-patterns:**
- Mandatory fees appearing for the first time on the booking summary.
- Extras step that blocks progress (no skip path).
- Per-person-per-night pricing without a total — forces mental arithmetic.

---

### 7.9 Guest Details Form

#### Required Fields (standard hotel booking)

| Field | Notes |
|---|---|
| First name | |
| Last name | |
| Email address | Primary contact + confirmation delivery |
| Phone number | Emergency contact; consider optional for low-friction flows |
| Country of residence | Rate eligibility, tax |
| Estimated arrival time | Operational; often a select, not a time picker |
| Special requests | Free-text, optional, clearly labelled as non-guaranteed |

**Fields to avoid in the main flow:**
- Address (unless required for invoice/business booking — gate behind a checkbox).
- Passport number (collect at check-in, not booking).
- Loyalty number (offer as optional enhancement, not a required field).

#### Field Grouping Pattern

```
[Personal Details]
  First Name | Last Name
  Email Address
  Phone Number (optional)

[Stay Preferences]
  Country of Residence
  Estimated Arrival Time
  Special Requests (textarea)

[Optional]
  [ ] I need an invoice → reveals Company Name, VAT, Address
  [ ] I am a loyalty member → reveals Membership Number
```

#### Validation UX Pattern (Recommended)

- **Validate on blur** (when the user leaves a field) — not on keystroke.
- **Exception:** Email format can validate on keystroke after the `@` character is typed, as this is non-disruptive.
- **On submit:** Scroll to and focus the first invalid field; do not just show a top-level banner.
- Inline error messages directly below the field, in red, with a descriptive message ("Enter a valid email address", not "Invalid input").
- Required fields marked with `*` + a legend at the top of the form.
- Do not disable the submit button — allow submission attempts; they help users understand what's blocking them.

**Anti-patterns:**
- Validating on keystroke for every field (disruptive, anxiety-inducing).
- Generic error messages ("This field is required" for every field).
- Only surfacing errors at the top of the page without field-level indicators.
- Clearing field values on failed submission.

---

### 7.10 Error Handling & Validation (Global)

| Scenario | Pattern |
|---|---|
| API availability error | Inline error on results page, "Try again" CTA, preserve search |
| Rate no longer available | Modal/toast on rate selection: "This rate is no longer available. Here are current rates." |
| Form submission network error | Toast: "Something went wrong. Your details were not lost — please try again." |
| Session timeout | Modal overlay (not page redirect): "Your session has timed out. Your search details have been saved." |
| Duplicate booking warning | Confirm dialog before proceeding |
| Price change since search | Banner on summary page: "Price updated since your search. New total: €X." |

---

## 8. Accessibility Findings

### Keyboard Navigation

- Date picker must be fully keyboard-navigable (arrow keys for day navigation, Enter to select, Escape to close).
- Stepper `+`/`-` buttons must have `aria-label` with current value context ("Increase adults, currently 2").
- Focus management: when a modal/popover opens, focus moves to it; when it closes, focus returns to the trigger.

### Screen Reader Considerations

- Rate cards must use semantic heading hierarchy (not just visual styling).
- Cancellation policy badges need `aria-label` (not just colour coding).
- Price changes (updated totals) must be announced via `aria-live` region.
- Calendar cells with restrictions need `aria-describedby` pointing to the restriction reason.

### Colour & Contrast

- Never use colour as the only differentiator (e.g. available/unavailable dates, free/non-refundable rates).
- Pair colour badges with text labels or icons.
- Minimum contrast ratio: 4.5:1 for normal text, 3:1 for large text (WCAG AA).

### Forms

- All inputs must have associated `<label>` elements (not just `placeholder`).
- Error messages linked to their input via `aria-describedby`.
- Required fields use `aria-required="true"` in addition to visual `*`.

---

## 9. Usability Test Results

### 9.1 Test Scenarios

_To be populated when usability testing is conducted._

### 9.2 Findings & Recommendations

_To be populated after testing._

---

## 10. Open Questions

- Should rate selection be a separate step/page or inline within the room results list?
- What is the minimum guest form for the MVP (phone optional?)?
- Are mandatory fees (resort fee, city tax) surfaced by the API at search time or only at booking time?
- Do we support multi-room bookings in scope (room count > 1)?
- Is an "Extras" step in scope for the MVP or a phase 2 feature?
- What is the session timeout window and does the API support session extension?
- Is loyalty programme integration in scope?

---

## 11. Ideal Booking Flow

> **Context:** React 19 SPA · no page reloads between steps · no payment step · mobile-first.
> Steps are mounted/unmounted in a single route shell; URL updates at each step for shareability and browser-back support.

---

### 11.0 Flow Overview

```
STEP 0          STEP 1            STEP 2          STEP 3              STEP 4         STEP 5
[Search]  ───▶  [Room Selection]  ───▶  [Rate Selection]  ───▶  [Guests & Extras]  ───▶  [Guest Form]  ───▶  [Confirmation]
    ▲                 │ ▲                    │ ▲                       │ ▲                    │
    │                 ▼ │                    ▼ │                       ▼ │                    ▼
  (modify         Room Detail            (back to              (add/remove            (back allowed,
  search)         modal/page             room list)             extras)               no data loss)
```

**URL scheme:**
```
/                                    → Step 0: Search
/results?checkIn=…&checkOut=…&…      → Step 1: Room Selection
/rates/:roomId                       → Step 2: Rate Selection
/extras                              → Step 3: Guests & Extras
/guest-details                       → Step 4: Guest Form
/confirmation/:bookingRef            → Step 5: Confirmation
```

---

### 11.1 Persistent Elements (All Steps 0–4)

#### Booking Summary Bar

**Desktop:** Sticky right-hand sidebar (≥1024px). Always visible. Never collapses.

**Mobile:** Sticky bottom drawer with a collapsed handle. Tap to expand. Auto-expands at Guest Form step.

**Contents:**
```
┌────────────────────────────────────┐
│ 🏨 [Hotel Name]                    │
│ [Check-in]  →  [Check-out]         │
│ [N] nights · [X] adults            │
│ ─────────────────────────────────  │
│ [Room Name]              (Step 1+) │
│ [Rate Name]              (Step 2+) │
│ [Extras subtotal]        (Step 3+) │
│ ─────────────────────────────────  │
│ Total  €XXX                        │
│        incl. taxes & fees          │
│ [Modify search ↗]                  │
└────────────────────────────────────┘
```

**Behaviour rules:**
- Total updates in real-time as extras are toggled.
- "Modify search" triggers a confirmation dialog if the user has progressed past Step 1 ("Changing your search will clear your room and rate selection. Continue?").
- On mobile the collapsed state always shows: dates + total price only.

#### Progress Indicator

**Desktop:** Horizontal labelled step bar, pinned below the hotel header.

**Mobile:** Compact numbered pill (e.g. "Step 2 of 5") + current step name. Not a full stepper to preserve vertical space.

```
Desktop:
  [Search] ── [● Room] ── [Rate] ── [Extras] ── [Details] ── [Confirm]
                  ▲ current

Mobile:
  ← Step 2 of 5 · Room Selection
```

**Behaviour rules:**
- Completed steps are clickable links back (no data loss on back-navigation).
- Future steps are not clickable (cannot skip forward).
- Current step is highlighted, not a link.

---

### 11.2 Step 0 — Search

#### Screen State
Full-page search panel (landing screen). Contains: destination/property name (if single property, pre-filled and locked), date range picker, guest/room selector, search CTA.

#### User Goal
Set trip parameters and launch availability search.

#### Primary Action
**"Check Availability"** — triggers API availability call, navigates to Step 1 on success.

#### Secondary Actions
- None (this is the entry point).
- On single-property sites: destination field may be hidden entirely.

#### Data Captured
| Field | Type | Required |
|---|---|---|
| Check-in date | Date | Yes |
| Check-out date | Date | Yes |
| Adults per room | Integer (per room) | Yes (min 1) |
| Children per room | Integer + ages | No |
| Number of rooms | Integer | Yes (min 1) |

#### Validation Rules — Blocks "Check Availability"
- Check-in date ≥ today.
- Check-out date > check-in date.
- At least 1 adult per room.
- Children ages provided for every child added.
- Stay duration ≥ 1 night.

#### Error States
| Error | Display |
|---|---|
| Past check-in date | Inline calendar: disable past dates; toast if manually typed |
| Check-out ≤ check-in | Inline message below date picker: "Check-out must be after check-in" |
| API search error | Full-page error with "Try again" CTA; preserve all field values |
| No availability at all | Stay on Step 0; show inline message with date-flexibility suggestions |

#### Loading States
- "Check Availability" button enters loading state (spinner + disabled).
- Full-screen skeleton is shown for Step 1 while API responds.
- Search bar remains visible during loading so the user can modify if needed.

#### Edge Cases
- **Property-level unavailability:** Show message with alternative date range suggestions (closest available check-in ± 3 days).
- **Min-stay restriction on all rooms:** Surface restriction inline ("A minimum of X nights is required for these dates") before navigating.

---

### 11.3 Step 1 — Room Selection

#### Screen State
Room results list. Each room card shows: photo carousel (mobile) / thumbnail + gallery trigger (desktop), room name, bed type, size, top amenities (iconified, max 5), max occupancy, cancellation badge, per-night price, total price, "Select Room" CTA.

#### User Goal
Understand available room types and choose the right one.

#### Primary Action
**"Select Room"** on a room card → navigates to Step 2 (Rate Selection) for that room.

#### Secondary Actions
- **"View Details"** → opens room detail (full-screen modal on mobile, right-panel drawer on desktop) with full gallery, full amenity list, room description.
- **"Modify Search"** → returns to Step 0 with search params preserved (with confirmation dialog if already selected a room).
- Scroll / filter / sort within the list (if applicable).

#### Data Captured
| Field | Source |
|---|---|
| Selected `roomId` | User action |
| Room name (display) | API response |

#### Validation Rules
- A room must be selected to proceed. No explicit form validation — progress is gated by the "Select Room" CTA.

#### Error States
| Error | Display |
|---|---|
| API returns empty results | Empty state with recovery options (alt dates, contact hotel) |
| Room becomes unavailable between search and selection | Toast: "This room is no longer available. Availability has been refreshed." — refresh results in place |
| API error on room detail fetch | Inline error inside the detail modal with "Retry" |

#### Loading States
- Initial load: room card skeletons (3–4 cards) matching card dimensions.
- Room detail open: skeleton inside the drawer/modal.
- "Select Room" CTA: brief spinner while navigating to Step 2 (rate fetch).

#### Edge Cases
- **Only 1 room type available:** Show it prominently, skip the "browse" framing.
- **All rooms sold out after search:** Full empty state with date-change CTA.
- **Multi-room booking (rooms > 1):** Each room selection is sequential (Room 1, then Room 2). Progress indicator shows "Room 1 of 2". After all rooms are selected, proceed to Step 2. _(Scope TBD — see Open Questions.)_

---

### 11.4 Step 2 — Rate Selection

#### Screen State
Rate list for the selected room. Shows: room summary at top (name, thumbnail, selected dates), followed by rate cards. Each rate card: rate name, cancellation policy badge, inclusions list, conditions/restrictions, per-night price, total price, "Select Rate" CTA.

#### User Goal
Understand rate conditions (especially cancellation) and commit to a rate.

#### Primary Action
**"Select Rate"** → stores selected rate, navigates to Step 3.

#### Secondary Actions
- **"← Back to Rooms"** → returns to Step 1, preserving room list scroll position.
- **"Rate Details"** expandable section per card (if conditions are long).

#### Data Captured
| Field | Source |
|---|---|
| Selected `rateId` | User action |
| Rate name (display) | API response |
| Cancellation policy | API response |
| Total price | API response |
| Inclusions | API response |

#### Validation Rules
- A rate must be selected to proceed (gated by CTA).
- If a rate has a min-stay restriction and the current stay doesn't meet it: CTA is disabled with inline note "This rate requires a minimum of X nights. Your stay is Y nights."

#### Error States
| Error | Display |
|---|---|
| Rate no longer available on selection | Modal: "This rate is no longer available. Current rates have been refreshed." |
| No rates returned for room | Full empty state with "← Back to Rooms" as primary CTA |
| API error fetching rates | Inline error in rate list area with "Retry" CTA |
| Rate price changed since results | Banner: "Prices have been updated. New total: €X." — require explicit re-selection |

#### Loading States
- Rate list skeleton: 2–3 rate card placeholders.
- "Select Rate" CTA: spinner while proceeding.

#### Edge Cases
- **Only 1 rate available:** Display it as-is; do not hide the step (rate conditions must still be seen).
- **Non-refundable rate selected:** On navigation forward, show a confirmation nudge ("This rate is non-refundable. Proceed?") — not a hard block, but an informed confirmation.
- **Rate has advance-purchase deadline in < 24h:** Inline urgency note: "Book by [time] to secure this rate."

---

### 11.5 Step 3 — Guests & Extras

#### Screen State
Two-part screen:
1. **Room allocation** (if multi-room): assign adults/children per room — confirm or adjust the counts from Step 0.
2. **Extras**: categorised list of optional add-ons. Each extra: name, short description, pricing (total prominent, per-unit basis secondary), add/remove toggle.

On single-room / no extras scope: this step may be collapsed or skipped entirely (see Open Questions).

#### User Goal
Optionally enhance the stay. No extras selection should ever be required to proceed.

#### Primary Action
**"Continue"** (always enabled — extras are optional) → navigates to Step 4.

#### Secondary Actions
- **"← Back to Rates"** → returns to Step 2.
- Per-extra: add/remove toggle.
- "Skip extras" link (text link, below primary CTA on mobile) — same action as "Continue" but provides explicit affordance for users who want to bypass.

#### Data Captured
| Field | Notes |
|---|---|
| Selected extras (array of `extraId`) | Optional |
| Quantity per extra (if applicable) | e.g. airport transfer for N passengers |
| Room-to-guest mapping | If multi-room |

#### Validation Rules
- No extras are required — "Continue" is never blocked by extras state.
- If an extra has a quantity input: quantity must be ≥ 1 if the extra is toggled on.

#### Error States
| Error | Display |
|---|---|
| Extras API unavailable | Show "Extras currently unavailable" notice; do not block progress |
| Extra becomes unavailable after adding | Toast on step load: "One of your extras is no longer available and has been removed: [Name]." Remove it from selection. |
| Mandatory fee surfaced here (anti-pattern) | _Must not happen._ Mandatory fees belong in rate price. If API sends them here, display as a locked non-removable line item with clear "Required fee" label and move to summary. |

#### Loading States
- Extras category skeleton while fetching.
- Individual extra toggle: brief loading indicator on the toggle while the selection is written to state (optimistic update acceptable here — revert on error).

#### Edge Cases
- **No extras available:** Skip step automatically if the API returns an empty extras list. Transition directly from Step 2 to Step 4.
- **Per-person extras with guest count change:** If the user edits guest counts in this step, recalculate total pricing for per-person extras immediately.

---

### 11.6 Step 4 — Guest Form

#### Screen State
Form with pre-grouped fields. Booking summary sidebar/drawer visible and expanded. Progress bar shows this as the final input step before confirmation.

#### User Goal
Provide contact details to complete the booking.

#### Primary Action
**"Complete Booking"** → submits booking API request; navigates to Step 5 on success.

#### Secondary Actions
- **"← Back to Extras"** → returns to Step 3; form values are preserved in state.
- Field-level autofill (browser/OS autofill must work — no blocking via `autocomplete="off"`).

#### Data Captured

**Personal Details group**
| Field | Required | Notes |
|---|---|---|
| First name | Yes | |
| Last name | Yes | |
| Email address | Yes | Confirmation email destination |
| Phone number | No (MVP) | Operational contact |
| Country of residence | Yes | Rate eligibility, tax |

**Stay Preferences group**
| Field | Required | Notes |
|---|---|---|
| Estimated arrival time | No | Select input (time slots); helps operations |
| Special requests | No | Free-text textarea; labelled "non-guaranteed" |

**Optional gated groups** (revealed via checkbox)
- `[ ] I need a company invoice` → reveals: Company name, VAT number, Billing address.
- `[ ] I have a loyalty / membership number` → reveals: Membership number.

#### Validation Rules — Blocks "Complete Booking"
| Field | Rule |
|---|---|
| First name | Non-empty, ≥ 2 chars |
| Last name | Non-empty, ≥ 2 chars |
| Email | Valid format (RFC 5322 simplified); confirmation match if double-entry enabled |
| Country | Selected from list (not free-text) |
| VAT (if invoice checked) | Format validation per country |

**Validation timing:**
- On blur per field.
- On submit: validate all, scroll to + focus first invalid field.
- Never clear field value on error.

#### Error States
| Error | Display |
|---|---|
| Field validation failure | Inline message below field; red border on input |
| Email already has a booking for these dates | Non-blocking warning banner (not a hard block) |
| Booking API error (network / server) | Toast: "Something went wrong. Your details were not lost — try again." — do not navigate away |
| Booking API conflict (room just sold out) | Modal: "This room is no longer available. Return to room selection?" with CTA back to Step 1 |
| Booking API rate-changed | Modal: "The price for your rate has changed to €X. Do you want to continue?" |
| Duplicate booking detected | Confirmation dialog before submitting |
| Session expired during form fill | Modal overlay: "Your session has expired. Your form details have been saved — please refresh to continue." Preserve form state in `sessionStorage`. |

#### Loading States
- "Complete Booking" button: spinner + disabled state + label changes to "Submitting…".
- No full-page loader — the form stays visible to reassure the user their data was not lost.
- On success: brief success animation on the CTA before navigation to Step 5.

#### Edge Cases
- **Browser autofill fills wrong fields:** `name`, `autocomplete`, and `id` attributes must be correct to guide autofill correctly (e.g. `autocomplete="given-name"`, `"family-name"`, `"email"`, `"tel"`, `"country"`).
- **User navigates back from this step:** All form values must be preserved (store in step state or React context — do not lose on unmount).
- **Form partially filled, user leaves tab:** `beforeunload` warning only if the form has been touched and booking not yet submitted.

---

### 11.7 Step 5 — Confirmation

#### Screen State
Full confirmation view. Booking summary bar is replaced by a confirmation card. No further actions required.

#### Contents
```
✓  Booking Confirmed

Booking Reference: [REF-XXXXXX]   [Copy]

─────────────────────────────────
Hotel Name
[Check-in date]  →  [Check-out date]
[N] nights · [X] adults

Room: [Room Name]
Rate: [Rate Name]
Extras: [list if any]
─────────────────────────────────
Total paid: €XXX

Cancellation policy: [summary]
─────────────────────────────────

A confirmation has been sent to [email]

[Print / Save PDF]   [Add to Calendar]
─────────────────────────────────
[← Back to hotel website]
```

#### User Goal
Receive proof of booking and understand next steps.

#### Primary Action
**"← Back to hotel website"** — exits the booking engine.

#### Secondary Actions
- **"Print / Save PDF"** — `window.print()` with a print-specific stylesheet.
- **"Add to Calendar"** — generates `.ics` download or links to Google Calendar.
- **"Copy"** on booking reference — clipboard API.

#### Data Captured
_None — read-only screen._

#### Validation Rules
_None._

#### Error States
| Error | Display |
|---|---|
| Confirmation page loaded without a booking ref (direct URL access) | Redirect to Step 0 with message: "No booking found. Start a new search." |
| Confirmation email failed to send | Non-blocking notice: "We couldn't send the confirmation email. Please note your booking reference: [REF]." |

#### Loading States
- On arrival from Step 4: full-page skeleton for ~1s while confirmation data renders (or immediate if data is passed via navigation state).

#### Edge Cases
- **User refreshes confirmation page:** Booking ref must be in the URL (`/confirmation/:bookingRef`). Re-fetch booking details from API using the ref.
- **User shares confirmation URL:** Must be publicly accessible (read-only) with the booking ref as the only identifier.

---

### 11.8 Flow Interruption Handling

#### Browser Back Button

| Current Step | Back behaviour |
|---|---|
| Step 0 (Search) | Browser back exits to referring page (normal) |
| Step 1 (Rooms) | Returns to Step 0; search params preserved in URL |
| Step 2 (Rates) | Returns to Step 1; room list scroll position restored |
| Step 3 (Extras) | Returns to Step 2; rate selection preserved |
| Step 4 (Guest Form) | Returns to Step 3; form values preserved in state |
| Step 5 (Confirmation) | Browser back is blocked / redirects to Step 0 — cannot go back into a completed booking |

**Implementation:** Use the History API (`history.pushState` per step). On popstate, restore step state from a booking context store (React Context or Zustand). Do not rely on component re-mounting to restore state.

#### Page Refresh

- **Steps 0–3:** Restore from URL params + `sessionStorage` snapshot of booking state.
- **Step 4 (Guest Form):** Restore form values from `sessionStorage`. Show a banner: "We've restored your previous details."
- **Step 5 (Confirmation):** Re-fetch from API using `:bookingRef` in the URL.
- If `sessionStorage` is empty and URL has no step context: redirect to Step 0.

#### Session Timeout

- Warning modal at T−2 minutes: "Your session will expire in 2 minutes. Extend session?" with "Yes, keep my session" CTA that calls the session-extend API.
- On timeout: modal (not redirect): "Your session has expired. Your search and form details have been saved." CTA: "Start again" — navigates to Step 0 with dates pre-filled.
- Booking ref URL (Step 5) is not session-dependent — always accessible.

#### Tab Abandonment / Return

- `visibilitychange` event: on tab return after > 5 minutes, silently re-validate availability in the background.
- If availability has changed: non-blocking banner: "Availability may have changed. Your selections have been refreshed." — only revert selections that are no longer valid.

---

### 11.9 Mobile vs Desktop Layout Differences

| Element | Mobile | Desktop |
|---|---|---|
| Progress indicator | Pill: "Step 2 of 5 · Room Selection" | Full horizontal labelled step bar |
| Booking summary | Sticky bottom drawer (collapsed by default, tap to expand) | Sticky right sidebar (always visible) |
| Date picker | Full-screen bottom sheet, single-month scroll | Inline dual-month calendar in search bar |
| Guest selector | Full-screen bottom sheet | Popover dropdown below the trigger field |
| Room card photos | Swipeable in-card carousel | Thumbnail + lightbox trigger |
| Rate cards | Stacked full-width cards | Cards in a 2-col grid or full-width with sidebar summary |
| Extras | Stacked list with full-width toggles | 2-col card grid |
| Guest form | Single-column, full-width fields | 2-col grid (first/last name side by side, etc.) |
| Room detail | Full-screen modal (covers everything) | Right-panel drawer (room list still visible) |
| Navigation CTAs | Full-width sticky bottom bar: [Back] [Primary CTA] | Inline at bottom of content column |
| "Complete Booking" CTA | Sticky footer button | Inline in form column |

**Breakpoints:**
- Mobile: < 768px
- Tablet: 768px–1023px (mobile layout with wider cards)
- Desktop: ≥ 1024px (sidebar + multi-column layouts activate)

---

## 12. Revision History

| Version | Date | Author | Notes |
|---------|------|--------|-------|
| 1.0 | 2026-03-14 | Senior Frontend Architect | Initial UX pattern analysis — all sections based on established industry patterns |
| 1.1 | 2026-03-14 | UX Architect | Added § 11: Ideal Booking Flow — full step-by-step specification |
