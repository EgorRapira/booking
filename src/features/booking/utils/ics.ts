/**
 * Generates and triggers download of an iCalendar (.ics) file
 * from a BookingConfirmation.
 * Used by ConfirmationStep "Add to Calendar" action.
 */
import type { BookingConfirmation } from "../types";

/** Formats an ISODate as an iCal DATE value: "YYYYMMDD" */
function toICalDate(isoDate: string): string {
  return isoDate.replace(/-/g, "");
}

/** Minimal iCal escape for text fields */
function escapeICalText(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

/**
 * Builds an .ics file string from a BookingConfirmation.
 * TODO: Add ALARM component once reminder preference is in scope.
 */
export function buildIcsContent(confirmation: BookingConfirmation): string {
  const { bookingRef, checkIn, checkOut, hotel } = confirmation;
  const uid = `${bookingRef}@booking-engine`;
  const now = new Date().toISOString().replace(/[-:.]/g, "").slice(0, 15) + "Z";

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Booking Engine//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${now}`,
    `DTSTART;VALUE=DATE:${toICalDate(checkIn)}`,
    `DTEND;VALUE=DATE:${toICalDate(checkOut)}`,
    `SUMMARY:${escapeICalText(`Hotel stay – ${hotel.name}`)}`,
    `DESCRIPTION:${escapeICalText(`Booking ref: ${bookingRef}\\nCheck-in: ${hotel.checkInTime}\\nCheck-out: ${hotel.checkOutTime}`)}`,
    `LOCATION:${escapeICalText(hotel.address)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

/** Triggers a browser download of the generated .ics file */
export function downloadIcs(confirmation: BookingConfirmation): void {
  const content = buildIcsContent(confirmation);
  const blob = new Blob([content], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `booking-${confirmation.bookingRef}.ics`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
