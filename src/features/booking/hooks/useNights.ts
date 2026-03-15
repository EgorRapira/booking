/**
 * Derives the number of nights from searchParams.
 * Returns 0 when searchParams is null.
 */
import { useBookingStore } from "../store/bookingStore";
import { countNights } from "../utils/dates";

export function useNights(): number {
  const searchParams = useBookingStore((s) => s.searchParams);
  if (!searchParams) return 0;
  return countNights(searchParams.checkIn, searchParams.checkOut);
}
