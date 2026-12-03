import React, { FC, useCallback, useEffect, useRef, useState } from "react";
import styled from "@emotion/styled";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import { HoloFrame, MAX_TILT, useHolo } from "../hooks/useHolo";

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

/** A rect over the whole viewBox and then some, for the light to fill */
const COVER = { x: -8, y: -10, width: 116, height: 118 };

// ----- Holographic variants -----

/**
 * How the menorah catches the light when tilted: `brass` is polished metal
 * only, `glare` adds a hint of iridescence where the light falls, and `full`
 * is a holographic foil. Chosen with `?holo=` (remembered for the session),
 * for comparing them; `brass` otherwise.
 */
export type HoloVariant = "brass" | "glare" | "full";
const VARIANTS: HoloVariant[] = ["brass", "glare", "full"];
const VARIANT_KEY = "holo";

export function holoVariant(search: string, stored: string | null): HoloVariant {
  const fromUrl = new URLSearchParams(search).get(VARIANT_KEY);
  const pick = [fromUrl, stored].find((v) => VARIANTS.includes(v as HoloVariant));
  return (pick as HoloVariant | undefined) ?? "brass";
}

function readVariant(): HoloVariant {
  if (typeof window === "undefined") return "brass";
  try {
    const variant = holoVariant(
      window.location.search,
      sessionStorage.getItem(VARIANT_KEY)
    );
    if (new URLSearchParams(window.location.search).has(VARIANT_KEY)) {
      sessionStorage.setItem(VARIANT_KEY, variant);
    }
    return variant;
  } catch {
    return "brass";
  }
}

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
/** How far the highlight slides across a tube at full tilt (viewBox units) */
const TUBE_SHIFT = 0.5;

function bandTransform(off: number, f: HoloFrame): string {
  const shift = (off / 0.21) * TUBE_SHIFT;
  const x = off * TUBE_WIDTH * LIGHT.x + f.x * shift;
  const y = off * TUBE_WIDTH * LIGHT.y + f.y * shift;
  return `translate(${x.toFixed(3)},${y.toFixed(3)})`;
}

/** The iridescent and foil colours: soft, like light through a prism */
const RAINBOW = [
  "hsl(2,100%,73%)",
  "hsl(53,100%,69%)",
  "hsl(93,100%,69%)",
  "hsl(176,100%,76%)",
  "hsl(228,100%,74%)",
  "hsl(283,100%,73%)",
  "hsl(2,100%,73%)",
];

/** Glitter for the foil: a fixed scatter of specks, the same every load */
const SPECKS = (() => {
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  return Array.from({ length: 14 }, () => ({
    x: rand() * 10,
    y: rand() * 10,
    r: 0.08 + rand() * 0.16,
    o: 0.35 + rand() * 0.65,
  }));
})();

const Defs = ({ variant }: { variant: HoloVariant }) => (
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

    {/* The light falling where the pointer is (moved by paintLight) */}
    <radialGradient id={`${ID}-glare`} gradientUnits="userSpaceOnUse" cx="50" cy="52" r="46">
      <stop offset="0" stopColor="#fffaf0" stopOpacity="1" />
      <stop offset="0.22" stopColor="#fff3d6" stopOpacity="0.75" />
      <stop offset="0.5" stopColor="#fff3d6" stopOpacity="0" />
      <stop offset="0.75" stopColor="#000" stopOpacity="0.08" />
      <stop offset="1" stopColor="#000" stopOpacity="0.25" />
    </radialGradient>
    <radialGradient id={`${ID}-spot`} gradientUnits="userSpaceOnUse" cx="50" cy="52" r="34">
      <stop offset="0" stopColor="#fff" />
      <stop offset="0.5" stopColor="#888" />
      <stop offset="1" stopColor="#000" />
    </radialGradient>
    <mask id={`${ID}-spot-mask`} maskUnits="userSpaceOnUse" {...COVER}>
      <rect {...COVER} fill={url("spot")} />
    </mask>
    {variant !== "brass" && (
      <linearGradient
        id={`${ID}-rainbow`}
        gradientUnits="userSpaceOnUse"
        spreadMethod="repeat"
        x1="0"
        y1="0"
        x2={variant === "full" ? 34 : 26}
        y2={variant === "full" ? 46 : 20}
      >
        {RAINBOW.map((color, i) => (
          <stop key={i} offset={i / (RAINBOW.length - 1)} stopColor={color} />
        ))}
      </linearGradient>
    )}
    {variant === "full" && (
      <pattern id={`${ID}-specks`} patternUnits="userSpaceOnUse" width="10" height="10">
        {SPECKS.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff" opacity={s.o} />
        ))}
      </pattern>
    )}
  </defs>
);

/**
 * The light on one layer's brass, kept inside its outline (`shape`): a glare
 * that follows the pointer and, in the other variants, colour in it.
 */
const Sheen = ({ shape, variant }: { shape: string; variant: HoloVariant }) => (
  <g className="holo" pointerEvents="none">
    <mask
      id={`${ID}-${shape}-mask`}
      maskUnits="userSpaceOnUse"
      {...COVER}
      style={{ maskType: "alpha" }}
    >
      <use href={`#${ID}-${shape}`} />
    </mask>
    {variant === "full" && (
      <g className="holo-foil" mask={url(`${shape}-mask`)}>
        <rect {...COVER} fill={url("rainbow")} />
      </g>
    )}
    <g className="holo-glare" mask={url(`${shape}-mask`)}>
      <rect {...COVER} fill={url("glare")} />
    </g>
    {variant === "glare" && (
      <g className="holo-iris" mask={url(`${shape}-mask`)}>
        <rect {...COVER} fill={url("rainbow")} mask={url("spot-mask")} />
      </g>
    )}
    {variant === "full" && (
      <g className="holo-specks" mask={url(`${shape}-mask`)}>
        <rect {...COVER} fill={url("specks")} mask={url("spot-mask")} />
      </g>
    )}
  </g>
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

/**
 * Depth of each layer in front of the stem and branches, in CSS px: tilting
 * shifts nearer layers further, for parallax. (Shifted by paintLight rather
 * than with real 3D, which Chrome draws blurry.)
 */
const PERSPECTIVE = 700;
const DEPTH = { floor: -14, body: 0, candles: 6, flames: 14 };

interface MenorahSvgProps {
  armStyle: ArmStyle;
  lit: Set<Light>;
  disco: boolean;
  variant: HoloVariant;
  onShamashTap?: () => void;
}

/**
 * The menorah, drawn as stacked layers that tilt together: the shadow on the
 * floor, the brass body, the candles in their cups, and the flames.
 */
const MenorahLayers = ({ armStyle, lit, disco, variant, onShamashTap }: MenorahSvgProps) => {
  const shamashTop = ARM_TOP - SHAMASH_RAISE;
  const holders = [
    ...HOLDER_X.map((x, i) => ({ light: i as Light, x, top: ARM_TOP - CUP_HEIGHT, seed: i + 1 })),
    { light: "shamash" as Light, x: CX, top: shamashTop, seed: 0 },
  ];
  const hidden = { "aria-hidden": true, focusable: false } as const;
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
        <Defs variant={variant} />
        <g id={`${ID}-body`}>
          {/* Branches */}
          <g fill="none" strokeLinecap="round" strokeLinejoin="round">
            {BANDS.map((band, b) => (
              <g key={b} data-band={b} transform={bandTransform(band.off, { x: 0, y: 0, active: 0, lean: 0 })}>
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

          {/* Stepped, turned base with an engraved band */}
          <ellipse cx={CX} cy={STEM_BOTTOM} rx={5.2} ry={2} fill={url("brass-ball")} />
          <path
            d={`M${CX - 4.5},${STEM_BOTTOM + 1} L${CX + 4.5},${STEM_BOTTOM + 1} L${CX + 10},88 L${CX - 10},88 Z`}
            fill={url("brass")}
          />
          <rect x={CX - 14} y={87.6} width={28} height={3.6} rx={0.6} fill={url("brass")} />
          <rect x={CX - 13.6} y={87.6} width={27.2} height={0.6} rx={0.3} fill={url("brass-top")} />
          <rect x={CX - 19} y={91} width={38} height={5.4} rx={1} fill={url("brass")} />
          <rect x={CX - 18.5} y={91} width={37} height={0.7} rx={0.35} fill={url("brass-top")} />
          <rect x={CX - 19} y={95.8} width={38} height={0.6} rx={0.3} fill="#2a1e08" opacity={0.7} />
          <line x1={CX - 17} x2={CX + 17} y1={93.4} y2={93.4} stroke="#3a2a0c" strokeWidth={0.35} />
          <line x1={CX - 17} x2={CX + 17} y1={94.4} y2={94.4} stroke="#3a2a0c" strokeWidth={0.35} />
          <line x1={CX - 17} x2={CX + 17} y1={94.75} y2={94.75} stroke="#f6ecc9" strokeOpacity={0.35} strokeWidth={0.25} />
          {[-12, -6, 0, 6, 12].map((dx) => (
            <circle key={dx} cx={CX + dx} cy={93.9} r={0.45} fill="#3a2a0c" />
          ))}
        </g>
        <Sheen shape="body" variant={variant} />
      </svg>

      <svg className="layer" viewBox={VIEWBOX} data-z={DEPTH.floor} {...hidden}>
        <ellipse cx={CX} cy={97.6} rx={28} ry={2.2} fill={url("floor")} />
      </svg>

      <svg className="layer" viewBox={VIEWBOX} data-z={DEPTH.candles} {...hidden}>
        {holders.map((h) => (
          <Candle key={h.light} {...h} lit={lit.has(h.light)} />
        ))}
        <g id={`${ID}-cups`}>
          {holders.map((h) => (
            <Cup key={h.light} x={h.x} top={h.top} />
          ))}
        </g>
        <Sheen shape="cups" variant={variant} />
      </svg>

      <svg className="layer layer--flames" viewBox={VIEWBOX} data-z={DEPTH.flames} {...hidden}>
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

/**
 * Moves the light on the brass for a frame of tilt: the highlights slide
 * across the stem, cups and branches, and the glare follows the pointer.
 * Touches only SVG attributes, so nothing re-renders.
 */
function paintLight(root: HTMLElement | null, f: HoloFrame) {
  if (!root) return;
  const set = (selector: string, attr: string, value: string) =>
    root.querySelector(selector)?.setAttribute(attr, value);
  const t = (x: number, y: number) => `translate(${x.toFixed(4)} ${y.toFixed(4)})`;

  // Nearer layers shift further as it turns
  const sx = Math.sin((f.x * MAX_TILT * Math.PI) / 180);
  const sy = Math.sin((f.y * MAX_TILT * Math.PI) / 180);
  root.querySelectorAll<SVGSVGElement>("svg[data-z]").forEach((svg) => {
    const z = Number(svg.dataset.z);
    svg.style.transform =
      f.x === 0 && f.y === 0 ? "" : `translate(${(z * sx).toFixed(2)}px,${(z * sy).toFixed(2)}px)`;
  });

  set(`#${ID}-brass`, "gradientTransform", t(f.x * 0.12, 0));
  set(`#${ID}-brass-top`, "gradientTransform", t(f.x * 0.14, 0));
  set(`#${ID}-brass-ball`, "gradientTransform", t(f.x * 0.16, f.y * 0.14));
  root.querySelectorAll<SVGGElement>("[data-band]").forEach((g) => {
    g.setAttribute("transform", bandTransform(BANDS[Number(g.dataset.band)].off, f));
  });
  // The pointer's place on the menorah, in viewBox units
  const cx = (50 + f.x * 38).toFixed(2);
  const cy = (52 + f.y * 38).toFixed(2);
  for (const id of ["glare", "spot"]) {
    set(`#${ID}-${id}`, "cx", cx);
    set(`#${ID}-${id}`, "cy", cy);
  }
  set(`#${ID}-rainbow`, "gradientTransform", t(f.x * 22 + f.y * 9, f.y * 16));
  set(`#${ID}-specks`, "patternTransform", t(f.x * 1.3, f.y * 1.3));
}

const Stage = styled.div`
  width: 180px;
  max-width: 100%;
  margin: 0 auto;
  padding: 16px 0 0;
  /* Sideways drags tilt the menorah; vertical swipes still scroll */
  touch-action: pan-y;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;

  @media (min-width: 850px) {
    width: 210px;
  }
`;

const Scene = styled.div`
  perspective: ${PERSPECTIVE}px;
`;

const TiltBox = styled.div`
  position: relative;

  .layer {
    display: block;
    width: 100%;
    height: auto;
    overflow: visible;
    pointer-events: none;
  }

  /* Every layer but the body sits exactly over it */
  .layer:not(.layer--body) {
    position: absolute;
    inset: 0;
    height: 100%;
  }

  .shamash-target {
    pointer-events: all;
    -webkit-tap-highlight-color: transparent;
  }

  /* The light on the brass, only while it's being tilted */
  .holo-glare {
    mix-blend-mode: overlay;
    opacity: var(--holo-active, 0);
  }

  .holo-iris {
    mix-blend-mode: color-dodge;
    opacity: calc(var(--holo-active, 0) * 0.65);
  }

  .holo-foil {
    mix-blend-mode: color;
    opacity: calc(0.3 + var(--holo-active, 0) * 0.35);
  }

  .holo-specks {
    mix-blend-mode: color-dodge;
    opacity: calc(var(--holo-active, 0) * 0.9);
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

  /* (Not the wax's glow: animating anything in the candles' layer makes the
     browser draw it blurry while tilted) */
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

    .holo {
      display: none;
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
  const [variant] = useState(readVariant);
  const sceneRef = useRef<HTMLDivElement>(null);
  const paint = useCallback((f: HoloFrame) => paintLight(sceneRef.current, f), []);
  const holo = useHolo(!reducedMotion, paint);

  const onAllLitRef = useRef(onAllLit);
  onAllLitRef.current = onAllLit;
  useEffect(() => {
    if (total === 0 || litCount < total) return;
    const timer = setTimeout(
      () => onAllLitRef.current?.(sceneRef.current?.getBoundingClientRect()),
      reducedMotion ? 0 : IGNITE_DURATION + 150
    );
    return () => clearTimeout(timer);
  }, [litCount, total, reducedMotion]);

  return (
    <Stage {...holo.stageProps} data-holo={variant}>
      <Scene ref={sceneRef}>
        <TiltBox ref={holo.ref} className={disco ? "disco" : undefined}>
          {/* Chabad follow the Rambam's drawing, with straight branches */}
          <MenorahLayers
            armStyle={nusach === "chabad" ? "straight" : "curved"}
            lit={lit}
            disco={disco}
            variant={variant}
            onShamashTap={onShamashTap}
          />
        </TiltBox>
      </Scene>
    </Stage>
  );
};
