import { describe, expect, it } from "vitest";
import { gyroToTilt, Spring, stepSpring } from "./useHolo";

describe("gyroToTilt", () => {
  const rest = { beta: 45, gamma: 0 };

  it("counts the angle the phone is first held at as neutral", () => {
    expect(gyroToTilt(45, 0, rest)).toEqual({ x: 0, y: 0 });
  });

  it("follows the phone turning sideways and tipping, relative to rest", () => {
    const right = gyroToTilt(45, 9, rest);
    expect(right.x).toBeCloseTo(0.5);
    expect(right.y).toBeCloseTo(0);
    const tippedBack = gyroToTilt(54, 0, rest);
    expect(tippedBack.y).toBeCloseTo(0.5);
  });

  it("never tilts past full", () => {
    expect(gyroToTilt(170, -80, rest)).toEqual({ x: -1, y: 1 });
  });

  it("swaps the axes when the screen is turned to landscape", () => {
    const t = gyroToTilt(54, 0, rest, 90);
    expect(t.x).toBeCloseTo(0.5);
    expect(t.y).toBeCloseTo(0);
  });
});

describe("stepSpring", () => {
  it("settles on its target", () => {
    const s: Spring = { x: 0, v: 0 };
    for (let i = 0; i < 120; i++) stepSpring(s, 1, 1 / 60, 140, 20);
    expect(s.x).toBeCloseTo(1, 2);
    expect(Math.abs(s.v)).toBeLessThan(0.05);
  });
});
