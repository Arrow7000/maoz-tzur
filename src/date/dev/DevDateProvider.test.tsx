import React from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MaozTzur } from "../../components/MaozTzur";
import { DevDateProvider, SIMULATED_DAY_KEY } from "./DevDateProvider";
import { readout } from "./DevDatePanel";

const sparkleBurst = vi.fn();
vi.mock("../../fun/confetti", () => ({ sparkleBurst }));

// Tests run with TZ=UTC (see vite.config.ts)

const london = {
  latitude: 51.5074,
  longitude: -0.1278,
  tzid: "Europe/London",
  label: "London",
  source: "manual",
};

async function renderApp() {
  await act(async () => {
    render(
      <DevDateProvider>
        <MaozTzur />
      </DevDateProvider>
    );
  });
}

const chip = () => screen.getByRole("button", { name: /·/ });
const click = (name: RegExp) =>
  act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
  });
const shehecheyanuDimmed = () =>
  document.querySelector("[data-first-night-only]")!.hasAttribute("data-dimmed");

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-03T15:30:00Z"));
  localStorage.clear();
  sessionStorage.clear();
  localStorage.setItem("savedLocation", JSON.stringify(london));
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response("<!doctype html>", { headers: { "content-type": "text/html" } }))
  );
});

afterEach(() => {
  sparkleBurst.mockClear();
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("readout", () => {
  it("shows the night and date", () => {
    expect(readout(new Date(2026, 11, 6, 15))).toBe("Night 3 · Sun 6 Dec");
    expect(readout(new Date(2026, 11, 12, 15))).toBe("8th day · Sat 12 Dec");
    expect(readout(new Date(2026, 11, 2, 15))).toBe("2d to Chanukah · Wed 2 Dec");
  });
});

describe("dev date panel", () => {
  it("updates everything live as the date moves", async () => {
    await renderApp();
    screen.getByText(/It is 1 day until the first night of Chanukah/);
    expect(chip().textContent).not.toContain("SIM");
    await act(async () => fireEvent.click(chip()));
    expect(screen.getByRole("button", { name: "Today" })).toHaveProperty("disabled", true);

    await click(/\+1 day/);
    screen.getByText(/Tonight one lights 1 candle\b/);
    screen.getByText("Shabbat candles in London are at 3:35 PM");
    expect(chip().textContent).toContain("SIM");
    expect(chip().textContent).toContain("Night 1 · Fri 4 Dec");
    expect(shehecheyanuDimmed()).toBe(false);
    expect(sessionStorage.getItem(SIMULATED_DAY_KEY)).toBe("2026-12-04");

    await click(/\+1 day/);
    await click(/\+1 day/);
    screen.getByText(/Tonight one lights 3 candles/);
    screen.getByText("In London one lights at 4:26 PM tonight");
    expect(shehecheyanuDimmed()).toBe(true);

    await click(/−1 day/);
    screen.getByText("Shabbat ends in London at 4:50 PM");

    await click(/^Today$/);
    screen.getByText(/It is 1 day until the first night of Chanukah/);
    expect(chip().textContent).not.toContain("SIM");
    expect(sessionStorage.getItem(SIMULATED_DAY_KEY)).toBeNull();
  });

  it("relights the menorah when the date changes", async () => {
    await renderApp();
    await act(async () => fireEvent.click(chip()));
    await click(/\+1 day/);
    const before = document.querySelector("svg[role=img]");
    await click(/\+1 day/);
    expect(document.querySelector("svg[role=img]")).not.toBe(before);
  });

  it("keeps the real time of day", async () => {
    await renderApp();
    await act(async () => fireEvent.click(chip()));
    await act(async () => {
      fireEvent.change(screen.getByLabelText("Simulated date"), {
        target: { value: "2027-03-10" },
      });
    });
    expect(chip().textContent).toContain("Wed 10 Mar");
    expect(sessionStorage.getItem(SIMULATED_DAY_KEY)).toBe("2027-03-10");
  });

  it("jumps to this simulated year's first night, even once it's passed", async () => {
    sessionStorage.setItem(SIMULATED_DAY_KEY, "2025-12-30");
    await renderApp();
    expect(chip().textContent).toContain("Tue 30 Dec");
    await act(async () => fireEvent.click(chip()));
    await click(/First night of Chanukah/);
    expect(chip().textContent).toContain("Night 1 · Sun 14 Dec");
  });

  it("survives a reload", async () => {
    sessionStorage.setItem(SIMULATED_DAY_KEY, "2026-12-06");
    await renderApp();
    screen.getByText(/Tonight one lights 3 candles/);
  });
});

describe("8th-night finale in dev", () => {
  const finaleToast = () =>
    screen.queryByText("חג שמח!", { selector: ".Toast__text" });

  /** Lets the menorah light (the shamash last), then the lazy sparkles load */
  const lightUp = async () => {
    // In steps, so React renders (and schedules what's next) in between
    for (let i = 0; i < 20; i++) {
      await act(async () => {
        vi.advanceTimersByTime(250);
      });
    }
    await act(async () => {
      await vi.dynamicImportSettled();
    });
  };

  beforeEach(() => {
    // Fake the animation's timers too (replacing the Date-only fakes above)
    vi.useRealTimers();
    vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"] });
    vi.setSystemTime(new Date("2026-12-03T15:30:00Z"));
    // As if it had already been shown this Chanukah on this device
    localStorage.setItem("finaleShownYear", "5787");
  });

  it("plays when moving to the 8th night live, despite the once-a-year flag", async () => {
    await renderApp();
    await act(async () => fireEvent.click(chip()));
    await act(async () => {
      fireEvent.change(screen.getByLabelText("Simulated date"), {
        target: { value: "2026-12-10" },
      });
    });
    await lightUp();
    expect(finaleToast()).toBeNull(); // 7th night
    expect(screen.queryByRole("button", { name: "Replay finale" })).toBeNull();

    await click(/\+1 day/);
    expect(chip().textContent).toContain("Night 8");
    expect(finaleToast()).toBeNull(); // not until the shamash is lit
    await lightUp();
    expect(finaleToast()).not.toBeNull();
    expect(sparkleBurst).toHaveBeenCalledOnce();
    // A simulated date leaves the real flag alone
    expect(localStorage.getItem("finaleShownYear")).toBe("5787");
  });

  it("replays from the dev panel on the 8th night", async () => {
    sessionStorage.setItem(SIMULATED_DAY_KEY, "2026-12-11");
    await renderApp();
    await lightUp();
    expect(sparkleBurst).toHaveBeenCalledOnce();

    await act(async () => fireEvent.click(chip()));
    await click(/^Replay finale$/);
    await lightUp();
    expect(sparkleBurst).toHaveBeenCalledTimes(2);
    expect(finaleToast()).not.toBeNull();
  });
});
