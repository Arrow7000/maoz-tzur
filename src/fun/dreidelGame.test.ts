import { describe, expect, it } from "vitest";
import { DREIDEL_FACES, dreidelOutcome, spinDreidel, usesPe } from "./dreidelGame";

describe("dreidelOutcome", () => {
  it("maps each face to its letter and what to do", () => {
    expect(dreidelOutcome("nun", false)).toMatchObject({ letter: "נ", name: "Nun", message: expect.stringMatching(/nothing/) });
    expect(dreidelOutcome("gimmel", false)).toMatchObject({ letter: "ג", name: "Gimmel", message: expect.stringMatching(/take it all/) });
    expect(dreidelOutcome("hei", false)).toMatchObject({ letter: "ה", name: "Hei", message: expect.stringMatching(/take half/) });
    expect(dreidelOutcome("shin", false)).toMatchObject({ letter: "ש", name: "Shin", message: expect.stringMatching(/put one in/) });
  });

  it("has פ instead of ש in Israel, with the same rule", () => {
    expect(dreidelOutcome("shin", true)).toMatchObject({ letter: "פ", name: "Pe", message: expect.stringMatching(/put one in/) });
    expect(dreidelOutcome("nun", true).letter).toBe("נ");
  });
});

describe("usesPe", () => {
  it("is only for Israel's time zone", () => {
    expect(usesPe("Asia/Jerusalem")).toBe(true);
    expect(usesPe("Asia/Tel_Aviv")).toBe(true);
    expect(usesPe("Europe/London")).toBe(false);
    expect(usesPe("America/New_York")).toBe(false);
    expect(usesPe(undefined)).toBe(false);
  });
});

describe("spinDreidel", () => {
  it("lands on each face for a quarter of the range", () => {
    expect(spinDreidel(() => 0)).toBe("nun");
    expect(spinDreidel(() => 0.3)).toBe("gimmel");
    expect(spinDreidel(() => 0.6)).toBe("hei");
    expect(spinDreidel(() => 0.99999)).toBe("shin");
  });

  it("can land on every face", () => {
    const seen = new Set(Array.from({ length: 400 }, () => spinDreidel()));
    expect([...seen].sort()).toEqual([...DREIDEL_FACES].sort());
  });
});
