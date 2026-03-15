/**
 * Session inactivity timeout hook.
 *
 * Lifecycle:
 *  1. Every time `lastActivityAt` changes, recompute the expiry timestamp and
 *     write it to the store (`setExpiresAt`) so other components can read it.
 *  2. Schedule a warning timer at T−WARN_BEFORE_MS.
 *  3. Schedule an expiry timer at T+TIMEOUT_MS.
 *  4. On expiry: call `store.resetSession()` (clears all wizard state) then
 *     fire the `onExpire` callback so the host component can show a modal and
 *     redirect to Step 0.
 *
 * Callback stability: `onWarn` and `onExpire` are captured in refs so that
 * changing their identity (e.g. arrow functions defined inline in JSX) does NOT
 * reschedule the timers — only a genuine activity change does.
 *
 * Disable on Step 5 (Confirmation) where timeout is irrelevant.
 *
 * Architecture ref: /docs/UX-Research.md § 11.8, /docs/Architecture.md § 9.2
 * Covers: FR-068 (session warning at T−5 min), FR-069 (auto-expire + reset)
 */
import { useEffect, useRef } from "react";
import { useBookingStore } from "../store/bookingStore";

const TIMEOUT_MS =
  Number(import.meta.env.VITE_SESSION_TIMEOUT_MS) || 30 * 60 * 1_000; // 30 min

const WARN_BEFORE_MS =
  Number(import.meta.env.VITE_SESSION_WARN_BEFORE_MS) || 5 * 60 * 1_000; // T−5 min

// ─── Types ────────────────────────────────────────────────────────────────────

export interface UseSessionTimeoutOptions {
  /** Called when WARN_BEFORE_MS remain — show a "session expiring soon" modal */
  onWarn: () => void;
  /**
   * Called immediately after the store is reset on expiry.
   * Typical use: close the warning modal, redirect to Step 0.
   */
  onExpire: () => void;
  /** Set to false to disable the hook entirely (e.g. on ConfirmationStep) */
  enabled?: boolean;
}

// ─── Hook ─────────────────────────────────────────────────────────────────────

export function useSessionTimeout({
  onWarn,
  onExpire,
  enabled = true,
}: UseSessionTimeoutOptions): void {
  const lastActivityAt = useBookingStore((s) => s.lastActivityAt);
  const setExpiresAt   = useBookingStore((s) => s.setExpiresAt);
  const resetSession   = useBookingStore((s) => s.resetSession);

  const warnTimerRef   = useRef<ReturnType<typeof setTimeout> | null>(null);
  const expireTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Stable refs — updating these does NOT retrigger the effect or reset timers
  const onWarnRef   = useRef(onWarn);
  const onExpireRef = useRef(onExpire);
  useEffect(() => { onWarnRef.current = onWarn; });
  useEffect(() => { onExpireRef.current = onExpire; });

  useEffect(() => {
    if (!enabled) {
      setExpiresAt(null);
      return;
    }

    const activityMs = new Date(lastActivityAt).getTime();
    const expiresAt  = activityMs + TIMEOUT_MS;
    const now        = Date.now();
    const remainingToExpire = expiresAt - now;
    const remainingToWarn   = remainingToExpire - WARN_BEFORE_MS;

    // Publish the expiry timestamp so BookingHeader / SessionWarningModal can
    // display a countdown without subscribing to the timer directly
    setExpiresAt(expiresAt);

    // Clear any timers left from the previous activity event
    if (warnTimerRef.current)   clearTimeout(warnTimerRef.current);
    if (expireTimerRef.current) clearTimeout(expireTimerRef.current);

    if (remainingToExpire <= 0) {
      // Session already expired (e.g. restored from persisted state after a long pause)
      resetSession();
      onExpireRef.current();
      return;
    }

    if (remainingToWarn > 0) {
      warnTimerRef.current = setTimeout(() => {
        onWarnRef.current();
      }, remainingToWarn);
    } else {
      // Already inside the warning window — fire the warning immediately
      onWarnRef.current();
    }

    expireTimerRef.current = setTimeout(() => {
      resetSession();
      onExpireRef.current();
    }, remainingToExpire);

    return () => {
      if (warnTimerRef.current)   clearTimeout(warnTimerRef.current);
      if (expireTimerRef.current) clearTimeout(expireTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
    // `setExpiresAt` and `resetSession` are store actions — stable references,
    // safe to omit from deps. `lastActivityAt` and `enabled` drive rescheduling.
  }, [lastActivityAt, enabled, setExpiresAt, resetSession]);
}
