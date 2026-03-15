/**
 * RateRestrictions
 *
 * Renders restriction chips for a rate (min stay, closed to arrival, etc.).
 * Each chip shows the human-readable label from the API.
 * An empty restrictions array renders nothing.
 *
 * Covers: FR-022 (restriction chips on RateCard)
 */
import type { FC } from "react";
import type { RateRestriction } from "../../types";
import styles from "./RateRestrictions.module.scss";

export interface RateRestrictionsProps {
  restrictions: RateRestriction[];
  className?: string;
}

const RateRestrictions: FC<RateRestrictionsProps> = ({ restrictions, className }) => {
  if (restrictions.length === 0) return null;

  return (
    <ul
      className={[styles.root, className].filter(Boolean).join(" ")}
      aria-label="Rate restrictions"
    >
      {restrictions.map((r) => (
        <li key={r.type} className={styles.chip} title={r.label}>
          {r.label}
        </li>
      ))}
    </ul>
  );
};

export default RateRestrictions;
