/**
 * Renders the favicons and the social preview into public/, from icon.svg and
 * og.html, with headless Chrome. Needs the dev server: `npm run dev`, then
 *   node scripts/brand/render.mjs [http://localhost:5173]
 * (after changing gen_icon.py, run `python3 scripts/brand/gen_icon.py` first).
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const base = process.argv[2] ?? "http://localhost:5173";
const pub = (f) => fileURLToPath(new URL(`../../public/${f}`, import.meta.url));
const chrome =
  process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

function shoot(url, w, h, out, scale = 1) {
  execFileSync(chrome, [
    "--headless=new",
    "--hide-scrollbars",
    "--force-prefers-reduced-motion",
    "--default-background-color=00000000",
    `--force-device-scale-factor=${scale}`,
    `--window-size=${w},${h}`,
    "--virtual-time-budget=8000",
    `--screenshot=${out}`,
    url,
  ], { stdio: "ignore" });
}

const icon = `${base}/scripts/brand/icon.html`;
// Headless Chrome mis-renders small windows, so each icon is rendered once at
// 1024 px and scaled down with macOS's sips
const tmp = mkdtempSync(join(tmpdir(), "maoz-icons-"));
const master = (variant) => {
  const out = join(tmp, `${variant || "rounded"}.png`);
  shoot(`${icon}${variant ? `?${variant}` : ""}`, 512, 512, out, 2);
  return out;
};
const resize = (from, s, to) => {
  execFileSync("sips", ["-z", `${s}`, `${s}`, from, "--out", pub(to)], { stdio: "ignore" });
  console.log(to);
};

// In tabs: the rounded tile
const rounded = master("");
for (const s of [16, 32, 48]) resize(rounded, s, `favicon-${s}x${s}.png`);
resize(rounded, 200, "favicon.png");
// Home screens round the corners themselves
const square = master("square");
resize(square, 180, "apple-touch-icon.png");
for (const s of [192, 512]) resize(square, s, `android-chrome-${s}x${s}.png`);
rmSync(tmp, { recursive: true });

// favicon.ico: an ICO holding the 16, 32 and 48 px PNGs as they are
const pngs = [16, 32, 48].map((s) => [s, readFileSync(pub(`favicon-${s}x${s}.png`))]);
const header = Buffer.alloc(6 + 16 * pngs.length);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(pngs.length, 4);
let offset = header.length;
pngs.forEach(([s, png], i) => {
  const e = 6 + 16 * i;
  header.writeUInt8(s, e);
  header.writeUInt8(s, e + 1);
  header.writeUInt16LE(1, e + 4);
  header.writeUInt16LE(32, e + 6);
  header.writeUInt32LE(png.length, e + 8);
  header.writeUInt32LE(offset, e + 12);
  offset += png.length;
});
writeFileSync(pub("favicon.ico"), Buffer.concat([header, ...pngs.map(([, p]) => p)]));
console.log("favicon.ico");

writeFileSync(pub("favicon.svg"), readFileSync(new URL("icon.svg", import.meta.url)));
console.log("favicon.svg");

// A JPEG, as WhatsApp drops preview images much over 300 KB
const og = join(tmpdir(), "maoz-og.png");
shoot(`${base}/scripts/brand/og.html`, 1200, 630, og);
execFileSync("sips", ["-s", "format", "jpeg", "-s", "formatOptions", "85", og, "--out", pub("og-image.jpg")], { stdio: "ignore" });
rmSync(og);
console.log("og-image.jpg");
