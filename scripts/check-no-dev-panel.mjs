// Checks that a production build (`yarn build`) contains none of the dev-only
// date panel (src/date/dev), by looking for strings unique to it in dist/.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const markers = ["dev-date-panel", "devSimulatedDay", "DevDate__chip", "First night of Chanukah"];

function* files(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) yield* files(path);
    else if (/\.(js|css|html)$/.test(name)) yield path;
  }
}

const found = [];
for (const file of files("dist")) {
  const text = readFileSync(file, "utf8");
  for (const marker of markers) if (text.includes(marker)) found.push(`${file}: ${marker}`);
}

if (found.length) {
  console.error("Dev date panel found in the production build:\n" + found.join("\n"));
  process.exit(1);
}
console.log("OK: no dev date panel in dist/");
