/**
 * GuestSelector
 *
 * Occupancy picker for the SearchStep. Manages adults + children count
 * for the first room (single-room MVP). When children > 0, renders a
 * row of age selects.
 *
 * Desktop: opens as a popover panel below the trigger button.
 * Mobile: opens as a <dialog> bottom sheet.
 *
 * Accessibility: uses aria-haspopup + aria-expanded on the trigger;
 *   stepper buttons have aria-label; age selects have aria-label.
 *
 * Covers: FR-005 (occupancy selection), FR-006 (child ages)
 */
import {
  useState,
  useRef,
  useEffect,
  type FC,
  type KeyboardEvent,
} from "react";
import type { RoomOccupancy } from "../../types";
import styles from "./GuestSelector.module.scss";

export interface GuestSelectorProps {
  rooms: RoomOccupancy[];
  onChange: (rooms: RoomOccupancy[]) => void;
  className?: string;
}

const MIN_ADULTS   = 1;
const MAX_ADULTS   = 8;
const MIN_CHILDREN = 0;
const MAX_CHILDREN = 6;

const CHILD_AGES = Array.from({ length: 18 }, (_, i) => i); // 0–17

function summaryLabel(rooms: RoomOccupancy[]): string {
  const room = rooms[0];
  if (!room) return "Guests";
  const adults = room.adults;
  const children = room.childAges.length;
  const parts: string[] = [`${adults} adult${adults !== 1 ? "s" : ""}`];
  if (children > 0) parts.push(`${children} child${children !== 1 ? "ren" : ""}`);
  return parts.join(" · ");
}

const GuestSelector: FC<GuestSelectorProps> = ({ rooms, onChange, className }) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const dialogRef    = useRef<HTMLDialogElement>(null);

  const room = rooms[0] ?? { adults: 2, childAges: [] };
  const { adults, childAges } = room;
  const childCount = childAges.length;

  // Close on outside click (desktop popover)
  useEffect(() => {
    if (!isOpen) return;
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [isOpen]);

  // Sync dialog on mobile only — desktop uses the .popover div.
  // Calling showModal() unconditionally would promote the <dialog> into the
  // browser top layer even on desktop (where it is display:none via CSS),
  // causing its ::backdrop to appear over the .popover and swallow all clicks.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const isMobile = window.matchMedia("(max-width: 767px)").matches;
    if (!isMobile) {
      if (dialog.open) dialog.close();
      return;
    }
    if (isOpen) {
      if (!dialog.open) dialog.showModal();
    } else {
      if (dialog.open) dialog.close();
    }
  }, [isOpen]);

  const update = (patch: Partial<RoomOccupancy>) => {
    const updated: RoomOccupancy = { ...room, ...patch };
    onChange([updated, ...rooms.slice(1)]);
  };

  const setAdults = (n: number) => update({ adults: Math.min(MAX_ADULTS, Math.max(MIN_ADULTS, n)) });

  const setChildCount = (n: number) => {
    const clamped = Math.min(MAX_CHILDREN, Math.max(MIN_CHILDREN, n));
    const newAges = Array.from({ length: clamped }, (_, i) => childAges[i] ?? 0);
    update({ childAges: newAges });
  };

  const setChildAge = (index: number, age: number) => {
    const newAges = [...childAges];
    newAges[index] = age;
    update({ childAges: newAges });
  };

  const handleTriggerKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Escape") setIsOpen(false);
  };

  const panel = (
    <div className={styles.panel}>
      {/* Adults stepper */}
      <div className={styles.row}>
        <div className={styles.rowLabel}>
          <span className={styles.guestType}>Adults</span>
          <span className={styles.guestNote}>Age 13+</span>
        </div>
        <div className={styles.stepper} role="group" aria-label="Number of adults">
          <button
            type="button"
            className={styles.stepBtn}
            onClick={() => setAdults(adults - 1)}
            disabled={adults <= MIN_ADULTS}
            aria-label="Remove one adult"
          >
            −
          </button>
          <span className={styles.count} aria-live="polite">{adults}</span>
          <button
            type="button"
            className={styles.stepBtn}
            onClick={() => setAdults(adults + 1)}
            disabled={adults >= MAX_ADULTS}
            aria-label="Add one adult"
          >
            +
          </button>
        </div>
      </div>

      {/* Children stepper */}
      <div className={styles.row}>
        <div className={styles.rowLabel}>
          <span className={styles.guestType}>Children</span>
          <span className={styles.guestNote}>Age 0–12</span>
        </div>
        <div className={styles.stepper} role="group" aria-label="Number of children">
          <button
            type="button"
            className={styles.stepBtn}
            onClick={() => setChildCount(childCount - 1)}
            disabled={childCount <= MIN_CHILDREN}
            aria-label="Remove one child"
          >
            −
          </button>
          <span className={styles.count} aria-live="polite">{childCount}</span>
          <button
            type="button"
            className={styles.stepBtn}
            onClick={() => setChildCount(childCount + 1)}
            disabled={childCount >= MAX_CHILDREN}
            aria-label="Add one child"
          >
            +
          </button>
        </div>
      </div>

      {/* Child ages */}
      {childCount > 0 && (
        <div className={styles.childAges}>
          <p className={styles.childAgesLabel}>Child ages at check-in</p>
          <div className={styles.agesGrid}>
            {childAges.map((age, i) => (
              <label key={i} className={styles.ageLabel}>
                <span className={styles.ageLabelText}>Child {i + 1}</span>
                <select
                  className={styles.ageSelect}
                  value={age}
                  onChange={(e) => setChildAge(i, Number(e.target.value))}
                  aria-label={`Age of child ${i + 1}`}
                >
                  {CHILD_AGES.map((a) => (
                    <option key={a} value={a}>
                      {a === 0 ? "< 1 year" : `${a}`}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        </div>
      )}

      <button
        type="button"
        className={styles.doneBtn}
        onClick={() => setIsOpen(false)}
      >
        Done
      </button>
    </div>
  );

  return (
    <div
      ref={containerRef}
      className={[styles.root, className].filter(Boolean).join(" ")}
    >
      {/* Trigger */}
      <button
        type="button"
        className={styles.trigger}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-label={`Guest count: ${summaryLabel(rooms)}`}
        onClick={() => setIsOpen((v) => !v)}
        onKeyDown={handleTriggerKeyDown}
      >
        <span className={styles.triggerIcon} aria-hidden="true">
          {/* Person icon */}
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <circle cx="8" cy="5" r="3" stroke="currentColor" strokeWidth="1.5" />
            <path d="M2 14c0-3.314 2.686-6 6-6s6 2.686 6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </span>
        <span className={styles.triggerLabel}>{summaryLabel(rooms)}</span>
        <svg
          className={[styles.chevron, isOpen ? styles["chevron--up"] : null]
            .filter(Boolean)
            .join(" ")}
          width="14"
          height="14"
          viewBox="0 0 14 14"
          fill="none"
          aria-hidden="true"
        >
          <path d="M3 5l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {/* Desktop popover */}
      {isOpen && (
        <div className={styles.popover} role="dialog" aria-modal="true" aria-label="Select guests">
          {panel}
        </div>
      )}

      {/* Mobile dialog (bottom sheet) — always rendered, shown/hidden via JS */}
      <dialog
        ref={dialogRef}
        className={styles.dialog}
        aria-label="Select guests"
        onClose={() => setIsOpen(false)}
      >
        {panel}
      </dialog>
    </div>
  );
};

export default GuestSelector;
