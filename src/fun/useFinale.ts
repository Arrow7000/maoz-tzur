import { useCallback } from "react";
import type { ChanukahInfo } from "../chanukah";
import { FINALE_KEY, finaleYear, shouldShowFinale } from "./finale";
import type { ShowToast } from "./Toast";

function readShownYear(): string | null {
  try {
    return localStorage.getItem(FINALE_KEY);
  } catch {
    return null;
  }
}

/**
 * Returns what to call once the menorah is fully lit: on the 8th night (once
 * per Chanukah per device) it shows a "חג שמח!" toast and, unless the user
 * prefers less motion, a burst of sparkles from `origin`.
 */
export function useFinale(
  info: ChanukahInfo,
  today: Date,
  showToast: ShowToast,
  reducedMotion: boolean
) {
  return useCallback(
    (origin?: DOMRect) => {
      const year = finaleYear(today);
      if (!shouldShowFinale(info, year, readShownYear())) return;
      try {
        localStorage.setItem(FINALE_KEY, String(year));
      } catch {
        // Private mode etc.: it may show again, which is fine
      }

      showToast({
        text: "חג שמח!",
        lang: "he",
        detail: "All eight candles are lit. Happy Chanukah!",
      });
      if (!reducedMotion) {
        import("./confetti")
          .then(({ sparkleBurst }) =>
            sparkleBurst(
              origin && {
                x: origin.left + origin.width / 2,
                y: origin.top + origin.height * 0.3,
              }
            )
          )
          .catch(() => {});
      }
    },
    [info, today, showToast, reducedMotion]
  );
}
