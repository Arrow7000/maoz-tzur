/** ↑↑↓↓←→←→BA, as `KeyboardEvent.key` values (lowercased) */
export const KONAMI = [
  "arrowup",
  "arrowup",
  "arrowdown",
  "arrowdown",
  "arrowleft",
  "arrowright",
  "arrowleft",
  "arrowright",
  "b",
  "a",
];

/**
 * Feed it keys one at a time; it returns true on the key that completes
 * `sequence`. Overlapping attempts count (e.g. an extra ↑ at the start).
 */
export function createSequenceDetector(sequence: string[] = KONAMI) {
  let recent: string[] = [];
  return (key: string): boolean => {
    recent = [...recent, key.toLowerCase()].slice(-sequence.length);
    const matched =
      recent.length === sequence.length &&
      recent.every((k, i) => k === sequence[i]);
    if (matched) recent = [];
    return matched;
  };
}

/**
 * The touch version: feed it the time of each tap; it returns true on the
 * `count`th tap in a row, where each tap came within `maxGap` ms of the last.
 */
export function createTapCounter(count = 7, maxGap = 800) {
  let taps = 0;
  let last = -Infinity;
  return (now: number): boolean => {
    taps = now - last <= maxGap ? taps + 1 : 1;
    last = now;
    if (taps >= count) {
      taps = 0;
      last = -Infinity;
      return true;
    }
    return false;
  };
}
