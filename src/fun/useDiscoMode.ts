import { useCallback, useEffect, useRef, useState } from "react";
import { createSequenceDetector, createTapCounter } from "./konami";

/** Not while typing, e.g. in the city search */
const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

/**
 * Disco mode, for `duration` ms after the Konami code is typed or the
 * shamash is tapped 7 times in quick succession (call `onShamashTap`).
 * `onStart` is called each time it's (re)triggered.
 */
export function useDiscoMode(onStart?: () => void, duration = 60_000) {
  const [disco, setDisco] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const onStartRef = useRef(onStart);
  onStartRef.current = onStart;

  const start = useCallback(() => {
    clearTimeout(timer.current);
    setDisco(true);
    timer.current = setTimeout(() => setDisco(false), duration);
    onStartRef.current?.();
  }, [duration]);

  useEffect(() => {
    const detect = createSequenceDetector();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || isTyping(e.target)) return;
      if (detect(e.key)) start();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      clearTimeout(timer.current);
    };
  }, [start]);

  const tapCounter = useRef(createTapCounter());
  const onShamashTap = useCallback(() => {
    if (tapCounter.current(performance.now())) start();
  }, [start]);

  return { disco, onShamashTap };
}
