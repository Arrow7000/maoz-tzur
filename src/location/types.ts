/**
 * Where the user is, from whichever source provided it. Only used to compute
 * the lighting time: everything else on the page works without a location.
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

export type LocationFailure = "denied" | "unavailable";

export type LocationState =
  /** No location yet and none being looked up */
  | { status: "idle" }
  | { status: "locating"; source: LocationSource }
  | { status: "located"; location: LocationInfo }
  | { status: "failed"; source: LocationSource; reason: LocationFailure };
