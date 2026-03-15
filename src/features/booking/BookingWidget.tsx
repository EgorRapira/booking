/**
 * BookingWidget — root shell component for the booking engine SPA.
 *
 * Responsibilities:
 * - Renders all six step routes via React Router
 * - Wraps each route in StepGuard for prerequisite validation
 * - Shows persistent StepIndicator (steps 0–4) and BookingHeader (steps 1–4)
 * - Manages session timeout: warn at T−5 min, expire at T+0
 * - Syncs store.currentStep ↔ URL (forward: navigate on step change; back: goToStep on popstate)
 * - Refreshes lastActivityAt on pointer/keyboard interaction
 *
 * Component spec: /docs/Components.md § 2.1
 * Covers: FR-010, FR-011, FR-030, FR-068, FR-069
 */
import {
  lazy,
  Suspense,
  useState,
  useEffect,
  useRef,
  type FC,
} from "react";
import {
  Routes,
  Route,
  Navigate,
  useNavigate,
  useLocation,
} from "react-router-dom";
import {
  useBookingStore,
  useCurrentStep,
  selectTotalPrice,
} from "./store/bookingStore";
import { useSessionTimeout } from "./hooks/useSessionTimeout";
import { PROGRESS_STEPS } from "./constants/steps";
import StepGuard             from "./components/StepGuard";
import StepIndicator         from "./components/StepIndicator";
import BookingHeader         from "./components/BookingHeader";
import type { BookingStep, CurrencyCode } from "./types";
import styles from "./BookingWidget.module.scss";

// ─── Lazy step loading ────────────────────────────────────────────────────────
// Each step is a separate chunk; Suspense shows a spinner while loading.

const SearchStep        = lazy(() => import("./steps/SearchStep"));
const RoomListStep      = lazy(() => import("./steps/RoomListStep"));
const RateSelectionStep = lazy(() => import("./steps/RateSelectionStep"));
const ExtrasStep        = lazy(() => import("./steps/ExtrasStep"));
const GuestFormStep     = lazy(() => import("./steps/GuestFormStep"));
const ConfirmationStep  = lazy(() => import("./steps/ConfirmationStep"));

// ─── Path helpers ─────────────────────────────────────────────────────────────

function stepToPath(
  step: BookingStep,
  roomId:     string | undefined,
  bookingRef: string | undefined,
): string {
  switch (step) {
    case 0: return "/";
    case 1: return "/results";
    case 2: return roomId ? `/rates/${roomId}` : "/results";
    case 3: return "/extras";
    case 4: return "/guest-details";
    case 5: return bookingRef ? `/confirmation/${bookingRef}` : "/";
    default: return "/";
  }
}

function pathToStep(pathname: string): BookingStep | null {
  if (pathname === "/")                      return 0;
  if (pathname === "/results")               return 1;
  if (pathname.startsWith("/rates/"))        return 2;
  if (pathname === "/extras")                return 3;
  if (pathname === "/guest-details")         return 4;
  if (pathname.startsWith("/confirmation/")) return 5;
  return null;
}

// ─── Session warning modal ────────────────────────────────────────────────────

interface SessionWarningModalProps {
  expiresAt: number | null;
  onDismiss: () => void;
}

const SessionWarningModal: FC<SessionWarningModalProps> = ({
  expiresAt,
  onDismiss,
}) => {
  const dialogRef  = useRef<HTMLDialogElement>(null);
  const [remaining, setRemaining] = useState(0);

  // Open the native dialog on mount, close on unmount
  useEffect(() => {
    const el = dialogRef.current;
    el?.showModal();
    return () => { el?.close(); };
  }, []);

  // Live countdown
  useEffect(() => {
    if (!expiresAt) return;
    const tick = () => setRemaining(Math.max(0, expiresAt - Date.now()));
    tick();
    const id = setInterval(tick, 1_000);
    return () => clearInterval(id);
  }, [expiresAt]);

  const minutes  = Math.floor(remaining / 60_000);
  const seconds  = Math.floor((remaining % 60_000) / 1_000);
  const countdown = `${minutes}:${String(seconds).padStart(2, "0")}`;

  return (
    <dialog
      ref={dialogRef}
      className={styles.sessionDialog}
      aria-labelledby="session-warning-title"
      aria-describedby="session-warning-desc"
      // Prevent Escape key from closing without user intent
      onCancel={(e) => { e.preventDefault(); }}
    >
      <div className={styles.sessionDialogInner}>
        <h2 id="session-warning-title" className={styles.sessionDialogTitle}>
          Your session is about to expire
        </h2>
        <p id="session-warning-desc" className={styles.sessionDialogBody}>
          Your booking session will expire in{" "}
          <strong aria-live="off">{countdown}</strong>. Continue to keep
          your selections.
        </p>
        <button
          type="button"
          className={styles.sessionDialogCta}
          onClick={onDismiss}
          autoFocus
        >
          Continue session
        </button>
      </div>
    </dialog>
  );
};

// ─── BookingWidget props ──────────────────────────────────────────────────────

interface BookingWidgetProps {
  hotelId:   string;
  locale?:   string;
  currency?: string;
}

// ─── Component ───────────────────────────────────────────────────────────────

const BookingWidget: FC<BookingWidgetProps> = ({
  hotelId,
  locale   = "en-GB",
  currency = "EUR",
}) => {
  void hotelId; // reserved for future API context propagation

  const navigate         = useNavigate();
  const location         = useLocation();

  const currentStep      = useCurrentStep();
  const goToStep         = useBookingStore((s) => s.goToStep);
  const searchParams     = useBookingStore((s) => s.searchParams);
  const selectedRoom     = useBookingStore((s) => s.selectedRoom);
  const selectedRate     = useBookingStore((s) => s.selectedRate);
  const selectedExtras   = useBookingStore((s) => s.selectedExtras);
  const confirmation     = useBookingStore((s) => s.confirmation);
  const expiresAt        = useBookingStore((s) => s.expiresAt);
  const refreshActivity  = useBookingStore((s) => s.refreshActivity);
  const totalPrice       = useBookingStore(selectTotalPrice);

  const [warnVisible,    setWarnVisible]    = useState(false);
  const [sessionExpired, setSessionExpired] = useState(false);

  // ── Session timeout ────────────────────────────────────────────────────────
  // Disable on Confirmation step where timeout is irrelevant (FR-068, FR-069)

  useSessionTimeout({
    enabled:  currentStep !== 5,
    onWarn:   () => setWarnVisible(true),
    onExpire: () => {
      // resetSession() is called by the hook before this fires
      setWarnVisible(false);
      setSessionExpired(true);
      navigate("/", { replace: true });
    },
  });

  // ── Sync store.currentStep → URL ──────────────────────────────────────────
  // Runs whenever the store step advances (forward navigation via goToStep).
  // Guard against no-ops to avoid pushing duplicate history entries.

  useEffect(() => {
    const target = stepToPath(
      currentStep,
      selectedRoom?.id,
      confirmation?.bookingRef,
    );
    if (location.pathname !== target) {
      navigate(target);
    }
    // Intentionally omits location.pathname — only fires on step change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStep]);

  // ── Sync URL → store.currentStep ──────────────────────────────────────────
  // Runs on browser back/forward. React Router already renders the right route;
  // this keeps the store's currentStep in sync for StepIndicator and guards.

  useEffect(() => {
    const step = pathToStep(location.pathname);
    if (step !== null && step !== currentStep) {
      goToStep(step);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  // ── Refresh session activity on any user interaction ──────────────────────

  useEffect(() => {
    const handle = () => refreshActivity();
    window.addEventListener("pointerdown", handle, { passive: true });
    window.addEventListener("keydown",     handle, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", handle);
      window.removeEventListener("keydown",     handle);
    };
  }, [refreshActivity]);

  // ── Derived presentation state ─────────────────────────────────────────────

  // BookingHeader: visible on steps 1–4 when search params are known
  const showHeader    = searchParams !== null && currentStep >= 1 && currentStep <= 4;
  // StepIndicator: visible on steps 0–4
  const showIndicator = currentStep < 5;
  // Currency: prefer the selected rate's currency; fall back to widget prop
  const resolvedCurrency = (selectedRate?.currency ?? currency) as CurrencyCode;

  return (
    <div className={styles.root}>

      {/* ── Progress indicator ─────────────────────────────────────────────── */}
      {showIndicator && (
        <div className={styles.stepIndicatorBar}>
          <StepIndicator
            steps={PROGRESS_STEPS}
            currentStep={currentStep}
            onStepClick={(id: BookingStep) => {
              // Allow clicking back to already-completed steps only
              if (id < currentStep) goToStep(id);
            }}
          />
        </div>
      )}

      {/* ── Content column ─────────────────────────────────────────────────── */}
      <div className={styles.contentColumn}>

        {/* Session expired banner */}
        {sessionExpired && (
          <div
            className={styles.sessionExpiredBanner}
            role="alert"
            aria-live="assertive"
          >
            <p className={styles.sessionExpiredText}>
              Your session expired. Please start a new search.
            </p>
            <button
              type="button"
              className={styles.sessionExpiredDismiss}
              onClick={() => setSessionExpired(false)}
              aria-label="Dismiss session expired message"
            >
              ×
            </button>
          </div>
        )}

        {/* Step routes */}
        <Suspense
          fallback={
            <div
              className={styles.stepLoading}
              aria-busy="true"
              aria-label="Loading step…"
            />
          }
        >
          <Routes>
            <Route
              path="/"
              element={
                <StepGuard stepId={0}>
                  <SearchStep />
                </StepGuard>
              }
            />
            <Route
              path="/results"
              element={
                <StepGuard stepId={1}>
                  <RoomListStep />
                </StepGuard>
              }
            />
            <Route
              path="/rates/:roomId"
              element={
                <StepGuard stepId={2}>
                  <RateSelectionStep />
                </StepGuard>
              }
            />
            <Route
              path="/extras"
              element={
                <StepGuard stepId={3}>
                  <ExtrasStep />
                </StepGuard>
              }
            />
            <Route
              path="/guest-details"
              element={
                <StepGuard stepId={4}>
                  <GuestFormStep />
                </StepGuard>
              }
            />
            <Route
              path="/confirmation/:bookingRef"
              element={
                <StepGuard stepId={5}>
                  <ConfirmationStep />
                </StepGuard>
              }
            />
            {/* Unknown paths fall back to Search */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </div>

      {/* ── Booking summary sidebar (desktop) / drawer handle (mobile) ──────── */}
      {showHeader && (
        <aside className={styles.summaryColumn}>
          <BookingHeader
            selectedRoom={selectedRoom}
            selectedRate={selectedRate}
            extras={selectedExtras}
            checkIn={searchParams.checkIn}
            checkOut={searchParams.checkOut}
            totalPrice={totalPrice}
            currency={resolvedCurrency}
            locale={locale}
          />
        </aside>
      )}

      {/* ── Session warning dialog ─────────────────────────────────────────── */}
      {warnVisible && (
        <SessionWarningModal
          expiresAt={expiresAt}
          onDismiss={() => {
            setWarnVisible(false);
            refreshActivity();
          }}
        />
      )}
    </div>
  );
};

export default BookingWidget;
