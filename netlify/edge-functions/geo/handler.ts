/**
 * Pure logic for the /api/geo edge function, kept free of Netlify/Deno
 * imports so it can be unit-tested with Vitest.
 */

/** The subset of Netlify's `context.geo` we use (every field may be missing) */
export interface NetlifyGeo {
  city?: string;
  country?: { code?: string; name?: string };
  subdivision?: { code?: string; name?: string };
  latitude?: number;
  longitude?: number;
  timezone?: string;
}

/** What /api/geo returns. Fields Netlify couldn't determine are null. */
export interface GeoPayload {
  city: string | null;
  subdivision: { code: string | null; name: string | null } | null;
  country: { code: string | null; name: string | null } | null;
  latitude: number | null;
  longitude: number | null;
  timezone: string | null;
}

const str = (value: unknown) =>
  typeof value === "string" && value.trim() ? value.trim() : null;

const num = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) ? value : null;

const region = (value: NetlifyGeo["country"]) =>
  value && (str(value.code) || str(value.name))
    ? { code: str(value.code), name: str(value.name) }
    : null;

export function toGeoPayload(geo: NetlifyGeo | undefined | null): GeoPayload {
  return {
    city: str(geo?.city),
    subdivision: region(geo?.subdivision),
    country: region(geo?.country),
    latitude: num(geo?.latitude),
    longitude: num(geo?.longitude),
    timezone: str(geo?.timezone),
  };
}

export function geoResponse(geo: NetlifyGeo | undefined | null): Response {
  return new Response(JSON.stringify(toGeoPayload(geo)), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      // Per-visitor data: never cache it in a CDN or shared cache
      "cache-control": "private, no-store",
      "netlify-cdn-cache-control": "no-store",
    },
  });
}
