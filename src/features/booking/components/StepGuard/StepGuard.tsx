/**
 * StepGuard
 *
 * Wraps a step's content and redirects to an earlier step if the required
 * state for that step is not yet present in the store.
 *
 * Guard logic (evaluated in requiredFields order):
 *   "searchParams"  missing → redirect to "/" (Search)
 *   "selectedRoom"  missing → redirect to "/results" (Room list)
 *   "selectedRate"  missing → redirect to "/rates/:roomId" if room known,
 *                             else "/results"
 *
 * This is the ONLY Phase-5 component that reads from the store — it must
 * in order to inspect state without drilling props through every step screen.
 *
 * Covers: FR-010 (navigation guards)
 */
import type { FC, ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { useBookingStore } from "../../store/bookingStore";
import { getStepMeta } from "../../constants/steps";
import type { BookingStep } from "../../types";

export interface StepGuardProps {
  /** The step id this guard is protecting */
  stepId: BookingStep;
  children: ReactNode;
}

const StepGuard: FC<StepGuardProps> = ({ stepId, children }) => {
  // Read only the fields mentioned in requiredFields — fine-grained subscriptions
  const searchParams = useBookingStore((s) => s.searchParams);
  const selectedRoom = useBookingStore((s) => s.selectedRoom);
  const selectedRate = useBookingStore((s) => s.selectedRate);

  const { requiredFields } = getStepMeta(stepId);

  for (const field of requiredFields) {
    if (field === "searchParams" && searchParams == null) {
      return <Navigate to="/" replace />;
    }

    if (field === "selectedRoom" && selectedRoom == null) {
      return <Navigate to="/results" replace />;
    }

    if (field === "selectedRate" && selectedRate == null) {
      // If we have a room, go to the rates page for it; otherwise fall back to results
      const redirectTo = selectedRoom != null
        ? `/rates/${selectedRoom.id}`
        : "/results";
      return <Navigate to={redirectTo} replace />;
    }
  }

  // All required fields present — render the step
  return <>{children}</>;
};

export default StepGuard;
