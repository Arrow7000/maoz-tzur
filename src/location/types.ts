/**
 * Where the user is, from whichever source provided it. Only used to compute
 * the lighting time: everything else on the page works without a location.
 *
 * - manual: picked from the city list (saved)
 * - browser: the device's (coarse) geolocation (saved)
 * - ip: Netlify edge geolocation, automatic
 * - timezone: the browser's time zone mapped to a city, automatic, offline
 */
export type LocationSource = "browser" | "ip" | "timezone" | "manual";

export interface LocationInfo {
  latitude: number;
  longitude: number;
  /** IANA timezone of the location, e.g. "Europe/London" */
  tzid: string;
  /** Human-readable place name, e.g. "London"; null if unknown */
  label: string | null;
  source: LocationSource;
}

export type LocationFailure = "denied" | "unavailable" | "timeout";

/** The opt-in browser geolocation request, shown alongside the location */
export type BrowserRequest =
  | { status: "idle" }
  | { status: "locating" }
  | { status: "failed"; reason: LocationFailure };

export interface LocationState {
  /** The best location we have, or null if none (yet) */
  location: LocationInfo | null;
  browser: BrowserRequest;
}
