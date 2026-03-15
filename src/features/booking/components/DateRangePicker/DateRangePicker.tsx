/**
 * DateRangePicker
 *
 * Dual-month calendar for selecting check-in / check-out dates.
 *
 * Layout:
 *   Desktop (≥768px): two months shown side-by-side as a dropdown panel.
 *   Mobile (<768px):  single-month inside a <dialog> bottom sheet.
 *
 * Selection flow:
 *   Phase "start" → user picks check-in; phase flips to "end".
 *   Phase "end"   → hovering shows range preview; clicking a date > checkIn
 *                   fires onChange and closes the panel.
 *                   Clicking a date ≤ checkIn restarts from that date as checkIn.
 *   Pressing Escape closes the panel.
 *
 * Keyboard navigation: Arrow keys move focusedDate ±1/7 days; Enter/Space selects.
 *
 * ARIA: role="application" on the calendar grid; aria-label per day cell.
 * Covers: FR-001 (date selection), FR-002 (date validation), FR-003 (range highlight)
 */
import {
  useState,
  useRef,
  useEffect,
  useCallback,
  useMemo,
  type FC,
  type KeyboardEvent,
} from "react";
import type { ISODate } from "../../types";
import {
  today,
  addDays,
  isPast,
  isBetween,
  getDaysInMonth,
  getMonthStartWeekday,
  toMonthLabel,
  nextMonth,
  prevMonth,
  formatShortDate,
} from "../../utils/dates";
import styles from "./DateRangePicker.module.scss";

export interface DateRangePickerProps {
  checkIn: ISODate | null;
  checkOut: ISODate | null;
  onChange: (checkIn: ISODate, checkOut: ISODate) => void;
  /** Additional dates to disable (e.g. no-availability dates) */
  disabledDates?: ISODate[];
  locale?: string;
  className?: string;
}

type SelectionPhase = "start" | "end";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function firstOfCurrentMonth(): ISODate {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;
}

const DateRangePicker: FC<DateRangePickerProps> = ({
  checkIn,
  checkOut,
  onChange,
  disabledDates = [],
  locale = "en-GB",
  className,
}) => {
  const [isOpen, setIsOpen]       = useState(false);
  const [viewMonth, setViewMonth] = useState<ISODate>(firstOfCurrentMonth);
  const [phase, setPhase]         = useState<SelectionPhase>(checkIn ? "end" : "start");
  const [hoverDate, setHoverDate] = useState<ISODate | null>(null);
  const [focusedDate, setFocusedDate] = useState<ISODate | null>(null);

  const containerRef = useRef<HTMLDivElement>(null);
  const dialogRef    = useRef<HTMLDialogElement>(null);
  const disabledSet  = useMemo(() => new Set(disabledDates), [disabledDates]);

  const todayStr     = today();
  const rightMonth   = nextMonth(viewMonth);

  // Sync dialog on mobile only — desktop uses the .dropdown div.
  // Calling showModal() unconditionally would promote the <dialog> into the
  // browser top layer even on desktop (where it is display:none via CSS),
  // causing its ::backdrop to appear over the .dropdown and swallow all clicks.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const isMobile = window.matchMedia("(max-width: 767px)").matches;
    if (!isMobile) {
      // Ensure dialog stays closed when viewport is desktop-sized
      if (dialog.open) dialog.close();
      return;
    }
    if (isOpen) {
      if (!dialog.open) dialog.showModal();
    } else {
      if (dialog.open) dialog.close();
    }
  }, [isOpen]);

  // Close popover on outside click (desktop)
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

  const isDisabled = useCallback(
    (date: ISODate): boolean => isPast(date) || disabledSet.has(date),
    [disabledSet]
  );

  const handleDayClick = (date: ISODate) => {
    if (isDisabled(date)) return;

    if (phase === "start") {
      // Clear checkOut whenever checkIn changes
      setPhase("end");
      setFocusedDate(date);
      // Signal to parent that checkIn changed (checkOut becomes null temporarily)
      // We only call onChange when both are set; parent must handle partial state
      // by storing checkIn locally in SearchStep draft state.
      // Notify parent of checkIn-only update via a synthetic call with same date:
      // Actually — the component calls onChange only when BOTH are set.
      // SearchStep manages draft state; the picker just reports when done.
      // Store checkIn locally so "end" phase knows the anchor.
      setLocalCheckIn(date);
      setLocalCheckOut(null);
    } else {
      // phase === "end"
      if (!localCheckIn || date <= localCheckIn) {
        // Reset: use this date as new checkIn
        setLocalCheckIn(date);
        setLocalCheckOut(null);
        setFocusedDate(date);
        // Stay in "end" phase
      } else {
        // Valid checkOut — fire onChange and close
        onChange(localCheckIn, date);
        setLocalCheckOut(date);
        setPhase("start");
        setHoverDate(null);
        setIsOpen(false);
      }
    }
  };

  // Local state mirrors props until both dates are confirmed
  const [localCheckIn,  setLocalCheckIn]  = useState<ISODate | null>(checkIn);
  const [localCheckOut, setLocalCheckOut] = useState<ISODate | null>(checkOut);

  // Keep local state in sync with prop changes (e.g. parent resets)
  useEffect(() => { setLocalCheckIn(checkIn);  }, [checkIn]);
  useEffect(() => { setLocalCheckOut(checkOut); }, [checkOut]);
  useEffect(() => { setPhase(checkIn ? "end" : "start"); }, [checkIn]);

  const handleDayKeyDown = (e: KeyboardEvent<HTMLButtonElement>, date: ISODate) => {
    let target: ISODate | null = null;
    switch (e.key) {
      case "ArrowLeft":  target = addDays(date, -1);  break;
      case "ArrowRight": target = addDays(date,  1);  break;
      case "ArrowUp":    target = addDays(date, -7);  break;
      case "ArrowDown":  target = addDays(date,  7);  break;
      case "Enter":
      case " ":
        e.preventDefault();
        handleDayClick(date);
        return;
      case "Escape":
        setIsOpen(false);
        return;
      default:
        return;
    }
    if (target) {
      e.preventDefault();
      setFocusedDate(target);
      // If target is in the next or previous month, advance the view
      if (target < viewMonth) setViewMonth(prevMonth(viewMonth));
      if (target >= nextMonth(rightMonth)) setViewMonth(nextMonth(viewMonth));
    }
  };

  // Focus the focusedDate button when it changes
  const focusRef = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (focusedDate && focusRef.current) {
      focusRef.current.focus();
    }
  }, [focusedDate]);

  // Derived range endpoints for highlight
  const rangeStart = localCheckIn;
  const rangeEnd   = localCheckOut ?? (phase === "end" && hoverDate && localCheckIn && hoverDate > localCheckIn ? hoverDate : null);

  const getDayCellClass = (date: ISODate): string => {
    const classes = [styles.day];
    if (isDisabled(date)) {
      classes.push(styles["day--disabled"]);
    } else {
      if (date === todayStr) classes.push(styles["day--today"]);
      if (date === rangeStart) classes.push(styles["day--rangeStart"]);
      if (date === rangeEnd)   classes.push(styles["day--rangeEnd"]);
      if (rangeStart && rangeEnd && isBetween(date, rangeStart, rangeEnd)) {
        classes.push(styles["day--inRange"]);
      }
      if (date === focusedDate) classes.push(styles["day--focused"]);
    }
    return classes.join(" ");
  };

  const renderMonth = (monthStart: ISODate, position: "left" | "right") => {
    const days       = getDaysInMonth(monthStart);
    const offset     = getMonthStartWeekday(monthStart);
    const monthLabel = toMonthLabel(monthStart, locale);

    return (
      <div className={styles.month} key={position}>
        <div className={styles.monthHeader}>
          {position === "left" && (
            <button
              type="button"
              className={styles.navBtn}
              onClick={() => setViewMonth(prevMonth(viewMonth))}
              aria-label="Previous month"
            >
              ‹
            </button>
          )}
          <span className={styles.monthLabel}>{monthLabel}</span>
          {position === "right" && (
            <button
              type="button"
              className={styles.navBtn}
              onClick={() => setViewMonth(nextMonth(viewMonth))}
              aria-label="Next month"
            >
              ›
            </button>
          )}
        </div>

        {/* Weekday headers */}
        <div className={styles.weekdays} aria-hidden="true">
          {WEEKDAYS.map((d) => (
            <span key={d} className={styles.weekday}>{d}</span>
          ))}
        </div>

        {/* Day grid */}
        <div
          className={styles.grid}
          role="application"
          aria-label={`${monthLabel} calendar. ${phase === "start" ? "Select check-in date" : "Select check-out date"}`}
        >
          {days.map((date, i) => {
            const disabled   = isDisabled(date);
            const colStart   = i === 0 ? offset + 1 : undefined;
            const isRangeEnd = date === rangeEnd;
            const isRangeStart = date === rangeStart;
            const inRange = !!(rangeStart && rangeEnd && isBetween(date, rangeStart, rangeEnd));

            const fullDateLabel = new Date(`${date}T00:00:00`).toLocaleDateString(locale, {
              weekday: "long",
              day: "numeric",
              month: "long",
              year: "numeric",
            });
            const dayAriaLabel = `${fullDateLabel}${
              date === todayStr ? ", today" : ""
            }${isRangeStart ? ", check-in" : ""}${isRangeEnd ? ", check-out" : ""}${
              disabled ? ", unavailable" : ""
            }`;

            return (
              <button
                key={date}
                type="button"
                ref={date === focusedDate ? focusRef : undefined}
                className={getDayCellClass(date)}
                style={i === 0 ? { gridColumnStart: colStart } : undefined}
                disabled={disabled}
                aria-label={dayAriaLabel}
                aria-pressed={isRangeStart || isRangeEnd}
                tabIndex={
                  date === (focusedDate ?? rangeStart ?? todayStr) ? 0 : -1
                }
                onClick={() => handleDayClick(date)}
                onKeyDown={(e) => handleDayKeyDown(e, date)}
                onMouseEnter={() => {
                  if (phase === "end") setHoverDate(date);
                }}
                onMouseLeave={() => {
                  if (phase === "end") setHoverDate(null);
                }}
              >
                <span className={styles.dayNumber}>{new Date(`${date}T00:00:00`).getDate()}</span>
                {inRange && <span className={styles.rangeBar} aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  // Trigger display text
  const triggerText = (() => {
    if (localCheckIn && localCheckOut) {
      return `${formatShortDate(localCheckIn, locale)} – ${formatShortDate(localCheckOut, locale)}`;
    }
    if (localCheckIn && phase === "end") {
      return `${formatShortDate(localCheckIn, locale)} → Select check-out`;
    }
    return "Select dates";
  })();

  const calendarContent = (
    <div className={styles.calendarInner}>
      <div className={styles.months}>
        {renderMonth(viewMonth,   "left")}
        <div className={styles.monthDivider} aria-hidden="true" />
        {renderMonth(rightMonth,  "right")}
      </div>
      {phase === "end" && (
        <p className={styles.hint} aria-live="polite">
          {localCheckIn
            ? `Check-in: ${formatShortDate(localCheckIn, locale)} — select check-out`
            : "Select check-in date"}
        </p>
      )}
    </div>
  );

  return (
    <div
      ref={containerRef}
      className={[styles.root, className].filter(Boolean).join(" ")}
    >
      {/* Trigger button */}
      <button
        type="button"
        className={styles.trigger}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-label={`Date range: ${triggerText}`}
        onClick={() => setIsOpen((v) => !v)}
      >
        <svg className={styles.triggerIcon} width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
          <rect x="2" y="3" width="12" height="11" rx="2" stroke="currentColor" strokeWidth="1.5" />
          <path d="M5 1v4M11 1v4M2 7h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
        <span>{triggerText}</span>
        <svg
          className={[styles.chevron, isOpen ? styles["chevron--up"] : null]
            .filter(Boolean).join(" ")}
          width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"
        >
          <path d="M3 5l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      {/* Desktop dropdown */}
      {isOpen && (
        <div
          className={styles.dropdown}
          role="dialog"
          aria-modal="true"
          aria-label="Select check-in and check-out dates"
        >
          {calendarContent}
        </div>
      )}

      {/* Mobile dialog */}
      <dialog
        ref={dialogRef}
        className={styles.dialog}
        aria-label="Select check-in and check-out dates"
        onClose={() => setIsOpen(false)}
      >
        <div className={styles.dialogHeader}>
          <span className={styles.dialogTitle}>Select dates</span>
          <button
            type="button"
            className={styles.dialogClose}
            onClick={() => setIsOpen(false)}
            aria-label="Close date picker"
          >
            ✕
          </button>
        </div>
        {/* Show only left month on mobile */}
        <div className={styles.calendarInner}>
          {renderMonth(viewMonth, "left")}
          {phase === "end" && localCheckIn && (
            <p className={styles.hint} aria-live="polite">
              Check-in: {formatShortDate(localCheckIn, locale)} — select check-out
            </p>
          )}
        </div>
      </dialog>
    </div>
  );
};

export default DateRangePicker;
