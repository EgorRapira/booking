/**
 * MSW handler — GET /rooms/:roomId
 *
 * Returns full room detail (identical to the availability payload,
 * but the real API may return additional fields like extended photo sets).
 *
 * 404 when roomId is not in the mock map.
 */
import { http, HttpResponse } from "msw";
import type { GetRoomDetailsResponse } from "../../features/booking/types";
import { mockRoomMap } from "../fixtures/rooms";

export const roomHandlers = [
  http.get("*/rooms/:roomId", ({ params, request }) => {
    // Exclude the nested /rates sub-resource — that handler is registered
    // separately in rates.ts. MSW matches the most specific path first, but
    // adding an explicit guard is clearer than relying on ordering.
    const url = new URL(request.url);
    if (url.pathname.endsWith("/rates")) return; // pass through to rates handler

    const { roomId } = params as { roomId: string };
    const room = mockRoomMap[roomId];

    if (!room) {
      return HttpResponse.json(
        {
          error: {
            code:    "NOT_FOUND",
            message: `Room "${roomId}" does not exist.`,
            status:  404,
          },
        },
        { status: 404 }
      );
    }

    const payload: GetRoomDetailsResponse = {
      data: room,
      meta: {
        requestId: `mock-room-${roomId}`,
        timestamp: new Date().toISOString(),
      },
    };

    return HttpResponse.json(payload);
  }),
];
