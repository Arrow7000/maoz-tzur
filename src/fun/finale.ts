import type { ChanukahInfo } from "../chanukah";

/** Only on the 8th night: every time it's shown, not just the first */
export function shouldShowFinale(info: ChanukahInfo): boolean {
  return info.type === "night" && info.night === 8;
}
