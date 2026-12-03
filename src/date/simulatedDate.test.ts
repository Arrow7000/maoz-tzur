import { HebrewCalendar } from "@hebcal/core";
import { describe, expect, it } from "vitest";
import {
  addDays,
  firstNightOfChanukah,
  isDayKey,
  onDay,
  toDayKey,
} from "./simulatedDate";

// Tests run with TZ=UTC (see vite.config.ts)

describe("day keys", () => {
  it("formats the local civil day", () => {
    expect(toDayKey(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  });

  it("validates", () => {
    expect(isDayKey("2026-12-06")).toBe(true);
    expect(isDayKey("2026-02-30")).toBe(false);
    expect(isDayKey("6 Dec")).toBe(false);
    expect(isDayKey(null)).toBe(false);
  });
});

describe("onDay", () => {
  it("moves to another day, keeping the time of day", () => {
    const real = new Date(2026, 11, 3, 16, 42, 7, 123);
    expect(onDay(real, "2026-12-06")).toEqual(new Date(2026, 11, 6, 16, 42, 7, 123));
    expect(onDay(real, "2025-02-28")).toEqual(new Date(2025, 1, 28, 16, 42, 7, 123));
  });

  it("doesn't change the original", () => {
    const real = new Date(2026, 11, 3, 9);
    onDay(real, "2027-01-01");
    expect(real).toEqual(new Date(2026, 11, 3, 9));
  });

  it("ignores an invalid day", () => {
    const real = new Date(2026, 11, 3, 9);
    expect(onDay(real, "nope")).toEqual(real);
  });
});

describe("addDays", () => {
  it("adds and subtracts whole days across months and years", () => {
    expect(addDays("2026-12-03", 1)).toBe("2026-12-04");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-01-01", -1)).toBe("2026-12-31");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
  });
});

describe("firstNightOfChanukah", () => {
  it("is 4 Dec in 2026", () => {
    expect(firstNightOfChanukah(2026)).toBe("2026-12-04");
  });

  it.each([
    [2023, "2023-12-07"],
    [2024, "2024-12-25"],
    [2025, "2025-12-14"],
  ])("knows %i", (year, day) => {
    expect(firstNightOfChanukah(year)).toBe(day);
  });

  it("agrees with Hebcal's '1 Candle' event for 2000–2060", () => {
    for (let year = 2000; year <= 2060; year++) {
      const candle1 = HebrewCalendar.calendar({ year, isHebrewYear: false }).find(
        (ev) => ev.getDesc() === "Chanukah: 1 Candle"
      )!;
      expect(firstNightOfChanukah(year)).toBe(toDayKey(candle1.getDate().greg()));
    }
  });
});
