/**
 * TanStack Query hook — GET /extras (Step 3).
 *
 * An empty `{ extras: [], categories: [] }` response is valid — it means no
 * extras are available for this booking context. The ExtrasStep auto-skips
 * when `data.extras.length === 0` rather than showing an empty screen.
 *
 * staleTime: 10 min | gcTime: 20 min | refetchOnWindowFocus: false
 * Architecture ref: /docs/Architecture.md § 5.5
 * Covers: FR-026 (extras list), FR-027 (auto-skip when empty)
 */
import { useQuery } from "@tanstack/react-query";
import { getExtras, bookingQueryKeys, isApiError } from "../api/bookingApi";
import {
  QUERY_STALE_TIME,
  QUERY_GC_TIME,
  REFETCH_ON_FOCUS,
} from "../constants/queryConfig";
import type { GetExtrasRequest } from "../types";

export function useExtras(params: GetExtrasRequest | null) {
  return useQuery({
    queryKey: params
      ? bookingQueryKeys.extras(params)
      : (["booking", "extras", "disabled"] as const),
    queryFn: () => getExtras(params!),
    enabled: params !== null,
    staleTime: QUERY_STALE_TIME.EXTRAS,
    gcTime: QUERY_GC_TIME.EXTRAS,
    refetchOnWindowFocus: REFETCH_ON_FOCUS.EXTRAS,
    retry: (failureCount, err) => {
      if (isApiError(err) && err.code !== "SERVER_ERROR") return false;
      return failureCount < 2;
    },
  });
}
