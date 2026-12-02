import { useEffect, useState, useSyncExternalStore } from "react";

/** The best Hebrew voice on offer, or null if there's none */
export function pickHebrewVoice(
  voices: readonly SpeechSynthesisVoice[]
): SpeechSynthesisVoice | null {
  // "iw" is the old code for Hebrew, still used by some Android voices
  const hebrew = voices.filter((v) => /^(he|iw)([-_]|$)/i.test(v.lang));
  return (
    hebrew.find((v) => /^(he|iw)[-_]IL$/i.test(v.lang) && v.localService) ??
    hebrew.find((v) => /^(he|iw)[-_]IL$/i.test(v.lang)) ??
    hebrew[0] ??
    null
  );
}

/**
 * Splits text into phrases of at most about `max` characters, at punctuation
 * where possible. Some browsers cut off long utterances, and phrases also
 * give the voice natural pauses.
 */
export function splitForSpeech(text: string, max = 160): string[] {
  const phrases = text
    .split(/(?<=[.,:;!?׃])\s+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const chunks: string[] = [];
  for (const phrase of phrases) {
    const last = chunks[chunks.length - 1];
    if (last !== undefined && last.length + 1 + phrase.length <= max) {
      chunks[chunks.length - 1] = `${last} ${phrase}`;
    } else {
      chunks.push(phrase);
    }
  }
  return chunks;
}

const synth = (): SpeechSynthesis | null =>
  typeof window !== "undefined" &&
  "speechSynthesis" in window &&
  typeof SpeechSynthesisUtterance !== "undefined"
    ? window.speechSynthesis
    : null;

// ----- Which text is being read, shared by every speaker button -----

let speakingId: string | null = null;
/** Kept referenced, or some browsers drop them and never say they've ended */
let queued: SpeechSynthesisUtterance[] = [];
const listeners = new Set<() => void>();

function setSpeakingId(id: string | null) {
  speakingId = id;
  listeners.forEach((l) => l());
}

export function stopSpeaking() {
  if (speakingId === null) return;
  queued = [];
  setSpeakingId(null);
  synth()?.cancel();
}

/** Reads `text` in Hebrew, stopping whatever was being read */
export function speakHebrew(id: string, text: string, voice: SpeechSynthesisVoice) {
  const speech = synth();
  if (!speech) return;
  speech.cancel();

  const utterances = splitForSpeech(text).map((chunk) => {
    const u = new SpeechSynthesisUtterance(chunk);
    u.lang = "he-IL";
    u.voice = voice;
    u.rate = 0.9;
    return u;
  });
  if (utterances.length === 0) return;

  queued = utterances;
  // Cancelling fires errors on the old utterances: ignore those
  const done = () => {
    if (queued === utterances) {
      queued = [];
      setSpeakingId(null);
    }
  };
  utterances[utterances.length - 1].onend = done;
  utterances.forEach((u) => (u.onerror = done));

  setSpeakingId(id);
  utterances.forEach((u) => speech.speak(u));
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The id of the text being read aloud, if any */
export function useSpeakingId(): string | null {
  return useSyncExternalStore(
    subscribe,
    () => speakingId,
    () => null
  );
}

/**
 * A Hebrew voice to read with, or null if this browser has none (then there's
 * nothing to offer: no falling back to another language). Voices often load
 * after the page does, so this follows `voiceschanged`.
 */
export function useHebrewVoice(): SpeechSynthesisVoice | null {
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null);

  useEffect(() => {
    const speech = synth();
    if (!speech) return;
    const update = () => setVoice(pickHebrewVoice(speech.getVoices()));
    update();
    speech.addEventListener?.("voiceschanged", update);
    return () => {
      speech.removeEventListener?.("voiceschanged", update);
      stopSpeaking();
    };
  }, []);

  return voice;
}
