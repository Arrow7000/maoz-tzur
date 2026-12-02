import type { GeoPayload } from "../../netlify/edge-functions/geo/handler";
import { browserTimezone } from "./timezone";
import type { LocationInfo } from "./types";

export const GEO_ENDPOINT = "/api/geo";

export type IpLocationResult =
  | { type: "success"; location: LocationInfo }
  | { type: "fail"; reason: "http" | "network" | "not-json" | "incomplete" };

/** Countries where people name a place by its state/province, e.g. "Austin, TX" */
const useSubdivision = new Set(["US", "CA", "AU"]);

/** "Austin, TX", "London, United Kingdom", or null if there's nothing to show */
export function geoLabel(geo: GeoPayload): string | null {
  const country = geo.country?.name ?? geo.country?.code ?? null;
  const region =
    geo.country?.code && useSubdivision.has(geo.country.code)
      ? geo.subdivision?.code ?? geo.subdivision?.name ?? country
      : country;
  const parts = geo.city ? [geo.city, region] : [geo.subdivision?.name, country];
  const label = parts.filter(Boolean).join(", ");
  return label || null;
}

/** A real place's zone, not UTC/Etc (`netlify dev` reports "UTC") */
function isValidTimezone(tzid: string) {
  if (/^(UTC|GMT|Etc\/)/.test(tzid)) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tzid });
    return true;
  } catch {
    return false;
  }
}

/** Turns /api/geo's JSON into a location, or null if it's unusable */
export function parseGeoPayload(json: unknown): LocationInfo | null {
  if (!json || typeof json !== "object") return null;
  const geo = json as Partial<GeoPayload>;
  const { latitude, longitude } = geo;
  if (
    typeof latitude !== "number" ||
    typeof longitude !== "number" ||
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    Math.abs(latitude) > 90 ||
    Math.abs(longitude) > 180 ||
    // "Null Island": what `netlify dev`'s mock geo (and some lookups) give
    (latitude === 0 && longitude === 0)
  ) {
    return null;
  }
  const tzid =
    typeof geo.timezone === "string" && isValidTimezone(geo.timezone)
      ? geo.timezone
      : browserTimezone();
  if (!tzid) return null;
  return {
    latitude,
    longitude,
    tzid,
    label: geoLabel({
      city: geo.city ?? null,
      subdivision: geo.subdivision ?? null,
      country: geo.country ?? null,
      latitude,
      longitude,
      timezone: tzid,
    }),
    source: "ip",
  };
}

/**
 * Asks our edge function where the visitor's IP is. Never throws: under
 * plain `vite dev` there's no edge function (Vite answers with index.html),
 * so anything that isn't usable JSON is just a failure to fall through.
 */
export async function fetchIpLocation(
  fetchImpl: typeof fetch = fetch,
  timeoutMs = 4000
): Promise<IpLocationResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchImpl(GEO_ENDPOINT, {
      signal: controller.signal,
      cache: "no-store",
      headers: { accept: "application/json" },
    });
    if (!res.ok) return { type: "fail", reason: "http" };
    if (!res.headers.get("content-type")?.includes("application/json")) {
      return { type: "fail", reason: "not-json" };
    }
    let json: unknown;
    try {
      json = await res.json();
    } catch {
      return { type: "fail", reason: "not-json" };
    }
    const location = parseGeoPayload(json);
    return location
      ? { type: "success", location }
      : { type: "fail", reason: "incomplete" };
  } catch {
    return { type: "fail", reason: "network" };
  } finally {
    clearTimeout(timer);
  }
}
