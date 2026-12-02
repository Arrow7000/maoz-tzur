import type { LocationFailure, LocationInfo } from "./types";

export type BrowserLocationResult =
  | { type: "success"; location: LocationInfo }
  | { type: "fail"; reason: LocationFailure };

/**
 * Coarse and fast: lighting times only need city-level accuracy, so we accept
 * network/cached positions (this also works when the user only grants
 * approximate location, e.g. on Android).
 */
const options: PositionOptions = {
  enableHighAccuracy: false,
  maximumAge: 60 * 60 * 1000, // 1 hour
  timeout: 10 * 1000,
};

export function getBrowserLocation(): Promise<BrowserLocationResult> {
  return new Promise((resolve) => {
    if (!("geolocation" in navigator)) {
      resolve({ type: "fail", reason: "unavailable" });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        resolve({
          type: "success",
          location: {
            latitude: coords.latitude,
            longitude: coords.longitude,
            // The browser's own timezone is the best guess for where it is
            tzid: Intl.DateTimeFormat().resolvedOptions().timeZone,
            label: null,
            source: "browser",
          },
        });
      },
      (error) => {
        resolve({
          type: "fail",
          reason:
            error.code === error.PERMISSION_DENIED ? "denied" : "unavailable",
        });
      },
      options
    );
  });
}
