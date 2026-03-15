/**
 * ExtraCategory
 *
 * Section wrapper for a group of extras under a shared category heading.
 * Renders the category label as an <h3> and its items as an <ul>.
 * Covers: FR-031 (extras grouped by category)
 */
import type { FC, ReactNode } from "react";
import styles from "./ExtraCategory.module.scss";

export interface ExtraCategoryProps {
  /** Human-readable category label (e.g. "Food & Drink") */
  label: string;
  children: ReactNode;
  className?: string;
}

const ExtraCategory: FC<ExtraCategoryProps> = ({ label, children, className }) => (
  <section
    className={[styles.root, className].filter(Boolean).join(" ")}
    aria-label={label}
  >
    <h3 className={styles.heading}>{label}</h3>
    <ul className={styles.list}>{children}</ul>
  </section>
);

export default ExtraCategory;
