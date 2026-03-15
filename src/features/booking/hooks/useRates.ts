/**
 * TanStack Query hook — GET /rooms/:roomId/rates (Step 2).
 *
 * Note: when the API returns an empty `rates` array with a non-null
 * `restrictionMessage`, that is a *successful* 200 response — not an error.
 * The RateSelectionStep renders the message inline in that case.
 * Only genuine HTTP errors (VALIDATION_ERROR, NOT_FOUND, etc.) land in
 * the query's `error` field.
 *
 * staleTime: 2 min | gcTime: 5 min | refetchOnWindowFocus: true
 * Architecture ref: /docs/Architecture.md § 5.4
 * Covers: FR-014 (rate list), FR-015 (restriction messaging)
 */
import { useQuery } from "@tanstack/react-query";
import { getRates, bookingQueryKeys, isApiError } from "../api/bookingApi";
import {
  QUERY_STALE_TIME,
  QUERY_GC_TIME,
  REFETCH_ON_FOCUS,
} from "../constants/queryConfig";
import type { GetRatesRequest } from "../types";

export function useRates(params: GetRatesRequest | null) {
  return useQuery({
    queryKey: params
      ? bookingQueryKeys.rates(params)
      : (["booking", "rates", "disabled"] as const),
    queryFn: () => getRates(params!),
    enabled: params !== null,
    staleTime: QUERY_STALE_TIME.RATES,
    gcTime: QUERY_GC_TIME.RATES,
    refetchOnWindowFocus: REFETCH_ON_FOCUS.RATES,
    retry: (failureCount, err) => {
      if (isApiError(err) && err.code !== "SERVER_ERROR") return false;
      return failureCount < 2;
    },
  });
}
