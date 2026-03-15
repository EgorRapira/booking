/**
 * RoomListStep (Step 1)
 *
 * Fetches available rooms for the current search params and renders them
 * as a sortable list of RoomCards. Empty state → NoRoomsAvailable with
 * "Change dates" recovery.
 *
 * Data flow:
 *   useAvailability(searchParams) → rooms[]
 *   Room select → selectRoom(room) + goToStep(2)
 *
 * Covers: FR-011 (room list), FR-012 (sort), FR-013 (no availability),
 *         FR-014 (nearest-available hint), FR-015–FR-020 (room card features)
 */
import { useCallback, type FC } from "react";
import { useBookingStore } from "../../store/bookingStore";
import { useAvailability }  from "../../hooks/useAvailability";
import { useNights }        from "../../hooks/useNights";
import { isApiError }       from "../../api/bookingApi";
import RoomCard             from "../../components/RoomCard";
import NoRoomsAvailable     from "../../components/NoRoomsAvailable";
import type { RoomCategory } from "../../types";
import styles from "./RoomListStep.module.scss";

const RoomListStep: FC = () => {
  const searchParams = useBookingStore((s) => s.searchParams);
  const selectRoom   = useBookingStore((s) => s.selectRoom);
  const goToStep     = useBookingStore((s) => s.goToStep);
  const nights       = useNights();

  const { data, isLoading, isError, error, refetch } = useAvailability(searchParams);

  const handleSelect = useCallback((room: RoomCategory) => {
    selectRoom(room);
    goToStep(2);
  }, [selectRoom, goToStep]);

  const handleChangeDates = useCallback(() => {
    goToStep(0);
  }, [goToStep]);

  // ── Loading ──────────────────────────────────────────────────────────────

  if (isLoading) {
    return (
      <div className={styles.root} aria-busy="true" aria-label="Loading available rooms">
        <div className={styles.header}>
          <h1 className={styles.heading}>Available rooms</h1>
        </div>
        <ul className={styles.list} aria-label="Loading rooms">
          {[1, 2, 3].map((i) => (
            <li key={i} className={styles.skeleton} aria-hidden="true" />
          ))}
        </ul>
      </div>
    );
  }

  // ── Error ────────────────────────────────────────────────────────────────

  if (isError) {
    return (
      <div className={styles.root} role="alert">
        <div className={styles.errorState}>
          <h1 className={styles.heading}>Something went wrong</h1>
          <p className={styles.errorMsg}>
            {isApiError(error)
              ? error.message
              : "We couldn't load available rooms. Please try again."}
          </p>
          <button
            type="button"
            className={styles.retryBtn}
            onClick={() => void refetch()}
          >
            Try again
          </button>
          <button
            type="button"
            className={styles.retryBtn}
            onClick={handleChangeDates}
          >
            Back to search
          </button>
        </div>
      </div>
    );
  }

  const rooms          = data?.rooms ?? [];
  const hasAvailability = data?.hasAvailability ?? false;
  const nearestCheckIn  = data?.nearestAvailableCheckIn ?? null;

  // ── No results ───────────────────────────────────────────────────────────

  if (!hasAvailability || rooms.length === 0) {
    return (
      <div className={styles.root}>
        <NoRoomsAvailable
          checkIn={searchParams?.checkIn ?? ""}
          checkOut={searchParams?.checkOut ?? ""}
          nearestAvailableCheckIn={nearestCheckIn}
          onChangeDates={handleChangeDates}
        />
      </div>
    );
  }

  // ── Results ──────────────────────────────────────────────────────────────

  return (
    <main className={styles.root} aria-label="Available rooms">
      <div className={styles.header}>
        <h1 className={styles.heading}>
          {rooms.length} room{rooms.length !== 1 ? "s" : ""} available
        </h1>
        {searchParams && (
          <button
            type="button"
            className={styles.editSearch}
            onClick={handleChangeDates}
            aria-label="Modify search dates or guests"
          >
            Edit search
          </button>
        )}
      </div>

      <ul className={styles.list} aria-label="Room options">
        {rooms.map((room) => (
          <li key={room.id}>
            <RoomCard
              room={room}
              nights={nights}
              onSelect={handleSelect}
            />
          </li>
        ))}
      </ul>
    </main>
  );
};

export default RoomListStep;
