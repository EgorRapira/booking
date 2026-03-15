/**
 * MSW browser service worker setup.
 *
 * Imports all handlers and creates the worker singleton.
 * Activated in src/main.tsx when VITE_USE_MOCKS === "true".
 *
 * Handler registration order matters for overlapping path patterns:
 *   rooms/:roomId/rates  must be registered BEFORE  rooms/:roomId
 * MSW v2 matches handlers top-to-bottom, so more-specific paths first.
 *
 * Usage:
 *   const { worker } = await import("./mocks/browser");
 *   await worker.start({ onUnhandledRequest: "bypass" });
 */
import { setupWorker } from "msw/browser";

import { availabilityHandlers } from "./handlers/availability";
import { ratesHandlers }        from "./handlers/rates";       // before roomHandlers
import { roomHandlers }         from "./handlers/rooms";
import { extrasHandlers }       from "./handlers/extras";
import { bookingsHandlers }     from "./handlers/bookings";
import { confirmationHandlers } from "./handlers/confirmation";

export const worker = setupWorker(
  ...availabilityHandlers,
  ...ratesHandlers,        // /rooms/:id/rates — must precede /rooms/:id
  ...roomHandlers,         // /rooms/:id
  ...extrasHandlers,
  ...bookingsHandlers,
  ...confirmationHandlers,
);
