import React from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MaozTzur } from "./MaozTzur";

// Tests run with TZ=UTC (see vite.config.ts)
const setToday = (iso: string) => vi.setSystemTime(new Date(iso));

const london = { latitude: 51.5, longitude: -0.12 };

function mockGeolocation(
  outcome: { coords: typeof london } | { errorCode: number }
) {
  const getCurrentPosition = vi.fn((success, failure, _options) => {
    if ("coords" in outcome) success({ coords: outcome.coords });
    else
      failure({
        code: outcome.errorCode,
        PERMISSION_DENIED: 1,
        POSITION_UNAVAILABLE: 2,
        TIMEOUT: 3,
      });
  });
  Object.defineProperty(navigator, "geolocation", {
    value: { getCurrentPosition },
    configurable: true,
  });
  return getCurrentPosition;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  localStorage.clear();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("without a location", () => {
  it("counts down to Chanukah", () => {
    setToday("2026-12-02T12:00:00Z");
    render(<MaozTzur />);
    screen.getByText(/It is 2 days until the first night of Chanukah/);
  });

  it("shows tonight's candle count and the location button", () => {
    setToday("2026-12-06T12:00:00Z");
    const { container } = render(<MaozTzur />);
    screen.getByText(/Tonight one lights 3 candles/);
    screen.getByRole("button", { name: /Use your location/ });
    expect(container.querySelector("svg")).not.toBeNull();
  });

  it("says to light before Shabbat on Friday", () => {
    setToday("2026-12-04T12:00:00Z");
    render(<MaozTzur />);
    screen.getByText(/Tonight one lights 1 candle\b/);
    screen.getByText(/light them before the Shabbat candles/);
  });

  it("says to light after Shabbat on Saturday night", () => {
    setToday("2026-12-05T12:00:00Z");
    render(<MaozTzur />);
    screen.getByText(/light them after Shabbat ends/);
  });

  it("shows the 8th day message", () => {
    setToday("2026-12-12T12:00:00Z");
    render(<MaozTzur />);
    screen.getByText(/8th day of Chanukah/);
    expect(screen.queryByRole("button", { name: /Use your location/ })).toBeNull();
  });
});

describe("with a location", () => {
  it.each([
    ["2026-12-06T12:00:00Z", "In your location one lights at 4:26 PM tonight"],
    ["2026-12-04T12:00:00Z", "Shabbat candles in your location are at 3:35 PM"],
    ["2026-12-05T12:00:00Z", "Shabbat ends in your location at 4:50 PM"],
  ])("on %s shows the lighting time", async (today, text) => {
    setToday(today);
    const getCurrentPosition = mockGeolocation({ coords: london });
    render(<MaozTzur />);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Use your location/ }));
    });

    screen.getByText(text);
    expect(getCurrentPosition.mock.calls[0][2]).toMatchObject({
      enableHighAccuracy: false,
    });
  });

  it("explains when permission is denied", async () => {
    setToday("2026-12-06T12:00:00Z");
    mockGeolocation({ errorCode: 1 });
    render(<MaozTzur />);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /Use your location/ }));
    });

    screen.getByText(/Location access wasn't granted/);
    screen.getByText(/Tonight one lights 3 candles/);
  });
});
