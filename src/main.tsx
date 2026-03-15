/**
 * Application entry point.
 *
 * Mock activation:
 *   Set VITE_USE_MOCKS=true in .env.development to intercept all API calls
 *   with MSW. The worker.start() call resolves before React renders so that
 *   no component ever fires a real network request during mocked development.
 *
 *   onUnhandledRequest: "bypass" lets non-API requests (fonts, images, HMR)
 *   pass through without MSW printing warnings.
 *
 * BookingWidget will be mounted here in Phase 7.
 */
import React from "react";
import ReactDOM from "react-dom/client";
import "./styles/_tokens.scss";
import App from "./App";

async function enableMocking(): Promise<void> {
  if (import.meta.env.VITE_USE_MOCKS !== "true") return;

  const { worker } = await import("./mocks/browser");

  await worker.start({
    onUnhandledRequest: "bypass",
    serviceWorker: {
      url: "/mockServiceWorker.js",
    },
  });
}

enableMocking().then(() => {
  const root = document.getElementById("root");
  if (!root) throw new Error("Root element #root not found in index.html");

  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
});
