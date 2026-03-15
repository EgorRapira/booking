/**
 * SelectRoomButton
 *
 * CTA button for RoomCard. Disabled and labelled "Sold out" when the room
 * has no availability. aria-disabled preserves focus for keyboard users.
 * Covers: FR-017 (room selection CTA), FR-018 (sold-out state)
 */
import type { FC } from "react";
import styles from "./SelectRoomButton.module.scss";

export interface SelectRoomButtonProps {
  onSelect: () => void;
  isSoldOut?: boolean;
  className?: string;
}

const SelectRoomButton: FC<SelectRoomButtonProps> = ({
  onSelect,
  isSoldOut = false,
  className,
}) => {
  const rootClass = [
    styles.root,
    isSoldOut ? styles["root--soldOut"] : null,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      type="button"
      className={rootClass}
      onClick={isSoldOut ? undefined : onSelect}
      disabled={isSoldOut}
      aria-disabled={isSoldOut}
      aria-label={isSoldOut ? "Room sold out" : "Select this room"}
    >
      {isSoldOut ? "Sold out" : "Select room"}
    </button>
  );
};

export default SelectRoomButton;
