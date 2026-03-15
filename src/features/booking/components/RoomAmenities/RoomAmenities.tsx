/**
 * RoomAmenities
 *
 * Renders a truncated list of highlighted room amenities with an inline
 * expand/collapse toggle. Owns its own open/closed state so consumers
 * (RoomCard) stay stateless with respect to this UI detail.
 *
 * Only highlighted amenities should be passed — filtering is the
 * caller's responsibility.
 *
 * Covers: FR-014 (amenity highlights), FR-015 (expandable amenity list)
 */
import { useState, type FC } from "react";
import type { Amenity } from "../../types";
import styles from "./RoomAmenities.module.scss";

export interface RoomAmenitiesProps {
  /** Pre-filtered highlighted amenities to render */
  amenities: Amenity[];
  /** How many items show before the "+N more" button; defaults to 5 */
  maxVisible?: number;
  className?: string;
}

const RoomAmenities: FC<RoomAmenitiesProps> = ({
  amenities,
  maxVisible = 5,
  className,
}) => {
  const [expanded, setExpanded] = useState(false);

  if (amenities.length === 0) return null;

  const visible    = expanded ? amenities : amenities.slice(0, maxVisible);
  const hiddenCount = amenities.length - maxVisible;

  return (
    <ul
      className={[styles.root, className].filter(Boolean).join(" ")}
      aria-label="Room amenities"
    >
      {visible.map((amenity) => (
        <li key={amenity.id} className={styles.item}>
          {amenity.name}
        </li>
      ))}

      {!expanded && hiddenCount > 0 && (
        <li className={styles.expandItem}>
          <button
            type="button"
            className={styles.expandBtn}
            onClick={() => setExpanded(true)}
            aria-label={`Show ${hiddenCount} more ${hiddenCount === 1 ? "amenity" : "amenities"}`}
          >
            +{hiddenCount} more
          </button>
        </li>
      )}
    </ul>
  );
};

export default RoomAmenities;
