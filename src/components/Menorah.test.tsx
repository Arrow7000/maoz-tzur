import React from "react";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Light, lightingOrder, lightingTimes, Menorah } from "./Menorah";
import { holoStyle } from "./HoloCard/HoloCard";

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
    [1, [7, "shamash"]],
    [2, [6, 7, "shamash"]],
    [3, [5, 6, 7, "shamash"]],
    [8, [0, 1, 2, 3, 4, 5, 6, 7, "shamash"]],
  ] as [number, Light[]][])(
    "night %i: the newest (leftmost) candle rightwards, then the shamash",
    (night, expected) => {
      expect(lightingOrder(night)).toEqual(expected);
    }
  );

  it("lights the N rightmost candles on every night, shamash last", () => {
    for (let night = 1; night <= 8; night++) {
      const order = lightingOrder(night);
      const candles = order.slice(0, -1);
      expect(order[order.length - 1]).toBe("shamash");
      expect(candles).toHaveLength(night);
      expect(candles[candles.length - 1]).toBe(7);
      candles.forEach((c, i) => expect(c).toBe(8 - night + i));
    }
  });

  it("pauses noticeably longer before the shamash than between candles", () => {
    for (let night = 1; night <= 8; night++) {
      const times = lightingTimes(night);
      const gaps = times.slice(1).map((t, i) => t - times[i]);
      const shamashGap = times[times.length - 1] - times[times.length - 2];
      const candleGaps = gaps.slice(0, -1);
      expect(shamashGap).toBeGreaterThanOrEqual(700);
      expect(shamashGap).toBeLessThanOrEqual(900);
      candleGaps.forEach((g) => expect(g).toBeLessThan(shamashGap));
    }
    expect(lightingTimes(null)).toEqual([]);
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
    "night %i lights each candle left to right, then the shamash",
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

  it("calls onAllLit only after the shamash, the last light, is lit", () => {
    vi.useFakeTimers();
    const onAllLit = vi.fn();
    const { container } = render(
      <Menorah night={8} nusach="ashkenaz" onAllLit={onAllLit} />
    );
    const times = lightingTimes(8);
    act(() => {
      vi.advanceTimersByTime(times[times.length - 2] + 10);
    });
    // Every candle is lit, but not yet the shamash
    expect(litLights(container)).not.toContain("shamash");
    expect(litLights(container)).toHaveLength(8);
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(onAllLit).not.toHaveBeenCalled();
    expect(litLights(container)).toContain("shamash");
    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(onAllLit).toHaveBeenCalledTimes(1);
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

describe("holoStyle", () => {
  it("is cosmos unless asked for another", () => {
    expect(holoStyle("", null)).toBe("cosmos");
    expect(holoStyle("?holo=nope", null)).toBe("cosmos");
  });

  it("takes the query parameter first, then what was chosen this session", () => {
    expect(holoStyle("?holo=gold", "radiant")).toBe("gold");
    expect(holoStyle("?x=1", "altart")).toBe("altart");
  });
});

describe("Menorah's card", () => {
  it("tilts towards the pointer, and not at all under reduced motion", () => {
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) =>
      setTimeout(() => cb(performance.now()), 16)
    );
    vi.useFakeTimers();
    mockReducedMotion(false);
    const { container, getByTestId } = render(<Menorah night={2} nusach="ashkenaz" />);
    const stage = container.firstElementChild as HTMLElement;
    const card = getByTestId("holo-card");
    stage.getBoundingClientRect = () => new DOMRect(0, 0, 200, 200);
    // (jsdom has no PointerEvent: a finger, as far as the card can tell)
    const pointer = (type: string) =>
      fireEvent(stage, new MouseEvent(type, { bubbles: true, clientX: 200, clientY: 100 }));
    pointer("pointerdown");
    act(() => {
      vi.advanceTimersByTime(1500);
    });
    // The right edge comes up towards you, and the light falls on the right
    expect(card.style.transform).toMatch(/rotateY\(-14/);
    expect(card.style.getPropertyValue("--pointer-x")).toBe("100.00%");
    expect(card.style.getPropertyValue("--card-opacity")).toBe("1.000");
    pointer("pointerup");
    act(() => {
      vi.advanceTimersByTime(4000);
    });
    expect(card.style.transform).toBe("");
    expect(card.style.getPropertyValue("--card-opacity")).toBe("0.000");
    cleanup();

    mockReducedMotion(true);
    const reduced = render(<Menorah night={2} nusach="ashkenaz" />);
    const still = reduced.container.firstElementChild as HTMLElement;
    fireEvent(still, new MouseEvent("pointerdown", { bubbles: true, clientX: 200, clientY: 100 }));
    act(() => {
      vi.advanceTimersByTime(1500);
    });
    expect(reduced.getByTestId("holo-card").style.transform).toBe("");
  });

  it("sways once on its own soon after it appears, then settles", () => {
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) =>
      setTimeout(() => cb(performance.now()), 16)
    );
    vi.useFakeTimers();
    mockReducedMotion(false);
    const { getByTestId } = render(<Menorah night={2} nusach="ashkenaz" />);
    const card = getByTestId("holo-card");
    act(() => {
      vi.advanceTimersByTime(1500);
    });
    expect(card.style.transform).toMatch(/rotate/);
    act(() => {
      vi.advanceTimersByTime(6000);
    });
    expect(card.style.transform).toBe("");
  });
});
