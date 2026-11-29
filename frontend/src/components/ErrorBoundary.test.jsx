import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import ErrorBoundary from "./ErrorBoundary";

function Boom() {
  throw new Error("Simulated render crash");
}

describe("ErrorBoundary component", () => {
  it("renders children when there is no error", () => {
    render(
      <ErrorBoundary>
        <div>Healthy UI</div>
      </ErrorBoundary>
    );
    expect(screen.getByText("Healthy UI")).toBeInTheDocument();
  });

  it("catches render errors and displays fallback recovery UI", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>
    );
    expect(screen.getByText(/Something went wrong/i)).toBeInTheDocument();
    expect(screen.getByText(/Simulated render crash/i)).toBeInTheDocument();
    spy.mockRestore();
  });
});
