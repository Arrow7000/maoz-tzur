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
