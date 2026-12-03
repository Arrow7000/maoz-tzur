import { useCallback } from "react";
import type { ChanukahInfo } from "../chanukah";
import { shouldShowFinale } from "./finale";
import type { ShowToast } from "./Toast";

/**
 * Returns what to call once the menorah is fully lit: on the 8th night it shows
 * a "חג שמח!" toast and, unless the user prefers less motion, a burst of
 * sparkles from `origin`.
 */
export function useFinale(
  info: ChanukahInfo,
  showToast: ShowToast,
  reducedMotion: boolean
) {
  return useCallback(
    (origin?: DOMRect) => {
      if (!shouldShowFinale(info)) return;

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
    [info, showToast, reducedMotion]
  );
}
