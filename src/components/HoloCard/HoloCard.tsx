import React, { FC, ReactNode, Ref, useState } from "react";
import styled from "@emotion/styled";
import { useHolo } from "../../hooks/useHolo";
import {
  FRAME_MASK,
  FRAME_SVG,
  GLITTER_SVG,
  INNER_RULE_SVG,
  NEBULA_SVG,
  STARS_ON_BLACK,
  STARS_SVG,
  svgUrl,
  WINDOW_MASK,
} from "./cardArt";

/**
 * The foils the card can be printed in, chosen with `?holo=` (remembered for
 * the session; `altart` is the default):
 *
 * - `rainbow`: a rainbow foil over the whole card, in bands that sweep across
 *   as it turns, over etched lines in the window
 * - `cosmos`: a galaxy in the window, its stars and clouds lighting up in
 *   colour, with glitter on the frame
 * - `radiant`: a crosshatched foil that glints in diamonds
 * - `gold`: gold leaf and glitter, over an engraved lattice of stars of David
 * - `altart`: rays of light from the shamash, the foil on everything but the
 *   menorah, which stays polished brass
 */
export type HoloStyle = "rainbow" | "cosmos" | "radiant" | "gold" | "altart";
export const HOLO_STYLES: HoloStyle[] = ["altart", "cosmos", "rainbow", "radiant", "gold"];
const DEFAULT_STYLE: HoloStyle = "altart";
const STYLE_KEY = "holo";

export function holoStyle(search: string, stored: string | null): HoloStyle {
  const fromUrl = new URLSearchParams(search).get(STYLE_KEY);
  const pick = [fromUrl, stored].find((v) => HOLO_STYLES.includes(v as HoloStyle));
  return (pick as HoloStyle | undefined) ?? DEFAULT_STYLE;
}

function readHoloStyle(): HoloStyle {
  if (typeof window === "undefined") return DEFAULT_STYLE;
  try {
    const style = holoStyle(window.location.search, sessionStorage.getItem(STYLE_KEY));
    if (new URLSearchParams(window.location.search).has(STYLE_KEY)) {
      sessionStorage.setItem(STYLE_KEY, style);
    }
    return style;
  } catch {
    return DEFAULT_STYLE;
  }
}

// ----- The foils' ingredients -----

const FRAME = svgUrl(FRAME_SVG);
const FRAME_ONLY = svgUrl(FRAME_MASK);
const WINDOW_ONLY = svgUrl(WINDOW_MASK);
const GLITTER = svgUrl(GLITTER_SVG);
const STARS = svgUrl(STARS_SVG);
const STARS_LIT = svgUrl(STARS_ON_BLACK);
const NEBULA = svgUrl(NEBULA_SVG);

/** A spectrum of soft, bright colours, as light splits on foil */
const SPECTRUM = [
  "hsl(352, 95%, 72%)",
  "hsl(40, 100%, 67%)",
  "hsl(95, 85%, 65%)",
  "hsl(172, 90%, 64%)",
  "hsl(218, 95%, 71%)",
  "hsl(278, 90%, 73%)",
];

/** Bands of the spectrum, each `space` wide, there and back, repeating */
function bands(angle: string, space: string, colors = SPECTRUM): string {
  const there = [...colors, colors[0]];
  return `repeating-linear-gradient(${angle}, ${there
    .map((c, i) => `${c} calc(${space} * ${i})`)
    .join(", ")})`;
}

/**
 * Bars of grey that step lighter then darker, for foils embossed with a
 * pattern of ridges (crossed, they glint in diamonds)
 */
function ridges(angle: string, bar: string): string {
  const greys = [8, 18, 32, 44, 54, 44, 32, 18, 8, 0];
  return `repeating-linear-gradient(${angle}, ${greys
    .map((g, i) => `hsl(0, 0%, ${g}%) calc(${bar} * ${i}), hsl(0, 0%, ${g}%) calc(${bar} * ${i + 1})`)
    .join(", ")})`;
}

/** A layer turned up from its resting amount to full as the card's looked at */
const shown = (rest: number, full = 1) =>
  `calc(${rest} + ${full - rest} * var(--card-opacity))`;

/** Shift a background by how far the pointer is from the middle, times `k` */
const shift = (k: number) =>
  `calc((var(--background-x) - 50%) * ${k} + 50%) calc((var(--background-y) - 50%) * ${k} + 50%)`;

/**
 * Bands of the spectrum (as `bands`, on a tile 4× the card) that slide `k`
 * times as far as the pointer moves. A plain 400% tile pushed that far shows
 * its edge as a hard line once the card's tilted, so they're drawn on a tile
 * big enough that a gentler shift moves them just as far.
 */
function sweep(angle: string, space: number, k: number) {
  // --background-x/y stay within 50% ± 14%, so a shift of 3 keeps the tile
  // within 8%..92% of its travel
  const gentle = 3;
  const size = 1 + (3 * k) / gentle;
  return {
    image: bands(angle, `${((space * 4) / size).toFixed(3)}%`),
    size: `${(size * 100).toFixed(1)}% ${(size * 100).toFixed(1)}%`,
    position: shift(gentle),
  };
}

const RAINBOW = sweep("115deg", 2.6, 4);
const RAYS = sweep("125deg", 3.5, 4.5);

const atPointer = "farthest-corner circle at var(--pointer-x) var(--pointer-y)";

const mask = (image: string) => `
  -webkit-mask-image: ${image};
  mask-image: ${image};
  -webkit-mask-size: 100% 100%;
  mask-size: 100% 100%;
`;

// ----- The card -----

const Stage = styled.div`
  position: relative;
  width: 250px;
  max-width: calc(100vw - 64px);
  margin: 0 auto;
  padding: 20px 0 8px;
  /* Sideways drags tilt the card; vertical swipes still scroll */
  touch-action: pan-y;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;

  @media (min-width: 600px) {
    width: 290px;
  }

  @media (min-width: 850px) {
    width: 320px;
  }
`;

const Scene = styled.div`
  perspective: 900px;
`;

/** Rest, when nobody's looking: lit from the upper left (see REST_LIGHT) */
const restingLight = `
  --pointer-x: 30%;
  --pointer-y: 22.5%;
  --background-x: 44.4%;
  --background-y: 42.3%;
  --pointer-from-center: 0.48;
  --pointer-from-left: 0.3;
  --pointer-from-top: 0.225;
  --card-opacity: 0;
  --parallax-x: 0;
  --parallax-y: 0;
`;

/** How thick the card is, in px, drawn as slices behind the face */
const EDGE = [1, 2, 3];

const Card = styled.div`
  ${restingLight}
  position: relative;
  aspect-ratio: 63 / 88;
  border-radius: 4.8% / 3.4%;
  transform-style: preserve-3d;

  .edge,
  .face {
    position: absolute;
    inset: 0;
    border-radius: inherit;
  }

  .edge {
    background: linear-gradient(135deg, #8a6526, #4a340d 50%, #7a5a22);
  }

  ${EDGE.map((z) => `.edge--${z} { transform: translateZ(-${z}px); }`).join("\n")}

  .face {
    overflow: hidden;
    isolation: isolate;
    transform: translateZ(0.01px);
    box-shadow:
      0 1px 2px rgba(0, 0, 0, 0.5),
      0 12px 28px -6px rgba(0, 0, 0, 0.75),
      0 0 0 0.5px rgba(255, 238, 190, 0.35);
  }

  .face > * {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }

  .window {
    background:
      radial-gradient(ellipse 60% 45% at 50% 40%, rgba(255, 190, 110, 0.13), transparent 70%),
      radial-gradient(ellipse 90% 70% at 50% 38%, #24245a 0%, #14143a 45%, #08081c 100%);
    ${mask(WINDOW_ONLY)}
  }

  .frame {
    background: ${FRAME} center / 100% 100% no-repeat;
  }

  .rule {
    background: ${svgUrl(INNER_RULE_SVG)} center / 100% 100% no-repeat;
  }

  /* The artwork, floating a little above the card */
  .art {
    inset: auto 8% 6.5% 8%;
    pointer-events: auto;
    transform: translate(calc(var(--parallax-x) * 5px), calc(var(--parallax-y) * 5px));
  }

  .glare {
    background-image: radial-gradient(
      ${atPointer},
      hsla(40, 100%, 97%, 0.75) 8%,
      hsla(40, 60%, 90%, 0.35) 25%,
      hsla(240, 40%, 8%, 0.45) 90%
    );
    mix-blend-mode: overlay;
    opacity: ${shown(0.35)};
  }

  /* ----- Rainbow: bands of colour over the whole card ----- */

  &[data-holo="rainbow"] {
    .window::after {
      content: "";
      position: absolute;
      inset: 0;
      background: repeating-linear-gradient(115deg, transparent 0 5px, rgba(140, 150, 255, 0.13) 5px 6px);
    }

    /* Bands of colour, brightest where the light falls, rippled by ridges */
    .s1 {
      background-image:
        ${ridges("-55deg", "0.7%")},
        ${RAINBOW.image},
        radial-gradient(${atPointer}, hsl(0, 0%, 100%) 0%, hsl(0, 0%, 62%) 30%, hsl(0, 0%, 8%) 90%);
      background-size: 300% 300%, ${RAINBOW.size}, 100% 100%;
      background-position: ${shift(-2.5)}, ${RAINBOW.position}, center;
      background-blend-mode: soft-light, multiply;
      mix-blend-mode: color-dodge;
      filter: brightness(0.8) contrast(1.15) saturate(0.95);
      opacity: ${shown(0.42)};
    }

    /* Iridescence on the navy, where the light falls */
    .s2 {
      background-image: ${RAINBOW.image};
      background-size: ${RAINBOW.size};
      background-position: ${RAINBOW.position};
      mix-blend-mode: screen;
      opacity: ${shown(0.1, 0.55)};
      ${mask(`radial-gradient(farthest-corner circle at var(--pointer-x) var(--pointer-y), #000 0%, rgba(0,0,0,0.35) 45%, transparent 85%)`)}
    }

    /* Glitter, in colour */
    .s3 {
      background-image: ${GLITTER}, ${RAINBOW.image}, radial-gradient(${atPointer}, #fff 0%, #555 40%, #222 90%);
      background-size: 30% auto, ${RAINBOW.size}, 100% 100%;
      background-position: ${shift(1.5)}, ${RAINBOW.position}, center;
      background-blend-mode: multiply, multiply;
      mix-blend-mode: color-dodge;
      opacity: ${shown(0.5, 1)};
    }

    .over {
      background-image: ${RAINBOW.image};
      background-size: ${RAINBOW.size};
      background-position: ${RAINBOW.position};
      mix-blend-mode: soft-light;
      opacity: ${shown(0.3, 0.6)};
    }
  }

  /* ----- Cosmos: a galaxy in the window ----- */

  &[data-holo="cosmos"] {
    .window::after {
      content: "";
      position: absolute;
      inset: 0;
      background:
        ${STARS} center / 34% auto,
        linear-gradient(160deg, rgba(110, 60, 210, 0.9), rgba(30, 110, 200, 0.8) 50%, rgba(200, 60, 160, 0.85)),
        ${NEBULA} center / 100% 100%;
      background-blend-mode: normal, multiply;
      opacity: 0.55;
      transform: translate(calc(var(--parallax-x) * -3px), calc(var(--parallax-y) * -3px)) scale(1.04);
    }

    /* Where the light falls, the galaxy's stars and clouds light up in colour */
    .s1 {
      background-image:
        ${NEBULA},
        ${bands("82deg", "3%")},
        radial-gradient(${atPointer}, hsla(180, 100%, 92%, 0.9) 0%, hsla(220, 40%, 40%, 0.5) 25%, #000 65%);
      background-size: 100% 100%, 400% 900%, 100% 100%;
      background-position: center, ${shift(3)}, center;
      background-blend-mode: overlay, multiply;
      mix-blend-mode: color-dodge;
      filter: brightness(1) contrast(1.3) saturate(1.3);
      opacity: ${shown(0.35)};
      ${mask(WINDOW_ONLY)}
    }

    /* Stars twinkling in colour, nearer than the clouds */
    .s2 {
      background-image: ${STARS_LIT}, ${bands("82deg", "3%")};
      background-size: 34% auto, 400% 900%;
      background-position:
        calc(50% + var(--parallax-x) * -6px) calc(50% + var(--parallax-y) * -6px),
        ${shift(3)};
      background-blend-mode: multiply;
      mix-blend-mode: plus-lighter;
      opacity: ${shown(0.35, 0.9)};
      ${mask(WINDOW_ONLY)}
    }

    /* Glitter on the brass */
    .s3 {
      background-image:
        ${GLITTER},
        ${GLITTER},
        ${bands("120deg", "5%")},
        radial-gradient(${atPointer}, hsla(0, 0%, 100%, 0.5) 0%, hsla(0, 0%, 0%, 0.7) 75%);
      background-size: 22% auto, 31% auto, 300% 300%, 100% 100%;
      background-position: 40% 45%, ${shift(1.4)}, ${shift(3)}, center;
      background-blend-mode: screen, screen, multiply;
      mix-blend-mode: color-dodge;
      filter: brightness(0.9) contrast(1.6) saturate(1.4);
      opacity: ${shown(0.35)};
      ${mask(FRAME_ONLY)}
    }

    .over {
      background-image: ${GLITTER}, ${bands("82deg", "3%")};
      background-size: 22% auto, 400% 900%;
      background-position: ${shift(1.4)}, ${shift(3)};
      background-blend-mode: multiply;
      mix-blend-mode: color-dodge;
      opacity: ${shown(0.1, 0.45)};
    }
  }

  /* ----- Radiant: crossed ridges that glint in diamonds ----- */

  &[data-holo="radiant"] {
    .window::after {
      content: "";
      position: absolute;
      inset: 0;
      background:
        repeating-linear-gradient(45deg, transparent 0 9px, rgba(160, 160, 255, 0.11) 9px 10px),
        repeating-linear-gradient(-45deg, transparent 0 9px, rgba(160, 160, 255, 0.11) 9px 10px);
    }

    .s1 {
      background-image:
        radial-gradient(farthest-corner ellipse at calc(var(--pointer-x) * 0.5 + 25%) calc(var(--pointer-y) * 0.5 + 25%), hsl(0, 0%, 96%) 15%, hsl(42, 70%, 62%) 130%),
        ${ridges("45deg", "0.55%")},
        ${ridges("-45deg", "0.55%")};
      background-size: 100% 100%, 210% 210%, 210% 210%;
      background-position: center, ${shift(1.6)}, ${shift(1.6)};
      background-blend-mode: exclusion, darken;
      mix-blend-mode: color-dodge;
      filter: brightness(0.7) contrast(2.2) saturate(1.8);
      opacity: ${shown(0.6)};
    }

    .s2 {
      background-image: ${bands("55deg", "6%", ["hsl(3, 95%, 82%)", "hsl(207, 100%, 82%)", "hsl(29, 100%, 82%)", "hsl(160, 100%, 82%)", "hsl(309, 94%, 84%)", "hsl(188, 95%, 82%)"])}, ${ridges("45deg", "0.55%")}, ${ridges("-45deg", "0.55%")};
      background-size: 400% 100%, 210% 210%, 210% 210%;
      background-position: ${shift(-3)}, ${shift(1.6)}, ${shift(1.6)};
      background-blend-mode: multiply, lighten;
      mix-blend-mode: screen;
      opacity: ${shown(0.2, 0.7)};
      ${mask(`radial-gradient(farthest-corner circle at var(--pointer-x) var(--pointer-y), #000 0%, rgba(0,0,0,0.4) 50%, transparent 90%)`)}
    }

    .s3 {
      background-image: ${GLITTER};
      background-size: 18% auto;
      background-position: ${shift(1.2)};
      mix-blend-mode: color-dodge;
      opacity: ${shown(0.4, 0.9)};
    }

    .over {
      background-image: ${bands("55deg", "6%")};
      background-size: 400% 100%;
      background-position: ${shift(-3)};
      mix-blend-mode: soft-light;
      opacity: ${shown(0.25, 0.5)};
    }
  }

  /* ----- Gold: gold leaf and glitter over a lattice of stars ----- */

  &[data-holo="gold"] {
    .window::after {
      content: "";
      position: absolute;
      inset: 0;
      /* Three sets of lines at 60° make a lattice of six-pointed stars */
      --line: rgba(225, 195, 129, 0.2);
      background:
        repeating-linear-gradient(0deg, transparent 0 13px, var(--line) 13px 14px),
        repeating-linear-gradient(60deg, transparent 0 13px, var(--line) 13px 14px),
        repeating-linear-gradient(120deg, transparent 0 13px, var(--line) 13px 14px);
      background-position: 0 7px, 0 0, 0 0;
    }

    .s1 {
      background-image:
        ${GLITTER},
        ${GLITTER},
        conic-gradient(from 0deg at var(--pointer-x) var(--pointer-y), ${SPECTRUM.join(", ")}, ${SPECTRUM[0]}),
        radial-gradient(${atPointer}, hsla(40, 10%, 0%, 0.95) 8%, hsla(40, 0%, 95%, 0.2) 90%);
      background-size: 30% auto, 41% auto, 100% 100%, 100% 100%;
      background-position: 45% 45%, ${shift(1.3)}, center, center;
      background-blend-mode: soft-light, hard-light, overlay;
      mix-blend-mode: color-dodge;
      filter: brightness(calc(0.45 + var(--pointer-from-center) * 0.25)) contrast(1.1) saturate(2.4);
      opacity: ${shown(0.7)};
    }

    /* Gold leaf, brightest where the light falls */
    .s2 {
      background-image:
        linear-gradient(45deg, hsl(42, 95%, 48%), hsl(50, 100%, 70%) 40%, hsl(38, 90%, 45%) 70%, hsl(52, 100%, 75%)),
        radial-gradient(${atPointer}, hsla(40, 30%, 92%, 1) 8%, hsl(0, 0%, 0%) 65%);
      background-size: 300% 300%, 100% 100%;
      background-position: ${shift(-2)}, center;
      background-blend-mode: multiply;
      mix-blend-mode: screen;
      opacity: ${shown(0.3, 0.9)};
    }

    .s3 {
      background-image: ${GLITTER};
      background-size: 34% auto;
      background-position: calc(50% + var(--parallax-x) * 2px) calc(50% + var(--parallax-y) * 2px);
      mix-blend-mode: color-dodge;
      filter: brightness(calc(0.7 + var(--pointer-from-center) * 0.6)) contrast(1.4);
      opacity: ${shown(0.6, 1)};
    }

    .over {
      background-image: ${GLITTER};
      background-size: 20% auto;
      background-position: ${shift(1.3)};
      mix-blend-mode: color-dodge;
      opacity: ${shown(0.2, 0.6)};
    }
  }

  /* ----- Alt art: rays of light, and the foil on all but the menorah ----- */

  &[data-holo="altart"] {
    .window::after {
      content: "";
      position: absolute;
      inset: 0;
      background:
        radial-gradient(circle at 50% 37%, rgba(255, 214, 150, 0.35) 0%, rgba(255, 190, 110, 0.12) 18%, transparent 45%),
        repeating-conic-gradient(from 0deg at 50% 37%, rgba(150, 150, 255, 0.16) 0deg 3deg, transparent 3deg 9deg),
        repeating-radial-gradient(circle at 50% 37%, transparent 0 22px, rgba(225, 195, 129, 0.1) 22px 23px);
    }

    .s1 {
      background-image:
        repeating-conic-gradient(from 0deg at 50% 37%, hsl(0, 0%, 55%) 0deg 3deg, hsl(0, 0%, 15%) 3deg 9deg),
        ${RAYS.image},
        radial-gradient(${atPointer}, hsla(0, 0%, 100%, 0.55) 0%, hsla(0, 0%, 0%, 0.65) 80%);
      background-size: 100% 100%, ${RAYS.size}, 100% 100%;
      background-position: center, ${RAYS.position}, center;
      background-blend-mode: overlay, multiply;
      mix-blend-mode: color-dodge;
      filter: brightness(1) contrast(1.6) saturate(1.5);
      opacity: ${shown(0.4)};
    }

    .s2 {
      background-image: ${RAYS.image};
      background-size: ${RAYS.size};
      background-position: ${RAYS.position};
      mix-blend-mode: screen;
      opacity: ${shown(0.2, 0.55)};
      ${mask(`radial-gradient(farthest-corner circle at var(--pointer-x) var(--pointer-y), #000 0%, rgba(0,0,0,0.4) 50%, transparent 90%)`)}
    }

    .s3 {
      background-image: ${GLITTER}, ${RAYS.image};
      background-size: 24% auto, ${RAYS.size};
      background-position: ${shift(1.5)}, ${RAYS.position};
      background-blend-mode: multiply;
      mix-blend-mode: color-dodge;
      opacity: ${shown(0.4, 0.9)};
    }

    /* The menorah stays plain brass */
    .over {
      display: none;
    }

    .glare {
      opacity: ${shown(0.25, 0.8)};
    }
  }
`;

/** A soft shadow on the page under the card, that shifts as it turns */
const Shadow = styled.div`
  position: absolute;
  left: 10%;
  right: 10%;
  bottom: 2px;
  height: 24px;
  border-radius: 50%;
  background: radial-gradient(closest-side, rgba(0, 0, 0, 0.55), transparent);
  filter: blur(6px);
  pointer-events: none;
`;

interface HoloCardProps {
  /** The artwork, which sits in the card's window */
  children: ReactNode;
  /** Whether it can be tilted (not under reduced motion) */
  interactive: boolean;
  /** The box the artwork sits in */
  artRef?: Ref<HTMLDivElement>;
  className?: string;
}

/**
 * A holographic art card: a brass frame with an engraved border and a navy
 * window for the artwork, printed in a foil (see `HoloStyle`) that catches the
 * light as you tilt it, with the pointer or by turning your phone.
 */
export const HoloCard: FC<HoloCardProps> = ({ children, interactive, artRef, className }) => {
  const [style] = useState(readHoloStyle);
  const holo = useHolo(interactive, { intro: true });
  return (
    <Stage {...holo.stageProps} className={className}>
      <Shadow />
      <Scene>
        <Card ref={holo.ref} data-holo={style} data-testid="holo-card">
          {EDGE.map((z) => (
            <div key={z} className={`edge edge--${z}`} />
          ))}
          <div className="face">
            <div className="window" />
            <div className="frame" />
            <div className="rule" />
            <div className="s1" />
            <div className="s2" />
            <div className="s3" />
            <div className="art" ref={artRef}>
              {children}
            </div>
            <div className="over" />
            <div className="glare" />
          </div>
        </Card>
      </Scene>
    </Stage>
  );
};
