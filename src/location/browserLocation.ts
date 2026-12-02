import { nearestCity } from "./cities";
import { browserTimezone } from "./timezone";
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
    if (!("geolocation" in navigator) || !navigator.geolocation) {
      resolve({ type: "fail", reason: "unavailable" });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const near = nearestCity(coords);
        resolve({
          type: "success",
          location: {
            latitude: coords.latitude,
            longitude: coords.longitude,
            // The browser's own timezone is the best guess for where it is
            tzid: browserTimezone() ?? near?.tzid ?? "UTC",
            label: near?.name ?? null,
            source: "browser",
          },
        });
      },
      (error) => {
        resolve({
          type: "fail",
          reason:
            error.code === error.PERMISSION_DENIED
              ? "denied"
              : error.code === error.TIMEOUT
                ? "timeout"
                : "unavailable",
        });
      },
      options
    );
  });
}

/** True only if the user has already granted geolocation (no prompt) */
export async function geolocationGranted(): Promise<boolean> {
  try {
    const status = await navigator.permissions?.query({ name: "geolocation" });
    return status?.state === "granted";
  } catch {
    return false;
  }
}
