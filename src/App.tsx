/**
 * App — top-level application shell.
 *
 * Provides:
 * - QueryClientProvider  (TanStack Query v5 with project-aligned defaults)
 * - BrowserRouter        (React Router v6 — history-mode URLs)
 * - GlobalErrorBoundary  (catches unhandled render errors; shows a recovery UI)
 *
 * Per-query stale/gc times live in constants/queryConfig.ts; this client sets
 * sensible global defaults that each hook can override via its own options.
 *
 * Architecture ref: /docs/Architecture.md § 3.3
 */
import {
  Component,
  type FC,
  type ReactNode,
  type ErrorInfo,
} from "react";
import { BrowserRouter }      from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import BookingWidget from "./features/booking/BookingWidget";

// ─── TanStack Query client ────────────────────────────────────────────────────

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Sensible global defaults; individual hooks tighten these via queryConfig.ts
      staleTime:            2 * 60 * 1_000,  // 2 min
      gcTime:               5 * 60 * 1_000,  // 5 min
      retry:                1,
      refetchOnWindowFocus: false,           // each query opts in via REFETCH_ON_FOCUS
    },
    mutations: {
      retry: 0, // mutations are not idempotent by default — never auto-retry
    },
  },
});

// ─── Global error boundary ────────────────────────────────────────────────────

interface ErrorBoundaryState {
  hasError: boolean;
  error:    Error | null;
}

class GlobalErrorBoundary extends Component<
  { children: ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // Forward to any error-tracking service wired up in production
    if (import.meta.env.DEV) {
      console.error("[BookingEngine] Unhandled render error:", error, info);
    }
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          style={{
            display:        "flex",
            flexDirection:  "column",
            alignItems:     "center",
            justifyContent: "center",
            minHeight:      "100dvh",
            padding:        "2rem",
            textAlign:      "center",
            fontFamily:     "system-ui, sans-serif",
            gap:            "1rem",
          }}
        >
          <h1 style={{ fontSize: "1.5rem", fontWeight: 700, margin: 0 }}>
            Something went wrong
          </h1>
          <p style={{ color: "#6b7280", margin: 0 }}>
            An unexpected error occurred. Please refresh the page to try again.
          </p>
          {import.meta.env.DEV && this.state.error && (
            <pre
              style={{
                fontSize:        "0.75rem",
                color:           "#ef4444",
                background:      "#fef2f2",
                padding:         "1rem",
                borderRadius:    "0.5rem",
                maxWidth:        "600px",
                width:           "100%",
                overflowX:       "auto",
                textAlign:       "left",
                whiteSpace:      "pre-wrap",
              }}
            >
              {this.state.error.message}
              {"\n\n"}
              {this.state.error.stack}
            </pre>
          )}
          <button
            type="button"
            onClick={this.handleReset}
            style={{
              padding:       "0.625rem 1.5rem",
              background:    "#2563eb",
              color:         "#ffffff",
              border:        "none",
              borderRadius:  "0.5rem",
              fontSize:      "0.9375rem",
              fontWeight:    600,
              cursor:        "pointer",
            }}
          >
            Try again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

// ─── App ──────────────────────────────────────────────────────────────────────

const App: FC = () => (
  <GlobalErrorBoundary>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <BookingWidget
          hotelId={import.meta.env.VITE_HOTEL_ID ?? "hotel-grand-001"}
          locale={import.meta.env.VITE_LOCALE ?? "en-GB"}
          currency={import.meta.env.VITE_CURRENCY ?? "EUR"}
        />
      </BrowserRouter>
    </QueryClientProvider>
  </GlobalErrorBoundary>
);

export default App;
