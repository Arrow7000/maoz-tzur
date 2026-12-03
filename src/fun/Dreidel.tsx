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

/** When the letter showing changes during a spin, slowing down (ms) */
const SPIN_STEPS = [0, 70, 150, 240, 340, 460, 600, 760, 950, 1180, 1450];
const SPIN_DURATION = 1700;

/** A tiny dreidel to tap and spin; the result is announced in a toast */
export default function Dreidel({ showToast }: { showToast: ShowToast }) {
  const reducedMotion = usePrefersReducedMotion();
  const [pe] = useState(() => usesPe(browserTimeZone()));
  const [face, setFace] = useState<DreidelFace>("gimmel");
  const [spinning, setSpinning] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const land = (result: DreidelFace) => {
    setFace(result);
    setSpinning(false);
    const { letter, name, message } = dreidelOutcome(result, pe);
    showToast({ text: letter, lang: "he", detail: `${name}: ${message}` });
  };

  const spin = () => {
    if (spinning) return;
    const result = spinDreidel();
    if (reducedMotion) {
      land(result);
      return;
    }
    setSpinning(true);
    timers.current = [
      ...SPIN_STEPS.map((t, i) =>
        setTimeout(() => setFace(DREIDEL_FACES[(i + 1) % 4]), t)
      ),
      setTimeout(() => land(result), SPIN_DURATION),
    ];
  };

  const { letter } = dreidelOutcome(face, pe);

  return (
    <IconButton
      className={`Dreidel${spinning ? " Dreidel--spinning" : ""}`}
      onClick={spin}
      aria-label="Spin the dreidel"
      aria-disabled={spinning || undefined}
      title="Spin the dreidel"
      sx={{
        width: 56,
        height: 64,
        mb: 2,
        borderRadius: 1,
        opacity: 0.75,
        transition: (t) =>
          t.transitions.create(["opacity", "transform", "background-color"]),
        "&:hover, &.Mui-focusVisible": { opacity: 1, transform: "translateY(-2px)" },
        "&.Dreidel--spinning": { cursor: "progress" },
        "@media (prefers-reduced-motion: reduce)": {
          "&:hover, &.Mui-focusVisible": { transform: "none" },
        },
      }}
    >
      <svg viewBox="0 0 40 56" aria-hidden="true">
        <defs>
          <linearGradient id="dreidel-body" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="#5d6c99" />
            <stop offset="0.35" stopColor="#c4cff0" />
            <stop offset="0.5" stopColor="#eef2ff" />
            <stop offset="0.75" stopColor="#97a6d4" />
            <stop offset="1" stopColor="#4c5a85" />
          </linearGradient>
        </defs>
        <rect x="17.5" y="1" width="5" height="12" rx="2" fill="url(#dreidel-body)" />
        <path
          d="M9,12 H31 Q34,12 34,15 V35 L20,54 L6,35 V15 Q6,12 9,12 Z"
          fill="url(#dreidel-body)"
        />
        <text
          x="20"
          y="31"
          textAnchor="middle"
          fontSize="17"
          fontWeight="bold"
          fill="#223"
          className="Dreidel__letter"
        >
          {letter}
        </text>
      </svg>
    </IconButton>
  );
}
