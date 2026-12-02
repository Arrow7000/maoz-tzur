import type { LocationInfo } from "./types";

/** localStorage key for the user's own choice (manual city or device location) */
export const SAVED_LOCATION_KEY = "savedLocation";
/** Old flag from before the location layer: "we asked for geolocation once" */
export const LEGACY_ASKED_GEO_KEY = "askedGeo";

export interface LocationCandidates {
  /** The user's own choice (manual or browser), from localStorage */
  saved: LocationInfo | null;
  /** Netlify edge IP geolocation */
  ip: LocationInfo | null;
  /** The browser's time zone mapped to a city */
  timezone: LocationInfo | null;
}

/** The user's own choice wins, then IP, then time zone */
export function resolveLocation({
  saved,
  ip,
  timezone,
}: LocationCandidates): LocationInfo | null {
  return saved ?? ip ?? timezone ?? null;
}

const isNum = (n: unknown, max: number): n is number =>
  typeof n === "number" && Number.isFinite(n) && Math.abs(n) <= max;

/** Reads a saved location, ignoring anything malformed or out of date */
export function parseSavedLocation(raw: string | null | undefined): LocationInfo | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw);
    if (
      value &&
      isNum(value.latitude, 90) &&
      isNum(value.longitude, 180) &&
      typeof value.tzid === "string" &&
      (value.label === null || typeof value.label === "string") &&
      (value.source === "manual" || value.source === "browser")
    ) {
      new Intl.DateTimeFormat("en-US", { timeZone: value.tzid }); // throws if bad
      return {
        latitude: value.latitude,
        longitude: value.longitude,
        tzid: value.tzid,
        label: value.label,
        source: value.source,
      };
    }
  } catch {
    // fall through
  }
  return null;
}

export const serialiseLocation = (location: LocationInfo) =>
  JSON.stringify({
    latitude: location.latitude,
    longitude: location.longitude,
    tzid: location.tzid,
    label: location.label,
    source: location.source,
  });

/** localStorage that never throws (Safari private mode, disabled storage…) */
export const storage = {
  get(key: string): string | null {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key: string, value: string) {
    try {
      localStorage.setItem(key, value);
    } catch {
      // not persisted, but still used for this visit
    }
  },
  remove(key: string) {
    try {
      localStorage.removeItem(key);
    } catch {
      // ignore
    }
  },
};
