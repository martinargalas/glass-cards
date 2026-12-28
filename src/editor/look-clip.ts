// The look clipboard: copy the look of one part of a card (its material, colours, fonts, icons) or
// of a whole card, and paste it onto another part or card – in this editor, another one, another
// dashboard. Kept per browser, like the card clipboard (editor.ts setClip).
//
// A part's look is matched by role, not by name: its first material goes to the first material of
// the part it is pasted on, its colours to the colours, sizes to sizes (bar_glass → toggle_glass,
// bar_color → toggle_color). A part with fewer of a kind fills the rest with its last one, so one
// material pasted on "all parts" makes every material of the card the same. Texts and icons
// (fonts.*, icons.*) only go to texts and icons. A whole card's look
// is matched by name: what both cards have.
import { THEME_COLORS } from "../core/settings";
import { css, html } from "lit";
import { NAMED_COLORS } from "../core/colors";
import { t } from "./i18n";

type Schema = Record<string, any>;
type Cfg = Record<string, any>;

export interface LookItem {
  role: string;
  path: string[];
  value: unknown;
}
export interface LookClip {
  kind: "part" | "card";
  /** What it was copied from: "Bar", the card's name. */
  title: string;
  items: LookItem[];
}

const KEY = "glass-cards-look-clipboard";
let clip: LookClip | undefined;
try {
  clip = JSON.parse(localStorage.getItem(KEY) ?? "null") ?? undefined;
} catch {
  clip = undefined;
}
export const getLookClip = () => clip;
export function setLookClip(next: LookClip | undefined) {
  clip = next;
  try {
    if (next) localStorage.setItem(KEY, JSON.stringify(next));
    else localStorage.removeItem(KEY);
  } catch {
    /* private mode: this page only */
  }
  window.dispatchEvent(new CustomEvent("glass-look-clipboard", { detail: next && { look: next.title } }));
}
// another tab or window copied a look
window.addEventListener("storage", (e) => {
  if (e.key !== KEY) return;
  try {
    clip = JSON.parse(e.newValue ?? "null") ?? undefined;
  } catch {
    clip = undefined;
  }
  window.dispatchEvent(new Event("glass-look-clipboard"));
});

interface Leaf {
  path: string[];
  role: string;
  field: Schema;
}

/** What a field is in a look: a material, a colour (a tint too), or by its own name (size, weight…). */
function roleOf(path: string[], f: Schema): string {
  const n = path[path.length - 1];
  // the active state of a text or icon (fonts.name_on.color) and a material "at work" are their own
  const on = path.slice(0, -1).some((p) => p.endsWith("_on")) || n.endsWith("_on_glass") ? "@on" : "";
  // texts and icons only go to texts and icons: a bar's colour does not colour the card's words
  const of = path[0] === "fonts" ? "font:" : path[0] === "icons" ? "icon:" : "";
  if (of) return of + (n === "color" ? "col" : n) + on;
  // a whole background only goes to another card's
  if (n === "card_background") return "background";
  if (n === "glass" || n.endsWith("_glass")) return "mat" + on;
  if (f.tint || n.endsWith("_tint") || f.selector?.ui_color || f.selector?.color_rgb || n === "color" || /_(color|background)$/.test(n)) return "col" + on;
  return n.slice(n.lastIndexOf("_") + 1) + on;
}

/** The fields of a look that hold a value, with their path in the config (fonts.name.color…). */
export function lookLeaves(schema: Schema[], prefix: string[] = []): Leaf[] {
  return schema.flatMap((x): Leaf[] => {
    if (!x || x.custom === "hint") return [];
    if (Array.isArray(x.schema)) return lookLeaves(x.schema, x.name ? [...prefix, x.name] : prefix);
    if (!x.name || (!x.selector && !x.tint)) return [];
    const path = [...prefix, x.name];
    return [{ path, role: roleOf(path, x), field: x }];
  });
}

const at = (c: Cfg | undefined, path: string[]) => path.reduce<any>((o, k) => o?.[k], c);

/** `path` set to `value` (undefined removes it, and objects left empty with it). */
function put(c: Cfg, path: string[], value: unknown): Cfg {
  const [k, ...rest] = path;
  const next = { ...c };
  const v = rest.length ? put(next[k] && typeof next[k] === "object" ? next[k] : {}, rest, value) : value;
  if (v === undefined || v === "" || (rest.length && !Object.keys(v as Cfg).length)) delete next[k];
  else next[k] = v;
  return next;
}

/** Copies the values of these fields (unset ones too: pasting makes the other part the same). */
export function copyLook(schema: Schema[], c: Cfg | undefined): LookItem[] {
  return lookLeaves(schema).map((l) => ({ role: l.role, path: l.path, value: structuredClone(at(c, l.path)) }));
}

const SKIP = Symbol("skip");
const hex = (rgb: number[]) => "#" + rgb.map((n) => Math.round(Number(n) || 0).toString(16).padStart(2, "0")).join("");
function rgb(v: unknown): number[] | undefined {
  if (Array.isArray(v)) return v.map(Number);
  if (typeof v !== "string") return undefined;
  const s = (NAMED_COLORS[v.trim().toLowerCase()] ?? v).trim();
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s);
  if (!m) return undefined;
  const h = m[1].length === 3 ? [...m[1]].map((ch) => ch + ch).join("") : m[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}

/** A copied value as the field it goes to takes it – or SKIP when it can't. */
function fit(v: unknown, path: string[], f: Schema): unknown {
  if (v === undefined || v === "" || v === null) return undefined;
  const n = path[path.length - 1];
  if (n === "card_background") return v;
  const tintLike = (x: unknown): x is { color?: number[] | string; strength?: number } => !!x && typeof x === "object" && !Array.isArray(x);
  if (f.tint || n.endsWith("_tint")) {
    if (tintLike(v)) return v;
    const c = THEME_COLORS.includes(v as string) ? (v as string) : rgb(v);
    return c ? { color: c, strength: 30 } : SKIP;
  }
  if (tintLike(v)) v = v.color;
  if (v === undefined) return undefined;
  const sel = f.selector ?? {};
  if (sel.color_rgb) return THEME_COLORS.includes(v as string) ? v : rgb(v) ?? SKIP;
  if (sel.ui_color) return Array.isArray(v) ? hex(v) : typeof v === "string" ? v : SKIP;
  if (sel.number) return typeof v === "number" ? v : SKIP;
  const opts: unknown[] | undefined = sel.select?.options?.map((o: any) => (typeof o === "object" ? o.value : o));
  if (opts && typeof v === "string" && !opts.includes(v)) {
    // a control's WebGL glass on a part that only has the card's (and back)
    const alt = v.endsWith("-gl") ? v.slice(0, -3) : `${v}-gl`;
    return opts.includes(alt) ? alt : SKIP;
  }
  return v;
}

/** The config with `items` pasted on the fields of `schema`: by role (a part) or by path (a card). */
export function pasteLook(c: Cfg, schema: Schema[], items: LookItem[], byPath = false): Cfg {
  let next = c;
  const leaves = lookLeaves(schema);
  if (byPath) {
    const src = new Map(items.map((i) => [i.path.join("."), i.value]));
    for (const l of leaves) {
      const key = l.path.join(".");
      if (!src.has(key)) continue;
      const v = fit(src.get(key), l.path, l.field);
      if (v !== SKIP) next = put(next, l.path, structuredClone(v));
    }
    return next;
  }
  const byRole = new Map<string, unknown[]>();
  for (const i of items) byRole.set(i.role, [...(byRole.get(i.role) ?? []), i.value]);
  const seen = new Map<string, number>();
  for (const l of leaves) {
    const vals = byRole.get(l.role);
    if (!vals?.length) continue;
    const i = seen.get(l.role) ?? 0;
    seen.set(l.role, i + 1);
    const v = fit(vals[Math.min(i, vals.length - 1)], l.path, l.field);
    if (v !== SKIP) next = put(next, l.path, structuredClone(v));
  }
  return next;
}

/** Whether pasting would change anything here (the paste button is off when not). */
export function pasteFits(schema: Schema[], items: LookItem[] | undefined, byPath = false): boolean {
  if (!items?.length) return false;
  const leaves = lookLeaves(schema);
  if (byPath) {
    const keys = new Set(items.map((i) => i.path.join(".")));
    return leaves.some((l) => keys.has(l.path.join(".")));
  }
  const roles = new Set(items.map((i) => i.role));
  return leaves.some((l) => roles.has(l.role));
}

/** Copy / paste one part's look: two small buttons in the header of its group (slot "icons"). */
export function lookButtons(title: string, schema: Schema[], c: Cfg | undefined, paste: (items: LookItem[]) => void) {
  const cl = getLookClip();
  const can = !!cl && pasteFits(schema, cl.items);
  // the buttons sit in the panel's header: a click must not open or close it
  const stop = (e: Event) => e.stopPropagation();
  return html`<span slot="icons" class="lookclip" @click=${stop} @keydown=${stop}>
    <button class="lookbtn" title=${t("Copy look")} @click=${() => setLookClip({ kind: "part", title, items: copyLook(schema, c) })}>
      <ha-icon .icon=${"mdi:content-copy"}></ha-icon>
    </button>
    <button class="lookbtn" ?disabled=${!can} title=${cl ? `${t("Paste look")}: ${cl.title}` : t("Paste look")} @click=${() => cl && paste(cl.items)}>
      <ha-icon .icon=${"mdi:content-paste"}></ha-icon>
    </button>
  </span>`;
}

export const lookClipStyles = css`
  .lookclip {
    display: inline-flex;
    gap: 2px;
    margin-inline-end: 4px;
  }
  .lookbtn {
    display: grid;
    place-items: center;
    width: 30px;
    height: 30px;
    border: 0;
    border-radius: 50%;
    background: none;
    color: var(--secondary-text-color);
    cursor: pointer;
    --mdc-icon-size: 17px;
  }
  .lookbtn:hover:not(:disabled) {
    background: color-mix(in srgb, var(--primary-text-color) 8%, transparent);
    color: var(--primary-text-color);
  }
  .lookbtn:disabled {
    opacity: 0.3;
    cursor: default;
  }
  .lookcard {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    margin: 4px 0 2px;
  }
  .lookcard .look {
    flex: 0 1 auto;
    padding: 6px 10px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    --mdc-icon-size: 16px;
  }
  .lookcard .look:disabled {
    opacity: 0.45;
    cursor: default;
  }
  .lookclip-what {
    font-size: 12px;
    color: var(--secondary-text-color);
  }
`;
