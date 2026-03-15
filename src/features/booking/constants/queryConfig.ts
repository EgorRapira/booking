/**
 * TanStack Query cache configuration constants.
 *
 * staleTime  — how long data is considered fresh (no background refetch).
 * gcTime     — how long unused cache entries survive after all observers unmount.
 *              Always set gcTime > staleTime so data is still available while
 *              stale-while-revalidate kicks in.
 *
 * Import into useQuery calls — never hard-code durations in components.
 * Architecture ref: /docs/Architecture.md § 3.3
 */

const SECOND = 1_000;
const MINUTE = 60 * SECOND;

// ─── staleTime ────────────────────────────────────────────────────────────────

export const QUERY_STALE_TIME = {
  /** Availability: re-fetch often — inventory changes quickly */
  AVAILABILITY: 3 * MINUTE,
  /** Room details: stable; photos and amenities rarely change */
  ROOM_DETAIL: 10 * MINUTE,
  /** Rates: re-fetch often — prices and restrictions can change */
  RATES: 2 * MINUTE,
  /** Extras: stable; add-on catalogue rarely changes */
  EXTRAS: 10 * MINUTE,
  /** Confirmation: essentially immutable once created */
  CONFIRMATION: 30 * MINUTE,
} as const;

// ─── gcTime ───────────────────────────────────────────────────────────────────

/**
 * Garbage-collection time per query type.
 * Set generously so back-navigation feels instant (data already in cache).
 */
export const QUERY_GC_TIME = {
  AVAILABILITY: 5 * MINUTE,
  ROOM_DETAIL: 20 * MINUTE,
  RATES:        5 * MINUTE,
  EXTRAS:       20 * MINUTE,
  CONFIRMATION: 60 * MINUTE,
} as const;

// ─── refetchOnWindowFocus ─────────────────────────────────────────────────────

/** Window-focus refetch is enabled only for volatile queries */
export const REFETCH_ON_FOCUS: Record<keyof typeof QUERY_STALE_TIME, boolean> = {
  AVAILABILITY: true,
  ROOM_DETAIL:  false,
  RATES:        true,
  EXTRAS:       false,
  CONFIRMATION: false,
};
