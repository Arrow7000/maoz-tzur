import tzCoords from "./tzCoords.json";
import type { LocationInfo } from "./types";

type ZoneEntry = [latitude: number, longitude: number, country: string];

const zones = tzCoords.zones as unknown as Record<string, ZoneEntry>;
const links = tzCoords.links as Record<string, string>;

export interface TimezonePlace {
  /** Canonical zone, e.g. "Asia/Kolkata" for "Asia/Calcutta" */
  tzid: string;
  latitude: number;
  longitude: number;
  /** ISO 3166 country code */
  country: string;
  /** e.g. "New York" for "America/New_York" */
  city: string;
}

/** "America/Argentina/Buenos_Aires" → "Buenos Aires" */
export const zoneCity = (tzid: string) =>
  tzid.slice(tzid.lastIndexOf("/") + 1).replace(/_/g, " ");

/** Representative coordinates for an IANA time zone, from tzdata */
export function lookupTimezone(tzid: string | undefined | null): TimezonePlace | null {
  if (!tzid) return null;
  const canonical = Object.prototype.hasOwnProperty.call(zones, tzid) ? tzid : links[tzid];
  const entry = canonical && zones[canonical];
  if (!entry) return null;
  const [latitude, longitude, country] = entry;
  return { tzid: canonical, latitude, longitude, country, city: zoneCity(canonical) };
}

export function browserTimezone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    return undefined;
  }
}

/** The fallback location for a time zone (the browser's by default) */
export function timezoneLocation(tzid = browserTimezone()): LocationInfo | null {
  const place = lookupTimezone(tzid);
  if (!place) return null;
  return {
    latitude: place.latitude,
    longitude: place.longitude,
    // Keep the browser's own zone id: it's what its clock uses
    tzid: tzid!,
    label: place.city,
    source: "timezone",
  };
}

/** Every zone as a place, for the city picker */
export function allTimezonePlaces(): TimezonePlace[] {
  return Object.keys(zones).map((tzid) => lookupTimezone(tzid)!);
}
