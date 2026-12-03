/**
 * Dev only: lets the app's date be moved away from the real one. Loaded with a
 * dynamic import behind `import.meta.env.DEV`, so none of it ships.
 */
import React, { ReactNode, useCallback, useMemo, useState } from "react";
import { DevNowContext, NowContext } from "../now";
import { DayKey, isDayKey, onDay, toDayKey } from "../simulatedDate";
import { DevDatePanel } from "./DevDatePanel";

/** Per tab, so it survives reloads but not a fresh session */
export const SIMULATED_DAY_KEY = "devSimulatedDay";

function readDay(): DayKey | null {
  try {
    const saved = sessionStorage.getItem(SIMULATED_DAY_KEY);
    return isDayKey(saved) && saved !== toDayKey(new Date()) ? saved : null;
  } catch {
    return null;
  }
}

function writeDay(day: DayKey | null) {
  try {
    if (day) sessionStorage.setItem(SIMULATED_DAY_KEY, day);
    else sessionStorage.removeItem(SIMULATED_DAY_KEY);
  } catch {
    // Storage blocked: the date just won't survive a reload
  }
}

export function DevDateProvider({ children }: { children: ReactNode }) {
  const [day, setDayState] = useState<DayKey | null>(readDay);
  const [realNow, setRealNow] = useState(() => new Date());
  const [replay, setReplay] = useState(0);

  /** Go to `next` (null or today's date: back to the real date) */
  const setDay = useCallback((next: DayKey | null) => {
    const real = new Date();
    const simulated = next && next !== toDayKey(real) ? next : null;
    writeDay(simulated);
    setRealNow(real);
    setDayState(simulated);
  }, []);

  const now = useMemo(
    () => (day ? onDay(realNow, day) : realNow),
    [day, realNow]
  );

  const simulated = day !== null;
  const devNow = useMemo(() => ({ simulated, replay }), [simulated, replay]);
  const replayFinale = useCallback(() => setReplay((n) => n + 1), []);

  return (
    <NowContext.Provider value={now}>
      <DevNowContext.Provider value={devNow}>
        {children}
        <DevDatePanel
          now={now}
          simulated={simulated}
          setDay={setDay}
          replayFinale={replayFinale}
        />
      </DevNowContext.Provider>
    </NowContext.Provider>
  );
}
