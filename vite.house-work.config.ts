import { defineConfig, type Plugin } from "vite";

// dist/glass-house-work.js: the worker of the house editor, a file of its own as a worker has to be. Built before
// the cards, whose hash covers it (vite.config.ts).

/** onnxruntime names its 14 MB .wasm by `new URL(…, import.meta.url)`, which Vite would put inside: src/house-work/files.js fetches it instead. */
const noWasm = (): Plugin => ({
  name: "no-wasm",
  enforce: "pre",
  transform(code, id) {
    if (!/onnxruntime-web/.test(id)) return;
    return { code: code.replace(/new URL\(("[^"]+\.wasm"),\s*import\.meta\.url\)/g, "new URL($1, self.location.href)"), map: null };
  },
  generateBundle(_, bundle) {
    for (const f of Object.values(bundle)) if (f.type === "chunk" && f.code.length > 400_000) this.error(`${f.fileName}: ${f.code.length} B – the .wasm got in`);
  },
});

export default defineConfig({
  plugins: [noWasm()],
  build: {
    target: "es2021",
    outDir: "dist",
    emptyOutDir: false,
    lib: { entry: "src/house-work/work.js", formats: ["es"], fileName: () => "glass-house-work.js" },
  },
});
