/**
 * TanStack Query hook — GET /availability (Step 1).
 *
 * Disabled when params is null (e.g. before the search form is submitted).
 * Only retries on transient SERVER_ERROR; bails immediately on client errors
 * (VALIDATION_ERROR) to give the user fast feedback.
 *
 * staleTime: 3 min | gcTime: 5 min | refetchOnWindowFocus: true
 * Architecture ref: /docs/Architecture.md § 5.2
 * Covers: FR-003 (availability search), FR-004 (no-availability state)
 */
import { useQuery } from "@tanstack/react-query";
import { searchAvailability, bookingQueryKeys, isApiError } from "../api/bookingApi";
import {
  QUERY_STALE_TIME,
  QUERY_GC_TIME,
  REFETCH_ON_FOCUS,
} from "../constants/queryConfig";
import type { SearchParams } from "../types";

export function useAvailability(params: SearchParams | null) {
  return useQuery({
    queryKey: params
      ? bookingQueryKeys.availability(params)
      : (["booking", "availability", "disabled"] as const),
    queryFn: () => searchAvailability(params!),
    enabled: params !== null,
    staleTime: QUERY_STALE_TIME.AVAILABILITY,
    gcTime: QUERY_GC_TIME.AVAILABILITY,
    refetchOnWindowFocus: REFETCH_ON_FOCUS.AVAILABILITY,
    /**
     * Retry only on SERVER_ERROR (transient 5xx).
     * Client errors (VALIDATION_ERROR, etc.) are deterministic — retrying
     * would just return the same error again.
     */
    retry: (failureCount, err) => {
      if (isApiError(err) && err.code !== "SERVER_ERROR") return false;
      return failureCount < 2;
    },
  });
}
