// The pictures of the live weather, which are NOT in dist/: the cards take them from GitHub or from the
// person's Home Assistant (src/core/weather-pictures.ts). One list for the build and for the copying.
// They are read from the tag of the cards' version, so a picture may change with a release.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";

const list = (dir, re) => {
  const at = new URL(`../${dir}/`, import.meta.url);
  const files = readdirSync(at).filter((f) => re.test(f)).sort();
  const h = createHash("sha256");
  let bytes = 0;
  for (const f of files) {
    const b = readFileSync(new URL(f, at));
    bytes += b.length;
    h.update(f).update(b);
  }
  // the names as the cards ask for them: without the set's own beginning
  return { files, names: files.map((f) => f.replace(/^(modern|classic|camera)-/, "")), bytes, edition: h.digest("hex").slice(0, 8) };
};

export const WEATHER_PICTURES = {
  modern: list("houses", /^modern-(?!preview).*\.webp$/),
  classic: list("houses", /^classic-(?!preview).*\.webp$/),
  cameras: list("demo-assets", /^camera-\w+-(grey\.jpg|(autumn|bare|snow)(-grey|-night)?\.webp)$/),
};
/** in the addresses of the browser's copies, in every dashboard's code */
export const EDITIONS = Object.fromEntries(Object.entries(WEATHER_PICTURES).map(([k, v]) => [k, v.edition]));
/** what the editor tells and saves */
export const SETS = Object.fromEntries(Object.entries(WEATHER_PICTURES).map(([k, v]) => [k, { names: v.names, bytes: v.bytes }]));
