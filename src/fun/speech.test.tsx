import React from "react";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MaozTzur } from "../components/MaozTzur";
import { pickHebrewVoice, splitForSpeech } from "./speech";

const voice = (lang: string, name = lang, localService = true) =>
  ({ lang, name, localService }) as SpeechSynthesisVoice;

describe("pickHebrewVoice", () => {
  it("finds a Hebrew voice, preferring an on-device he-IL one", () => {
    const remote = voice("he-IL", "Google עברית", false);
    const local = voice("he-IL", "Carmit");
    expect(pickHebrewVoice([voice("en-US"), remote, local])).toBe(local);
    expect(pickHebrewVoice([voice("en-US"), remote])).toBe(remote);
  });

  it("accepts other spellings of Hebrew", () => {
    const iw = voice("iw_IL");
    expect(pickHebrewVoice([voice("en-GB"), iw])).toBe(iw);
    const he = voice("he");
    expect(pickHebrewVoice([he])).toBe(he);
  });

  it("is null without a Hebrew voice, rather than another language", () => {
    expect(pickHebrewVoice([])).toBeNull();
    expect(pickHebrewVoice([voice("en-US"), voice("hi-IN"), voice("hr-HR")])).toBeNull();
  });
});

describe("splitForSpeech", () => {
  it("keeps short text whole", () => {
    expect(splitForSpeech("בָּרוּךְ אַתָּה ה׳, אֱלֹקֵינוּ")).toEqual(["בָּרוּךְ אַתָּה ה׳, אֱלֹקֵינוּ"]);
  });

  it("splits long text at punctuation into chunks under the limit", () => {
    const text = "אחת שתיים, שלוש ארבע. חמש שש: שבע שמונה; תשע עשר";
    const chunks = splitForSpeech(text, 22);
    expect(chunks).toEqual(["אחת שתיים, שלוש ארבע.", "חמש שש: שבע שמונה;", "תשע עשר"]);
    expect(chunks.join(" ")).toBe(text);
  });
});

/** A fake speechSynthesis whose voices arrive later, like Chrome's */
function mockSpeech(voices: SpeechSynthesisVoice[]) {
  let loaded: SpeechSynthesisVoice[] = [];
  const target = new EventTarget();
  const spoken: any[] = [];
  const speech = {
    getVoices: () => loaded,
    addEventListener: target.addEventListener.bind(target),
    removeEventListener: target.removeEventListener.bind(target),
    speak: vi.fn((u: any) => spoken.push(u)),
    cancel: vi.fn(),
  };
  vi.stubGlobal("speechSynthesis", speech);
  vi.stubGlobal(
    "SpeechSynthesisUtterance",
    class {
      lang = "";
      voice: SpeechSynthesisVoice | null = null;
      rate = 1;
      onend: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(public text: string) {}
    }
  );
  const loadVoices = () =>
    act(() => {
      loaded = voices;
      target.dispatchEvent(new Event("voiceschanged"));
    });
  return { speech, spoken, loadVoices };
}

describe("read aloud buttons", () => {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  const readButtons = () => screen.queryAllByRole("button", { name: /Read aloud/ });

  it("appear once a Hebrew voice loads, and read the Hebrew in he-IL", async () => {
    const { speech, spoken, loadVoices } = mockSpeech([voice("en-US"), voice("he-IL")]);
    render(<MaozTzur />);
    expect(readButtons()).toHaveLength(0);
    loadVoices();
    expect(readButtons().length).toBeGreaterThan(3);

    fireEvent.click(readButtons()[0]);
    expect(speech.speak).toHaveBeenCalled();
    expect(spoken[0].lang).toBe("he-IL");
    expect(spoken[0].text).toMatch(/[֐-׿]/);

    // A second tap stops it
    const stop = screen.getByRole("button", { name: "Stop reading aloud" });
    expect(stop.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(stop);
    expect(speech.cancel).toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Stop reading aloud" })).toBeNull();
  });

  it("goes back to the play icon when reading finishes", () => {
    const { spoken, loadVoices } = mockSpeech([voice("he-IL")]);
    render(<MaozTzur />);
    loadVoices();
    fireEvent.click(readButtons()[0]);
    act(() => spoken[spoken.length - 1].onend());
    expect(screen.queryByRole("button", { name: "Stop reading aloud" })).toBeNull();
  });

  it("don't appear without a Hebrew voice, even with transliteration shown", () => {
    localStorage.setItem("showTransliteration", "1");
    const { loadVoices } = mockSpeech([voice("en-US"), voice("en-GB")]);
    render(<MaozTzur />);
    loadVoices();
    expect(readButtons()).toHaveLength(0);
  });

  it("don't appear without speech synthesis", () => {
    render(<MaozTzur />);
    expect(readButtons()).toHaveLength(0);
  });
});
