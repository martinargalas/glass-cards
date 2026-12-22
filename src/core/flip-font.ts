/** The flip clock's font, shipped beside the bundle: Roboto Condensed Bold (Google, Apache 2.0), Latin letters. */
export const FLIP_FONT = "Glass Flip";
/** a capital's (a digit's) height, ems */
export const FLIP_CAP = 0.711;

const FILES: [string, string][] = [
  ["font-roboto-condensed.woff2", "U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+20AC, U+2122, U+2212"],
  ["font-roboto-condensed-ext.woff2", "U+0100-0130, U+0132-0151, U+0154-02BA, U+1E00-1E9F, U+1EF2-1EFF"],
];
let loading = false;

/** Fetches it (once), the first time a flip clock shows; the text is drawn in a similar system font till then. */
export function loadFlipFont() {
  if (loading) return;
  loading = true;
  // the bundle's own address in a variable: Vite would turn `new URL(…, import.meta.url)` into a lookup of files beside the source
  const bundle = import.meta.url;
  for (const [file, unicodeRange] of FILES) {
    const url = new URL(`./${file}`, bundle);
    url.search = new URL(bundle).search;
    document.fonts.add(new FontFace(FLIP_FONT, `url("${url.href}")`, { weight: "400 900", unicodeRange, display: "swap" }));
  }
}
