import { PLAIN_COLORS, settings } from "./settings";
// Named colours map to overridable theme variables with macOS-like defaults.
const NAMED: Record<string, string> = {
  red: "#ff5f57", // macOS window controls (traffic lights)
  orange: "#ff9f0a",
  yellow: "#febc2e",
  green: "#28c840",
  mint: "#63e6e2",
  teal: "#40c8e0",
  cyan: "#64d2ff",
  blue: "#0a84ff",
  indigo: "#5e5ce6",
  purple: "#bf5af2",
  pink: "#ff375f",
  brown: "#ac8e68",
  gray: "#8e8e93",
  grey: "#8e8e93",
  white: "#ffffff",
  black: "#000000",
  // names HA's colour picker (ui_color selector) produces
  amber: "#ffbf00",
  "deep-orange": "#ff6b2c",
  "deep-purple": "#7e57ff",
  "light-blue": "#5ac8fa",
  "light-green": "#8fe36a",
  lime: "#cde34a",
  "blue-grey": "#7d8ea3",
  "light-grey": "#d1d1d6",
  "dark-grey": "#48484a",
};

/** The named colours' defaults (the editor's swatches). */
export const NAMED_COLORS: Readonly<Record<string, string>> = NAMED;

/** Names that mean "no colour" in HA's picker. */
const NONE = new Set(["none", "state", ""]);

/** `yellow` → `var(--glass-color-yellow, #febc2e)`; any other CSS colour passes through. */
export function cssColor(c: string | undefined): string | undefined {
  if (!c) return undefined;
  const key = c.trim().toLowerCase();
  if (NONE.has(key)) return undefined;
  // accent: the glass dashboard's accent (its dock's), else Home Assistant's
  if (key === "accent") return "var(--glass-accent, var(--accent-color))";
  // the theme's other two
  if (key === "accent-2") return `var(--glass-accent-2, ${PLAIN_COLORS[0]})`;
  if (key === "accent-3") return `var(--glass-accent-3, ${PLAIN_COLORS[1]})`;
  if (key === "primary") return "var(--primary-color)";
  // auto: by the background – the text colour of the glass / material the part sits on
  if (key === "auto") return "var(--g-text)";
  return NAMED[key] ? `var(--glass-color-${key}, ${NAMED[key]})` : c;
}

/** The theme's colours as they reach this element: for the keys of what is painted once (its names stay when the theme changes). */
export function themeKey(el: Element): string {
  const s = getComputedStyle(el);
  return ["--glass-accent", "--glass-accent-2", "--glass-accent-3"].map((v) => s.getPropertyValue(v).trim()).join();
}

/** A theme colour's name → the colour it stands for now, usable outside the dashboard too (the editor's swatches). */
export function themeColor(key: string): string | undefined {
  if (key === "accent") return settings.accent ?? "var(--accent-color)";
  if (key === "accent-2") return settings.accent_2 ?? PLAIN_COLORS[0];
  if (key === "accent-3") return settings.accent_3 ?? PLAIN_COLORS[1];
  return undefined;
}

/**
 * A colour as red, green, blue (0–255) – for the glass's tint, which wants numbers: [r, g, b], a hex,
 * a named colour or `accent` (the dashboard's, else Home Assistant's).
 */
/** oklab(…) and the like, which don't read as three channels: painted once. */
function canvasRgb(v: string): number[] | undefined {
  if (!/^(oklab|oklch|lab|lch)\(/.test(v)) return undefined;
  const g = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d");
  if (!g) return undefined;
  g.fillStyle = v;
  g.fillRect(0, 0, 1, 1);
  return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3);
}
const rgbs = new Map<string, number[] | undefined>();
export function rgbOf(c: unknown): number[] | undefined {
  if (Array.isArray(c)) {
    const n = c.map(Number);
    return n.length === 3 && !n.some(Number.isNaN) ? n : undefined;
  }
  if (typeof c !== "string") return undefined;
  if (/^#?[0-9a-f]{6}$/i.test(c)) return [0, 2, 4].map((i) => parseInt(c.replace("#", "").slice(i, i + 2), 16));
  const key = c.trim().toLowerCase();
  // (worked out on the page's body, where the dashboard's variables are not)
  const css = themeColor(key) ?? cssColor(c);
  if (!css) return undefined;
  if (rgbs.has(css)) return rgbs.get(css);
  const probe = document.createElement("i");
  probe.style.cssText = "position:absolute;visibility:hidden";
  probe.style.color = css;
  if (!probe.style.color) return undefined;
  document.body.append(probe);
  const v = getComputedStyle(probe).color;
  probe.remove();
  const k = v.startsWith("color(") ? 255 : 1;
  const m = canvasRgb(v) ?? v.match(/[\d.]+/g)?.slice(0, 3).map((x) => Math.round(Number(x) * k));
  const rgb = m?.length === 3 ? m : undefined;
  // a theme's variable may change
  if (!css.includes("var(")) rgbs.set(css, rgb);
  return rgb;
}

/** Translucent fill for active states. */
export function tint(c: string | undefined, percent = 68): string | undefined {
  const col = cssColor(c);
  return col ? `color-mix(in srgb, ${col} ${percent}%, transparent)` : undefined;
}
