import { PointerEvent, useCallback, useEffect, useRef } from "react";

/**
 * Where the light is, as the menorah sees it: `x` and `y` run from -1 (left,
 * top) to 1 (right, bottom), `active` from 0 (at rest) to 1 (being looked at
 * closely), and `lean` is how far the flames lean, in degrees.
 */
export interface HoloFrame {
  x: number;
  y: number;
  active: number;
  lean: number;
}

export const REST: HoloFrame = { x: 0, y: 0, active: 0, lean: 0 };

/** Furthest the menorah tilts each way, in degrees */
export const MAX_TILT = 12;

const clamp = (n: number, lo = -1, hi = 1) => Math.max(lo, Math.min(hi, n));

/** A damped spring, stepped by `dt` seconds towards `target` */
export interface Spring {
  x: number;
  v: number;
}

export function stepSpring(
  s: Spring,
  target: number,
  dt: number,
  stiffness: number,
  damping: number
): void {
  s.v += (stiffness * (target - s.x) - damping * s.v) * dt;
  s.x += s.v * dt;
}

/** Following the pointer: quick but not twitchy */
const FOLLOW = { stiffness: 140, damping: 20 };
/** Going back to rest: slower, settling with the slightest sway */
const RETURN = { stiffness: 45, damping: 9 };

/** Degrees the phone turns, from its resting angle, for a full tilt */
const GYRO_RANGE = 18;
/**
 * How quickly the resting angle follows how the phone is held, per reading
 * (~60 a second), so a new posture soon counts as neutral again
 */
const GYRO_DRIFT = 0.004;

/**
 * How a phone reading maps onto the menorah, relative to the resting angle
 * read first: tipping the top away leans it back, turning it right turns it
 * right. Accounts for the screen being turned to landscape.
 */
export function gyroToTilt(
  beta: number,
  gamma: number,
  rest: { beta: number; gamma: number },
  screenAngle = 0
): { x: number; y: number } {
  const db = beta - rest.beta;
  const dg = gamma - rest.gamma;
  const angle = ((screenAngle % 360) + 360) % 360;
  const [x, y] =
    angle === 90 ? [db, -dg] : angle === 180 ? [-dg, -db] : angle === 270 ? [-db, dg] : [dg, db];
  return { x: clamp(x / GYRO_RANGE), y: clamp(y / GYRO_RANGE) };
}

type Permission = () => Promise<"granted" | "denied">;
/** How to ask to read the phone's tilt, where it has to be asked (iOS) */
const askPermission = (): Permission | undefined =>
  typeof DeviceOrientationEvent !== "undefined" &&
  typeof (DeviceOrientationEvent as unknown as { requestPermission?: Permission })
    .requestPermission === "function"
    ? (DeviceOrientationEvent as unknown as { requestPermission: Permission })
        .requestPermission
    : undefined;

/**
 * Tilts an element towards the pointer like a holographic card, and on phones
 * with the phone itself, springing back when let go. Spread `stageProps` on a
 * container (with `touch-action: pan-y`, so vertical swipes still scroll),
 * and put `ref` on the element to tilt, inside a parent with a `perspective`.
 *
 * Every frame the tilt is written straight to the element's style, and
 * `paint` is called to move the lighting; nothing re-renders.
 */
export function useHolo(enabled: boolean, paint: (frame: HoloFrame) => void) {
  const ref = useRef<HTMLDivElement>(null);
  const paintRef = useRef(paint);
  paintRef.current = paint;

  const state = useRef({
    x: { x: 0, v: 0 } as Spring,
    y: { x: 0, v: 0 } as Spring,
    active: { x: 0, v: 0 } as Spring,
    /** The pointer over or pressing the stage, if any */
    pointer: null as null | { id: number; x: number; y: number },
    gyro: null as null | { x: number; y: number },
    gyroRest: null as null | { beta: number; gamma: number },
    visible: true,
    frame: 0,
    last: 0,
    askedPermission: false,
  });

  const render = useCallback((f: HoloFrame) => {
    const el = ref.current;
    if (el) {
      el.style.transform =
        f.x === 0 && f.y === 0
          ? ""
          : `rotateX(${(-f.y * MAX_TILT).toFixed(3)}deg) rotateY(${(f.x * MAX_TILT).toFixed(3)}deg)`;
      el.style.setProperty("--holo-active", f.active.toFixed(3));
      el.style.setProperty("--holo-lean", `${f.lean.toFixed(2)}deg`);
    }
    paintRef.current(f);
  }, []);

  const tick = useCallback(
    (now: number) => {
      const s = state.current;
      const dt = Math.min((now - (s.last || now - 16)) / 1000, 1 / 30);
      s.last = now;
      const target = s.pointer ?? (s.visible ? s.gyro : null);
      const spring = target ? FOLLOW : RETURN;
      stepSpring(s.x, target?.x ?? 0, dt, spring.stiffness, spring.damping);
      stepSpring(s.y, target?.y ?? 0, dt, spring.stiffness, spring.damping);
      stepSpring(s.active, target ? 1 : 0, dt, 60, 16);
      // Flames trail behind a swing, and lean a little against the tilt
      const lean = clamp(-s.x.v * 4 - s.x.x * 4, -12, 12);

      // Once it's still, stop drawing until something moves (a browser seeing
      // the transform change every frame draws it blurrier)
      const goal = { x: target?.x ?? 0, y: target?.y ?? 0, active: target ? 1 : 0 };
      const still = (["x", "y", "active"] as const).every(
        (k) => Math.abs(s[k].x - goal[k]) < 0.001 && Math.abs(s[k].v) < 0.005
      );
      if (still) {
        s.x = { x: goal.x, v: 0 };
        s.y = { x: goal.y, v: 0 };
        s.active = { x: goal.active, v: 0 };
        s.frame = 0;
        s.last = 0;
        render(target ? { ...goal, lean: clamp(-goal.x * 4, -12, 12) } : REST);
        return;
      }
      render({ x: s.x.x, y: s.y.x, active: clamp(s.active.x, 0, 1), lean });
      s.frame = requestAnimationFrame(tick);
    },
    [render]
  );

  const wake = useCallback(() => {
    const s = state.current;
    if (!s.frame && typeof requestAnimationFrame === "function") {
      s.frame = requestAnimationFrame(tick);
    }
  }, [tick]);

  const onDeviceOrientation = useCallback(
    (e: DeviceOrientationEvent) => {
      if (e.beta === null || e.gamma === null) return;
      const s = state.current;
      // The first reading is how the phone is being held: call that neutral
      s.gyroRest ??= { beta: e.beta, gamma: e.gamma };
      s.gyroRest.beta += (e.beta - s.gyroRest.beta) * GYRO_DRIFT;
      s.gyroRest.gamma += (e.gamma - s.gyroRest.gamma) * GYRO_DRIFT;
      s.gyro = gyroToTilt(e.beta, e.gamma, s.gyroRest, screen.orientation?.angle ?? 0);
      if (s.visible) wake();
    },
    [wake]
  );

  useEffect(() => {
    if (!enabled) return;
    const s = state.current;
    // Only follow the phone while the menorah is on screen
    let observer: IntersectionObserver | undefined;
    if (ref.current && typeof IntersectionObserver === "function") {
      observer = new IntersectionObserver(([entry]) => {
        s.visible = entry.isIntersecting;
        wake();
      });
      observer.observe(ref.current);
    }
    // Most phones just send readings; iOS only once asked (see onClick)
    window.addEventListener("deviceorientation", onDeviceOrientation);
    return () => {
      observer?.disconnect();
      window.removeEventListener("deviceorientation", onDeviceOrientation);
      cancelAnimationFrame(s.frame);
      s.frame = 0;
      s.last = 0;
      s.pointer = null;
      s.gyro = null;
      s.gyroRest = null;
      s.x = { x: 0, v: 0 };
      s.y = { x: 0, v: 0 };
      s.active = { x: 0, v: 0 };
      render(REST);
    };
  }, [enabled, onDeviceOrientation, render, wake]);

  const follow = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      const box = e.currentTarget.getBoundingClientRect();
      if (!box.width || !box.height || !Number.isFinite(e.clientX + e.clientY)) return;
      state.current.pointer = {
        id: e.pointerId,
        x: clamp(((e.clientX - box.left) / box.width) * 2 - 1),
        y: clamp(((e.clientY - box.top) / box.height) * 2 - 1),
      };
      wake();
    },
    [wake]
  );

  const onPointerMove = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      const p = state.current.pointer;
      // A mouse hovering, or a finger or pen pressed down
      if (e.pointerType === "mouse" ? !p || p.id === e.pointerId : p?.id === e.pointerId) {
        follow(e);
      }
    },
    [follow]
  );

  const onPointerDown = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      if (e.pointerType !== "mouse") follow(e);
    },
    [follow]
  );

  const onPointerEnd = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      const s = state.current;
      // A mouse keeps hovering after a click; anything else lets go
      if (s.pointer?.id !== e.pointerId) return;
      if (e.pointerType === "mouse" && e.type === "pointerup") return;
      s.pointer = null;
      wake();
    },
    [wake]
  );

  /** iOS only lets a tap ask to read the phone's tilt */
  const onClick = useCallback(() => {
    const s = state.current;
    const ask = askPermission();
    if (!ask || s.askedPermission || s.gyro) return;
    s.askedPermission = true;
    ask
      .call(DeviceOrientationEvent)
      .then((answer) => {
        if (answer === "granted") {
          window.addEventListener("deviceorientation", onDeviceOrientation);
        }
      })
      .catch(() => {
        // Not allowed from here; dragging still tilts it
      });
  }, [onDeviceOrientation]);

  return {
    ref,
    stageProps: enabled
      ? {
          onPointerEnter: onPointerMove,
          onPointerMove,
          onPointerDown,
          onPointerUp: onPointerEnd,
          onPointerCancel: onPointerEnd,
          onPointerLeave: onPointerEnd,
          onClick,
        }
      : {},
  };
}
