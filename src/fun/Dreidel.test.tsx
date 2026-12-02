import React from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Dreidel from "./Dreidel";
import { Toast, useToast } from "./Toast";

function Harness() {
  const [toast, showToast] = useToast();
  return (
    <>
      <Dreidel showToast={showToast} />
      <Toast toast={toast} />
    </>
  );
}

function mockReducedMotion(reduce: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: reduce && query.includes("reduce"),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const spin = () => fireEvent.click(screen.getByRole("button", { name: "Spin the dreidel" }));

describe("Dreidel", () => {
  it("announces where it landed in a live region", () => {
    mockReducedMotion(true);
    vi.spyOn(Math, "random").mockReturnValue(0.3); // gimmel
    render(<Harness />);
    spin();
    const status = screen.getByRole("status");
    expect(status.textContent).toContain("ג");
    expect(status.textContent).toContain("Gimmel: take it all!");
  });

  it("spins for a moment first, ignoring taps meanwhile", () => {
    mockReducedMotion(false);
    vi.spyOn(Math, "random").mockReturnValue(0.6); // hei
    render(<Harness />);
    spin();
    spin();
    expect(screen.getByRole("status").textContent).toBe("");
    act(() => vi.advanceTimersByTime(2000));
    expect(screen.getByRole("status").textContent).toContain("Hei: take half");
  });
});
