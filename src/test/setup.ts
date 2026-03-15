/**
 * Vitest global setup — runs before every test file.
 *
 * 1. @testing-library/jest-dom — extends expect() with DOM matchers:
 *      toBeInTheDocument(), toHaveTextContent(), toBeDisabled(), …
 *
 * 2. window.matchMedia stub — jsdom does not implement matchMedia.
 *    Components that call window.matchMedia (e.g. responsive hooks) will
 *    receive a non-matching stub so they render their default (mobile) branch.
 *
 * 3. ResizeObserver stub — jsdom does not implement ResizeObserver.
 *    Components that observe element size (e.g. overflow menus) get a no-op.
 */
// jest-dom/vitest uses vitest's own expect.extend() — not the global Jest one
import "@testing-library/jest-dom/vitest";

// ── matchMedia stub ────────────────────────────────────────────────────────────

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string): MediaQueryList => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},       // deprecated but still called by some libs
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }),
});

// ── ResizeObserver stub ────────────────────────────────────────────────────────

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}

Object.defineProperty(window, "ResizeObserver", {
  writable: true,
  value: ResizeObserverStub,
});
