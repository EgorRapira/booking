/**
 * Booking Engine — Zustand Store
 *
 * Single global store for the entire booking wizard.
 * Persisted to sessionStorage (not localStorage) so state clears on tab close.
 * Only booking-critical fields are persisted; transient UI state is excluded.
 *
 * Architecture ref: /docs/Architecture.md § 6
 * Component ref:    /docs/Components.md § 2.1 (BookingWidget)
 */

import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { useShallow } from "zustand/react/shallow";
import type {
  BookingStep,
  AsyncStatus,
  SearchParams,
  RoomCategory,
  RoomRate,
  Extra,
  SelectedExtra,
  GuestFormData,
  GuestFormTouched,
  GuestFormErrors,
  PriceChangedAlert,
  BookingConfirmation,
  BookingDraft,
  MinorCurrencyAmount,
  ISODateTime,
  ApiError,
} from "../types";

// ─── State shape ──────────────────────────────────────────────────────────────

export interface BookingState {
  // ── Navigation ──────────────────────────────────────────────────────────────
  currentStep: BookingStep;

  // ── Step 0: Search ───────────────────────────────────────────────────────────
  searchParams: SearchParams | null;

  // ── Step 1: Room Selection ───────────────────────────────────────────────────
  selectedRoom: RoomCategory | null;

  // ── Step 2: Rate Selection ───────────────────────────────────────────────────
  selectedRate: RoomRate | null;

  // ── Step 3: Guests & Extras ──────────────────────────────────────────────────
  /**
   * Optimistic: toggling an extra updates this array immediately.
   * Revert via setExtras() if the API call fails.
   */
  selectedExtras: SelectedExtra[];

  // ── Step 4: Guest Form ───────────────────────────────────────────────────────
  guestForm: GuestFormData | null;
  guestFormTouched: GuestFormTouched;
  guestFormErrors: GuestFormErrors;

  // ── Submission ───────────────────────────────────────────────────────────────
  submissionStatus: AsyncStatus;
  submissionError: ApiError | null;
  /** Non-null when the API returns RATE_PRICE_CHANGED. Cleared after user confirms. */
  priceChangedAlert: PriceChangedAlert | null;

  // ── Step 5: Confirmation ─────────────────────────────────────────────────────
  confirmation: BookingConfirmation | null;

  // ── Session ──────────────────────────────────────────────────────────────────
  /**
   * Client-generated UUID sent with CreateBookingRequest for server-side
   * idempotency. Regenerated on resetSession().
   */
  sessionId: string;
  /** Timestamp of last user interaction. Drives the session-timeout warning. */
  lastActivityAt: ISODateTime;
  /**
   * Unix timestamp (ms) at which the current session expires.
   * Set by useSessionTimeout on first interaction; refreshed on each activity.
   * null until the session timeout feature initialises (e.g. before Step 1).
   */
  expiresAt: number | null;
}

// ─── Actions shape ────────────────────────────────────────────────────────────

export interface BookingActions {
  // ── Navigation ──────────────────────────────────────────────────────────────
  /** Navigate to a step. Prerequisites are validated by StepGuard components. */
  goToStep: (step: BookingStep) => void;

  // ── Step 0 ───────────────────────────────────────────────────────────────────
  setSearchParams: (params: SearchParams) => void;
  /**
   * Clears all downstream selections.
   * Call when the user modifies search after Step 0.
   */
  resetFromSearch: () => void;

  // ── Step 1 ───────────────────────────────────────────────────────────────────
  selectRoom: (room: RoomCategory) => void;

  // ── Step 2 ───────────────────────────────────────────────────────────────────
  selectRate: (rate: RoomRate) => void;

  // ── Step 3 ───────────────────────────────────────────────────────────────────
  /**
   * Optimistically toggles an extra on/off.
   * quantity = 0 → remove; quantity ≥ 1 → add / update.
   */
  toggleExtra: (extra: Extra, quantity: number) => void;
  /** Batch-replace the entire extras selection (used to revert on API error). */
  setExtras: (extras: SelectedExtra[]) => void;

  // ── Step 4 ───────────────────────────────────────────────────────────────────
  setGuestFormField: <K extends keyof GuestFormData>(
    field: K,
    value: GuestFormData[K]
  ) => void;
  touchGuestFormField: (field: keyof GuestFormData) => void;
  setGuestFormErrors: (errors: GuestFormErrors) => void;
  clearGuestFormErrors: () => void;

  // ── Submission ───────────────────────────────────────────────────────────────
  setSubmissionStatus: (status: AsyncStatus, error?: ApiError) => void;
  /**
   * Surfaces a price-changed alert to the guest.
   * Called by useCreateBooking when the API returns RATE_PRICE_CHANGED.
   */
  setPriceChangedAlert: (alert: PriceChangedAlert) => void;
  /** Accept the new price and clear the alert. Updates selectedRate.totalPrice. */
  confirmPriceChange: (newTotal: MinorCurrencyAmount) => void;
  /** Dismiss the alert without accepting the price change. */
  dismissPriceChange: () => void;
  setConfirmation: (confirmation: BookingConfirmation) => void;

  // ── Session ──────────────────────────────────────────────────────────────────
  refreshActivity: () => void;
  /**
   * Sets the session expiry timestamp (Unix ms).
   * Called by useSessionTimeout whenever activity is detected.
   * Pass null to clear (e.g. after resetSession).
   */
  setExpiresAt: (ts: number | null) => void;
  /** Full reset — new sessionId, all selections cleared, back to Step 0. */
  resetSession: () => void;
}

export type BookingStore = BookingState & BookingActions;

// ─── Persisted state subset ───────────────────────────────────────────────────

/**
 * Only booking-critical fields go to sessionStorage.
 * Transient UI state (submissionStatus, touched, errors) is excluded.
 */
type PersistedBookingState = Pick<
  BookingState,
  | "sessionId"
  | "currentStep"
  | "searchParams"
  | "selectedRoom"
  | "selectedRate"
  | "selectedExtras"
  | "guestForm"
  | "lastActivityAt"
  | "expiresAt"
>;

// ─── Selectors (pure functions, not stored) ───────────────────────────────────

/**
 * Total price = selectedRate.totalPrice + sum of extra totalForBooking × quantity.
 * Returns null when no rate is selected.
 */
export const selectTotalPrice = (state: BookingState): MinorCurrencyAmount | null => {
  if (!state.selectedRate) return null;
  const extrasTotal = state.selectedExtras.reduce(
    (acc, { extra, quantity }) => acc + extra.pricing.totalForBooking * quantity,
    0
  );
  return state.selectedRate.totalPrice + extrasTotal;
};

/**
 * True if the current step's prerequisite selections are present.
 * Used to enable/disable the primary CTA.
 */
export const selectCanAdvance = (state: BookingState): boolean => {
  switch (state.currentStep) {
    case 0: return false; // SearchStep validates its own form before calling goToStep(1)
    case 1: return state.selectedRoom !== null;
    case 2: return state.selectedRate !== null;
    case 3: return true; // extras are always optional
    case 4: return Object.keys(state.guestFormErrors).length === 0 && state.guestForm !== null;
    default: return false;
  }
};

/** True if the guest form has any outstanding validation errors. */
export const selectHasGuestFormErrors = (state: BookingState): boolean => {
  return Object.keys(state.guestFormErrors).length > 0;
};

/**
 * Builds the BookingDraft snapshot sent to CreateBookingRequest.
 * Returns null if prerequisites are not met.
 */
export const selectBookingDraft = (state: BookingState): BookingDraft | null => {
  if (!state.searchParams || !state.selectedRoom || !state.selectedRate || !state.guestForm) {
    return null;
  }
  return {
    sessionId: state.sessionId,
    searchParams: state.searchParams,
    selectedRoom: state.selectedRoom,
    selectedRate: state.selectedRate,
    selectedExtras: state.selectedExtras,
    guestForm: state.guestForm,
    quotedTotalPrice: selectTotalPrice(state),
    currency: state.selectedRate.currency,
  };
};

// ─── Initial state ────────────────────────────────────────────────────────────

const initialState: BookingState = {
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
  expiresAt: null,
};

/** Fields that are reset when the user starts a new search mid-flow. */
const downstreamResetFields: Partial<BookingState> = {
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
};

// ─── Store ────────────────────────────────────────────────────────────────────

export const useBookingStore = create<BookingStore>()(
  persist(
    (set) => ({
      ...initialState,

      // ── Navigation ────────────────────────────────────────────────────────────
      goToStep: (step) => {
        // TODO: add prerequisite guard logging in dev mode
        set({ currentStep: step });
      },

      // ── Step 0 ────────────────────────────────────────────────────────────────
      setSearchParams: (params) => {
        set({ searchParams: params });
      },

      resetFromSearch: () => {
        set(downstreamResetFields);
      },

      // ── Step 1 ────────────────────────────────────────────────────────────────
      selectRoom: (room) => {
        // Clear rate when room changes (different room → rates invalidated)
        set({ selectedRoom: room, selectedRate: null });
      },

      // ── Step 2 ────────────────────────────────────────────────────────────────
      selectRate: (rate) => {
        set({ selectedRate: rate });
      },

      // ── Step 3 ────────────────────────────────────────────────────────────────
      toggleExtra: (extra, quantity) => {
        set((state) => {
          const existingIndex = state.selectedExtras.findIndex(
            (e) => e.extra.id === extra.id
          );

          if (quantity === 0) {
            return {
              selectedExtras: state.selectedExtras.filter(
                (e) => e.extra.id !== extra.id
              ),
            };
          }

          if (existingIndex >= 0) {
            const updated = [...state.selectedExtras];
            updated[existingIndex] = { extra, quantity };
            return { selectedExtras: updated };
          }

          return {
            selectedExtras: [...state.selectedExtras, { extra, quantity }],
          };
        });
      },

      setExtras: (extras) => {
        set({ selectedExtras: extras });
      },

      // ── Step 4 ────────────────────────────────────────────────────────────────
      setGuestFormField: (field, value) => {
        set((state) => ({
          guestForm: {
            ...(state.guestForm ?? ({} as GuestFormData)),
            [field]: value,
          },
        }));
      },

      touchGuestFormField: (field) => {
        set((state) => ({
          guestFormTouched: {
            ...state.guestFormTouched,
            [field]: true,
          },
        }));
      },

      setGuestFormErrors: (errors) => {
        set({ guestFormErrors: errors });
      },

      clearGuestFormErrors: () => {
        set({ guestFormErrors: {} });
      },

      // ── Submission ────────────────────────────────────────────────────────────
      setSubmissionStatus: (status, error) => {
        set({
          submissionStatus: status,
          submissionError: error ?? null,
        });
      },

      setPriceChangedAlert: (alert) => {
        set({ priceChangedAlert: alert });
      },

      confirmPriceChange: (newTotal) => {
        set((state) => ({
          selectedRate: state.selectedRate
            ? { ...state.selectedRate, totalPrice: newTotal }
            : null,
          priceChangedAlert: null,
        }));
      },

      dismissPriceChange: () => {
        set({ priceChangedAlert: null });
      },

      setConfirmation: (confirmation) => {
        set({
          confirmation,
          currentStep: 5,
          submissionStatus: "success",
        });
      },

      // ── Session ───────────────────────────────────────────────────────────────
      refreshActivity: () => {
        set({ lastActivityAt: new Date().toISOString() });
      },

      setExpiresAt: (ts) => {
        set({ expiresAt: ts });
      },

      resetSession: () => {
        set({
          ...initialState,
          sessionId: crypto.randomUUID(),
          lastActivityAt: new Date().toISOString(),
          expiresAt: null,
        });
      },
    }),
    {
      name: "booking-session",
      storage: createJSONStorage(() => sessionStorage),
      partialize: (state): PersistedBookingState => ({
        sessionId: state.sessionId,
        currentStep: state.currentStep,
        searchParams: state.searchParams,
        selectedRoom: state.selectedRoom,
        selectedRate: state.selectedRate,
        selectedExtras: state.selectedExtras,
        guestForm: state.guestForm,
        lastActivityAt: state.lastActivityAt,
        expiresAt: state.expiresAt,
      }),
    }
  )
);

// ─── Convenience hooks (thin selectors — avoid re-render on unrelated changes) ─

/** Returns only the fields needed by BookingHeader to minimise re-renders. */
export const useBookingSummary = () =>
  useBookingStore(
    useShallow((s) => ({
      searchParams: s.searchParams,
      selectedRoom: s.selectedRoom,
      selectedRate: s.selectedRate,
      selectedExtras: s.selectedExtras,
      currentStep: s.currentStep,
    }))
  );

/** Returns only the current step — used by StepIndicator. */
export const useCurrentStep = () =>
  useBookingStore((s) => s.currentStep);

/** Returns guest form state for GuestFormStep. */
export const useGuestForm = () =>
  useBookingStore(
    useShallow((s) => ({
      guestForm: s.guestForm,
      guestFormTouched: s.guestFormTouched,
      guestFormErrors: s.guestFormErrors,
    }))
  );

/** Returns submission state for GuestFormStep CTA. */
export const useSubmission = () =>
  useBookingStore(
    useShallow((s) => ({
      submissionStatus: s.submissionStatus,
      submissionError: s.submissionError,
      priceChangedAlert: s.priceChangedAlert,
    }))
  );
