import { PointerEvent, useCallback, useRef } from "react";

/** Furthest the element tilts each way, in degrees */
const MAX_TILT = 15;
/** Degrees of tilt per pixel dragged */
const SENSITIVITY = 0.25;

const clamp = (n: number) => Math.max(-MAX_TILT, Math.min(MAX_TILT, n));

/**
 * Lets the user tilt an element by dragging, like peeking around a hologram,
 * and springs it back on release. Spread `stageProps` on a container (which
 * should have a CSS `perspective` and `touch-action: pan-y`, so vertical
 * swipes still scroll) and put `ref` on the element to tilt.
 */
export function useTilt(enabled: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const start = useRef<{ id: number; x: number; y: number } | null>(null);

  const setTilt = (x: number, y: number, springBack: boolean) => {
    const el = ref.current;
    if (!el) return;
    el.style.transition = springBack
      ? "transform 0.7s cubic-bezier(0.34, 1.56, 0.64, 1)"
      : "transform 0.08s ease-out";
    el.style.transform =
      x === 0 && y === 0 ? "" : `rotateX(${x}deg) rotateY(${y}deg)`;
  };

  const onPointerDown = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      if (!enabled || start.current || e.button !== 0) return;
      start.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    },
    [enabled]
  );

  const onPointerMove = useCallback((e: PointerEvent<HTMLDivElement>) => {
    const s = start.current;
    if (!s || s.id !== e.pointerId) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    // Keep following the pointer once it's clearly a drag, even off the menorah
    if (Math.hypot(dx, dy) > 4 && !e.currentTarget.hasPointerCapture(e.pointerId)) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // The pointer is already gone; the next pointerup/cancel resets us
      }
    }
    setTilt(clamp(-dy * SENSITIVITY), clamp(dx * SENSITIVITY), false);
  }, []);

  const onPointerEnd = useCallback((e: PointerEvent<HTMLDivElement>) => {
    if (start.current?.id !== e.pointerId) return;
    start.current = null;
    setTilt(0, 0, true);
  }, []);

  return {
    ref,
    stageProps: enabled
      ? {
          onPointerDown,
          onPointerMove,
          onPointerUp: onPointerEnd,
          onPointerCancel: onPointerEnd,
        }
      : {},
  };
}
