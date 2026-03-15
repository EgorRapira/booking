/**
 * TanStack Query hook — GET /bookings/:bookingRef (Step 5).
 *
 * Used when the user refreshes the confirmation page or accesses it directly
 * via a shared URL. When navigating forward through the funnel the store's
 * `confirmation` field is already populated by useCreateBooking, so
 * ConfirmationStep should prefer that and only call this hook as a fallback.
 *
 * staleTime: 30 min | gcTime: 60 min | refetchOnWindowFocus: false
 * Architecture ref: /docs/Architecture.md § 5.7
 * Covers: FR-061 (confirmation refresh), FR-062 (shared confirmation URL)
 */
import { useQuery } from "@tanstack/react-query";
import { getConfirmation, bookingQueryKeys, isApiError } from "../api/bookingApi";
import {
  QUERY_STALE_TIME,
  QUERY_GC_TIME,
  REFETCH_ON_FOCUS,
} from "../constants/queryConfig";

export function useConfirmation(bookingRef: string | null, email?: string) {
  return useQuery({
    queryKey: bookingRef
      ? bookingQueryKeys.confirmation(bookingRef)
      : (["booking", "confirmation", "disabled"] as const),
    queryFn: () => getConfirmation({ bookingRef: bookingRef!, email }),
    enabled: bookingRef !== null,
    staleTime: QUERY_STALE_TIME.CONFIRMATION,
    gcTime: QUERY_GC_TIME.CONFIRMATION,
    refetchOnWindowFocus: REFETCH_ON_FOCUS.CONFIRMATION,
    /**
     * Confirmation is immutable once created.
     * Only retry on transient server faults — never on NOT_FOUND (wrong ref
     * or mismatched email is permanent until the user corrects it).
     */
    retry: (failureCount, err) => {
      if (isApiError(err) && err.code !== "SERVER_ERROR") return false;
      return failureCount < 2;
    },
  });
}
