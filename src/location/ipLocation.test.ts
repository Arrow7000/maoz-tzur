import { describe, expect, it, vi } from "vitest";
import { fetchIpLocation, geoLabel, parseGeoPayload } from "./ipLocation";
import type { GeoPayload } from "../../netlify/edge-functions/geo/handler";

const austin: GeoPayload = {
  city: "Austin",
  subdivision: { code: "TX", name: "Texas" },
  country: { code: "US", name: "United States" },
  latitude: 30.27,
  longitude: -97.74,
  timezone: "America/Chicago",
};

describe("geoLabel", () => {
  it.each<[string, Partial<GeoPayload>, string | null]>([
    ["US city with state", {}, "Austin, TX"],
    [
      "elsewhere, city with country",
      {
        city: "London",
        subdivision: { code: "ENG", name: "England" },
        country: { code: "GB", name: "United Kingdom" },
      },
      "London, United Kingdom",
    ],
    ["no city", { city: null }, "Texas, United States"],
    ["only a country", { city: null, subdivision: null }, "United States"],
    ["country code only", { subdivision: null, country: { code: "FR", name: null }, city: "Paris" }, "Paris, FR"],
    ["nothing", { city: null, subdivision: null, country: null }, null],
  ])("%s", (_, override, expected) => {
    expect(geoLabel({ ...austin, ...override })).toBe(expected);
  });
});

describe("parseGeoPayload", () => {
  it("makes an IP location", () => {
    expect(parseGeoPayload(austin)).toEqual({
      latitude: 30.27,
      longitude: -97.74,
      tzid: "America/Chicago",
      label: "Austin, TX",
      source: "ip",
    });
  });

  it("falls back to the browser's time zone if Netlify has none", () => {
    expect(parseGeoPayload({ ...austin, timezone: null })?.tzid).toBe(
      Intl.DateTimeFormat().resolvedOptions().timeZone
    );
    expect(parseGeoPayload({ ...austin, timezone: "UTC" })?.tzid).toBe(
      Intl.DateTimeFormat().resolvedOptions().timeZone
    );
    expect(parseGeoPayload({ ...austin, timezone: "Bad/Zone" })?.tzid).toBe(
      Intl.DateTimeFormat().resolvedOptions().timeZone
    );
  });

  it.each([
    null,
    "<!doctype html>",
    {},
    { ...austin, latitude: null },
    { ...austin, longitude: "1" },
    { ...austin, latitude: 200 },
    // `netlify dev --offline` mocks San Francisco at 0,0 in UTC
    { ...austin, latitude: 0, longitude: 0, timezone: "UTC" },
  ])("rejects %j", (json) => {
    expect(parseGeoPayload(json)).toBeNull();
  });
});

describe("fetchIpLocation", () => {
  const respond = (body: string, init: ResponseInit) =>
    vi.fn(async () => new Response(body, init)) as unknown as typeof fetch;
  const json = { "content-type": "application/json; charset=utf-8" };

  it("returns the location", async () => {
    const result = await fetchIpLocation(respond(JSON.stringify(austin), { headers: json }));
    expect(result).toMatchObject({ type: "success", location: { label: "Austin, TX" } });
  });

  it.each([
    ["http", respond("Not found", { status: 404 })],
    // `vite dev` serves index.html for unknown paths
    ["not-json", respond("<!doctype html>", { headers: { "content-type": "text/html" } })],
    ["not-json", respond("{broken", { headers: json })],
    ["incomplete", respond(JSON.stringify({ ...austin, latitude: null }), { headers: json })],
    [
      "network",
      vi.fn(async () => {
        throw new TypeError("Failed to fetch");
      }) as unknown as typeof fetch,
    ],
  ])("fails with %s", async (reason, fetchImpl) => {
    expect(await fetchIpLocation(fetchImpl)).toEqual({ type: "fail", reason });
  });

  it("gives up after a timeout", async () => {
    const hang = vi.fn(
      (_url: string, init: RequestInit) =>
        new Promise<Response>((_, reject) =>
          init.signal!.addEventListener("abort", () => reject(new Error("aborted")))
        )
    ) as unknown as typeof fetch;
    expect(await fetchIpLocation(hang, 10)).toEqual({ type: "fail", reason: "network" });
  });
});
