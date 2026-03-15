/**
 * URL ↔ SearchParams serialisation helpers.
 *
 * Search params are carried in the URL at every step so the user can
 * share/bookmark mid-flow and the app can restore after page refresh.
 * Architecture ref: /docs/Architecture.md § 4.1
 */
import type { SearchParams, RoomOccupancy } from "../types";

/**
 * Serialises SearchParams to a URLSearchParams instance.
 * TODO: Finalise RoomOccupancy[] encoding format with the API team —
 *       the current format is for URL state only, not for API query params.
 */
export function searchParamsToUrl(params: SearchParams): URLSearchParams {
  const usp = new URLSearchParams();
  usp.set("checkIn", params.checkIn);
  usp.set("checkOut", params.checkOut);
  usp.set("rooms", JSON.stringify(params.rooms));
  if (params.currency) usp.set("currency", params.currency);
  if (params.locale) usp.set("locale", params.locale);
  if (params.promoCode) usp.set("promoCode", params.promoCode);
  return usp;
}

/**
 * Parses URLSearchParams back to a SearchParams object.
 * Returns null if required fields are missing or invalid.
 */
export function urlToSearchParams(usp: URLSearchParams): SearchParams | null {
  const checkIn = usp.get("checkIn");
  const checkOut = usp.get("checkOut");
  const roomsRaw = usp.get("rooms");

  if (!checkIn || !checkOut || !roomsRaw) return null;

  let rooms: RoomOccupancy[];
  try {
    rooms = JSON.parse(roomsRaw) as RoomOccupancy[];
  } catch {
    return null;
  }

  if (!Array.isArray(rooms) || rooms.length === 0) return null;

  return {
    checkIn,
    checkOut,
    rooms,
    currency: usp.get("currency") ?? undefined,
    locale: usp.get("locale") ?? undefined,
    promoCode: usp.get("promoCode") ?? undefined,
  };
}
