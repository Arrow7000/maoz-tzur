import { describe, expect, it } from "vitest";
import { lookupTimezone, timezoneLocation, zoneCity } from "./timezone";

describe("lookupTimezone", () => {
  it.each([
    ["Europe/London", { tzid: "Europe/London", city: "London", country: "GB" }],
    ["America/New_York", { tzid: "America/New_York", city: "New York", country: "US" }],
    ["Asia/Jerusalem", { tzid: "Asia/Jerusalem", city: "Jerusalem", country: "IL" }],
    // zone.tab keeps per-country zones that zone1970.tab merged away
    ["Europe/Amsterdam", { tzid: "Europe/Amsterdam", city: "Amsterdam", country: "NL" }],
    // Old names that browsers still report are mapped via tzdata's `backward`
    ["Asia/Calcutta", { tzid: "Asia/Kolkata", city: "Kolkata", country: "IN" }],
    ["Europe/Kiev", { tzid: "Europe/Kyiv", city: "Kyiv", country: "UA" }],
    ["US/Eastern", { tzid: "America/New_York", city: "New York", country: "US" }],
  ])("%s", (tzid, expected) => {
    expect(lookupTimezone(tzid)).toMatchObject(expected);
  });

  it("has representative coordinates", () => {
    const london = lookupTimezone("Europe/London")!;
    expect(london.latitude).toBeCloseTo(51.5, 1);
    expect(london.longitude).toBeCloseTo(-0.1, 1);
    const sydney = lookupTimezone("Australia/Sydney")!;
    expect(sydney.latitude).toBeCloseTo(-33.9, 1);
    expect(sydney.longitude).toBeCloseTo(151.2, 1);
  });

  it.each(["UTC", "Etc/GMT+5", "Not/AZone", "", undefined, null, "toString"])(
    "returns null for %s",
    (tzid) => {
      expect(lookupTimezone(tzid)).toBeNull();
    }
  );
});

describe("zoneCity", () => {
  it("uses the last part of the zone id", () => {
    expect(zoneCity("America/Argentina/Buenos_Aires")).toBe("Buenos Aires");
  });
});

describe("timezoneLocation", () => {
  it("keeps the browser's zone id but labels it with the city", () => {
    expect(timezoneLocation("Asia/Calcutta")).toEqual({
      latitude: expect.any(Number),
      longitude: expect.any(Number),
      tzid: "Asia/Calcutta",
      label: "Kolkata",
      source: "timezone",
    });
  });

  it("is null for an unknown zone", () => {
    expect(timezoneLocation("UTC")).toBeNull();
  });
});
