import { describe, expect, it } from "vitest";
import { getChanukahInfo } from "../chanukah";
import { finaleYear, shouldShowFinale } from "./finale";

// Tests run with TZ=UTC (see vite.config.ts)
const noon = (iso: string) => new Date(`${iso}T12:00:00Z`);

describe("shouldShowFinale", () => {
  const eighthNight = getChanukahInfo(noon("2026-12-11"));
  const year = finaleYear(noon("2026-12-11"));

  it("shows on the 8th night when it hasn't been shown this year", () => {
    expect(eighthNight).toEqual({ type: "night", night: 8, kind: "friday" });
    expect(shouldShowFinale(eighthNight, year, null)).toBe(true);
    expect(shouldShowFinale(eighthNight, year, String(year - 1))).toBe(true);
  });

  it("shows only once per year", () => {
    expect(shouldShowFinale(eighthNight, year, String(year))).toBe(false);
  });

  it("doesn't show on other nights, the 8th day, or outside Chanukah", () => {
    for (let night = 1; night <= 7; night++) {
      expect(
        shouldShowFinale({ type: "night", night, kind: "weekday" }, year, null)
      ).toBe(false);
    }
    expect(shouldShowFinale({ type: "eighthDay" }, year, null)).toBe(false);
    expect(
      shouldShowFinale({ type: "notChanukah", daysUntil: 3 }, year, null)
    ).toBe(false);
  });
});

describe("finaleYear", () => {
  it("tells apart two Chanukahs in the same civil year", () => {
    // 8th nights of 5785 (1 Jan 2025) and 5786 (21 Dec 2025)
    expect(getChanukahInfo(noon("2025-01-01"))).toMatchObject({ night: 8 });
    expect(getChanukahInfo(noon("2025-12-21"))).toMatchObject({ night: 8 });
    expect(finaleYear(noon("2025-01-01"))).toBe(5785);
    expect(finaleYear(noon("2025-12-21"))).toBe(5786);
  });
});
