import { createContext, useContext, useState } from "react";

/**
 * The app's "now". In production nothing provides it, so `useNow` is the real
 * time the page loaded; in dev the date panel can provide a simulated one.
 */
export const NowContext = createContext<Date | null>(null);

/** The current date: use this instead of `new Date()` */
export function useNow(): Date {
  const provided = useContext(NowContext);
  const [real] = useState(() => new Date());
  return provided ?? real;
}

/**
 * Dev-only hooks for the 8th-night finale. In production nothing provides it,
 * so these are the defaults.
 */
export interface DevNow {
  /** Bumped by the dev panel's "Replay finale" button */
  replay: number;
}

export const DevNowContext = createContext<DevNow>({ replay: 0 });

export const useDevNow = (): DevNow => useContext(DevNowContext);
