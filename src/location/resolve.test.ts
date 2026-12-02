import { describe, expect, it } from "vitest";
import { parseSavedLocation, resolveLocation, serialiseLocation } from "./resolve";
import type { LocationInfo, LocationSource } from "./types";

const loc = (source: LocationSource): LocationInfo => ({
  latitude: 51.5,
  longitude: -0.12,
  tzid: "Europe/London",
  label: source,
  source,
});

describe("resolveLocation", () => {
  it("prefers the saved choice, then IP, then time zone", () => {
    const manual = loc("manual");
    const ip = loc("ip");
    const timezone = loc("timezone");
    expect(resolveLocation({ saved: manual, ip, timezone })).toBe(manual);
    expect(resolveLocation({ saved: null, ip, timezone })).toBe(ip);
    expect(resolveLocation({ saved: null, ip: null, timezone })).toBe(timezone);
    expect(resolveLocation({ saved: null, ip: null, timezone: null })).toBeNull();
  });

  it("uses a saved device location over IP", () => {
    const browser = loc("browser");
    expect(resolveLocation({ saved: browser, ip: loc("ip"), timezone: null })).toBe(
      browser
    );
  });
});

describe("parseSavedLocation", () => {
  it("round-trips manual and browser choices", () => {
    for (const source of ["manual", "browser"] as const) {
      expect(parseSavedLocation(serialiseLocation(loc(source)))).toEqual(loc(source));
    }
  });

  it.each([
    ["nothing", null],
    ["not JSON", "{oops"],
    ["an automatic source", serialiseLocation(loc("ip"))],
    ["a bad time zone", JSON.stringify({ ...loc("manual"), tzid: "Nowhere/Land" })],
    ["out-of-range coordinates", JSON.stringify({ ...loc("manual"), latitude: 95 })],
    ["a missing label", JSON.stringify({ ...loc("manual"), label: undefined })],
    ["the old askedGeo flag", "1"],
  ])("ignores %s", (_, raw) => {
    expect(parseSavedLocation(raw)).toBeNull();
  });
});
