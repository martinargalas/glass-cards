import { defineConfig, type Plugin } from "vite";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
// @ts-ignore – plain JavaScript, shared with the scripts
import { EDITIONS, SETS } from "./scripts/weather-pictures.mjs";

const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8"));

const ENTRY = "glass-cards.js";
const CORE = "glass-core.js";
const EDITOR = "glass-editor.js";
const HOUSE = "glass-house.js";
const sha = (...texts: (string | Buffer)[]) => {
  const h = createHash("sha256");
  texts.forEach((t) => h.update(t));
  return h.digest("hex").slice(0, 10);
};

/** The pictures copied beside the bundle: they are asked for with the core's hash, so a changed one changes it too. */
const pictures = () =>
  ["demo-assets", "wallpapers", "houses", "calendar-photos"].flatMap((dir) => {
    const at = new URL(`./${dir}/`, import.meta.url);
    return readdirSync(at, { withFileTypes: true })
      .filter((f) => f.isFile() && !f.name.startsWith("."))
      .map((f) => f.name)
      .sort()
      .flatMap((name) => [name, readFileSync(new URL(encodeURIComponent(name), at))]);
  });

/**
 * What is in dist/: glass-cards.js – the resource's address, only an import of glass-core.js; the
 * cards in glass-core.js; glass-editor.js – the editors, Dashboard Studio and the demo dashboards,
 * downloaded when someone edits; glass-house.js – the drawing of the house's live weather, only for a
 * dashboard with one; glass-house-work.js – the worker measuring one's own photo of a house; lang-<code>.js – a language each.
 *
 * The files keep their names, so an update replaces them; each is asked for with a hash, or a browser
 * would go on using the old one from its cache. The core has the same address everywhere (one hash
 * for the core and the editor together): under two a browser would run the cards twice. That is also
 * why nothing may import glass-cards.js – the address of the resource has a version only HA knows.
 */
const fileHashes = (): Plugin => ({
  name: "file-hashes",
  generateBundle(_, bundle) {
    const code = (name: string) => {
      const f = bundle[name];
      if (f?.type !== "chunk") return this.error(`no ${name} in the bundle`);
      return f;
    };
    const [entry, core, editor] = [ENTRY, CORE, EDITOR].map(code);
    const point = (f: typeof core, to: string, hash: string) => {
      const ref = `"./${to}"`;
      if (!f.code.includes(ref)) this.error(`${f.fileName}: no import of ${ref}`);
      f.code = f.code.replaceAll(ref, `"./${to}?v=${hash}"`);
    };
    const only = (f: typeof core, ...from: string[]) => {
      if (f.imports.join() !== from.join()) this.error(`${f.fileName} imports ${f.imports}, not just ${from.join() || "nothing"}`);
    };
    only(entry, CORE);
    only(core);
    only(editor, CORE);
    // the cards alone: whatever pulls the editor or the demos in makes every phone download them
    const strays = Object.keys(core.modules).filter((m) => /\/src\/(editor\/(editor|specs|studio|store|starter|color-field|look-clip)|demo\/dashboard)\.ts$/.test(m));
    if (strays.length) this.error(`${CORE} has the editor's modules in it: ${strays}`);
    for (const f of Object.values(bundle)) {
      if (f === entry || f === core || f === editor) continue;
      if (f.type !== "chunk" || !/^(lang-\w+|glass-house)\.js$/.test(f.fileName)) this.error(`unexpected file ${f.fileName}: only the editor, the house and the language packs are split off`);
      else if (f.imports.length) this.error(`${f.fileName} imports ${f.imports}: a pack may import only types`);
      else point(core, f.fileName, sha(f.code));
    }
    const both = sha(core.code, editor.code, readFileSync(new URL("./dist/glass-house-work.js", import.meta.url)), ...pictures());
    point(entry, CORE, both);
    point(core, EDITOR, both);
    point(editor, CORE, both);
  },
});

export default defineConfig({
  plugins: [fileHashes()],
  define: { __VERSION__: JSON.stringify(pkg.version), __WEATHER_EDITIONS__: JSON.stringify(EDITIONS), __WEATHER_SETS__: JSON.stringify(SETS) },
  build: {
    target: "es2021",
    outDir: "dist",
    emptyOutDir: false,
    sourcemap: false,
    lib: {
      entry: "src/bundle.ts",
      formats: ["es"],
      fileName: () => "glass-cards.js",
    },
    rollupOptions: {
      output: {
        manualChunks: { core: ["src/index.ts"] },
        chunkFileNames: (c) => (c.name === "core" ? CORE : c.facadeModuleId?.endsWith("/src/editor/index.ts") ? EDITOR : c.facadeModuleId?.endsWith("/src/core/house-scene.ts") ? HOUSE : "lang-[name].js"),
      },
    },
  },
});
