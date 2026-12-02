import "@testing-library/jest-dom";
import { useEffect, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { act, renderHook, screen, waitFor } from "@testing-library/react";
import { useQuery } from "@tanstack/react-query";
import { renderWithProviders } from "../test/renderWithProviders";
import { ErrorProvider, useError, useErrorDispatch } from "./error.context";
import { ErrorDisplay } from "../components/Errors/ErrorDisplay";

const MESSAGE = "No se pudo cargar la información.";

/**
 * A consumer that reports a failed read the way the screens do: an effect on
 * the read's error and the dispatch. It stops dispatching after a few rounds, so
 * a provider whose dispatch keeps changing fails this spec instead of hanging it.
 */
const MAX_DISPATCHES = 5;
let dispatches = 0;

function FailingScreen() {
  const errorDispatch = useErrorDispatch();
  const errors = useError();
  const { error } = useQuery({
    queryKey: ["error-context-spec"],
    queryFn: () => Promise.reject(new Error("Request failed with status code 500")),
  });

  useEffect(() => {
    if (error && dispatches < MAX_DISPATCHES) {
      dispatches += 1;
      errorDispatch(MESSAGE);
    }
  }, [error, errorDispatch]);

  return (
    <ul aria-label="Errores">
      {errors?.map(({ id, message }) => <li key={id}>{message}</li>)}
    </ul>
  );
}

describe("ErrorProvider", () => {
  it("a failed read reported from an effect on the dispatch is reported once, and does not loop", async () => {
    dispatches = 0;
    renderWithProviders(<FailingScreen />);

    expect(await screen.findByText(MESSAGE)).toBeInTheDocument();
    // Long enough for a dispatch that changes on every render to have gone round again.
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(dispatches).toBe(1);
    await waitFor(() => expect(screen.getAllByRole("listitem")).toHaveLength(1));
  });

  it("leaves no removal pending once it unmounts", () => {
    vi.useFakeTimers();
    try {
      const { result, unmount } = renderHook(() => useErrorDispatch(), {
        wrapper: ({ children }: { children: ReactNode }) => <ErrorProvider>{children}</ErrorProvider>,
      });
      act(() => {
        result.current(MESSAGE);
      });
      expect(vi.getTimerCount()).toBe(1);

      unmount();

      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });

  it("UI-SUP-040 keeps a persistent message past the auto-hide time, until it is dismissed", () => {
    vi.useFakeTimers();
    try {
      const { result } = renderHook(() => useErrorDispatch(), {
        wrapper: ({ children }: { children: ReactNode }) => (
          <ErrorProvider>
            {children}
            <ErrorDisplay />
          </ErrorProvider>
        ),
      });
      act(() => {
        result.current("TEST-PERSISTENT", { persistent: true });
        result.current("TEST-TRANSIENT");
      });

      act(() => {
        vi.advanceTimersByTime(10_000);
      });

      expect(screen.queryByText("TEST-TRANSIENT")).not.toBeInTheDocument();
      const warning = screen.getByText("TEST-PERSISTENT").closest('[role="alert"]') as HTMLElement;
      expect(warning).toHaveClass("MuiAlert-standardWarning");
      act(() => {
        screen.getByRole("button", { name: "Cerrar" }).click();
      });
      expect(screen.queryByText("TEST-PERSISTENT")).not.toBeInTheDocument();
    } finally {
      vi.useRealTimers();
    }
  });
});
