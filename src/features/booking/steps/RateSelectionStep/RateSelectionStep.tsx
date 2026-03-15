/**
 * RateSelectionStep (Step 2)
 *
 * Shows available rates for the selected room. Fetches via useRates().
 * A "restriction message" on an otherwise-empty response is shown inline
 * rather than as an error (it's a valid API 200 — see hook JSDoc).
 *
 * Comparison view: toggle between card list and a side-by-side summary table.
 *
 * Data flow:
 *   useRates(params) → rates[]
 *   Rate select → selectRate(rate) + goToStep(3)
 *   Back → goToStep(1)
 *
 * Covers: FR-021 (rate list), FR-022 (restrictions), FR-023 (featured),
 *         FR-024 (comparison view), FR-025 (restriction message)
 */
import { useState, useCallback, type FC } from "react";
import { useBookingStore } from "../../store/bookingStore";
import { useRates }        from "../../hooks/useRates";
import { useNights }       from "../../hooks/useNights";
import RateCard       from "../../components/RateCard";
import RateComparison from "../../components/RateComparison";
import type { RoomRate } from "../../types";
import styles from "./RateSelectionStep.module.scss";

const RateSelectionStep: FC = () => {
  const searchParams = useBookingStore((s) => s.searchParams);
  const selectedRoom = useBookingStore((s) => s.selectedRoom);
  const selectedRate = useBookingStore((s) => s.selectedRate);
  const selectRate   = useBookingStore((s) => s.selectRate);
  const goToStep     = useBookingStore((s) => s.goToStep);
  const nights       = useNights();

  const [compareMode, setCompareMode] = useState(false);

  const ratesParams = searchParams && selectedRoom
    ? {
        roomId:   selectedRoom.id,
        checkIn:  searchParams.checkIn,
        checkOut: searchParams.checkOut,
        rooms:    searchParams.rooms,
        currency: searchParams.currency,
        locale:   searchParams.locale,
      }
    : null;

  const { data, isLoading, isError } = useRates(ratesParams);

  const handleSelect = useCallback((rate: RoomRate) => {
    selectRate(rate);
    goToStep(3);
  }, [selectRate, goToStep]);

  // ── Loading ──────────────────────────────────────────────────────────────

  if (isLoading) {
    return (
      <div className={styles.root} aria-busy="true" aria-label="Loading rates">
        <div className={styles.header}>
          <h1 className={styles.heading}>Choose your rate</h1>
        </div>
        <div className={styles.list}>
          {[1, 2, 3].map((i) => (
            <div key={i} className={styles.skeleton} aria-hidden="true" />
          ))}
        </div>
      </div>
    );
  }

  // ── Error ────────────────────────────────────────────────────────────────

  if (isError) {
    return (
      <div className={styles.root} role="alert">
        <h1 className={styles.heading}>Couldn't load rates</h1>
        <p className={styles.errorMsg}>Please go back and try again.</p>
        <button type="button" className={styles.backBtn} onClick={() => goToStep(1)}>
          Back to rooms
        </button>
      </div>
    );
  }

  const rates            = data?.rates ?? [];
  const restrictionMsg   = data?.restrictionMessage ?? null;

  // ── Restriction block (no rates available) ────────────────────────────────

  if (rates.length === 0 && restrictionMsg) {
    return (
      <div className={styles.root}>
        <button type="button" className={styles.backBtn} onClick={() => goToStep(1)}>
          ← Back to rooms
        </button>
        <div className={styles.restrictionBlock} role="alert">
          <h1 className={styles.heading}>No rates available</h1>
          <p className={styles.restrictionMsg}>{restrictionMsg}</p>
        </div>
      </div>
    );
  }

  // ── Main render ──────────────────────────────────────────────────────────

  return (
    <main className={styles.root} aria-label="Rate selection">
      {/* Back link */}
      <button type="button" className={styles.backBtn} onClick={() => goToStep(1)}>
        ← Back to rooms
      </button>

      <div className={styles.header}>
        <div>
          <h1 className={styles.heading}>Choose your rate</h1>
          {selectedRoom && (
            <p className={styles.subheading}>{selectedRoom.name}</p>
          )}
        </div>

        {/* View toggle */}
        {rates.length > 1 && (
          <button
            type="button"
            className={styles.viewToggle}
            onClick={() => setCompareMode((v) => !v)}
            aria-pressed={compareMode}
            aria-label={compareMode ? "Switch to card view" : "Compare rates side by side"}
          >
            {compareMode ? "Card view" : "Compare"}
          </button>
        )}
      </div>

      {compareMode ? (
        <RateComparison
          rates={rates}
          nights={nights}
          selectedRateId={selectedRate?.id ?? null}
          onSelect={handleSelect}
          className={styles.comparisonWrap}
        />
      ) : (
        <div className={styles.list} role="list" aria-label="Available rates">
          {rates.map((rate) => (
            <div key={rate.id} role="listitem">
              <RateCard
                rate={rate}
                nights={nights}
                onSelect={handleSelect}
                isSelected={rate.id === selectedRate?.id}
              />
            </div>
          ))}
        </div>
      )}
    </main>
  );
};

export default RateSelectionStep;
