/**
 * The card's printed artwork, drawn here as SVG so it can be used both as
 * images and as masks for the holographic layers: the brass frame with its
 * engraved guilloché border, the art window, and the foil textures (glitter,
 * stars, a nebula). All generated, so there are no image files to licence.
 *
 * The card is drawn in units of a tenth of a millimetre of a 63 × 88 mm card.
 */

export const CARD_W = 630;
export const CARD_H = 880;

/** Where the art window starts, from each edge of the card */
export const WINDOW_INSET = 40;
/** Size of the window's cut-in corners */
const NOTCH = 16;

/** As a CSS url() */
export const svgUrl = (svg: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;

const n = (v: number) => (Math.round(v * 100) / 100).toString();

/** A tiny repeatable random number generator, so the art is the same every load */
function random(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/**
 * The art window: a rectangle whose corners are cut in with quarter circles,
 * like an engraved certificate's.
 */
function windowPath(inset: number, notch: number): string {
  const l = inset;
  const t = inset;
  const r = CARD_W - inset;
  const b = CARD_H - inset;
  return [
    `M${l + notch},${t}`,
    `H${r - notch}`,
    `A${notch},${notch} 0 0 0 ${r},${t + notch}`,
    `V${b - notch}`,
    `A${notch},${notch} 0 0 0 ${r - notch},${b}`,
    `H${l + notch}`,
    `A${notch},${notch} 0 0 0 ${l},${b - notch}`,
    `V${t + notch}`,
    `A${notch},${notch} 0 0 0 ${l + notch},${t}`,
    "Z",
  ].join(" ");
}

/**
 * A point a distance `s` around a rounded rectangle `inset` in from the card's
 * edges, with its outward normal. Starts at the top left, going clockwise.
 */
function aroundRoundedRect(inset: number, radius: number) {
  const w = CARD_W - 2 * inset - 2 * radius;
  const h = CARD_H - 2 * inset - 2 * radius;
  const arc = (Math.PI / 2) * radius;
  const length = 2 * (w + h) + 4 * arc;
  const l = inset + radius;
  const t = inset + radius;
  const r = CARD_W - inset - radius;
  const b = CARD_H - inset - radius;
  // Sides and corners in turn: [length, point-at(distance along it)]
  const corner = (cx: number, cy: number, from: number) => (d: number) => {
    const a = from + d / radius;
    return { x: cx + radius * Math.cos(a), y: cy + radius * Math.sin(a), nx: Math.cos(a), ny: Math.sin(a) };
  };
  const parts: [number, (d: number) => { x: number; y: number; nx: number; ny: number }][] = [
    [w, (d) => ({ x: l + d, y: inset, nx: 0, ny: -1 })],
    [arc, corner(r, t, -Math.PI / 2)],
    [h, (d) => ({ x: CARD_W - inset, y: t + d, nx: 1, ny: 0 })],
    [arc, corner(r, b, 0)],
    [w, (d) => ({ x: r - d, y: CARD_H - inset, nx: 0, ny: 1 })],
    [arc, corner(l, b, Math.PI / 2)],
    [h, (d) => ({ x: inset, y: b - d, nx: -1, ny: 0 })],
    [arc, corner(l, t, Math.PI)],
  ];
  return {
    length,
    at(s: number) {
      let d = ((s % length) + length) % length;
      for (const [len, point] of parts) {
        if (d <= len) return point(d);
        d -= len;
      }
      return parts[0][1](0);
    },
  };
}

/**
 * The guilloché: interlaced waves running all the way round the border, like
 * the engraving on a banknote. Each strand is the band's centre line pushed in
 * and out by two sine waves, a phase apart from the next strand.
 */
function guilloche({
  inset,
  radius,
  amp,
  waves,
  strands,
}: {
  inset: number;
  radius: number;
  amp: number;
  waves: number;
  strands: number;
}): string {
  const path = aroundRoundedRect(inset, radius);
  const steps = waves * 14;
  return Array.from({ length: strands }, (_, k) => {
    const phase = (2 * Math.PI * k) / strands;
    const pts = Array.from({ length: steps + 1 }, (_, i) => {
      const s = (i / steps) * path.length;
      const theta = (2 * Math.PI * waves * i) / steps + phase;
      const off = amp * (0.78 * Math.sin(theta) + 0.22 * Math.sin(3 * theta - phase));
      const p = path.at(s);
      return `${n(p.x + p.nx * off)},${n(p.y + p.ny * off)}`;
    });
    return `M${pts.join("L")}Z`;
  }).join(" ");
}

/** A rosette, as on a guilloché medallion: a looping hypotrochoid */
function rosette(cx: number, cy: number, size: number, loops = 9): string {
  const R = 1;
  const r = 1 / loops;
  const d = 0.9 * r * loops * 0.55;
  const steps = loops * 24;
  const scale = size / (R - r + d);
  const pts = Array.from({ length: steps + 1 }, (_, i) => {
    const t = (i / steps) * 2 * Math.PI;
    const x = (R - r) * Math.cos(t) + d * Math.cos(((R - r) / r) * t);
    const y = (R - r) * Math.sin(t) - d * Math.sin(((R - r) / r) * t);
    return `${n(cx + x * scale)},${n(cy + y * scale)}`;
  });
  return `M${pts.join("L")}Z`;
}

const BORDER = { inset: 21, radius: 18, amp: 9, waves: 64, strands: 5 };
const CORNERS: [number, number][] = [
  [WINDOW_INSET, WINDOW_INSET],
  [CARD_W - WINDOW_INSET, WINDOW_INSET],
  [CARD_W - WINDOW_INSET, CARD_H - WINDOW_INSET],
  [WINDOW_INSET, CARD_H - WINDOW_INSET],
];
/** Middle of each side, on the border */
const MIDPOINTS: [number, number][] = [
  [CARD_W / 2, BORDER.inset],
  [CARD_W - BORDER.inset, CARD_H / 2],
  [CARD_W / 2, CARD_H - BORDER.inset],
  [BORDER.inset, CARD_H / 2],
];

const WINDOW = windowPath(WINDOW_INSET, NOTCH);
const OUTER = `M0,0 H${CARD_W} V${CARD_H} H0 Z`;

/**
 * The brass frame: polished metal with an engraved guilloché border, a fine
 * double rule round the window, and a rosette at each corner of the window.
 * The window itself is left clear.
 */
export const FRAME_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CARD_W} ${CARD_H}" preserveAspectRatio="none">
<defs>
<linearGradient id="b" x1="0" y1="0" x2="1" y2="1">
<stop offset="0" stop-color="#7a5a22"/><stop offset=".16" stop-color="#d9b56a"/><stop offset=".27" stop-color="#fff0c2"/>
<stop offset=".36" stop-color="#c99d4c"/><stop offset=".55" stop-color="#83601f"/><stop offset=".72" stop-color="#e1c381"/>
<stop offset=".82" stop-color="#fbe6ad"/><stop offset="1" stop-color="#8a6526"/>
</linearGradient>
<radialGradient id="m" cx=".4" cy=".35" r=".7">
<stop offset="0" stop-color="#fff6d8"/><stop offset=".35" stop-color="#e3bf73"/><stop offset=".8" stop-color="#7d5a1d"/><stop offset="1" stop-color="#4a340d"/>
</radialGradient>
</defs>
<path d="${OUTER} ${WINDOW}" fill="url(#b)" fill-rule="evenodd"/>
<rect x="2.5" y="2.5" width="${CARD_W - 5}" height="${CARD_H - 5}" rx="30" fill="none" stroke="#4a340d" stroke-width="3" opacity=".8"/>
<rect x="6" y="6" width="${CARD_W - 12}" height="${CARD_H - 12}" rx="27" fill="none" stroke="#fff4d0" stroke-width="1.5" opacity=".7"/>
<g fill="none" stroke-linejoin="round">
<path d="${guilloche(BORDER)}" stroke="#fff7dc" stroke-width="1.6" opacity=".55" transform="translate(.9 .9)"/>
<path d="${guilloche(BORDER)}" stroke="#4d360c" stroke-width="1.5" opacity=".85"/>
<path d="${guilloche({ ...BORDER, amp: 4, waves: 128, strands: 3 })}" stroke="#5c4212" stroke-width=".8" opacity=".6"/>
</g>
<g fill="none">
<rect x="${BORDER.inset - 12}" y="${BORDER.inset - 12}" width="${CARD_W - 2 * BORDER.inset + 24}" height="${CARD_H - 2 * BORDER.inset + 24}" rx="${BORDER.radius + 10}" stroke="#4d360c" stroke-width="1.3" opacity=".7"/>
<rect x="${BORDER.inset + 12}" y="${BORDER.inset + 12}" width="${CARD_W - 2 * BORDER.inset - 24}" height="${CARD_H - 2 * BORDER.inset - 24}" rx="${BORDER.radius - 8}" stroke="#4d360c" stroke-width="1.3" opacity=".7"/>
</g>
<path d="${windowPath(WINDOW_INSET - 4, NOTCH + 4)}" fill="none" stroke="#3a2808" stroke-width="2.5"/>
<path d="${windowPath(WINDOW_INSET - 6.5, NOTCH + 6.5)}" fill="none" stroke="#fff3cf" stroke-width="1.2" opacity=".8"/>
${MIDPOINTS.map(
  ([x, y]) =>
    `<g><circle cx="${x}" cy="${y}" r="13" fill="url(#m)" stroke="#4a340d" stroke-width="1.5"/><path d="${rosette(x, y, 10, 7)}" fill="none" stroke="#4a340d" stroke-width=".7"/><circle cx="${x}" cy="${y}" r="2" fill="#4a340d"/></g>`
).join("")}
${CORNERS.map(
  ([x, y]) =>
    `<g><circle cx="${x}" cy="${y}" r="17" fill="url(#m)" stroke="#3a2808" stroke-width="2"/><path d="${rosette(x, y, 14)}" fill="none" stroke="#4a340d" stroke-width=".8"/><circle cx="${x}" cy="${y}" r="5" fill="none" stroke="#4a340d" stroke-width="1"/><circle cx="${x}" cy="${y}" r="2" fill="#fff6d8"/></g>`
).join("")}
</svg>`;

/** The frame alone, opaque, for masking a layer to it */
export const FRAME_MASK = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CARD_W} ${CARD_H}" preserveAspectRatio="none"><path d="${OUTER} ${WINDOW}" fill-rule="evenodd"/>${CORNERS.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="17"/>`).join("")}</svg>`;

/** The art window alone */
export const WINDOW_MASK = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CARD_W} ${CARD_H}" preserveAspectRatio="none"><path d="${WINDOW}"/></svg>`;

/**
 * A fine decorative rule just inside the window, with a flourish at each
 * corner, in cream so it shows on the navy.
 */
export const INNER_RULE_SVG = (() => {
  const i = WINDOW_INSET + 12;
  const flourish = ([x, y]: [number, number]) => {
    const sx = x < CARD_W / 2 ? 1 : -1;
    const sy = y < CARD_H / 2 ? 1 : -1;
    const ox = x + sx * 12;
    const oy = y + sy * 12;
    return `<path d="M${ox},${oy + sy * 34} q0,${-sy * 22} ${sx * 22},${-sy * 22} M${ox + sx * 34},${oy} q${-sx * 22},0 ${-sx * 22},${sy * 22}" /><circle cx="${ox + sx * 9}" cy="${oy + sy * 9}" r="2.2" fill="#e1c381" stroke="none"/>`;
  };
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CARD_W} ${CARD_H}" preserveAspectRatio="none"><g fill="none" stroke="#e1c381" stroke-width="1.2" opacity=".55"><path d="${windowPath(i, NOTCH + 8)}"/><path d="${windowPath(i + 5, NOTCH + 13)}" stroke-width=".6"/>${CORNERS.map(flourish).join("")}</g></svg>`;
})();

/**
 * A tile on black, for the layers that light the card up (where black leaves
 * it as it is), or on nothing, to print on the card
 */
const onBlack = (svg: string) => svg.replace(/(<svg[^>]*>)/, '$1<rect width="100%" height="100%" fill="#000"/>');

/**
 * Glitter: specks of foil of different sizes, and a few four-pointed glints,
 * on black.
 */
export const GLITTER_SVG = onBlack((() => {
  const rand = random(11);
  const size = 200;
  const specks = Array.from({ length: 140 }, () => {
    const r = 0.5 + rand() ** 3 * 2.2;
    return `<circle cx="${n(rand() * size)}" cy="${n(rand() * size)}" r="${n(r)}" fill="#fff" opacity="${n(0.25 + rand() * 0.75)}"/>`;
  });
  const glints = Array.from({ length: 7 }, () => {
    const x = rand() * size;
    const y = rand() * size;
    const s = 3 + rand() * 5;
    const w = s * 0.18;
    return `<path d="M${n(x)},${n(y - s)} L${n(x + w)},${n(y - w)} L${n(x + s)},${n(y)} L${n(x + w)},${n(y + w)} L${n(x)},${n(y + s)} L${n(x - w)},${n(y + w)} L${n(x - s)},${n(y)} L${n(x - w)},${n(y - w)} Z" fill="#fff"/>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}">${specks.join("")}${glints.join("")}</svg>`;
})());

/**
 * Stars for the cosmos foil: mostly pinpricks, some brighter, a few with a
 * halo; on nothing (see STARS_ON_BLACK)
 */
export const STARS_SVG = (() => {
  const rand = random(29);
  const size = 300;
  const stars = Array.from({ length: 220 }, () => {
    const big = rand() < 0.05;
    const r = big ? 1.1 + rand() * 0.9 : 0.3 + rand() ** 2 * 0.7;
    const x = n(rand() * size);
    const y = n(rand() * size);
    const halo = big ? `<circle cx="${x}" cy="${y}" r="${n(r * 3)}" fill="url(#h)"/>` : "";
    return `${halo}<circle cx="${x}" cy="${y}" r="${n(r)}" fill="#fff" opacity="${n(big ? 1 : 0.3 + rand() * 0.7)}"/>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}"><defs><radialGradient id="h"><stop offset="0" stop-color="#fff" stop-opacity=".7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>${stars.join("")}</svg>`;
})();

export const STARS_ON_BLACK = onBlack(STARS_SVG);

/**
 * Clouds of gas for the cosmos foil: fractal noise, light where it's thick and
 * clear where it's thin.
 */
export const NEBULA_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CARD_W} ${CARD_H}" width="${CARD_W}" height="${CARD_H}" preserveAspectRatio="none"><filter id="f" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".0055 .0042" numOctaves="5" seed="8"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  4.2 0 0 0 -2.1"/></filter><rect width="100%" height="100%" filter="url(#f)"/></svg>`;
