import { useCallback, useEffect, useRef, useState } from "react";
import { useLocalStorage } from "../hooks/useLocalStorage";
import { getBrowserLocation } from "./browserLocation";
import type { LocationInfo, LocationState } from "./types";

const prevAskedForGeoKey = "askedGeo";

export interface UseLocation {
  state: LocationState;
  /** Ask the browser for its position (may show a permission prompt) */
  requestBrowserLocation: () => void;
  /** Set a location from any other source (IP, timezone, manual picker…) */
  setLocation: (location: LocationInfo) => void;
}

/**
 * The location layer. Sources feed into one `LocationState`; the latest
 * request wins, so a slow source can't overwrite a newer one.
 */
export function useLocation(): UseLocation {
  const [previouslyAsked, setPreviouslyAsked] =
    useLocalStorage(prevAskedForGeoKey);
  const [state, setState] = useState<LocationState>({ status: "idle" });
  const requestId = useRef(0);

  const setLocation = useCallback((location: LocationInfo) => {
    requestId.current++;
    setState({ status: "located", location });
  }, []);

  const requestBrowserLocation = useCallback(async () => {
    const id = ++requestId.current;
    setState({ status: "locating", source: "browser" });
    setPreviouslyAsked("1");

    const result = await getBrowserLocation();
    if (id !== requestId.current) return; // superseded

    setState(
      result.type === "success"
        ? { status: "located", location: result.location }
        : { status: "failed", source: "browser", reason: result.reason }
    );
  }, []);

  // If the user granted location on a previous visit, use it straight away
  useEffect(() => {
    if (previouslyAsked) requestBrowserLocation();
  }, []);

  return { state, requestBrowserLocation, setLocation };
}
