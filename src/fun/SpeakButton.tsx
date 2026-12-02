import React, { useEffect } from "react";
import { speakHebrew, stopSpeaking, useSpeakingId } from "./speech";

interface Props {
  /** Unique per paragraph on the page */
  id: string;
  text: string;
  voice: SpeechSynthesisVoice;
}

/** Reads a Hebrew paragraph aloud; tapping again stops it */
export function SpeakButton({ id, text, voice }: Props) {
  const speaking = useSpeakingId() === id;

  // Stop if the text changes (e.g. another nusach) or the button goes away
  useEffect(() => {
    if (!speaking) return;
    return () => stopSpeaking();
  }, [speaking, text]);

  return (
    <button
      type="button"
      className={`SpeakButton${speaking ? " SpeakButton--speaking" : ""}`}
      aria-label={speaking ? "Stop reading aloud" : "Read aloud in Hebrew"}
      aria-pressed={speaking}
      title={speaking ? "Stop" : "Read aloud"}
      onClick={() => (speaking ? stopSpeaking() : speakHebrew(id, text, voice))}
    >
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" />
        {speaking ? (
          <rect x="15" y="9" width="6" height="6" rx="1" fill="currentColor" />
        ) : (
          <g fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
            <path d="M15.5 9.5a3.5 3.5 0 0 1 0 5" />
            <path d="M18 7a7 7 0 0 1 0 10" />
          </g>
        )}
      </svg>
    </button>
  );
}
