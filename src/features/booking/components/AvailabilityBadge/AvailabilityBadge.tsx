/**
 * AvailabilityBadge
 *
 * Renders a status chip communicating room availability:
 *   AVAILABLE   — no visible chip; screen-reader text only (don't clutter the UI)
 *   LIMITED     — amber chip ("Only N left" when availableUnits provided)
 *   SOLD_OUT    — muted chip
 *
 * Accessibility: uses role="status" so updates are announced by screen readers.
 * Covers: FR-009 (availability badge states)
 */
import type { FC } from "react";
import type { AvailabilityStatus } from "../../types";
import styles from "./AvailabilityBadge.module.scss";

export interface AvailabilityBadgeProps {
  status: AvailabilityStatus;
  /** When status is LIMITED and this is provided, renders "Only N left" */
  availableUnits?: number;
  className?: string;
}

function buildLabel(status: AvailabilityStatus, availableUnits?: number): string {
  if (status === "LIMITED" && availableUnits != null && availableUnits > 0) {
    return `Only ${availableUnits} left`;
  }
  const defaults: Record<AvailabilityStatus, string> = {
    AVAILABLE: "Available",
    LIMITED:   "Limited availability",
    SOLD_OUT:  "Sold out",
  };
  return defaults[status];
}

const AvailabilityBadge: FC<AvailabilityBadgeProps> = ({
  status,
  availableUnits,
  className,
}) => {
  const label = buildLabel(status, availableUnits);

  if (status === "AVAILABLE") {
    // No visual chip — availability is the default state and adding a badge
    // for every available room creates visual noise.
    return (
      <span className={styles.srOnly} aria-label={label}>
        {label}
      </span>
    );
  }

  const variantClass =
    status === "LIMITED" ? styles["badge--limited"] : styles["badge--soldOut"];

  return (
    <span
      className={[styles.badge, variantClass, className].filter(Boolean).join(" ")}
      role="status"
      aria-label={label}
    >
      {label}
    </span>
  );
};

export default AvailabilityBadge;
