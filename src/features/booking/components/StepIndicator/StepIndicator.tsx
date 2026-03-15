/**
 * StepIndicator
 *
 * Horizontal progress bar showing labelled steps. Completed steps are
 * visually distinct and optionally clickable (e.g. to navigate back).
 * The active step is highlighted; future steps are muted.
 *
 * Accessibility: rendered as an <ol> with aria-current="step" on the active
 * item so screen readers announce "Step N of N, <label>, current step".
 * Covers: FR-011 (step indicator labels), FR-010 (navigation guards — visual)
 */
import type { FC } from "react";
import type { BookingStep } from "../../types";
import type { StepMeta } from "../../constants/steps";
import styles from "./StepIndicator.module.scss";

export interface StepIndicatorProps {
  /** Ordered list of steps to render (typically PROGRESS_STEPS) */
  steps: ReadonlyArray<StepMeta>;
  /** The currently active step id */
  currentStep: BookingStep;
  /** When provided, completed steps render as buttons invoking this callback */
  onStepClick?: (id: BookingStep) => void;
  className?: string;
}

const StepIndicator: FC<StepIndicatorProps> = ({
  steps,
  currentStep,
  onStepClick,
  className,
}) => {
  return (
    <ol
      className={[styles.root, className].filter(Boolean).join(" ")}
      aria-label="Booking progress"
    >
      {steps.map((step, index) => {
        const isCompleted = step.id < currentStep;
        const isActive    = step.id === currentStep;
        const isFuture    = step.id > currentStep;

        const itemClass = [
          styles.step,
          isCompleted ? styles["step--completed"] : null,
          isActive    ? styles["step--active"]    : null,
          isFuture    ? styles["step--future"]    : null,
        ]
          .filter(Boolean)
          .join(" ");

        const label = (
          <>
            <span className={styles.stepNumber} aria-hidden="true">
              {isCompleted ? (
                // Checkmark for completed steps
                <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                  <path d="M2 6l3 3 5-5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ) : (
                index + 1
              )}
            </span>
            <span className={styles.stepLabel}>{step.label}</span>
          </>
        );

        return (
          <li
            key={step.id}
            className={itemClass}
            aria-current={isActive ? "step" : undefined}
          >
            {isCompleted && onStepClick ? (
              <button
                type="button"
                className={styles.stepButton}
                onClick={() => onStepClick(step.id)}
                aria-label={`Go back to ${step.label}`}
              >
                {label}
              </button>
            ) : (
              <span className={styles.stepInner}>{label}</span>
            )}
            {/* Connector line between steps */}
            {index < steps.length - 1 && (
              <span className={styles.connector} aria-hidden="true" />
            )}
          </li>
        );
      })}
    </ol>
  );
};

export default StepIndicator;
