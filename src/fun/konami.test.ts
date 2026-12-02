import { describe, expect, it } from "vitest";
import { createSequenceDetector, createTapCounter, KONAMI } from "./konami";

const feed = (detect: (key: string) => boolean, keys: string[]) =>
  keys.map(detect);

describe("createSequenceDetector", () => {
  it("fires on the last key of the Konami code", () => {
    const detect = createSequenceDetector();
    const results = feed(detect, KONAMI);
    expect(results.slice(0, -1).every((r) => !r)).toBe(true);
    expect(results[results.length - 1]).toBe(true);
  });

  it("matches KeyboardEvent.key values, whatever the case", () => {
    const detect = createSequenceDetector();
    const keys = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "B", "A"];
    expect(feed(detect, keys).pop()).toBe(true);
  });

  it("allows stray keys before it, and an extra ↑ at the start", () => {
    const detect = createSequenceDetector();
    expect(feed(detect, ["x", "arrowup", ...KONAMI]).pop()).toBe(true);
  });

  it("doesn't fire on a wrong or incomplete sequence", () => {
    const detect = createSequenceDetector();
    expect(feed(detect, KONAMI.slice(0, -1)).some(Boolean)).toBe(false);
    expect(detect("b")).toBe(false);
    const swapped = [...KONAMI.slice(0, -2), "a", "b"];
    expect(feed(createSequenceDetector(), swapped).some(Boolean)).toBe(false);
  });

  it("starts over once it has fired", () => {
    const detect = createSequenceDetector();
    feed(detect, KONAMI);
    expect(detect("a")).toBe(false);
    expect(feed(detect, KONAMI).pop()).toBe(true);
  });
});

describe("createTapCounter", () => {
  it("fires on the 7th quick tap", () => {
    const tap = createTapCounter(7, 800);
    const results = [0, 300, 600, 900, 1200, 1500, 1800].map(tap);
    expect(results).toEqual([false, false, false, false, false, false, true]);
  });

  it("starts counting again after a pause", () => {
    const tap = createTapCounter(7, 800);
    [0, 300, 600, 900, 1200, 1500].forEach(tap);
    expect(tap(5000)).toBe(false); // too slow: this is tap 1 again
    const results = [5300, 5600, 5900, 6200, 6500, 6800].map(tap);
    expect(results.pop()).toBe(true);
  });

  it("starts over once it has fired", () => {
    const tap = createTapCounter(3, 800);
    expect([0, 100, 200].map(tap)).toEqual([false, false, true]);
    expect([300, 400].map(tap)).toEqual([false, false]);
    expect(tap(500)).toBe(true);
  });
});
