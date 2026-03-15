/**
 * Unit tests for utils/ics.ts
 *
 * buildIcsContent — pure string construction, fully testable without DOM
 * downloadIcs     — side-effectful (Blob, URL.createObjectURL, anchor click)
 *                   tested by spying on the relevant DOM/URL APIs
 */
import { describe, it, expect, vi, afterEach } from "vitest";
import { buildIcsContent, downloadIcs } from "./ics";
import type { BookingConfirmation } from "../types";

// ── Fixture ───────────────────────────────────────────────────────────────────

/**
 * Minimal BookingConfirmation — buildIcsContent only reads
 * bookingRef, checkIn, checkOut, and hotel fields.
 */
const confirmation = {
  bookingRef: "BK-2026-00123",
  status: "CONFIRMED",
  checkIn: "2026-06-15",
  checkOut: "2026-06-18",
  nights: 3,
  hotel: {
    id: "hotel-grand-001",
    name: "The Grand Hotel",
    address: "1 Grand Place, London, EC1A 1BB",
    checkInTime: "15:00",
    checkOutTime: "11:00",
    phone: "+44 20 7946 0000",
    email: "stay@grand.example.com",
  },
} as unknown as BookingConfirmation;

// ── buildIcsContent ───────────────────────────────────────────────────────────

describe("buildIcsContent", () => {
  it("begins with BEGIN:VCALENDAR and ends with END:VCALENDAR", () => {
    const ics = buildIcsContent(confirmation);
    expect(ics.startsWith("BEGIN:VCALENDAR")).toBe(true);
    expect(ics.trimEnd().endsWith("END:VCALENDAR")).toBe(true);
  });

  it("contains BEGIN:VEVENT / END:VEVENT blocks", () => {
    const ics = buildIcsContent(confirmation);
    expect(ics).toContain("BEGIN:VEVENT");
    expect(ics).toContain("END:VEVENT");
  });

  it("uses CRLF (\\r\\n) line endings per RFC 5545", () => {
    const ics = buildIcsContent(confirmation);
    expect(ics).toContain("\r\n");
    // Every non-final line must use CRLF
    const lines = ics.split("\r\n");
    expect(lines.length).toBeGreaterThan(5);
  });

  it("includes the correct UID derived from bookingRef", () => {
    const ics = buildIcsContent(confirmation);
    expect(ics).toContain("UID:BK-2026-00123@booking-engine");
  });

  it("formats DTSTART as DATE (no dashes)", () => {
    const ics = buildIcsContent(confirmation);
    expect(ics).toContain("DTSTART;VALUE=DATE:20260615");
  });

  it("formats DTEND as DATE (no dashes)", () => {
    const ics = buildIcsContent(confirmation);
    expect(ics).toContain("DTEND;VALUE=DATE:20260618");
  });

  it("includes hotel name in SUMMARY", () => {
    const ics = buildIcsContent(confirmation);
    expect(ics).toContain("The Grand Hotel");
    // SUMMARY line must start with SUMMARY:
    const summaryLine = ics.split("\r\n").find((l) => l.startsWith("SUMMARY:"));
    expect(summaryLine).toBeTruthy();
  });

  it("includes hotel address in LOCATION", () => {
    const ics = buildIcsContent(confirmation);
    const locationLine = ics
      .split("\r\n")
      .find((l) => l.startsWith("LOCATION:"));
    expect(locationLine).toContain("1 Grand Place");
  });

  it("includes check-in and check-out times in DESCRIPTION", () => {
    const ics = buildIcsContent(confirmation);
    const descLine = ics
      .split("\r\n")
      .find((l) => l.startsWith("DESCRIPTION:"));
    expect(descLine).toContain("15:00");
    expect(descLine).toContain("11:00");
  });

  it("includes the booking reference in DESCRIPTION", () => {
    const ics = buildIcsContent(confirmation);
    const descLine = ics
      .split("\r\n")
      .find((l) => l.startsWith("DESCRIPTION:"));
    expect(descLine).toContain("BK-2026-00123");
  });

  it("escapes commas in hotel name", () => {
    const withComma = {
      ...confirmation,
      hotel: { ...confirmation.hotel, name: "Grand, Hotel" },
    } as unknown as BookingConfirmation;
    const ics = buildIcsContent(withComma);
    const summaryLine = ics.split("\r\n").find((l) => l.startsWith("SUMMARY:"));
    expect(summaryLine).toContain("\\,");
  });

  it("escapes semicolons in address", () => {
    const withSemicolon = {
      ...confirmation,
      hotel: { ...confirmation.hotel, address: "1 Main; London" },
    } as unknown as BookingConfirmation;
    const ics = buildIcsContent(withSemicolon);
    const locationLine = ics
      .split("\r\n")
      .find((l) => l.startsWith("LOCATION:"));
    expect(locationLine).toContain("\\;");
  });

  it("includes VERSION:2.0", () => {
    expect(buildIcsContent(confirmation)).toContain("VERSION:2.0");
  });

  it("includes CALSCALE:GREGORIAN", () => {
    expect(buildIcsContent(confirmation)).toContain("CALSCALE:GREGORIAN");
  });
});

// ── downloadIcs ───────────────────────────────────────────────────────────────

describe("downloadIcs", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("calls URL.createObjectURL with a Blob", () => {
    const createObjectURL = vi
      .spyOn(URL, "createObjectURL")
      .mockReturnValue("blob:mock-url");
    vi.spyOn(URL, "revokeObjectURL").mockReturnValue(undefined);

    downloadIcs(confirmation);

    expect(createObjectURL).toHaveBeenCalledOnce();
    const [arg] = createObjectURL.mock.calls[0];
    expect(arg).toBeInstanceOf(Blob);
  });

  it("creates a Blob with text/calendar MIME type", () => {
    const createObjectURL = vi
      .spyOn(URL, "createObjectURL")
      .mockReturnValue("blob:mock-url");
    vi.spyOn(URL, "revokeObjectURL").mockReturnValue(undefined);

    downloadIcs(confirmation);

    const [blob] = createObjectURL.mock.calls[0] as [Blob];
    expect(blob.type).toContain("text/calendar");
  });

  it("triggers download with a filename containing the bookingRef", () => {
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:mock-url");
    vi.spyOn(URL, "revokeObjectURL").mockReturnValue(undefined);

    // Spy on anchor click to prevent real navigation
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockReturnValue(undefined);

    downloadIcs(confirmation);

    expect(clickSpy).toHaveBeenCalledOnce();

    // Verify the anchor's download attribute was set correctly
    // jsdom sets href/download before click; check via the body
    const anchors = document.body.querySelectorAll("a");
    // The anchor is removed after click, so check the spy call context
    // instead — at minimum click was called once
    expect(clickSpy.mock.instances[0].download).toBe(
      "booking-BK-2026-00123.ics"
    );
  });

  it("calls URL.revokeObjectURL to clean up the object URL", () => {
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:mock-url");
    const revokeObjectURL = vi
      .spyOn(URL, "revokeObjectURL")
      .mockReturnValue(undefined);
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockReturnValue(undefined);

    downloadIcs(confirmation);

    expect(revokeObjectURL).toHaveBeenCalledWith("blob:mock-url");
  });

  it("removes the anchor from the DOM after click", () => {
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:mock-url");
    vi.spyOn(URL, "revokeObjectURL").mockReturnValue(undefined);
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockReturnValue(undefined);

    downloadIcs(confirmation);

    // No lingering <a> elements in the body after download
    expect(document.body.querySelectorAll("a")).toHaveLength(0);
  });
});
