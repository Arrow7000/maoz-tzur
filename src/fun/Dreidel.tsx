import React, { useEffect, useRef, useState } from "react";
import { IconButton } from "@mui/material";
import "./Dreidel.css";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import {
  browserTimeZone,
  DREIDEL_FACES,
  DreidelFace,
  dreidelOutcome,
  spinDreidel,
  usesPe,
} from "./dreidelGame";
import type { ShowToast } from "./Toast";
import type { Dreidel3D } from "./dreidel3d";

/** When the flat dreidel's letter changes during a spin, slowing down (ms) */
const SPIN_STEPS = [0, 70, 150, 240, 340, 460, 600, 760, 950, 1180, 1450];
const FLAT_SPIN_DURATION = 1700;
/** The 3D spin, from the flick to coming to rest */
const SPIN_DURATION = 2400;

/** The 3D dreidel needs WebGL 2 (three.js does) */
function hasWebGL2(): boolean {
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch {
    return false;
  }
}

/**
 * Loads the 3D dreidel into `canvas` once it's near the screen, if the
 * browser can draw it. Until then (or if it can't) there's the flat one.
 */
function useDreidel3D(
  canvas: React.RefObject<HTMLCanvasElement>,
  pe: boolean,
  /** The face showing when it loads */
  face: React.RefObject<DreidelFace>
): Dreidel3D | null {
  const [dreidel, setDreidel] = useState<Dreidel3D | null>(null);

  useEffect(() => {
    const el = canvas.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    let cancelled = false;
    let made: Dreidel3D | null = null;

    const load = () => {
      if (!hasWebGL2()) return;
      import("./dreidel3d")
        .then(({ createDreidel3D }) =>
          createDreidel3D(el, {
            pe,
            face: face.current ?? "gimmel",
            onLost: () => setDreidel(null),
          })
        )
        .then((d) => {
          if (cancelled) d.dispose();
          else setDreidel((made = d));
        })
        .catch(() => {
          // Keep the flat dreidel
        });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          observer.disconnect();
          load();
        }
      },
      { rootMargin: "600px 0px" }
    );
    observer.observe(el);
    return () => {
      cancelled = true;
      observer.disconnect();
      made?.dispose();
    };
  }, [canvas, pe, face]);

  return dreidel;
}

/** A dreidel to tap and spin; the result is announced in a toast */
export default function Dreidel({ showToast }: { showToast: ShowToast }) {
  const reducedMotion = usePrefersReducedMotion();
  const [pe] = useState(() => usesPe(browserTimeZone()));
  const [face, setFace] = useState<DreidelFace>("gimmel");
  const [spinning, setSpinning] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const canvas = useRef<HTMLCanvasElement>(null);
  const landedOn = useRef<DreidelFace>("gimmel");
  const dreidel3d = useDreidel3D(canvas, pe, landedOn);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const land = (result: DreidelFace) => {
    landedOn.current = result;
    setFace(result);
    setSpinning(false);
    const { letter, name, message } = dreidelOutcome(result, pe);
    showToast({ text: letter, lang: "he", detail: `${name}: ${message}` });
  };

  const spin = () => {
    if (spinning) return;
    const result = spinDreidel();
    if (reducedMotion) {
      dreidel3d?.show(result);
      land(result);
      return;
    }
    setSpinning(true);
    if (dreidel3d) {
      dreidel3d.spin(result, SPIN_DURATION);
      timers.current = [setTimeout(() => land(result), SPIN_DURATION)];
      return;
    }
    timers.current = [
      ...SPIN_STEPS.map((t, i) =>
        setTimeout(() => setFace(DREIDEL_FACES[(i + 1) % 4]), t)
      ),
      setTimeout(() => land(result), FLAT_SPIN_DURATION),
    ];
  };

  const { letter } = dreidelOutcome(face, pe);
  const hover = (on: boolean) => (e: React.PointerEvent) => {
    if (e.pointerType === "mouse" && !reducedMotion) dreidel3d?.hover(on);
  };

  return (
    <IconButton
      className={[
        "Dreidel",
        spinning && "Dreidel--spinning",
        dreidel3d && "Dreidel--3d",
      ]
        .filter(Boolean)
        .join(" ")}
      onClick={spin}
      // The 3D one answers a tap by spinning; no ripple over it
      disableRipple={!!dreidel3d}
      onPointerEnter={hover(true)}
      onPointerLeave={hover(false)}
      aria-label="Spin the dreidel"
      aria-disabled={spinning || undefined}
      title="Spin the dreidel"
      sx={{
        width: 112,
        height: 112,
        mb: 1,
        transition: (t) => t.transitions.create(["opacity", "background-color"]),
        "&.Dreidel--spinning": { cursor: "progress" },
        // The 3D one moves when hovered; no grey disc over it, hovered or
        // focused (the focus ring stays)
        "&.Dreidel--3d:hover, &.Dreidel--3d.Mui-focusVisible": { bgcolor: "transparent" },
      }}
    >
      <canvas ref={canvas} className="Dreidel__canvas" aria-hidden="true" />
      <svg className="Dreidel__flat" viewBox="0 0 40 56" aria-hidden="true">
        <defs>
          <linearGradient id="dreidel-brass" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#5a4216" />
            <stop offset="0.3" stopColor="#c79c4c" />
            <stop offset="0.42" stopColor="#fbeabb" />
            <stop offset="0.6" stopColor="#b98d3f" />
            <stop offset="1" stopColor="#3a2a0e" />
          </linearGradient>
        </defs>
        <rect x="17" y="1" width="6" height="12" rx="3" fill="url(#dreidel-brass)" />
        <path
          d="M9,12 H31 Q34,12 34,15 V35 L21,53 Q20,54.5 19,53 L6,35 V15 Q6,12 9,12 Z"
          fill="url(#dreidel-brass)"
        />
        <rect x="10" y="16" width="20" height="18" rx="2" fill="#1b2056" />
        <text
          x="20"
          y="30.5"
          textAnchor="middle"
          fontSize="15"
          fontWeight="bold"
          fill="#f0cf86"
          className="Dreidel__letter"
        >
          {letter}
        </text>
      </svg>
    </IconButton>
  );
}
