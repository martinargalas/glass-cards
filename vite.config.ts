import { defineConfig, type Plugin } from "vite";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));

/**
 * The language packs (dist/lang-<code>.js) keep one name, so an update replaces them; the bundle asks
 * for each with a hash of its content, or a browser would go on using the old one from its cache.
 */
const langHashes = (): Plugin => ({
  name: "lang-hashes",
  generateBundle(_, bundle) {
    const main = bundle["glass-cards.js"];
    if (main?.type !== "chunk") return this.error("no glass-cards.js in the bundle");
    for (const f of Object.values(bundle)) {
      if (f === main) continue;
      if (f.type !== "chunk" || !/^lang-\w+\.js$/.test(f.fileName)) this.error(`unexpected file ${f.fileName}: only the language packs are split off`);
      else if (f.imports.length) this.error(`${f.fileName} imports ${f.imports}: a pack may import only types`);
      else {
        const ref = `"./${f.fileName}"`;
        if (main.code.split(ref).length !== 2) this.error(`${ref} is not imported exactly once`);
        main.code = main.code.replace(ref, `"./${f.fileName}?v=${createHash("sha256").update(f.code).digest("hex").slice(0, 10)}"`);
      }
    }
  },
});

export default defineConfig({
  plugins: [langHashes()],
  define: { __VERSION__: JSON.stringify(pkg.version) },
  build: {
    target: "es2021",
    outDir: "dist",
    emptyOutDir: false,
    sourcemap: false,
    lib: {
      entry: "src/index.ts",
      formats: ["es"],
      fileName: () => "glass-cards.js",
    },
    rollupOptions: {
      output: { chunkFileNames: "lang-[name].js" },
    },
  },
});
