import { backgroundAt } from "./card-background";
import { cssColor } from "./colors";
import { wallpaperUnder } from "./liquid-gl";
import type { FontSpec, IconSpec } from "./typography";

/**
 * The texts and icons of a card that its Appearance offers (colour, size, weight), each
 * with its active state (`<key>_on`) when it has one:
 *
 *   fonts: { name: { color: red, size: 15, weight: 700 }, name_on: { color: white } }
 *   icons: { icon: { color: amber, size: 24 }, icon_on: { … } }
 *
 * A card lists them in `static parts`; only what is set becomes a rule (`!important`, so it
 * beats the card's state rules), the active one after the plain one. The editor builds the
 * fields from the same list (editor PARTS_LOOK).
 */
export interface PartDef {
  key: string;
  kind: "text" | "icon";
  /** the element(s) in the card's shadow root */
  sel: string;
  /** the same in its active / picked / on state */
  on?: string;
  /** the editor's title of the field and the Appearance group it sits in */
  title: string;
  group: string;
  /** false: no size (e.g. a name drawn to the map's scale) */
  size?: boolean;
  /** offered even when the card doesn't show it right now (a menu that opens, a message that comes) */
  always?: boolean;
  /** an icon drawn as a plain <svg> (a glyph of our own): its size is its width / height */
  svg?: boolean;
}

export const text = (key: string, sel: string, title: string, group: string, on?: string, size = true): PartDef => ({ key, kind: "text", sel, on, title, group, size });
/** a part shown only now and then (an open menu…): always offered */
export const always = (p: PartDef): PartDef => ({ ...p, always: true });
/** an icon drawn as a plain <svg> */
export const glyph = (key: string, sel: string, title: string, group: string, on?: string): PartDef => ({ key, kind: "icon", sel, on, title, group, svg: true });
export const icon = (key: string, sel: string, title: string, group: string, on?: string): PartDef => ({ key, kind: "icon", sel, on, title, group });

const px = (v: number | string | undefined) => (v === undefined || v === "" || v === null ? undefined : typeof v === "number" || /^\d*\.?\d+$/.test(v) ? `${v}px` : v);

/** `fonts` / `icons` of a config → the rules for a card's parts (empty when nothing is set). */
export function partsCss(parts: PartDef[], fonts?: Record<string, FontSpec>, icons?: Record<string, IconSpec>): string {
  let out = "";
  for (const on of [false, true])
    for (const p of parts) {
      const sel = on ? p.on : p.sel;
      if (!sel) continue;
      const key = on ? `${p.key}_on` : p.key;
      const f = (p.kind === "icon" ? icons : fonts)?.[key] as (FontSpec & IconSpec) | undefined;
      if (!f || typeof f !== "object") continue;
      let d = "";
      // auto (by the background): worked out per element after it is drawn (autoContrast)
      const c = String(f.color ?? "").trim().toLowerCase() === "auto" ? undefined : cssColor(f.color);
      if (c) d += `color:${c} !important;`;
      const s = p.size === false ? undefined : px(f.size);
      if (s) d += p.svg ? `width:${s} !important;height:${s} !important;` : p.kind === "icon" ? `--mdc-icon-size:${s} !important;` : `font-size:${s} !important;`;
      if (p.kind === "text" && f.weight !== undefined && f.weight !== "") d += `font-weight:${f.weight} !important;`;
      if (d) out += `${sel}{${d}}\n`;
    }
  return out;
}

/** The parts whose colour is auto – by the background each element sits on (their selectors, the on state's too). */
export function autoParts(parts: PartDef[], fonts?: Record<string, FontSpec>, icons?: Record<string, IconSpec>): string[] {
  const out: string[] = [];
  for (const on of [false, true])
    for (const p of parts) {
      const sel = on ? p.on : p.sel;
      const f = (p.kind === "icon" ? icons : fonts)?.[on ? `${p.key}_on` : p.key] as { color?: string } | undefined;
      if (sel && String(f?.color ?? "").trim().toLowerCase() === "auto") out.push(sel);
    }
  return out;
}

export type RGB = [number, number, number];
export const parseRgba = (v: string): [number, number, number, number] | undefined => {
  const m = v.match(/rgba?\(([^)]+)\)/) ?? v.match(/color\(srgb ([^)]+)\)/);
  if (!m) return undefined;
  const n = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
  if (v.includes("color(srgb")) return [n[0] * 255, n[1] * 255, n[2] * 255, n[3] ?? 1];
  return [n[0], n[1], n[2], n[3] ?? 1];
};
const up = (n: Element): Element | null => n.parentElement ?? (((n.getRootNode() as ShadowRoot).host as Element | undefined) ?? null);

/** What an element is drawn on, as a colour: its own and its ancestors' backgrounds blended, glass by its light / dark and tint. */
export function backdropOf(el: Element, depth = 0, from = el): RGB {
  if (depth > 40) return [240, 240, 242];
  // out of the cards with nothing solid under it: the wallpaper (it lies beside the view, not above it)
  const wall = el.localName.startsWith("hui-") || el.classList.contains("pv-frame") ? wallpaperUnder(from) : undefined;
  if (wall) return wall;
  // a card's own background (card_background), where the element stands on it
  if (el !== from) {
    const r = from.getBoundingClientRect();
    const bg = backgroundAt(el, r.left + r.width / 2, r.top + r.height / 2);
    if (bg && bg[3] > 0.03) {
      const under = bg[3] >= 0.97 ? undefined : glassOf(el, depth, from);
      return under ? (under.map((u, i) => u * (1 - bg[3]) + bg[i] * bg[3]) as RGB) : [bg[0], bg[1], bg[2]];
    }
  }
  return glassOf(el, depth, from);
}

/** The same without a background of the card's own. */
function glassOf(el: Element, depth: number, from: Element): RGB {
  const cs = getComputedStyle(el);
  // WebGL / liquid glass: its tint over its light or dark glass
  if (el.classList.contains("lg-on") || el.classList.contains("liq") || /\bmat-(dark-)?liquid/.test(el.className)) {
    const dark = parseFloat(cs.getPropertyValue("--glass-liquid-dark")) > 0.5 || el.classList.contains("ldark") || /mat-dark/.test(el.className);
    const glass: RGB = dark ? [34, 36, 44] : [236, 236, 240];
    const t = cs.getPropertyValue("--mat-tinted").trim() === "1" ? parseRgba(cs.getPropertyValue("--mat-tint")) : undefined;
    return t ? (glass.map((g, i) => g * (1 - t[3]) + t[i] * t[3]) as RGB) : glass;
  }
  const own = parseRgba(cs.backgroundColor);
  // a gradient: its first colour stands for it
  const img = cs.backgroundImage !== "none" ? [...cs.backgroundImage.matchAll(/rgba?\([^)]+\)|color\(srgb [^)]+\)/g)].map((m) => parseRgba(m[0])!).find((c) => c && c[3] > 0.05) : undefined;
  const c = own && own[3] > 0.05 ? own : img;
  const parent = up(el);
  if (c && c[3] >= 0.97) return [c[0], c[1], c[2]];
  const under: RGB = parent ? backdropOf(parent, depth + 1, from) : parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--glass-dark-now") || "0") > 0.5 ? [20, 20, 24] : [236, 236, 240];
  return c ? (under.map((u, i) => u * (1 - c[3]) + c[i] * c[3]) as RGB) : under;
}

const lum = (rgb: RGB) => {
  const [r, g, b] = rgb.map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** The contrast of two colours (WCAG, 1–21). */
export const contrastOf = (a: RGB, b: RGB) => {
  const [x, y] = [lum(a), lum(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
/** Dark text on this? For a lone number or glyph on a picture: dark sooner than contrastText, yet on a middling tone white reads better. */
export const darkReads = (rgb: RGB) => lum(rgb) > 0.25;

/** Black or white text, whichever reads on what the element is drawn on. */
export function contrastText(rgb: RGB): string {
  return lum(rgb) > 0.36 ? "rgba(0, 0, 0, 0.88)" : "#fff";
}

/** auto parts: each element's colour set by its own backdrop (and taken off when no longer auto). */
const autoMarked = new WeakMap<ShadowRoot, Set<HTMLElement>>();
export function applyAutoContrast(root: ShadowRoot, sels: string[]) {
  const before = autoMarked.get(root) ?? new Set<HTMLElement>();
  const now = new Set<HTMLElement>();
  if (sels.length)
    for (const el of root.querySelectorAll<HTMLElement>(sels.join(","))) {
      // the card inks it itself by what is painted under it (data-ink: a schedule's blocks, a dock): its own choice stands
      if (el.closest("[data-ink]")) continue;
      now.add(el);
      el.style.setProperty("color", contrastText(backdropOf(el)), "important");
    }
  for (const el of before) if (!now.has(el)) el.style.removeProperty("color");
  autoMarked.set(root, now);
}
