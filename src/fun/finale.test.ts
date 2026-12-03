import { describe, expect, it } from "vitest";
import { getChanukahInfo } from "../chanukah";
import { shouldShowFinale } from "./finale";

// Tests run with TZ=UTC (see vite.config.ts)
const noon = (iso: string) => new Date(`${iso}T12:00:00Z`);

describe("shouldShowFinale", () => {
  it("shows on the 8th night", () => {
    const eighthNight = getChanukahInfo(noon("2026-12-11"));
    expect(eighthNight).toEqual({ type: "night", night: 8, kind: "friday" });
    expect(shouldShowFinale(eighthNight)).toBe(true);
  });

  it("doesn't show on other nights, the 8th day, or outside Chanukah", () => {
    for (let night = 1; night <= 7; night++) {
      expect(shouldShowFinale({ type: "night", night, kind: "weekday" })).toBe(
        false
      );
    }
    expect(shouldShowFinale({ type: "eighthDay" })).toBe(false);
    expect(shouldShowFinale({ type: "notChanukah", daysUntil: 3 })).toBe(false);
  });
});
