/**
 * SearchStep (Step 0)
 *
 * Entry point of the booking flow. Guest selects check-in/out dates and
 * room occupancy, then triggers the availability search.
 *
 * Data flow:
 *   Draft state (checkIn/checkOut/rooms) is managed locally.
 *   On submit: setSearchParams() → resetFromSearch() if params changed → goToStep(1).
 *   The RoomListStep owns the API call; SearchStep only sets up the params.
 *
 * Initialises from store.searchParams so in-progress sessions restore correctly.
 *
 * Covers: FR-001 (date selection), FR-002 (date validation),
 *         FR-005 (occupancy), FR-006 (child ages), FR-008 (search CTA)
 */
import { useState, type FC } from "react";
import { useBookingStore } from "../../store/bookingStore";
import DateRangePicker from "../../components/DateRangePicker";
import GuestSelector   from "../../components/GuestSelector";
import SearchButton    from "../../components/SearchButton";
import { isValidCheckIn, isValidCheckOut } from "../../utils/dates";
import type { ISODate, RoomOccupancy } from "../../types";
import styles from "./SearchStep.module.scss";

const DEFAULT_ROOMS: RoomOccupancy[] = [{ adults: 2, childAges: [] }];

const SearchStep: FC = () => {
  const searchParams    = useBookingStore((s) => s.searchParams);
  const setSearchParams = useBookingStore((s) => s.setSearchParams);
  const resetFromSearch = useBookingStore((s) => s.resetFromSearch);
  const goToStep        = useBookingStore((s) => s.goToStep);

  // Draft state — initialise from persisted searchParams if available
  const [checkIn,  setCheckIn]  = useState<ISODate | null>(searchParams?.checkIn  ?? null);
  const [checkOut, setCheckOut] = useState<ISODate | null>(searchParams?.checkOut ?? null);
  const [rooms,    setRooms]    = useState<RoomOccupancy[]>(searchParams?.rooms ?? DEFAULT_ROOMS);

  const canSearch =
    checkIn  !== null &&
    checkOut !== null &&
    isValidCheckIn(checkIn) &&
    isValidCheckOut(checkIn, checkOut) &&
    rooms[0].adults >= 1;

  const handleSearch = () => {
    if (!canSearch || !checkIn || !checkOut) return;

    const newParams = { checkIn, checkOut, rooms };

    // If search params changed, clear downstream selections
    const paramsChanged =
      searchParams?.checkIn  !== checkIn  ||
      searchParams?.checkOut !== checkOut ||
      JSON.stringify(searchParams?.rooms) !== JSON.stringify(rooms);

    if (paramsChanged) resetFromSearch();

    setSearchParams(newParams);
    goToStep(1);
  };

  return (
    <main className={styles.root} aria-label="Search for available rooms">
      <div className={styles.card}>
        <h1 className={styles.heading}>Find your perfect room</h1>
        <p className={styles.subheading}>
          Select your dates and number of guests to see available rooms.
        </p>

        <form
          className={styles.form}
          onSubmit={(e) => { e.preventDefault(); handleSearch(); }}
          aria-label="Availability search form"
          noValidate
        >
          {/* Date range */}
          <div className={styles.field}>
            <label className={styles.label} id="dates-label">
              Dates
            </label>
            <DateRangePicker
              checkIn={checkIn}
              checkOut={checkOut}
              onChange={(ci, co) => {
                setCheckIn(ci);
                setCheckOut(co);
              }}
              className={styles.datePicker}
            />
          </div>

          {/* Guests */}
          <div className={styles.field}>
            <label className={styles.label} id="guests-label">
              Guests
            </label>
            <GuestSelector
              rooms={rooms}
              onChange={setRooms}
              className={styles.guestSelector}
            />
          </div>

          {/* CTA */}
          <SearchButton
            onClick={handleSearch}
            disabled={!canSearch}
            className={styles.searchBtn}
          />
        </form>
      </div>
    </main>
  );
};

export default SearchStep;
