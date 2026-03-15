/**
 * Unit tests for api/bookingApi.ts
 *
 * Tests the fetch wrapper behaviour, all exported endpoint functions,
 * the isApiError type guard, and the bookingQueryKeys factory.
 *
 * MSW (Node) intercepts fetch — no real network calls are made.
 * Each describe group registers its own handlers so they are self-contained.
 */
import { describe, it, expect, beforeAll, afterEach, afterAll } from "vitest";
import { setupServer } from "msw/node";
import { http, HttpResponse } from "msw";
import {
  searchAvailability,
  getRoomDetails,
  getRates,
  getExtras,
  createBooking,
  getConfirmation,
  bookingQueryKeys,
  isApiError,
} from "./bookingApi";
import type {
  SearchAvailabilityRequest,
  GetRatesRequest,
  GetExtrasRequest,
  CreateBookingRequest,
} from "../types";

// ── MSW server ────────────────────────────────────────────────────────────────

const BASE = "http://localhost:3001/api/v1";

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterEach(() => server.resetHandlers());
afterAll(() => server.close());

// ── isApiError ────────────────────────────────────────────────────────────────

describe("isApiError", () => {
  it("returns true for a fully-formed ApiError object", () => {
    expect(
      isApiError({ code: "NOT_FOUND", status: 404, message: "Not found." })
    ).toBe(true);
  });

  it("returns true for an error with extra fields (e.g. fieldErrors)", () => {
    expect(
      isApiError({
        code: "VALIDATION_ERROR",
        status: 400,
        message: "Bad input.",
        fieldErrors: { checkIn: "Invalid." },
      })
    ).toBe(true);
  });

  it("returns false for null", () => {
    expect(isApiError(null)).toBe(false);
  });

  it("returns false for a string", () => {
    expect(isApiError("error")).toBe(false);
  });

  it("returns false for a native Error (missing code/status)", () => {
    expect(isApiError(new Error("boom"))).toBe(false);
  });

  it("returns false when code is missing", () => {
    expect(isApiError({ status: 404, message: "x" })).toBe(false);
  });

  it("returns false when status is missing", () => {
    expect(isApiError({ code: "NOT_FOUND", message: "x" })).toBe(false);
  });

  it("returns false when message is missing", () => {
    expect(isApiError({ code: "NOT_FOUND", status: 404 })).toBe(false);
  });

  it("returns false for undefined", () => {
    expect(isApiError(undefined)).toBe(false);
  });
});

// ── bookingQueryKeys ──────────────────────────────────────────────────────────

describe("bookingQueryKeys", () => {
  const availParams: SearchAvailabilityRequest = {
    checkIn: "2026-06-15",
    checkOut: "2026-06-18",
    rooms: [{ adults: 2, children: [] }],
  };

  const ratesParams: GetRatesRequest = {
    roomId: "room-001",
    checkIn: "2026-06-15",
    checkOut: "2026-06-18",
    rooms: [{ adults: 2, children: [] }],
  };

  const extrasParams: GetExtrasRequest = {
    checkIn: "2026-06-15",
    checkOut: "2026-06-18",
    rooms: [{ adults: 2, children: [] }],
    roomId: "room-001",
    rateId: "rate-001",
  };

  it("all returns ['booking']", () => {
    expect(bookingQueryKeys.all).toEqual(["booking"]);
  });

  it("availability key starts with 'booking', 'availability'", () => {
    const key = bookingQueryKeys.availability(availParams);
    expect(key[0]).toBe("booking");
    expect(key[1]).toBe("availability");
    expect(key[2]).toEqual(availParams);
  });

  it("roomDetail key contains roomId and locale", () => {
    const key = bookingQueryKeys.roomDetail("room-001", "en-GB");
    expect(key).toContain("room-001");
    expect(key).toContain("en-GB");
  });

  it("roomDetail key without locale has undefined slot", () => {
    const key = bookingQueryKeys.roomDetail("room-001");
    expect(key[2]).toBe("room-001");
    expect(key[3]).toBeUndefined();
  });

  it("rates key includes params object", () => {
    const key = bookingQueryKeys.rates(ratesParams);
    expect(key[1]).toBe("rates");
    expect(key[2]).toEqual(ratesParams);
  });

  it("extras key includes params object", () => {
    const key = bookingQueryKeys.extras(extrasParams);
    expect(key[1]).toBe("extras");
    expect(key[2]).toEqual(extrasParams);
  });

  it("confirmation key includes bookingRef", () => {
    const key = bookingQueryKeys.confirmation("BK-2026-001");
    expect(key).toContain("BK-2026-001");
  });

  it("two availability calls with same params produce identical keys", () => {
    expect(bookingQueryKeys.availability(availParams)).toEqual(
      bookingQueryKeys.availability({ ...availParams })
    );
  });
});

// ── searchAvailability ────────────────────────────────────────────────────────

describe("searchAvailability", () => {
  const params: SearchAvailabilityRequest = {
    checkIn: "2026-06-15",
    checkOut: "2026-06-18",
    rooms: [{ adults: 2, children: [] }],
  };

  it("returns unwrapped data on 200", async () => {
    const responseData = {
      rooms: [],
      hasAvailability: true,
      nearestAvailableCheckIn: null,
      currency: "EUR",
    };
    server.use(
      http.get(`${BASE}/availability`, () =>
        HttpResponse.json({
          data: responseData,
          meta: { requestId: "test-1", timestamp: "2026-01-01T00:00:00Z" },
        })
      )
    );

    const result = await searchAvailability(params);
    expect(result).toEqual(responseData);
  });

  it("serialises rooms as JSON in the query string", async () => {
    let receivedRooms: string | null = null;
    server.use(
      http.get(`${BASE}/availability`, ({ request }) => {
        const url = new URL(request.url);
        receivedRooms = url.searchParams.get("rooms");
        return HttpResponse.json({
          data: { rooms: [], hasAvailability: true, nearestAvailableCheckIn: null, currency: "EUR" },
          meta: { requestId: "t", timestamp: "2026-01-01T00:00:00Z" },
        });
      })
    );

    await searchAvailability(params);
    expect(JSON.parse(receivedRooms!)).toEqual(params.rooms);
  });

  it("throws the ApiError object from the error envelope on 400", async () => {
    const apiErr = {
      code: "VALIDATION_ERROR",
      message: "Check-in must be in the future.",
      status: 400,
    };
    server.use(
      http.get(`${BASE}/availability`, () =>
        HttpResponse.json({ error: apiErr }, { status: 400 })
      )
    );

    await expect(searchAvailability(params)).rejects.toEqual(apiErr);
  });

  it("throws a SERVER_ERROR ApiError when the error response is not JSON", async () => {
    server.use(
      http.get(`${BASE}/availability`, () =>
        new HttpResponse("Bad Gateway", { status: 502 })
      )
    );

    try {
      await searchAvailability(params);
      expect.fail("should have thrown");
    } catch (err) {
      expect(isApiError(err)).toBe(true);
      expect((err as { code: string }).code).toBe("SERVER_ERROR");
      expect((err as { status: number }).status).toBe(502);
    }
  });
});

// ── getRoomDetails ────────────────────────────────────────────────────────────

describe("getRoomDetails", () => {
  it("returns unwrapped data on 200", async () => {
    const roomData = { id: "room-001", name: "Deluxe Room" };
    server.use(
      http.get(`${BASE}/rooms/room-001`, () =>
        HttpResponse.json({
          data: roomData,
          meta: { requestId: "t", timestamp: "2026-01-01T00:00:00Z" },
        })
      )
    );

    const result = await getRoomDetails({ roomId: "room-001" });
    expect(result).toEqual(roomData);
  });

  it("URL-encodes special characters in roomId", async () => {
    let capturedPath = "";
    server.use(
      http.get(`${BASE}/rooms/:roomId`, ({ request }) => {
        capturedPath = new URL(request.url).pathname;
        return HttpResponse.json({
          data: {},
          meta: { requestId: "t", timestamp: "2026-01-01T00:00:00Z" },
        });
      })
    );

    await getRoomDetails({ roomId: "room/with spaces" });
    expect(capturedPath).toContain("room%2Fwith%20spaces");
  });

  it("throws ApiError on 404", async () => {
    server.use(
      http.get(`${BASE}/rooms/unknown-id`, () =>
        HttpResponse.json(
          { error: { code: "NOT_FOUND", message: "Room not found.", status: 404 } },
          { status: 404 }
        )
      )
    );

    await expect(getRoomDetails({ roomId: "unknown-id" })).rejects.toMatchObject({
      code: "NOT_FOUND",
      status: 404,
    });
  });
});

// ── getRates ──────────────────────────────────────────────────────────────────

describe("getRates", () => {
  const params: GetRatesRequest = {
    roomId: "room-001",
    checkIn: "2026-06-15",
    checkOut: "2026-06-18",
    rooms: [{ adults: 2, children: [] }],
  };

  it("returns rates and restrictionMessage on 200", async () => {
    const data = { rates: [], restrictionMessage: null };
    server.use(
      http.get(`${BASE}/rooms/room-001/rates`, () =>
        HttpResponse.json({
          data,
          meta: { requestId: "t", timestamp: "2026-01-01T00:00:00Z" },
        })
      )
    );

    const result = await getRates(params);
    expect(result).toEqual(data);
  });

  it("does not throw when rates array is empty (restriction scenario)", async () => {
    server.use(
      http.get(`${BASE}/rooms/room-001/rates`, () =>
        HttpResponse.json({
          data: {
            rates: [],
            restrictionMessage: "No rates available for these dates.",
          },
          meta: { requestId: "t", timestamp: "2026-01-01T00:00:00Z" },
        })
      )
    );

    const result = await getRates(params);
    expect(result.rates).toHaveLength(0);
    expect(result.restrictionMessage).toBeTruthy();
  });
});

// ── createBooking ─────────────────────────────────────────────────────────────

describe("createBooking", () => {
  it("sends a POST request with JSON body", async () => {
    let capturedMethod = "";
    let capturedBody: unknown = null;

    server.use(
      http.post(`${BASE}/bookings`, async ({ request }) => {
        capturedMethod = request.method;
        capturedBody = await request.json();
        return HttpResponse.json({
          data: { bookingRef: "BK-001" },
          meta: { requestId: "t", timestamp: "2026-01-01T00:00:00Z" },
        });
      })
    );

    const payload = { sessionId: "sess-1" } as unknown as CreateBookingRequest;
    await createBooking(payload);

    expect(capturedMethod).toBe("POST");
    expect(capturedBody).toEqual(payload);
  });

  it("returns the unwrapped confirmation data", async () => {
    const confirmationData = { bookingRef: "BK-2026-001", status: "CONFIRMED" };
    server.use(
      http.post(`${BASE}/bookings`, () =>
        HttpResponse.json({
          data: confirmationData,
          meta: { requestId: "t", timestamp: "2026-01-01T00:00:00Z" },
        })
      )
    );

    const result = await createBooking({} as CreateBookingRequest);
    expect(result).toEqual(confirmationData);
  });

  it("throws ApiError on booking conflict (DUPLICATE_BOOKING)", async () => {
    server.use(
      http.post(`${BASE}/bookings`, () =>
        HttpResponse.json(
          { error: { code: "DUPLICATE_BOOKING", message: "Already booked.", status: 409 } },
          { status: 409 }
        )
      )
    );

    await expect(createBooking({} as CreateBookingRequest)).rejects.toMatchObject({
      code: "DUPLICATE_BOOKING",
      status: 409,
    });
  });
});

// ── getConfirmation ───────────────────────────────────────────────────────────

describe("getConfirmation", () => {
  it("returns the confirmation data on 200", async () => {
    const data = { bookingRef: "BK-2026-001", status: "CONFIRMED" };
    server.use(
      http.get(`${BASE}/bookings/BK-2026-001`, () =>
        HttpResponse.json({
          data,
          meta: { requestId: "t", timestamp: "2026-01-01T00:00:00Z" },
        })
      )
    );

    const result = await getConfirmation({ bookingRef: "BK-2026-001" });
    expect(result).toEqual(data);
  });

  it("URL-encodes the bookingRef in the path", async () => {
    let capturedPath = "";
    server.use(
      http.get(`${BASE}/bookings/:ref`, ({ request }) => {
        capturedPath = new URL(request.url).pathname;
        return HttpResponse.json({
          data: {},
          meta: { requestId: "t", timestamp: "2026-01-01T00:00:00Z" },
        });
      })
    );

    await getConfirmation({ bookingRef: "BK/2026/001" });
    expect(capturedPath).toContain("BK%2F2026%2F001");
  });

  it("appends email query param when provided", async () => {
    let capturedEmail: string | null = null;
    server.use(
      http.get(`${BASE}/bookings/:ref`, ({ request }) => {
        capturedEmail = new URL(request.url).searchParams.get("email");
        return HttpResponse.json({
          data: {},
          meta: { requestId: "t", timestamp: "2026-01-01T00:00:00Z" },
        });
      })
    );

    await getConfirmation({ bookingRef: "BK-001", email: "ada@example.com" });
    expect(capturedEmail).toBe("ada@example.com");
  });
});
