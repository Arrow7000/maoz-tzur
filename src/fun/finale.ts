import { HDate } from "@hebcal/core";
import type { ChanukahInfo } from "../chanukah";

/** Where the Hebrew year of the last finale shown is kept */
export const FINALE_KEY = "finaleShownYear";

/**
 * The Hebrew year, which tells one Chanukah from the next. (The civil year
 * doesn't: the 8th night can fall in early January or late December.)
 */
export function finaleYear(date: Date): number {
  return new HDate(date).getFullYear();
}

/** Only on the 8th night, and once per Chanukah on this device */
export function shouldShowFinale(
  info: ChanukahInfo,
  year: number,
  shownYear: string | null
): boolean {
  return info.type === "night" && info.night === 8 && shownYear !== String(year);
}
