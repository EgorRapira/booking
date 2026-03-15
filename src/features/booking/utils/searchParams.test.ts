/**
 * Unit tests for utils/searchParams.ts
 *
 * Covers: searchParamsToUrl, urlToSearchParams
 * Round-trip contract: urlToSearchParams(searchParamsToUrl(x)) deep-equals x
 */
import { describe, it, expect } from "vitest";
import { searchParamsToUrl, urlToSearchParams } from "./searchParams";
import type { SearchParams } from "../types";

// ── Fixtures ──────────────────────────────────────────────────────────────────

const minimal: SearchParams = {
  checkIn: "2026-06-15",
  checkOut: "2026-06-18",
  rooms: [{ adults: 2, children: [] }],
};

const full: SearchParams = {
  checkIn: "2026-06-15",
  checkOut: "2026-06-18",
  rooms: [
    { adults: 2, children: [{ age: 5 }] },
    { adults: 1, children: [] },
  ],
  currency: "EUR",
  locale: "en-GB",
  promoCode: "SUMMER10",
};

// ── searchParamsToUrl ─────────────────────────────────────────────────────────

describe("searchParamsToUrl", () => {
  it("returns a URLSearchParams instance", () => {
    expect(searchParamsToUrl(minimal)).toBeInstanceOf(URLSearchParams);
  });

  it("encodes checkIn and checkOut", () => {
    const usp = searchParamsToUrl(minimal);
    expect(usp.get("checkIn")).toBe("2026-06-15");
    expect(usp.get("checkOut")).toBe("2026-06-18");
  });

  it("encodes rooms as a JSON string", () => {
    const usp = searchParamsToUrl(minimal);
    const rooms = JSON.parse(usp.get("rooms")!);
    expect(rooms).toEqual(minimal.rooms);
  });

  it("encodes optional currency when present", () => {
    const usp = searchParamsToUrl(full);
    expect(usp.get("currency")).toBe("EUR");
  });

  it("encodes optional locale when present", () => {
    const usp = searchParamsToUrl(full);
    expect(usp.get("locale")).toBe("en-GB");
  });

  it("encodes optional promoCode when present", () => {
    const usp = searchParamsToUrl(full);
    expect(usp.get("promoCode")).toBe("SUMMER10");
  });

  it("omits currency when not provided", () => {
    const usp = searchParamsToUrl(minimal);
    expect(usp.get("currency")).toBeNull();
  });

  it("omits locale when not provided", () => {
    const usp = searchParamsToUrl(minimal);
    expect(usp.get("locale")).toBeNull();
  });

  it("omits promoCode when not provided", () => {
    const usp = searchParamsToUrl(minimal);
    expect(usp.get("promoCode")).toBeNull();
  });
});

// ── urlToSearchParams ─────────────────────────────────────────────────────────

describe("urlToSearchParams", () => {
  it("returns null when checkIn is missing", () => {
    const usp = new URLSearchParams({
      checkOut: "2026-06-18",
      rooms: JSON.stringify([{ adults: 2, children: [] }]),
    });
    expect(urlToSearchParams(usp)).toBeNull();
  });

  it("returns null when checkOut is missing", () => {
    const usp = new URLSearchParams({
      checkIn: "2026-06-15",
      rooms: JSON.stringify([{ adults: 2, children: [] }]),
    });
    expect(urlToSearchParams(usp)).toBeNull();
  });

  it("returns null when rooms is missing", () => {
    const usp = new URLSearchParams({
      checkIn: "2026-06-15",
      checkOut: "2026-06-18",
    });
    expect(urlToSearchParams(usp)).toBeNull();
  });

  it("returns null when rooms is invalid JSON", () => {
    const usp = new URLSearchParams({
      checkIn: "2026-06-15",
      checkOut: "2026-06-18",
      rooms: "{not-valid-json",
    });
    expect(urlToSearchParams(usp)).toBeNull();
  });

  it("returns null when rooms is an empty array", () => {
    const usp = new URLSearchParams({
      checkIn: "2026-06-15",
      checkOut: "2026-06-18",
      rooms: JSON.stringify([]),
    });
    expect(urlToSearchParams(usp)).toBeNull();
  });

  it("returns null when rooms is not an array", () => {
    const usp = new URLSearchParams({
      checkIn: "2026-06-15",
      checkOut: "2026-06-18",
      rooms: JSON.stringify({ adults: 2 }),
    });
    expect(urlToSearchParams(usp)).toBeNull();
  });

  it("parses required fields correctly", () => {
    const usp = searchParamsToUrl(minimal);
    const result = urlToSearchParams(usp);
    expect(result?.checkIn).toBe("2026-06-15");
    expect(result?.checkOut).toBe("2026-06-18");
    expect(result?.rooms).toEqual(minimal.rooms);
  });

  it("parses optional fields when present", () => {
    const usp = searchParamsToUrl(full);
    const result = urlToSearchParams(usp);
    expect(result?.currency).toBe("EUR");
    expect(result?.locale).toBe("en-GB");
    expect(result?.promoCode).toBe("SUMMER10");
  });

  it("returns undefined for absent optional fields (not null)", () => {
    const usp = searchParamsToUrl(minimal);
    const result = urlToSearchParams(usp)!;
    // URLSearchParams.get returns null; the function maps to undefined
    expect(result.currency).toBeUndefined();
    expect(result.locale).toBeUndefined();
    expect(result.promoCode).toBeUndefined();
  });
});

// ── Round-trip ────────────────────────────────────────────────────────────────

describe("searchParamsToUrl → urlToSearchParams round-trip", () => {
  it("restores a minimal SearchParams exactly", () => {
    const result = urlToSearchParams(searchParamsToUrl(minimal));
    expect(result).toEqual(minimal);
  });

  it("restores a full SearchParams exactly", () => {
    const result = urlToSearchParams(searchParamsToUrl(full));
    expect(result).toEqual(full);
  });

  it("preserves multi-room occupancy with child ages", () => {
    const multiRoom: SearchParams = {
      checkIn: "2026-08-01",
      checkOut: "2026-08-07",
      rooms: [
        { adults: 2, children: [{ age: 3 }, { age: 7 }] },
        { adults: 1, children: [] },
      ],
    };
    const result = urlToSearchParams(searchParamsToUrl(multiRoom));
    expect(result?.rooms).toEqual(multiRoom.rooms);
  });
});
