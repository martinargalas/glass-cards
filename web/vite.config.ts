import { defineConfig } from "vite";
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";

const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));

// the pictures keep their names and the site lets browsers cache them for a day: a hash of them all
// in their addresses, so a changed picture is not the old one from the cache
const pictures = createHash("sha256");
for (const dir of ["demo-assets", "wallpapers", "houses"]) {
  const at = new URL(`../${dir}/`, import.meta.url);
  for (const f of readdirSync(at).filter((f) => /\.(jpe?g|png|webp)$/.test(f)).sort()) pictures.update(f).update(readFileSync(new URL(f, at)));
}

// The web site's live demo: `npm run web` (dev) / `npm run build:web` → dist-web/
// (copied to the site under /glass/demo/). Relative paths: it runs from any folder.
export default defineConfig({
  root: __dirname,
  base: "./",
  publicDir: false,
  define: { __VERSION__: JSON.stringify(pkg.version), __PICTURES__: JSON.stringify(pictures.digest("hex").slice(0, 10)) },
  server: { port: 5174, fs: { allow: [".."] } },
  build: { outDir: "../dist-web", emptyOutDir: true, target: "es2021" },
});
