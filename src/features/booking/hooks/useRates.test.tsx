/**
 * Integration tests for hooks/useRates.ts
 *
 * Uses MSW (Node) to intercept fetch and TanStack Query's renderHook pattern.
 * Registers ratesHandlers before roomHandlers to prevent the room wildcard
 * from swallowing /rates sub-resource requests (mirrors browser.ts ordering).
 *
 * MSW handler scenarios:
 *   happy path         — valid roomId → 3 rates, restrictionMessage: null
 *   restriction        — promoCode === "NORATE" → empty rates + restrictionMessage (200, not error)
 *   not found          — unknown roomId → 404 NOT_FOUND (ApiError)
 *   price scaling      — 1-night vs 3-night: pricePerNight stays constant, totalPrice scales
 */
import React from "react";
import { describe, it, expect, beforeAll, afterEach, afterAll } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { setupServer } from "msw/node";
import { ratesHandlers } from "../../../mocks/handlers/rates";
import { roomHandlers } from "../../../mocks/handlers/rooms";
import { useRates } from "./useRates";
import type { GetRatesRequest } from "../types";

// ── MSW server ────────────────────────────────────────────────────────────────
// ratesHandlers must be registered before roomHandlers — same reason as browser.ts

const server = setupServer(...ratesHandlers, ...roomHandlers);

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

// ── QueryClient wrapper ───────────────────────────────────────────────────────

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        staleTime: 0,
        gcTime: 0,
        refetchOnWindowFocus: false,
      },
    },
  });
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return React.createElement(
      QueryClientProvider,
      { client: queryClient },
      children
    );
  };
}

// ── Fixtures ──────────────────────────────────────────────────────────────────
// "room-king-001" is the first entry in mockRatesByRoom (from rates fixture)

const validParams: GetRatesRequest = {
  roomId: "room-king-001",
  checkIn: "2026-06-15",
  checkOut: "2026-06-18",
  rooms: [{ adults: 2, children: [] }],
};

// ── Tests ─────────────────────────────────────────────────────────────────────

describe("useRates", () => {
  it("is disabled when params is null", () => {
    const { result } = renderHook(() => useRates(null), {
      wrapper: createWrapper(),
    });

    expect(result.current.isLoading).toBe(false);
    expect(result.current.isFetching).toBe(false);
    expect(result.current.data).toBeUndefined();
  });

  it("returns rates array and null restrictionMessage on happy path", async () => {
    const { result } = renderHook(() => useRates(validParams), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(Array.isArray(result.current.data?.rates)).toBe(true);
    expect(result.current.data?.rates.length).toBeGreaterThan(0);
    expect(result.current.data?.restrictionMessage).toBeNull();
  });

  it("returns 3 rates for a known room (flex / advance / non-refundable)", async () => {
    const { result } = renderHook(() => useRates(validParams), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.rates).toHaveLength(3);
  });

  it("each rate has a cancellationPolicy with a policyType", async () => {
    const { result } = renderHook(() => useRates(validParams), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const policyTypes = result.current.data!.rates.map(
      (r) => r.cancellationPolicy.policyType
    );
    // The fixture must contain FREE_CANCELLATION, PARTIAL_REFUND, NON_REFUNDABLE
    expect(policyTypes).toContain("FREE_CANCELLATION");
    expect(policyTypes).toContain("NON_REFUNDABLE");
  });

  it("returns empty rates + restrictionMessage for promoCode NORATE (not an error)", async () => {
    const noRateParams: GetRatesRequest = {
      ...validParams,
      promoCode: "NORATE",
    };

    const { result } = renderHook(() => useRates(noRateParams), {
      wrapper: createWrapper(),
    });

    // Must resolve as SUCCESS (200) — not an error
    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.rates).toHaveLength(0);
    expect(result.current.data?.restrictionMessage).toBeTruthy();
    expect(result.current.isError).toBe(false);
  });

  it("sets isError with NOT_FOUND for an unknown roomId", async () => {
    const badParams: GetRatesRequest = {
      ...validParams,
      roomId: "room-unknown-999",
    };

    const { result } = renderHook(() => useRates(badParams), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isError).toBe(true));

    const err = result.current.error as { code: string; status: number };
    expect(err.code).toBe("NOT_FOUND");
    expect(err.status).toBe(404);
  });

  it("scales totalPrice to requested nights", async () => {
    const oneNight: GetRatesRequest = {
      ...validParams,
      checkIn: "2026-06-15",
      checkOut: "2026-06-16",
    };
    const threeNights: GetRatesRequest = {
      ...validParams,
      checkIn: "2026-06-15",
      checkOut: "2026-06-18",
    };

    const hookOne = renderHook(() => useRates(oneNight), {
      wrapper: createWrapper(),
    });
    const hookThree = renderHook(() => useRates(threeNights), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(hookOne.result.current.isSuccess).toBe(true));
    await waitFor(() => expect(hookThree.result.current.isSuccess).toBe(true));

    const totalOne   = hookOne.result.current.data!.rates[0].totalPrice;
    const totalThree = hookThree.result.current.data!.rates[0].totalPrice;

    // 3-night total ≈ 3× 1-night total (fixture scales linearly)
    expect(Math.round(totalThree / totalOne)).toBe(3);

    hookOne.unmount();
    hookThree.unmount();
  });

  it("transitions from pending → success", async () => {
    const { result } = renderHook(() => useRates(validParams), {
      wrapper: createWrapper(),
    });

    expect(result.current.isPending).toBe(true);

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.isPending).toBe(false);
  });
});
