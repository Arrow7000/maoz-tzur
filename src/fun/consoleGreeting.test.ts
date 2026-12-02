import { afterEach, describe, expect, it, vi } from "vitest";
import { ASCII_MENORAH, installConsoleGreeting } from "./consoleGreeting";

afterEach(() => {
  vi.restoreAllMocks();
  delete (window as any).maoz;
});

describe("installConsoleGreeting", () => {
  it("greets developers, and prints a menorah when `maoz` is read", () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    installConsoleGreeting();
    expect(log).toHaveBeenCalledTimes(1);
    expect(log.mock.calls[0][0]).toMatch(/Hi there fellow developer/);

    const result = (window as any).maoz;
    expect(result).toMatch(/חג שמח/);
    expect(log).toHaveBeenCalledTimes(2);
    expect(log.mock.calls[1][0]).toContain(ASCII_MENORAH);
    expect(log.mock.calls[1][0]).toContain("חג שמח");
  });

  it("can be installed twice (e.g. on hot reload)", () => {
    vi.spyOn(console, "log").mockImplementation(() => {});
    installConsoleGreeting();
    expect(() => installConsoleGreeting()).not.toThrow();
  });
});
