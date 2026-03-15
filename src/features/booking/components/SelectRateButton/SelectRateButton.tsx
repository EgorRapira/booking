/**
 * SelectRateButton
 *
 * CTA button for RateCard. Mirrors the SelectRoomButton pattern for rates.
 * Shows "Select" in default state and "Selected" (filled) when isSelected.
 *
 * aria-pressed communicates toggle state to screen readers without needing
 * a role="option" / listbox pattern — the button remains focusable and
 * labelled whether or not the rate is already chosen.
 *
 * Covers: FR-021 (rate selection CTA), FR-023 (selection state feedback)
 */
import type { FC } from "react";
import styles from "./SelectRateButton.module.scss";

export interface SelectRateButtonProps {
  onSelect: () => void;
  isSelected?: boolean;
  disabled?: boolean;
  className?: string;
}

const SelectRateButton: FC<SelectRateButtonProps> = ({
  onSelect,
  isSelected = false,
  disabled = false,
  className,
}) => {
  const rootClass = [
    styles.root,
    isSelected ? styles["root--selected"] : null,
    disabled ? styles["root--disabled"] : null,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      type="button"
      className={rootClass}
      onClick={onSelect}
      disabled={disabled}
      aria-pressed={isSelected}
      aria-label={isSelected ? "Rate selected" : "Select this rate"}
    >
      {isSelected ? "Selected" : "Select"}
    </button>
  );
};

export default SelectRateButton;
