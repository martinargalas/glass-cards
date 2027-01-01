// The editor's links to the guides (src/editor/guides.ts): fails the build when a page or its heading is no longer in docs/.
import { existsSync, readFileSync } from "node:fs";

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), "utf8");
// as the website makes a heading's address (GlassDocs.tsx slugify)
const slug = (s) => s.toLowerCase().replace(/[^\w\s-]/g, "").trim().replace(/\s/g, "-");
const list = read("src/editor/guides.ts").match(/GUIDES = \{([\s\S]*?)\n\}/)?.[1] ?? "";
const links = [...list.matchAll(/^\s*\w+: \["([^"]+)"/gm)].map((m) => m[1]);
const bad = links.filter((l) => {
  const [page, hash] = l.split("#");
  if (!existsSync(new URL(`../docs/${page}.md`, import.meta.url))) return true;
  return hash && ![...read(`docs/${page}.md`).matchAll(/^#+ (.+)$/gm)].some((m) => slug(m[1]) === hash);
});
if (!links.length || bad.length) {
  console.error(links.length ? `check-guides: not in docs/ any more – ${bad.join(", ")} (src/editor/guides.ts)` : "check-guides: no guides found in src/editor/guides.ts");
  process.exit(1);
}
console.log(`check-guides: ${links.length} links to the guides are right`);
