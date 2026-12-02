import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { geolocationGranted, getBrowserLocation } from "./browserLocation";
import { fetchIpLocation } from "./ipLocation";
import { reportLocationFailure } from "./report";
import {
  LEGACY_ASKED_GEO_KEY,
  parseSavedLocation,
  resolveLocation,
  SAVED_LOCATION_KEY,
  serialiseLocation,
  storage,
} from "./resolve";
import { timezoneLocation } from "./timezone";
import type { BrowserRequest, LocationInfo, LocationState } from "./types";

export interface UseLocation {
  state: LocationState;
  /** Ask the browser for its position (may show a permission prompt) */
  requestBrowserLocation: () => void;
  /** Use (and remember) a chosen location, e.g. from the city picker */
  setLocation: (location: LocationInfo) => void;
  /** Forget the saved choice and go back to the automatic location */
  resetLocation: () => void;
}

/**
 * The location layer. A saved choice (manual city or device location) wins;
 * otherwise IP geolocation, otherwise the time zone, which is available
 * instantly so there's a lighting time on first paint.
 */
export function useLocation(): UseLocation {
  const [saved, setSaved] = useState(() =>
    parseSavedLocation(storage.get(SAVED_LOCATION_KEY))
  );
  const [timezone] = useState(() => timezoneLocation());
  const [ip, setIp] = useState<LocationInfo | null>(null);
  const [browser, setBrowser] = useState<BrowserRequest>({ status: "idle" });
  // The latest user action wins, so a slow geolocation can't undo a newer one
  const requestId = useRef(0);

  const save = useCallback((location: LocationInfo) => {
    storage.set(SAVED_LOCATION_KEY, serialiseLocation(location));
    setSaved(location);
  }, []);

  const setLocation = useCallback(
    (location: LocationInfo) => {
      requestId.current++;
      setBrowser({ status: "idle" });
      save(location);
    },
    [save]
  );

  const resetLocation = useCallback(() => {
    requestId.current++;
    setBrowser({ status: "idle" });
    storage.remove(SAVED_LOCATION_KEY);
    setSaved(null);
  }, []);

  /** `silent`: no spinner or error message, just update if it works */
  const locateBrowser = useCallback(
    async (silent: boolean) => {
      const id = ++requestId.current;
      if (!silent) setBrowser({ status: "locating" });

      const result = await getBrowserLocation();
      if (id !== requestId.current) return; // superseded

      if (result.type === "success") {
        setBrowser({ status: "idle" });
        save(result.location);
      } else {
        reportLocationFailure("browser", result.reason);
        if (!silent) setBrowser({ status: "failed", reason: result.reason });
      }
    },
    [save]
  );

  const requestBrowserLocation = useCallback(
    () => void locateBrowser(false),
    [locateBrowser]
  );

  useEffect(() => {
    let cancelled = false;

    if (!timezone) reportLocationFailure("timezone", "unknown-zone");

    fetchIpLocation().then((result) => {
      if (cancelled) return;
      if (result.type === "success") setIp(result.location);
      else reportLocationFailure("ip", result.reason);
    });

    // Refresh a saved device location, or (migrating from the old `askedGeo`
    // flag) use it straight away, but only if it won't show a prompt
    const legacyAsked = storage.get(LEGACY_ASKED_GEO_KEY) !== null;
    storage.remove(LEGACY_ASKED_GEO_KEY);
    if (saved?.source === "browser" || (legacyAsked && !saved)) {
      geolocationGranted().then((granted) => {
        if (granted && !cancelled) locateBrowser(true);
      });
    }

    return () => {
      cancelled = true;
    };
  }, []);

  const location = useMemo(
    () => resolveLocation({ saved, ip, timezone }),
    [saved, ip, timezone]
  );

  return {
    state: { location, browser },
    requestBrowserLocation,
    setLocation,
    resetLocation,
  };
}
