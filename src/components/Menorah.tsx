import React, { FC, useEffect, useRef, useState } from "react";
import styled from "@emotion/styled";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import { HoloCard } from "./HoloCard/HoloCard";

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


// ----- Brass -----

/**
 * Polished brass mirrors a dark room with a light in it: a near-black core
 * and edges, a sharp, nearly white highlight towards the light (upper left),
 * and a band of warm light bounced back on the far edge. Shared by every
 * turned part, across its width.
 */
const BRASS_STOPS: [number, string][] = [
  [0, "#3a2a0e"],
  [0.07, "#7a5a22"],
  [0.17, "#b58a3e"],
  [0.27, "#e6c477"],
  [0.33, "#fbeabb"],
  [0.365, "#fffaea"],
  [0.4, "#f2d48a"],
  [0.49, "#b98d3f"],
  [0.6, "#7c5a1f"],
  [0.72, "#43300c"],
  [0.83, "#5a4216"],
  [0.92, "#a27a33"],
  [1, "#4b360f"],
];

/**
 * A polished tube is drawn as bands, from its dark edge in to its highlight:
 * each band's width (a fraction of the tube's), colour, and how far it sits
 * towards the light (a fraction of the tube's width). The last two are
 * the highlight and the bounced light on the far side.
 */
const BANDS: { w: number; color: string; off: number }[] = [
  { w: 1, color: "#3d2b0d", off: 0 },
  { w: 0.16, color: "#9a7330", off: -0.33 },
  { w: 0.8, color: "#6f511c", off: 0.07 },
  { w: 0.6, color: "#a27a33", off: 0.12 },
  { w: 0.4, color: "#d3a957", off: 0.16 },
  { w: 0.24, color: "#f1d68e", off: 0.19 },
  { w: 0.09, color: "#fff9e6", off: 0.21 },
];
/** Towards the light, upper left */
const LIGHT = { x: -0.55, y: -0.83 };
const TUBE_WIDTH = 2.8;

const bandTransform = (off: number) =>
  `translate(${(off * TUBE_WIDTH * LIGHT.x).toFixed(3)},${(off * TUBE_WIDTH * LIGHT.y).toFixed(3)})`;

const Defs = () => (
  <defs>
    <linearGradient id={`${ID}-brass`} x1="0" x2="1" y1="0" y2="0">
      {BRASS_STOPS.map(([offset, color]) => (
        <stop key={offset} offset={offset} stopColor={color} />
      ))}
    </linearGradient>
    {/* Knobs and rims: a ball of polished brass */}
    <radialGradient id={`${ID}-brass-ball`} cx="0.45" cy="0.4" r="0.62" fx="0.36" fy="0.3">
      <stop offset="0" stopColor="#fffaea" />
      <stop offset="0.14" stopColor="#f4d68e" />
      <stop offset="0.38" stopColor="#b88c3e" />
      <stop offset="0.68" stopColor="#5d4314" />
      <stop offset="0.88" stopColor="#3a290b" />
      <stop offset="1" stopColor="#8f6a2a" />
    </radialGradient>
    {/* Faces turned up to the light */}
    <linearGradient id={`${ID}-brass-top`} x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stopColor="#8d6a2b" />
      <stop offset="0.3" stopColor="#f6dfa4" />
      <stop offset="0.4" stopColor="#fff6dc" />
      <stop offset="0.7" stopColor="#c79c4c" />
      <stop offset="1" stopColor="#6a4d1a" />
    </linearGradient>
    {/* The round tops of the foot's tiers, seen from above */}
    <linearGradient id={`${ID}-brass-disc`} x1="0" x2="1" y1="0" y2="1">
      <stop offset="0" stopColor="#6a4d1a" />
      <stop offset="0.3" stopColor="#d9b263" />
      <stop offset="0.42" stopColor="#fff3cc" />
      <stop offset="0.55" stopColor="#d6ad5c" />
      <stop offset="0.8" stopColor="#7a5a20" />
      <stop offset="1" stopColor="#4a350f" />
    </linearGradient>
    <linearGradient id={`${ID}-wax`} x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stopColor="#b3a98f" />
      <stop offset="0.35" stopColor="#f7f3e6" />
      <stop offset="0.7" stopColor="#e2dac4" />
      <stop offset="1" stopColor="#9c927a" />
    </linearGradient>
    {/* The top of a lit candle, glowing through the wax */}
    <linearGradient id={`${ID}-wax-lit`} x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" stopColor="#ffd37a" stopOpacity="0.55" />
      <stop offset="1" stopColor="#ffd37a" stopOpacity="0" />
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
      <ellipse cx={x} cy={top} rx={3} ry={0.75} fill={url("brass-top")} />
      <path
        d={`M${x - 3},${top} A3,0.75 0 0 0 ${x + 3},${top}`}
        fill="none"
        stroke="#4a360f"
        strokeOpacity={0.6}
        strokeWidth={0.18}
      />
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
}

const candleTop = (top: number) => top - CANDLE_HEIGHT;
const wickTop = (top: number) => candleTop(top) - 1.3;

/** A candle, its top glowing if it's lit (its cup and flame are drawn apart) */
const Candle = ({ light, x, top, lit }: HolderProps) => {
  const ct = candleTop(top);
  return (
    <g
      className={`holder${lit ? " holder--lit" : ""}`}
      data-light={light}
      data-lit={lit}
    >
      <rect x={x - 1.5} y={ct} width={3} height={CANDLE_HEIGHT} fill={url("wax")} />
      {lit && (
        <rect className="wax-glow" x={x - 1.5} y={ct} width={3} height={3.2} fill={url("wax-lit")} />
      )}
      <ellipse cx={x} cy={ct} rx={1.5} ry={0.4} fill="#d9d1bd" />
      <line
        className="wick"
        x1={x}
        x2={x}
        y1={ct}
        y2={wickTop(top)}
        stroke="#2b2118"
        strokeWidth={0.45}
        strokeLinecap="round"
      />
    </g>
  );
};

/** A candle's flame and glow */
const Flame = ({ x, top, seed }: { x: number; top: number; seed: number }) => (
  <g transform={`translate(${x},${wickTop(top) + 0.6})`}>
    <circle className="glow" cy={-4.5} r={8} fill={url("glow")} />
    <g className="lean">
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
  </g>
);

const VIEWBOX = "0 -3 100 103";

// ----- The foot -----

/**
 * The foot is turned, seen from a little above: each tier is a short cylinder
 * whose round top shows as an ellipse this much flatter than a circle.
 */
const FOOT_VIEW = 0.17;

/**
 * One tier of the foot: a cylinder of radius `r` whose top face is centred on
 * (CX, top), `h` tall. Its front face is shaded like the stem, its top lit,
 * with a bright edge where it turns from top to front.
 */
const Tier = ({ top, r, h }: { top: number; r: number; h: number }) => {
  const ry = r * FOOT_VIEW;
  const l = CX - r;
  const rt = CX + r;
  return (
    <g>
      {/* Where it sits, a shadow on what's below */}
      <ellipse cx={CX} cy={top + h + 0.5} rx={r + 0.8} ry={ry + 0.5} fill="#1c1404" opacity={0.55} />
      <path
        d={`M${l},${top} L${l},${top + h} A${r},${ry} 0 0 0 ${rt},${top + h} L${rt},${top} A${r},${ry} 0 0 1 ${l},${top} Z`}
        fill={url("brass")}
      />
      <path
        d={`M${l + 0.3},${top + h} A${r - 0.3},${ry - 0.1} 0 0 0 ${rt - 0.3},${top + h}`}
        fill="none"
        stroke="#2a1e08"
        strokeWidth={0.5}
        strokeOpacity={0.7}
      />
      <ellipse cx={CX} cy={top} rx={r} ry={ry} fill={url("brass-disc")} />
      <path
        d={`M${l + 0.2},${top} A${r - 0.2},${ry - 0.05} 0 0 0 ${rt - 0.2},${top}`}
        fill="none"
        stroke="#fff6dc"
        strokeWidth={0.35}
        strokeOpacity={0.85}
      />
    </g>
  );
};

/** Lines and beads engraved round a tier's front, `y` down from its top */
const Engraving = ({ top, r, y }: { top: number; r: number; y: number[] }) => {
  const ry = r * FOOT_VIEW;
  const rr = r - 1.2;
  const beads = [0.18, 0.32, 0.5, 0.68, 0.82].map((t) => Math.PI * t);
  return (
    <g>
      {y.map((dy, i) => (
        <path
          key={dy}
          d={`M${CX - rr},${top + dy} A${rr},${ry} 0 0 0 ${CX + rr},${top + dy}`}
          fill="none"
          stroke={i === y.length - 1 ? "#f6ecc9" : "#3a2a0c"}
          strokeOpacity={i === y.length - 1 ? 0.3 : 0.8}
          strokeWidth={0.3}
        />
      ))}
      {beads.map((t) => (
        <circle
          key={t}
          cx={CX - rr * Math.cos(t)}
          cy={top + (y[0] + y[1]) / 2 + ry * Math.sin(t)}
          r={0.42}
          fill="#3a2a0c"
        />
      ))}
    </g>
  );
};

const PLINTH = { top: 91.4, r: 19, h: 3.6 };
const STEP = { top: 87.6, r: 13.6, h: 2.6 };
const BELL = { top: STEM_BOTTOM + 1, r: 9.6, base: 87.1 };

/** The turned foot: a flared bell on two stepped round tiers */
const Foot = () => {
  const bry = BELL.r * FOOT_VIEW;
  return (
    <g>
      <Tier {...PLINTH} />
      <Engraving top={PLINTH.top} r={PLINTH.r} y={[1.3, 2.3, 2.6]} />
      <Tier {...STEP} />
      {/* The bell, flaring from the stem down to the step */}
      <ellipse cx={CX} cy={BELL.base + 0.4} rx={BELL.r + 0.6} ry={bry + 0.4} fill="#1c1404" opacity={0.5} />
      <path
        d={`M${CX - 2.4},${BELL.top} C${CX - 2.6},${BELL.top + 2.6} ${CX - 5.8},${BELL.base - 1.1} ${CX - BELL.r},${BELL.base} A${BELL.r},${bry} 0 0 0 ${CX + BELL.r},${BELL.base} C${CX + 5.8},${BELL.base - 1.1} ${CX + 2.6},${BELL.top + 2.6} ${CX + 2.4},${BELL.top} Z`}
        fill={url("brass")}
      />
      <path
        d={`M${CX - BELL.r + 0.3},${BELL.base - 0.1} A${BELL.r - 0.3},${bry} 0 0 0 ${CX + BELL.r - 0.3},${BELL.base - 0.1}`}
        fill="none"
        stroke="#fff6dc"
        strokeOpacity={0.6}
        strokeWidth={0.35}
      />
      {/* A collar where the stem meets the foot */}
      <ellipse cx={CX} cy={STEM_BOTTOM + 0.4} rx={4.4} ry={1.9} fill="#2e2108" opacity={0.6} />
      <ellipse cx={CX} cy={STEM_BOTTOM} rx={4.2} ry={1.7} fill={url("brass-ball")} />
    </g>
  );
};

/**
 * Depth of each layer above the card, in CSS px: as the card turns, nearer
 * layers shift further, for parallax (see `--parallax-x/y` in HoloCard).
 */
const DEPTH = { body: 0, candles: 1.2, flames: 2.5 };

interface MenorahSvgProps {
  armStyle: ArmStyle;
  lit: Set<Light>;
  disco: boolean;
  onShamashTap?: () => void;
}

/**
 * The menorah, drawn as stacked layers: its shadow and brass body, the
 * candles in their cups, and the flames.
 */
const MenorahLayers = ({ armStyle, lit, disco, onShamashTap }: MenorahSvgProps) => {
  const shamashTop = ARM_TOP - SHAMASH_RAISE;
  const holders = [
    ...HOLDER_X.map((x, i) => ({ light: i as Light, x, top: ARM_TOP - CUP_HEIGHT, seed: i + 1 })),
    { light: "shamash" as Light, x: CX, top: shamashTop, seed: 0 },
  ];
  const hidden = { "aria-hidden": true, focusable: false } as const;
  const depth = (z: number) => ({ "--z": z }) as React.CSSProperties;
  return (
    <>
      {/* The stem and branches, which also give the stage its size */}
      <svg
        className="layer layer--body"
        xmlns="http://www.w3.org/2000/svg"
        viewBox={VIEWBOX}
        role="img"
        aria-label={`${disco ? "Disco menorah" : "Menorah"} with ${lit.size} light${lit.size === 1 ? "" : "s"} lit`}
        data-arms={armStyle}
      >
        <Defs />
        {/* Its shadow on the card, soft and wide, darkest right under it */}
        <ellipse cx={CX} cy={PLINTH.top + PLINTH.h + 0.6} rx={30} ry={4.2} fill={url("floor")} />
        <ellipse cx={CX} cy={PLINTH.top + PLINTH.h + 0.4} rx={21} ry={2.6} fill={url("floor")} />

        {/* Branches */}
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          {BANDS.map((band, b) => (
            <g key={b} transform={bandTransform(band.off)}>
              {ARM_OFFSETS.map((r) => (
                <path
                  key={r}
                  d={armPath(r, armStyle)}
                  stroke={band.color}
                  strokeWidth={TUBE_WIDTH * band.w}
                />
              ))}
            </g>
          ))}
        </g>

        {/* Stem, with a knob at each joint */}
        <rect
          x={CX - 2.2}
          y={shamashTop + CUP_HEIGHT - 0.5}
          width={4.4}
          height={STEM_BOTTOM - shamashTop - CUP_HEIGHT + 0.5}
          fill={url("brass")}
        />
        {JOINTS_Y.map((y) => (
          <g key={y}>
            <ellipse cx={CX} cy={y + 0.35} rx={3.7} ry={1.8} fill="#2e2108" opacity={0.6} />
            <ellipse cx={CX} cy={y} rx={3.6} ry={1.7} fill={url("brass-ball")} />
          </g>
        ))}

        <Foot />
      </svg>

      <svg className="layer" viewBox={VIEWBOX} style={depth(DEPTH.candles)} {...hidden}>
        {holders.map((h) => (
          <Candle key={h.light} {...h} lit={lit.has(h.light)} />
        ))}
        {holders.map((h) => (
          <Cup key={h.light} x={h.x} top={h.top} />
        ))}
      </svg>

      <svg className="layer layer--flames" viewBox={VIEWBOX} style={depth(DEPTH.flames)} {...hidden}>
        {holders.map(
          (h) => lit.has(h.light) && <Flame key={h.light} x={h.x} top={h.top} seed={h.seed} />
        )}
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
    </>
  );
};

const Art = styled.div`
  position: relative;

  .layer {
    display: block;
    width: 100%;
    height: auto;
    overflow: visible;
    pointer-events: none;
  }

  /* Every layer but the body sits exactly over it, a little nearer */
  .layer:not(.layer--body) {
    position: absolute;
    inset: 0;
    height: 100%;
    transform: translate(
      calc(var(--parallax-x, 0) * var(--z, 0) * 1px),
      calc(var(--parallax-y, 0) * var(--z, 0) * 1px)
    );
  }

  .shamash-target {
    pointer-events: all;
    -webkit-tap-highlight-color: transparent;
  }

  .lean {
    transform-box: fill-box;
    transform-origin: 50% 100%;
    transform: skewX(var(--holo-lean, 0deg));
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
  &.disco .layer {
    animation: menorah-disco 3s linear infinite;
  }

  &.disco .flicker {
    animation-duration: 0.5s;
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
    &.disco .layer {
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

/** Tonight's menorah, lighting up candle by candle, on a holographic card */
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
  const artRef = useRef<HTMLDivElement>(null);

  const onAllLitRef = useRef(onAllLit);
  onAllLitRef.current = onAllLit;
  useEffect(() => {
    if (total === 0 || litCount < total) return;
    const timer = setTimeout(
      () => onAllLitRef.current?.(artRef.current?.getBoundingClientRect()),
      reducedMotion ? 0 : IGNITE_DURATION + 150
    );
    return () => clearTimeout(timer);
  }, [litCount, total, reducedMotion]);

  return (
    <HoloCard interactive={!reducedMotion}>
      <Art ref={artRef} className={disco ? "disco" : undefined}>
        {/* Chabad follow the Rambam's drawing, with straight branches */}
        <MenorahLayers
          armStyle={nusach === "chabad" ? "straight" : "curved"}
          lit={lit}
          disco={disco}
          onShamashTap={onShamashTap}
        />
      </Art>
    </HoloCard>
  );
};
