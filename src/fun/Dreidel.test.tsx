import React from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Dreidel from "./Dreidel";
import { Toast, useToast } from "./Toast";

const dreidel3d = vi.hoisted(() => ({
  spin: vi.fn(),
  show: vi.fn(),
  hover: vi.fn(),
  dispose: vi.fn(),
}));
const createDreidel3D = vi.hoisted(() => vi.fn());
vi.mock("./dreidel3d", () => ({ createDreidel3D }));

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

/** The footer comes into view, in a browser that can do WebGL 2 */
function mockWebGLInView() {
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(private callback: IntersectionObserverCallback) {}
      observe(el: Element) {
        this.callback([{ isIntersecting: true, target: el } as IntersectionObserverEntry], this as never);
      }
      disconnect() {}
    }
  );
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue({} as never);
  createDreidel3D.mockResolvedValue(dreidel3d);
}

beforeEach(() => {
  vi.useFakeTimers();
  createDreidel3D.mockReset();
  Object.values(dreidel3d).forEach((f) => f.mockReset());
});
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

  it("doesn't load the 3D dreidel until it's near the screen", () => {
    mockReducedMotion(false);
    render(<Harness />);
    expect(createDreidel3D).not.toHaveBeenCalled();
  });

  it("spins the 3D dreidel to the result and announces it as it comes to rest", async () => {
    mockReducedMotion(false);
    mockWebGLInView();
    vi.spyOn(Math, "random").mockReturnValue(0.9); // shin
    render(<Harness />);
    await act(async () => {
      await vi.dynamicImportSettled();
    });
    expect(createDreidel3D).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Spin the dreidel" }).className).toContain("Dreidel--3d");
    spin();
    expect(dreidel3d.spin).toHaveBeenCalledWith("shin", expect.any(Number));
    const duration = dreidel3d.spin.mock.calls[0][1];
    act(() => vi.advanceTimersByTime(duration - 50));
    expect(screen.getByRole("status").textContent).toBe("");
    act(() => vi.advanceTimersByTime(50));
    expect(screen.getByRole("status").textContent).toContain("Shin: put one in");
  });

  it("just turns the 3D dreidel to the result with reduced motion", async () => {
    mockReducedMotion(true);
    mockWebGLInView();
    vi.spyOn(Math, "random").mockReturnValue(0); // nun
    render(<Harness />);
    await act(async () => {
      await vi.dynamicImportSettled();
    });
    spin();
    expect(dreidel3d.spin).not.toHaveBeenCalled();
    expect(dreidel3d.show).toHaveBeenCalledWith("nun");
    expect(screen.getByRole("status").textContent).toContain("Nun: nothing");
  });

  it("lets go of the 3D dreidel when it goes", async () => {
    mockReducedMotion(false);
    mockWebGLInView();
    const { unmount } = render(<Harness />);
    await act(async () => {
      await vi.dynamicImportSettled();
    });
    unmount();
    expect(dreidel3d.dispose).toHaveBeenCalled();
  });
});
