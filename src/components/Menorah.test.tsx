import React from "react";
import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Light, lightingOrder, Menorah } from "./Menorah";

/** The lights that are lit, as their `data-light` values */
function litLights(container: HTMLElement): string[] {
  return [...container.querySelectorAll('[data-lit="true"]')].map(
    (el) => el.getAttribute("data-light")!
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

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("lightingOrder", () => {
  // Positions are 0 (leftmost) to 7 (rightmost)
  it.each([
    [1, ["shamash", 7]],
    [2, ["shamash", 6, 7]],
    [3, ["shamash", 5, 6, 7]],
    [8, ["shamash", 0, 1, 2, 3, 4, 5, 6, 7]],
  ] as [number, Light[]][])(
    "night %i: shamash, then the newest (leftmost) candle rightwards",
    (night, expected) => {
      expect(lightingOrder(night)).toEqual(expected);
    }
  );

  it("lights the N rightmost candles on every night", () => {
    for (let night = 1; night <= 8; night++) {
      const [first, ...candles] = lightingOrder(night);
      expect(first).toBe("shamash");
      expect(candles).toHaveLength(night);
      expect(candles[candles.length - 1]).toBe(7);
      candles.forEach((c, i) => expect(c).toBe(8 - night + i));
    }
  });

  it("lights nothing when it isn't a night of Chanukah", () => {
    expect(lightingOrder(null)).toEqual([]);
    expect(lightingOrder(0)).toEqual([]);
    expect(lightingOrder(9)).toEqual([]);
  });
});

describe("Menorah", () => {
  beforeEach(() => mockReducedMotion(false));

  it.each([1, 4, 8])(
    "night %i lights the shamash, then each candle left to right",
    (night) => {
      vi.useFakeTimers();
      const { container } = render(<Menorah night={night} nusach="ashkenaz" />);
      expect(litLights(container)).toEqual([]);

      // Record each new light as it comes on
      const seen: string[] = [];
      for (let ms = 0; ms < 5000; ms += 50) {
        act(() => {
          vi.advanceTimersByTime(50);
        });
        for (const light of litLights(container)) {
          if (!seen.includes(light)) seen.push(light);
        }
      }

      expect(seen).toEqual(lightingOrder(night).map(String));
      // Candles not used tonight stay unlit, with no flame
      expect(container.querySelectorAll('[data-lit="false"]')).toHaveLength(
        8 - night
      );
      expect(container.querySelectorAll(".flame")).toHaveLength(night + 1);
    }
  );

  it("shows everything lit at once under reduced motion", () => {
    mockReducedMotion(true);
    const { container } = render(<Menorah night={3} nusach="ashkenaz" />);
    expect(litLights(container)).toEqual(["5", "6", "7", "shamash"]);
  });

  it("shows unlit candles when no candles are lit tonight", () => {
    const { container } = render(<Menorah night={null} nusach="ashkenaz" />);
    expect(container.querySelectorAll('[data-lit="false"]')).toHaveLength(9);
    expect(container.querySelector(".flame")).toBeNull();
  });

  it("has straight branches for Chabad and curved ones otherwise", () => {
    const { container, rerender } = render(
      <Menorah night={1} nusach="chabad" />
    );
    expect(container.querySelector("svg")?.dataset.arms).toBe("straight");
    rerender(<Menorah night={1} nusach="sefardi" />);
    expect(container.querySelector("svg")?.dataset.arms).toBe("curved");
  });
});
