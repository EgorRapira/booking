/**
 * CancellationBadge
 *
 * Renders a colour-coded chip communicating a rate's cancellation policy:
 *   FREE_CANCELLATION — green chip "Free cancellation"
 *   PARTIAL_REFUND    — amber chip "Partial refund"
 *   NON_REFUNDABLE    — red chip "Non-refundable"
 *
 * Accessibility: role="status" so dynamic updates are announced by screen readers.
 * Covers: FR-021 (cancellation policy display)
 */
import type { FC } from "react";
import type { CancellationPolicyType } from "../../types";
import styles from "./CancellationBadge.module.scss";

export interface CancellationBadgeProps {
  policyType: CancellationPolicyType;
  className?: string;
}

const LABELS: Record<CancellationPolicyType, string> = {
  FREE_CANCELLATION: "Free cancellation",
  PARTIAL_REFUND:    "Partial refund",
  NON_REFUNDABLE:    "Non-refundable",
};

const VARIANT_CLASSES: Record<CancellationPolicyType, string> = {
  FREE_CANCELLATION: "badge--free",
  PARTIAL_REFUND:    "badge--partial",
  NON_REFUNDABLE:    "badge--nonRefundable",
};

const CancellationBadge: FC<CancellationBadgeProps> = ({ policyType, className }) => {
  const label = LABELS[policyType];
  const variantClass = styles[VARIANT_CLASSES[policyType]];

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

export default CancellationBadge;
