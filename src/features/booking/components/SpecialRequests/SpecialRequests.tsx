/**
 * SpecialRequests
 *
 * Arrival fieldset for GuestFormStep: estimated arrival time select and
 * free-text special requests textarea with a live character counter.
 *
 * Neither field has validation errors (they are optional), so this
 * component has no error/touched props. It owns the maxLength guard for
 * the textarea to prevent exceeding the API limit.
 *
 * Covers: FR-048 (arrival time), FR-049 (special requests), FR-050 (char counter)
 */
import { type FC } from "react";
import type { ArrivalSlot } from "../../constants/arrivalSlots";
import type { GuestFormData } from "../../types";
import styles from "./SpecialRequests.module.scss";

const MAX_LENGTH = 500;

export interface SpecialRequestsProps {
  /**
   * Stable ID prefix from useId() in the parent — used to wire
   * htmlFor / id / aria-describedby pairs.
   */
  fieldId: string;
  arrivalSlot: string | null;
  specialRequests: string | null;
  arrivalSlots: ReadonlyArray<ArrivalSlot>;
  onChange: <K extends keyof GuestFormData>(field: K, value: GuestFormData[K]) => void;
  onBlur: (field: keyof GuestFormData) => void;
  className?: string;
}

const SpecialRequests: FC<SpecialRequestsProps> = ({
  fieldId,
  arrivalSlot,
  specialRequests,
  arrivalSlots,
  onChange,
  onBlur,
  className,
}) => {
  const textValue  = specialRequests ?? "";
  const charCount  = textValue.length;

  return (
    <fieldset className={[styles.root, className].filter(Boolean).join(" ")}>
      <legend className={styles.legend}>Arrival</legend>

      {/* ── Estimated arrival time ─────────────────────────────────── */}
      <div className={styles.field}>
        <label className={styles.label} htmlFor={`${fieldId}-estimatedArrivalSlot`}>
          Estimated arrival time
        </label>
        <select
          name="estimatedArrivalSlot"
          id={`${fieldId}-estimatedArrivalSlot`}
          className={styles.select}
          value={arrivalSlot ?? ""}
          onChange={(e) =>
            onChange("estimatedArrivalSlot", e.target.value || null)
          }
          onBlur={() => onBlur("estimatedArrivalSlot")}
        >
          <option value="">I don't know yet</option>
          {arrivalSlots.map((s) => (
            <option key={s.value} value={s.value}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      {/* ── Special requests textarea ──────────────────────────────── */}
      <div className={styles.field}>
        <label className={styles.label} htmlFor={`${fieldId}-specialRequests`}>
          Special requests
        </label>
        <textarea
          name="specialRequests"
          id={`${fieldId}-specialRequests`}
          className={styles.textarea}
          value={textValue}
          onChange={(e) =>
            onChange(
              "specialRequests",
              e.target.value.slice(0, MAX_LENGTH) || null,
            )
          }
          onBlur={() => onBlur("specialRequests")}
          rows={4}
          maxLength={MAX_LENGTH}
          aria-describedby={`${fieldId}-specialRequests-counter`}
          placeholder="Any dietary requirements, accessibility needs, or preferences…"
        />
        <span
          id={`${fieldId}-specialRequests-counter`}
          className={[
            styles.charCounter,
            charCount >= MAX_LENGTH ? styles["charCounter--limit"] : null,
          ]
            .filter(Boolean)
            .join(" ")}
          aria-live="polite"
          aria-atomic="true"
        >
          {charCount}/{MAX_LENGTH}
        </span>
      </div>
    </fieldset>
  );
};

export default SpecialRequests;
