/**
 * ExtrasStep (Step 3)
 *
 * Presents available extras grouped by category. Auto-skips to GuestFormStep
 * when the API returns an empty extras list (FR-027).
 *
 * Each extra uses ExtraItem — toggle for non-quantifiable, stepper for quantifiable.
 * Running total is reflected in BookingHeader (via store) on every toggle.
 *
 * Data flow:
 *   useExtras(params) → extras[], categories[]
 *   toggleExtra(extra, qty) → store.selectedExtras (optimistic)
 *   Continue → goToStep(4)
 *   Back → goToStep(2)
 *
 * Covers: FR-031 (extras list), FR-032 (toggle), FR-033 (stepper),
 *         FR-034 (price), FR-035 (auto-skip)
 */
import { useEffect, type FC } from "react";
import { useBookingStore } from "../../store/bookingStore";
import { useExtras }       from "../../hooks/useExtras";
import { useNights }       from "../../hooks/useNights";
import ExtraCategory       from "../../components/ExtraCategory";
import ExtraItem           from "../../components/ExtraItem";
import PriceDisplay        from "../../components/PriceDisplay";
import { grandTotal }      from "../../utils/price";
import type { Extra }      from "../../types";
import styles from "./ExtrasStep.module.scss";

const ExtrasStep: FC = () => {
  const searchParams    = useBookingStore((s) => s.searchParams);
  const selectedRoom    = useBookingStore((s) => s.selectedRoom);
  const selectedRate    = useBookingStore((s) => s.selectedRate);
  const selectedExtras  = useBookingStore((s) => s.selectedExtras);
  const toggleExtra     = useBookingStore((s) => s.toggleExtra);
  const goToStep        = useBookingStore((s) => s.goToStep);
  const nights          = useNights();

  const extrasParams =
    searchParams && selectedRoom && selectedRate
      ? {
          checkIn:  searchParams.checkIn,
          checkOut: searchParams.checkOut,
          rooms:    searchParams.rooms,
          roomId:   selectedRoom.id,
          rateId:   selectedRate.id,
          currency: searchParams.currency,
          locale:   searchParams.locale,
        }
      : null;

  const { data, isLoading, isError } = useExtras(extrasParams);

  // Auto-skip when no extras are available (FR-035)
  useEffect(() => {
    if (!isLoading && !isError && data && data.extras.length === 0) {
      goToStep(4);
    }
  }, [isLoading, isError, data, goToStep]);

  const extras       = data?.extras     ?? [];
  const categories   = data?.categories ?? [];

  const getSelectedQty = (extra: Extra): number => {
    const found = selectedExtras.find((se) => se.extra.id === extra.id);
    return found?.quantity ?? 0;
  };

  const currentTotal = selectedRate
    ? grandTotal(selectedRate.totalPrice, selectedExtras)
    : null;

  // ── Loading ──────────────────────────────────────────────────────────────

  if (isLoading) {
    return (
      <div className={styles.root} aria-busy="true" aria-label="Loading extras">
        <div className={styles.header}>
          <h1 className={styles.heading}>Extras</h1>
        </div>
        {[1, 2, 3].map((i) => (
          <div key={i} className={styles.skeleton} aria-hidden="true" />
        ))}
      </div>
    );
  }

  // ── Error ────────────────────────────────────────────────────────────────

  if (isError) {
    // Non-fatal: extras are optional — allow the guest to continue
    return (
      <div className={styles.root} role="alert">
        <div className={styles.header}>
          <h1 className={styles.heading}>Extras</h1>
          <p className={styles.errorMsg}>
            We couldn't load extras for your booking. You can continue without them.
          </p>
        </div>
        <div className={styles.footer}>
          <button type="button" className={styles.backBtn} onClick={() => goToStep(2)}>
            ← Back
          </button>
          <button type="button" className={styles.continueBtn} onClick={() => goToStep(4)}>
            Continue without extras
          </button>
        </div>
      </div>
    );
  }

  // ── Main render ──────────────────────────────────────────────────────────

  return (
    <main className={styles.root} aria-label="Select extras">
      <div className={styles.header}>
        <h1 className={styles.heading}>Enhance your stay</h1>
        <p className={styles.subheading}>
          Add extras to make your visit even more memorable.
        </p>
      </div>

      {/* Category groups */}
      <div className={styles.categories}>
        {categories.map((cat) => {
          const catExtras = extras.filter((e) => e.category === cat.category);
          if (catExtras.length === 0) return null;

          return (
            <ExtraCategory key={cat.category} label={cat.label}>
              {catExtras.map((extra) => (
                <li key={extra.id}>
                  <ExtraItem
                    extra={extra}
                    nights={nights}
                    selectedQuantity={getSelectedQty(extra)}
                    onToggle={(qty) => toggleExtra(extra, qty)}
                  />
                </li>
              ))}
            </ExtraCategory>
          );
        })}
      </div>

      {/* Footer: running total + navigation */}
      <div className={styles.footer}>
        <button type="button" className={styles.backBtn} onClick={() => goToStep(2)}>
          ← Back
        </button>

        <div className={styles.footerRight}>
          {currentTotal !== null && selectedRate && (
            <div className={styles.totalPreview} aria-live="polite">
              <span className={styles.totalLabel}>Running total:</span>
              <PriceDisplay
                amount={currentTotal}
                currency={selectedRate.currency}
                className={styles.totalAmount}
              />
            </div>
          )}
          <button
            type="button"
            className={styles.continueBtn}
            onClick={() => goToStep(4)}
          >
            Continue
            {selectedExtras.length > 0 && (
              <span className={styles.extrasBadge} aria-label={`${selectedExtras.length} extras added`}>
                {selectedExtras.length}
              </span>
            )}
          </button>
        </div>
      </div>
    </main>
  );
};

export default ExtrasStep;
