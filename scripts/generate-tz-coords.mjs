#!/usr/bin/env node
/**
 * Generates src/location/tzCoords.json: a representative coordinate (and
 * country) for each IANA time zone, used as the instant, offline fallback
 * for the lighting time. Run with `node scripts/generate-tz-coords.mjs`
 * whenever you want fresher tzdata; the output is committed.
 *
 * Sources (tzdata, maintained by IANA): zone.tab and zone1970.tab hold an
 * ISO 6709 coordinate per zone; `backward` lists old names (e.g.
 * Asia/Calcutta) that browsers still report, which we map to current zones.
 */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const base = "https://raw.githubusercontent.com/eggert/tz/main/";
const out = fileURLToPath(
  new URL("../src/location/tzCoords.json", import.meta.url)
);

async function get(file) {
  const res = await fetch(base + file);
  if (!res.ok) throw new Error(`${file}: HTTP ${res.status}`);
  return res.text();
}

const rows = (text) =>
  text
    .split("\n")
    .filter((line) => line.trim() && !line.startsWith("#"))
    .map((line) => line.split(/\t+/));

/** "+5130-00007" or "+513030-0000731" → [51.5, -0.12] */
function parseIso6709(coord) {
  const m = coord.match(/^([+-])(\d{2})(\d{2})(\d{2})?([+-])(\d{3})(\d{2})(\d{2})?$/);
  if (!m) throw new Error(`Bad coordinate ${coord}`);
  const part = (sign, d, mm, ss = "0") =>
    (sign === "-" ? -1 : 1) * (+d + +mm / 60 + +ss / 3600);
  const round = (n) => Math.round(n * 100) / 100; // ~1 km: plenty for zmanim
  return [round(part(m[1], m[2], m[3], m[4])), round(part(m[5], m[6], m[7], m[8]))];
}

const zones = {};
for (const [cc, coord, tz] of rows(await get("zone.tab"))) {
  zones[tz] = [...parseIso6709(coord), cc];
}
for (const [ccs, coord, tz] of rows(await get("zone1970.tab"))) {
  zones[tz] ??= [...parseIso6709(coord), ccs.split(",")[0]];
}

const links = {};
for (const [kind, target, name] of rows(await get("backward"))) {
  if (kind !== "Link" || !name?.includes("/")) continue;
  const resolved = zones[target] ? target : null;
  if (resolved && !zones[name]) links[name.trim()] = resolved;
}

const sorted = (obj) =>
  Object.fromEntries(Object.entries(obj).sort(([a], [b]) => a.localeCompare(b)));

writeFileSync(out, JSON.stringify({ zones: sorted(zones), links: sorted(links) }) + "\n");
console.log(
  `Wrote ${Object.keys(zones).length} zones and ${Object.keys(links).length} links to ${out}`
);
