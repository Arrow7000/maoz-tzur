import { describe, expect, it } from "vitest";
import { geoResponse, toGeoPayload } from "../../netlify/edge-functions/geo/handler";
import { parseGeoPayload } from "./ipLocation";

// A real-shaped Netlify `context.geo`
const netlifyGeo = {
  city: "Austin",
  country: { code: "US", name: "United States" },
  subdivision: { code: "TX", name: "Texas" },
  timezone: "America/Chicago",
  latitude: 30.2672,
  longitude: -97.7431,
  postalCode: "78701",
};

describe("edge function /api/geo", () => {
  it("returns just the fields we use", () => {
    expect(toGeoPayload(netlifyGeo)).toEqual({
      city: "Austin",
      subdivision: { code: "TX", name: "Texas" },
      country: { code: "US", name: "United States" },
      latitude: 30.2672,
      longitude: -97.7431,
      timezone: "America/Chicago",
    });
  });

  it("uses null for anything missing or malformed", () => {
    expect(toGeoPayload(undefined)).toEqual({
      city: null,
      subdivision: null,
      country: null,
      latitude: null,
      longitude: null,
      timezone: null,
    });
    expect(
      toGeoPayload({
        city: "  ",
        country: {},
        latitude: NaN,
        longitude: "1" as unknown as number,
      })
    ).toMatchObject({ city: null, country: null, latitude: null, longitude: null });
  });

  it("responds with uncached JSON the client understands", async () => {
    const res = geoResponse(netlifyGeo);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("application/json");
    expect(res.headers.get("cache-control")).toBe("private, no-store");
    expect(parseGeoPayload(await res.json())).toMatchObject({
      label: "Austin, TX",
      tzid: "America/Chicago",
      source: "ip",
    });
  });
});
