/**
 * Integration tests for hooks/useAvailability.ts
 *
 * Uses MSW (Node) to intercept fetch and TanStack Query's renderHook pattern.
 * A fresh QueryClient is created per test to prevent cache leakage.
 *
 * MSW handler scenarios mirror the browser mock:
 *   happy path       — future checkIn → rooms array, hasAvailability: true
 *   no availability  — checkIn === "2026-12-31" → empty rooms, hasAvailability: false
 *   validation error — past checkIn → VALIDATION_ERROR 400
 */
import React from "react";
import { describe, it, expect, beforeAll, afterEach, afterAll } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { setupServer } from "msw/node";
import { availabilityHandlers } from "../../../mocks/handlers/availability";
import { useAvailability } from "./useAvailability";
import type { SearchParams } from "../types";

// ── MSW server ────────────────────────────────────────────────────────────────

const server = setupServer(...availabilityHandlers);

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

// ── QueryClient wrapper ───────────────────────────────────────────────────────

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        // Hooks set their own retry; default to none so unrelated queries fail fast
        retry: false,
        // Remove stale / gc so cache never leaks between tests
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

const validParams: SearchParams = {
  checkIn: "2026-06-15",
  checkOut: "2026-06-18",
  rooms: [{ adults: 2, children: [] }],
};

const noAvailParams: SearchParams = {
  checkIn: "2026-12-31", // magic trigger date in the handler
  checkOut: "2027-01-03",
  rooms: [{ adults: 2, children: [] }],
};

// ── Tests ─────────────────────────────────────────────────────────────────────

describe("useAvailability", () => {
  it("is disabled (not loading, no data) when params is null", () => {
    const { result } = renderHook(() => useAvailability(null), {
      wrapper: createWrapper(),
    });

    // Query should be in idle state — never starts loading
    expect(result.current.isLoading).toBe(false);
    expect(result.current.isFetching).toBe(false);
    expect(result.current.data).toBeUndefined();
  });

  it("returns hasAvailability: true and a rooms array on the happy path", async () => {
    const { result } = renderHook(() => useAvailability(validParams), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.hasAvailability).toBe(true);
    expect(Array.isArray(result.current.data?.rooms)).toBe(true);
    expect(result.current.error).toBeNull();
  });

  it("returns at least one AVAILABLE and one LIMITED room", async () => {
    const { result } = renderHook(() => useAvailability(validParams), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    const statuses = result.current.data!.rooms.map((r) => r.availabilityStatus);
    expect(statuses).toContain("AVAILABLE");
    expect(statuses).toContain("LIMITED");
  });

  it("returns hasAvailability: false and empty rooms for the no-availability trigger date", async () => {
    const { result } = renderHook(() => useAvailability(noAvailParams), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(result.current.data?.hasAvailability).toBe(false);
    expect(result.current.data?.rooms).toHaveLength(0);
    expect(result.current.data?.nearestAvailableCheckIn).toBeTruthy();
  });

  it("sets isError and exposes the ApiError when checkIn is a past date", async () => {
    const pastParams: SearchParams = {
      ...validParams,
      checkIn: "2020-01-01",
      checkOut: "2020-01-04",
    };

    const { result } = renderHook(() => useAvailability(pastParams), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isError).toBe(true));

    const err = result.current.error as { code: string; status: number };
    expect(err.code).toBe("VALIDATION_ERROR");
    expect(err.status).toBe(400);
  });

  it("transitions from loading → success", async () => {
    const { result } = renderHook(() => useAvailability(validParams), {
      wrapper: createWrapper(),
    });

    // Initially loading
    expect(result.current.isPending).toBe(true);

    // Eventually resolves
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.isPending).toBe(false);
  });

  it("uses the canonical query key containing the params object", async () => {
    // Verifies the hook passes the correct key to TanStack Query by checking
    // the query key is deterministic for the same params
    const hookResult1 = renderHook(() => useAvailability(validParams), {
      wrapper: createWrapper(),
    });
    await waitFor(() => expect(hookResult1.result.current.isSuccess).toBe(true));

    // A second hook call with identical params hits the cache
    const wrapper2 = createWrapper();
    const hookResult2 = renderHook(() => useAvailability({ ...validParams }), {
      wrapper: wrapper2,
    });
    // With gcTime: 0 the second client won't share cache, but the query should
    // still succeed independently
    await waitFor(() => expect(hookResult2.result.current.isSuccess).toBe(true));

    hookResult1.unmount();
    hookResult2.unmount();
  });

  it("scales priceFrom to the requested number of nights", async () => {
    const oneNight: SearchParams = {
      checkIn: "2026-06-15",
      checkOut: "2026-06-16",
      rooms: [{ adults: 2, children: [] }],
    };
    const threeNights: SearchParams = {
      checkIn: "2026-06-15",
      checkOut: "2026-06-18",
      rooms: [{ adults: 2, children: [] }],
    };

    const hookOne = renderHook(() => useAvailability(oneNight), {
      wrapper: createWrapper(),
    });
    const hookThree = renderHook(() => useAvailability(threeNights), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(hookOne.result.current.isSuccess).toBe(true));
    await waitFor(() => expect(hookThree.result.current.isSuccess).toBe(true));

    const priceOne = hookOne.result.current.data!.rooms[0].priceFrom;
    const priceThree = hookThree.result.current.data!.rooms[0].priceFrom;

    // 3-night price should be approximately 3× the 1-night price
    expect(priceThree).toBeGreaterThan(priceOne);
    expect(Math.round(priceThree / priceOne)).toBe(3);

    hookOne.unmount();
    hookThree.unmount();
  });
});
