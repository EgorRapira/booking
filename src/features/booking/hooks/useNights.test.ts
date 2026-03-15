/**
 * Unit tests for hooks/useNights.ts
 *
 * useNights reads searchParams from the Zustand store and derives night count.
 * Tests use renderHook from @testing-library/react — no QueryClient needed.
 * Store state is reset to a known baseline before each test.
 */
import { describe, it, expect, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useNights } from "./useNights";
import { useBookingStore } from "../store/bookingStore";
import type { SearchParams } from "../types";

// ── Setup ─────────────────────────────────────────────────────────────────────

beforeEach(() => {
  useBookingStore.setState({ searchParams: null });
});

// ── Helpers ───────────────────────────────────────────────────────────────────

function setSearch(checkIn: string, checkOut: string): void {
  const params: SearchParams = {
    checkIn,
    checkOut,
    rooms: [{ adults: 2, children: [] }],
  };
  act(() => {
    useBookingStore.getState().setSearchParams(params);
  });
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe("useNights", () => {
  it("returns 0 when searchParams is null", () => {
    const { result } = renderHook(() => useNights());
    expect(result.current).toBe(0);
  });

  it("returns correct night count for a 3-night stay", () => {
    setSearch("2026-06-15", "2026-06-18");
    const { result } = renderHook(() => useNights());
    expect(result.current).toBe(3);
  });

  it("returns 1 for a single-night stay", () => {
    setSearch("2026-06-15", "2026-06-16");
    const { result } = renderHook(() => useNights());
    expect(result.current).toBe(1);
  });

  it("returns 7 for a week-long stay", () => {
    setSearch("2026-08-01", "2026-08-08");
    const { result } = renderHook(() => useNights());
    expect(result.current).toBe(7);
  });

  it("handles month boundaries correctly", () => {
    setSearch("2026-01-30", "2026-02-02");
    const { result } = renderHook(() => useNights());
    expect(result.current).toBe(3);
  });

  it("reactively updates when searchParams changes", () => {
    setSearch("2026-06-15", "2026-06-18"); // 3 nights

    const { result } = renderHook(() => useNights());
    expect(result.current).toBe(3);

    setSearch("2026-06-15", "2026-06-22"); // 7 nights
    expect(result.current).toBe(7);
  });

  it("returns 0 again when searchParams is cleared", () => {
    setSearch("2026-06-15", "2026-06-18");
    const { result } = renderHook(() => useNights());
    expect(result.current).toBe(3);

    act(() => {
      useBookingStore.setState({ searchParams: null });
    });
    expect(result.current).toBe(0);
  });
});
