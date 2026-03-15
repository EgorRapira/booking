/**
 * Default arrival time slots shown in the Guest Form.
 * TODO: Replace with API-provided slots if the endpoint supports them.
 */

export interface ArrivalSlot {
  value: string;
  label: string;
}

export const DEFAULT_ARRIVAL_SLOTS: ArrivalSlot[] = [
  { value: "before-12", label: "Before 12:00" },
  { value: "12-14", label: "12:00 – 14:00" },
  { value: "14-16", label: "14:00 – 16:00" },
  { value: "16-18", label: "16:00 – 18:00" },
  { value: "18-20", label: "18:00 – 20:00" },
  { value: "20-22", label: "20:00 – 22:00" },
  { value: "after-22", label: "After 22:00" },
];
