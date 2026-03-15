/**
 * Step metadata — labels, paths, and prerequisite guards.
 *
 * `requiredFields` drives StepGuard: each entry names a BookingState field
 * that must be non-null for the user to access that step. If any required
 * field is null, StepGuard redirects to the earliest step that can satisfy it.
 *
 * Covers: FR-010 (navigation guards), FR-011 (StepIndicator labels)
 */
import type { BookingStep } from "../types";

export interface StepMeta {
  /** Numeric step index (0–5); maps directly to BookingStep */
  id: BookingStep;
  /** Human-readable label shown in StepIndicator */
  label: string;
  /** URL path for this step (relative to the widget root) */
  path: string;
  /**
   * BookingState field names that must be non-null to access this step.
   * Evaluated in order; first missing field triggers the redirect.
   */
  requiredFields: ReadonlyArray<"searchParams" | "selectedRoom" | "selectedRate">;
}

export const BOOKING_STEPS: ReadonlyArray<StepMeta> = [
  {
    id: 0,
    label: "Search",
    path: "/",
    requiredFields: [],
  },
  {
    id: 1,
    label: "Room",
    path: "/results",
    requiredFields: ["searchParams"],
  },
  {
    id: 2,
    label: "Rate",
    path: "/rates/:roomId",
    requiredFields: ["searchParams", "selectedRoom"],
  },
  {
    id: 3,
    label: "Extras",
    path: "/extras",
    requiredFields: ["searchParams", "selectedRoom", "selectedRate"],
  },
  {
    id: 4,
    label: "Details",
    path: "/guest-details",
    requiredFields: ["searchParams", "selectedRoom", "selectedRate"],
  },
  {
    id: 5,
    label: "Confirmation",
    path: "/confirmation/:bookingRef",
    requiredFields: [],
  },
] as const;

/** Steps shown in the progress indicator (Confirmation is excluded) */
export const PROGRESS_STEPS: ReadonlyArray<StepMeta> = BOOKING_STEPS.filter(
  (s) => s.id < 5
);

/** Look up step metadata by numeric id */
export function getStepMeta(id: BookingStep): StepMeta {
  const meta = BOOKING_STEPS.find((s) => s.id === id);
  if (!meta) throw new Error(`No step metadata found for step ${id}`);
  return meta;
}
