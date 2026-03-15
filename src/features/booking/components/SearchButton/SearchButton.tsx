/**
 * SearchButton
 *
 * Primary CTA for the SearchStep form. Disabled until both dates are set and
 * at least 1 adult is selected.
 * Covers: FR-008 (search CTA), FR-009 (disabled state)
 */
import type { FC } from "react";
import styles from "./SearchButton.module.scss";

export interface SearchButtonProps {
  onClick: () => void;
  disabled?: boolean;
  isLoading?: boolean;
  className?: string;
}

const SearchButton: FC<SearchButtonProps> = ({
  onClick,
  disabled = false,
  isLoading = false,
  className,
}) => {
  const rootClass = [
    styles.root,
    isLoading ? styles["root--loading"] : null,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button
      type="button"
      className={rootClass}
      onClick={onClick}
      disabled={disabled || isLoading}
      aria-busy={isLoading}
      aria-label={
        isLoading
          ? "Searching for available rooms…"
          : "Search available rooms"
      }
    >
      {isLoading ? (
        <>
          <span className={styles.spinner} aria-hidden="true" />
          Searching…
        </>
      ) : (
        "Search"
      )}
    </button>
  );
};

export default SearchButton;
