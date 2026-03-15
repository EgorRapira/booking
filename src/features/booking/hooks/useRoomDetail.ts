/**
 * TanStack Query hook for room detail — used by RoomListStep detail drawer.
 *
 * staleTime: 10 min | refetchOnWindowFocus: false
 * Architecture ref: /docs/Architecture.md § 5.3
 */
import { useQuery } from "@tanstack/react-query";
import { getRoomDetails, bookingQueryKeys } from "../api/bookingApi";
import { QUERY_STALE_TIME, QUERY_GC_TIME, REFETCH_ON_FOCUS } from "../constants/queryConfig";

export function useRoomDetail(roomId: string | null, locale?: string) {
  return useQuery({
    queryKey: roomId ? bookingQueryKeys.roomDetail(roomId, locale) : ["booking", "room", "disabled"],
    queryFn: () => getRoomDetails({ roomId: roomId!, locale }),
    enabled: roomId !== null,
    staleTime: QUERY_STALE_TIME.ROOM_DETAIL,
    gcTime: QUERY_GC_TIME.ROOM_DETAIL,
    refetchOnWindowFocus: REFETCH_ON_FOCUS.ROOM_DETAIL,
  });
}
