import React, { FC, useEffect, useRef, useState } from "react";
import styled from "styled-components";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import { useTilt } from "../hooks/useTilt";

/**
 * Candle holders are numbered by position, 0 (leftmost) to 7 (rightmost), as
 * you face the menorah. The shamash sits raised in the middle.
 */
export type Light = "shamash" | number;

/**
 * The order tonight's lights are lit in: the newest candle (leftmost lit)
 * first, moving rightwards, and the shamash last, after a pause. Candles are
 * added from the right, so night N uses the N rightmost holders. Empty when
 * there's no night.
 */
export function lightingOrder(night: number | null): Light[] {
  if (night === null || !Number.isInteger(night) || night < 1 || night > 8) {
    return [];
  }
  const candles = Array.from({ length: night }, (_, i) => 8 - night + i);
  return [...candles, "shamash"];
}

/** Delay before the first candle lights, then the gap between each candle (ms) */
const FIRST_LIGHT_DELAY = 450;
const LIGHT_INTERVAL = 350;
/**
 * The longer pause after the last candle before the shamash lights, so it
 * reads as a different kind of light rather than one more candle (ms)
 */
const SHAMASH_PAUSE = 800;

/** When each of `lightingOrder(night)` lights, in ms after load */
export function lightingTimes(night: number | null): number[] {
  return lightingOrder(night).map((light, i) =>
    light === "shamash"
      ? FIRST_LIGHT_DELAY + (i - 1) * LIGHT_INTERVAL + SHAMASH_PAUSE
      : FIRST_LIGHT_DELAY + i * LIGHT_INTERVAL
  );
}

/**
 * How many of `lightingOrder(night)` are lit so far. Steps through them one by
 * one on load and whenever the night changes; all at once under reduced motion.
 */
function useLitCount(night: number | null, reducedMotion: boolean): number {
  const total = lightingOrder(night).length;
  const [litCount, setLitCount] = useState(reducedMotion ? total : 0);

  useEffect(() => {
    if (reducedMotion) {
      setLitCount(total);
      return;
    }
    setLitCount(0);
    const timers = lightingTimes(night).map((ms, i) =>
      setTimeout(() => setLitCount(i + 1), ms)
    );
    return () => timers.forEach(clearTimeout);
  }, [night, total, reducedMotion]);

  return litCount;
}

// ----- Geometry (viewBox units; the menorah is 100 wide) -----

const CX = 50;
/** Horizontal distance of each pair of branches from the stem, inner first */
const ARM_OFFSETS = [14.5, 23, 31.5, 40];
/** Branch tips, where the cups sit */
const ARM_TOP = 30;
/** Curved branches are half-ellipses this much flatter than a semicircle */
const ARM_DEPTH = 0.95;
const STEM_BOTTOM = 81;

/** x of each candle holder, left to right */
const HOLDER_X = [
  ...[...ARM_OFFSETS].reverse().map((r) => CX - r),
  ...ARM_OFFSETS.map((r) => CX + r),
];

const CUP_HEIGHT = 4;
const CANDLE_HEIGHT = 9;
/** How far the shamash's cup sits above the others */
const SHAMASH_RAISE = 7;

type ArmStyle = "curved" | "straight";

/** One pair of branches, from the left tip, down to the stem, up to the right */
function armPath(r: number, style: ArmStyle): string {
  const left = `${CX - r},${ARM_TOP}`;
  const right = `${CX + r},${ARM_TOP}`;
  return style === "curved"
    ? `M${left} A${r},${r * ARM_DEPTH} 0 0 0 ${right}`
    : `M${left} L${CX},${ARM_TOP + r * ARM_DEPTH} L${right}`;
}

/** Where each pair of branches meets the stem */
const JOINTS_Y = ARM_OFFSETS.map((r) => ARM_TOP + r * ARM_DEPTH);

/** Gradients etc. are prefixed so two menorahs on a page can't clash */
const ID = "menorah";
const url = (name: string) => `url(#${ID}-${name})`;

const Defs = () => (
  <defs>
    {/* Brushed brass, lit from the upper left */}
    <linearGradient id={`${ID}-brass`} x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stopColor="#6a5530" />
      <stop offset="0.3" stopColor="#c8ac6c" />
      <stop offset="0.42" stopColor="#f4e8c2" />
      <stop offset="0.6" stopColor="#c3a463" />
      <stop offset="1" stopColor="#5e4a29" />
    </linearGradient>
    <linearGradient id={`${ID}-brass-v`} x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" stopColor="#f0e2b6" />
      <stop offset="0.45" stopColor="#bfa262" />
      <stop offset="1" stopColor="#6e5933" />
    </linearGradient>
    <linearGradient id={`${ID}-wax`} x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stopColor="#bdb39b" />
      <stop offset="0.4" stopColor="#fbf8ef" />
      <stop offset="0.7" stopColor="#e7e0cd" />
      <stop offset="1" stopColor="#a99f88" />
    </linearGradient>
    <radialGradient id={`${ID}-flame`} cx="0.5" cy="0.78" r="0.75">
      <stop offset="0" stopColor="#fffdf0" />
      <stop offset="0.3" stopColor="#ffe58a" />
      <stop offset="0.7" stopColor="#ffad33" />
      <stop offset="1" stopColor="#e2601a" />
    </radialGradient>
    <radialGradient id={`${ID}-glow`}>
      <stop offset="0" stopColor="#ffcf7a" stopOpacity="0.55" />
      <stop offset="0.45" stopColor="#ffb347" stopOpacity="0.18" />
      <stop offset="1" stopColor="#ffb347" stopOpacity="0" />
    </radialGradient>
    <radialGradient id={`${ID}-floor`}>
      <stop offset="0" stopColor="#000" stopOpacity="0.55" />
      <stop offset="1" stopColor="#000" stopOpacity="0" />
    </radialGradient>
  </defs>
);

/** A tulip-shaped cup whose rim is at (x, top) */
const Cup = ({ x, top }: { x: number; top: number }) => {
  const b = top + CUP_HEIGHT;
  return (
    <g>
      <path
        d={`M${x - 3},${top} L${x + 3},${top} Q${x + 2.6},${b - 0.8} ${x + 0.9},${b} L${x - 0.9},${b} Q${x - 2.6},${b - 0.8} ${x - 3},${top} Z`}
        fill={url("brass")}
      />
      <ellipse cx={x} cy={top} rx={3} ry={0.75} fill={url("brass-v")} />
    </g>
  );
};

/** Flame shape, its base at the origin. Pointing up */
const FLAME_PATH =
  "M0,-8.5 C1.2,-5.8 2.4,-3.7 2.4,-2 A2.4,2.4 0 0 1 -2.4,-2 C-2.4,-3.7 -1.2,-5.8 0,-8.5 Z";

interface HolderProps {
  light: Light;
  x: number;
  /** Rim of the cup */
  top: number;
  lit: boolean;
  /** Varies the flicker so the flames don't move in step */
  seed: number;
}

/** A cup with a candle in it, and a flame if it's lit */
const Holder = ({ light, x, top, lit, seed }: HolderProps) => {
  const candleTop = top - CANDLE_HEIGHT;
  const wickTop = candleTop - 1.3;
  return (
    <g
      className={`holder${lit ? " holder--lit" : ""}`}
      data-light={light}
      data-lit={lit}
    >
      <rect
        x={x - 1.5}
        y={candleTop}
        width={3}
        height={CANDLE_HEIGHT}
        fill={url("wax")}
      />
      <ellipse cx={x} cy={candleTop} rx={1.5} ry={0.4} fill="#d9d1bd" />
      <line
        className="wick"
        x1={x}
        x2={x}
        y1={candleTop}
        y2={wickTop}
        stroke="#2b2118"
        strokeWidth={0.45}
        strokeLinecap="round"
      />
      <Cup x={x} top={top} />
      {lit && (
        <g transform={`translate(${x},${wickTop + 0.6})`}>
          <circle className="glow" cy={-4.5} r={8} fill={url("glow")} />
          <g className="flame">
            <g
              className="flicker"
              style={{
                animationDuration: `${1.7 + (seed % 4) * 0.23}s`,
                animationDelay: `${-seed * 0.61}s`,
              }}
            >
              <path d={FLAME_PATH} fill={url("flame")} />
              <ellipse cy={-2} rx={0.8} ry={1.4} fill="#fff" opacity={0.85} />
            </g>
          </g>
        </g>
      )}
    </g>
  );
};

/** A tube of brass along `d`: a soft shadow, the body, and a highlight */
const Tube = ({ d, width }: { d: string; width: number }) => (
  <g fill="none" strokeLinejoin="round" strokeLinecap="round">
    <path
      d={d}
      stroke="#000"
      strokeOpacity={0.35}
      strokeWidth={width}
      transform="translate(0.5,0.8)"
    />
    <path d={d} stroke="#a2874f" strokeWidth={width} />
    <path
      d={d}
      stroke="#f3e6bd"
      strokeOpacity={0.7}
      strokeWidth={width * 0.32}
      transform="translate(-0.35,-0.45)"
    />
  </g>
);

const MenorahSvg = ({
  armStyle,
  lit,
  disco,
  onShamashTap,
}: {
  armStyle: ArmStyle;
  lit: Set<Light>;
  disco: boolean;
  onShamashTap?: () => void;
}) => {
  const shamashTop = ARM_TOP - SHAMASH_RAISE;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 -3 100 103"
      role="img"
      aria-label={`${disco ? "Disco menorah" : "Menorah"} with ${lit.size} light${lit.size === 1 ? "" : "s"} lit`}
      data-arms={armStyle}
    >
      <Defs />

      {/* Shadow on the floor */}
      <ellipse cx={CX} cy={97.6} rx={28} ry={2.2} fill={url("floor")} />

      {/* Branches */}
      {ARM_OFFSETS.map((r) => (
        <Tube key={r} d={armPath(r, armStyle)} width={2.8} />
      ))}

      {/* Stem, with a knob at each joint */}
      <rect
        x={CX - 2.2}
        y={shamashTop + CUP_HEIGHT - 0.5}
        width={4.4}
        height={STEM_BOTTOM - shamashTop - CUP_HEIGHT + 0.5}
        fill={url("brass")}
      />
      {JOINTS_Y.map((y) => (
        <ellipse
          key={y}
          cx={CX}
          cy={y}
          rx={3.6}
          ry={1.7}
          fill={url("brass")}
        />
      ))}

      {/* Stepped base with an engraved band */}
      <g>
        <ellipse cx={CX} cy={STEM_BOTTOM} rx={5.2} ry={2} fill={url("brass")} />
        <path
          d={`M${CX - 4.5},${STEM_BOTTOM + 1} L${CX + 4.5},${STEM_BOTTOM + 1} L${CX + 10},88 L${CX - 10},88 Z`}
          fill={url("brass")}
        />
        <rect x={CX - 14} y={87.6} width={28} height={3.6} rx={0.6} fill={url("brass")} />
        <rect x={CX - 19} y={91} width={38} height={5.4} rx={1} fill={url("brass")} />
        <line x1={CX - 13.6} x2={CX + 13.6} y1={87.9} y2={87.9} stroke="#f6ecc9" strokeOpacity={0.6} strokeWidth={0.35} />
        <line x1={CX - 18.5} x2={CX + 18.5} y1={91.3} y2={91.3} stroke="#f6ecc9" strokeOpacity={0.6} strokeWidth={0.35} />
        <line x1={CX - 17} x2={CX + 17} y1={93.4} y2={93.4} stroke="#4a3b20" strokeWidth={0.35} />
        <line x1={CX - 17} x2={CX + 17} y1={94.4} y2={94.4} stroke="#4a3b20" strokeWidth={0.35} />
        <line x1={CX - 17} x2={CX + 17} y1={94.75} y2={94.75} stroke="#f6ecc9" strokeOpacity={0.4} strokeWidth={0.3} />
        {[-12, -6, 0, 6, 12].map((dx) => (
          <circle key={dx} cx={CX + dx} cy={93.9} r={0.45} fill="#4a3b20" />
        ))}
      </g>

      {/* Candles */}
      {HOLDER_X.map((x, i) => (
        <Holder key={i} light={i} x={x} top={ARM_TOP - CUP_HEIGHT} lit={lit.has(i)} seed={i + 1} />
      ))}
      <Holder
        light="shamash"
        x={CX}
        top={shamashTop}
        lit={lit.has("shamash")}
        seed={0}
      />
      {/* A generous, invisible tap target for the shamash (an easter egg) */}
      {onShamashTap && (
        <rect
          className="shamash-target"
          data-testid="shamash"
          x={CX - 5}
          y={shamashTop - CANDLE_HEIGHT - 9}
          width={10}
          height={CANDLE_HEIGHT + CUP_HEIGHT + 11}
          fill="transparent"
          onClick={onShamashTap}
        />
      )}
    </svg>
  );
};

const Stage = styled.div`
  width: 180px;
  max-width: 100%;
  margin: 0 auto;
  padding: 16px 0 0;
  perspective: 500px;
  /* Horizontal drags tilt the menorah; vertical swipes still scroll */
  touch-action: pan-y;
  user-select: none;
  -webkit-user-select: none;

  @media (min-width: 850px) {
    width: 210px;
  }
`;

const TiltBox = styled.div`
  transform-style: preserve-3d;
  will-change: transform;

  svg {
    display: block;
    width: 100%;
    height: auto;
    overflow: visible;
  }

  .flame {
    transform-box: fill-box;
    transform-origin: 50% 100%;
    animation: menorah-ignite 0.45s ease-out both;
  }

  .flicker {
    transform-box: fill-box;
    transform-origin: 50% 100%;
    animation: menorah-flicker 2s ease-in-out infinite;
  }

  .glow {
    animation:
      menorah-glow-in 0.6s ease-out both,
      menorah-glow 1.9s ease-in-out 0.6s infinite alternate;
  }

  .holder--lit .wick {
    stroke: #6b3a16;
  }

  @keyframes menorah-ignite {
    0% {
      transform: scale(0.15, 0.1);
      opacity: 0;
    }
    60% {
      transform: scale(1.1, 1.25);
      opacity: 1;
    }
    100% {
      transform: scale(1, 1);
      opacity: 1;
    }
  }

  @keyframes menorah-flicker {
    0%,
    100% {
      transform: scale(1, 1) skewX(0deg);
    }
    20% {
      transform: scale(0.96, 1.05) skewX(-2deg);
    }
    45% {
      transform: scale(1.03, 0.97) skewX(1.5deg);
    }
    70% {
      transform: scale(0.98, 1.04) skewX(-1deg);
    }
    85% {
      transform: scale(1.02, 0.98) skewX(0.8deg);
    }
  }

  @keyframes menorah-glow-in {
    from {
      opacity: 0;
    }
  }

  @keyframes menorah-glow {
    from {
      opacity: 0.75;
    }
    to {
      opacity: 1;
    }
  }

  /* Konami code / 7 taps on the shamash: a neon chanukiah cycling colours */
  &.disco svg {
    animation: menorah-disco 3s linear infinite;
  }

  &.disco .flicker {
    animation-duration: 0.5s;
  }

  .shamash-target {
    -webkit-tap-highlight-color: transparent;
  }

  @keyframes menorah-disco {
    from {
      filter: saturate(3) brightness(1.15) hue-rotate(0deg)
        drop-shadow(0 0 2px #ff3df5) drop-shadow(0 0 7px #2de2ff);
    }
    to {
      filter: saturate(3) brightness(1.15) hue-rotate(360deg)
        drop-shadow(0 0 2px #ff3df5) drop-shadow(0 0 7px #2de2ff);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .flame,
    .flicker,
    .glow {
      animation: none;
    }

    /* Neon, but holding still */
    &.disco svg {
      animation: none;
      filter: saturate(3) brightness(1.15) hue-rotate(250deg)
        drop-shadow(0 0 2px #ff3df5) drop-shadow(0 0 7px #2de2ff);
    }
  }
`;

interface MenorahProps {
  /** Tonight's night of Chanukah (1–8), or null when no candles are lit */
  night: number | null;
  nusach: Nusach;
  /**
   * Called once tonight's lights have all been lit (the shamash last) and
   * their flames have flared up, with where the menorah is on screen
   */
  onAllLit?: (rect: DOMRect | undefined) => void;
  /** Neon disco style (an easter egg) */
  disco?: boolean;
  /** Called when the shamash is tapped */
  onShamashTap?: () => void;
}

/** How long a flame takes to flare up, after it's lit (see menorah-ignite) */
const IGNITE_DURATION = 450;

export const Menorah: FC<MenorahProps> = ({
  night,
  nusach,
  onAllLit,
  disco = false,
  onShamashTap,
}) => {
  const reducedMotion = usePrefersReducedMotion();
  const litCount = useLitCount(night, reducedMotion);
  const total = lightingOrder(night).length;
  const lit = new Set(lightingOrder(night).slice(0, litCount));
  const tilt = useTilt(!reducedMotion);

  const onAllLitRef = useRef(onAllLit);
  onAllLitRef.current = onAllLit;
  useEffect(() => {
    if (total === 0 || litCount < total) return;
    const timer = setTimeout(
      () => onAllLitRef.current?.(tilt.ref.current?.getBoundingClientRect()),
      reducedMotion ? 0 : IGNITE_DURATION + 150
    );
    return () => clearTimeout(timer);
  }, [litCount, total, reducedMotion]);

  return (
    <Stage {...tilt.stageProps}>
      <TiltBox ref={tilt.ref} className={disco ? "disco" : undefined}>
        {/* Chabad follow the Rambam's drawing, with straight branches */}
        <MenorahSvg
          armStyle={nusach === "chabad" ? "straight" : "curved"}
          lit={lit}
          disco={disco}
          onShamashTap={onShamashTap}
        />
      </TiltBox>
    </Stage>
  );
};
