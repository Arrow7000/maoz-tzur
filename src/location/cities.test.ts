import { describe, expect, it } from "vitest";
import { allCities, cityLabel, nearestCity, searchCities } from "./cities";

describe("allCities", () => {
  it("includes Hebcal's classic cities and the time zone cities, once each", () => {
    const cities = allCities();
    const keys = cities.map((c) => `${c.name}|${c.country}`);
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys).toContain("Baltimore|US"); // Hebcal only
    expect(keys).toContain("Kolkata|IN"); // tzdata only
    expect(keys).toContain("Manchester|GB"); // our extras
    expect(cities.filter((c) => c.name === "London")).toHaveLength(1);
  });
});

describe("searchCities", () => {
  const names = (q: string) => searchCities(q).map(cityLabel);

  it("puts name prefix matches first", () => {
    expect(names("jeru")[0]).toBe("Jerusalem, Israel");
    expect(names("new y")[0]).toBe("New York, United States");
  });

  it("ignores case and accents", () => {
    expect(names("SAO PAULO")).toContain("Sao Paulo, Brazil");
    expect(names("são")).toContain("Sao Paulo, Brazil");
  });

  it("matches words inside the name", () => {
    expect(names("safed")).toEqual(["Tzfat (Safed), Israel"]);
  });

  it("matches the country too", () => {
    expect(names("israel")).toEqual(expect.arrayContaining(["Haifa, Israel"]));
  });

  it("returns nothing for an empty query and caps results", () => {
    expect(searchCities("  ")).toEqual([]);
    expect(searchCities("a").length).toBeLessThanOrEqual(8);
  });
});

describe("nearestCity", () => {
  it("names a nearby position", () => {
    expect(nearestCity({ latitude: 51.52, longitude: -0.1 })?.name).toBe("London");
  });

  it("is null in the middle of nowhere", () => {
    expect(nearestCity({ latitude: 0, longitude: -140 })).toBeNull();
  });
});
