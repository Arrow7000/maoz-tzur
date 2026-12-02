import React from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Menorah } from "../components/Menorah";
import { KONAMI } from "./konami";
import { useDiscoMode } from "./useDiscoMode";

function Harness({ onStart }: { onStart?: () => void }) {
  const { disco, onShamashTap } = useDiscoMode(onStart);
  return (
    <>
      <input aria-label="search" />
      <Menorah night={3} nusach="ashkenaz" disco={disco} onShamashTap={onShamashTap} />
    </>
  );
}

const isDisco = () => screen.getByRole("img").getAttribute("aria-label")!.startsWith("Disco");

const typeKeys = (keys: string[], target: Window | Element = window) =>
  act(() => {
    keys.forEach((key) => fireEvent.keyDown(target, { key }));
  });

const KONAMI_KEYS = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"];

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("reduce"),
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("disco mode", () => {
  it("turns on with the Konami code, and off a minute later", () => {
    expect(KONAMI_KEYS.map((k) => k.toLowerCase())).toEqual(KONAMI);
    const onStart = vi.fn();
    render(<Harness onStart={onStart} />);
    expect(isDisco()).toBe(false);

    typeKeys(KONAMI_KEYS);
    expect(isDisco()).toBe(true);
    expect(onStart).toHaveBeenCalledTimes(1);

    act(() => vi.advanceTimersByTime(59_000));
    expect(isDisco()).toBe(true);
    act(() => vi.advanceTimersByTime(1_000));
    expect(isDisco()).toBe(false);
  });

  it("ignores the code while typing in a text field", () => {
    render(<Harness />);
    typeKeys(KONAMI_KEYS, screen.getByLabelText("search"));
    expect(isDisco()).toBe(false);
  });

  it("turns on after 7 quick taps on the shamash", () => {
    render(<Harness />);
    const shamash = screen.getByTestId("shamash");
    for (let i = 0; i < 6; i++) {
      fireEvent.click(shamash);
      act(() => vi.advanceTimersByTime(200));
    }
    expect(isDisco()).toBe(false);
    fireEvent.click(shamash);
    expect(isDisco()).toBe(true);
  });
});
