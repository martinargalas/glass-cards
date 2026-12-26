import { t as Mi, u as Ni, i as Lo, N as Le, A, b, a as Kt, k as Wi, c as _t, n as Ii, d as qi, e as Ne, o as Ia, r as yt, s as rt, f as mo, p as Je, g as be, P as ce, h as qa, l as Ha, j as ja, L as Fa, m as Hi, q as jo, v as ji, w as F, x as ho, y as Fi, z as Ui, B as Gi, C as Ki, D as Do, E as Vi, F as Yi, G as Ji, H as Xi, I as Zi, J as Qi, K as es, M as ts, O as os, Q as as, R as is, S as ss, T as ns, U as rs, V as ls, W as cs, X as ds, Y as ps, Z as ms, _ as hs, $ as us, a0 as _s, a1 as gs, a2 as bs, a3 as ys, a4 as fs, a5 as ws, a6 as vs, a7 as ks, a8 as ft, a9 as Qe, aa as uo, ab as _o, ac as go, ad as xs, ae as $s, af as z, ag as Ss, ah as ne, ai as ze, aj as Dt, ak as As, al as Ua, am as Cs, an as Fo, ao as Uo, ap as Ee, aq as Os, ar as Eo, as as Ga, at as Go, au as ie, av as Ts, aw as Ko, ax as Ps, ay as Q, az as Ls, aA as Xt, aB as Zt, aC as Ds, aD as Es, aE as wt, aF as vt, aG as zs, aH as Rs, aI as Bs, aJ as Ms, aK as lt, aL as Vo, aM as Ns, aN as Ws, aO as Is, aP as qs, aQ as Hs, aR as Yo, aS as js, aT as Fs, aU as Jo, aV as Us, aW as Gs, aX as Xo, aY as Zo, aZ as Ks, a_ as Vs, a$ as Qo, b0 as Ys, b1 as Js, b2 as Xs } from "./glass-core.js?v=1cf3f21585";
import { b3 as zl } from "./glass-core.js?v=1cf3f21585";
const Ka = "glass-cards-editor-lang";
let Et = (() => {
  try {
    return localStorage.getItem(Ka) || "auto";
  } catch {
    return "auto";
  }
})();
const zt = () => Et, Vt = () => Et === "auto" ? Ni() : Et;
function Va(i) {
  Et = i;
  try {
    localStorage.setItem(Ka, i);
  } catch {
  }
  window.dispatchEvent(new CustomEvent("glass-lang", { detail: i }));
}
function c(i, e) {
  return i ? Mi(Vt(), i, e) : "";
}
function At(i) {
  if (Vt() === "en") return i;
  const e = (t) => {
    if (Array.isArray(t)) return t.map(e);
    if (!t || typeof t != "object") return t;
    const o = {};
    for (const [a, s] of Object.entries(t)) o[a] = (a === "label" || a === "title" || a === "helper") && typeof s == "string" ? c(s) : e(s);
    return o;
  };
  return e(i);
}
const Qt = ["primary", "accent", "red", "pink", "purple", "deep-purple", "indigo", "blue", "light-blue", "cyan", "teal", "mint", "green", "light-green", "lime", "yellow", "amber", "orange", "deep-orange", "brown", "grey", "blue-grey", "black", "white"], Zs = (i) => `#${i.map((e) => Math.max(0, Math.min(255, Math.round(e))).toString(16).padStart(2, "0")).join("")}`, Qs = (i) => {
  const e = i.replace("#", "");
  return e.length === 6 ? [0, 2, 4].map((t) => parseInt(e.slice(t, t + 2), 16)) : void 0;
}, Ft = class Ft extends Lo {
  constructor() {
    super(), this._open = !1;
  }
  get _rgb() {
    return !!this.selector?.glass_color?.rgb;
  }
  /** What the value draws as, and its name when it is a preset. */
  _shown() {
    const e = this.value;
    if (e == null || e === "" || e === "none") return {};
    if (Array.isArray(e)) {
      const t = Zs(e), o = Qt.find((a) => Le[a]?.toLowerCase() === t);
      return { css: t, hex: t, name: o };
    }
    return e === "auto" ? { css: ea, name: e } : e === "primary" || e === "accent" ? { css: ta(e), name: e } : Le[e] ? { css: Le[e], hex: Le[e], name: e } : { css: e, hex: /^#[0-9a-f]{6}$/i.test(e) ? e : void 0 };
  }
  _set(e) {
    let t = e;
    if (e && this._rgb) {
      const o = e.startsWith("#") ? e : Le[e];
      t = o ? Qs(o) : void 0;
    }
    this.value = t, this.dispatchEvent(new CustomEvent("value-changed", { detail: { value: t }, bubbles: !0, composed: !0 }));
  }
  render() {
    const e = this._shown(), t = this._rgb ? Qt.filter((a) => Le[a]) : Qt, o = e.name ? c(oa(e.name)) : e.hex ? e.hex.toUpperCase() : c("Default");
    return b`<div class="field ${this.disabled ? "off" : ""}">
      <button class="trigger" ?disabled=${this.disabled} @click=${() => this._open = !this._open} aria-expanded=${this._open ? "true" : "false"}>
        <span class="lbl">${this.label ?? ""}</span>
        <span class="val"><i class="sw ${e.css ? "" : "empty"}" style=${e.css ? `background:${e.css}` : ""}></i>${o}</span>
        <ha-icon .icon=${this._open ? "mdi:menu-up" : "mdi:menu-down"}></ha-icon>
      </button>
      ${this._open ? b`<div class="pop">
            <div class="grid">
              <button class="sw empty ${e.css ? "" : "on"}" title=${c("Default")} @click=${() => this._set(void 0)}></button>
              ${this.selector?.glass_color?.auto && !this._rgb ? b`<button class="sw ${e.name === "auto" ? "on" : ""}" title=${c("By the background")} style="background:${ea}" @click=${() => this._set("auto")}></button>` : A}
              ${t.map(
      (a) => b`<button
                  class="sw ${e.name === a ? "on" : ""}"
                  title=${c(oa(a))}
                  style="background:${ta(a)}"
                  @click=${() => this._set(a)}
                ></button>`
    )}
            </div>
            <div class="custom">
              <label class="pick ${e.hex && !e.name ? "on" : ""}" title=${c("Any colour")}>
                <input type="color" .value=${e.hex ?? "#808080"} @input=${(a) => this._set(a.target.value)} />
              </label>
              <span>${c("Any colour")}</span>
              <input
                class="hex"
                placeholder="#RRGGBB"
                .value=${e.hex && !e.name ? e.hex.toUpperCase() : ""}
                @change=${(a) => {
      const s = a.target.value.trim(), n = s.startsWith("#") ? s : `#${s}`;
      s ? /^#[0-9a-f]{6}$/i.test(n) && this._set(n.toLowerCase()) : this._set(void 0);
    }}
              />
            </div>
          </div>` : A}
      ${this.helper ? b`<div class="helper">${this.helper}</div>` : A}
    </div>`;
  }
};
Ft.properties = {
  hass: { attribute: !1 },
  selector: { attribute: !1 },
  value: { attribute: !1 },
  label: {},
  helper: {},
  disabled: { type: Boolean },
  _open: { state: !0 }
}, Ft.styles = Kt`
    :host {
      display: block;
    }
    .field.off {
      opacity: 0.5;
    }
    .trigger {
      width: 100%;
      min-height: 56px;
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      grid-template-rows: auto auto;
      align-items: center;
      column-gap: 8px;
      padding: 6px 12px 6px 16px;
      box-sizing: border-box;
      border: 0;
      border-bottom: 1px solid var(--secondary-text-color);
      border-radius: 4px 4px 0 0;
      background: var(--mdc-text-field-fill-color, rgba(127, 127, 127, 0.08));
      color: var(--primary-text-color);
      font: inherit;
      text-align: left;
      cursor: pointer;
    }
    .lbl {
      grid-column: 1;
      font-size: 12px;
      color: var(--secondary-text-color);
    }
    .val {
      grid-column: 1;
      display: flex;
      align-items: center;
      gap: 8px;
      min-width: 0;
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
    }
    .trigger ha-icon {
      grid-column: 2;
      grid-row: 1 / span 2;
      color: var(--secondary-text-color);
    }
    .sw {
      flex: none;
      width: 18px;
      height: 18px;
      border-radius: 50%;
      box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.18);
      display: inline-block;
    }
    /* "default": a slashed ring */
    .sw.empty {
      background: linear-gradient(135deg, transparent 45%, var(--error-color, #db4437) 45% 55%, transparent 55%);
      box-shadow: inset 0 0 0 1px var(--divider-color, rgba(0, 0, 0, 0.3));
    }
    .pop {
      padding: 10px 4px 4px;
    }
    .grid {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .grid .sw {
      width: 26px;
      height: 26px;
      border: 0;
      padding: 0;
      cursor: pointer;
    }
    .grid .sw.on,
    .pick.on {
      outline: 2px solid var(--primary-color);
      outline-offset: 2px;
    }
    .custom {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-top: 10px;
      font-size: 14px;
      color: var(--secondary-text-color);
    }
    /* the full picker: a rainbow ring around the browser's colour input */
    .pick {
      position: relative;
      width: 30px;
      height: 30px;
      flex: none;
      border-radius: 50%;
      background: conic-gradient(red, yellow, lime, cyan, blue, magenta, red);
      cursor: pointer;
    }
    .pick input {
      position: absolute;
      inset: 0;
      opacity: 0;
      width: 100%;
      height: 100%;
      cursor: pointer;
    }
    .hex {
      width: 90px;
      margin-left: auto;
      padding: 6px 8px;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.2));
      border-radius: 6px;
      background: none;
      color: var(--primary-text-color);
      font: 13px monospace;
    }
    .helper {
      padding: 4px 16px 0;
      font-size: 12px;
      color: var(--secondary-text-color);
    }
  `;
let bo = Ft;
const ea = "linear-gradient(135deg, #1c1c1e 50%, #fff 50%)", ta = (i) => i === "accent" ? "var(--glass-accent, var(--accent-color))" : i === "primary" ? "var(--primary-color)" : Le[i];
function oa(i) {
  return i === "auto" ? "By the background" : i.replace(/-/g, " ").replace(/^./, (e) => e.toUpperCase());
}
customElements.get("ha-selector-glass_color") || customElements.define("ha-selector-glass_color", bo);
const Rt = "glass-cards-look-clipboard";
let it;
try {
  it = JSON.parse(localStorage.getItem(Rt) ?? "null") ?? void 0;
} catch {
  it = void 0;
}
const zo = () => it;
function Ro(i) {
  it = i;
  try {
    i ? localStorage.setItem(Rt, JSON.stringify(i)) : localStorage.removeItem(Rt);
  } catch {
  }
  window.dispatchEvent(new CustomEvent("glass-look-clipboard", { detail: i && { look: i.title } }));
}
window.addEventListener("storage", (i) => {
  if (i.key === Rt) {
    try {
      it = JSON.parse(i.newValue ?? "null") ?? void 0;
    } catch {
      it = void 0;
    }
    window.dispatchEvent(new Event("glass-look-clipboard"));
  }
});
function en(i, e) {
  const t = i[i.length - 1], o = i.slice(0, -1).some((s) => s.endsWith("_on")) || t.endsWith("_on_glass") ? "@on" : "", a = i[0] === "fonts" ? "font:" : i[0] === "icons" ? "icon:" : "";
  return a ? a + (t === "color" ? "col" : t) + o : t === "glass" || t.endsWith("_glass") ? "mat" + o : e.tint || t.endsWith("_tint") || e.selector?.ui_color || e.selector?.color_rgb || t === "color" || /_(color|background)$/.test(t) ? "col" + o : t.slice(t.lastIndexOf("_") + 1) + o;
}
function Yt(i, e = []) {
  return i.flatMap((t) => {
    if (!t || t.custom === "hint") return [];
    if (Array.isArray(t.schema)) return Yt(t.schema, t.name ? [...e, t.name] : e);
    if (!t.name || !t.selector && !t.tint) return [];
    const o = [...e, t.name];
    return [{ path: o, role: en(o, t), field: t }];
  });
}
const tn = (i, e) => e.reduce((t, o) => t?.[o], i);
function yo(i, e, t) {
  const [o, ...a] = e, s = { ...i }, n = a.length ? yo(s[o] && typeof s[o] == "object" ? s[o] : {}, a, t) : t;
  return n === void 0 || n === "" || a.length && !Object.keys(n).length ? delete s[o] : s[o] = n, s;
}
function Bo(i, e) {
  return Yt(i).map((t) => ({ role: t.role, path: t.path, value: structuredClone(tn(e, t.path)) }));
}
const We = Symbol("skip"), on = (i) => "#" + i.map((e) => Math.round(Number(e) || 0).toString(16).padStart(2, "0")).join("");
function aa(i) {
  if (Array.isArray(i)) return i.map(Number);
  if (typeof i != "string") return;
  const e = (Le[i.trim().toLowerCase()] ?? i).trim(), t = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(e);
  if (!t) return;
  const o = t[1].length === 3 ? [...t[1]].map((a) => a + a).join("") : t[1];
  return [0, 2, 4].map((a) => parseInt(o.slice(a, a + 2), 16));
}
function ia(i, e, t) {
  if (i === void 0 || i === "" || i === null) return;
  const o = e[e.length - 1], a = (r) => !!r && typeof r == "object" && !Array.isArray(r);
  if (t.tint || o.endsWith("_tint")) {
    if (a(i)) return i;
    const r = aa(i);
    return r ? { color: r, strength: 30 } : We;
  }
  if (a(i) && (i = i.color), i === void 0) return;
  const s = t.selector ?? {};
  if (s.color_rgb) return aa(i) ?? We;
  if (s.ui_color) return Array.isArray(i) ? on(i) : typeof i == "string" ? i : We;
  if (s.number) return typeof i == "number" ? i : We;
  const n = s.select?.options?.map((r) => typeof r == "object" ? r.value : r);
  if (n && typeof i == "string" && !n.includes(i)) {
    const r = i.endsWith("-gl") ? i.slice(0, -3) : `${i}-gl`;
    return n.includes(r) ? r : We;
  }
  return i;
}
function gt(i, e, t, o = !1) {
  let a = i;
  const s = Yt(e);
  if (o) {
    const l = new Map(t.map((d) => [d.path.join("."), d.value]));
    for (const d of s) {
      const p = d.path.join(".");
      if (!l.has(p)) continue;
      const m = ia(l.get(p), d.path, d.field);
      m !== We && (a = yo(a, d.path, structuredClone(m)));
    }
    return a;
  }
  const n = /* @__PURE__ */ new Map();
  for (const l of t) n.set(l.role, [...n.get(l.role) ?? [], l.value]);
  const r = /* @__PURE__ */ new Map();
  for (const l of s) {
    const d = n.get(l.role);
    if (!d?.length) continue;
    const p = r.get(l.role) ?? 0;
    r.set(l.role, p + 1);
    const m = ia(d[Math.min(p, d.length - 1)], l.path, l.field);
    m !== We && (a = yo(a, l.path, structuredClone(m)));
  }
  return a;
}
function an(i, e, t = !1) {
  if (!e?.length) return !1;
  const o = Yt(i);
  if (t) {
    const s = new Set(e.map((n) => n.path.join(".")));
    return o.some((n) => s.has(n.path.join(".")));
  }
  const a = new Set(e.map((s) => s.role));
  return o.some((s) => a.has(s.role));
}
function fo(i, e, t, o) {
  const a = zo(), s = !!a && an(e, a.items), n = (r) => r.stopPropagation();
  return b`<span slot="icons" class="lookclip" @click=${n} @keydown=${n}>
    <button class="lookbtn" title=${c("Copy look")} @click=${() => Ro({ kind: "part", title: i, items: Bo(e, t) })}>
      <ha-icon .icon=${"mdi:content-copy"}></ha-icon>
    </button>
    <button class="lookbtn" ?disabled=${!s} title=${a ? `${c("Paste look")}: ${a.title}` : c("Paste look")} @click=${() => a && o(a.items)}>
      <ha-icon .icon=${"mdi:content-paste"}></ha-icon>
    </button>
  </span>`;
}
const Ya = Kt`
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
`, sa = /* @__PURE__ */ new Map();
function sn(i, e) {
  let t = sa.get(e);
  return t || (t = i.callWS({ type: "lovelace/config", url_path: e }).then(
    (o) => (o.views ?? []).map((a, s) => {
      const r = [...a.cards ?? [], ...(a.sections ?? []).map((l) => ({ type: "vertical-stack", cards: l.cards ?? [] }))].filter((l) => _t(l) === "popup").length;
      return { value: String(a.path ?? s), label: `${a.title ?? a.path ?? c("View {n}", { n: s + 1 })} – ${r ? c("{n} pop-ups", { n: r }) : c("no pop-ups")}` };
    })
  ).catch(() => []), sa.set(e, t)), t;
}
const Ja = {
  entities: ["Entities", "mdi:format-list-bulleted"],
  "vertical-stack": ["Vertical stack", "mdi:view-agenda-outline"],
  "horizontal-stack": ["Horizontal stack", "mdi:view-column-outline"],
  grid: ["Card grid", "mdi:view-grid-outline"],
  markdown: ["Text (Markdown)", "mdi:text"],
  picture: ["Picture", "mdi:image-outline"],
  "picture-elements": ["Picture elements", "mdi:image-edit-outline"],
  tile: ["Tile", "mdi:card-outline"],
  button: ["Button", "mdi:gesture-tap-button"],
  "custom:apexcharts-card": ["Chart (ApexCharts)", "mdi:chart-line"],
  "custom:mini-graph-card": ["Mini graph", "mdi:chart-line"],
  "custom:layout-card": ["Card layout", "mdi:view-dashboard-outline"],
  "custom:button-card": ["Button (button-card)", "mdi:gesture-tap-button"]
}, De = { mobile: "Mobile", tablet: "Tablet / desktop", desktop: "Desktop" };
function Xa(i, e, t = 0) {
  if (!(!i || typeof i != "object" || t > 6)) {
    if (e(i)) return i;
    for (const o of [...Array.isArray(i.cards) ? i.cards : [], i.card].filter(Boolean)) {
      const a = Xa(o, e, t + 1);
      if (a) return a;
    }
  }
}
function na(i) {
  return (i ?? []).map((e) => {
    const t = e.entity ?? e.condition?.entity, o = e.state ?? e.state_not;
    return t === "sun.sun" ? o === "above_horizon" ? c("day") : o === "below_horizon" ? c("night") : `${c("sun")} ${o}` : e.condition === "screen" ? "by screen width" : e.condition === "select" ? `${e.group} = ${[e.id].flat().join(" / ")}` : t ? `${t.split(".")[1]} ${e.state_not !== void 0 ? "≠" : "="} ${o}` : e.condition ?? "";
  }).filter(Boolean).join(", ");
}
const et = ["mobile", "tablet"];
function Ie(i, e) {
  return !Array.isArray(i.visible_on) || i.visible_on.includes(e) || e === "tablet" && i.visible_on.includes("desktop");
}
function Za(i, e, t) {
  const o = et.filter((n) => n === e ? t : Ie(i, n));
  if (!o.length) return i;
  const { visible_on: a, ...s } = i;
  return o.length === et.length ? s : { ...s, visible_on: o.includes("tablet") ? [...o, "desktop"] : o };
}
function Ct(i, e) {
  const t = i.responsive?.[e]?.view_layout?.order ?? i.view_layout?.order;
  return t === void 0 ? "" : String(t);
}
function Qa(i, e, t) {
  const o = t.trim() === "" ? void 0 : Number(t);
  if (o !== void 0 && Number.isNaN(o)) return i;
  const a = { ...i.responsive ?? {} }, s = { ...a[e] ?? {} }, n = { ...s.view_layout ?? {} };
  o === void 0 ? delete n.order : n.order = o, Object.keys(n).length ? s.view_layout = n : delete s.view_layout, Object.keys(s).length ? a[e] = s : delete a[e];
  const { responsive: r, ...l } = i;
  return Object.keys(a).length ? { ...l, responsive: a } : l;
}
function ra(i, e, t) {
  const o = { ...i.view_layout ?? {} }, a = { ...o.select ?? {}, [e]: t.trim() };
  a[e] || delete a[e], a.group || a.id ? o.select = a : delete o.select;
  const { view_layout: s, ...n } = i;
  return Object.keys(o).length ? { ...n, view_layout: o } : n;
}
function ei(i, e) {
  const { visibility: t, ...o } = i;
  return e?.length ? { ...o, visibility: e } : o;
}
let la;
function nn() {
  return customElements.get("ha-card-conditions-editor") ? Promise.resolve() : (la ??= (async () => {
    (await window.loadCardHelpers?.())?.createCardElement({ type: "conditional", conditions: [], card: { type: "markdown", content: "" } }), await (await customElements.whenDefined("hui-conditional-card"))?.getConfigElement?.(), await customElements.whenDefined("ha-card-conditions-editor");
  })().catch(() => {
  }), la);
}
function ti(i) {
  return i.inline || i.side === "inline" ? ["In a panel", "mdi:dock-window"] : i.side === "left" ? ["At the left of the screen", "mdi:dock-left"] : i.side === "right" ? ["At the right of the screen", "mdi:dock-right"] : ["At the bottom of the screen", "mdi:dock-bottom"];
}
const ca = /* @__PURE__ */ new WeakMap();
function Ae(i) {
  if (!i || !("studio_name" in i)) return i;
  let e = ca.get(i);
  if (!e) {
    const { studio_name: t, ...o } = i;
    ca.set(i, e = o);
  }
  return e;
}
function Ot(i, e) {
  const t = typeof e == "string" ? e.trim() : "";
  return t ? { ...Ae(i), studio_name: t } : Ae(i);
}
function Y(i) {
  if (typeof i.studio_name == "string" && i.studio_name) {
    const r = Y(Ae(i));
    return { ...r, title: i.studio_name, sub: [r.title, r.sub].filter(Boolean).join(" · ") };
  }
  const e = Array.isArray(i.visible_on) ? i.visible_on : void 0, t = e ? e.filter((r) => r !== "desktop" || !e.includes("tablet")).map((r) => c(De[r] ?? r)) : [];
  if (Array.isArray(i.visibility) && i.visibility.length) {
    const { visibility: r, ...l } = i, d = Y(l), p = na(i.visibility);
    return { ...d, sub: [p && `${c("Only ")}${p}`, d.sub].filter(Boolean).join(" · ") };
  }
  if (i.type === "conditional") {
    const r = Y(i.card ?? {}), l = na(i.conditions);
    return { ...r, sub: [l && `${c("Only ")}${l}`, r.sub].filter(Boolean).join(" · "), badges: [...t, ...r.badges] };
  }
  const o = Xa(i, (r) => r.type === "custom:bubble-card" && r.card_type === "pop-up" || r.type === "custom:glass-popup");
  if (o)
    return {
      title: `${c("Pop-up")}: ${o.name ?? o.hash ?? c("untitled")}`,
      sub: o.hash ? `${c("Opened by a button or the link")} ${o.hash}` : "",
      icon: o.icon ?? "mdi:dock-window",
      badges: t
    };
  if (i.type === "custom:bubble-card" && i.card_type === "horizontal-buttons-stack") {
    const r = Object.keys(i).filter((l) => /^\d+_name$/.test(l)).sort((l, d) => parseInt(l) - parseInt(d)).map((l) => i[l]);
    return { title: c("Bottom navigation bar"), sub: r.length ? r.join(", ") : c("Buttons open pop-ups"), icon: "mdi:dock-bottom", badges: t };
  }
  const a = String(i.type ?? "");
  if (a === "custom:glass-dock") {
    const [r, l] = ti(i);
    return { title: i.name ?? c("Dock"), sub: c(r), icon: l, badges: t };
  }
  if (a.startsWith("custom:glass-")) {
    const l = (window.customCards?.find((d) => d.type === a.slice(7))?.name ?? a.slice(7)).replace(/^Glass – /, "");
    return n(c(l.charAt(0).toUpperCase() + l.slice(1)), i.icon ?? "mdi:card-outline");
  }
  const s = Ja[a];
  return n(s?.[0] ? c(s[0]) : a.replace("custom:", ""), s?.[1] ?? "mdi:card-outline");
  function n(r, l) {
    const d = i.name ?? i.title, p = Array.isArray(i.cards) ? c("{n} cards", { n: i.cards.length }) : "", m = typeof i.entity == "string" ? i.entity : "";
    return d && typeof d == "string" ? { title: d, sub: [r, p].filter(Boolean).join(" · "), icon: l, badges: t } : { title: r, sub: p || m, icon: l, badges: t };
  }
}
let ht;
function da(i, e) {
  ht = { kind: i, keys: e };
}
function oi(i) {
  const e = String(i.type ?? "");
  if (e === "custom:glass-popup" || e === "custom:bubble-card" && i.card_type === "pop-up") return c("Pop-up");
  if (e === "custom:glass-dock") return c("Dock");
  if (e.startsWith("custom:glass-")) {
    const a = (window.customCards?.find((s) => s.type === e.slice(7))?.name ?? e.slice(7)).replace(/^Glass – /, "");
    return c(a.charAt(0).toUpperCase() + a.slice(1));
  }
  const t = Ja[e];
  return t?.[0] ? c(t[0]) : e.replace("custom:", "") || c("Card");
}
const pa = [
  ["wraps", "Wraps"],
  ["requires", "Requires"]
], ai = "glass-editor-open";
let Xe;
function wo(i, e) {
  if (!Xe)
    try {
      Xe = JSON.parse(localStorage.getItem(ai) ?? "{}");
    } catch {
      Xe = {};
    }
  return Xe[i] ?? e;
}
function ma(i, e) {
  wo(i, e), Xe[i] = e;
  try {
    localStorage.setItem(ai, JSON.stringify(Xe));
  } catch {
  }
}
const Ce = {
  header: ["Header", "Usually the date and name day."],
  top: ["Top bar", "Status chips and people."],
  left: ["Side column", "Clock, weather, calendar…"],
  right: ["Second side column", ""],
  main: ["Main area", "Mostly room cards."]
}, ye = ["header", "top", "left", "main"];
function rn(i, e) {
  const t = [...ye.map((s) => i[s]), ...Object.values(i.areas ?? {})], o = (s) => s?.type === "custom:glass-panel" && !(Array.isArray(s.cards) && s.cards.length);
  if (t.some((s) => Array.isArray(s) && s.some((n) => !o(n)))) return i;
  const a = { ...i, areas: {} };
  for (const s of ye) delete a[s];
  for (const s of be(e)) {
    if (s === ".") continue;
    const n = [{ type: "custom:glass-panel", cards: [] }];
    ye.includes(s) ? a[s] = n : a.areas[s] = n;
  }
  return Object.keys(a.areas).length || delete a.areas, a;
}
const Bt = {
  "custom:glass-chart": "apexcharts-card",
  "custom:glass-camera": "webrtc-camera"
}, ln = { "apexcharts-card": "apexcharts-card", "webrtc-camera": "WebRTC Camera" }, ii = (i) => !Bt[i] || !!customElements.get(Bt[i]), si = (i) => ii(i) ? void 0 : `${c("Requires")} ${ln[Bt[i]] ?? Bt[i]} (HACS) – ${c("install it first")}`, ni = "https://buymeacoffee.com/argii", ri = "https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png", li = [
  ["custom:glass-room-card", "Room", "mdi:sofa-outline", "Room icon or photo with device buttons"],
  ["custom:glass-panel", "Panel", "mdi:view-dashboard-outline", "Glass frame that holds other cards"],
  ["custom:glass-status-bar", "Status bar", "mdi:dots-horizontal-circle-outline", "Chips with values (temperature, power…)"],
  ["custom:glass-people", "People", "mdi:account-group-outline", "People's photos, where they are and phone battery"],
  ["custom:glass-clock-weather", "Clock and weather", "mdi:weather-partly-cloudy", "Time, current weather and forecast"],
  ["custom:glass-date-header", "Date and name day", "mdi:calendar-today", "Today's date and more lines of text"],
  ["custom:glass-calendar", "Calendar", "mdi:calendar-month-outline", "Upcoming events by day"],
  ["custom:glass-calendar-view", "Full calendar", "mdi:calendar-blank-multiple", "Full-size calendar – add, edit and drag events"],
  ["custom:glass-divider", "Divider", "mdi:minus", "Rounded separator line"],
  ["custom:glass-tabs", "Tabs", "mdi:tab", "Switch that picks which cards of a panel show"],
  ["custom:glass-now", "Running now", "mdi:play-circle-outline", "Everything that is on, switched off with one tap"],
  ["custom:glass-dock", "Dock", "mdi:dock-bottom", "Icon bar at the bottom that opens pop-ups"],
  ["custom:glass-automation", "Automation switch", "mdi:robot-outline", "An automation on / off, and for how long a switch-off lasts"],
  ["custom:glass-sun-shading", "Sun and shading", "mdi:sun-compass", "The sun over a compass with your windows, the light and the shading decision"],
  ["custom:glass-value-grid", "Value grid", "mdi:table-cog", "Numbers with − / + in a table, a column per season or mode"],
  ["custom:glass-media", "Media player", "mdi:music-circle-outline", "What plays with its cover, controls, volume and speakers"],
  ["custom:glass-light", "Lights", "mdi:lightbulb-group-outline", "Scenes and a brightness bar per light"],
  ["custom:glass-blind", "Blind", "mdi:blinds-horizontal", "Position and tilt of a blind, roller or gate"],
  ["custom:glass-thermostat", "Thermostat", "mdi:thermostat", "Room temperature, set point and its history"],
  ["custom:glass-timer", "Timer", "mdi:timer-outline", "Kitchen timers on a dial – drag to the minutes, presets, pause"],
  ["custom:glass-heat-pump", "Heat pump", "mdi:heat-pump-outline", "Heat flow, heating mode, hot water and the curve"],
  ["custom:glass-appliance", "Appliances", "mdi:washing-machine", "Vacuums, mowers and washers with their controls"],
  ["custom:glass-room-map", "Room map", "mdi:robot-vacuum", "A robot's map: clean or mow just the picked rooms"],
  ["custom:glass-camera", "Camera", "mdi:cctv", "Live picture and Frigate's recordings"],
  ["custom:glass-security", "Security", "mdi:shield-home", "Alarm panel: modes, countdown, keypad (Alarmo or any alarm)"],
  ["custom:glass-alarms", "Alarms", "mdi:alarm", "Alarms with their days, speakers and sound"],
  ["custom:glass-alarm-ring", "Alarm ringing", "mdi:alarm-bell", "Snooze and slide to stop when an alarm rings – over the dashboard or in a pop-up"],
  ["custom:glass-screensaver", "Screensaver", "mdi:clock-digital", "Flip clock, liquid glass clock or what plays – over a tablet's whole screen"],
  ["custom:glass-notifications", "Notifications", "mdi:bell-outline", "Messages and alerts in a pill from the top"],
  ["custom:glass-air-quality", "Air quality", "mdi:air-filter", "Air quality index and every pollutant"],
  ["custom:glass-radar", "Radar", "mdi:radar", "Clouds and precipitation radar over the last hour"],
  ["custom:glass-chart", "Chart", "mdi:chart-areaspline", "apexcharts-card in the dashboard's look"],
  ["custom:glass-tile", "Device tile", "mdi:toggle-switch-outline", "One device on a tile: a switch, its photo and a level bar"],
  ["custom:glass-graph", "Graph", "mdi:chart-bell-curve-cumulative", "A few sensors' last hours, one at a time, their names as tabs"],
  ["custom:glass-schedule", "Weekly schedule", "mdi:calendar-clock", "Heating schedule by day – modes or temperatures, across or down a phone"],
  ["custom:glass-period-bar", "Period bar", "mdi:calendar-range", "Day, month or year for the charts"],
  ["custom:glass-popup-header", "Pop-up header", "mdi:page-layout-header", "Icon, name and a close button for a pop-up"],
  // any other card (HA's own or from HACS): starts as a Markdown card, change it in the card's YAML
  ["markdown", "Other card (YAML)", "mdi:code-braces", "Any Home Assistant or HACS card – edit its YAML"]
];
function cn(i) {
  return /^\s*(\d*\.?\d+(px|%|vh|vw|dvh|svh|lvh|rem|em)?)?\s*$/i.test(i);
}
const dn = /* @__PURE__ */ new Set(["glass", "glass_tint", "tile_glass", "tile_tint", "control_glass", "control_tint", "bar_glass", "bar_tint", "fonts", "icons", "button_size"]), pn = {
  top: "Top, across",
  "top-left": "Top left",
  "top-right": "Top right",
  middle: "Middle, across",
  "middle-left": "Middle left",
  "middle-right": "Middle right",
  bottom: "Bottom, across",
  "bottom-left": "Bottom left",
  "bottom-right": "Bottom right"
}, kt = (i) => `#a1b2${(i + 16).toString(16).padStart(2, "0")}`, mn = (i) => `rgb(161, 178, ${parseInt(i.slice(5), 16)})`, hn = /active|_on_|^on_|picked|selected|seen|alert|now|current|heat|cool|dry|fan|auto|dhw|rod|idle|night|pause|handle|today|playing|ring|alarm|armed|open|closed|unlock|sheet|menu|settings|options|modes|picker|dialog|popover|presets|choices|add|keys|message|actions|player|switcher|event|timeline|volume|speakers|badge/;
function un(i) {
  const e = [], t = (o) => o.forEach((a) => {
    const s = a.selector ?? {};
    a.name && (a.autoActive || !hn.test(String(a.name))) && !["glass", "glass_tint", "control_glass", "control_tint", "tile_glass", "tile_tint", "bar_glass", "bar_tint"].includes(a.name) && (s.ui_color || s.glass_color || /_glass$/.test(a.name)) && e.push(String(a.name)), Array.isArray(a.schema) && t(a.schema);
  });
  return t(i), [...new Set(e)];
}
function _n(i, e, t) {
  const o = (a) => {
    if (a.name && t.has(String(a.name))) {
      const s = String(a.name), n = s.endsWith("_color") ? s.replace(/_color$/, "_glass") : s;
      return e.has(s) || e.has(n) ? a : void 0;
    }
    if (Array.isArray(a.schema)) {
      const s = a.schema.map(o).filter((n) => !!n);
      return s.length ? { ...a, schema: s } : void 0;
    }
    return a;
  };
  return i.map(o).filter((a) => !!a);
}
function ci(i, e) {
  const t = [], o = /* @__PURE__ */ new Set(), a = (l) => l.forEach((d) => (d?.name && o.add(String(d.name)), Array.isArray(d?.schema) && a(d.schema)));
  a(i);
  const s = [], n = (l) => l.flatMap((d) => {
    if (d.custom === "section" && d.key === "look" && Array.isArray(d.schema))
      return t.push(...d.schema), [];
    if (d.name && (dn.has(d.name) || d.name.endsWith("_glass") || d.selector?.ui_color)) {
      t.push(d);
      const p = d.name.replace(/_glass$/, "");
      return d.name.endsWith("_glass") && !o.has(`${p}_active_color`) && t.push({
        name: `${p}_active_color`,
        label: "Active colour",
        helper: "Its tint when on, picked or selected – over the material picked",
        selector: { ui_color: {} },
        autoActive: !0,
        ...d.group ? { group: d.group } : {}
      }), [];
    }
    if (Array.isArray(d.schema) && (d.type === "grid" || d.type === "expandable" || d.custom === "section")) {
      const p = n(d.group ? d.schema.map((m) => ({ group: d.group, ...m })) : d.schema);
      return p.length ? [{ ...d, schema: p }] : [];
    }
    return [d];
  }), r = n(i).filter((l) => {
    const d = l.type === "expandable" && l.title === "Advanced" || l.custom === "section" && l.key === "advanced";
    return d && s.push(...l.schema), !d;
  });
  return e?.length && t.push(...Nn(e)), { content: r, look: t, adv: s };
}
const gn = /* @__PURE__ */ new Set(["glass", "glass_tint", "tile_glass", "tile_tint", "fonts"]), bn = /* @__PURE__ */ new Set(["control_glass", "control_tint", "button_size"]), yn = /* @__PURE__ */ new Set(["bar_glass", "bar_tint"]);
function fn(i) {
  if (i.group) return i.group;
  const e = i.type === "grid" && Array.isArray(i.schema) ? i.schema[0] : i;
  if (e?.group) return e.group;
  const t = e?.name ?? "";
  return gn.has(t) ? "Card" : bn.has(t) ? "Buttons" : yn.has(t) ? "Bar" : "Colours";
}
function di(i) {
  const e = /* @__PURE__ */ new Map([["Card", []]]);
  let t = "Card";
  for (const o of i) {
    const a = o.custom === "hint" ? t : fn(o);
    t = a, e.has(a) || e.set(a, []), e.get(a).push(o);
  }
  return [...e].filter(([, o]) => o.length);
}
const $ = (i, ...e) => e.map((t) => ({ ...t, group: i })), Fe = (i, ...e) => $(
  "Animations",
  _(
    { name: "animations", label: "Animations", helper: "Off: the card holds still – none of its animations or transitions", selector: { boolean: {} } },
    ...i.animations === !1 ? [] : e
  )
), pi = (i, e) => Array.isArray(i.schema) ? i.schema.some((t) => pi(t, i.name ? e?.[i.name] : e)) : !!i.name && e?.[i.name] !== void 0 && e?.[i.name] !== "";
function wn() {
  return [
    j,
    { name: "glass_tint", tint: !0 },
    Mn,
    { name: "tile_tint", tint: !0 },
    ve,
    { name: "control_tint", tint: !0 },
    { ...j, name: "bar_glass" },
    { name: "bar_tint", tint: !0 }
  ];
}
function Mt(i, e, t) {
  if (t.kind === "card") return gt(i, e, t.items, !0);
  let o = i;
  for (const [, a] of di(e)) o = gt(o, a, t.items);
  return o;
}
function vn(i, e) {
  const t = String(i?.type ?? "").replace("custom:", "");
  if (!t.startsWith("glass-")) return;
  const a = customElements.get(t)?.getConfigElement?.()?.spec;
  if (!a) return;
  if (a.tabs?.length) return a.tabs.some((l) => l.glassGroups) ? wn() : void 0;
  const s = typeof a.form == "function" ? a.form(i ?? {}, e) : a.form, { look: n } = ci(s, a.parts), r = (l) => l.some((d) => d.name === "glass" || Array.isArray(d.schema) && r(d.schema));
  return a.noGlass || r(n) ? n : [j, ...n];
}
function vo(i, e) {
  if (i === "markdown") return { type: i, content: "Change `type:` in this card's YAML to any card you like." };
  const t = i.replace("custom:", ""), o = customElements.get(t);
  return { type: i, ...o?.getStubConfig?.(e) ?? {} };
}
const ha = {
  device: "Device",
  min_column_width: "Min. column width (as many columns as fit)",
  wallpaper: "Wallpaper",
  overlay_theme: "Pop-up theme",
  masonry: "Grid without gaps (each card as tall as its content)",
  limits: "Level limits",
  days: "Days",
  image: "Image (URL or image./camera. entity)",
  image_position: "Image position",
  image_opacity: "Image opacity",
  image_on: "Full image only when (condition)",
  image_color: "Photo in colour",
  button_align: "Button alignment (photo layout)",
  equal_rows: "Card heights",
  show_condition: "Condition text (e.g. Cloudy)",
  show_icon: "Weather icon",
  show_temperature: "Temperature",
  hourly_forecast: "Hourly forecast – hours (0 = off)",
  daily_forecast: "Daily forecast – days (0 = off)",
  zoom: "Map zoom",
  frames: "Frames (10 min each)",
  satellite: "Satellite clouds",
  radar: "Precipitation radar",
  labels: "Place names",
  autoplay: "Play automatically",
  radar_opacity: "Radar opacity",
  satellite_delay: "Satellite delay",
  marker: "Home marker",
  speed: "Frame time",
  latitude: "Latitude",
  longitude: "Longitude",
  show_advice: "Advice",
  role: "Role in the look",
  forecast: "Precipitation forecast (hours)",
  image_haze: "Haze over the picture as the air gets worse",
  details_columns: "Details – columns",
  hours: "Graph – hours",
  graph: "Graph",
  graph_entities: "More in the graph (numbers: line, on/off: shaded)",
  min_range: "Graph – smallest span (°)",
  smoothing: "Graph – smoothing",
  controls: "Controls",
  presets: "Presets (select entity)",
  min_max: "Highest and lowest – over hours (empty = off)",
  graph_color: "Graph colour",
  show_station: "Station",
  image_entities: "Colour while any of these is on (empty = the buttons)",
  max_events: "Max. events",
  hide_empty: "Hide when empty",
  show_title: "Show title",
  thickness: "Weight",
  opacity: "Opacity",
  margin: "Margin",
  entity: "Entity",
  entities: "Entities",
  name: "Name",
  icon: "Icon",
  icon_active: "Icon when on",
  icon_color: "Icon color",
  color: "Color",
  active_color: "Color when on",
  active_states: '"On" states',
  state_icons: "Icons by state (YAML)",
  text: "Text ({value}, {unit}, {state}, {name}, {attr:x})",
  format: "Value format",
  precision: "Decimals",
  unit: "Unit",
  abs: "Absolute value",
  aggregate: "Aggregate",
  animation: "Animation",
  visible: "Show only when (condition, YAML)",
  active: "On when (condition, YAML)",
  rules: "Rules (YAML)",
  badge: "Badge",
  badge_color: "Badge color",
  label: "Label under the button",
  tap_action: "Tap",
  hold_action: "Hold",
  double_tap_action: "Double tap",
  glass: "Background material",
  font: "Font (Google Fonts or system)",
  strength: "Strength",
  image_fade: "Image fade-out",
  type: "Material",
  show_weather: "Weather",
  dashboard: "Dashboard",
  light: "Day / light",
  dark: "Night / dark",
  view: "View",
  filter: "What to take",
  weight: "Weight",
  style: "Style",
  spacing: "Letter spacing",
  icon_style: "Big icon style",
  tile_glass: "Material of cards inside panels",
  control_glass: "Material of the items inside",
  appearance: "Light / dark mode",
  time_tint: "Time-of-day tint",
  breakpoint: "Mobile / tablet breakpoint",
  dock_space: "Space for the bottom navigation",
  align: "Alignment",
  justify: "Main axis distribution",
  gap: "Gap (px)",
  padding: "Margin",
  size: "Size (px)",
  wrap: "Wrap rows",
  pack: "Fill rows (reorder)",
  pack_animation: "Animate reordering",
  place: "Placement",
  perform_action: "Runs (action, e.g. script.open_blinds)",
  data: "Action data (YAML)",
  snooze: "Dismissed alert hidden for",
  alerts: "Alerts",
  condition: "Condition",
  join: "Lines in one, separated by",
  status_below: "Status on a second line",
  count: "Count these lights as on",
  now_align: "Current weather alignment",
  frame: "Glass frame",
  rain_bars: "Rain bars (off: text only)",
  scroll: "Swipe sideways",
  item_width: "Card width (swipe)",
  fit: "Fit the free space (scroll inside)",
  indicator: "Open pop-up",
  bare: "Icons only (no capsule)",
  fade: "Fade content above the dock",
  inline: "In a panel instead of floating",
  link: "Link (#pop-up)",
  home: "Home button (closes pop-ups)",
  light_icon: "Lights icon",
  light_color: "Lights color",
  room: "Room (text or device_tracker)",
  progress: "Progress (%)",
  time_left: "Time left (min)",
  detail: "Value after the room",
  completion: "Finish time",
  area: "Work area",
  show_name: "Show name",
  show_location: "Show location",
  show_battery: "Show battery",
  battery: "Battery (%)",
  battery_state: "Charging state",
  driving: "Driving (binary_sensor)",
  picture: "Picture",
  max_entities: "Max. entities",
  columns: "Columns",
  rows: "Rows",
  button_size: "Button size (px, empty = automatic)",
  info: "Corner values (YAML)",
  weather: "Weather",
  temperature_entity: "Temperature sensor",
  line: "Line",
  offset_entity: "Offset (0 = now, −1 = before)",
  select_entity: "Period kind (drop-down)",
  label_entity: "Period name",
  current_entity: "On while showing now",
  now_label: "Now button text",
  periods: "Periods to choose from",
  kinds: "Options → day / week / month / year",
  card: "Shared look (all periods)",
  zero_line: "Line at zero",
  period: "Follow the period bar",
  column_width: "Column width",
  radius: "Rounded ends",
  gradient: "Gradient",
  glow: "Glow",
  values: "Value labels",
  time: "Time labels",
  grid: "Lines at values",
  day: "Day",
  week: "Week",
  month: "Month",
  year: "Year",
  compact: "Compact (phones)",
  select_group: "Selection group",
  selected: "Selected by default",
  group: "Selection group",
  views: "Views (id → cards)",
  map: "Map image",
  room_names: "Room names",
  tracker: "Mower on the map (device tracker)",
  max_zoom: "Sharpest satellite zoom",
  tiles: "Aerial picture (esri, cuzk or a URL)",
  settings: "Before mowing (angle, height, speed, spacing entities)",
  options: "Choices under the map (select entities)",
  service: "Clean-rooms service",
  buttons: "Buttons (name, icon, tap_action)",
  title_width: "Where the cards start",
  spread: "Now left, kind right, period centred",
  parts: "Parts shown (empty = all)",
  show_clock: "Clock",
  show_seconds: "Seconds",
  show_date: "Date under the clock",
  clock_align: "Clock alignment",
  divider: "Line under the clock",
  dividers: "Lines between the sections",
  forecast_type: "Forecast",
  forecast_rows: "Forecast rows",
  show_precipitation: "Precipitation in forecast",
  details: "Details",
  animated_icons: "Animated icons",
  title: "Title",
  layout: "Layout",
  button_gap: "Button gap (empty = even)",
  height: "Height",
  transparent: "No glass (transparent)",
  cards: "Cards (YAML)",
  lines: "Lines",
  date_format: "Date format (Intl, YAML)",
  width: "Length",
  left_width: "Left panel width (CSS)",
  max_width: "Max. width",
  offset: "Subtract header height",
  fill_height: "Full height",
  header: "Header (YAML)",
  top: "Top panel (YAML)",
  left: "Left panel (YAML)",
  main: "Main panel (YAML)",
  overlay: "Overlay – pop-ups (YAML)",
  variant: "Variant",
  edge_intensity: "Edge refraction – strength",
  rim_intensity: "Rim refraction – strength",
  base_intensity: "Center magnification – strength",
  edge_distance: "Edge refraction – falloff",
  rim_distance: "Rim refraction – falloff",
  base_distance: "Center magnification – falloff",
  corner_boost: "Corner boost",
  ripple: "Rim ripple",
  blur: "Blur",
  tint: "Milky tint",
  dispersion: "Dispersion",
  specular: "Specular",
  rim_light: "Edge light – brightness",
  rim_width: "Edge light – width (px)",
  battery_style: "Battery display",
  styles: "Styles – CSS variables (YAML)",
  hide_unavailable: "Hide unavailable",
  zone_icons: "Zone icons (YAML)"
}, ua = {
  limits: "Upper bounds of the levels good, moderate, unhealthy for sensitive, unhealthy and very unhealthy – five numbers, e.g. 50, 100, 150, 200, 300 (US AQI, the default). For a sensor in µg/m³ use its own, e.g. PM2.5: 15, 25, 37.5, 50, 75.",
  preset: "",
  appearance: "When to use the dark (night) glass.",
  time_tint: "Subtle warm tint in the morning and evening, blue at night.",
  glass: "Empty = as the panel or the dashboard (inside a panel with glass the card then has no tile of its own). A material picked here always gives the card a tile of its own: Liquid refracts light, Dark liquid is the Apple Home sidebar's dark glass, Frosted is blurred, No blur is the fastest, Home is a matte tile as in Apple Home. None = no tile at all.",
  tile_glass: "Cards inside panels, e.g. rooms. Empty = same as the panel.",
  control_glass: "Buttons, chips and people. Empty = same as the card they sit on.",
  layout: "Switches between mobile and tablet by screen width.",
  breakpoint: "Below this width the mobile layout is used.",
  left_width: "Width of the side column, e.g. 380px or minmax(340px, 0.36fr).",
  dock_space: "Space at the bottom so the navigation bar doesn't cover cards.",
  rules: "E.g. - { above: 45, color: red }  |  - { entity: sensor.x, state: 'on', animation: glow }",
  visible: "E.g. { state: 'on' } or { or: [ {entity: a, state: x}, {entity: b, state: y} ] }",
  styles: "E.g. radius: 20px, surface: rgba(255,255,255,.1)"
}, Nt = "glass-cards-clipboard", kn = 24 * 3600 * 1e3;
function mi(i) {
  try {
    const e = JSON.parse(i ?? "null"), t = Array.isArray(e?.cards) ? e.cards : e?.card ? [e.card] : [];
    return t.length ? { cards: t, cut: !!e.cut, time: Number(e.time) || 0 } : void 0;
  } catch {
    return;
  }
}
let se;
try {
  se = mi(localStorage.getItem(Nt));
} catch {
}
function qe() {
  return se && !se.cut && Date.now() - se.time > kn && (se = void 0, hi()), se;
}
function hi() {
  try {
    se ? localStorage.setItem(Nt, JSON.stringify(se)) : localStorage.removeItem(Nt);
  } catch {
  }
}
qe();
window.addEventListener("storage", (i) => {
  i.key === Nt && (se = mi(i.newValue), window.dispatchEvent(new Event("glass-clipboard")));
});
const Mo = (i) => i.cards.length > 1 ? c("{n} cards", { n: i.cards.length }) : Y(i.cards[0]).title, xn = ["vertical-stack", "horizontal-stack", "grid", "conditional", "custom:layout-card", "custom:stack-in-card"];
function No(i) {
  const e = i?.type;
  return typeof e == "string" && !e.startsWith("custom:glass-") && !xn.includes(e) && _t(i) === "other";
}
const Wt = "__auto";
function ui(i) {
  return i.map((e) => {
    if (e.type === "grid" && Array.isArray(e.schema)) return { ...e, schema: ui(e.schema) };
    const t = e.selector?.select?.options;
    if (!Array.isArray(t) || !t.some((a) => (typeof a == "string" ? a : a?.value) === "")) return e;
    const o = t.map((a) => typeof a == "string" ? a === "" ? { value: Wt, label: "" } : a : a?.value === "" ? { ...a, value: Wt } : a);
    return { ...e, selector: { ...e.selector, select: { ...e.selector.select, options: o } } };
  });
}
function _i(i, e = /* @__PURE__ */ new Set()) {
  for (const t of i)
    t.type === "grid" && Array.isArray(t.schema) ? _i(t.schema, e) : t.name && t.selector?.select?.options?.some((o) => (typeof o == "string" ? o : o?.value) === "") && e.add(t.name);
  return e;
}
const $n = /* @__PURE__ */ new Set(["icon_color", "label_color", "message_color", "text_color", "name_color"]);
function gi(i) {
  return i.map((e) => {
    const t = e.selector;
    return t?.ui_color ? { ...e, selector: { glass_color: t.ui_color.auto || $n.has(String(e.name)) ? { auto: !0 } : {} } } : t?.color_rgb ? { ...e, selector: { glass_color: { rgb: !0 } } } : Array.isArray(e.schema) ? { ...e, schema: gi(e.schema) } : e;
  });
}
const bi = {
  "room-card": "Room buttons",
  light: "Light bars and buttons",
  thermostat: "Thermostat buttons",
  blind: "Blind buttons",
  appliance: "Appliance buttons",
  now: "Now playing buttons",
  people: "People",
  "status-bar": "Status chips",
  "period-bar": "Period buttons",
  "popup-header": "Header buttons"
}, _a = new Set(Object.keys(bi));
function ct(i) {
  const e = [], t = (o) => {
    !o || typeof o != "object" || (e.push(o), Array.isArray(o.cards) && o.cards.forEach(t), o.card && t(o.card));
  };
  return Array.isArray(i) && i.forEach(t), e;
}
const It = (i) => i?.type === "custom:glass-dock" && !i.inline && (i.side ?? "bottom") === "bottom";
function yi(i) {
  const e = i.responsive?.mobile?.overlay;
  return (i.overlay ?? []).some(It) || Array.isArray(e) && e.some(It);
}
function ko(i, e) {
  const t = Ne(i, e) ?? {}, o = /* @__PURE__ */ new Set();
  for (const a of ye) Array.isArray(t[a]) && t[a].length && o.add(a);
  for (const [a, s] of Object.entries(t.areas ?? {})) Array.isArray(s) && s.length && o.add(qa(a));
  return o;
}
const Sn = /* @__PURE__ */ new Set(["dashboard", "panel", "dock", "tabs"]), ga = (i) => !Sn.has(i) && !!window.customCards?.some((e) => e.type === `glass-${i}`), An = /* @__PURE__ */ new Set(["image-full", "compact"]);
function eo(i) {
  const e = (window.customCards?.find((t) => t.type === `glass-${i}`)?.name ?? i).replace(/^Glass – /, "");
  return c(e.charAt(0).toUpperCase() + e.slice(1));
}
function Cn(i, e) {
  if (i === "apple-home") return On(e);
  const t = ko(e, "tablet").has("left"), o = {
    liquid: "Liquid glass: panels of liquid glass that bends the wallpaper (WebGL) – the heaviest; cards and buttons inside in the Apple Home material.",
    frosted: "Frosted glass: panels of blurred glass, blurred live by the browser – medium; cards and buttons inside in the Apple Home material.",
    light: "Light glass: looks frosted, but the wallpaper is blurred once and shown under the panels – nearly free; for older tablets and phones. Shows the wallpaper, not what moves behind it.",
    solid: "Solid: opaque slate panels, cards and buttons, no blur or transparency – the fastest, for the weakest devices."
  };
  return [
    c(o[i] ?? o.liquid),
    t ? c("The side column keeps the glass and takes the sidebar's colours: white text, accent icons.") : ""
  ].filter(Boolean).join(" ");
}
function On(i) {
  const e = ko(i, "tablet").has("left"), t = ko(i, "mobile"), o = t.has("header") || t.has("top");
  return [
    c("Apple Home: tiles straight on the wallpaper."),
    c(e ? "On tablets and computers the side column becomes the dark glass sidebar." : "This dashboard has no side column, so tablets and computers get no dark sidebar – add cards to the Left column for one."),
    c(o ? "On phones the header and the top bar get it." : "On phones there is no header or top bar to carry it."),
    e || o ? c("Everything inside takes the sidebar style. A panel with its own glass setting keeps it.") : ""
  ].filter(Boolean).join(" ");
}
function Wo(i) {
  let e = 0;
  const t = (s) => {
    !s || typeof s != "object" || (No(s) && e++, o(s.cards), s.card && t(s.card));
  }, o = (s) => Array.isArray(s) && s.forEach(t), a = (s) => {
    for (const n of ye) o(s?.[n]);
    for (const n of Object.values(s?.areas ?? {})) o(n);
  };
  a(i), o(i.cards);
  for (const s of Object.values(i.responsive ?? {})) a(s);
  return e;
}
function Tn(i) {
  return No(i) ? b`<div class="bubble-notice"><ha-icon .icon=${"mdi:information-outline"}></ha-icon><span>${c("Not a glass card: the glass type, colours and the day / night look do not reach it – it keeps its own look (theme, card_mod).")}</span></div>` : A;
}
function xo() {
  return customElements.get("bubble-card") ? A : b`<div class="bubble-notice">
    <ha-icon .icon=${"mdi:alert-circle-outline"}></ha-icon>
    <span>
      ${c("These pop-ups are Bubble Card's – it is not installed. Install it from HACS (Frontend → Bubble Card), then reload the page.")}
      <a href="https://github.com/Clooos/Bubble-Card" target="_blank" rel="noreferrer">Bubble Card</a>
    </span>
  </div>`;
}
function $e(i, e = !1) {
  se = i?.length ? { cards: structuredClone(i), cut: e, time: Date.now() } : void 0, hi(), window.dispatchEvent(new CustomEvent("glass-clipboard", { detail: se && { copied: Mo(se), cut: e } }));
}
let Re;
const ba = /* @__PURE__ */ new WeakMap();
function Pn(i, e, t) {
  const o = ba.get(i);
  if (o) return o;
  const a = t(i, e);
  return ba.set(i, a), a;
}
const Ut = class Ut extends Lo {
  constructor() {
    super(), this.noCards = !1, this._label = (e) => e.label ?? c(ha[e.name] ?? e.name), this._helper = (e) => e.helper ?? (ua[e.name] && (e.name !== "layout" || this.spec.previewSwitch) ? c(ua[e.name]) : void 0), this._views = {}, this._popupCards = {}, this._paint = "main", this._painting = !1, this._newArea = "", this._panelEditors = /* @__PURE__ */ new Map(), this._onLang = () => this.requestUpdate(), this._autoOpened = !1, this._lookKeys = [], this._open = {};
  }
  /** The config being edited: at night (the Appearance tab's day / night switch) the night look,
   *  `dark:` merged in – what is changed then goes to `dark:` (see _emit). */
  get _config() {
    const e = this._open?.night === 1 && this._cfg ? Ii(this._cfg, !0) : this._cfg;
    return e && this.spec?.normalize && this.hass ? Pn(e, this.hass, this.spec.normalize) : e;
  }
  set _config(e) {
    this._cfg = e;
  }
  /** Glass Studio: the card sits in a sidebar – no Sidebar section of its own (no sidebar in a sidebar) */
  get inSidebar() {
    return !!this.cardPlace;
  }
  get _defaults() {
    const e = this.spec.defaults;
    return typeof e == "function" ? e(this._config ?? {}, this.cardPlace) : e;
  }
  _setDrop(e) {
    e?.key === this._dropAt?.key && e?.i === this._dropAt?.i || (this._dropAt = e, this.requestUpdate());
  }
  /** Drop into list `key` before index `to` (cards.length = at the end). */
  _drop(e, t, o, a) {
    const s = Re;
    if (Re = void 0, this._setDrop(void 0), !(!s || s.editor !== this)) {
      if (s.key === e) {
        if (t === s.i || t === s.i + 1) return;
        a(Pe(o, s.i, t > s.i ? t - 1 : t));
        return;
      }
      s.remove(), a([...o.slice(0, t), s.card, ...o.slice(t)]);
    }
  }
  setConfig(e) {
    this._config = e;
  }
  _emit(e) {
    let t = Object.fromEntries(Object.entries(e).filter(([, o]) => o !== void 0 && o !== "" && o !== null));
    if (this._open.night === 1) {
      const { dark: o, ...a } = this._cfg ?? {}, s = qi(a, t);
      t = { ...a, ...s ? { dark: s } : {} };
    }
    this._cfg = t, this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: t }, bubbles: !0, composed: !0 }));
  }
  _form(e, t, o) {
    const a = _i(t), s = a.size ? { ...e } : e;
    for (const n of a) (s[n] === void 0 || s[n] === "") && (s[n] = Wt);
    return b`<ha-form
      .hass=${this.hass}
      .data=${s}
      .schema=${At(gi(a.size ? ui(t) : t))}
      .computeLabel=${this._label}
      .computeHelper=${this._helper}
      @value-changed=${(n) => {
      n.stopPropagation();
      const r = { ...n.detail.value };
      for (const l of a) r[l] === Wt && (r[l] = void 0);
      o(r);
    }}
    ></ha-form>`;
  }
  /** A list of the card's config, or – with `src` – one nested in an item of another list. */
  _list(e, t, o = !1) {
    const a = (t ? t.items : this._config?.[e.name] ?? e.initial?.(this._config ?? {}) ?? []).map(
      (l) => typeof l == "string" ? { entity: l } : l
    ), s = t ? t.set : (l) => this._emit({ ...this._config, [e.name]: l }), n = t?.id ?? e.name, r = this._open[n] ?? -1;
    return b`<div class="list ${t ? "nested" : ""}">
      <div class="list-title">${c(t?.title ?? e.title)}</div>
      ${a.map(
      (l, d) => b`<div class="item ${r === d ? "open" : ""}">
          <div class="item-head" @click=${() => this._open = { ...this._open, [n]: r === d ? -1 : d }}>
            ${l.icon && typeof l.icon == "string" && /^(mdi|glass):/.test(l.icon) ? b`<ha-icon .icon=${l.icon}></ha-icon>` : A}
            <span class="item-label">${e.label(l, d)}</span>
            ${"entity" in e.create() && !l.entity && !l.action ? b`<span class="item-miss" title=${c("not found, pick its entity")}>${c("Not found")}</span>` : A}
            <span class="tools" @click=${(p) => p.stopPropagation()}>
              <button title=${c("Up")} ?disabled=${d === 0} @click=${() => s(Pe(a, d, d - 1))}>▲</button>
              <button title=${c("Down")} ?disabled=${d === a.length - 1} @click=${() => s(Pe(a, d, d + 1))}>▼</button>
              <button title=${c("Remove")} class="del" @click=${() => s(a.filter((p, m) => m !== d))}>✕</button>
            </span>
          </div>
          ${r === d ? b`<div class="item-body">
                ${this._form(
        { ...e.defaults, ...l },
        e.item(l, t?.parent ?? this._config),
        (p) => s(a.map((m, h) => h === d ? ya(to(p), l, e.defaults) : m))
      )}
                ${/"(tap|hold)_action"/.test(JSON.stringify(e.item(l, t?.parent ?? this._config))) || l.tap_action?.action === "menu" || l.hold_action?.action === "menu" ? ["tap_action", "hold_action"].map(
        (p) => this._menu(l, p, `${e.name}:${d}`, (m) => s(a.map((h, u) => u === d ? m : h)))
      ) : A}
              </div>` : A}
        </div>`
    )}
      ${o ? A : b`<button
            class="add"
            @click=${() => {
      s([...a, e.create()]), this._open = { ...this._open, [n]: a.length };
    }}
          >
            ${c("+ Add")}
          </button>`}
    </div>`;
  }
  /** Several lists behind one "add" button: the ones with items as lists, the add opens a choice of what to add. */
  _picks(e) {
    const t = e.lists.map((n) => this.spec.lists?.find((r) => r.name === n)).filter((n) => !!n), o = `picks:${e.lists.join(",")}`, a = !!this._open[o], s = (n) => this._config?.[n.name] ?? [];
    return b`${t.filter((n) => s(n).length).map((n) => this._list(n, void 0, !0))}
      ${a ? b`<div class="picks">
            ${t.map(
      (n) => b`<button
                class="pick"
                @click=${() => {
        const r = s(n);
        this._open = { ...this._open, [o]: 0, [n.name]: r.length }, this._emit({ ...this._config, [n.name]: [...r, n.create()] });
      }}
              >
                ${n.icon ? b`<ha-icon .icon=${n.icon}></ha-icon>` : A}
                <span><b>${c(n.title)}</b>${n.hint ? b`<small>${c(n.hint)}</small>` : A}</span>
              </button>`
    )}
          </div>` : A}
      <button class="add" @click=${() => this._open = { ...this._open, [o]: a ? 0 : 1 }}>${c(a ? "Cancel" : String(e.add ?? "+ Add"))}</button>`;
  }
  /** List `spec` kept in an item of another list – `at` = [that list's key, item index]. */
  _listAt(e, [t, o], a) {
    const s = this._config?.[t] ?? [], n = s[o];
    return n ? this._list(e, {
      // an item written short (just an entity id) as the form edits it
      items: (n[e.name] ?? []).map((r) => typeof r == "string" ? { entity: r } : r),
      parent: n,
      set: (r) => this._emit({ ...this._config, [t]: s.map((l, d) => d === o ? to({ ...l, [e.name]: r.length ? r : void 0 }) : l) }),
      id: `${t}:${o}:${e.name}`,
      title: a
    }) : A;
  }
  /**
   * The radial menu of a button (`tap_action` / `hold_action`: { action: menu, items }):
   * its items as a list, each with icon, name, what it runs and when it is lit / shown.
   */
  _menu(e, t, o, a) {
    const s = e[t], n = t === "tap_action" ? "Radial menu on tap" : "Radial menu on hold";
    if (s?.action !== "menu")
      return b`<button class="add menu-make" @click=${() => a({ ...e, [t]: { action: "menu", items: [] } })}>
        <ha-icon .icon=${"mdi:dots-circle"}></ha-icon> ${c(t === "tap_action" ? "+ Radial menu on tap" : "+ Radial menu on hold")}
      </button>`;
    const r = s.items ?? [], l = (u) => a({ ...e, [t]: u }), d = (u) => l({ ...s, items: u }), p = `menu:${o}:${t}`, m = this._open[p] ?? -1, h = (u) => u.name ?? u.perform_action ?? u.tap_action?.perform_action ?? u.tap_action?.action ?? u.entity ?? u.icon;
    return b`<div class="menu-edit">
      <div class="menu-edit-head">
        <ha-icon .icon=${"mdi:dots-circle"}></ha-icon>
        <b>${c(n)}</b>
        <span class="grow"></span>
        <label class="menu-labels">
          <input type="checkbox" .checked=${!!s.labels} @change=${(u) => l({ ...s, labels: u.target.checked || void 0 })} />
          ${c("Names under the icons")}
        </label>
        <button class="del-link" title=${c("Remove the menu")} @click=${() => {
      const { [t]: u, ...g } = e;
      a(g);
    }}>${c("Remove the menu")}</button>
      </div>
      ${r.map(
      (u, g) => b`<div class="item ${m === g ? "open" : ""}">
          <div class="item-head" @click=${() => this._open = { ...this._open, [p]: m === g ? -1 : g }}>
            <ha-icon .icon=${u.icon ?? "mdi:circle-outline"}></ha-icon>
            <span class="item-label">${h(u)}</span>
            <span class="tools" @click=${(y) => y.stopPropagation()}>
              <button title=${c("Up")} ?disabled=${g === 0} @click=${() => d(Pe(r, g, g - 1))}>▲</button>
              <button title=${c("Down")} ?disabled=${g === r.length - 1} @click=${() => d(Pe(r, g, g + 1))}>▼</button>
              <button title=${c("Remove")} class="del" @click=${() => d(r.filter((y, w) => w !== g))}>✕</button>
            </span>
          </div>
          ${m === g ? b`<div class="item-body">
                ${this._form(
        u,
        [
          _({ name: "icon", selector: { icon: {} } }, { name: "name", selector: { text: {} } }),
          _({ name: "perform_action", selector: { text: {} } }, { name: "entity", selector: { entity: {} } }),
          R("data"),
          { name: "tap_action", selector: { ui_action: {} } },
          R("active"),
          R("visible")
        ],
        (y) => d(r.map((w, v) => v === g ? to(y) : w))
      )}
              </div>` : A}
        </div>`
    )}
      <button
        class="add"
        @click=${() => {
      d([...r, { icon: "mdi:circle-outline" }]), this._open = { ...this._open, [p]: r.length };
    }}
      >
        ${c("+ Add menu item")}
      </button>
    </div>`;
  }
  /** Where an area's cards live: `areas.<name>` in the `areas:` map, anything else at the top level. */
  _areaCards(e) {
    const [t, o] = e.startsWith("areas.") ? ["areas", e.slice(6)] : [e, ""], a = o ? this._config?.areas?.[o] : this._config?.[t];
    return { cards: a ? Array.isArray(a) ? a : [a] : [], set: (r) => {
      const l = r.length ? r : void 0;
      if (!o) return this._emit({ ...this._config, [t]: l });
      const d = { ...this._config?.areas ?? {}, [o]: l };
      l || delete d[o], this._emit({ ...this._config, areas: Object.keys(d).length ? d : void 0 });
    } };
  }
  /** The groups and ids picked on this card's screen (appliance bars, tabs, pickers) – offered for "Picked in a group". */
  _pickChoices() {
    const e = /* @__PURE__ */ new Map(), t = (a, s) => {
      typeof a != "string" || !a || (e.has(a) || e.set(a, /* @__PURE__ */ new Set()), typeof s == "string" && s && e.get(a).add(s));
    }, o = (a) => {
      if (Array.isArray(a)) return a.forEach(o);
      !a || typeof a != "object" || (a.select_group && t(a.select_group, a.select), a.type === "custom:glass-tabs" && (a.tabs ?? []).forEach((s) => t(a.group, s?.id)), a.view_layout?.select && t(a.view_layout.select.group, a.view_layout.select.id), a.condition === "select" && [a.id].flat().forEach((s) => t(a.group, s)), Object.values(a).forEach(o));
    };
    return o(this._config), { groups: [...e.keys()], ids: e };
  }
  /** "Visible when": the card's visibility conditions, edited as on HA's Visibility tab – ours ("Picked in a group") above it. */
  _visibility(e, t) {
    const o = Array.isArray(e.visibility) ? e.visibility : [], a = o.filter((m) => m?.condition === "select"), s = o.filter((m) => m?.condition !== "select"), n = (m, h) => t([...m, ...h].length ? [...m, ...h] : void 0), r = (m, h) => n(h ? a.map((u, g) => g === m ? h : u) : a.filter((u, g) => g !== m), s), l = this._pickChoices(), d = `pick-${Math.random().toString(36).slice(2, 8)}`, p = !!customElements.get("ha-card-conditions-editor");
    return p || nn().then(() => this.requestUpdate()), b`<div class="visibility">
      <span class="devices-title">${c("Visible when")}</span>
      <span class="vis-hint">${c("Empty = always. A hidden card leaves the page (a camera stops), in the preview too.")}</span>
      <datalist id="${d}-g">${l.groups.map((m) => b`<option value=${m}></option>`)}</datalist>
      ${a.map((m, h) => {
      const u = [...l.ids.get(m.group) ?? []];
      return b`<div class="pick-cond">
          <span class="pick-label">${c("Picked in a group")}</span>
          <input
            placeholder=${c("Group")}
            list="${d}-g"
            .value=${m.group ?? ""}
            @change=${(g) => r(h, { ...m, group: g.target.value.trim() })}
          />
          <span>=</span>
          <input
            placeholder=${c("Id")}
            list="${d}-${h}"
            .value=${[m.id ?? ""].flat().join(", ")}
            @change=${(g) => {
        const y = g.target.value.split(",").map((w) => w.trim()).filter(Boolean);
        r(h, { ...m, id: y.length > 1 ? y : y[0] ?? "" });
      }}
          />
          <datalist id="${d}-${h}">${u.map((g) => b`<option value=${g}></option>`)}</datalist>
          <button title=${c("Remove")} class="del" @click=${() => r(h, void 0)}>✕</button>
        </div>`;
    })}
      <button class="add" @click=${() => n([...a, { condition: "select", group: l.groups[0] ?? "", id: "" }], s)}>${c("+ Picked in a group")}</button>
      ${p ? b`<ha-card-conditions-editor
            .hass=${this.hass}
            .conditions=${s}
            @value-changed=${(m) => {
      m.stopPropagation(), n(a, m.detail.value ?? []);
    }}
          ></ha-card-conditions-editor>` : b`<ha-yaml-editor
            .hass=${this.hass}
            .defaultValue=${s}
            @value-changed=${(m) => {
      m.stopPropagation(), m.detail.isValid !== !1 && n(a, Array.isArray(m.detail.value) ? m.detail.value : []);
    }}
          ></ha-yaml-editor>`}
    </div>`;
  }
  _cardList(e, t = !1, o) {
    const { cards: a, set: s } = o ?? this._areaCards(e.name), n = `cards:${e.name}`, r = this._config?.type === "custom:glass-panel" || e.name.endsWith("#panel"), l = this._open[n] ?? -1, d = (v) => (x) => {
      if (Re?.editor !== this) return;
      x.preventDefault(), x.stopPropagation();
      const S = x.currentTarget.getBoundingClientRect();
      this._setDrop({ key: n, i: x.clientY > S.top + S.height / 2 ? v + 1 : v });
    }, p = (v) => {
      Re?.editor === this && (v.preventDefault(), v.stopPropagation(), this._drop(n, this._dropAt?.key === n ? this._dropAt.i : a.length, a, s));
    }, m = this._open[`menu:${n}`] ?? -1, h = (v) => this._dropAt?.key === n && this._dropAt.i === v ? "drop-before" : "", u = (v, x) => b`<div
      class="item ${l === x ? "open" : ""} ${m === x ? "menu-open" : ""} ${h(x)} ${x === a.length - 1 && h(a.length) ? "drop-after" : ""}"
      @dragover=${d(x)}
      @drop=${p}
    >
      <div
        class="item-head"
        draggable="true"
        title=${c("Drag to move")}
        @dragstart=${(S) => {
      S.stopPropagation(), Re = { editor: this, key: n, i: x, card: v, remove: () => s(a.filter((E, B) => B !== x)) }, S.dataTransfer?.setData("text/plain", JSON.stringify(v)), S.dataTransfer && (S.dataTransfer.effectAllowed = "move");
    }}
        @dragend=${() => {
      Re = void 0, this._setDrop(void 0);
    }}
        @click=${() => this._open = { ...this._open, [n]: l === x ? -1 : x }}
      >
        <ha-icon class="grip" .icon=${"mdi:drag-vertical"}></ha-icon>
        ${(() => {
      const S = Y(v);
      return b`<ha-icon .icon=${S.icon}></ha-icon>
            <span class="item-text">
              <span class="item-label">${S.title}</span>
              ${S.sub ? b`<span class="item-sub">${S.sub}</span>` : A}
            </span>
            ${S.badges.map((E) => b`<span class="badge">${E}</span>`)}`;
    })()}
        <span class="tools" @click=${(S) => S.stopPropagation()}>
          <button title=${c("Move up")} ?disabled=${x === 0} @click=${() => s(Pe(a, x, x - 1))}>▲</button>
          <button title=${c("Move down")} ?disabled=${x === a.length - 1} @click=${() => s(Pe(a, x, x + 1))}>▼</button>
          <span class="more">
            <button title=${c("More")} @click=${() => this._open = { ...this._open, [`menu:${n}`]: m === x ? -1 : x }}>
              <ha-icon .icon=${"mdi:dots-vertical"}></ha-icon>
            </button>
            ${m === x ? b`<span class="menu" @click=${() => this._open = { ...this._open, [`menu:${n}`]: -1 }}>
                  <button @click=${() => s([...a.slice(0, x + 1), structuredClone(v), ...a.slice(x + 1)])}>
                    <ha-icon .icon=${"mdi:content-duplicate"}></ha-icon>${c("Duplicate")}
                  </button>
                  <button @click=${() => $e([v])}>
                    <ha-icon .icon=${"mdi:content-copy"}></ha-icon>${c("Copy")}
                  </button>
                  <button
                    @click=${() => {
      $e([v], !0), s(a.filter((S, E) => E !== x));
    }}
                  >
                    <ha-icon .icon=${"mdi:content-cut"}></ha-icon>${c("Cut (paste it in another panel)")}
                  </button>
                </span>` : A}
          </span>
          <button title=${c("Remove")} class="del" @click=${() => s(a.filter((S, E) => E !== x))}>✕</button>
        </span>
      </div>
      ${l === x ? b`<div class="item-body">
            <div class="devices">
              <span class="devices-title">${c("Devices")}</span>
              ${et.map(
      (S) => b`<div class="device">
                  <label class="device-on">
                    <input
                      type="checkbox"
                      .checked=${Ie(v, S)}
                      @change=${(E) => s(a.map((B, T) => T === x ? Za(B, S, E.target.checked) : B))}
                    />${c(De[S])}
                  </label>
                  <input
                    class="device-order"
                    type="number"
                    step="1"
                    placeholder=${c("Order")}
                    title=${c("Order among the cards next to it (lower first, empty = as listed)")}
                    ?disabled=${!Ie(v, S)}
                    .value=${Ct(v, S)}
                    @change=${(E) => s(a.map((B, T) => T === x ? Qa(B, S, E.target.value) : B))}
                  />
                </div>`
    )}
              <span class="devices-title">${c("Picks in a group")}</span>
              <input
                class="device-order"
                placeholder=${c("Group")}
                title=${c("The group in which this card picks its id")}
                .value=${v.view_layout?.select?.group ?? ""}
                @change=${(S) => s(a.map((E, B) => B === x ? ra(E, "group", S.target.value) : E))}
              />
              <input
                class="device-order"
                placeholder=${c("View id")}
                title=${c("Which of the switch's views a tap on this card shows")}
                .value=${v.view_layout?.select?.id ?? ""}
                @change=${(S) => s(a.map((E, B) => B === x ? ra(E, "id", S.target.value) : E))}
              />
            </div>
            ${r ? this._visibility(v, (S) => s(a.map((E, B) => B === x ? ei(E, S) : E))) : A}
            <hui-card-element-editor
              .hass=${this.hass}
              .lovelace=${this.lovelace}
              .value=${Ae(v)}
              @config-changed=${(S) => {
      S.stopPropagation(), S.detail?.config && s(a.map((E, B) => B === x ? Ot(S.detail.config, v.studio_name) : E));
    }}
            ></hui-card-element-editor>
          </div>` : A}
    </div>`, g = a.map((v, x) => ({ c: v, i: x })), y = e.grouped ? [
      ["Navigation bars", "Button bar at the bottom of the screen.", g.filter(({ c: v }) => _t(v) === "nav")],
      ["Pop-ups", "Opened by a bar button or a #name link.", g.filter(({ c: v }) => _t(v) === "popup")],
      ["Other", "", g.filter(({ c: v }) => _t(v) === "other")]
    ].filter(([, , v]) => v.length) : [["", "", g]], w = this._open[`pick:${e.name}`] === 1;
    return b`<div
      class="list ${t ? "bare" : ""} ${!a.length && h(0) ? "drop-empty" : ""}"
      @dragover=${(v) => {
      Re?.editor === this && (v.preventDefault(), v.stopPropagation(), a.length || this._setDrop({ key: n, i: 0 }));
    }}
      @drop=${p}
    >
      ${t ? A : b`<div class="list-title">${c(e.title)}</div>`}
      ${e.hint ? b`<div class="list-hint">${c(e.hint)}</div>` : A}
      ${y.map(
      ([v, x, S]) => b`${v ? b`<div class="group-title">${c(v)} <small>${S.length}</small></div>` : A}
          ${x ? b`<div class="list-hint">${c(x)}</div>` : A} ${S.map(({ c: E, i: B }) => u(E, B))}`
    )}
      ${w ? b`<div class="picker">
            ${li.map(
      ([v, x, S, E]) => b`<button
                class="pick"
                ?disabled=${!ii(v)}
                @click=${() => {
        s([...a, vo(v, this.hass)]), this._open = { ...this._open, [n]: a.length, [`pick:${e.name}`]: 0 };
      }}
              >
                <ha-icon .icon=${S}></ha-icon>
                <span><b>${c(x)}</b><small>${si(v) ?? c(E)}</small></span>
              </button>`
    )}
            <button class="pick other" @click=${() => this._open = { ...this._open, [`pick:${e.name}`]: 0 }}>${c("Cancel")}</button>
          </div>` : b`<div class="list-actions">
            <button class="add" @click=${() => this._open = { ...this._open, [`pick:${e.name}`]: 1 }}>${c("+ Add card")}</button>
            ${qe() ? b`<button
                  class="add"
                  title=${c(se.cut ? "Moves the cut card here" : "Adds a copy of the copied card here")}
                  @click=${() => {
      const v = qe();
      v && (s([...a, ...structuredClone(v.cards)]), this._open = { ...this._open, [n]: a.length }, v.cut && $e(void 0));
    }}
                >
                  <ha-icon .icon=${"mdi:content-paste"}></ha-icon> ${c("Paste")}: ${Mo(se)}
                </button>` : A}
          </div>`}
    </div>`;
  }
  /** Sliders with the current value and a ✕ that resets a changed value to its default. */
  _tuning(e, t = !1) {
    const o = this._defaults?.[e.name] ?? {}, a = this._config?.[e.name] ?? {}, s = (l, d) => {
      const p = { ...a };
      d === void 0 || d === o[l] ? delete p[l] : p[l] = d, this._emit({ ...this._config, [e.name]: Object.keys(p).length ? p : void 0 });
    }, n = b`<div class="list-hint">${c("Fine-tune the refraction and edge light. ✕ next to a slider returns the default.")}</div>`, r = b`${e.fields.map(([l, d, p, m]) => {
      const h = a[l] !== void 0 && a[l] !== o[l], u = a[l] ?? o[l] ?? d;
      return b`<div class="tune ${h ? "changed" : ""}">
          <span class="tune-label">${c(ha[l] ?? l)}</span>
          <input type="range" min=${d} max=${p} step=${m} .value=${String(u)} @input=${(g) => s(l, Number(g.target.value))} />
          <span class="tune-value">${u}</span>
          ${h ? b`<button class="tune-reset" title="${c("Reset to default")} (${o[l]})" @click=${() => s(l, void 0)}>✕</button>` : b`<span class="tune-reset"></span>`}
        </div>`;
    })}`;
    return t ? b`<div class="src-title">${c(e.title)}</div>${n}${r}` : b`<ha-expansion-panel outlined class="tuning" .header=${c(e.title)}>
      ${n}${r}
    </ha-expansion-panel>`;
  }
  _dashCards(e) {
    const t = [];
    for (const o of ["tablet", "mobile"]) {
      const a = Ne(e, o) ?? {};
      for (const n of ye) t.push(...ct(a[n]));
      for (const n of Object.values(a.areas ?? {})) t.push(...ct(n));
      t.push(...ct(a.overlay));
      const s = a.overlay_source;
      if (s?.dashboard && this.hass) {
        const n = JSON.stringify(s);
        n in this._popupCards || (this._popupCards[n] = [], Ia(this.hass, s).then((r) => (this._popupCards = { ...this._popupCards, [n]: ct(r ?? []) }, this.requestUpdate()))), t.push(...this._popupCards[n]);
      }
    }
    return t;
  }
  _glassGroups(e = "levels") {
    const t = this._config, o = !!this.spec.looks, a = ["liquid", "dark-liquid", "frosted", "solid", "none"], s = o ? [
      ["Panels", "The large glass panels.", "glass", "glass_tint"],
      ["Cards", "Cards inside the panels, e.g. rooms.", "tile_glass", "tile_tint"],
      ["Buttons, chips and people", "Round buttons, status chips and people.", "control_glass", "control_tint"],
      ["Room bars", "The glass bar of rooms laid out as a photo with a bar or a low strip.", "bar_glass", "bar_tint", a]
    ] : [
      ["This panel", "The glass of this panel. Empty = as set on the dashboard.", "glass", "glass_tint"],
      ["Cards inside", "All glass cards in this panel. Empty = as set on the dashboard.", "tile_glass", "tile_tint"],
      ["Buttons, chips and people", "Inside this panel. Empty = as set on the dashboard.", "control_glass", "control_tint"],
      ["Room bars", "Rooms in this panel with a photo and a bar or a low strip. Empty = as set on the dashboard.", "bar_glass", "bar_tint", a]
    ], n = o ? this._dashCards(t) : ct(t.cards), r = (T) => String(T?.type ?? "").replace("custom:glass-", ""), l = {
      glass: !0,
      tile_glass: o ? n.some((T) => ga(r(T))) : (t.cards ?? []).some((T) => String(T?.type ?? "").startsWith("custom:glass-")),
      control_glass: n.some((T) => _a.has(r(T))),
      bar_glass: n.some((T) => r(T) === "room-card" && (!o || An.has(T.layout ?? "stacked")))
    }, d = yt(t.glass), p = {
      glass: yt(void 0),
      tile_glass: rt.tile_glass ? yt(rt.tile_glass) : t.glass ?? d,
      control_glass: rt.control_glass ? yt(rt.control_glass) : void 0,
      bar_glass: rt.bar_glass ?? "liquid"
    }, m = o ? 0 : n.filter((T) => No(T)).length, h = [...new Set(n.map(r).filter((T) => _a.has(T)))].map((T) => c(bi[T]));
    if (h.length)
      for (const T of s)
        T[2] === "control_glass" && (T[0] = h.length === 1 ? h[0] : "Buttons and controls", T[1] = `${h.join(", ")}.${o ? "" : ` ${c("Empty = as set on the dashboard.")}`}`);
    const u = [...new Set(n.map(r).filter(ga))].map(eo);
    if (o && u.length)
      for (const T of s) T[2] === "tile_glass" && (T[1] = `${c("Cards inside the panels and pop-ups:")} ${u.slice(0, 8).join(", ")}${u.length > 8 ? "…" : ""}.`);
    const g = (T, P = !1) => [
      ...T ? [{ value: "", label: c(o ? "Same as the level above" : "As on the dashboard") }] : [],
      { value: "liquid", label: c(P ? "Liquid glass (CSS)" : "Liquid glass (WebGL)") },
      { value: "dark-liquid", label: c(P ? "Dark liquid glass (CSS)" : "Dark liquid glass (WebGL, Apple Home sidebar)") },
      ...P ? [{ value: "liquid-gl", label: c("Liquid glass (WebGL)") }, { value: "dark-liquid-gl", label: c("Dark liquid glass (WebGL)") }] : [],
      { value: "frosted", label: c("Frosted glass") },
      { value: "light", label: c("Light glass (no live blur)") },
      { value: "flat", label: c("No blur") },
      { value: "solid", label: c("Solid (fastest)") },
      { value: "none", label: c("None (no glass)") },
      { value: "home", label: c("Home (Apple Home look)") }
    ], y = (T, P, D = !1) => g(T, D).filter((C) => !P || !C.value || P.includes(C.value)), w = (T, P, D = !1) => c(g(P, D).find((C) => C.value === (T ?? (P ? "" : "liquid")))?.label ?? T ?? ""), v = t.look ?? "liquid", x = Fi(v), S = ["glass", "tile_glass", "control_glass"].some((T) => t[T] !== void 0 && t[T] !== x[T]) || st(t).some(
      ([, T]) => T.some((P) => P && (P.tile_glass !== void 0 || P.control_glass !== void 0 || P.glass !== void 0 && P.glass !== "none"))
    ), E = S ? "custom" : v, B = this._open.night === 1;
    if (e === "wallpaper")
      return b`<div class="list-hint">${c("Behind every card, glass or not. An image URL, e.g. /local/wallpapers/day.jpg, or one that comes with the cards, e.g. glass:room-brown-day; empty = the HA theme's.")}</div>
        ${this._form({ wallpaper: t.wallpaper ?? "" }, [{ name: "wallpaper", selector: { text: {} } }], (T) => this._emit({ ...t, wallpaper: T.wallpaper || void 0 }))}`;
    if (e === "foreign") {
      const T = o ? Wo(t) : m, P = o ? "on this dashboard" : "in this panel";
      return T ? b`<div class="bubble-notice"><ha-icon .icon=${"mdi:information-outline"}></ha-icon><span>${T} ${c(T === 1 ? `card ${P} is not a glass card` : `cards ${P} are not glass cards`)} ${c("(from HA or HACS) – the glass and the colours set here do not reach them; they keep their own look.")}</span></div>` : b`<div class="list-hint">${c("Every card here is a glass card.")}</div>`;
    }
    if (e === "looks") {
      const T = st(t).flatMap(
        ([P, D]) => D.filter((C) => C?.glass === "none").map((C) => {
          const L = (C.cards ?? []).map((q) => q?.name ?? q?.title ?? (String(q?.type ?? "").startsWith("custom:glass-") ? eo(String(q.type).slice(13)) : "")).filter(Boolean), N = C.title ?? (L.length ? `${L.slice(0, 3).join(", ")}${L.length > 3 ? "…" : ""}` : c("empty panel")), M = P.includes(":") ? P.split(":")[0] : "";
          return M ? `${c(M === "mobile" ? "Mobile" : M === "tablet" ? "Tablet" : "Desktop")}: ${N}` : N;
        })
      );
      return B ? b`<div class="list-hint">${c("The look is picked by day; at night change the levels below.")}</div>` : b`<div class="looks">
        <div class="list-hint">${c("Look – picks the glass for panels, cards and buttons at once, on the dashboard and in its pop-ups (the pop-up window itself is Bubble Card's). Fine-tune each of them below. Panels with their own glass setting are switched to the look; panels without glass stay without.")}</div>
        <div class="look-row">
          ${Dn.map(
        ([P, D]) => b`<button class="look ${E === D ? "on" : ""}" @click=${() => E !== D && this._emit(zn(t, D, S))}>
                ${c(P)}
              </button>`
      )}
          <button
            class="look ${S ? "on" : ""}"
            ?disabled=${!S && !t.custom_look}
            title=${c("Change a level below to customise the look; pick a look to reset it.")}
            @click=${() => !S && t.custom_look && this._emit(Bn(t))}
          >
            ${c("Custom")}
          </button>
        </div>
        ${o ? b`<div class="list-hint">${Cn(v, t)}</div>` : A}
        ${o && T.length && v !== "apple-home" ? b`<div class="bubble-notice bare-notice">
              <ha-icon .icon=${"mdi:information-outline"}></ha-icon>
              <div>
                <div>${c(T.length === 1 ? "This panel is set to “No glass”, so it stays without glass in this look – only its cards have a background:" : "These panels are set to “No glass”, so they stay without glass in this look – only their cards have a background:")}</div>
                <ul>
                  ${T.map((P) => b`<li>${P}</li>`)}
                </ul>
                <button class="look" @click=${() => this._emit(Rn(t))}>${c(T.length === 1 ? "Give it the look's glass" : "Give them the look's glass")}</button>
              </div>
            </div>` : A}
      </div>`;
    }
    return b`${s.filter(([, , T]) => o ? l[T] || t[T] !== void 0 : l[T] && (T === "glass" || T === "tile_glass" || t[T] !== void 0)).map(([T, P, D, C, L]) => {
      const N = !o || D !== "glass" && D !== "bar_glass", M = t[C], q = o ? x?.[D] : void 0, U = !o && t[D] === void 0 ? p[D] : void 0, W = D === "control_glass", X = [U ? `${w(void 0, N, W)} – ${U ? c(g(!1, W).find((te) => te.value === U)?.label ?? U) : ""}` : w(t[D] ?? q, N, W), M?.color ? `${c("color")} ${M.strength ?? 30} %` : ""].filter(Boolean).join(" · "), Z = (te) => ({ name: te, selector: { number: { min: 0, max: 100, step: 5, mode: "slider", unit_of_measurement: "%" } } }), ee = [{ name: D, selector: { select: { options: y(N, L, W) } } }, { name: C, tint: !0 }];
      return b`<ha-expansion-panel outlined class="group" .header=${c(T)} .secondary=${X}>
        ${fo(c(T), ee, t, (te) => this._emit(gt(this._config, ee, te)))}
        <div class="list-hint">${c(P)}</div>
        ${this._form(
        {
          type: t[D] ?? q ?? (N ? "" : "liquid"),
          color: M?.color,
          strength: M?.strength ?? 30
        },
        [
          { name: "type", selector: { select: { mode: "dropdown", options: y(N, L, D === "control_glass") } } },
          { type: "grid", name: "", schema: [{ name: "color", selector: { color_rgb: {} } }, Z("strength")] }
        ],
        (te) => {
          const Ue = { ...t };
          te.type && te.type !== (q ?? (N ? "" : "liquid")) ? Ue[D] = te.type : delete Ue[D], Ue[C] = Array.isArray(te.color) && Number(te.strength) > 0 ? { color: te.color, strength: Number(te.strength) } : void 0, Ue[C] || delete Ue[C], this._emit(Ue);
        }
      )}
        ${M?.color ? b`<button class="link" @click=${() => {
        const te = { ...t };
        delete te[C], this._emit(te);
      }}>${c("Remove color")}</button>` : A}
      </ha-expansion-panel>`;
    })}
`;
  }
  /** A collapsible section of a tab (TabSpec.sections): its fields and blocks, what is set on its second line. */
  _section(e) {
    const t = this._config ?? {}, a = this._open.night === 1 && e.day ? b`<div class="list-hint">${c("Set by day – the same at night.")}</div>` : b`${e.form ? this._blocks(typeof e.form == "function" ? e.form(t) : e.form) : A}${(e.blocks ?? []).map((n) => this._block(n))}`, s = `${this.spec.looks ? "dashboard" : "card"}.${e.key}`;
    return b`<ha-expansion-panel
      outlined
      class="group section"
      .header=${c(e.title)}
      .secondary=${e.summary?.(t, this.hass) ?? ""}
      .expanded=${wo(s, !!e.open)}
      @expanded-changed=${(n) => n.target === n.currentTarget && ma(s, !!n.detail?.expanded)}
    >
      <div class="grp">${a}</div>
    </ha-expansion-panel>`;
  }
  _block(e) {
    switch (e) {
      case "layout":
        return this._layout();
      case "dock":
        return this._dock();
      case "popups":
        return this._popups();
      case "popupTheme":
        return this._popupTheme();
      case "tuning":
        return this.spec.tuning ? this._tuning(this.spec.tuning, !0) : A;
      default:
        return this._glassGroups(e);
    }
  }
  /** A glass card on a dashboard without glass-dashboard: say what it does not get there. */
  _standalone() {
    const e = !!this.closest("glass-studio") || this.getRootNode().host?.localName === "glass-studio", t = this.lovelace?.config;
    return e || !t || JSON.stringify(t).includes("custom:glass-dashboard") ? A : b`<div class="bubble-notice"><ha-icon .icon=${"mdi:information-outline"}></ha-icon><span>${c("This dashboard has no glass dashboard card: the wallpaper and the dashboard's glass don't apply here. The card follows the HA theme, and its night look HA's dark mode.")}</span></div>`;
  }
  /** Another tab: back to the day look (night editing is only on Appearance). */
  _tab(e) {
    this._open.night === 1 && window.dispatchEvent(new CustomEvent("glass-preview-dark", { detail: !1 })), this._open = { ...this._open, tab: e, night: 0 };
  }
  /** Appearance's day / night switch: at night the fields show and change the night look (`dark:`). */
  _dayNight() {
    const e = this._open.night === 1, t = (a) => {
      this._open = { ...this._open, night: a ? 1 : 0 }, window.dispatchEvent(new CustomEvent("glass-preview-dark", { detail: a }));
    }, o = Object.keys(this._cfg?.dark ?? {}).length;
    return b`<div class="look-row daynight">
        <button class="look ${e ? "" : "on"}" @click=${() => t(!1)}><ha-icon .icon=${"mdi:weather-sunny"}></ha-icon> ${c("By day")}</button>
        <button class="look ${e ? "on" : ""}" @click=${() => t(!0)}><ha-icon .icon=${"mdi:weather-night"}></ha-icon> ${c("At night")}</button>
      </div>
      <div class="list-hint">
        ${c(e ? "At night: what you change here is used only at night; the rest stays as by day." : "By day – switch to At night to set a different night look.")}
        ${o ? b`${c("Different at night:")} ${o}.
              <button class="link" @click=${() => {
      const { dark: a, ...s } = this._cfg ?? {};
      this._open = { ...this._open, night: 0 }, this._emit(s), t(e);
    }}>${c("Remove the night look")}</button>` : A}
      </div>`;
  }
  /** A card's Appearance: one group per part (the card, its bar, its icon…), each with its material and colours. */
  /** The whole card's look: copy it, paste a card's look (what both have) or one part's on every part. */
  _lookCard(e) {
    const t = this._config, o = zo(), a = eo(String(t.type ?? "").replace("custom:glass-", "")), s = () => o && this._emit(Mt(t, e, o)), n = !!o && JSON.stringify(Mt(t, e, o)) !== JSON.stringify(t);
    return b`<div class="lookcard">
      <button class="look" title=${c("Materials, colours, fonts and icons of every part – no entities")} @click=${() => Ro({ kind: "card", title: a, items: Bo(e, t) })}>
        <ha-icon .icon=${"mdi:content-copy"}></ha-icon>${c("Copy card look")}
      </button>
      <button class="look" ?disabled=${!n} title=${o ? `${c("Copied")}: ${o.title}` : c("Copy a look first – of a card or of one of its parts")} @click=${s}>
        <ha-icon .icon=${"mdi:content-paste"}></ha-icon>${c(o?.kind === "part" ? "Paste on every part" : "Paste look")}
      </button>
      ${o ? b`<span class="lookclip-what">${o.title}</span>` : A}
    </div>`;
  }
  _lookGroups(e, t = this._config, o) {
    return di(e).map(([a, s]) => {
      const n = s.some((r) => pi(r, t));
      return b`<ha-expansion-panel outlined class="group" .header=${c(a)} .secondary=${c(n ? "Set" : "Automatic – from the panel / dashboard")}>
        ${fo(c(a), s, t, (r) => this._emit(gt(this._config, s, r)))}
        <div class="grp">${o ? o(s) : this._blocks(s)}</div>
      </ha-expansion-panel>`;
    });
  }
  /** Pop-up source: the same two drop-downs for every device, mobile optionally different. */
  _popups() {
    const e = this._config, t = this.hass, o = Object.values(t?.panels ?? {}).filter((l) => l.component_name === "lovelace").map((l) => ({ value: l.url_path, label: `${l.title ?? l.url_path} (${l.url_path})` })).sort((l, d) => l.label.localeCompare(d.label)), a = (l) => l ? (!this._views[l] && this.hass && sn(this.hass, l).then((d) => (this._views = { ...this._views, [l]: d }, this.requestUpdate())), this._views[l] ?? []) : [], s = (l, d, p) => b`<div class="src-row">
        <div class="src-title">${c(l)}</div>
        ${this._form(
      { dashboard: d?.dashboard ?? "", view: d?.view !== void 0 ? String(d.view) : "" },
      [
        {
          type: "grid",
          name: "",
          schema: [
            { name: "dashboard", selector: { select: { mode: "dropdown", options: [{ value: "", label: "— no pop-ups —" }, ...o] } } },
            {
              name: "view",
              selector: { select: { mode: "dropdown", options: [{ value: "", label: "All views" }, ...a(d?.dashboard)] } }
            }
          ]
        }
      ],
      (m) => {
        if (!m.dashboard) return p(void 0);
        p({ ...d ?? {}, dashboard: m.dashboard, view: m.dashboard !== d?.dashboard || !m.view ? void 0 : m.view });
      }
    )}
      </div>`, n = e.responsive?.mobile?.overlay_source, r = (l) => {
      const d = { ...e.responsive?.mobile ?? {} };
      l ? d.overlay_source = l : delete d.overlay_source;
      const p = { ...e.responsive ?? {}, mobile: d };
      Object.keys(d).length || delete p.mobile, this._emit({ ...e, responsive: Object.keys(p).length ? p : void 0 });
    };
    return b`${mo({ cards: e.overlay ?? [] }) ? xo() : A}
      <div class="list-hint">
        ${c("New pop-ups live in this dashboard (Pop-ups in the tree); they can also come from another dashboard and are saved back there. Pop-ups from YAML dashboards can only be shown.")}
      </div>
      ${s("Tablet and desktop", e.overlay_source, (l) => this._emit({ ...e, overlay_source: l }))}
      <label class="src-toggle">
        <ha-switch
          .checked=${!!n}
          @change=${(l) => r(l.target.checked ? { ...e.overlay_source ?? {} } : void 0)}
        ></ha-switch>
        ${c("Different pop-ups on mobile")}
      </label>
      ${n ? s("Mobile", n, r) : A}`;
  }
  /** The bottom bar: a dock card in the overlay (and in the mobile overlay when it has its own). */
  _dock() {
    const e = this._config, t = e.responsive?.mobile?.overlay, o = (a) => {
      if (!a && !confirm(c("Remove the bottom bar with its icons?"))) return this.requestUpdate();
      const s = (r) => {
        const l = a ? r?.some(It) ? r : [...r ?? [], vo("custom:glass-dock", this.hass)] : r?.filter((d) => !It(d));
        return l?.length ? l : void 0;
      }, n = { ...e, overlay: s(e.overlay) };
      Array.isArray(t) && (n.responsive = { ...e.responsive, mobile: { ...e.responsive.mobile, overlay: s(t) ?? [] } }), this._emit(n);
    };
    return b`<label class="src-toggle">
        <ha-switch .checked=${yi(e)} @change=${(a) => o(a.target.checked)}></ha-switch>
        ${c("Bottom bar (dock)")}
      </label>
      <div class="list-hint">${c("Icons at the bottom of the screen that open pop-ups. Set its icons in the tree under Bottom bar.")}</div>`;
  }
  /** The theme for pop-ups made of other cards (card_mod, button-card…); its night one with the day / night switch. */
  _popupTheme() {
    const e = this._config, t = Object.keys(this.hass?.themes?.themes ?? {}).sort(), o = [{ value: "", label: "— HA theme —" }, ...t.map((a) => ({ value: a, label: a }))];
    return b`<div class="list-hint">
        ${c("For pop-ups built with other cards (card_mod, button-card…) that read the variables of the theme they were made for – independent of the theme picked in HA.")}
      </div>
      ${this._form(
      { overlay_theme: e.overlay_theme ?? "" },
      [{ name: "overlay_theme", selector: { select: { mode: "dropdown", options: o } } }],
      (a) => this._emit({ ...e, overlay_theme: a.overlay_theme || void 0 })
    )}`;
  }
  /** Preset thumbnails, custom grid fields and a card list per area. */
  _layout() {
    const e = this._config, t = !!e.grid?.areas, o = (d) => Je(ce[d].areas.map((p) => `"${p}"`)), a = t ? Je(e.grid.areas) : o(e.preset ?? "classic"), s = {
      header: "mdi:calendar-today",
      top: "mdi:dots-horizontal",
      left: "mdi:clock-outline",
      right: "mdi:view-sequential-outline",
      main: "mdi:view-grid-outline"
    }, n = (d, p, m, h, u) => b`<button
      class="preset ${p ? "on" : ""}"
      @click=${h}
    >
      <span
        class="mini"
        style="grid-template-columns:${u?.cols ?? `repeat(${Math.max(...d.map((g) => g.length))}, 1fr)`};grid-template-rows:${u?.rows ?? "auto"};grid-template-areas:${d.map((g) => `"${g.join(" ")}"`).join(" ")}"
      >
        ${be(d).map(
      (g) => b`<i style="grid-area:${g}" class=${g === "main" ? "main" : ""} title=${c(Ce[g]?.[0] ?? g)}
            ><ha-icon .icon=${s[g] ?? "mdi:card-outline"}></ha-icon
          ></i>`
    )}
      </span>
      <span>${c(m)}</span>
    </button>`, r = (d) => this._emit({ ...e, grid: d && Object.keys(d).length ? d : void 0 }), l = be(a);
    for (const d of [...ye, ...Object.keys(e.areas ?? {})])
      (ye.includes(d) ? e[d]?.length : e.areas?.[d]?.length) && !l.includes(d) && l.push(d);
    return b`
      <div class="list-hint">
        ${c("The screen is made of areas, each with its own cards. The colored one is the main area (rooms); the icons show what usually goes in an area: date, status bar, clock and weather.")}
      </div>
      <div class="presets">
        ${Object.keys(ce).map(
      (d) => n(
        o(d),
        !t && (e.preset ?? "classic") === d,
        ce[d].label,
        () => this._emit(rn({ ...e, preset: d === "classic" ? void 0 : d, grid: void 0 }, o(d))),
        ce[d].thumb
      )
    )}
        ${n(t ? a : [["a", "b"], ["c", "c"]], t, "Custom", () => {
      if (t) return;
      const d = ce[e.preset ?? "classic"] ?? ce.classic;
      r({ areas: a.map((p) => `"${p.join(" ")}"`).join(`
`), columns: d.columns(e.left_width ?? "minmax(320px, 0.36fr)"), rows: d.rows });
    })}
      </div>
      ${t ? this._gridWizard(a, r) : A}
      ${l.map((d) => {
      const p = ye.includes(d) ? d : `areas.${d}`, m = this._areaCards(p), h = m.cards.length === 1 && m.cards[0]?.type === "custom:glass-panel" ? m.cards[0] : void 0, u = h ? h.cards ?? [] : m.cards, g = u.length;
      return b`<ha-expansion-panel
          outlined
          class="group"
          .header=${c(Ce[d]?.[0] ?? d)}
          .secondary=${`${g} ${c(g === 1 ? "card" : "cards")}${h ? ` · ${c("in a panel")}` : ""}`}
        >
          ${h ? b`${this._cardList({ name: `${p}#panel`, title: d, hint: Ce[d]?.[1] || void 0 }, !0, {
        cards: u,
        set: (y) => m.set([{ ...h, cards: y }])
      })}
                <ha-expansion-panel outlined class="sub" .header=${c("Panel settings")} .secondary=${c("Layout, glass and colors of the frame around these cards")}>
                  ${this._panelEditor(p, h, (y) => m.set([{ ...y, cards: h.cards }]))}
                </ha-expansion-panel>` : this._cardList({ name: p, title: d, hint: Ce[d]?.[1] || void 0 }, !0)}
        </ha-expansion-panel>`;
    })}
    `;
  }
  /**
   * Custom layout as a guide: grid size, areas painted onto cells, column widths and
   * row heights – instead of typing `grid-template-areas`. Writes `grid: { areas, columns, rows }`.
   */
  _gridWizard(e, t) {
    const o = this._config, a = o.grid ?? {}, s = Math.max(1, ...e.map((C) => C.length)), n = e.map((C) => [...C, ...Array(s - C.length).fill(".")]), r = (C) => (C ?? "").match(/(?:[^\s(]+\([^)]*\)|[^\s]+)/g) ?? [], l = o.left_width ?? "minmax(320px, 0.36fr)", d = r(a.columns), p = r(a.rows), m = [...Array(s).keys()].map((C) => d[C] ?? "minmax(0, 1fr)"), h = n.map((C, L) => p[L] ?? (L === n.length - 1 ? "minmax(0, 1fr)" : "auto")), u = (C, L = m, N = h) => t({
      ...a,
      areas: C.map((M) => `"${M.join(" ")}"`).join(`
`),
      columns: L.slice(0, Math.max(1, ...C.map((M) => M.length))).join(" "),
      rows: N.slice(0, C.length).join(" ")
    }), g = (C, L) => {
      let N = n.map((M) => [...M]);
      C > 0 && (N = N.map((M) => [...M, M[M.length - 1] ?? "."])), C < 0 && s > 1 && (N = N.map((M) => M.slice(0, -1))), L > 0 && (N = [...N, N[N.length - 1].map(() => ".")]), L < 0 && N.length > 1 && (N = N.slice(0, -1)), u(N, C > 0 ? [...m, "minmax(0, 1fr)"] : m, L > 0 ? [...h, "auto"] : h);
    }, y = (C, L) => {
      n[C][L] !== this._paint && u(n.map((N, M) => N.map((q, U) => M === C && U === L ? this._paint : q)));
    }, w = be(n).filter((C) => {
      if (C === ".") return !1;
      const L = n.flatMap((W, H) => W.map((X, Z) => X === C ? [H, Z] : null).filter(Boolean)), N = Math.min(...L.map((W) => W[0])), M = Math.max(...L.map((W) => W[0])), q = Math.min(...L.map((W) => W[1])), U = Math.max(...L.map((W) => W[1]));
      return L.length !== (M - N + 1) * (U - q + 1);
    }), v = [.../* @__PURE__ */ new Set([...ye, "right", ...be(n).filter((C) => C !== ".")])], x = { header: 280, top: 30, left: 200, main: 210, right: 160 }, S = (C) => x[C] ?? [...C].reduce((L, N) => (L * 31 + N.charCodeAt(0)) % 360, 7), E = (C) => C === "." ? "" : `--hue:${S(C)}`, B = (C) => c(C === "." ? "Empty" : Ce[C]?.[0] ?? C), T = (C) => C === l ? "side" : C === "minmax(0, 1fr)" || C === "1fr" ? "fill" : C === "auto" ? "auto" : /^\d+px$/.test(C) ? "px" : "other", P = (C) => C === "minmax(0, 1fr)" || C === "1fr" ? "fill" : C === "auto" ? "auto" : /^\d+px$/.test(C) ? "px" : "other", D = (C, L, N) => {
      const M = C === "w" ? T(L) : P(L);
      return b`<span class="gsize">
        <select
          @change=${(U) => {
        const W = U.target.value;
        N(W === "fill" ? "minmax(0, 1fr)" : W === "side" ? l : W === "auto" ? "auto" : W === "px" ? C === "w" ? "360px" : "200px" : L);
      }}
        >
          ${(C === "w" ? [["fill", "Rest of the width"], ["side", "Narrow (side column)"], ["auto", "As wide as its cards"], ["px", "Fixed (px)"]] : [["auto", "As tall as its cards"], ["fill", "Rest of the height"], ["px", "Fixed (px)"]]).map(([U, W]) => b`<option value=${U} ?selected=${M === U}>${c(W)}</option>`)}
          ${M === "other" ? b`<option value="other" selected>${L}</option>` : A}
        </select>
        ${M === "px" ? b`<input type="number" min="40" step="10" .value=${String(parseInt(L))} @change=${(U) => N(`${U.target.value}px`)} />` : A}
      </span>`;
    };
    return b`<div class="wizard" @pointerup=${() => this._painting = !1} @pointerleave=${() => this._painting = !1}>
      <div class="wstep">
        <b>1</b>
        <span>${c("Grid size")}</span>
        <span class="grow"></span>
        <span class="stepper">${c("Columns")} <button @click=${() => g(-1, 0)} ?disabled=${s <= 1}>−</button>${s}<button @click=${() => g(1, 0)} ?disabled=${s >= 6}>+</button></span>
        <span class="stepper">${c("Rows")} <button @click=${() => g(0, -1)} ?disabled=${n.length <= 1}>−</button>${n.length}<button @click=${() => g(0, 1)} ?disabled=${n.length >= 6}>+</button></span>
      </div>
      <div class="wstep">
        <span>${c("Start from")}</span>
        <select
          class="gstart"
          @change=${(C) => {
      const L = ce[C.target.value];
      C.target.value = "", L && t({ areas: L.areas.map((N) => `"${N}"`).join(`
`), columns: L.columns(l), rows: L.rows });
    }}
        >
          <option value="">${c("— a template —")}</option>
          ${Object.keys(ce).map((C) => b`<option value=${C}>${c(ce[C].label)}</option>`)}
        </select>
      </div>
      <div class="wstep"><b>2</b><span>${c("Pick an area, then click or drag over the cells it should cover.")}</span></div>
      <div class="palette">
        ${v.map(
      (C) => b`<button class="chip ${this._paint === C ? "on" : ""}" style=${E(C)} @click=${() => (this._paint = C, this.requestUpdate())}>${B(C)}</button>`
    )}
        <button class="chip empty ${this._paint === "." ? "on" : ""}" @click=${() => (this._paint = ".", this.requestUpdate())}>${c("Empty")}</button>
        <span class="new-area">
          <input
            placeholder=${c("New area…")}
            .value=${this._newArea}
            @input=${(C) => this._newArea = C.target.value}
            @keydown=${(C) => {
      if (C.key !== "Enter") return;
      const L = qa(this._newArea);
      L && (this._paint = L, this._newArea = "", this.requestUpdate());
    }}
          />
        </span>
      </div>
      <div class="gpaint" style="grid-template-columns:repeat(${s}, minmax(0, 1fr))">
        ${n.map(
      (C, L) => C.map(
        (N, M) => b`<div
              class="gcell ${N === "." ? "empty" : ""}"
              style=${E(N)}
              @pointerdown=${(q) => {
          q.preventDefault(), this._painting = !0, y(L, M);
        }}
              @pointerenter=${() => this._painting && y(L, M)}
            >
              ${(L === 0 || n[L - 1][M] !== N) && (M === 0 || C[M - 1] !== N) ? b`<span>${B(N)}</span>` : A}
            </div>`
      )
    )}
      </div>
      ${w.length ? b`<div class="gwarn">⚠ ${c("Each area has to be one rectangle:")} ${w.map(B).join(", ")}</div>` : A}
      <div class="wstep"><b>3</b><span>${c("Column widths")}</span></div>
      <div class="gsizes" style="grid-template-columns:repeat(${s}, minmax(0, 1fr))">
        ${m.map((C, L) => D("w", C, (N) => u(n, m.map((M, q) => q === L ? N : M))))}
      </div>
      <div class="wstep"><b>4</b><span>${c("Row heights")}</span></div>
      <div class="gsizes rows">
        ${h.map(
      (C, L) => b`<span class="grow-row">${c("Row")} ${L + 1}</span>${D("h", C, (N) => u(n, m, h.map((M, q) => q === L ? N : M)))}`
    )}
      </div>
      <ha-expansion-panel outlined class="sub" .header=${c("Advanced (CSS grid)")}>
        ${this._form(
      { ...a },
      [{ name: "areas", selector: { text: { multiline: !0 } } }, _({ name: "columns", selector: { text: {} } }, { name: "rows", selector: { text: {} } })],
      (C) => t({ ...a, ...C })
    )}
      </ha-expansion-panel>
    </div>`;
  }
  _panelEditor(e, t, o) {
    let a = this._panelEditors.get(e);
    if (!a) {
      if (a = customElements.get("glass-panel")?.getConfigElement?.(), !a) return A;
      a.noCards = !0, this._panelEditors.set(e, a);
    }
    return a.hass = this.hass, a.lovelace = this.lovelace, a.setConfig(t), a._onChange = o, a._wired || (a._wired = !0, a.addEventListener("config-changed", (s) => {
      s.stopPropagation();
      const n = s.detail?.config;
      n && a._onChange(n);
    })), a;
  }
  /** The first drawing waits a moment for the language's texts (i18n langReady). */
  scheduleUpdate() {
    const e = Ha(Vt());
    return e ? e.then(() => super.scheduleUpdate()) : super.scheduleUpdate();
  }
  /** The studio module (loaded by the bundle's entry) answers this with the opened studio. */
  _openStudio() {
    const e = {
      config: this._config ?? {},
      hass: this.hass,
      lovelace: this.lovelace,
      onChange: (t) => this._emit(t),
      dialog: this._haDialog()
    };
    window.dispatchEvent(new CustomEvent("glass-open-studio", { detail: e })), this._studio = e.studio;
  }
  /** HA's card-editor dialog this editor sits in (not when it is the studio's own dashboard settings). */
  _haDialog() {
    let e = this;
    for (let t = 0; e && t < 60; t++) {
      const o = e.localName;
      if (o === "glass-studio") return;
      if (o === "hui-dialog-edit-card") return e;
      e = e.parentNode ?? e.host ?? null;
    }
  }
  updated() {
    this._studio?.isConnected ? this._studio.hass = this.hass : this._studio = void 0, !this._autoOpened && this.spec.previewSwitch && this._config && this.hass && window.innerWidth >= 900 && this._haDialog() && (this._autoOpened = !0, this._openStudio());
  }
  connectedCallback() {
    super.connectedCallback();
    for (let e = this, t = 0; e && t < 30; t++)
      if (e = e.parentNode ?? e.host ?? null, e && "glassPlace" in e) {
        this.cardPlace = e.glassPlace, this.requestUpdate();
        break;
      }
    window.addEventListener("glass-lang", this._onLang), window.addEventListener("glass-clipboard", this._onLang), window.addEventListener("glass-look-clipboard", this._onLang);
  }
  disconnectedCallback() {
    super.disconnectedCallback(), window.removeEventListener("glass-lang", this._onLang), window.removeEventListener("glass-clipboard", this._onLang), window.removeEventListener("glass-look-clipboard", this._onLang);
  }
  /** Inside the large editor (through any shadow roots). */
  render() {
    return !this._config || !this.spec ? A : (ja(this.hass), b`${this._inStudio() ? A : this._langSwitch()}${this._body()}`);
  }
  _inStudio() {
    for (let e = this; e; e = e instanceof ShadowRoot ? e.host : e.parentNode) if (e.localName === "glass-studio") return !0;
    return !1;
  }
  _langSwitch() {
    return b`<div class="lang">
      <ha-icon icon="mdi:translate"></ha-icon>
      <select aria-label=${c("Editor language")} @change=${(e) => Va(e.target.value)}>
        <option value="auto" ?selected=${zt() === "auto"}>${c("As Home Assistant")}</option>
        ${Fa.map(([e, t]) => b`<option value=${e} ?selected=${zt() === e}>${t}</option>`)}
      </select>
    </div>`;
  }
  _shownParts() {
    const e = this._config;
    if (!this.spec.parts?.length || !e?.type || !this.hass) return [];
    const { fonts: t, icons: o, ...a } = e, s = JSON.stringify([a, this._lookKeys]);
    return this._probe?.key !== s && (this._probe = { key: s, parts: this._probe?.parts, drawn: this._probe?.drawn }, clearTimeout(this._probeTimer), this._probeTimer = window.setTimeout(() => this._runProbe(s, a), 250)), this._probe.parts ?? [];
  }
  async _runProbe(e, t) {
    const o = /* @__PURE__ */ new Map(), a = { ...t };
    this._lookKeys.forEach((y, w) => {
      if (!y.endsWith("_active_color"))
        if (y.endsWith("_glass")) {
          (!a[y] || a[y] === "none") && (a[y] = "frosted");
          const v = y.replace(/_glass$/, "_color");
          this._lookKeys.includes(v) || (a[v] = kt(w), o.set(y, kt(w)));
        } else
          a[y] = kt(w), o.set(y, kt(w));
    });
    const s = document.createElement(String(a.type).replace("custom:", ""));
    try {
      s.setConfig(a);
    } catch {
      return;
    }
    s.hass = this.hass;
    const n = document.createElement("div");
    n.style.cssText = "position:fixed;left:-10000px;top:0;width:520px;visibility:hidden;pointer-events:none", n.appendChild(s), document.body.appendChild(n), await s.updateComplete, await new Promise((y) => setTimeout(y, 1200));
    const r = s.shadowRoot, l = (y) => {
      try {
        return !!y && !!r?.querySelector(y);
      } catch {
        return !1;
      }
    }, d = (this.spec.parts ?? []).filter((y) => y.always || l(y.sel) || l(y.on)), p = [], m = (y) => {
      for (const w of y.querySelectorAll("*")) {
        const v = w.getAttribute("style");
        v && p.push(v.toLowerCase());
        const x = getComputedStyle(w);
        p.push(x.color, x.backgroundColor, x.backgroundImage, x.fill, x.stroke, x.borderTopColor, x.boxShadow, x.getPropertyValue("--mat-tint")), w.shadowRoot && m(w.shadowRoot), (w.localName === "svg" || w instanceof SVGElement) && p.push(String(w.getAttribute("fill")), String(w.getAttribute("stroke")));
      }
    };
    r && m(r);
    const h = p.join("|"), u = /* @__PURE__ */ new Set();
    for (const [y, w] of o) (h.includes(w) || h.includes(mn(w))) && u.add(y);
    const g = Hi.get(s._config ?? {});
    for (const y of this._lookKeys) y.endsWith("_active_color") && g?.has(y.replace(/_active_color$/, "")) && u.add(y);
    for (const y of this._lookKeys) y.endsWith("_glass") && u.has(y.replace(/_glass$/, "_color")) && u.add(y);
    n.remove(), this._probe?.key === e && (this._probe = { key: e, parts: d, drawn: o.size ? u : void 0 }, this.requestUpdate());
  }
  _specForm(e) {
    return e.length ? this._form({ ...this._defaults, ...this._config }, e, (t) => {
      for (const [a, s] of Object.entries(t))
        s && typeof s == "object" && !Array.isArray(s) && !Object.keys(s).length && this._config?.[a] === void 0 && delete t[a];
      const o = { ...this._defaults, ...this._config };
      if (![.../* @__PURE__ */ new Set([...Object.keys(t), ...Object.keys(o)])].every((a) => JSON.stringify(t[a]) === JSON.stringify(o[a]))) {
        for (const a of Object.keys(this._config ?? {})) a in t || (t[a] = void 0);
        this._emit(
          ya(
            this.spec.adjust ? this.spec.adjust({ ...this._config, ...t }, this._config, this.hass) : { ...this._config, ...t },
            this._config,
            this._defaults
          )
        );
      }
    }) : A;
  }
  /**
   * A form with blocks of our own between the ha-form fields:
   *   { custom: "section", key, title, secondary?, open?, schema }  – a collapsible group
   *   { custom: "tiles", name, options: [{ value, label, rows }], default? } – pictures to pick from
   *   { custom: "list", list }  – one of the spec's `lists`, here instead of at the top
   *   { custom: "list", list, at: [key, i], title } – that list kept in item i of list `key`
   *   { custom: "spot", name, label?, helper?, default?, compact? } – one of nine places on a picture of the panel (compact: nothing in the middle column runs across it)
   *   { custom: "hint", text }  – a line of explanation
   *   { custom: "picks", lists, add } – several lists behind one "add" button: only those with items show
   *   { custom: "sidebar", card?, light? } – what the card's sidebar shows now, live (a card's config, or a light's settings), behind a toggle
   *   { custom: "action", text, icon?, run(config, hass) } – a button that changes the config at once
   */
  _blocks(e) {
    const t = [];
    let o = [];
    const a = () => {
      o.length && t.push(this._specForm(o)), o = [];
    }, s = this._inStudio();
    for (const n of e) {
      if (!n.custom) {
        o.push(n);
        continue;
      }
      if (a(), !(s && n.sidebar))
        if (n.custom === "section") {
          const r = `sec:${n.key}`, l = `${String(this._config?.type ?? "").replace("custom:glass-", "")}.${n.key}`, d = this._open[r] !== void 0 ? !!this._open[r] : wo(l, !!n.open);
          t.push(b`<ha-expansion-panel
          outlined
          class="group"
          .header=${c(n.title)}
          .secondary=${n.secondary ? c(n.secondary) : ""}
          .expanded=${d}
          @expanded-changed=${(p) => {
            p.stopPropagation(), !!p.detail.expanded !== d && (this._open = { ...this._open, [r]: p.detail.expanded ? 1 : 0 }, ma(l, !!p.detail.expanded));
          }}
          ><div class="sec">${this._blocks(n.schema)}</div></ha-expansion-panel
        >`);
        } else if (n.custom === "tiles") t.push(this._tiles(n));
        else if (n.custom === "list") {
          const r = this.spec.lists?.find((l) => l.name === n.list);
          r && t.push(n.at ? this._listAt(r, n.at, n.title) : this._list(r));
        } else n.custom === "picks" ? t.push(this._picks(n)) : n.custom === "spot" ? t.push(this._spot(n)) : n.custom === "hint" ? t.push(b`<div class="list-hint">${c(n.text)}</div>`) : n.custom === "sidebar" ? t.push(this._sidebarPreview(n)) : n.custom === "action" ? t.push(
          b`<button class="add act" @click=${() => this._emit(n.run(this._config ?? {}, this.hass))}>
            ${n.icon ? b`<ha-icon .icon=${n.icon}></ha-icon>` : A}${c(n.text)}
          </button>`
        ) : n.custom === "size" && t.push(this._sizeForm());
    }
    return a(), t;
  }
  /**
   * The Sidebar section of a glass card that can open one (GlassElement.sidebarCapable): a tap, a double tap
   * or a hold opens it (only what the card offers – the media player's speaker button only a tap), where on
   * the card (the room card: anywhere or only its buttons), and what it shows. Not the tile / appliance:
   * their sidebar has its own section.
   */
  _cardSidebarSection() {
    const e = this._config ?? {}, t = String(e.type ?? "").replace(/^custom:/, "");
    if (this.inSidebar || !t.startsWith("glass-") || t === "glass-tile" || t === "glass-appliance") return;
    const o = customElements.get(t);
    if (!o?.sidebarCapable) return;
    const a = o.sidebarTrigger ? o.sidebarTrigger(e) : "gesture";
    if (!a) return;
    if (a === "own")
      return {
        custom: "section",
        key: "card-sidebar",
        title: "Sidebar",
        secondary: "Optional",
        schema: [
          { custom: "hint", text: "The card opens it by itself. Rows and cards of your own can come under what it shows." },
          { name: "sidebar_title", label: "Sidebar title", selector: { text: {} } },
          { custom: "sidebar", card: jo(e.sidebar) }
        ]
      };
    const s = { tap: "Tap", double_tap: "Double tap", hold: "Press and hold" }, n = o.sidebarGestures ?? ["tap", "double_tap", "hold"], r = e.sidebar_opens, l = o.sidebarZones ? Object.keys(o.sidebarZones) : [], d = { card: "Anywhere on the card", buttons: "Only its buttons" };
    return {
      custom: "section",
      key: "card-sidebar",
      title: "Sidebar",
      secondary: r ? s[r] ?? "" : "Optional",
      schema: [
        {
          custom: "hint",
          text: o.sidebarZone && !l.length ? "Opens a sidebar of your own with a tap on the speaker button." : "Opens a sidebar of your own: rows of entities, or any card."
        },
        {
          name: "sidebar_opens",
          label: "Opens the sidebar",
          helper: "It takes the gesture over from the card's own action",
          selector: { select: { mode: "dropdown", options: [{ value: "", label: "Never" }, ...n.map((p) => ({ value: p, label: s[p] ?? p }))] } }
        },
        ...l.length && r ? [{ name: "sidebar_zone", label: "Where on the card", selector: { select: { mode: "dropdown", options: [{ value: "", label: "Anywhere on the card" }, ...l.map((p) => ({ value: p, label: d[p] ?? p }))] } } }] : [],
        ...r ? [{ name: "sidebar_title", label: "Sidebar title", selector: { text: {} } }, { custom: "sidebar", card: jo(e.sidebar) }] : []
      ]
    };
  }
  /** The Pop-up section of a glass card: a gesture on it goes to a pop-up (GlassElement.popupCapable). */
  _cardPopupSection() {
    const e = this._config ?? {}, t = String(e.type ?? "").replace(/^custom:/, "");
    if (!t.startsWith("glass-") || !customElements.get(t)?.popupCapable) return;
    const a = e.popup_link;
    return {
      custom: "section",
      key: "card-popup",
      title: "Goes to a pop-up",
      secondary: a || "Optional",
      schema: [
        { custom: "hint", text: "A tap on the card opens a pop-up – a camera in a room the security one. Its own buttons keep working." },
        { ...qt("popup_link"), label: "Pop-up", helper: "Pick one, or type its link (#security) or a path (/lovelace/cameras)" },
        ...a ? [
          {
            name: "popup_opens",
            label: "Opens on",
            helper: "The sidebar goes first when both use the same gesture",
            selector: { select: { mode: "dropdown", options: [{ value: "", label: "Tap" }, { value: "double_tap", label: "Double tap" }, { value: "hold", label: "Press and hold" }] } }
          }
        ] : []
      ]
    };
  }
  /** What the sidebar shows now – the card itself, live, as it opens from the right. */
  _sidebarPreview(e) {
    if (this._inStudio())
      return b`<button class="add act" @click=${() => this.dispatchEvent(new CustomEvent("glass-edit-sidebar", { bubbles: !0, composed: !0 }))}>
        <ha-icon .icon=${"mdi:dock-right"}></ha-icon>${c("Edit the sidebar")}
      </button>`;
    const t = e.light, o = e.card;
    if (!o && !t) return b`<div class="sb-prev empty">${c("Nothing in it yet – add something below.")}</div>`;
    const a = !!this._open["sb-prev"], s = b`<button class="sb-prev-toggle" @click=${() => this._open = { ...this._open, "sb-prev": a ? 0 : 1 }}>
      <ha-icon .icon=${a ? "mdi:eye-off-outline" : "mdi:eye-outline"}></ha-icon>${c(a ? "Hide the preview" : "Show how it looks")}
    </button>`;
    if (!a) return s;
    const n = JSON.stringify(o ?? t);
    if (this._sbPrev?.key !== n) {
      let r;
      o ? (r = ji(o, this.hass), r.localName.startsWith("glass-") && (r.setAttribute("glass-inherited", ""), r.setAttribute("glass", "none"))) : r = Object.assign(document.createElement("glass-light-panel"), { entity: t.entity, scenes: t.scenes ?? [] }), this._sbPrev = { key: n, el: r };
    }
    return this._sbPrev.el.hass = this.hass, b`${s}<div class="sb-prev"><div class="sb-prev-title">${c("In the sidebar now")}</div><div class="sb-prev-body">${this._sbPrev.el}</div></div>`;
  }
  /** The card's own width / height inside a panel or column (view_layout), as a section. */
  _sizeForm() {
    if (this.inSidebar) return A;
    const e = this._config ?? {}, t = e.view_layout ?? {}, o = e.card_size ?? {}, a = { width: o.width ?? t.width ?? "", height: o.height ?? (t.height && t.height !== "auto" ? t.height : ""), fill: o.fill ?? Number(t.grow) > 0 }, s = [a.width && `${c("Width")} ${a.width}`, a.height && `${c("Height")} ${a.height}`, a.fill && c("fills the rest")].filter(Boolean).join(" · "), n = (p) => String(p ?? "").trim() || void 0, r = (p) => {
      const m = { ...o, ...p };
      for (const h of Object.keys(m)) (m[h] === void 0 || m[h] === !1) && delete m[h];
      this._emit({ ...e, card_size: Object.keys(m).length ? m : void 0 });
    }, l = "sec:size", d = !!this._open[l];
    return b`<ha-expansion-panel
      outlined
      class="group"
      .header=${c("Size")}
      .secondary=${s || c("Automatic")}
      .expanded=${d}
      @expanded-changed=${(p) => {
      p.stopPropagation(), !!p.detail.expanded !== d && (this._open = { ...this._open, [l]: p.detail.expanded ? 1 : 0 });
    }}
      ><div class="sec">
        <div class="list-hint">${c("In a panel or a column. Empty = as the layout gives it. In a grid the cells it takes are set in the large editor.")}</div>
        <div
          @focusout=${() => {
      this._sizeDraft && (this._sizeDraft = void 0, this.requestUpdate());
    }}
        >
          ${this._form(
      this._sizeDraft ?? { width: String(a.width), height: String(a.height) },
      [
        _(
          { name: "width", label: "Width", helper: "e.g. 50% or 240", selector: { text: {} } },
          { name: "height", label: "Height", helper: "e.g. 200 (px)", selector: { text: {} } }
        )
      ],
      // saved as it is typed, as long as it is a valid length – anything else is ignored
      // (the field keeps showing what is typed, so a config handed back can't overwrite it)
      (p) => {
        const m = { width: String(p.width ?? ""), height: String(p.height ?? "") }, h = this._sizeDraft ?? { width: String(a.width), height: String(a.height) };
        this._sizeDraft = m;
        const u = {};
        for (const g of ["width", "height"]) m[g] !== h[g] && cn(m[g]) && (u[g] = n(m[g]));
        Object.keys(u).length && r(u);
      }
    )}
        </div>
        ${this._form({ fill: !!a.fill }, [{ name: "fill", label: "Fill the rest of the column / row", selector: { boolean: {} } }], (p) => r({ fill: !!p.fill }))}
      </div></ha-expansion-panel
    >`;
  }
  /** Pictures to pick a value from (as the dashboard's screen layouts). */
  /** Where on a panel (a 3 × 3 grid over a picture of it): the spot picked shows the thing's shape there. */
  _spot(e) {
    const t = String(this._config?.[e.name] ?? e.default ?? "top"), o = ["top", "middle", "bottom"], a = ["left", "", "right"];
    return b`<div class="spot-pick">
      <div class="list-title">${c(e.label ?? "Position")}</div>
      <div class="spot-panel" role="radiogroup">
        ${o.map(
      (s) => a.map((n) => {
        const r = n ? `${s}-${n}` : s, l = r === t;
        return b`<button
              role="radio"
              aria-checked=${l}
              class="spot ${l ? "on" : ""} ${n || e.compact ? "side" : "across"}"
              title=${c(pn[r] ?? r)}
              @click=${() => this._emit({ ...this._config, [e.name]: r === e.default ? void 0 : r })}
            >
              ${l ? b`<i></i>` : A}
            </button>`;
      })
    )}
      </div>
      ${e.helper ? b`<div class="list-hint">${c(e.helper)}</div>` : A}
    </div>`;
  }
  _tiles(e) {
    const t = this._config?.[e.name] ?? e.default, o = { p: "mdi:image-outline", b: "mdi:gesture-tap-button", s: "mdi:dots-horizontal", n: "mdi:format-text" }, a = /* @__PURE__ */ new Map();
    for (const s of e.options) a.set(s.group ?? "", [...a.get(s.group ?? "") ?? [], s]);
    return [...a].map(
      ([s, n]) => b`${s ? b`<div class="tiles-group">${c(s)}</div>` : A}<div class="presets">
      ${n.map(({ value: r, label: l, rows: d }) => {
        const p = Math.max(...d.map((m) => m.length));
        return b`<button
          class="preset ${t === r ? "on" : ""}"
          @click=${() => this._emit({ ...this._config, [e.name]: r === e.default ? void 0 : r })}
        >
          <div class="mini" style="grid-template-columns:repeat(${p}, 1fr);grid-template-rows:repeat(${d.length}, 1fr);grid-template-areas:${d.map((m) => `"${m.join(" ")}"`).join(" ")}">
            ${[...new Set(d.flat())].map((m) => b`<i class=${m === "p" ? "main" : ""} style="grid-area:${m}"><ha-icon .icon=${o[m] ?? ""}></ha-icon></i>`)}
          </div>
          <span>${c(l)}</span>
        </button>`;
      })}
    </div>`
    );
  }
  _body() {
    const e = (y) => this._blocks(y);
    let t = typeof this.spec.form == "function" ? this.spec.form(this._config ?? {}, this.hass, this.cardPlace) : this.spec.form;
    const o = String(this._config?.type ?? "").replace("custom:", "");
    if (ht && ht.kind === o) {
      const y = ht.keys;
      this._focus = y, ht = void 0, this._open = Object.fromEntries(Object.entries(this._open).filter(([w]) => !y.some((v) => w === `sec:${v}`)));
    }
    const a = this.firstSections?.length ? this.firstSections : this._focus;
    if (a?.length) {
      const y = (w) => w.custom === "section" && a.includes(w.key);
      t = [...t.filter(y).map((w) => ({ ...w, open: !0 })), ...t.filter((w) => !y(w))];
    }
    const s = this._cardSidebarSection(), n = this._cardPopupSection(), r = [...t, ...s ? [s] : [], ...n ? [n] : []], l = /* @__PURE__ */ new Set(), d = (y) => y.forEach((w) => w.custom === "list" ? l.add(w.list) : w.custom === "picks" ? w.lists.forEach((v) => l.add(v)) : w.schema && d(w.schema));
    d(r);
    const p = typeof this.spec.form == "function" ? [] : (this.spec.lists ?? []).filter((y) => !l.has(y.name));
    let m = this.noCards ? this.spec.tabs?.filter((y) => !y.cards?.length || y.form?.length) : this.spec.tabs;
    if (!m?.length) {
      const y = ci(r, this._shownParts()), { content: w, adv: v } = y, x = un(y.look);
      x.join() !== this._lookKeys.join() && (this._lookKeys = x, queueMicrotask(() => this._shownParts()));
      const S = this._probe?.drawn, E = S ? _n(y.look, S, new Set(x)) : y.look.filter((L) => !L.autoActive), B = (L) => L.some((N) => N.name === "glass" || Array.isArray(N.schema) && B(N.schema)), T = this.spec.noGlass || B(E) ? E : [{ ...j, group: "Card" }, ...E], P = b`
        ${p.map((L) => this._list(L))} ${(this.spec.cards ?? []).map((L) => this._cardList(L))}
        ${p.length || this.spec.cards?.length ? b`<div class="list-title settings-title">${c("Settings")}</div>` : A}
        ${e(w)} ${this._sizeForm()}
      `, D = [
        ["Settings", "mdi:tune-variant", () => P],
        ...T.length || this.spec.tuning ? [["Appearance", "mdi:palette-outline", () => b`${this._standalone()} ${this._dayNight()} ${this._lookCard(T)} ${this._lookGroups(T)} ${this.spec.tuning ? this._tuning(this.spec.tuning) : A}`]] : [],
        ...v.length ? [["Advanced", "mdi:code-braces", () => e(v)]] : [],
        ...this._hasCredits() ? [["Credits", "mdi:heart-outline", () => this._credits()]] : []
      ];
      if (D.length === 1) return P;
      const C = Math.min(this._open.tab ?? 0, D.length - 1);
      return b`<div class="tabs" role="tablist">
          ${D.map(
        ([L, N], M) => b`<button
              role="tab"
              class="tab ${M === C ? "on" : ""}"
              aria-selected=${M === C ? "true" : "false"}
              @click=${() => this._tab(M)}
            >
              <ha-icon .icon=${N}></ha-icon><span>${c(L)}</span>
            </button>`
      )}
        </div>
        ${D[C][2]()}`;
    }
    this._hasCredits() && (m = [...m, { id: "credits", label: "Credits", icon: "mdi:heart-outline" }]);
    const h = m[this._open.tab ?? 0] ?? m[0], u = !!this.closest("glass-studio") || this.getRootNode().host?.localName === "glass-studio", g = this.spec.previewSwitch && !u ? b`<button class="add-card studio-open" @click=${() => this._openStudio()}>
            <ha-icon .icon=${"mdi:arrow-expand-all"}></ha-icon> ${c("Open the large editor")}
          </button>
          <div class="pv">
          <span>${c("Preview as")}</span>
          ${[
      ["mobile", "Mobile", "mdi:cellphone"],
      ["tablet", "Tablet / desktop", "mdi:tablet"]
    ].map(
      ([y, w, v]) => b`<button
              class=${F.mode === y ? "on" : ""}
              @click=${() => {
        ho(y), this.requestUpdate();
      }}
            >
              <ha-icon .icon=${v}></ha-icon>${w}
            </button>`
    )}
        </div>` : A;
    return b`${g}
      <div class="tabs" role="tablist">
        ${m.map(
      (y, w) => b`<button
            role="tab"
            class="tab ${y === h ? "on" : ""}"
            aria-selected=${y === h ? "true" : "false"}
            @click=${() => this._tab(w)}
          >
            <ha-icon .icon=${y.icon}></ha-icon><span>${c(y.label)}</span>
          </button>`
    )}
      </div>
      ${h.dayNight ? this._dayNight() : A} ${(h.sections ?? []).map((y) => this._section(y))}
      ${e(typeof h.form == "function" ? h.form(this._config ?? {}, this.hass) : h.form ?? [])} ${h.glassGroups ? this._glassGroups() : A} ${h.layout ? this._layout() : A} ${h.popups ? this._popups() : A} ${h.id === "credits" ? this._credits() : A}
      ${h.tuning && this.spec.tuning ? this._tuning(this.spec.tuning) : A}
      ${(this.spec.lists ?? []).filter((y) => h.lists?.includes(y.name)).map((y) => this._list(y))}
      ${this.noCards ? A : (this.spec.cards ?? []).filter((y) => h.cards?.includes(y.name)).map((y) => this._cardList(y))}
    `;
  }
  /** A Credits tab: only for a card that wraps or needs another card or integration. */
  _hasCredits() {
    return (this.spec.credits ?? []).some((e) => pa.some(([t]) => t === e.kind));
  }
  /** The "Credits" tab: what the card wraps and needs, each with its author. */
  _credits() {
    const e = (t, o) => b`<a href=${t} target="_blank" rel="noreferrer">${o}</a>`;
    return b`${pa.map(([t, o]) => {
      const a = (this.spec.credits ?? []).filter((s) => s.kind === t);
      return a.length ? b`<div class="list-title credits-title">${c(o)}</div>
            ${a.map(
        (s) => b`<div class="credit">
                <div>${e(s.url, s.name)} <span class="credit-by">${c("by")} ${e(s.author_url, s.author)}</span></div>
                ${s.note ? b`<div class="credit-note">${c(s.note)}</div>` : A}
              </div>`
      )}` : A;
    })}
      <div class="support">
        <span><b>${c("Like glass cards?")}</b><small>${c("A coffee keeps them growing.")}</small></span>
        <a href=${ni} target="_blank" rel="noreferrer"><img src=${ri} alt="Buy Me a Coffee" /></a>
      </div>`;
  }
};
Ut.properties = { hass: { attribute: !1 }, lovelace: { attribute: !1 }, _cfg: { state: !0 }, _open: { state: !0 } }, Ut.styles = [
  Kt`
    :host {
      display: block;
    }
    .credits-title {
      margin-top: 16px;
    }
    .support {
      display: flex;
      align-items: center;
      gap: 12px;
      margin-top: 20px;
      padding: 12px 14px;
      border-radius: 12px;
      background: rgba(255, 221, 0, 0.16);
      color: var(--primary-text-color);
    }
    .support img {
      display: block;
      height: 40px;
    }
    .support span {
      display: flex;
      flex-direction: column;
      flex: 1;
    }
    .support small {
      color: var(--secondary-text-color);
    }
    .credits-title:first-child {
      margin-top: 0;
    }
    .credit {
      padding: 6px 0;
      font-size: 14px;
    }
    .credit a {
      color: var(--primary-color);
      text-decoration: none;
    }
    .credit-by,
    .credit-note {
      color: var(--secondary-text-color);
    }
    .credit-note {
      font-size: 13px;
      margin-top: 2px;
    }
    .list {
      margin-top: 20px;
    }
    .list-title {
      font-weight: 500;
      margin-bottom: 8px;
    }
    .picks {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
      gap: 8px;
      margin-top: 16px;
    }
    .pick {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px 12px;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      border-radius: 12px;
      background: none;
      color: var(--primary-text-color);
      font: inherit;
      text-align: left;
      cursor: pointer;
    }
    .pick:hover {
      background: var(--secondary-background-color, rgba(0, 0, 0, 0.04));
    }
    .pick ha-icon {
      color: var(--primary-color);
      flex: none;
    }
    .pick span {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    .pick small {
      color: var(--secondary-text-color);
      font-size: 12px;
    }
    .menu-edit {
      margin-top: 12px;
      padding: 10px 12px;
      border-radius: 12px;
      background: var(--secondary-background-color, rgba(0, 0, 0, 0.04));
    }
    .menu-edit-head {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 8px;
      flex-wrap: wrap;
    }
    .menu-edit-head .grow {
      flex: 1;
    }
    .menu-labels {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      font-size: 13px;
    }
    .pick-cond {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .pick-label {
      flex: none;
      font-size: 13px;
      color: var(--secondary-text-color);
    }
    .pick-cond input {
      flex: 1;
      min-width: 0;
      height: 32px;
      padding: 0 10px;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      border-radius: 8px;
      background: transparent;
      color: var(--primary-text-color);
      font: inherit;
    }
    .del-link {
      border: none;
      background: none;
      color: var(--error-color, #db4437);
      cursor: pointer;
      font: inherit;
      font-size: 13px;
    }
    .menu-make {
      display: flex;
      align-items: center;
      gap: 6px;
      --mdc-icon-size: 18px;
    }
    .bubble-notice {
      display: flex;
      gap: 10px;
      align-items: flex-start;
      padding: 10px 12px;
      margin: 6px 0 10px;
      border-radius: 12px;
      background: rgba(255, 152, 0, 0.12);
      color: var(--primary-text-color);
      font-size: 13px;
      --mdc-icon-size: 20px;
    }
    .bare-notice ul {
      margin: 6px 0 8px;
      padding-left: 18px;
    }
    .bare-notice .look {
      flex: none;
      padding: 6px 12px;
      min-height: 0;
    }
    .bubble-notice ha-icon {
      color: var(--warning-color, #e65100);
      flex: none;
    }
    .bubble-notice a {
      color: var(--primary-color);
    }
    .settings-title {
      margin-top: 24px;
      padding-top: 16px;
      border-top: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
    }
    .item {
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      border-radius: 12px;
      margin-bottom: 8px;
      overflow: hidden;
    }
    .item-head {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 10px 8px 14px;
      cursor: pointer;
    }
    .item-head .grip {
      --mdc-icon-size: 18px;
      margin: 0 -6px 0 -8px;
      color: var(--secondary-text-color);
      cursor: grab;
    }
    .item.drop-before {
      box-shadow: 0 -3px 0 var(--primary-color);
    }
    .item.drop-after {
      box-shadow: 0 3px 0 var(--primary-color);
    }
    .list.drop-empty {
      outline: 2px dashed var(--primary-color);
      outline-offset: 4px;
      border-radius: 12px;
    }
    .item.menu-open {
      overflow: visible;
    }
    .more {
      position: relative;
    }
    .menu {
      position: absolute;
      right: 0;
      top: 100%;
      z-index: 5;
      display: flex;
      flex-direction: column;
      min-width: 200px;
      padding: 4px;
      border-radius: 10px;
      background: var(--mdc-theme-surface, var(--primary-background-color, #fff));
      box-shadow: 0 6px 24px rgba(0, 0, 0, 0.2);
    }
    .tools .menu button {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 10px;
      color: var(--primary-text-color);
      text-align: start;
      white-space: nowrap;
    }
    .tools .menu button:hover {
      background: var(--secondary-background-color, rgba(0, 0, 0, 0.05));
    }
    .list-actions {
      display: flex;
      flex-wrap: wrap;
      gap: 4px 12px;
    }
    .list-actions ha-icon,
    .tools ha-icon {
      --mdc-icon-size: 18px;
    }
    .item.open .item-head {
      background: var(--secondary-background-color, rgba(0, 0, 0, 0.04));
    }
    .lang {
      display: flex;
      justify-content: flex-end;
      align-items: center;
      gap: 4px;
      color: var(--secondary-text-color);
      margin-bottom: 4px;
    }
    .lang ha-icon {
      --mdc-icon-size: 16px;
    }
    .lang select {
      border: 0;
      background: none;
      color: var(--secondary-text-color);
      font: inherit;
      font-size: 13px;
      cursor: pointer;
    }
    .group {
      display: block;
      margin-top: 12px;
    }
    .tiles-group {
      font-size: 12px;
      color: var(--secondary-text-color);
      margin: 6px 0 -2px;
    }
    /* an Appearance group's content: room above and below, as a section's */
    .grp {
      display: grid;
      gap: 8px;
      padding: 4px 0 12px;
    }
    /* a section's content (custom: "section") */
    .sec {
      display: grid;
      /* one column as wide as the section: a picker's own min width must not push it past the edge */
      grid-template-columns: minmax(0, 1fr);
      gap: 8px;
      padding: 4px 12px 14px;
    }
    .sec > * {
      min-width: 0;
    }
    .sec > .list {
      margin-top: 4px;
    }
    .list.nested {
      margin-top: 12px;
    }
    .list.bare {
      margin-top: 4px;
    }
    .link {
      border: 0;
      background: none;
      color: var(--primary-color);
      font: inherit;
      font-size: 13px;
      cursor: pointer;
      padding: 4px 0 8px;
    }
    .tuning {
      display: block;
      margin-top: 20px;
    }
    .pv {
      display: flex;
      align-items: center;
      gap: 6px;
      margin-bottom: 12px;
      font-size: 13px;
      color: var(--secondary-text-color);
    }
    .pv button {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 5px 10px;
      border-radius: 16px;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      background: none;
      color: var(--primary-text-color);
      font: inherit;
      cursor: pointer;
    }
    .pv button ha-icon {
      --mdc-icon-size: 16px;
    }
    .pv button.on {
      border-color: var(--primary-color);
      color: var(--primary-color);
    }
    .tabs {
      display: flex;
      gap: 4px;
      margin-bottom: 18px;
      border-bottom: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      overflow-x: auto;
    }
    .tab {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 10px 12px;
      border: 0;
      border-bottom: 2px solid transparent;
      background: none;
      color: var(--secondary-text-color);
      font: inherit;
      font-weight: 500;
      cursor: pointer;
      white-space: nowrap;
    }
    .tab ha-icon {
      --mdc-icon-size: 18px;
    }
    .tab.on {
      color: var(--primary-color);
      border-bottom-color: var(--primary-color);
    }
    .src-row {
      margin-top: 8px;
    }
    .src-title {
      font-size: 13px;
      font-weight: 600;
      margin-bottom: 4px;
    }
    .src-toggle {
      display: flex;
      align-items: center;
      gap: 10px;
      margin: 14px 0 4px;
      font-size: 14px;
    }
    .spot-pick {
      margin: 4px 0 12px;
    }
    .spot-panel {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      grid-template-rows: repeat(3, 34px);
      gap: 4px;
      padding: 6px;
      max-width: 260px;
      border-radius: 14px;
      background: linear-gradient(160deg, rgba(120, 140, 170, 0.35), rgba(80, 95, 120, 0.25));
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
    }
    .spot {
      position: relative;
      border: 1px dashed rgba(127, 127, 127, 0.35);
      border-radius: 8px;
      background: transparent;
      cursor: pointer;
      padding: 0;
    }
    .spot:hover {
      background: rgba(127, 127, 127, 0.12);
    }
    .spot.on {
      border-style: solid;
      border-color: var(--primary-color);
    }
    /* the message's shape: across the panel from the middle column, a shorter pill at a side */
    .spot i {
      position: absolute;
      top: 50%;
      height: 14px;
      translate: 0 -50%;
      border-radius: 7px;
      background: var(--primary-color);
      left: 4px;
      right: 4px;
    }
    .spot.across.on i {
      left: calc(-100% - 2px);
      right: calc(-100% - 2px);
    }
    .presets {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(104px, 1fr));
      gap: 8px;
      margin: 4px 0 14px;
    }
    .preset {
      display: flex;
      flex-direction: column;
      gap: 6px;
      align-items: stretch;
      padding: 8px;
      border-radius: 12px;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      background: none;
      color: var(--primary-text-color);
      font: inherit;
      font-size: 12px;
      cursor: pointer;
      text-align: center;
    }
    .preset.on {
      border-color: var(--primary-color);
      box-shadow: 0 0 0 1px var(--primary-color);
    }
    .mini {
      display: grid;
      gap: 3px;
      height: 48px;
    }
    .mini i {
      border-radius: 4px;
      background: color-mix(in srgb, var(--secondary-text-color) 22%, transparent);
      display: grid;
      place-items: center;
      color: var(--secondary-text-color);
    }
    .mini i ha-icon {
      --mdc-icon-size: 13px;
    }
    .mini i.main {
      background: color-mix(in srgb, var(--primary-color) 22%, transparent);
      color: var(--primary-color);
    }
    .wizard {
      display: grid;
      gap: 10px;
      margin: 4px 0 16px;
      padding: 12px;
      border-radius: 14px;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
    }
    .wstep {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
      font-weight: 500;
    }
    .wstep > b {
      width: 22px;
      height: 22px;
      display: grid;
      place-items: center;
      border-radius: 50%;
      background: var(--primary-color);
      color: var(--text-primary-color, #fff);
      font-size: 12px;
    }
    .wstep > span:not(.grow):not(.stepper) {
      flex: 1 1 200px;
      min-width: 0;
    }
    .wstep .grow {
      flex: 1;
    }
    .gstart {
      padding: 5px 8px;
      border-radius: 8px;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.2));
      background: var(--card-background-color, transparent);
      color: var(--primary-text-color);
      font: inherit;
      font-size: 13px;
    }
    .stepper {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-weight: 400;
    }
    .stepper button {
      width: 26px;
      height: 26px;
      border-radius: 50%;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.2));
      background: none;
      color: var(--primary-text-color);
      cursor: pointer;
      font: inherit;
    }
    .stepper button:disabled {
      opacity: 0.35;
      cursor: default;
    }
    .palette {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .palette .chip {
      padding: 5px 12px;
      border-radius: 999px;
      border: 1px solid hsl(var(--hue, 0) 45% 55% / 0.6);
      background: hsl(var(--hue, 0) 60% 60% / 0.16);
      color: var(--primary-text-color);
      cursor: pointer;
      font: inherit;
      font-size: 13px;
    }
    .palette .chip.empty {
      border-style: dashed;
      background: none;
      border-color: var(--divider-color, rgba(0, 0, 0, 0.3));
    }
    .palette .chip.on {
      outline: 2px solid var(--primary-color);
      outline-offset: 1px;
      font-weight: 600;
    }
    .new-area input {
      width: 120px;
      padding: 5px 10px;
      border-radius: 999px;
      border: 1px dashed var(--divider-color, rgba(0, 0, 0, 0.3));
      background: none;
      color: var(--primary-text-color);
      font: inherit;
      font-size: 13px;
    }
    .gpaint {
      display: grid;
      gap: 0;
      border-radius: 10px;
      overflow: hidden;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.15));
      user-select: none;
      touch-action: none;
    }
    .gcell {
      min-height: 46px;
      display: flex;
      align-items: flex-start;
      padding: 5px 7px;
      background: hsl(var(--hue, 0) 60% 60% / 0.22);
      box-shadow: inset 0 0 0 0.5px rgba(127, 127, 127, 0.25);
      cursor: crosshair;
      font-size: 12px;
      font-weight: 500;
    }
    .gcell.empty {
      background: repeating-linear-gradient(45deg, transparent 0 6px, rgba(127, 127, 127, 0.12) 6px 12px);
      color: var(--secondary-text-color);
      font-weight: 400;
    }
    .gwarn {
      color: var(--error-color, #db4437);
      font-size: 13px;
    }
    .gsizes {
      display: grid;
      gap: 6px;
    }
    .gsizes.rows {
      grid-template-columns: auto minmax(0, 1fr);
      align-items: center;
    }
    .gsize {
      display: flex;
      gap: 4px;
      min-width: 0;
    }
    .gsize select,
    .gsize input {
      min-width: 0;
      flex: 1;
      padding: 6px 8px;
      border-radius: 8px;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.2));
      background: var(--card-background-color, transparent);
      color: var(--primary-text-color);
      font: inherit;
      font-size: 13px;
    }
    .gsize input {
      max-width: 80px;
    }
    .grow-row {
      font-size: 13px;
      color: var(--secondary-text-color);
    }
    .custom-grid code {
      font-size: 11.5px;
    }
    .group-title {
      font-size: 13px;
      font-weight: 600;
      margin: 14px 0 4px;
      color: var(--primary-text-color);
    }
    .group-title small {
      font-weight: 500;
      color: var(--secondary-text-color);
      margin-left: 4px;
    }
    .picker {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
      gap: 8px;
      margin-top: 8px;
    }
    /* needs another card installed first: shown, not clickable */
    .pick:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }
    .pick:disabled small {
      color: var(--warning-color, #e65100);
    }
    .pick {
      display: flex;
      gap: 10px;
      align-items: flex-start;
      text-align: left;
      padding: 10px 12px;
      border-radius: 12px;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      background: var(--card-background-color, transparent);
      color: var(--primary-text-color);
      font: inherit;
      cursor: pointer;
    }
    .pick:hover {
      border-color: var(--primary-color);
    }
    .pick span {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .pick small {
      color: var(--secondary-text-color);
      font-size: 12px;
    }
    .pick.other {
      justify-content: center;
      align-items: center;
    }
    .daynight .look {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      --mdc-icon-size: 18px;
    }
    .look-row {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      margin-bottom: 14px;
    }
    .look {
      flex: 1;
      padding: 10px 12px;
      border-radius: 10px;
      border: 1px solid var(--divider-color);
      background: none;
      color: var(--primary-text-color);
      font: inherit;
      cursor: pointer;
    }
    .look:disabled {
      cursor: default;
      opacity: 0.6;
    }
    .look.on:disabled {
      opacity: 1;
    }
    .look.on {
      border-color: var(--primary-color);
      background: color-mix(in srgb, var(--primary-color) 12%, transparent);
      font-weight: 600;
    }
    .sb-prev {
      border: 1px solid var(--divider-color);
      border-radius: 14px;
      padding: 10px 12px 12px;
      margin: 0 0 12px;
      --g-text: var(--primary-text-color);
      --g-text-2: var(--secondary-text-color);
      color: var(--primary-text-color);
      max-height: 460px;
      overflow: auto;
    }
    .sb-prev-toggle,
    .add.act {
      display: inline-flex;
      align-items: center;
      gap: 6px;
    }
    .sb-prev-toggle {
      border: 0;
      background: none;
      color: var(--primary-color);
      font: inherit;
      font-size: 13px;
      cursor: pointer;
      padding: 4px 0 10px;
    }
    .sb-prev-toggle ha-icon,
    .add.act ha-icon {
      --mdc-icon-size: 18px;
    }
    .sb-prev.empty {
      color: var(--secondary-text-color);
      font-size: 13px;
      text-align: center;
      padding: 16px;
    }
    .sb-prev-title {
      font-size: 11px;
      font-weight: 600;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: var(--secondary-text-color);
      margin-bottom: 8px;
    }
    .sb-prev-body {
      pointer-events: none;
    }
    .list-hint {
      font-size: 12.5px;
      color: var(--secondary-text-color);
      margin: -4px 0 10px;
      line-height: 1.4;
    }
    .item-text {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
    }
    .item-sub {
      font-size: 12px;
      color: var(--secondary-text-color);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .badge {
      font-size: 11px;
      font-weight: 500;
      padding: 2px 8px;
      border-radius: 10px;
      background: var(--secondary-background-color, rgba(0, 0, 0, 0.06));
      color: var(--secondary-text-color);
      flex: none;
    }
    .item-miss {
      flex: none;
      font-size: 11px;
      font-weight: 600;
      padding: 2px 8px;
      border-radius: 999px;
      color: var(--warning-color, #c77700);
      background: color-mix(in srgb, var(--warning-color, #ffa600) 16%, transparent);
    }
    .item-label {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .item-body {
      padding: 12px 14px 14px;
    }
    /* two rows, each under its own title: the devices (shown, order), the view it picks */
    .devices {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      align-items: end;
      gap: 8px 12px;
      margin-bottom: 12px;
      padding-bottom: 12px;
      border-bottom: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
    }
    .visibility {
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin-bottom: 12px;
      padding-bottom: 12px;
      border-bottom: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
    }
    .vis-hint {
      font-size: 12px;
      color: var(--secondary-text-color);
    }
    .devices-title {
      grid-column: 1 / -1;
      font-weight: 500;
      color: var(--secondary-text-color);
    }
    .devices-title:not(:first-child) {
      margin-top: 6px;
    }
    .device {
      display: flex;
      flex-direction: column;
      gap: 6px;
      min-width: 0;
    }
    .device-on {
      display: flex;
      align-items: center;
      gap: 6px;
      min-width: 0;
      white-space: nowrap;
      cursor: pointer;
    }
    .device-order {
      width: 100%;
      box-sizing: border-box;
      padding: 6px 8px;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      border-radius: 8px;
      background: var(--card-background-color, transparent);
      color: var(--primary-text-color);
      font: inherit;
    }
    .device-order:disabled {
      opacity: 0.4;
    }
    .tools button,
    .add {
      border: none;
      background: none;
      color: var(--primary-color);
      cursor: pointer;
      font: inherit;
      padding: 4px 6px;
      border-radius: 6px;
    }
    .tools button:disabled {
      opacity: 0.3;
      cursor: default;
    }
    .tools .del {
      color: var(--error-color, #db4437);
    }
    .add {
      padding: 8px 4px;
      font-weight: 500;
    }
    .tune {
      display: grid;
      grid-template-columns: minmax(120px, 1fr) 2fr 44px 24px;
      align-items: center;
      gap: 8px;
      padding: 2px 0;
      font-size: 13px;
    }
    .tune input {
      width: 100%;
      accent-color: var(--primary-color);
    }
    .tune-value {
      text-align: right;
      font-variant-numeric: tabular-nums;
      color: var(--secondary-text-color);
    }
    .tune.changed .tune-value {
      color: var(--primary-color);
      font-weight: 600;
    }
    .tune-reset {
      border: none;
      background: none;
      color: var(--secondary-text-color);
      cursor: pointer;
      font: inherit;
      padding: 0;
    }
    .studio-open {
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;
      justify-content: center;
      margin: 0 0 12px;
      cursor: pointer;
    }
    .add-card {
      margin-top: 4px;
      padding: 8px 10px;
      border-radius: 8px;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      background: var(--card-background-color, transparent);
      color: var(--primary-color);
      font: inherit;
      font-weight: 500;
    }
  `,
  Ya
];
let $o = Ut;
function Pe(i, e, t) {
  const o = [...i], [a] = o.splice(e, 1);
  return o.splice(t, 0, a), o;
}
function ya(i, e, t) {
  if (!t) return i;
  const o = { ...i }, a = (s, n) => s === n || typeof s == "object" && JSON.stringify(s) === JSON.stringify(n);
  for (const [s, n] of Object.entries(t)) a(o[s], n) && e[s] === void 0 && delete o[s];
  return o;
}
function to(i) {
  return Object.fromEntries(Object.entries(i).filter(([, e]) => e !== void 0 && e !== "" && e !== null));
}
customElements.get("glass-card-editor") || customElements.define("glass-card-editor", $o);
function Ln(i) {
  const e = document.createElement("glass-card-editor");
  return e.spec = i, e;
}
const K = (i, e) => ({ value: i, label: e }), Dn = [
  ["Liquid glass", "liquid"],
  ["Apple Home", "apple-home"],
  ["Frosted glass", "frosted"],
  ["Light glass", "light"],
  ["Solid", "solid"]
], Io = ["glass", "tile_glass", "control_glass"], fi = ["glass", "tile_glass", "control_glass"];
function st(i) {
  const e = [], t = (o, a) => {
    if (o) {
      for (const s of ["header", "top", "left", "main"]) Array.isArray(o[s]) && e.push([`${a}${s}`, o[s]]);
      for (const [s, n] of Object.entries(o.areas ?? {})) Array.isArray(n) && e.push([`${a}areas.${s}`, n]);
    }
  };
  t(i, "");
  for (const [o, a] of Object.entries(i.responsive ?? {})) t(a, `${o}:`);
  return e;
}
function En(i) {
  const e = {};
  for (const o of Io) i[o] !== void 0 && (e[o] = i[o]);
  const t = {};
  for (const [o, a] of st(i))
    a.forEach((s, n) => {
      if (!s || typeof s != "object") return;
      const r = {};
      for (const l of fi) s[l] !== void 0 && (r[l] = s[l]);
      Object.keys(r).length && (t[`${o}[${n}]`] = r);
    });
  return { look: i.look, ...e, panels: t };
}
function zn(i, e, t) {
  const o = structuredClone(i);
  t && (o.custom_look = En(i)), e === "liquid" ? delete o.look : o.look = e;
  for (const a of Io) delete o[a];
  for (const [, a] of st(o))
    for (const s of a)
      !s || typeof s != "object" || (s.glass !== "none" && delete s.glass, delete s.tile_glass, delete s.control_glass);
  return o;
}
function Rn(i) {
  const e = structuredClone(i);
  for (const [, t] of st(e)) for (const o of t) o?.glass === "none" && delete o.glass;
  return e;
}
function Bn(i) {
  const e = i.custom_look;
  if (!e) return i;
  const t = structuredClone(i);
  e.look ? t.look = e.look : delete t.look;
  for (const o of Io)
    e[o] !== void 0 ? t[o] = e[o] : delete t[o];
  for (const [o, a] of st(t))
    a.forEach((s, n) => {
      if (!s || typeof s != "object") return;
      const r = e.panels?.[`${o}[${n}]`];
      for (const l of fi)
        r?.[l] !== void 0 ? s[l] = r[l] : l === "glass" && s.glass === "none" || delete s[l];
    });
  return t;
}
const qt = (i) => ({
  name: i,
  selector: {
    select: {
      mode: "dropdown",
      custom_value: !0,
      options: [...Wi].map(([e, t]) => ({ value: e, label: `${t.name ?? e} (${e})` }))
    }
  }
}), j = {
  name: "glass",
  selector: {
    select: {
      mode: "dropdown",
      options: [K("", "Automatic – from the panel / dashboard"), K("liquid", "Liquid glass (WebGL)"), K("dark-liquid", "Dark liquid glass (WebGL, Apple Home sidebar)"), K("frosted", "Frosted glass"), K("light", "Light glass (no live blur)"), K("flat", "No blur"), K("solid", "Solid (fastest)"), K("none", "None (no glass)"), K("home", "Home (Apple Home look)")]
    }
  }
}, Mn = { ...j, name: "tile_glass" }, ve = {
  ...j,
  name: "control_glass",
  selector: {
    select: {
      ...j.selector.select,
      // on a control liquid and dark-liquid are CSS; the WebGL ones are their own options
      options: j.selector.select.options.flatMap(
        (i) => i.value === "liquid" ? [K("liquid", "Liquid glass (CSS)"), K("dark-liquid", "Dark liquid glass (CSS)"), K("liquid-gl", "Liquid glass (WebGL)"), K("dark-liquid-gl", "Dark liquid glass (WebGL)")] : i.value === "dark-liquid" ? [] : [i]
      )
    }
  }
};
function de(i, e, t = !1, o = !0) {
  const a = (s, n) => ({
    type: "grid",
    name: s,
    schema: [
      { ...wi, label: n ? "Active colour" : "Colour" },
      ...o ? [{ name: "size", label: n ? "Active size" : "Size", selector: { number: { min: 6, max: 120, mode: "box", unit_of_measurement: "px" } } }] : [],
      { name: "weight", label: n ? "Active weight" : "Weight", selector: { select: { mode: "dropdown", options: Wn.map(([r, l]) => K(r, l)) } } }
    ]
  });
  return { type: "expandable", name: "fonts", title: e, schema: [a(i, !1), ...t ? [a(`${i}_on`, !0)] : []] };
}
function Nn(i) {
  return i.map((e) => ({ ...e.kind === "icon" ? ue(e.key, e.title, !!e.on) : de(e.key, e.title, !!e.on, e.size !== !1), group: e.group }));
}
function ue(i, e, t = !1) {
  const o = (a, s) => ({
    type: "grid",
    name: a,
    schema: [
      { ...wi, label: s ? "Active colour" : "Colour" },
      { name: "size", label: s ? "Active size" : "Size", selector: { number: { min: 8, max: 96, mode: "box", unit_of_measurement: "px" } } }
    ]
  });
  return { type: "expandable", name: "icons", title: e, schema: [o(i, !1), ...t ? [o(`${i}_on`, !0)] : []] };
}
const Wn = [
  ["100", "100 – Thin"],
  ["200", "200 – Extra light"],
  ["300", "300 – Light"],
  ["400", "400 – Regular"],
  ["500", "500 – Medium"],
  ["600", "600 – Semibold"],
  ["700", "700 – Bold"],
  ["800", "800 – Extra bold"],
  ["900", "900 – Black"]
], we = (i, e) => ({
  type: "expandable",
  name: i,
  title: e,
  schema: [
    {
      type: "grid",
      name: "",
      schema: [
        { name: "color", selector: { color_rgb: {} } },
        { name: "strength", selector: { number: { min: 0, max: 100, step: 5, mode: "slider", unit_of_measurement: "%" } } }
      ]
    }
  ]
}), k = (i = "color") => ({ name: i, selector: { ui_color: { include_none: !0 } } }), wi = { name: "color", selector: { ui_color: { include_none: !0, auto: !0 } } }, vi = {
  name: "animation",
  selector: {
    select: {
      mode: "dropdown",
      options: [
        K("none", "None"),
        K("pulse", "Pulse"),
        K("glow", "Glow"),
        K("blink", "Blink"),
        K("breathe", "Breathe"),
        K("bounce", "Bounce"),
        K("shake", "Shake"),
        K("ping", "Ping"),
        K("spin", "Spinning icon"),
        K("flicker", "Flickering icon")
      ]
    }
  }
}, R = (i) => ({ name: i, selector: { object: {} } });
function re(i, e = ["tap_action", "hold_action", "double_tap_action"]) {
  return e.filter((t) => i?.[t]?.action !== "menu").map((t) => ({ name: t, selector: { ui_action: {} } }));
}
const _ = (...i) => ({ type: "grid", name: "", schema: i }), G = (i, e) => ({ type: "expandable", name: "", flatten: !0, title: i, schema: e }), f = (i, e) => ({
  name: i,
  selector: { select: { mode: "dropdown", options: e.map(([t, o]) => K(t, o)) } }
}), nt = [
  ["start", "Left / top"],
  ["center", "Center"],
  ["end", "Right / bottom"]
], V = (i) => i ? i.split(".")[1] : "", fa = [
  ["auto", "Automatic by width"],
  ["tablet", "Always tablet"],
  ["mobile", "Always mobile"]
], wa = [
  ["sun", "By the sun (dark at night)"],
  ["auto", "Follow the HA theme"],
  ["light", "Always light"],
  ["dark", "Always dark"]
], In = { liquid: "Liquid glass", "apple-home": "Apple Home", frosted: "Frosted glass", light: "Light glass", solid: "Solid" };
function va(i, e, t = {}, o = 0) {
  const a = e.filter((s) => i[s] !== void 0 && i[s] !== "").length + Object.entries(t).filter(([s, n]) => i[s] !== void 0 && i[s] !== n).length + o;
  return a ? `${a} ${c(a === 1 ? "setting" : "settings")}` : c("Default");
}
const qn = {
  kind: "wraps",
  name: "apexcharts-card",
  url: "https://github.com/RomRider/apexcharts-card",
  author: "RomRider",
  author_url: "https://github.com/RomRider",
  note: "Draws the chart; this card sets its span for the period and its look."
}, Hn = {
  kind: "wraps",
  name: "Bubble Card",
  url: "https://github.com/Clooos/Bubble-Card",
  author: "Clooos",
  author_url: "https://github.com/Clooos",
  note: "Its pop-ups, for those who prefer them to glass pop-ups: the dashboard places and opens them."
}, jn = {
  kind: "inspired",
  name: "liquid-glass-js",
  url: "https://github.com/dashersw/liquid-glass-js",
  author: "dashersw",
  author_url: "https://github.com/dashersw",
  note: "The liquid glass refraction model and its defaults."
}, Fn = {
  kind: "inspired",
  name: "clock-weather-card",
  url: "https://github.com/pkissling/clock-weather-card",
  author: "pkissling",
  author_url: "https://github.com/pkissling",
  note: "The clock above the forecast with temperature bars."
}, Un = {
  kind: "inspired",
  name: "honeycomb-menu",
  url: "https://github.com/Sian-Lee-SA/honeycomb-menu",
  author: "Sian-Lee-SA",
  author_url: "https://github.com/Sian-Lee-SA",
  note: "The menu that opens from a button (action: menu): related choices around it."
}, Gn = {
  kind: "inspired",
  name: "atomic-calendar-revive",
  url: "https://github.com/totaldebug/atomic-calendar-revive",
  author: "totaldebug",
  author_url: "https://github.com/totaldebug",
  note: "Upcoming events of several calendars in one list, each calendar in its colour."
}, Kn = {
  kind: "inspired",
  name: "custom_card_person_info (UI Lovelace Minimalist)",
  url: "https://ui-lovelace-minimalist.github.io/UI/usage/custom_cards/custom_card_person_info/",
  author: "Jordan Janzen",
  author_url: "https://github.com/jordandrako",
  note: "A person's round picture with where they are and their phone's battery."
}, Vn = {
  parts: es,
  defaults: { align: "center" },
  form: [
    f("align", nt),
    { name: "greeting", label: "Greeting instead of the date", helper: "Good morning, afternoon or evening by the time of day", selector: { boolean: {} } },
    {
      name: "holidays",
      label: "Public holidays",
      helper: "A calendar from HA's Holiday integration (Settings → Devices & services → Add → Holiday) for your country; today's holiday shows under the date.",
      selector: { entity: { domain: "calendar" } }
    },
    {
      name: "nameday",
      label: "Name day",
      helper: "A sensor whose state is today's names – from a name day integration (HACS) or a template of your own. Shown as “Name day: …”.",
      selector: { entity: {} }
    },
    _({ name: "title", selector: { text: {} } }, { name: "join", selector: { text: {} } }),
    G("Advanced", [R("date_format"), R("styles")])
  ],
  lists: [
    {
      name: "lines",
      title: "Lines under the date",
      label: (i) => i.text ?? V(i.entity) ?? "Line",
      create: () => ({ entity: "", text: "{state}" }),
      item: () => [
        { name: "entity", selector: { entity: {} } },
        { name: "text", selector: { text: {} } },
        _({ name: "icon", selector: { icon: {} } }, { name: "precision", selector: { number: { min: 0, max: 4, mode: "box" } } }),
        R("visible")
      ]
    }
  ]
}, oo = (i = "Over a period") => ({
  type: "expandable",
  name: "statistic",
  title: i,
  schema: [
    _(
      {
        ...f("period", [
          ["bar", "The period bar's (follows Day / Week / Month / Year)"],
          ["day", "Today"],
          ["week", "This week"],
          ["month", "This month"],
          ["year", "This year"]
        ]),
        label: "Period",
        helper: "Instead of its state: from Home Assistant's long-term statistics (a meter with a state class – kWh, costs, water). The period bar's: changes with Day / Week / Month / Year picked there"
      },
      {
        ...f("type", [
          ["change", "How much it went up (default)"],
          ["max", "The highest"],
          ["min", "The lowest"],
          ["mean", "The average"]
        ]),
        label: "Value"
      }
    ),
    _(
      { name: "offset", label: "Periods back", helper: "A fixed period only: -1 yesterday / last month…", selector: { number: { max: 0, mode: "box" } } },
      { name: "group", label: "Period group", helper: "The period bar's: its group (the same as on the bar). Empty: the default group", selector: { text: {} } }
    )
  ]
}), Yn = {
  parts: fs,
  defaults: { size: 36, gap: 8, wrap: !0, align: "start", pack: !1, pack_animation: !0, layout: "chips", rotate_direction: "up", animations: !0, animate_count: !0, animate_bars: !0 },
  // chips with `rotate` (as a dock's status pill was first set up) are the same as the layout of its own
  normalize: (i) => Number(i.rotate) > 0 && (i.layout ?? "chips") === "chips" ? { ...i, layout: "rotate" } : i,
  adjust: (i, e) => {
    if (i.layout === "rotate" || e.layout !== "rotate") return i;
    const { rotate: t, rotate_direction: o, ...a } = i;
    return a;
  },
  form: (i) => {
    const e = i.layout ?? "chips", t = e === "rotate", o = e === "chips", a = oo(), s = { chips: "Chips", rotate: "Items", list: "Rows", pills: "Pills", figures: "Figures", tiles: "Tiles", bars: "Bars" };
    return [
      {
        custom: "section",
        key: "layout",
        title: "Layout",
        open: !0,
        schema: [
          {
            ...f("layout", [
              ["chips", "Chips (default)"],
              ["rotate", "One at a time – they take turns"],
              ["list", "List – icon and text"],
              ["pills", "Pills – equal, in a grid"],
              ["figures", "Figures – name over value"],
              ["tiles", "Tiles – key numbers on their colour"],
              ["bars", "Bars – each a share of the largest"]
            ]),
            label: "Layout"
          },
          ...e === "list" || e === "pills" || e === "figures" || e === "tiles" ? [{ name: "columns", label: "Columns", selector: { number: { min: 1, max: 6, mode: "box" } } }] : [],
          ...e === "figures" ? [{ name: "inline", label: "A row each", helper: "The name left, the value right, a hairline between", selector: { boolean: {} } }] : [],
          ...e === "pills" ? [{ name: "detail", label: "Attribute on the right", helper: "e.g. last_changed – times are shown relative", selector: { text: {} } }] : [],
          ...e === "bars" ? [
            _(
              { name: "sort", label: "The largest first", selector: { boolean: {} } },
              { name: "top", label: "Only the largest", helper: "This many rows; empty: all", selector: { number: { min: 1, max: 20, mode: "box" } } }
            )
          ] : [],
          _(
            ...o || t ? [{ name: "size", label: "Size", helper: "The chips' height – text and icon grow with it", selector: { number: { min: 24, max: 64, mode: "box", unit_of_measurement: "px" } } }] : [],
            ...t ? [{ ...f("align", nt), label: "Alignment" }] : [{ name: "gap", label: "Gap", selector: { number: { min: 0, max: 40, mode: "box", unit_of_measurement: "px" } } }]
          ),
          ...t ? [
            _(
              { name: "rotate", label: "Each stays (s)", helper: "Default 4", selector: { number: { min: 1.5, max: 60, step: 0.5, mode: "box", unit_of_measurement: "s" } } },
              {
                ...f("rotate_direction", [
                  ["up", "Up"],
                  ["left", "Sideways"]
                ]),
                label: "Slides"
              }
            )
          ] : [],
          ...o ? [
            _({ ...f("align", nt), label: "Alignment" }, { name: "wrap", label: "Wrap to more rows", selector: { boolean: {} } }),
            ...i.wrap !== !1 ? [{ name: "pack", label: "Fill the rows", helper: "Chips reordered so each row is as full as it can be", selector: { boolean: {} } }] : []
          ] : []
        ]
      },
      { custom: "section", key: "items", title: s[e] ?? "Chips", open: !0, schema: [{ custom: "list", list: "items" }] },
      ...e === "bars" ? [
        {
          custom: "section",
          key: "other",
          title: "Other",
          secondary: i.other ? i.other.name || "" : "Optional",
          schema: [
            { custom: "hint", text: "A last row: the total less the rows shown – what the rooms don't account for." },
            {
              type: "expandable",
              name: "other",
              title: "Row",
              expanded: !0,
              schema: [
                { name: "entity", label: "Total", selector: { entity: {} } },
                _({ name: "name", label: "Name", selector: { text: {} } }, { name: "icon", label: "Icon", selector: { icon: {} } }),
                _({ name: "unit", label: "Unit", selector: { text: {} } }, { name: "precision", label: "Precision", selector: { number: { min: 0, max: 4, mode: "box" } } }),
                { ...k("color"), label: "Colour" },
                a,
                R("secondary")
              ]
            }
          ]
        }
      ] : [],
      ...e === "figures" ? [
        {
          custom: "section",
          key: "graph",
          title: "History line",
          secondary: i.graph?.entity ? "" : "Optional",
          schema: [
            { custom: "hint", text: "A soft line of one entity's history under the figures." },
            {
              type: "expandable",
              name: "graph",
              title: "Line",
              expanded: !0,
              schema: [
                { name: "entity", selector: { entity: {} } },
                _(
                  { name: "hours", label: "Hours", selector: { number: { min: 1, max: 168, mode: "box", unit_of_measurement: "h" } } },
                  { name: "smoothing", label: "Smoothing", selector: { number: { min: 0, max: 12, mode: "box" } } }
                ),
                k("color")
              ]
            }
          ]
        }
      ] : [],
      ...o || t ? [] : [
        {
          custom: "section",
          key: "ring",
          title: "Ring",
          secondary: i.ring ? i.ring.name || "" : "Optional",
          schema: [
            { custom: "hint", text: "A ring over the items: a share (0–100, or of its maximum), its value and name inside – e.g. how much of the solar power the house used." },
            {
              type: "expandable",
              name: "ring",
              title: "Ring",
              expanded: !0,
              schema: [
                { name: "entities", label: "Entities", selector: { entity: { multiple: !0 } } },
                _(
                  f("aggregate", [
                    ["sum", "Sum"],
                    ["min", "Minimum"],
                    ["max", "Maximum"],
                    ["avg", "Average"],
                    ["diff", "Difference"],
                    ["ratio", "Ratio"],
                    ["rest", "Rest"]
                  ]),
                  { name: "name", label: "Name", selector: { text: {} } }
                ),
                _({ name: "max", label: "Full ring", helper: "The value a full ring stands for (100)", selector: { number: { mode: "box" } } }, { ...k("color"), label: "Colour" }),
                _(
                  { name: "size", label: "Size", selector: { number: { min: 60, max: 240, mode: "box", unit_of_measurement: "px" } } },
                  { name: "lift", label: "Reaches up", helper: "Over what is above it (a heading beside it)", selector: { number: { min: 0, max: 80, mode: "box", unit_of_measurement: "px" } } }
                ),
                a
              ]
            }
          ]
        }
      ],
      {
        custom: "section",
        key: "look",
        title: "Look",
        schema: [
          { ...j, group: "Card" },
          { ...we("glass_tint", "Glass color"), group: "Card" },
          ...t ? [] : [{ ...ve, group: "Buttons" }],
          ...o ? $("Chips", _({ ...f("pill_glass", [["", "Control glass (default)"], ...z]), label: "Chip material" }, { ...k("pill_color"), label: "Chip colour" })) : [],
          ...t ? $("Capsule", _({ ...f("pill_glass", [["", "None (default)"], ...z]), label: "Capsule material" }, { ...k("pill_color"), label: "Capsule colour" })) : [],
          ...e === "tiles" ? $("Tiles", { ...f("tile_glass", [["", "Frosted (default)"], ...z]), label: "Tile material" }) : [],
          ...e === "bars" ? $("Bars", { ...f("bar_glass", [["", "Flat (default)"], ...z]), label: "Track material" }) : [],
          ...e === "pills" ? [
            ...$(
              "Pill",
              _({ ...f("pill_glass", [["", "Control glass (default)"], ...z]), label: "Pill material" }, { ...k("pill_color"), label: "Pill colour" }),
              { name: "pill_height", label: "Pill height", selector: { number: { min: 32, max: 80, mode: "box", unit_of_measurement: "px" } } }
            ),
            ...$(
              "Icon",
              _(
                { ...f("icon_glass", [["", "Control glass (default)"], ...z]), label: "Icon material when off" },
                { ...f("icon_on_glass", [["", "Same as when off"], ...z]), label: "Icon material when on" }
              ),
              { ...k("icon_background"), label: "Icon background" }
            )
          ] : [],
          ...Fe(
            i,
            ...o && i.wrap !== !1 && i.pack ? [{ name: "pack_animation", label: "Chips glide to their place", selector: { boolean: {} } }] : [],
            ...o || t ? [] : [{ name: "animate_count", label: "Numbers count up", helper: "When it shows", selector: { boolean: {} } }],
            ...e === "bars" || i.ring ? [{ name: "animate_bars", label: "Bars and ring grow", selector: { boolean: {} } }] : []
          )
        ]
      },
      { custom: "section", key: "advanced", title: "Advanced", schema: [R("styles")] }
    ];
  },
  lists: [
    {
      name: "items",
      title: "Chips",
      label: (i) => i.text ?? V(i.entity) ?? (i.entities ? i.entities.map(V).join(" + ") : "Chip"),
      create: () => ({ entity: "" }),
      defaults: { hide_unavailable: !0, format: "state" },
      item: (i) => [
        { name: "entity", selector: { entity: {} } },
        { name: "name", label: "Name", helper: "Figures, tiles, bars and pills: over or beside the value", selector: { text: {} } },
        _(
          { name: "icon", selector: { icon: {} } },
          f("format", [
            ["state", "State (default)"],
            ["number", "Number"],
            ["power", "Power W/kW"],
            ["energy", "Energy Wh/kWh"],
            ["data_rate", "Speed kB/s, MB/s"],
            ["duration", "Duration"],
            ["none", "Icon only"]
          ])
        ),
        { name: "text", selector: { text: {} } },
        _(
          { name: "precision", selector: { number: { min: 0, max: 4, mode: "box" } } },
          { name: "unit", selector: { text: {} } }
        ),
        _(k("color"), vi),
        _({ name: "abs", selector: { boolean: {} } }, { name: "hide_unavailable", selector: { boolean: {} } }),
        G("Several entities at once", [
          { name: "entities", selector: { entity: { multiple: !0 } } },
          f("aggregate", [
            ["sum", "Sum"],
            ["min", "Minimum"],
            ["max", "Maximum"],
            ["avg", "Average"]
          ])
        ]),
        G("Pills, figures, tiles and bars", [
          { name: "dropdown", label: "Tap opens the options", helper: "Pills of a select / input_select", selector: { boolean: {} } },
          { name: "max", label: "Full bar", helper: "Bars: the value a full bar stands for (default: the largest of them)", selector: { number: { mode: "box" } } },
          oo(),
          {
            type: "expandable",
            name: "secondary",
            title: "Second value under it",
            schema: [
              { name: "entity", selector: { entity: {} } },
              _({ name: "text", selector: { text: {} } }, { name: "unit", selector: { text: {} } }),
              _({ name: "precision", selector: { number: { min: 0, max: 4, mode: "box" } } }, { name: "scale", label: "Times", helper: "e.g. a price per kWh", selector: { number: { mode: "box", step: 0.01 } } }),
              oo()
            ]
          },
          R("option_names")
        ]),
        G("Actions", re(i)),
        G("Visibility and rules", [R("visible"), R("rules")])
      ]
    }
  ]
}, Jn = {
  credits: [Kn],
  parts: ps,
  defaults: { size: 44, gap: 12, show_location: "away", align: "end", show_battery: !0, show_name: !1, battery_style: "ring" },
  form: [
    _(
      { name: "size", selector: { number: { min: 28, max: 80, mode: "box", unit_of_measurement: "px" } } },
      { name: "gap", selector: { number: { min: 0, max: 40, mode: "box", unit_of_measurement: "px" } } }
    ),
    _(
      f("show_location", [
        ["away", "Only when away"],
        ["always", "Always"],
        ["never", "Never"]
      ]),
      f("align", nt)
    ),
    _({ name: "show_name", selector: { boolean: {} } }, { name: "show_battery", selector: { boolean: {} } }),
    f("battery_style", [
      ["text", "Icon and percent"],
      ["ring", "Ring around the photo"]
    ]),
    G("Advanced", [j, we("glass_tint", "Glass color"), ve, R("styles")])
  ],
  lists: [
    {
      name: "people",
      title: "People",
      label: (i) => i.name ?? V(i.entity) ?? "Osoba",
      create: () => ({ entity: "" }),
      item: (i) => [
        { name: "entity", selector: { entity: { filter: { domain: "person" } } } },
        { name: "name", selector: { text: {} } },
        _(
          { name: "battery", selector: { entity: { filter: { domain: "sensor" } } } },
          { name: "battery_state", selector: { entity: { filter: { domain: "sensor" } } } }
        ),
        { name: "driving", selector: { entity: { filter: { domain: "binary_sensor" } } } },
        R("zone_icons"),
        G("Actions", re(i, ["tap_action", "hold_action"]))
      ]
    }
  ]
}, Xn = ["image-full", "compact"], Zn = ["image-left", "image-right"], So = (i) => [
  { name: "entity", selector: { entity: {} } },
  _({ name: "icon", selector: { icon: {} } }, { name: "icon_active", selector: { icon: {} } }),
  _(k("active_color"), vi),
  { name: "active_states", selector: { text: { multiple: !0 } } },
  { name: "label", selector: { text: {} } },
  _({ name: "badge", selector: { text: {} } }, k("badge_color")),
  R("state_icons"),
  R("active"),
  R("washer"),
  { name: "count", selector: { entity: { multiple: !0 } } },
  R("visible"),
  R("rules"),
  G("Actions", re(i))
], dt = "Icon or photo with buttons", ka = "With a glass bar (name, status, buttons)", xa = [
  { group: dt, value: "stacked", label: "Icon on top", rows: [["p"], ["b"]] },
  { group: dt, value: "image-bottom", label: "Icon below", rows: [["b"], ["p"]] },
  { group: dt, value: "image-right", label: "Icon right", rows: [["b", "p"]] },
  { group: dt, value: "image-left", label: "Icon left", rows: [["p", "b"]] },
  { group: dt, value: "image-background", label: "Photo, buttons below", rows: [["p"], ["p"], ["b"]] },
  { group: ka, value: "image-full", label: "Photo with a bar", rows: [["p", "p"], ["p", "p"], ["n", "b"]] },
  { group: ka, value: "compact", label: "Low strip", rows: [["p", "n", "n", "b"]] }
], Qn = {
  credits: [Un],
  parts: _s,
  defaults: { layout: "stacked", show_icon: !0, image_opacity: 1, image_fade: 50, image_position: "center", status: "auto", ink: "auto" },
  form: (i) => {
    const e = i.layout ?? "stacked", t = Xn.includes(e), o = Zn.includes(e), a = e === "image-background", s = (m, h, u, g, y) => ({
      name: m,
      label: g,
      selector: { number: { min: h, max: u, mode: "box", ...y ? { unit_of_measurement: y } : {} } }
    }), r = e === "compact" ? 2 : t ? 3 : 6, l = (i.entities ?? []).length, d = (i.info ?? []).length, p = i.tap_action?.action;
    return [
      {
        custom: "section",
        key: "room",
        title: "Room",
        open: !0,
        schema: [
          _({ name: "name", selector: { text: {} } }, { name: "icon", selector: { icon: {} } }),
          // the tiles with a bar always show the name; the others only when asked
          ...t ? [] : [_({ name: "show_name", label: "Show the name", selector: { boolean: {} } }, ...i.image && !a ? [] : [{ name: "show_icon", label: "Show the icon", selector: { boolean: {} } }])],
          {
            name: "fill_area",
            label: "Fill in from an area",
            helper: "Takes the area's name, icon and its lights, players, blinds, fans and thermostats as buttons.",
            selector: { area: {} }
          }
        ]
      },
      {
        custom: "section",
        key: "layout",
        title: "Layout",
        secondary: xa.find((m) => m.value === e)?.label,
        open: !0,
        schema: [
          { custom: "tiles", name: "layout", default: "stacked", options: xa },
          ...e === "image-full" ? [
            _(
              { ...f("bar", [
                ["full", "One bar"],
                ["split", "Name and buttons apart"]
              ]), label: "Bar" },
              { ...f("buttons", [
                ["bar", "In the bar"],
                ["top-center", "Top, centred"],
                ["top-end", "Top right"]
              ]), label: "Buttons" }
            ),
            { name: "status_below", label: "Status under the name", selector: { boolean: {} } }
          ] : [],
          ...a ? [
            { ...f("button_align", [
              ["spread", "Over the full width"],
              ["start", "Left"],
              ["center", "Centred"],
              ["end", "Right"]
            ]), label: "Buttons" }
          ] : [],
          ...o ? [_(s("rows", 1, 6, "Rows of buttons"), s("button_gap", 0, 40, "Gap", "px"))] : [],
          ...!t && !o && !a ? [_(s("columns", 1, 6, "Buttons in a row"), s("button_gap", 0, 40, "Gap", "px"))] : []
        ]
      },
      {
        custom: "section",
        key: "buttons",
        title: "Buttons",
        secondary: `${l} · ${c("at most")} ${i.max_entities ?? r}`,
        open: !0,
        schema: [
          { custom: "list", list: "entities" },
          _(s("max_entities", 1, 8, `${c("At most")} (${c("empty")} = ${r})`), s("button_size", 24, 80, "Button size (empty = automatic)", "px")),
          { name: "active_color", label: "Colour when on", helper: "For every button that doesn't set its own.", selector: { ui_color: { include_none: !0 } } },
          ...t ? [{ custom: "hint", text: "Contextual buttons appear left of the others only while they are on – music, a player." }, { custom: "list", list: "contextual" }] : []
        ]
      },
      {
        custom: "section",
        key: "photo",
        title: "Photo",
        secondary: i.image ? String(i.image).split("/").pop().split("?")[0] : "Instead of the icon",
        open: !!i.image,
        schema: [
          { name: "image", label: "Image", helper: "URL (e.g. /local/rooms/kitchen.jpg) or an image. / camera. entity", selector: { text: {} } },
          ...i.image ? [
            {
              name: "image_position",
              label: "Position",
              selector: {
                select: {
                  mode: "dropdown",
                  custom_value: !0,
                  options: [
                    { value: "center", label: "Center" },
                    { value: "top", label: "Top" },
                    { value: "bottom", label: "Bottom" },
                    { value: "left", label: "Left" },
                    { value: "right", label: "Right" }
                  ]
                }
              }
            },
            ...t ? [] : [
              _(
                { name: "image_opacity", label: "Opacity", selector: { number: { min: 0.1, max: 1, step: 0.05, mode: "slider" } } },
                { name: "image_fade", label: "Fade-out", selector: { number: { min: 0, max: 100, step: 5, mode: "slider", unit_of_measurement: "%" } } }
              )
            ],
            {
              name: "image_color",
              label: "In colour",
              // the tiles with a bar are grey while the room is off, the others always in colour
              helper: t ? "Empty = only while something in the room is on." : "Empty = always.",
              selector: {
                select: {
                  mode: "dropdown",
                  options: [
                    { value: "always", label: "Always" },
                    { value: "active", label: "Only while something in the room is on" }
                  ]
                }
              }
            },
            ...i.image_color === "active" || t && i.image_color !== "always" ? [{ name: "image_entities", label: "On means", helper: "Empty = any of the buttons", selector: { entity: { multiple: !0 } } }] : [],
            R("image_on"),
            ...e === "image-bottom" || e === "compact" ? [] : [
              {
                ...f("ink", [
                  ["auto", "Automatic – by the photo"],
                  ["light", "Light"],
                  ["dark", "Dark"]
                ]),
                label: "Text and icon colour",
                helper: t ? "The name, status and icons on the bar over the photo." : "The name and values over the photo."
              }
            ]
          ] : []
        ]
      },
      {
        custom: "section",
        key: "status",
        title: t ? "Status line" : "Values in the corner",
        secondary: d ? `${d} ${c(d === 1 ? "value" : "values")}` : "",
        schema: [
          ...t ? [
            { ...f("status", [
              ["auto", "Values and what is on"],
              ["info", "Values only"],
              ["none", "Nothing"]
            ]), label: "Shows" }
          ] : [{ custom: "hint", text: "Small values in the card's corner, e.g. temperature and humidity." }],
          { custom: "list", list: "info" }
        ]
      },
      { custom: "section", key: "actions", title: "Actions", secondary: p ?? "", schema: re(i, ["tap_action", "hold_action", "double_tap_action"]) },
      {
        custom: "section",
        key: "advanced",
        title: "Advanced",
        schema: [
          // the low strip is all bar: its material is the bar's, below
          ...e === "compact" ? [] : [j, we("glass_tint", "Glass color")],
          ...t ? [
            {
              helper: "Empty = as set on the panel or the dashboard (liquid glass).",
              ...f("bar_glass", [
                ["liquid", "Liquid glass (WebGL)"],
                ["dark-liquid", "Dark liquid glass (WebGL)"],
                ["frosted", "Frosted glass"],
                ["solid", "Smoky, no blur (fastest)"],
                ["none", "None (text on the photo)"]
              ]),
              label: "Bar material"
            },
            we("bar_tint", "Bar color")
          ] : [],
          { ...ve, label: "Button material" },
          we("control_tint", "Button color"),
          R("rules"),
          R("styles")
        ]
      }
    ];
  },
  adjust: (i, e, t) => {
    const o = { ...i }, a = o.fill_area;
    return delete o.fill_area, a && a !== e.fill_area && t ? { ...o, ...er(t, a) } : o;
  },
  lists: [
    {
      name: "entities",
      title: "Entity buttons",
      label: (i) => i.name ?? V(i.entity) ?? "Entity",
      create: () => ({ entity: "" }),
      item: So
    },
    {
      name: "contextual",
      title: "Contextual buttons",
      label: (i) => i.name ?? V(i.entity) ?? "Entity",
      create: () => ({ entity: "" }),
      item: So
    },
    {
      name: "info",
      title: "Values",
      label: (i) => i.name ?? V(i.entity) ?? i.text ?? "Value",
      create: () => ({ entity: "" }),
      item: () => [
        { name: "entity", selector: { entity: {} } },
        _({ name: "icon", selector: { icon: {} } }, { name: "attribute", selector: { text: {} } }),
        _({ name: "unit", selector: { text: {} } }, { name: "precision", selector: { number: { min: 0, max: 4, mode: "box" } } }),
        { name: "text", selector: { text: {} } },
        R("visible")
      ]
    }
  ]
};
function er(i, e) {
  const t = i.areas?.[e], o = {};
  t?.name && (o.name = t.name), t?.icon && (o.icon = t.icon);
  const a = ["light", "media_player", "cover", "fan", "climate"], s = Object.values(i.entities ?? {}).filter((n) => !n.hidden && !n.entity_category && (n.area_id ?? i.devices?.[n.device_id]?.area_id) === e).map((n) => n.entity_id).filter((n) => a.includes(n.split(".")[0]) && i.states[n]).sort((n, r) => a.indexOf(n.split(".")[0]) - a.indexOf(r.split(".")[0]));
  return s.length && (o.entities = s.slice(0, 6).map((n) => ({ entity: n }))), o;
}
const tr = {
  credits: [Fn],
  parts: Qi,
  defaults: {
    variant: "full",
    show_clock: !0,
    show_weather: !0,
    show_condition: !0,
    show_icon: !0,
    show_temperature: !0,
    show_seconds: !1,
    show_date: !1,
    clock_align: "center",
    forecast_type: "hourly",
    forecast_rows: 5,
    show_precipitation: !1,
    animated_icons: !0,
    icon_style: "flat",
    bar_style: "temperature"
  },
  form: (i) => [
    {
      custom: "section",
      key: "weather",
      title: "Weather",
      open: !0,
      schema: [
        { name: "weather", selector: { entity: { filter: { domain: "weather" } } } },
        { name: "temperature_entity", selector: { entity: { filter: { domain: "sensor", device_class: "temperature" } } } },
        {
          ...f("variant", [
            ["full", "Full (clock, weather, forecast)"],
            ["compact", "Compact (icon and temperature)"],
            ["tile", "Tile (big icon, temperature with tonight's low, a caption)"]
          ]),
          label: "Layout"
        },
        ...i.variant === "tile" ? [{ name: "caption", label: "Caption", helper: "Under the temperature – default: Temperature outside", selector: { text: {} } }] : []
      ]
    },
    {
      custom: "section",
      key: "show",
      title: "Show",
      schema: [
        _(
          { name: "show_clock", selector: { boolean: {} } },
          { name: "show_weather", selector: { boolean: {} } },
          { name: "show_icon", selector: { boolean: {} } },
          { name: "show_temperature", selector: { boolean: {} } },
          { name: "show_condition", selector: { boolean: {} } }
        ),
        _(
          f("now_style", [
            ["block", "Big icon and temperature"],
            ["line", "One line"]
          ]),
          f("now_align", nt)
        ),
        { name: "temperature_decimals", selector: { number: { min: 0, max: 2, mode: "box" } } }
      ]
    },
    {
      custom: "section",
      key: "clock",
      title: "Clock",
      secondary: i.show_clock === !1 ? "Hidden" : "",
      schema: [
        f("clock_align", nt),
        _({ name: "show_seconds", selector: { boolean: {} } }, { name: "show_date", selector: { boolean: {} } })
      ]
    },
    {
      custom: "section",
      key: "forecast",
      title: "Forecast",
      schema: [
        _(
          { name: "hourly_forecast", selector: { number: { min: 0, max: 24, mode: "box", unit_of_measurement: "h" } } },
          { name: "daily_forecast", selector: { number: { min: 0, max: 10, mode: "box" } } }
        ),
        f("forecast_style", [
          ["bars", "Rows with temperature bars"],
          ["text", "Plain text"],
          ["columns", "Columns"]
        ]),
        { name: "show_precipitation", selector: { boolean: {} } },
        _({ name: "rain_nowcast", label: "Rain in the next two hours", selector: { boolean: {} } }, { name: "rain_bars", selector: { boolean: {} } })
      ]
    },
    {
      custom: "section",
      key: "details",
      title: "Details",
      secondary: (i.details ?? []).length ? "" : "None",
      schema: [
        {
          name: "details",
          selector: {
            select: {
              multiple: !0,
              options: [
                { value: "humidity", label: "Humidity" },
                { value: "wind_speed", label: "Wind" },
                { value: "pressure", label: "Pressure" },
                { value: "precipitation", label: "Precipitation" },
                { value: "apparent_temperature", label: "Feels like" },
                { value: "uv_index", label: "UV index" },
                { value: "cloud_coverage", label: "Cloud cover" },
                { value: "visibility", label: "Visibility" }
              ]
            }
          }
        },
        { name: "details_columns", selector: { number: { min: 0, max: 4, mode: "box" } } }
      ]
    },
    {
      custom: "section",
      key: "look",
      title: "Look",
      schema: [
        { ...j, group: "Card" },
        ...i.glass === "none" ? [] : [{ ...we("glass_tint", "Glass color"), group: "Card" }],
        ...$(
          "Icon",
          _(
            f("icon_style", [
              ["flat", "Original"],
              ["realistic", "Realistic (experimental)"],
              ["mdi", "MDI icons"]
            ])
          ),
          { name: "animated_icons", selector: { boolean: {} } }
        ),
        ...$(
          "Forecast",
          _(
            {
              ...f("bar_style", [
                ["temperature", "By temperature"],
                ["single", "One colour"]
              ]),
              label: "Temperature bars"
            },
            { ...k("bar_color"), label: "Bar colour" }
          ),
          _({ ...k("track_color"), label: "Track colour" }, { ...k("precip_color"), label: "Precipitation colour" })
        ),
        ...$("Rain", { ...k("rain_color"), label: "Rain bars colour" }),
        ...$(
          "Dividers",
          _({ name: "dividers", selector: { boolean: {} } }, {
            ...f("divider_style", [
              ["line", "Line (default)"],
              ["fade", "Fading out to the ends"]
            ]),
            label: "Divider look"
          }),
          _({ ...k("divider_color"), label: "Divider colour" }, { name: "divider_size", label: "Divider thickness", selector: { number: { min: 1, max: 6, mode: "box", unit_of_measurement: "px" } } })
        )
      ]
    },
    { custom: "section", key: "actions", title: "Actions", schema: re(i, ["tap_action"]) },
    { custom: "section", key: "advanced", title: "Advanced", schema: [R("styles")] }
  ]
}, $a = (i) => {
  const e = i.layout ?? "column";
  return [
    _({ name: "title", label: "Title", selector: { text: {} } }, { name: "icon", label: "Icon", selector: { icon: {} } }),
    ...i.title || i.collapsible ? [{ name: "description", label: "Description", helper: "A short line under the title: what the cards below are for", selector: { text: {} } }] : [],
    _(
      { name: "collapsible", label: "Fold away", helper: "The title a header with an arrow: the cards hidden until it's tapped", selector: { boolean: {} } },
      ...i.collapsible ? [{ name: "open", label: "Open to start", selector: { boolean: {} } }] : []
    ),
    ...i.title ? [{ name: "count", label: "Count", helper: "After the title: how many cards it shows – and how many of them are on", selector: { boolean: {} } }] : [],
    {
      name: "room_group",
      label: "Room filter",
      helper: "A select group, e.g. devices_room: only the cards of the room picked in it (a card's room, else its entity's area) – the panel hidden while none is left. A tabs card of that group without tabs shows the rooms.",
      selector: { text: {} }
    },
    { name: "empty", label: "When empty", helper: "A line in its place while none of its cards shows, e.g. No devices here", selector: { text: {} } },
    _(
      f("layout", [
        ["column", "Column"],
        ["row", "Line"],
        ["grid", "Grid"]
      ]),
      { name: "gap", selector: { number: { min: 0, max: 60, mode: "box", unit_of_measurement: "px" } } }
    ),
    ...e === "grid" ? [
      // own widths / heights set the count themselves: the plain count only without them
      ...ze(i.column_widths).length && ze(i.row_heights).length ? [] : [
        _(
          ...[
            ze(i.column_widths).length ? void 0 : { name: "columns", selector: { number: { min: 1, max: 8, mode: "box" } } },
            ze(i.row_heights).length || i.masonry ? void 0 : { name: "rows", selector: { number: { min: 1, max: 8, mode: "box" } } }
          ].filter(Boolean)
        )
      ],
      // masonry: rows come from the cards' heights – no row settings
      { name: "masonry", selector: { boolean: {} } },
      _(
        ...[
          { name: "column_widths", label: "Column widths", helper: "e.g. 2 1 (shares), 60% 40% or 300px 1 – sets the number of columns; empty = Columns, all the same", selector: { text: {} } },
          i.masonry ? void 0 : { name: "row_heights", label: "Row heights", helper: "as the columns, e.g. 1 2 or 200px 1 – sets the number of rows", selector: { text: {} } }
        ].filter(Boolean)
      ),
      ...i.masonry ? [] : [
        _(
          { name: "row_height", label: "Row height", helper: "every row this tall, e.g. 234px – empty = Rows / Row heights", selector: { text: {} } },
          { name: "scroll", label: "Scroll up and down", helper: "rows that don't fit scroll inside the panel", selector: { boolean: {} } }
        ),
        f("equal_rows", [
          ["", "Automatic (same on tablets, by content on phones)"],
          ["true", "Every card the same height"],
          ["false", "Each row as tall as its cards need"]
        ])
      ],
      ...i.masonry ? [{ name: "masonry_fill", label: "Stretch the cards to the panel's height", helper: "Each column's cards share the room left below them", selector: { boolean: {} } }] : [],
      { name: "min_column_width", selector: { number: { min: 80, max: 800, mode: "box", unit_of_measurement: "px" } } }
    ] : [],
    ...e === "row" ? [
      { name: "wrap", selector: { boolean: {} } },
      _({ name: "scroll", selector: { boolean: {} } }, { name: "item_width", selector: { text: {} } }),
      ...i.scroll ? [
        {
          name: "scroll_bleed",
          label: "Strip past the sides (px)",
          selector: { number: { min: 0, max: 60, mode: "box" } }
        }
      ] : []
    ] : [],
    {
      name: "height",
      label: "Panel height",
      helper: "Empty = as tall as its cards. A swipe strip's cards get this height; in a column or grid the cards share it – e.g. 320px",
      selector: { text: {} }
    },
    ...e === "row" ? [] : [
      {
        name: "pages",
        label: "Pages",
        helper: "As many rows as fit the screen, the rest on the next pages – a tap on the picked room again (or its dots) turns them, a swipe up / down too. Tablets and computers – a phone keeps scrolling.",
        selector: { boolean: {} }
      },
      ...i.pages ? [
        _(
          { name: "pages_avoid_dock", label: "Keep clear of the bottom dock", helper: "No card under the dock", selector: { boolean: {} } },
          { name: "pages_fill", label: "Fill the screen", helper: "Grid: when all fits on one page, its rows grow alike down to the screen's bottom (a bigger screen gets bigger cards)", selector: { boolean: {} } },
          {
            ...f("page_dots", [
              ["", "Dots at the side only without a menu"],
              ["true", "Always dots at the side"],
              ["false", "No dots at the side"]
            ]),
            label: "Page dots"
          }
        ),
        ...(() => {
          const t = /* @__PURE__ */ new Set(), o = (a) => {
            if (!(!a || typeof a != "object")) {
              if (Array.isArray(a)) return a.forEach(o);
              a.condition === "select" && a.id && t.add(String(a.id));
              for (const s of ["and", "or", "not", "conditions"]) o(a[s]);
            }
          };
          for (const a of i.cards ?? []) o(a?.visibility);
          for (const a of i.pages_off ?? []) t.add(a);
          return [
            {
              name: "pages_off",
              label: "Without pages in",
              helper: "These rooms keep scrolling as one long page",
              selector: { select: { multiple: !0, custom_value: !0, mode: "dropdown", options: [...t].map((a) => ({ value: a, label: a })) } }
            }
          ];
        })()
      ] : []
    ],
    _(
      f("align", [
        ["stretch", "Stretch"],
        ["start", "Start"],
        ["center", "Center"],
        ["end", "End"]
      ]),
      f("justify", [
        ["start", "Start"],
        ["center", "Center"],
        ["end", "End"],
        ["space-between", "Space between"],
        ["space-evenly", "Space evenly"]
      ])
    ),
    G("More", [
      _({ name: "title", selector: { text: {} } }, { name: "icon", selector: { icon: {} } }),
      { name: "padding", selector: { text: {} } },
      f("role", [
        ["", "Normal (inside another panel: a tile)"],
        ["panel", "Panel of the look"],
        ["sidebar", "Side column of the look (Apple Home: dark glass)"]
      ]),
      R("styles")
    ])
  ];
}, or = {
  parts: ds,
  // columns: 3 – what a grid without the setting uses, shown in the field
  defaults: { layout: "column", gap: 16, align: "stretch", justify: "start", wrap: !1, columns: 3 },
  // own column widths / row heights: the count follows them
  adjust: (i, e) => {
    const t = { ...i }, o = ze(t.column_widths), a = ze(t.row_heights);
    return t.column_widths !== e.column_widths && o.length && (t.columns = o.length), t.row_heights !== e.row_heights && a.length && (t.rows = a.length), t;
  },
  form: $a,
  cards: [{ name: "cards", title: "Cards in the panel", hint: "Arranged by the panel layout (column, row or grid)." }],
  tabs: [
    { id: "cards", label: "Cards", icon: "mdi:card-multiple-outline", cards: ["cards"] },
    { id: "layout", label: "Layout", icon: "mdi:view-grid-outline", form: (i) => [...$a(i), { custom: "size" }] },
    {
      id: "look",
      label: "Appearance",
      icon: "mdi:palette-outline",
      dayNight: !0,
      sections: [
        { key: "panel-glass", title: "Glass", open: !0, blocks: ["levels"] },
        {
          key: "panel-foreign",
          title: "Cards that are not glass",
          blocks: ["foreign"],
          summary: (i) => {
            const e = Wo(i);
            return e ? `${e} ${c(e === 1 ? "card" : "cards")}` : c("None");
          }
        }
      ]
    }
  ]
}, ki = {
  credits: [Hn, jn],
  previewSwitch: !0,
  looks: !0,
  defaults: {
    glass: "liquid",
    layout: "auto",
    breakpoint: 700,
    gap: 22,
    appearance: "auto",
    time_tint: !0,
    motion: !0,
    animations: !0,
    // shown on the sliders; keys mirror GLASS_DEFAULTS in core/liquid-gl.ts
    liquid: {
      edge_intensity: 0.06,
      rim_intensity: 0.06,
      base_intensity: 0,
      edge_distance: 0.12,
      rim_distance: 0.3,
      base_distance: 0.1,
      corner_boost: 0.03,
      ripple: 0,
      blur: 6,
      tint: 0.3,
      dispersion: 0.45,
      specular: 0.3,
      rim_light: 0.45,
      rim_width: 1.25
    }
  },
  form: [],
  tabs: [
    {
      id: "layout",
      label: "Layout",
      icon: "mdi:view-dashboard-edit-outline",
      sections: [
        {
          key: "device",
          title: "Devices",
          open: !0,
          form: [_(f("layout", fa), { name: "breakpoint", selector: { number: { min: 300, max: 2e3, mode: "box", unit_of_measurement: "px" } } })],
          summary: (i) => `${c(fa.find(([e]) => e === (i.layout ?? "auto"))[1])} · ${c("mobile below")} ${i.breakpoint ?? 700} px`
        },
        {
          key: "screen",
          title: "Screen layout",
          open: !0,
          blocks: ["layout"],
          summary: (i) => c(i.grid?.areas ? "Custom" : ce[i.preset ?? "classic"]?.label ?? i.preset)
        },
        {
          key: "sizes",
          title: "Sizes and spacing",
          form: [
            _({ name: "left_width", selector: { text: {} } }, { name: "gap", selector: { number: { min: 0, max: 60, mode: "box", unit_of_measurement: "px" } } }),
            _(
              { name: "column_widths", label: "Column widths", helper: "Each layout column from the left, e.g. 340px 1 (1 = the rest), 30% 1 or 300px 1 300px – or drag the lines between areas in the preview", selector: { text: {} } },
              { name: "row_heights", label: "Row heights", helper: "Each layout row from the top, e.g. 120px 1 – rows left out keep their own height", selector: { text: {} } }
            ),
            _({ name: "padding", selector: { text: {} } }, { name: "offset", selector: { text: {} } }),
            { name: "dock_space", selector: { number: { min: 0, max: 200, mode: "box", unit_of_measurement: "px" } } }
          ],
          summary: (i) => va(i, ["left_width", "column_widths", "row_heights", "padding", "offset", "dock_space"], { gap: 22 })
        },
        {
          key: "accent",
          title: "Accent colour",
          form: [
            _(
              {
                name: "accent",
                label: "Accent colour",
                helper: "The side dock's open button, a thermostat's mode, the tiles without a colour of their own. A name or any CSS colour (#0f7f86).",
                selector: { select: { custom_value: !0, mode: "dropdown", options: [{ value: "", label: c("None") }, ...Ss.map(([i, e]) => ({ value: i, label: `${c(i[0].toUpperCase() + i.slice(1))} (${e})` }))] } }
              },
              { name: "accent_first", label: "Accent first", helper: "Over the cards' own colours (modes, tiles)", selector: { boolean: {} } }
            )
          ],
          summary: (i) => i.accent ? String(i.accent) : c("None")
        },
        {
          key: "motion",
          title: "Motion",
          form: [
            {
              name: "motion",
              label: "Cards rise into place",
              helper: "When the dashboard opens and when a page changes (a dock or tabs picking another one). Off by itself with the system's reduced motion.",
              selector: { boolean: {} }
            },
            {
              name: "animations",
              label: "Animations",
              helper: "Off: nothing on the dashboard moves – no card's own animation, no sliding pop-up or sidebar. For a weak tablet, or a calmer screen.",
              selector: { boolean: {} }
            }
          ],
          summary: (i) => c(i.animations === !1 ? "Off" : i.motion === !1 ? "No entrance" : "On")
        },
        {
          key: "demo",
          title: "Demo home",
          form: [{ name: "demo", label: "Run on the made-up demo home", helper: "Every card here shows invented devices; switching them changes nothing in your home. Off: the cards use your entities.", selector: { boolean: {} } }],
          summary: (i) => c(i.demo ? "On" : "Off")
        },
        { key: "dock", title: "Bottom bar (dock)", blocks: ["dock"], summary: (i) => c(yi(i) ? "On" : "Off") },
        {
          key: "popups",
          title: "Pop-ups",
          blocks: ["popups"],
          summary: (i) => [i.overlay_source?.dashboard ? `${c("from")} ${i.overlay_source.dashboard}` : c("from this dashboard"), i.responsive?.mobile?.overlay_source ? c("other on mobile") : ""].filter(Boolean).join(" · ")
        }
      ]
    },
    {
      id: "look",
      label: "Appearance",
      icon: "mdi:palette-outline",
      dayNight: !0,
      sections: [
        {
          key: "night",
          title: "Day and night",
          open: !0,
          day: !0,
          form: [_(f("appearance", wa), { name: "time_tint", selector: { boolean: {} } })],
          summary: (i) => c(wa.find(([e]) => e === (i.appearance ?? "auto"))[1])
        },
        { key: "background", title: "Background", open: !0, blocks: ["wallpaper"], summary: (i) => i.wallpaper ? String(i.wallpaper).split("/").pop() : c("HA theme") },
        { key: "glass", title: "Glass", open: !0, blocks: ["looks", "levels"], summary: (i) => c(In[i.look ?? "liquid"] ?? i.look) },
        {
          key: "buttons",
          title: "Round buttons",
          form: [
            _(
              { name: "round_button_size", label: "Round buttons", helper: "Every card's round button one size (px, default 40)", selector: { number: { min: 24, max: 64, step: 1, mode: "box", unit_of_measurement: "px" } } },
              { name: "round_button_primary_size", label: "Play / pause", helper: "The player's main button (px, default 48)", selector: { number: { min: 24, max: 80, step: 1, mode: "box", unit_of_measurement: "px" } } }
            )
          ],
          summary: (i) => `${i.round_button_size ?? 40} / ${i.round_button_primary_size ?? 48} px`
        },
        {
          key: "foreign",
          title: "Cards that are not glass",
          blocks: ["foreign", "popupTheme"],
          summary: (i) => {
            const e = Wo(i);
            return e ? `${e} ${c(e === 1 ? "card" : "cards")}` : c("None");
          }
        },
        {
          key: "advanced",
          title: "For advanced users",
          blocks: ["tuning"],
          form: [R("styles")],
          summary: (i) => va(i, ["styles"], {}, Object.keys(i.liquid ?? {}).length)
        }
      ]
    }
  ],
  tuning: {
    name: "liquid",
    title: "Liquid glass – tuning",
    fields: [
      ["edge_intensity", 0, 0.1, 5e-3],
      ["rim_intensity", 0, 0.2, 5e-3],
      ["base_intensity", 0, 0.05, 5e-3],
      ["edge_distance", 0.05, 0.5, 0.01],
      ["rim_distance", 0.1, 2, 0.05],
      ["base_distance", 0.05, 0.3, 0.01],
      ["corner_boost", 0, 0.1, 5e-3],
      ["ripple", 0, 0.5, 0.01],
      ["blur", 1, 15, 0.5],
      ["tint", 0, 1, 0.05],
      ["dispersion", 0, 0.6, 0.01],
      ["specular", 0, 1.5, 0.05],
      ["rim_light", 0, 1, 0.05],
      ["rim_width", 0.5, 6, 0.25]
    ]
  },
  cards: [
    { name: "header", title: "Header (top left)", hint: "Usually the date and name day." },
    { name: "top", title: "Top bar", hint: "Status chips and people next to the header." },
    { name: "left", title: "Left column", hint: "Clock, weather, calendar…" },
    { name: "main", title: "Main area", hint: "Mostly room cards." },
    {
      name: "overlay",
      grouped: !0,
      title: "Floating items – navigation and pop-ups",
      hint: "Not part of the layout: the bottom navigation bar and pop-ups opened by a button linking to #name. The Tablet / Mobile badge says where an item is used."
    }
  ]
}, ar = {
  parts: is,
  defaults: { hours: 24, smoothing: 1, animations: !0, animate_tabs: !0 },
  form: (i) => [
    {
      custom: "section",
      key: "sensors",
      title: "Sensors",
      secondary: (i.entities ?? []).length ? `${(i.entities ?? []).length}` : "",
      open: !0,
      schema: [{ custom: "hint", text: "A tab each – one shown at a time." }, { custom: "list", list: "entities" }]
    },
    {
      custom: "section",
      key: "graph",
      title: "Graph",
      secondary: `${i.hours ?? 24} h`,
      schema: [
        _({ name: "title", label: "Line under the name", helper: "Default: the sensor's own name", selector: { text: {} } }, { name: "hours", label: "Hours", selector: { number: { min: 1, max: 168, mode: "box", unit_of_measurement: "h" } } }),
        { name: "smoothing", label: "Smoothing", helper: "0 – every step as it was … 12 – very calm", selector: { number: { min: 0, max: 12, mode: "slider" } } }
      ]
    },
    {
      custom: "section",
      key: "look",
      title: "Look",
      schema: [
        { ...j, group: "Card" },
        ...$("Line", { ...k("color"), label: "Line colour", helper: "Default: the dashboard's accent; each sensor can have its own" }),
        ...$("Tabs", _({ ...f("tabs_glass", [["", "Default"], ...z]), label: "Tabs material" }, { ...k("tabs_color"), label: "Tabs colour" })),
        ...Fe(i, ...(i.entities ?? []).length > 1 ? [{ name: "animate_tabs", label: "The knob slides", helper: "To the tab picked", selector: { boolean: {} } }] : [])
      ]
    },
    { custom: "section", key: "advanced", title: "Advanced", schema: [R("styles")] }
  ],
  lists: [
    {
      name: "entities",
      title: "Sensors (a tab each)",
      label: (i) => i.name ?? V(i.entity) ?? "Sensor",
      create: () => ({ entity: "" }),
      item: () => [
        { name: "entity", selector: { entity: { domain: "sensor" } } },
        _({ name: "name", selector: { text: {} } }, { ...k("color"), label: "Line colour" })
      ]
    }
  ]
}, ir = {
  parts: gs,
  defaults: { animations: !0, animate_drag: !0, animate_tabs: !0, controls_in_header: !0 },
  form: (i) => [
    {
      custom: "section",
      key: "schedules",
      title: "Schedules",
      secondary: i.title ?? "",
      open: !0,
      schema: [
        {
          custom: "hint",
          text: "Each schedule is a Home Assistant schedule helper with an automation that sets its thermostats. An administrator creates, edits and deletes them on the card itself: + for a new one, the sliders for the shown one's name and thermostats."
        },
        { name: "title", label: "Title", helper: "Default: Weekly schedule", selector: { text: {} } },
        {
          ...f("orientation", [
            ["", "Horizontal: a row a day, the hours across (default)"],
            ["vertical", "Vertical: a column a day, the hours down (a phone)"]
          ]),
          label: "Week",
          helper: "For the phone alone: responsive.mobile in the card's YAML"
        },
        ...i.orientation === "vertical" ? [
          {
            name: "visible_days",
            label: "Days in view",
            helper: "Fewer than 7: the rest scroll sideways. Default 7",
            selector: {
              number: { min: 1, max: 7, step: 1, mode: "slider" }
            }
          },
          ...Number(i.visible_days ?? 7) < 7 ? [
            {
              name: "peek_day",
              label: "The next day showing",
              helper: "How much of it, % of a day. Default 35",
              selector: {
                number: {
                  min: 0,
                  max: 90,
                  step: 5,
                  unit_of_measurement: "%",
                  mode: "slider"
                }
              }
            }
          ] : []
        ] : [],
        { name: "schedules", label: "Schedule helpers made elsewhere", helper: "Shown too, a tab each – never deleted here", selector: { entity: { domain: "schedule", multiple: !0 } } }
      ]
    },
    {
      custom: "section",
      key: "controls",
      title: "Controls",
      secondary: i.controls_in_header === !1 ? "Over the week" : "In the pop-up's header",
      schema: [
        {
          name: "controls_in_header",
          label: "In the pop-up's header",
          helper: "The schedules' tabs, undo, settings and + go up into the header of a glass pop-up (a pop-up header card) while the schedule is shown. Off – or without a header, or in a Bubble Card pop-up: they stay over the week",
          selector: { boolean: {} }
        }
      ]
    },
    {
      custom: "section",
      key: "modes",
      title: "Modes",
      secondary: (i.modes ?? []).map((e) => e.name ?? "").filter(Boolean).join(" · ") || "Comfort · Eco · Away",
      schema: [
        { custom: "hint", text: "What an hour can be. A new schedule starts with these; each schedule keeps its own temperatures (set in the card's menu). The preset: the devices' own of that name is used when they have one." },
        { custom: "list", list: "modes" }
      ]
    },
    {
      custom: "section",
      key: "look",
      title: "Look",
      schema: [
        { ...j, group: "Card" },
        ...$(
          "Tabs",
          _(
            { ...f("tabs_glass", [["", "Default"], ...z]), label: "Material", helper: "Their material over the week – and in the pop-up's header when they go there (Controls)" },
            { ...k("tabs_color"), label: "Colour" }
          )
        ),
        ...$("Blocks", { ...f("bars_glass", [["", "Default (liquid glass)"], ...z]), label: "Material", helper: "Liquid glass over a glow of the mode's colour; another material: its look, the glow on it" }),
        ...Fe(
          i,
          { name: "animate_drag", label: "Blocks spring and melt", helper: "Dragged edges spring to the half hour and melt into a neighbour of the same mode", selector: { boolean: {} } },
          { name: "animate_tabs", label: "The knob slides", helper: "To the tab picked", selector: { boolean: {} } }
        )
      ]
    },
    { custom: "section", key: "advanced", title: "Advanced", schema: [R("styles")] }
  ],
  lists: [
    {
      name: "modes",
      title: "Modes",
      label: (i) => i.name || i.id || "Mode",
      create: () => ({ id: "", name: "", temperature: 21 }),
      initial: () => As.map((i) => ({ ...i })),
      item: () => [
        _({ name: "name", label: "Name", selector: { text: {} } }, { name: "id", label: "Id", helper: "Kept in the schedule's blocks – don't change it once used", selector: { text: {} } }),
        _(
          { name: "temperature", label: "Temperature", selector: { number: { min: 5, max: 30, step: 0.5, mode: "box", unit_of_measurement: "°" } } },
          { name: "preset", label: "Devices' preset", helper: "e.g. comfort, eco, sleep", selector: { text: {} } }
        ),
        _({ name: "icon", selector: { icon: {} } }, { ...k("color"), label: "Colour" })
      ]
    }
  ]
}, sr = {
  parts: ts,
  defaults: { width: "92%", thickness: 4, opacity: 0.55, margin: 8, line: !0 },
  form: (i) => {
    const e = !!i.secondary && typeof i.secondary == "object";
    return [
      {
        custom: "section",
        key: "heading",
        title: "Heading",
        secondary: [i.name ?? "", typeof i.secondary == "string" ? i.secondary : ""].filter(Boolean).join(" · ") || "Optional",
        open: !0,
        schema: [
          { custom: "hint", text: "A heading in front of the line – a section of a card. Empty: just the line." },
          _({ name: "name", label: "Name", selector: { text: {} } }, { name: "icon", label: "Icon", selector: { icon: {} } }),
          e ? { ...R("secondary"), label: "Second line per period", helper: "day: … · week: … · month: … · year: … – {period} is the one picked" } : { name: "secondary", label: "Second line", helper: "Quieter, under the name. {period}: the period picked on a period bar; {sensor.x}: an entity's state", selector: { text: {} } },
          {
            type: "expandable",
            name: "period",
            title: "Period bar",
            schema: [{ name: "group", label: "Period group", helper: "The period bar whose period {period} names. Empty: the default group", selector: { text: {} } }]
          }
        ]
      },
      {
        custom: "section",
        key: "line",
        title: "Line",
        secondary: i.line === !1 ? c("Off") : `${i.width ?? "92%"} · ${i.thickness ?? 4} px`,
        schema: [
          { name: "line", label: "Line", helper: "Off: only the heading", selector: { boolean: {} } },
          ...i.line === !1 ? [] : [
            _(
              { name: "width", label: "Length", helper: "e.g. 92% or 120px", selector: { text: {} } },
              { name: "thickness", label: "Thickness", selector: { number: { min: 1, max: 12, mode: "box", unit_of_measurement: "px" } } }
            ),
            { name: "opacity", label: "Opacity", selector: { number: { min: 0, max: 1, step: 0.05, mode: "slider" } } }
          ],
          { name: "margin", label: "Space above and below", helper: "On top of the panel's gap", selector: { number: { min: 0, max: 40, mode: "box", unit_of_measurement: "px" } } }
        ]
      },
      { custom: "section", key: "advanced", title: "Advanced", schema: [R("styles")] }
    ];
  }
}, Ge = (i, e = []) => () => [
  { name: "entity", selector: { entity: i ? { domain: i } : {} } },
  _({ name: "name", selector: { text: {} } }, { name: "icon", selector: { icon: {} } }),
  ...e
], Te = (i) => (e) => e.name || V(e.entity) || i, ae = [
  { name: "pills", title: "Values", icon: "mdi:numeric", hint: "A reading in a pill", label: Te("Value"), create: () => ({ entity: "" }), item: Ge() },
  {
    name: "charts",
    title: "Graphs",
    icon: "mdi:chart-line",
    hint: "A sensor's last hours",
    label: Te("Graph"),
    create: () => ({ entity: "", hours: 24 }),
    item: Ge(["sensor"], [
      _({ name: "hours", label: "Hours", selector: { number: { min: 1, max: 168, mode: "box" } } }, { ...k("color"), label: "Colour" }),
      _({ name: "min", label: "Floor", selector: { number: { mode: "box" } } }, { name: "max", label: "Top", selector: { number: { mode: "box" } } })
    ])
  },
  {
    name: "meters",
    title: "Gauges",
    icon: "mdi:gauge",
    hint: "A level that fills up",
    label: Te("Gauge"),
    create: () => ({ entity: "", max: 100 }),
    item: Ge(["sensor"], [{ name: "max", label: "Full at", selector: { number: { mode: "box" } } }])
  },
  { name: "switches", title: "Switches", icon: "mdi:toggle-switch-outline", hint: "On / off", label: Te("Switch"), create: () => ({ entity: "" }), item: Ge(["switch", "input_boolean", "light", "fan"]) },
  {
    name: "buttons",
    title: "Buttons",
    icon: "mdi:gesture-tap-button",
    hint: "Press once – a script, a scene",
    label: Te("Button"),
    create: () => ({ entity: "" }),
    item: () => [
      { name: "entity", helper: "A button, script or scene to press – or an action below", selector: { entity: { domain: ["button", "input_button", "script", "scene", "automation"] } } },
      _({ name: "name", selector: { text: {} } }, { name: "icon", selector: { icon: {} } }),
      { name: "action", label: "Action", selector: { ui_action: {} } },
      _({ name: "close", label: "Then close the sidebar", selector: { boolean: {} } }, { name: "open_sidebar", label: "Open the sidebar", helper: "Its id", selector: { text: {} } })
    ]
  },
  {
    name: "footer",
    title: "Footer",
    icon: "mdi:dock-bottom",
    hint: "Buttons that stay at the bottom",
    label: Te("Button"),
    create: () => ({ entity: "" }),
    item: () => [
      { name: "entity", helper: "A button, script or scene to press – or an action below", selector: { entity: { domain: ["button", "input_button", "script", "scene", "automation"] } } },
      _({ name: "name", selector: { text: {} } }, { name: "icon", selector: { icon: {} } }),
      { name: "action", label: "Action", selector: { ui_action: {} } },
      _({ name: "close", label: "Then close the sidebar", selector: { boolean: {} } }, { name: "open_sidebar", label: "Open the sidebar", helper: "Its id", selector: { text: {} } })
    ]
  },
  { name: "selects", title: "Choices", icon: "mdi:format-list-bulleted", hint: "A mode or program as chips", label: Te("Choice"), create: () => ({ entity: "" }), item: Ge(["select", "input_select"]) },
  { name: "numbers", title: "Numbers", icon: "mdi:plus-minus-variant", hint: "A setting with − / +", label: Te("Number"), create: () => ({ entity: "" }), item: Ge(["number", "input_number"]) }
], he = {
  name: "programs",
  title: "Programs",
  icon: "mdi:format-list-checks",
  hint: "The appliance's programs, their options and start",
  label: (i) => i.name || "Programs",
  create: () => ({ name: "Programs" }),
  item: () => [_({ name: "name", selector: { text: {} } }, { name: "icon", selector: { icon: {} } })]
}, nr = [
  ["coffee", "Coffee machine"],
  ["dishwasher", "Dishwasher"],
  ["washer", "Washer"],
  ["dryer", "Dryer"],
  ["oven", "Oven"],
  ["vacuum", "Vacuum"],
  ["mower", "Mower"],
  ["computer", "Computer"],
  ["purifier", "Air purifier"],
  ["speaker", "Speaker"],
  ["heat_pump", "Heat pump"],
  ["aircon", "Air conditioner"]
], xi = [
  {
    name: "bar_buttons",
    title: "Buttons on the bar",
    label: (i) => i.name ?? V(i.entity) ?? "Entity",
    create: () => ({ entity: "" }),
    // as a room card's buttons – without what only a room has (a washer's run, a count of lights, a label under it)
    item: (i) => So(i).filter((e) => !["washer", "count", "label"].includes(String(e.name)))
  },
  {
    name: "presets",
    title: "Saved positions",
    label: (i) => i.name || String(i.value ?? "") || "Position",
    create: () => ({ name: "", value: 0 }),
    item: () => [
      _({ name: "name", selector: { text: {} } }, { name: "value", label: "Value", helper: "In the device's units (cm, %…)", selector: { number: { mode: "box", step: 0.1 } } }),
      { name: "icon", selector: { icon: {} } }
    ]
  },
  {
    name: "scenes",
    title: "Scenes",
    label: (i) => i.name || V(i.entity) || "Scene",
    create: () => ({ entity: "" }),
    item: () => [
      { name: "entity", selector: { entity: { domain: "scene" } } },
      _({ name: "name", selector: { text: {} } }, { name: "icon", selector: { icon: {} } }),
      { name: "image", label: "Picture", helper: "Instead of the icon: an image URL", selector: { text: {} } }
    ]
  }
], rr = [
  { group: "Tile", value: "large", label: "Picture – a picture and a bar", rows: [["n", "n"], ["p", "p"], ["s", "b"]] },
  { group: "Tile", value: "small", label: "Compact – an icon, the name and its value", rows: [["p", "n", "n"], ["s", "s", "s"]] }
], lr = [
  { group: "Shown as", value: "bar", label: "Bar – a bar of glass, its drawer under it", rows: [["p", "n", "n", "b"]] },
  { group: "Shown as", value: "tile", label: "Tile – its picture and a bar", rows: [["n", "n"], ["p", "p"], ["s", "b"]] }
], $i = ["pills", "charts", "meters", "switches", "buttons", "selects", "numbers"], cr = (i) => {
  const e = String(i.entity ?? "").split(".")[0];
  return (i.size === "large" || i.size !== "small" && !!i.image) && i.show_bar !== !1 && e !== "climate" && e !== "water_heater";
};
function Si(i, e, t = {}) {
  if (i.button !== void 0 && i.button !== "auto" || !cr(i) || !i.entity) return i;
  const o = !!t.panel || !!i.panel || $i.some((a) => (i[a] ?? []).length) || String(i.entity).startsWith("light.");
  return { ...i, button: t.own ?? Cs(i, e?.states[i.entity], { panel: o, machine: t.machine }) };
}
function dr(i) {
  if (i.panel) return { card: i.panel };
  if (i.__sidebar) return { card: i.__sidebar };
  const e = $i.filter((t) => (i[t] ?? []).length);
  return e.length ? { card: { type: "custom:glass-device-panel", ...Object.fromEntries(e.map((t) => [t, i[t]])) } } : String(i.entity ?? "").startsWith("light.") ? { light: { entity: i.entity, scenes: i.scenes } } : {};
}
const pr = {
  sidebar: "Sidebar",
  power: "Power",
  play_pause: "Play / pause",
  run: "Pause / resume",
  clean: "Start / back to the dock",
  open_close: "Open / close",
  slats: "Position / slats",
  dialog: "Device details",
  action: "My own action",
  none: "None"
}, Ao = {
  parts: vs,
  lists: [...xi, ...ae],
  defaults: { size: "auto", ink: "auto", show_toggle: !0, drag_level: !0, show_bar: !0, image_mode: "cutout", bar_style: "full", effect: "auto", progress_style: "bar", tap_opens: "toggle" },
  // the round button shown as the card does it – the one it has, not "automatic"
  normalize: (i, e) => Si(i, e),
  form: (i, e) => {
    const t = String(i.entity ?? "").split(".")[0], o = i.size === "large" || i.size !== "small" && !!i.image, a = o && !!i.image && i.image_mode === "cover", s = t === "sensor" || t === "binary_sensor", n = t === "climate" || t === "water_heater", r = o && i.show_bar !== !1, l = r && !n && i.button !== !1 && i.button !== "none", d = !s && i.show_toggle !== !1, p = !!i.__appliance, m = !!i.__machine, h = !!i.progress || m, u = i.progress_style ?? "bar", g = o && h && u !== "bar", y = (C, L, N = "Default") => ({ ...f(C, [["", N], ...z]), label: L }), w = (C, L, N, M = !1, q) => ({ custom: "section", key: C, title: L, open: M, ...q ? { secondary: q } : {}, schema: N }), v = typeof i.button == "object" && i.button ? i.button.play_pause ? "play_pause" : "action" : i.button === !1 ? "none" : i.button ?? "auto", x = (i.bar_buttons ?? []).length, S = i.image ? String(i.image).split("/").pop().split("?")[0] : "", E = o ? "large" : "small", B = { light: "brightness", media_player: "volume", fan: "speed", cover: "position", number: "its value", input_number: "its value" }[t] ?? "", T = { light: "Brightness", media_player: "Volume", fan: "Speed", cover: "Position", number: "Value", input_number: "Value" }[t] ?? "", P = t === "light" || t === "media_player" || t === "cover", D = !!i.value;
    return [
      // what it is: its entity, its name and icon – as a room card's "Room"
      w(
        "device",
        "Device",
        [
          // an appliance (a kind of its own) is the appliance card's – its Device section comes from there
          ...p ? i.__device : [{ name: "entity", selector: { entity: {} } }],
          _({ name: "name", selector: { text: {} } }, { name: "icon", selector: { icon: {} } }),
          ...p ? i.__slots ?? [] : []
        ],
        !0
      ),
      // how it looks: pictures to pick from (an appliance's bar or tile, a tile's size), then the bar's form – as a room card's "Layout"
      w(
        "layout",
        "Layout",
        [
          ...i.__layout ?? [],
          { custom: "tiles", name: "size", default: E, options: rr },
          ...o && !n ? [
            _(
              { ...f("bar_style", [["full", "One bar"], ["split", "Bar and button apart"]]), label: "Bar" },
              { name: "show_bar", label: "Show the bar", selector: { boolean: {} } }
            )
          ] : [],
          ...s ? [] : [{ name: "show_toggle", label: "On / off switch", helper: "In the top right corner", selector: { boolean: {} } }]
        ],
        !0,
        (p ? `${c(i.view === "tile" ? "Tile" : "Bar")} · ` : "") + c(o ? "Picture" : "Compact")
      ),
      // the bar's buttons: its round one and any of your own – as a room card's "Buttons"
      ...r && !n ? [
        w(
          "buttons",
          "Buttons",
          [
            {
              ...f(
                "button",
                [.../* @__PURE__ */ new Set([...xs(i, i.entity ? e?.states[i.entity] : void 0, m), v])].filter((C) => C !== "auto").map((C) => [C, pr[C] ?? C])
              ),
              label: "Round button",
              helper: "At the bar's end"
            },
            ...v === "action" ? [_({ name: "button_icon", label: "Button icon", selector: { icon: {} } }, {}), { name: "button_action", label: "Button action", selector: { ui_action: {} } }] : [],
            ...i.progress && !m && l ? [{ name: "pause_action", label: "Round button while running", helper: "Default: toggles the pause entity", selector: { ui_action: {} } }] : [],
            { custom: "list", list: "bar_buttons" }
          ],
          !0,
          x ? `${x} + 1` : ""
        )
      ] : [],
      // its picture (or values in its place) – as a room card's "Photo"
      ...i.size === "small" ? [] : [
        w(
          "photo",
          "Photo",
          [
            { name: "image", label: "Picture", helper: "Image URL, e.g. /local/devices/my-device.png – for a cut-out a PNG with a transparent background, the device seen from the front", selector: { text: {} } },
            ...o && i.image ? [
              {
                ...f("image_mode", [
                  ["cutout", "Cut out – the device on the tile's colour, with a shadow"],
                  ["cover", "Full photo – fills the tile, glass over it"]
                ]),
                label: "Picture style"
              },
              ...a ? [{ name: "image_position", label: "Photo focus", helper: "The part of the photo kept visible: center (default), left, 30% 40%…", selector: { text: {} } }] : [],
              ...a ? [] : [{ name: "image_scale", label: "Picture size", helper: "1 = as it fits; 1.2 = a fifth larger", selector: { number: { min: 0.5, max: 2, step: 0.05, mode: "box" } } }],
              {
                ...f("image_color", [
                  ["active", "Coloured when on, grey when off"],
                  ["always", "Always coloured"]
                ]),
                label: "Picture colour"
              }
            ] : [],
            ...i.image ? [] : [
              {
                name: "stats",
                label: "Values instead of the picture",
                helper: o ? "Entities shown big where the picture would be (e.g. two temperatures)" : "Entities shown where the icon would be",
                selector: { entity: { multiple: !0 } }
              }
            ]
          ],
          !!i.image,
          S || "Instead of the icon"
        )
      ],
      // its level (a lamp's brightness, a speaker's volume…): what sets it – the large tile's bar, a drag across the small one
      ...B && !m ? [
        w(
          "level",
          "Level",
          [
            {
              custom: "hint",
              text: (o ? c(r ? D ? "The bar shows another entity – it doesn't set the {0}." : "Drag the bar to set the {0}." : "The bar is hidden – the {0} is set in the sidebar.") : P && i.drag_level !== !1 ? c("Drag across the tile to set the {0}.") : c("Set the {0} in the sidebar.")).replace("{0}", c(B))
            },
            ...!o && P ? [{ name: "drag_level", label: "Drag sets the level", helper: "Off: the tile only switches", selector: { boolean: {} } }] : [],
            ...(r || !o) && !i.progress && !i.__hasValue ? [{ name: "value", label: o ? "The bar shows" : "The corner shows", helper: "Another entity instead", selector: { entity: {} } }] : [],
            ...r && !p && !D ? [{ custom: "list", list: "presets" }] : []
          ],
          !1,
          T
        )
      ] : [],
      // a run it goes through (a dishwasher's, an oven's): a sensor with the percent done – both sizes; an
      // appliance's machine finds its own (its slots, in the Device section)
      ...m || n || p ? [] : [
        w(
          "progress",
          "Progress",
          [
            { name: "progress", label: "Progress (%)", helper: "Percent done", selector: { entity: { domain: ["sensor", "number", "input_number"] } } },
            ...i.progress ? [
              _(
                { name: "remaining", label: "Time left", helper: "Time left or the end time", selector: { entity: {} } },
                { name: "pause_entity", label: "Paused when on", helper: "On while paused", selector: { entity: {} } }
              ),
              ...o ? [{ name: "program", label: "Text under the %", helper: "Default: the device's state", selector: { text: {} } }] : [],
              ...o ? [
                {
                  ...f("progress_style", [
                    ["bar", "In the bar – the picture stays"],
                    ["ring", "A ring in place of the picture"],
                    ["both", "Ring and bar"]
                  ]),
                  label: "Show progress"
                }
              ] : [],
              Co,
              ...Oo(i)
            ] : []
          ],
          !!i.progress,
          i.progress ? "On" : "Optional"
        )
      ],
      // the words under the name, a reading on the bar of a device without a level of its own
      w(
        "status",
        "Status line",
        [
          ...o ? [{ name: "label", label: "Text under the name", selector: { text: {} } }] : [],
          ...o && !i.label ? [{ name: "show_state", label: "State under the name", helper: "When no text is set – e.g. On, Open, Running", selector: { boolean: {} } }] : [],
          ...!B && !i.__hasValue && !(h && u !== "ring") && (r || !o) ? [{ name: "value", label: o ? "The bar shows" : "The corner shows", helper: n ? "Another entity instead of the set temperature" : "Another entity instead of its state", selector: { entity: {} } }] : [],
          ...t === "vacuum" && !m ? [{ name: "battery", label: "Battery", helper: "Only when the device doesn't report its battery itself", selector: { entity: {} } }] : [],
          // the status light of old: a bar button does it now (a problem sensor, lit in its colour)
          ...i.status && !m && !i.__hasValue ? [
            { name: "status", label: "Status light", helper: "A problem or connectivity sensor – a dot with All good / Problem / Offline in the button's place", selector: { entity: {} } },
            { name: "status_icon", label: "Status icon", selector: { icon: {} } }
          ] : []
        ]
      ),
      // its colours and motion
      w("look", "Colours and motion", [
        { ...k("color"), label: "Colour when on", helper: "Default: the dashboard's accent, else by the device type" },
        ...a ? [] : [
          {
            ...f("tile_color", [
              ["active", "Coloured when on, the card's surface when off"],
              ["always", "Always coloured"]
            ]),
            label: "Tile colour"
          }
        ],
        {
          ...f("ink", [
            ["auto", "Automatic – by the colour or the photo"],
            ["light", "Light"],
            ["dark", "Dark"]
          ]),
          label: "Text and icon colour"
        },
        ...o ? [
          {
            ...f("effect", [
              ["auto", "Automatic – by the device type"],
              ["none", "None"],
              ["waves", "Sound waves"],
              ["air", "Air flow"],
              ["steam", "Steam"],
              ["dust", "Dust streaks"],
              ["edge", "Light along the edge"],
              ...t === "cover" ? [["window", "A blind in its window"]] : []
            ]),
            label: "Animation while running"
          },
          ...a && i.effect !== "none" ? [{ name: "effect_position", label: "Animation position", helper: "Where the device stands on the photo: 78% 55%… (default: the middle)", selector: { text: {} } }] : []
        ] : []
      ]),
      // the sidebar from the right: what is in it; it opens by itself (the round button, a small tile's tap)
      w(
        "sidebar",
        "Sidebar",
        [
          ...i.__sidebarHead ?? [{ custom: "hint", text: i.panel ? "Shows a card of your own – change it in the code editor ({})." : "Opens a sidebar with additional information." }],
          ...t === "light" && !p && !i.panel ? [{ custom: "list", list: "scenes" }] : [],
          ...i.panel || t === "light" ? [] : [{ custom: "picks", lists: [...i.programs ? ["programs"] : [], ...ae.map((C) => C.name)], add: "+ Add to the sidebar", sidebar: !0 }],
          ...i.__sidebarTail ?? [],
          { custom: "sidebar", ...dr(i) },
          ...o ? [{ ...f("tap_opens", [["toggle", t === "light" ? "Switches the light" : "Switches it"], ["panel", "Opens the sidebar too"]]), label: "A tap on the tile" }] : [],
          { name: "panel_title", label: "Sidebar title", helper: "Default: the name", selector: { text: {} } }
        ],
        !1,
        "Optional"
      ),
      w("actions", "Actions", re(i)),
      // the parts' materials: in the card's Appearance (each part's group; the card's glass the editor adds)
      ...r ? $("Bar", _({ ...y("bar_glass", "Bar material"), helper: "Default: liquid glass (WebGL)" }, { ...k("bar_color"), label: "Bar colour", helper: "Tints a CSS material" })) : [],
      ...r && (l || n) ? $(
        "Round button",
        _(
          { ...y("button_glass", n ? "− / + buttons material" : "Round button material"), helper: i.bar_style === "split" && !n ? "Default: the bar's" : "Default: a light fill in the bar" },
          { ...k("button_color"), label: "Button colour", helper: "Tints a CSS material" }
        )
      ) : [],
      ...g ? $(
        "Ring",
        _(
          { ...y("ring_glass", "Ring disc material", a ? "Default" : "None"), helper: a ? "Default: the bar's" : "A disc of glass under the ring" },
          { ...k("ring_color"), label: "Ring disc colour", helper: "Tints a CSS material" }
        ),
        { ...k("ring_arc_color"), label: "Ring arc colour", helper: "Default: the dashboard's accent, with a light gradient" }
      ) : [],
      ...!o && !i.stats?.length ? $("Icon", _(y("icon_glass", "Icon disc material", "Default (faint)"), { ...k("icon_color"), label: "Icon disc colour" })) : [],
      ...d ? $("Switch", _({ ...y("toggle_glass", "Switch material"), helper: "Default: liquid glass (WebGL)" }, { ...k("toggle_color"), label: "Switch colour", helper: "Tints a CSS material" })) : []
    ];
  }
}, mr = {
  credits: [Gn],
  parts: Yi,
  defaults: { days: 5, max_events: 6, show_location: !1, show_title: !1, hide_empty: !1, tap_opens: "glass" },
  form: [
    _(
      { name: "days", selector: { number: { min: 1, max: 31, mode: "box" } } },
      { name: "max_events", selector: { number: { min: 1, max: 30, mode: "box" } } }
    ),
    _({ name: "show_location", selector: { boolean: {} } }, { name: "hide_empty", selector: { boolean: {} } }),
    { name: "fit", selector: { boolean: {} } },
    _({ name: "show_title", selector: { boolean: {} } }, { name: "title", selector: { text: {} } }),
    {
      ...f("tap_opens", [
        ["glass", "Glass full calendar – add, edit and drag events"],
        ["ha", "Home Assistant's calendar"]
      ]),
      label: "A tap opens"
    },
    G("Actions and advanced", [{ name: "tap_action", selector: { ui_action: {} } }, j, R("styles")])
  ],
  lists: [
    {
      name: "calendars",
      title: "Calendars",
      label: (i) => i.name ?? V(i.entity) ?? "Calendar",
      create: () => ({ entity: "" }),
      item: () => [{ name: "entity", selector: { entity: { domain: "calendar" } } }, k()]
    }
  ]
}, Sa = [
  ["month", "Month"],
  ["week", "Week"],
  ["day", "Day"],
  ["agenda", "Agenda"]
].map(([i, e]) => ({ value: i, label: e })), hr = {
  parts: Ji,
  defaults: { image: "months", hemisphere: "auto", agenda_days: 30, close: !0, weekends: "tint", views: ["month", "week", "day", "agenda"], phone_views: ["day", "agenda"] },
  form: (i) => [
    {
      custom: "section",
      key: "view",
      title: "What it shows",
      open: !0,
      schema: [
        { custom: "hint", text: "Your calendars in full: a month, a week, a day or the agenda. Without calendars listed below it shows every calendar of Home Assistant. The Calendar card opens it with a tap." },
        {
          ...f("view", [
            ["", "Default (week; a phone: day)"],
            ["month", "Month"],
            ["week", "Week"],
            ["day", "Day"],
            ["agenda", "Agenda"]
          ]),
          label: "Starts with"
        },
        {
          name: "views",
          label: "Views on a tablet / computer",
          helper: "Default all four",
          selector: { select: { multiple: !0, mode: "list", options: Sa } }
        },
        {
          name: "phone_views",
          label: "Views on a phone",
          helper: "Default Day and Agenda – a month doesn't fit a phone",
          selector: { select: { multiple: !0, mode: "list", options: Sa } }
        },
        {
          ...f("weekends", [
            ["tint", "Shaded"],
            ["plain", "Like other days"],
            ["hide", "Hidden – the week and the month without them"]
          ]),
          label: "Weekends"
        },
        { name: "days_off", label: "Days off", helper: "Calendars whose all-day events tint their day instead of showing as events – public holidays, your vacation", selector: { entity: { domain: "calendar", multiple: !0 } } },
        { name: "agenda_days", label: "Agenda: days ahead", selector: { number: { min: 7, max: 120, mode: "box" } } },
        { name: "height", label: "Height on the dashboard", helper: "Default 640px", selector: { text: {} } },
        { name: "close", label: "Close button in a pop-up", helper: "In a Bubble Card pop-up: ✕ closes the pop-up", selector: { boolean: {} } }
      ]
    },
    {
      custom: "section",
      key: "look",
      title: "Look",
      schema: [
        ...$(
          "Background",
          {
            ...f("image", [
              ["months", "A photo for each month"],
              ["glass:hills-day", "One for all: Hills"],
              ["glass:green-hills-day", "One for all: Green hills"],
              ["glass:dunes-day", "One for all: Dunes"],
              ["glass:sea-day", "One for all: Sea"],
              ["glass:pastel-waves-day", "One for all: Pastel waves"],
              ["glass:grey-waves-day", "One for all: Grey waves"],
              ["glass:steel-waves-day", "One for all: Steel waves"],
              ["custom", "One for all: a picture of your own"]
            ]),
            label: "Picture"
          },
          ...i.image === "custom" ? [{ name: "image_url", label: "Your picture", helper: "/local/photo.jpg (a file in config/www) or https://…", selector: { text: {} } }] : [],
          ...i.image === "months" || !i.image ? [
            {
              ...f("hemisphere", [
                ["auto", "By Home Assistant's location"],
                ["north", "Northern"],
                ["south", "Southern"]
              ]),
              label: "Hemisphere",
              helper: "Which photos fit the season: July is summer in the north, winter in the south"
            }
          ] : [],
          {
            type: "expandable",
            name: "images",
            title: "A picture of your own for some months",
            schema: ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"].map((e, t) => ({
              name: String(t + 1),
              label: e,
              selector: { text: {} }
            }))
          }
        ),
        ...$(
          "Header",
          _({ ...f("controls_glass", [["", "Default"], ...z]), label: "Switches' material" }, { ...k("controls_color"), label: "Their colour" }),
          { ...k("picked_color"), label: "The picked one", helper: "Default dark grey (sunk in at night)" }
        ),
        ...$(
          "Calendar",
          _({ ...f("panel_glass", [["", "Default"], ...z]), label: "Material" }, { ...k("panel_color"), label: "Colour" }),
          { ...k("today_color"), label: "Today", helper: "The date's circle and the line at the time now (default red)" }
        ),
        ...$(
          "Detail",
          _({ ...f("sheet_glass", [["", "As the calendar"], ...z]), label: "Material" }, { ...k("sheet_color"), label: "Colour" }),
          { custom: "hint", text: "An event's detail and the form that adds or changes one" }
        )
      ]
    }
  ],
  lists: [
    {
      name: "calendars",
      title: "Calendars",
      label: (i) => i.name ?? V(i.entity) ?? "Calendar",
      create: () => ({ entity: "" }),
      item: () => [{ name: "entity", selector: { entity: { domain: "calendar" } } }, { name: "name", selector: { text: {} } }, k()]
    }
  ]
}, ur = {
  parts: us,
  defaults: {
    zoom: 7,
    frames: 7,
    style: "satellite",
    satellite: !0,
    radar: !0,
    labels: !0,
    marker: !0,
    autoplay: !1,
    show_forecast: !0,
    radar_provider: "rainviewer",
    map_provider: "esri"
  },
  form: (i) => [
    {
      custom: "section",
      key: "map",
      title: "Map",
      open: !0,
      schema: [
        f("style", [
          ["satellite", "Satellite picture (real colours)"],
          ["clouds", "Clouds by density on a dark map"],
          ["rain", "Precipitation only on a dark map"]
        ]),
        _({ name: "zoom", selector: { number: { min: 3, max: 10, mode: "box" } } }, { name: "height", selector: { number: { min: 120, max: 900, mode: "box", unit_of_measurement: "px" } } }),
        { name: "title", selector: { text: {} } },
        _({ name: "satellite", selector: { boolean: {} } }, { name: "radar", selector: { boolean: {} } }),
        _({ name: "labels", selector: { boolean: {} } }, { name: "borders", label: "Country borders", selector: { boolean: {} } }),
        {
          ...f("radar_color", [
            ["2", "Universal blue"],
            ["1", "Original"],
            ["0", "Black and white"],
            ["3", "TITAN"],
            ["4", "The Weather Channel"],
            ["5", "Meteored"],
            ["6", "NEXRAD"],
            ["7", "Rainbow"],
            ["8", "Dark Sky"]
          ]),
          label: "Radar colours (RainViewer)"
        }
      ]
    },
    {
      custom: "section",
      key: "providers",
      title: "Providers",
      schema: [
        { custom: "hint", text: "The satellite is EUMETSAT, the forecast DWD ICON-EU. DWD radar covers Germany and its borders only." },
        _(
          {
            ...f("radar_provider", [
              ["rainviewer", "RainViewer (worldwide)"],
              ["dwd", "DWD (Germany and its borders)"]
            ]),
            label: "Radar provider"
          },
          {
            ...f("map_provider", [
              ["esri", "Esri (grey)"],
              ["carto", "CARTO (clean)"],
              ["osm", "OpenStreetMap (in colour)"]
            ]),
            label: "Map provider"
          }
        )
      ]
    },
    {
      custom: "section",
      key: "animation",
      title: "Animation and forecast",
      schema: [
        _({ name: "frames", selector: { number: { min: 1, max: 13, mode: "box" } } }, { name: "speed", selector: { number: { min: 250, max: 3e3, mode: "box", unit_of_measurement: "ms" } } }),
        _({ name: "autoplay", selector: { boolean: {} } }, { name: "show_forecast", label: "Show the forecast", selector: { boolean: {} } }),
        ...i.show_forecast === !1 ? [] : [{ name: "forecast", label: "Forecast hours", selector: { number: { min: 0, max: 12, mode: "box", unit_of_measurement: "h" } } }],
        { name: "satellite_delay", selector: { number: { min: 0, max: 120, mode: "box", unit_of_measurement: "min" } } }
      ]
    },
    {
      custom: "section",
      key: "place",
      title: "Place",
      schema: [
        { custom: "hint", text: "Empty = home from Home Assistant." },
        _({ name: "latitude", selector: { number: { step: "any", mode: "box" } } }, { name: "longitude", selector: { number: { step: "any", mode: "box" } } }),
        { name: "marker", selector: { boolean: {} } }
      ]
    },
    {
      custom: "section",
      key: "look",
      title: "Look",
      schema: [
        { ...j, group: "Card" },
        ...$("Controls", _({ ...f("controls_glass", [["", "Default"], ...z]), label: "Controls material" }, { ...k("controls_color"), label: "Controls colour" })),
        ...$("Controls", _({ ...f("play_glass", [["", "Default"], ...z]), label: "Play button material" }, { ...k("play_color"), label: "Play button colour" })),
        ...$("Controls", _({ ...f("tab_glass", [["", "Default"], ...z]), label: "Chosen tab material" }, { ...k("tab_color"), label: "Chosen tab colour" })),
        ...$("Timeline", { ...k("timeline_color"), label: "Timeline colour" }),
        ...$("Radar", { name: "radar_opacity", selector: { number: { min: 0.2, max: 1, step: 0.05, mode: "slider" } } }),
        ...$("Home marker", { ...k("marker_color"), label: "Marker colour" })
      ]
    },
    { custom: "section", key: "advanced", title: "Advanced", schema: [R("styles")] }
  ]
}, _r = {
  sidebarSections: ["sensor", "pollutants", "limits"],
  parts: Ui,
  defaults: { image_color: "active", image_fade: !0, edge_fade: !0, name_backdrop: !0, level_style: "dot", layout: "tiles", show_icon: !0, animations: !0, animate_scene: !0, animate_rings: !0 },
  form: (i) => {
    const e = i.layout ?? "tiles", t = e === "tiles", o = t && !i.image && !(i.images ?? []).length;
    return [
      {
        custom: "section",
        key: "sensor",
        title: "Sensor",
        open: !0,
        schema: [
          { name: "entity", selector: { entity: { domain: "sensor" } } },
          {
            ...f("layout", [
              ["tiles", "Picture and tiles"],
              ["bar", "Bar – a room's CO₂"],
              ["radial", "Rings – a ring per pollutant round the index"]
            ]),
            label: "Layout"
          },
          t ? _({ name: "name", label: "Name", selector: { text: {} } }, { name: "title", label: "Heading", helper: "Over the tiles", selector: { text: {} } }) : e === "bar" ? _({ name: "name", label: "Name", selector: { text: {} } }, { name: "icon", label: "Icon", helper: "Default: CO₂ or an air filter", selector: { icon: {} } }) : { name: "name", label: "Name", selector: { text: {} } },
          ...e === "bar" ? [{ name: "show_icon", label: "Show the icon", helper: "Off: a low card – the name, the level and the bar", selector: { boolean: {} } }] : []
        ]
      },
      ...e === "bar" ? [] : [
        {
          custom: "section",
          key: "pollutants",
          title: "Pollutants",
          secondary: (i.pollutants ?? []).length ? "" : "Automatic",
          schema: [{ custom: "hint", text: e === "radial" ? "A ring each. Empty = the other sensors of the same device." : "Empty = the other sensors of the same device." }, { custom: "list", list: "pollutants" }]
        }
      ],
      ...t ? [
        {
          custom: "section",
          key: "images",
          title: "Pictures",
          secondary: i.image || (i.images ?? []).length ? "" : "Animated landscape",
          schema: [
            { custom: "hint", text: "Empty = an animated landscape for each level. One picture for all, or six (good … hazardous) in YAML." },
            { name: "image", selector: { text: {} } },
            R("images"),
            {
              ...f("image_color", [
                ["active", "Grey while the air is fine"],
                ["always", "Always in colour"],
                ["never", "Always grey"]
              ]),
              label: "Picture in colour"
            }
          ]
        }
      ] : [],
      {
        custom: "section",
        key: "limits",
        title: "Levels",
        schema: [
          { custom: "hint", text: "Upper bounds of the first five levels, e.g. 50, 100, 150, 200, 300 (US EPA AQI, the default)." },
          { name: "limits", selector: { text: {} } }
        ]
      },
      {
        custom: "section",
        key: "look",
        title: "Look",
        schema: [
          { ...j, group: "Card" },
          ...t ? [
            ...$("Index tile", _({ ...f("hero_glass", [["", "Default"], ...z]), label: "Index tile material" }, { ...k("hero_color"), label: "Index tile colour" })),
            ...$(
              "Index tile",
              _(
                { name: "image_fade", label: "Picture fading into the tile", selector: { boolean: {} } },
                { name: "edge_fade", label: "Soft edges top, left and right", selector: { boolean: {} } },
                { name: "name_backdrop", label: "Band under the name", selector: { boolean: {} } }
              )
            ),
            ...$("Pollutant tiles", _({ ...f("tiles_glass", [["", "Default"], ...z]), label: "Pollutant tiles material" }, { ...k("tiles_color"), label: "Pollutant tiles colour" }))
          ] : [],
          ...e === "bar" ? $("Bar", _({ ...f("bar_glass", [["", "Default (liquid glass)"], ...z]), label: "Bar material" }, { ...k("bar_color"), label: "Bar colour" })) : [],
          ...e === "radial" ? $("Index number", { ...f("number_glass", [["", "Default (liquid glass)"], ...z]), label: "Big number material" }) : [],
          ...$(
            "Levels",
            ...t ? [
              {
                ...f("level_style", [
                  ["dot", "A coloured dot"],
                  ["tile", "The tile in the level's colour"],
                  ["none", "No colour"]
                ]),
                label: "Level shown as"
              }
            ] : [],
            { custom: "hint", text: 'Own colours of the six levels (good … hazardous), e.g. [green, yellow, orange, red, purple, "#a2324a"].' },
            R("level_colors")
          ),
          ...Fe(
            i,
            ...o ? [{ name: "animate_scene", label: "Moving landscape", helper: "Clouds, birds and haze drift", selector: { boolean: {} } }] : [],
            ...e === "radial" ? [{ name: "animate_rings", label: "Rings grow", helper: "When it shows and as the air changes", selector: { boolean: {} } }] : []
          )
        ]
      },
      { custom: "section", key: "advanced", title: "Advanced", schema: [R("styles")] }
    ];
  },
  lists: [
    {
      name: "pollutants",
      title: "Pollutants (empty = automatic)",
      label: (i) => i.name ?? V(i.entity) ?? "Pollutant",
      create: () => ({ entity: "" }),
      item: () => [
        { name: "entity", selector: { entity: { domain: "sensor" } } },
        { name: "name", selector: { text: {} } },
        { name: "limits", selector: { text: {} } }
      ]
    }
  ]
}, Ai = {
  name: "group",
  label: "Period group (without helpers)",
  helper: "Only for two independent period bars on one screen; the bar and its charts share it. Not used with helpers.",
  selector: { text: {} }
}, gr = _(
  {
    name: "periods",
    selector: { select: { multiple: !0, options: [{ value: "day", label: "Day" }, { value: "week", label: "Week" }, { value: "month", label: "Month" }, { value: "year", label: "Year" }] } }
  },
  Ai
), br = {
  parts: ms,
  defaults: { animations: !0, animate_kind: !0, animate_menu: !0 },
  form: (i) => [
    {
      custom: "section",
      key: "layout",
      title: "Layout",
      secondary: [c(i.segmented ? "Kinds side by side" : "Drop-down"), i.spread ? c("Spread") : i.center ? c("Centred") : "", i.compact ? c("Compact") : ""].filter(Boolean).join(" · "),
      open: !0,
      schema: [
        {
          name: "parts",
          label: "Shows",
          helper: "Empty: all three. E.g. only Now in a pop-up header, ‹ › and the kind in a second bar under it",
          selector: { select: { multiple: !0, options: [{ value: "now", label: "Now" }, { value: "nav", label: "‹ period ›" }, { value: "kind", label: "Day / month / year" }] } }
        },
        _(
          { name: "segmented", label: "Kinds side by side", helper: "Day | Week | Month, the current one lit – no drop-down", selector: { boolean: {} } },
          { name: "compact", label: "Compact", helper: "Smaller controls – on a phone", selector: { boolean: {} } }
        ),
        _(
          { name: "spread", label: "Spread", helper: "Now at the left edge, the kind at the right, ‹ the period › between", selector: { boolean: {} } },
          { name: "center", label: "Centred in the header", helper: "‹ the period › in the middle of the pop-up header it sits in", selector: { boolean: {} } }
        ),
        {
          name: "now_label",
          label: "Now button text",
          helper: "Default: Now",
          selector: { text: {} }
        },
        {
          name: "label_now",
          label: "The date goes back to now",
          helper: "Tap the period between ‹ › to see today (this month…) again – it lights while you look at another. Then the Now button can go.",
          selector: { boolean: {} }
        },
        {
          name: "nav_ends",
          label: "Arrows at the ends",
          helper: "‹ › at the bar's two ends, the period between them – with the date going back to now, under it where you are (This week) or the way back",
          selector: { boolean: {} }
        }
      ]
    },
    {
      custom: "section",
      key: "periods",
      title: "Periods",
      secondary: (i.periods?.length ? i.periods : ["day", "month", "year"]).map((e) => c(e[0].toUpperCase() + e.slice(1))).join(" · "),
      schema: [
        {
          custom: "hint",
          text: `What follows it: a glass-chart with Period on (its graph per day / week / month / year); a status bar's value with "Over a period" → "The period bar's" (how much a meter went up in the period picked); a divider's {period} (Today, This week…). They share the bar's period group – the same name on each, or all empty. Without helpers the bar keeps the period itself (per browser tab); with them automations and templates can follow it too.`
        },
        gr,
        G("Home Assistant helpers", [
          { name: "offset_entity", selector: { entity: { domain: "input_number" } } },
          { name: "select_entity", selector: { entity: { domain: "input_select" } } },
          { name: "label_entity", selector: { entity: {} } },
          { name: "current_entity", selector: { entity: { domain: "input_boolean" } } },
          R("kinds")
        ])
      ]
    },
    {
      custom: "section",
      key: "look",
      title: "Look",
      schema: [
        ...$("Bar", _({ ...f("bar_glass", [["", "Default"], ...z]), label: "Bar material" }, { ...k("bar_color"), label: "Bar colour" })),
        ...$(
          "Buttons",
          { name: "accent", label: "In the accent colour", helper: "Now, ‹ › and the kind in the dock's accent colour, white text", selector: { boolean: {} } },
          _({ ...f("buttons_glass", [["", "Default"], ...z]), label: "Arrows and drop-down material" }, { ...k("buttons_color"), label: "Arrows and drop-down colour" }),
          _({ ...f("now_glass", [["", "Default"], ...z]), label: '"Now" button material' }, { ...k("now_color"), label: '"Now" button colour' })
        ),
        ...Fe(
          i,
          { name: "animate_kind", label: "The lit kind flows over", helper: "Side by side: the light divides into the kind picked", selector: { boolean: {} } },
          { name: "animate_menu", label: "Drop-down pops in", selector: { boolean: {} } }
        )
      ]
    },
    { custom: "section", key: "advanced", title: "Advanced", schema: [R("styles")] }
  ]
}, yr = {
  credits: [qn],
  parts: Zi,
  defaults: { values: !0, gradient: !0, glow: !0, zero_line: !0, column_width: 62, radius: 5 },
  form: [
    { custom: "hint", text: "Shows the chart for the period picked in the period bar. Shared look: what all periods have in common (colours, height, tooltip…), without graph_span and span – they are set here. Day / week / month / year: that period's own data (series, update_interval…), added to the shared look; an empty one shows the shared look as it is." },
    R("card"),
    G("Data per period", [R("day"), R("week"), R("month"), R("year")]),
    {
      custom: "section",
      key: "look",
      title: "Look",
      schema: [
        _(f("look", [["glass", "Glass"], ["apex", "apexcharts as it is"]]), { ...k("color"), label: "Column colour" }),
        _({ name: "height", helper: "px, or fill – as tall as its place in the panel (taller on a bigger screen)", selector: { text: {} } }, { name: "column_width", selector: { number: { min: 10, max: 100, unit_of_measurement: "%", mode: "slider" } } }),
        _({ name: "radius", selector: { number: { min: 0, max: 20, unit_of_measurement: "px", mode: "slider" } } }, { name: "gradient", selector: { boolean: {} } }),
        _({ name: "glow", selector: { boolean: {} } }, { name: "zero_line", selector: { boolean: {} } }),
        _({ name: "values", selector: { boolean: {} } }, { name: "time", selector: { boolean: {} } }),
        { name: "grid", selector: { boolean: {} } }
      ]
    },
    G("Period", [
      { name: "period", selector: { boolean: {} } },
      Ai,
      { name: "offset_entity", selector: { entity: { domain: "input_number" } } },
      { name: "select_entity", selector: { entity: { domain: "input_select" } } },
      R("kinds")
    ])
  ]
}, fr = (i) => {
  const e = Dt(i);
  return e.kind === "pages" || e.kind === "dots" ? i.pages.map((t) => t.name ?? "").join(" · ") : e.kind === "popups" ? e.popups.map((t) => t.name || t.hash).join(" · ") : e.kind === "periods" ? e.periods.map((t) => c(t[0].toUpperCase() + t.slice(1))).join(" · ") : e.kind === "buttons" ? e.buttons.map((t) => t.name).join(" · ") : e.kind === "select" ? e.group : e.kind === "hidden" ? c("Hidden") : c("Off");
}, wr = {
  // the older `dock:` (and pages on their own) as the bottom menu's settings – written so with the next change
  normalize: (i) => {
    const e = i.dock, t = e && typeof e == "object" && Object.keys(e).every((s) => ["group", "periods", "pages"].includes(s));
    if (i.bottom_menu && !t) return i;
    const o = Dt(i), a = { ...i, bottom_menu: i.bottom_menu ?? o.kind };
    return t ? (delete a.dock, o.kind === "periods" && (e.periods?.length && (a.periods = e.periods), e.group && (a.period_group = e.group)), o.kind === "popups" && e.pages?.length && (a.menu_popups = e.pages), a) : o.kind === "off" && !i.bottom_menu ? i : a;
  },
  defaults: { bottom_menu: "off", fit: "width", header: !0, close_button: !0, header_sticky: !0, scrim: "dim", close_outside: !0, gap: 14, align: "stretch", justify: "start" },
  cards: [{ name: "cards", title: "In the pop-up", hint: "Its cards, one under another." }],
  // as a card's sidebar (Glass Studio's): Window, Size, Layout, Behaviour; its levels of glass in Appearance; padding and alignment in Advanced
  form: (i) => [
    {
      custom: "section",
      key: "window",
      title: "Window",
      secondary: [i.name ?? "", i.hash ?? ""].filter(Boolean).join(" · "),
      open: !0,
      schema: [
        { name: "hash", label: "Hash", helper: "A link, a dock's button or navigate to it opens it, e.g. #lights", selector: { text: {} } },
        _({ name: "name", label: "Title", selector: { text: {} } }, { name: "icon", label: "Icon", selector: { icon: {} } }),
        { name: "header", label: "Title bar", helper: "Off: a header card of your own on top instead (a pop-up header – its × closes it)", selector: { boolean: {} } },
        ...i.header === !1 ? [
          {
            name: "header_sticky",
            label: "Header card stays at the top",
            helper: "Its close button always at hand while the cards scroll under it",
            selector: { boolean: {} }
          }
        ] : [_({ name: "close_button", label: "Close button", selector: { boolean: {} } }, { name: "header_sticky", label: "Stays at the top", selector: { boolean: {} } })]
      ]
    },
    {
      custom: "section",
      key: "pages",
      title: "Pages",
      secondary: i.pages?.length ? i.pages.map((e) => e.name ?? "").join(" · ") : "Optional",
      schema: [
        { custom: "hint", text: "Its pages in one window, each with its own cards – the dock at the bottom switches them. In Dashboard Studio, pick the page to edit in the preview's dock." },
        { custom: "list", list: "pages" }
      ]
    },
    {
      custom: "section",
      key: "bottom_menu",
      title: "Bottom menu",
      secondary: fr(i),
      schema: [
        { custom: "hint", text: "While it is open, the dock at the bottom of the dashboard shows these instead of its rooms – within thumb's reach. They come back when it closes." },
        {
          ...f("bottom_menu", [
            ["off", "Nothing of its own (the dock as it is)"],
            ["pages", "Its pages"],
            ["dots", "Its pages as dots on its button"],
            ["periods", "Periods: Day, Week, Month, Year"],
            ["popups", "Other pop-ups (switches between them)"],
            ["buttons", "Buttons of its own (e.g. its cameras)"],
            ["select", "A group's choices (e.g. rooms of panels with a room filter)"],
            ["hidden", "No dock while it is open"]
          ]),
          label: "The dock shows"
        },
        ...(i.bottom_menu === "pages" || i.bottom_menu === "dots") && !i.pages?.length ? [{ custom: "hint", text: "Add its pages under Pages above." }] : [],
        ...i.bottom_menu === "dots" ? [{ custom: "hint", text: "The dock keeps its buttons: a tap on the open one again turns to the next page. On a phone the pages show by name." }] : [],
        ...i.bottom_menu === "periods" ? [
          {
            name: "periods",
            label: "Periods",
            helper: "Empty: Day, Week, Month, Year",
            selector: { select: { multiple: !0, options: ["day", "week", "month", "year"].map((e) => ({ value: e, label: c(e[0].toUpperCase() + e.slice(1)) })) } }
          },
          { name: "period_group", label: "Period group", helper: "The group of its period bar and charts – they follow what the dock picks. Empty: the default group", selector: { text: {} } }
        ] : [],
        ...i.bottom_menu === "popups" ? [{ custom: "hint", text: "The same list in each of them: the dock opens the other one and lights the open one (e.g. Heating · Schedule · Air)." }, { custom: "list", list: "menu_popups" }] : [],
        ...i.bottom_menu === "select" ? [
          {
            name: "menu_group",
            label: "Group",
            helper: "The select group whose choices its cards offer – the rooms of panels with that room filter, e.g. devices_room",
            selector: { text: {} }
          }
        ] : [],
        ...i.bottom_menu === "buttons" ? [
          {
            ...R("menu_buttons"),
            label: "Buttons",
            helper: "Each with its name, tap_action and active (the condition it is lit by) – e.g. a camera to show: its input_boolean on"
          }
        ] : []
      ]
    },
    {
      custom: "section",
      key: "size",
      title: "Size",
      secondary: i.fit === "dashboard" ? c("Over the dashboard (beside its docks)") : i.fit === "screen" ? c("The whole screen (over the docks too)") : `${i.width ?? 540}${/^\d+$/.test(String(i.width ?? 540)) ? " px" : ""}`,
      schema: [
        {
          ...f("fit", [
            ["width", "Its width, from the top"],
            ["dashboard", "Over the dashboard (beside its docks)"],
            ["screen", "The whole screen (over the docks too)"]
          ]),
          label: "Size"
        },
        ...i.fit === "dashboard" || i.fit === "screen" ? [] : [
          _(
            { name: "width", label: "Width", helper: "On a tablet or computer (540px); a phone's whole width", selector: { text: {} } },
            { name: "top", label: "From the top", helper: "Its distance from the screen's top (0)", selector: { text: {} } }
          )
        ]
      ]
    },
    {
      custom: "section",
      key: "layout",
      title: "Layout",
      secondary: `${c("One column")} · ${i.gap ?? 14} px`,
      schema: [{ custom: "hint", text: "A column: one card under another." }, { name: "gap", label: "Gap", selector: { number: { min: 0, max: 60, mode: "box", unit_of_measurement: "px" } } }]
    },
    {
      custom: "section",
      key: "behaviour",
      title: "Behaviour",
      secondary: [c(i.scrim === "none" ? "The page stays usable" : i.scrim === "blur" ? "Blurs the page" : "Dims the page"), i.auto_close ? `${c("closes after")} ${i.auto_close} s` : ""].filter(Boolean).join(" · "),
      schema: [
        {
          ...f("scrim", [
            ["dim", "The page dimmed"],
            ["blur", "The page blurred"],
            ["none", "Nothing – the page stays usable"]
          ]),
          label: "Behind it"
        },
        { name: "close_outside", label: "A tap beside it closes it", selector: { boolean: {} } },
        { name: "auto_close", label: "Closes by itself after", helper: "Seconds untouched – e.g. on a wall tablet; empty: never", selector: { number: { min: 0, max: 3600, mode: "box", unit_of_measurement: "s" } } }
      ]
    },
    {
      custom: "section",
      key: "look",
      title: "Look",
      schema: [
        ...$(
          "The window",
          { ...j, helper: "Empty: its own dark glass at night, light by day" },
          we("glass_tint", "Glass color"),
          ...i.glass ? [] : [
            { name: "background_opacity", label: "Glass color strength", helper: "0 %: only the page behind it, blurred. Empty: 80 % by day, 74 % by night", selector: { number: { min: 0, max: 100, mode: "slider", unit_of_measurement: "%" } } },
            { name: "background_blur", label: "Blur behind", helper: "Empty: 30 px", selector: { number: { min: 0, max: 100, mode: "slider", unit_of_measurement: "px" } } }
          ]
        ),
        ...$("Cards and groups", { ...j, name: "tile_glass", helper: "The cards in it. Empty: each card as it is" }, we("tile_tint", "Glass color")),
        ...$("Cards and groups", { ...j, name: "control_glass", label: "Controls material", helper: "The buttons and bars in its cards. Empty: each card's own" }),
        ...$("Cards and groups", {
          ...f("card_radius", [
            ["", "Each card's own"],
            ["concentric", "Concentric with the window"],
            ...[12, 16, 20, 24, 28, 34].map((e) => [String(e), `${e} px`])
          ]),
          label: "Cards' corners",
          helper: "Concentric: the window's corners less the room around the cards"
        }),
        ...$("Buttons and chips", { ...ve, helper: "Buttons, choices, values, switches and − / + of its cards. Empty: as they are" }, we("control_tint", "Glass color"))
      ]
    },
    {
      custom: "section",
      key: "advanced",
      title: "Advanced",
      schema: [
        { custom: "hint", text: "How its cards sit in the column: the space around them, their width and where they gather." },
        { name: "padding", label: "Padding", helper: "e.g. 0 4px", selector: { text: {} } },
        _(
          {
            ...f("align", [
              ["stretch", "Stretch"],
              ["start", "Start"],
              ["center", "Center"],
              ["end", "End"]
            ]),
            label: "Align"
          },
          {
            ...f("justify", [
              ["start", "Start"],
              ["center", "Center"],
              ["end", "End"],
              ["space-between", "Space between"],
              ["space-evenly", "Space evenly"]
            ]),
            label: "Justify"
          }
        ),
        { name: "radius", label: "Corners", helper: "px; empty: the dashboard's panel's (over the dashboard), else 30", selector: { number: { min: 0, max: 60, mode: "box", unit_of_measurement: "px" } } },
        R("styles")
      ]
    }
  ],
  lists: [
    {
      name: "menu_popups",
      title: "Pop-ups in the menu",
      label: (i, e) => i.name || i.hash || `${e + 1}`,
      create: () => ({ name: "", hash: "#" }),
      item: () => [_({ name: "name", label: "Name", selector: { text: {} } }, { name: "hash", label: "Hash", helper: "The pop-up's, e.g. #air", selector: { text: {} } })]
    },
    {
      name: "pages",
      title: "Pages",
      label: (i, e) => i.name || `${e + 1}`,
      create: () => ({ name: "Page", cards: [] }),
      item: () => [
        { name: "name", label: "Name", selector: { text: {} } },
        _(
          { name: "hash", label: "Hash", helper: "Opens the pop-up on this page; the first: the pop-up's own", selector: { text: {} } },
          { name: "auto_close", label: "Closes by itself after", helper: "Seconds; 0: stays open", selector: { number: { min: 0, max: 3600, mode: "box", unit_of_measurement: "s" } } }
        )
      ]
    }
  ]
}, vr = {
  parts: hs,
  defaults: { close: !0, dock: !0 },
  form: (i) => [
    {
      custom: "section",
      key: "header",
      title: "Header",
      open: !0,
      schema: [
        _({ name: "name", selector: { text: {} } }, { name: "icon", selector: { icon: {} } }),
        { name: "close", label: "Close button", selector: { boolean: {} } },
        {
          ...f("icon_place", [
            ["", "Default: apart beside a phone's dock, else with the rest"],
            ["none", "None"],
            [
              "apart",
              "Apart: a round of its own, like the close button (the name not shown)"
            ],
            [
              "inline",
              "With the rest: in the bar before the name (beside a phone's dock: in its glass)"
            ]
          ]),
          label: "The pop-up's icon"
        },
        {
          name: "dock",
          label: "Phone: the pop-up's menu in the header",
          helper: "Its dock menu (periods, pages) becomes the header's row, what the header holds a row under it; no dock over the pop-up",
          selector: { boolean: {} }
        },
        {
          name: "search",
          label: "Search field",
          helper: "What's typed searches the library of a media player card in the same pop-up",
          selector: { boolean: {} }
        },
        ...i.search ? [{ name: "search_placeholder", label: "Search field text", selector: { text: {} } }] : [],
        { name: "title_width", label: "Where the cards start", helper: "e.g. 352px or 30cqw – in line with the content under a side panel", selector: { text: {} } }
      ]
    },
    {
      custom: "section",
      key: "buttons",
      title: "Buttons",
      open: !0,
      schema: [{ custom: "hint", text: "Dark pill buttons in the header, e.g. Vacuum everywhere." }, { custom: "list", list: "buttons" }]
    },
    {
      custom: "section",
      key: "look",
      title: "Look",
      schema: [
        ...$("Bar", _({ ...f("bar_glass", [["", "Default"], ...z]), label: "Background material" }, { ...k("bar_color"), label: "Bar colour" })),
        ...$(
          "Icon",
          _({
            ...f("icon_glass", [["", "Default"], ...z]),
            label: "Icon material",
            helper: "Default: in the bar liquid glass; apart the bar's material"
          }, { ...k("icon_background"), label: "Icon background" })
        ),
        ...$(
          "Bar",
          _(
            {
              ...f("menu_glass", [
                ["", "Default (dark, as the drop-downs)"],
                ...z
              ]),
              label: "Phone menu: chosen item material"
            },
            {
              ...k("menu_color"),
              label: "Phone menu: chosen item colour"
            }
          )
        ),
        ...$("Buttons", _({ ...f("buttons_glass", [["", "Default"], ...z]), label: "Chosen buttons material" }, { ...k("buttons_color"), label: "Chosen buttons colour" })),
        // "not chosen": only buttons with an `active` condition are ever chosen or not
        ...(i.buttons ?? []).some((e) => e?.active !== void 0) ? $("Buttons", _({ ...f("off_glass", [["", "Default"], ...z]), label: "Not chosen buttons material" }, { ...k("off_color"), label: "Not chosen buttons colour" })) : [],
        ...$("Close button", _({ ...f("close_glass", [["", "Default"], ...z]), label: "Close button material" }, { ...k("close_color"), label: "Close button colour" }))
      ]
    },
    { custom: "section", key: "advanced", title: "Advanced", schema: [R("styles")] }
  ],
  lists: [
    {
      name: "buttons",
      title: "Buttons",
      label: (i) => i.name ?? i.icon ?? "Button",
      create: () => ({ name: "", icon: "mdi:gesture-tap" }),
      defaults: { align: "end" },
      item: (i) => [
        _({ name: "name", selector: { text: {} } }, { name: "icon", selector: { icon: {} } }),
        _(
          {
            ...f("align", [
              ["end", "Right"],
              ["start", "Left, after the name"]
            ]),
            label: "Place"
          },
          { name: "confirm", label: "Ask first", helper: "The button turns into ✕ and ✓ for a few seconds", selector: { boolean: {} } }
        ),
        ...re(i, ["tap_action"]),
        G("Shown as chosen while", [{ custom: "hint", text: 'A condition, e.g. { entity: input_boolean.camera_1, state: "on" } – dark while it holds.' }, R("active")])
      ]
    }
  ],
  cards: [{ name: "cards", title: "Cards in the header", hint: "Between the name and the close button, e.g. a period bar." }]
}, Co = { name: "progress_overlay", label: "Progress over the card", helper: "While it runs, a light gradient over the whole card shows how far it got", selector: { boolean: {} } }, Oo = (i, e = !0) => [
  {
    // a run's progress and time left only for what goes through one (their sensors: Progress, Time left)
    ...f("primary", [
      ["auto", "Automatic"],
      ...e || i.primary === "progress" ? [["progress", "Progress (%)"]] : [],
      ...e || i.primary === "remaining" ? [["remaining", "Time left"]] : [],
      ["state", "State"],
      ["entity", "An entity"]
    ]),
    label: "Main reading",
    helper: "Shown first – in the corner, on the bar or under the name"
  },
  ...i.primary === "entity" ? [{ name: "primary_entity", label: "Main reading entity", helper: "Any reading: its power, its battery, its temperature", selector: { entity: {} } }] : []
], kr = {
  // the tile view shows the tile's own defaults (its bar on, its button automatic…)
  defaults: { ...Ao.defaults, active_color: "orange", fill_style: "fade", fill_strength: 34, tap_opens: "panel" },
  lists: [...ae, he, ...xi],
  // what the card works out shown as set: its kind, and the entity a machine of old was named by (la_marzocco /
  // home_connect – they stay in the docs, not in the form)
  normalize: (i, e) => {
    const t = { ...i };
    if (i.la_marzocco || i.home_connect) {
      const r = Qe(e, i);
      r?.entity && (t.entity = i.entity ?? r.entity, t.kind = i.kind ?? (i.la_marzocco || /coffee/.test(r.icon ?? "") ? "coffee" : "dishwasher"), delete t.la_marzocco, delete t.home_connect);
    }
    const o = String(t.entity ?? "");
    if (t.kind || (t.kind = o.startsWith("lawn_mower.") ? "mower" : o.startsWith("vacuum.") ? "vacuum" : ft(e, t).la_marzocco ? "coffee" : ft(e, t).home_connect ? "dishwasher" : t.kind), !t.panel && t.sidebar !== "lists" && (_o[t.kind] || ft(e, t).home_connect) && Object.assign(t, go(e, t), { sidebar: "lists" }), t.view !== "tile") return t;
    const a = Qe(e, t), s = !!a && Object.keys(a.panel).some((r) => r !== "type"), n = Si({ size: "large", ...t }, e, { panel: s, machine: !!a && !a.plain, own: a?.plain ? a.tile?.button : void 0 }).button;
    return n === void 0 ? t : { ...t, button: n };
  },
  form: (i, e) => {
    const t = String(i.entity ?? ""), o = i.kind ?? (t.startsWith("lawn_mower.") ? "mower" : t.startsWith("vacuum.") ? "vacuum" : "washer"), a = (H, X, Z = "sensor") => ({ name: H, label: X, selector: { entity: { domain: Z } } }), s = (H, X, Z, ee) => ({ name: H, label: X, helper: Z, selector: { entity: { multiple: !0, ...ee ? { domain: ee } : {} } } }), n = e ? ft(e, i) : { la_marzocco: i.la_marzocco, home_connect: i.home_connect }, r = !!n.la_marzocco || !!n.home_connect, l = !r && ["coffee", "dishwasher", "dryer", "oven", "computer", "purifier", "speaker", "heat_pump", "aircon"].includes(o), d = ["computer", "purifier", "speaker", "heat_pump", "aircon"].includes(o), p = (H, X, Z) => ({ name: H, label: X, helper: Z, selector: { ui_action: {} } }), m = {
      ...f("kind", [
        ["", "From the entity"],
        ["coffee", "Coffee machine"],
        ["dishwasher", "Dishwasher"],
        ["washer", "Washer"],
        ["dryer", "Dryer"],
        ["oven", "Oven"],
        ["vacuum", "Vacuum"],
        ["mower", "Mower"],
        ["computer", "Computer"],
        ["purifier", "Air purifier"],
        ["speaker", "Speaker"],
        ["heat_pump", "Heat pump"],
        ["aircon", "Air conditioner"]
      ]),
      label: "Appliance",
      helper: "Lays out its sidebar from a template: the device's entities that fit are filled in"
    }, h = i.kind ?? "", u = { custom: "tiles", name: "view", default: "bar", options: lr }, g = [
      m,
      ...h === "coffee" ? [{ name: "shot_time", label: "Shot target (s)", helper: "The ring full at this many seconds (default 30)", selector: { number: { min: 10, max: 90, mode: "box" } } }] : []
    ], y = { coffee: "Power", dishwasher: "Status", dryer: "Status", oven: "Status", washer: "Status", computer: "Power", mower: "Mower", vacuum: "Vacuum", purifier: "Air purifier", speaker: "Speaker", heat_pump: "Heating (climate)", aircon: "Air conditioner" }, w = [
      { name: "entity", ...y[o] ? { label: y[o] } : {}, selector: { entity: {} } },
      ...r ? [{ custom: "hint", text: "Its other entities are found from this one." }] : []
    ], v = {
      coffee: [
        { custom: "hint", text: "Fill in what your machine has – a slot left empty isn't shown." },
        _(a("brewing", "Brewing", ["binary_sensor", "switch"]), a("shot", "Shot timer")),
        _(a("temperature", "Boiler temperature"), a("target", "Target temperature", ["number", "input_number", "sensor"])),
        a("ready_at", "Ready at"),
        s("alerts", "Alerts", "Water tank, beans, drip tray: on while it wants a hand – the first one stops it", "binary_sensor"),
        { ...a("program", "Drink", ["select", "input_select", "sensor"]) },
        s("counters", "Counters", "How many it made", "sensor")
      ],
      dishwasher: [
        { custom: "hint", text: "Fill in what your machine has – a slot left empty isn't shown." },
        _(a("progress", "Progress"), a("remaining", "Time left")),
        _(a("completion", "Ends at"), a("program", "Program", ["sensor", "select"])),
        _(a("door", "Door", ["binary_sensor", "sensor"]), a("power", "Power", ["switch", "binary_sensor", "sensor"])),
        s("alerts", "Alerts", "Rinse aid, salt, a fault: on while it wants a hand", "binary_sensor")
      ],
      computer: [
        { custom: "hint", text: "Its health and one reading on the bar; graphs and more in its sidebar." },
        _(a("status", "Health", ["sensor", "binary_sensor"]), a("value", "Reading")),
        s("alerts", "Alerts", "Overheating, disk full, a fault: on while it wants a hand", "binary_sensor")
      ]
    };
    v.dryer = v.dishwasher, v.oven = v.dishwasher, v.washer = [
      { custom: "hint", text: "Empty slots aren't shown. Without progress it's worked out from the end time." },
      _(a("progress", "Progress"), a("remaining", "Time left")),
      _(a("completion", "Ends at"), a("machine", "Machine state")),
      _(a("power", "Power", ["switch", "binary_sensor", "sensor"]), a("door", "Door", ["binary_sensor", "sensor"])),
      s("alerts", "Alerts", "Detergent, a fault: on while it wants a hand", "binary_sensor")
    ], v.purifier = [
      { custom: "hint", text: "Its modes and speed come from the fan itself; fill in what it measures." },
      _(a("air_quality", "Air quality"), a("filter", "Filter life")),
      a("value", "Reading"),
      s("alerts", "Alerts", "Filter to change, a fault: on while it wants a hand", "binary_sensor")
    ], v.speaker = [s("alerts", "Alerts", "A fault, offline: on while it wants a hand", "binary_sensor")], v.heat_pump = [
      { custom: "hint", text: "The heat pump's other entities (outside, water, hot water, its modes) are found from its device." },
      s("alerts", "Alerts", "Defrosting, a fault: on while it wants a hand", "binary_sensor")
    ], v.aircon = [
      { custom: "hint", text: "Its modes, fan, swing and target come from the climate; its integration's switches are found from its device." },
      s("alerts", "Alerts", "Filter to clean, a fault: on while it wants a hand", "binary_sensor")
    ];
    const x = o === "mower" || o === "vacuum", S = {
      custom: "section",
      key: "controls",
      title: "Controls",
      secondary: "Optional",
      schema: o === "vacuum" ? [p("start", "Start", "Instead of vacuum.start (e.g. a script)")] : [
        _(p("pause", "Pause", "Instead of lawn_mower.pause"), p("resume", "Resume", "Instead of lawn_mower.start_mowing")),
        p("stop", "End the job", "Instead of mammotion.cancel_job"),
        { custom: "hint", text: "Nudge buttons: shown while it stands paused out on the lawn; held, they keep pressing." },
        {
          type: "grid",
          name: "nudge",
          schema: [
            { name: "up", label: "Forward", selector: { entity: { domain: "button" } } },
            { name: "down", label: "Back", selector: { entity: { domain: "button" } } },
            { name: "left", label: "Left", selector: { entity: { domain: "button" } } },
            { name: "right", label: "Right", selector: { entity: { domain: "button" } } }
          ]
        }
      ]
    }, E = [
      _(a("battery", "Battery"), a("progress", "Progress")),
      _(a("charging", "Charging", ["binary_sensor", "sensor"]), a("remaining", "Time left")),
      s("alerts", "Alerts", o === "mower" ? "Stuck, lifted, rain: on while it wants a hand" : "Bin full, brush stuck: on while it wants a hand", "binary_sensor")
    ], B = e ? Qe(e, i) : void 0, T = i.panel ?? (B ? uo(B, i) : void 0), P = nr.find(([H]) => H === o)?.[1] ?? "", D = i.sidebar === "lists" && !i.panel, C = D ? [{ custom: "hint", text: c("{0}: its sidebar from a template – what the device has is filled in. A row marked “not found”: pick its entity, or delete it.").replace("{0}", c(P || "Appliance")) }] : [{ custom: "hint", text: "Opens a sidebar with additional information." }], L = D ? [{ custom: "action", sidebar: !0, icon: "mdi:auto-fix", text: "Fill in again from the device", run: (H, X) => Ua(X, H) }] : [], N = {
      custom: "section",
      key: "sidebar",
      title: "Sidebar",
      secondary: "Optional",
      schema: [
        ...C,
        { custom: "picks", lists: [...i.programs ? ["programs"] : [], ...ae.map((H) => H.name)], add: "+ Add to the sidebar", sidebar: !0 },
        ...L,
        { custom: "sidebar", card: T }
      ]
    }, M = n.home_connect ? [
      { custom: "hint", text: "Found automatically – fill in to use your own sensor." },
      _(a("progress", "Progress"), a("remaining", "Time left")),
      _(a("completion", "Ends at"), a("door", "Door", ["binary_sensor", "sensor"]))
    ] : [], q = [...E, ...o === "vacuum" && i.view !== "tile" ? [R("room_names")] : []], U = r ? M : o === "washer" ? v.washer : x ? q : l ? v[o] : [], W = ["dishwasher", "dryer", "oven", "washer", "vacuum", "mower"].includes(o) || !!n.home_connect;
    if (i.view === "tile") {
      const H = Ao.form({
        ...i,
        __sidebar: T,
        __sidebarHead: i.panel ? void 0 : C,
        __sidebarTail: L,
        __appliance: !0,
        __machine: r || l && !d || x || o === "washer",
        __machineOwn: l || r || x,
        __device: [...g, ...w],
        __slots: U,
        // its reading is a slot of its own (a computer's, a purifier's): not again in the tile's Status line
        __hasValue: o === "computer" || o === "purifier",
        __layout: [u, ...Oo(i, W), ...W ? [Co] : []]
      }, e), X = H.map((ee) => ee.key), Z = (X.includes("buttons") ? X.indexOf("buttons") : X.indexOf("layout")) + 1;
      return x ? [...H.slice(0, Z), S, ...H.slice(Z)] : H;
    }
    return [
      {
        custom: "section",
        key: "appliance",
        title: "Device",
        open: !0,
        schema: [
          ...g,
          ...w,
          _({ name: "name", selector: { text: {} } }, { name: "icon", selector: { icon: {} } }),
          ...U
        ]
      },
      {
        custom: "section",
        key: "layout",
        title: "Layout",
        secondary: "Bar",
        open: !0,
        schema: [
          u,
          ...Oo(i, W),
          ...W ? [Co] : []
        ]
      },
      ...l || r ? [N] : [],
      ...x ? [S] : [],
      {
        custom: "section",
        key: "picking",
        title: "Picking",
        secondary: i.select_group ? "" : "Optional",
        schema: [
          { custom: "hint", text: 'A tap on the bar picks its id in the group: cards in a panel show for it with the visibility condition "Picked in a group".' },
          _({ name: "select_group", label: "Group", selector: { text: {} } }, { name: "select", label: "Id", selector: { text: {} } }),
          { name: "picked_first", label: "Picked at first", selector: { boolean: {} } }
        ]
      },
      {
        custom: "section",
        key: "actions",
        title: "Actions",
        schema: [{ name: "hold_action", selector: { ui_action: {} } }]
      },
      {
        custom: "section",
        key: "look",
        title: "Look",
        schema: [
          ...$("Bars", { ...ve, label: "Material of the controls" }),
          ...$("Bars", _({ ...f("bar_glass", [["", "Default"], ...z]), label: "Bar material" }, { ...k("bar_color"), label: "Bar colour" })),
          ...$("Bars", _({ ...f("picked_glass", [["", "Default"], ...z]), label: "Picked bar material" }, { ...k("picked_color"), label: "Picked bar colour" })),
          ...$("Bars", _({ ...k("active_color"), label: "Colour at work" }, { ...k("fill_color"), label: "Fill colour" })),
          ...$(
            "Bars",
            _(
              {
                ...f("fill_style", [
                  ["fade", "Fading"],
                  ["solid", "Solid"],
                  ["glow", "Glowing towards the value"],
                  ["none", "None"]
                ]),
                label: "Fill"
              },
              { name: "fill_strength", label: "Fill strength (%)", selector: { number: { min: 5, max: 100, step: 1, mode: "slider" } } }
            )
          ),
          ...$("Icon", _({ ...f("icon_glass", [["", "Default"], ...z]), label: "Icon material when idle" }, { ...f("icon_on_glass", [["", "Default"], ...z]), label: "Icon material at work" })),
          ...$("Icon", { ...k("icon_background"), label: "Icon background" }),
          ...$("Icon", ue("bar", "Icon colour and size (idle / at work)", !0)),
          ...$("Drawer", _({ ...f("tray_glass", [["", "Default"], ...z]), label: "Drawer material" }, { ...k("tray_color"), label: "Drawer colour" })),
          ...$("Drawer", _({ ...f("buttons_glass", [["", "Default"], ...z]), label: "Buttons material" }, { ...k("buttons_color"), label: "Buttons colour" })),
          ...$("Drawer", _({ ...f("current_glass", [["", "Default"], ...z]), label: "Lit button material" }, { ...k("current_color"), label: "Lit button colour" })),
          ...$("Drawer", ue("buttons", "Button icons (lit = active)", !0)),
          ...i.progress_overlay ? $("Progress over the card", { ...k("overlay_color"), label: "Progress colour" }) : [],
          ...$("Text", de("name", "Name (picked bar = active)", !0), de("state", "State (picked bar = active)", !0)),
          ...$("Battery", de("battery", "Battery text"), ue("battery", "Battery icon")),
          // the sidebar of a coffee machine / dishwasher: its capsules (drinks, programs, options)
          ...r || o === "coffee" || o === "dishwasher" ? $("Sidebar", _({ ...f("chip_glass", [["", "Default"], ...z]), label: "Capsules material" }, { ...k("chip_color"), label: "Capsules colour" })) : []
        ]
      },
      {
        custom: "section",
        key: "advanced",
        title: "Advanced",
        schema: [
          ...["washer", "dishwasher", "dryer"].includes(o) ? [
            { custom: "hint", text: "An integration whose states aren't known: the states that mean each phase. A power sensor as the entity: running above this many W." },
            { name: "run_states", label: "Running states", selector: { text: { multiple: !0 } } },
            { name: "pause_states", label: "Paused states", selector: { text: { multiple: !0 } } },
            { name: "done_states", label: "Done states", selector: { text: { multiple: !0 } } },
            { name: "run_above", label: "Running above", selector: { number: { min: 0, max: 3e3, mode: "box", unit_of_measurement: "W" } } },
            R("stages")
          ] : [],
          { ...j, group: "Card" },
          R("styles")
        ]
      }
    ].filter((H) => !(r || l) || !["status", "controls"].includes(H.key ?? ""));
  }
}, xr = {
  noGlass: !0,
  form: [
    {
      custom: "section",
      key: "tabs",
      title: "Tabs",
      open: !0,
      schema: [
        { custom: "hint", text: 'Picks one id in the group. Cards in a panel show for it with the visibility condition "Picked in a group".' },
        _({ name: "group", label: "Group", selector: { text: {} } }, { name: "default", label: "Picked at first", selector: { text: {} } }),
        {
          ...f("style", [
            ["segmented", "One track, the picked tab in it (default)"],
            ["chips", "Filter chips, the picked one in the accent"],
            ["dropdown", "One chip, the list opens under it"]
          ]),
          label: "Style"
        },
        {
          name: "stretch",
          label: "Fill the width",
          helper: "In a pop-up header: as wide as the header leaves (shared with other tabs set so) – e.g. two drop-downs across a phone",
          selector: { boolean: {} }
        },
        { custom: "hint", text: "No tabs listed: it shows what the group's cards offer – the rooms of panels with this group as their room filter." },
        { custom: "list", list: "tabs" }
      ]
    },
    {
      custom: "section",
      key: "look",
      title: "Look",
      schema: [
        ...$("Tabs", _({ ...f("tabs_glass", [["", "Default"], ...z]), label: "Tabs material" }, { ...k("tabs_color"), label: "Tabs colour" })),
        ...$("Tabs", _({ ...f("tab_glass", [["", "Default"], ...z]), label: "Chosen tab material" }, { ...k("tab_color"), label: "Chosen tab colour" })),
        ...$("Tabs", de("tab", "Tab text", !0), ue("tab", "Tab icons", !0))
      ]
    }
  ],
  lists: [
    {
      name: "tabs",
      title: "Tabs",
      label: (i) => i.name ?? i.id ?? "Tab",
      create: () => ({ id: "" }),
      item: () => [
        { name: "id", selector: { text: {} } },
        _({ name: "name", selector: { text: {} } }, { name: "icon", selector: { icon: {} } }),
        { name: "short_name", label: "Short name", helper: "Shown instead where the name doesn't fit (All devices: Devices)", selector: { text: {} } }
      ]
    }
  ]
}, $r = {
  defaults: { satellite: !0 },
  form: (i) => {
    const e = String(i.entity ?? "").startsWith("lawn_mower.");
    return [
      {
        custom: "section",
        key: "robot",
        title: "Robot",
        open: !0,
        schema: [
          { name: "entity", selector: { entity: { domain: ["vacuum", "lawn_mower"] } } },
          e ? { name: "tracker", selector: { entity: { domain: "device_tracker" } } } : { name: "map", selector: { entity: { domain: "image" } } },
          R("room_names")
        ]
      },
      {
        custom: "section",
        key: "controls",
        title: "Choices and settings",
        schema: [
          { custom: "hint", text: "Choices: select entities under the map. Settings (mower): its number entities, set before mowing." },
          R("options"),
          ...e ? [R("settings")] : []
        ]
      },
      {
        custom: "section",
        key: "mapview",
        title: "Map",
        schema: e ? [
          { name: "satellite", label: "Aerial picture under the zones", selector: { boolean: {} } },
          _({ name: "tiles", label: "Aerial picture", helper: "esri (default), cuzk, or a {z}/{y}/{x} URL", selector: { text: {} } }, { name: "max_zoom", selector: { number: { min: 12, max: 21, mode: "box" } } })
        ] : [{ name: "picture", label: "The robot's own map picture", selector: { boolean: {} } }]
      },
      {
        custom: "section",
        key: "look",
        title: "Look",
        schema: [
          ...$("Map", { ...k("accent_color"), label: "Picked rooms colour" }, de("map", "Room names on the map", !0, !1)),
          // the setting bars: a mower's (settings); the choices: only when there are some
          ...e && i.settings ? $(
            "Settings",
            _({ ...f("settings_glass", [["", "Default"], ...z]), label: "Setting bars material" }, { ...k("settings_color"), label: "Setting bars colour" }),
            { ...k("settings_fill_color"), label: "Setting bars fill colour" },
            de("setting", "Setting value text"),
            ue("setting", "Setting icons"),
            ue("steps", "− / + icons")
          ) : [],
          ...i.options?.length ? $(
            "Choices",
            _({ ...f("options_glass", [["", "Default"], ...z]), label: "Choices material" }, { ...k("options_color"), label: "Choices colour" }),
            de("option_name", "Choice name text"),
            de("option", "Choice value text"),
            ue("option", "Choice icons"),
            ue("chevron", "Chevron icon"),
            de("menu", "Menu text", !0)
          ) : [],
          ...$("Rooms", _({ ...f("rooms_glass", [["", "Default"], ...z]), label: "Room pills material" }, { ...k("rooms_color"), label: "Room pills colour" })),
          ...$("Rooms", _({ ...f("picked_glass", [["", "Default"], ...z]), label: "Picked pill material" }, { ...k("picked_color"), label: "Picked pill colour" })),
          ...$("Rooms", de("room", "Room pill text", !0), ue("room", "Robot icon in a pill")),
          ...$("Button", _({ ...f("button_glass", [["", "Default"], ...z]), label: "Clean button material" }, { ...k("button_color"), label: "Clean button colour" })),
          ...$("Button", de("button", "Button text"), ue("button", "Button icon"))
        ]
      },
      { custom: "section", key: "advanced", title: "Advanced", schema: [{ name: "service", selector: { text: {} } }, { ...j, group: "Card" }] }
    ];
  }
}, Sr = {
  parts: ks,
  defaults: { max_minutes: 60 },
  form: () => [
    {
      name: "entities",
      label: "Timers",
      helper: "Timer helpers (Settings → Helpers → Timer). Several: chips at the top pick the one on the dial",
      selector: { entity: { domain: "timer", multiple: !0 } }
    },
    _({ name: "name", selector: { text: {} } }, { ...k("color"), label: "Arc colour", helper: "Default: the dashboard's accent" }),
    _(
      { name: "max_minutes", label: "Arc's end (minutes)", selector: { number: { min: 5, max: 240, step: 5, mode: "box" } } },
      { name: "presets", label: "Quick starts (minutes)", helper: "E.g. [1, 3, 5, 10] – a tap starts the timer at once", selector: { object: {} } }
    ),
    ...$(
      "Buttons",
      _({ ...f("buttons_glass", [["", "Default"], ...z]), label: "Buttons material" }, { ...k("buttons_color"), label: "Buttons colour" })
    ),
    ...$(
      "Timer chips",
      _({ ...f("chips_glass", [["", "Default"], ...z]), label: "Picked chip material" }, { ...k("chips_color"), label: "Picked chip colour" })
    )
  ]
}, Ar = {
  parts: ws,
  defaults: {
    hours: 24,
    graph: !0,
    active_color: "orange",
    controls: "bottom",
    show_name: !0,
    show_toggle: !0,
    layout: "tile",
    show_modes: !0,
    glow: !0,
    dial_rims: !0,
    animate_entrance: !0,
    animations: !0,
    show_saving: !0,
    haptics: !0
  },
  form: (i) => {
    const e = String(i.entity ?? "").startsWith("climate."), t = (n) => $(
      "Number",
      _(
        {
          ...s("number_glass", "Number material", n ? "Default (liquid glass)" : "Default (text)"),
          helper: n ? "The set point. Default: liquid glass (WebGL) – rods of glass bent into the digits; any other: plain text" : "The number. Liquid glass (WebGL): rods of glass bent into the digits; any other: plain text"
        },
        {
          ...f("number_font", [
            ["", "SF Pro Rounded (default)"],
            ["classic", "Classic (the system's)"]
          ]),
          label: "Font",
          helper: "Rounded: SF Pro Rounded, bundled; classic: SF Pro, Segoe UI or Roboto, as the device has it"
        },
        {
          ...f("number_digits", [
            ["", "The font's (default)"],
            ["even", "Even rods"]
          ]),
          label: "Glass digits",
          helper: "The font's own figures, or one rod of the same width all along each digit (glass only)"
        },
        ...n ? [] : [
          {
            name: "number_size",
            label: "Number size",
            helper: "px. Empty: as big as the card allows beside its bar",
            selector: {
              number: {
                min: 24,
                max: 140,
                step: 2,
                mode: "box",
                unit_of_measurement: "px"
              }
            }
          }
        ],
        { name: "number_x", label: "Number position X", helper: "px from its place: right, with a minus left", selector: { number: { min: -300, max: 300, step: 1, mode: "box", unit_of_measurement: "px" } } },
        { name: "number_y", label: "Number position Y", helper: "px from its place: down, with a minus up", selector: { number: { min: -300, max: 300, step: 1, mode: "box", unit_of_measurement: "px" } } },
        {
          ...f("number_unit", [
            ["", "°C / °F (default)"],
            ["degree", "° only"],
            ["none", "None"]
          ]),
          label: "Unit",
          helper: "°C or °F as Home Assistant has it"
        },
        {
          ...f("number_decimals", [
            ["", "Automatic (21, 20.9)"],
            ["fixed", "Always one (21.0)"]
          ]),
          label: "Decimals",
          helper: "Always one: the number keeps its width as it changes"
        },
        {
          ...f("number_spacing", [
            ["", "Optical (default)"],
            ["tabular", "Tabular"]
          ]),
          label: "Digit spacing",
          helper: "Optical: the same gap between any two characters (1 and the point closer); tabular: every digit as wide (glass only)"
        }
      )
    ), o = e && (i.layout === "dial" || i.layout === "stepper" || i.layout === "room") ? i.layout : "tile", a = o === "tile", s = (n, r, l = "Default") => ({ ...f(n, [["", l], ...z]), label: r });
    return [
      {
        custom: "section",
        key: "thermostat",
        title: "Thermostat",
        open: !0,
        schema: [
          { name: "entity", selector: { entity: { domain: ["climate", "sensor"] } } },
          { name: "temperature_entity", helper: "Default: the thermostat's own current temperature", selector: { entity: { domain: "sensor" } } },
          a ? _({ name: "name", selector: { text: {} } }, { name: "icon", selector: { icon: {} } }) : { name: "name", selector: { text: {} } },
          a ? { name: "show_name", selector: { boolean: {} } } : _({ name: "show_name", selector: { boolean: {} } }, { name: "show_toggle", label: "On / off switch", helper: o === "stepper" ? "In the top right corner – without it the bar runs the card's full height" : "In the top right corner", selector: { boolean: {} } })
        ]
      },
      {
        custom: "section",
        key: "layout",
        title: "Layout",
        open: !0,
        schema: [
          ...e ? [
            f("layout", [
              ["tile", "Tile – the temperature and a graph"],
              ["dial", "Dial – drag the target temperature along the arc, modes below"],
              ["stepper", "Minimal – one big number, ▲ / ▼ beside it"],
              ["room", "Room – the temperature and humidity, the day's graph, the target with − / +"]
            ])
          ] : [],
          ...o === "stepper" ? [{ name: "label", label: "Text under the name", helper: "Default: Now and what it's doing (Heating, Idle…)", selector: { text: {} } }] : [],
          ...o === "room" ? [
            _(
              { name: "device_name", label: "Device", helper: "Before what it's doing: Air conditioner · Cooling", selector: { text: {} } },
              { name: "show_humidity", label: "Humidity", helper: "Top right", selector: { boolean: {} } }
            ),
            ...i.show_humidity === !1 ? [] : [{ name: "humidity_entity", label: "Humidity sensor", helper: "Default: the thermostat's own humidity", selector: { entity: { domain: "sensor" } } }],
            _(
              { ...f("device_kind", [["", "None"], ["heat_pump", "Heat pump"], ["aircon", "Air conditioner"]]), label: "Device kind", helper: "Its sidebar: rows laid out for the kind, filled from the device" },
              ...i.device_kind ? [{ name: "device_entity", label: "The device's entity", helper: "Default: the card's entity", selector: { entity: {} } }] : []
            ),
            { name: "link_name", label: "Link under the target", helper: "e.g. Air conditioner settings", selector: { text: {} } },
            ...i.link_name ? [{ name: "link_action", label: "The link opens", helper: i.device_kind ? "Default: the device's sidebar" : void 0, selector: { ui_action: {} } }] : []
          ] : [],
          ...o === "dial" ? [
            _({ name: "label", label: "Text under the name", selector: { text: {} } }, { name: "show_modes", label: "Show the mode pill", selector: { boolean: {} } }),
            ...i.show_modes === !1 ? [] : [
              {
                name: "modes",
                label: "Mode buttons",
                helper: "Which ones and in what order – empty: the thermostat's own, up to 4. Fewer buttons are wider.",
                selector: {
                  select: {
                    multiple: !0,
                    mode: "list",
                    options: [
                      { value: "cool", label: "Cooling" },
                      { value: "heat", label: "Heating" },
                      { value: "heat_cool", label: "Heat / cool" },
                      { value: "auto", label: "Auto" },
                      { value: "dry", label: "Dry" },
                      { value: "fan_only", label: "Airflow" }
                    ]
                  }
                }
              }
            ]
          ] : [],
          ...a ? [
            _(
              {
                ...f("controls", [
                  ["bottom", "Controls under the graph"],
                  ["top", "Controls above the graph"]
                ]),
                label: "Controls"
              },
              { name: "compact", label: "Compact", helper: "Smaller – for phones", selector: { boolean: {} } }
            ),
            ...String(i.entity ?? "").startsWith("sensor.") ? [{ name: "inline_value", label: "Value on the name's line", helper: "For a sensor: no icon, the graph right under the name", selector: { boolean: {} } }] : [],
            { name: "min_max", label: "Highest and lowest", helper: "↑ / ↓ over the last hours set here – empty: hidden", selector: { number: { min: 1, max: 168, mode: "box", unit_of_measurement: "h" } } }
          ] : []
        ]
      },
      ...a || o === "room" ? [
        {
          custom: "section",
          key: "graph",
          title: "Graph",
          open: i.graph !== !1,
          schema: [
            _(
              { name: "graph", label: "Show the graph", selector: { boolean: {} } },
              { name: "hours", label: "Graph period", selector: { number: { min: 1, max: 168, mode: "box", unit_of_measurement: "h" } } }
            ),
            ...i.graph === !1 ? [] : [
              { name: "graph_entities", label: "More entities in the graph", helper: "Numbers as a line, on / off as shaded areas (e.g. when the heating ran)", selector: { entity: { multiple: !0 } } },
              _(
                { name: "min_range", label: "Smallest range (°)", helper: "Small changes don't look big", selector: { number: { min: 0, max: 20, step: 0.5, mode: "box" } } },
                { name: "smoothing", label: "Smoothing", helper: "0 = the raw values", selector: { number: { min: 0, max: 12, mode: "box" } } }
              ),
              ...$("Graph", { ...k("graph_color"), label: "Graph colour" })
            ]
          ]
        },
        {
          custom: "section",
          key: "colours",
          title: "Value and active state",
          schema: [
            { name: "precision", label: "Decimal places", selector: { number: { min: 0, max: 2, mode: "box" } } },
            { custom: "hint", text: "When the tile shows as active (its icon lit and glowing). Empty: while the thermostat heats or cools. The colour is under Appearance." },
            { ...R("active"), label: "Active when (a condition, YAML)" },
            ...$("Icon", { ...k("active_color"), label: "Colour when active" })
          ]
        }
      ] : [],
      {
        custom: "section",
        key: "look",
        title: "Look",
        schema: [
          j,
          ...a ? [
            ...$("Bar", _({ ...s("pill_glass", "Bar material"), helper: "The bar with the − / + buttons" }, { ...k("pill_color"), label: "Bar colour", helper: "Tints a CSS material" })),
            ...$("Icon", _(s("icon_glass", "Icon material when off"), s("icon_on_glass", "Icon material when on"))),
            ...$("Icon", { ...k("icon_background"), label: "Icon background" }),
            ...$("− / + buttons", _(s("buttons_glass", "− / + buttons material"), { ...k("buttons_color"), label: "Buttons colour", helper: "Tints a CSS material" }))
          ] : i.show_toggle === !1 ? [] : [
            ...$("Switch", _({ ...s("toggle_glass", "Switch material"), helper: "Default: liquid glass (WebGL)" }, { ...k("toggle_color"), label: "Switch colour", helper: "Tints a CSS material" }))
          ],
          ...o === "dial" ? [
            ...$(
              "Handle",
              _(
                { ...s("handle_glass", "Knob material"), helper: "The bead on the ring. Default: liquid glass (WebGL), bending the scale under it" },
                { ...k("handle_color"), label: "Handle colour", helper: "Tints a CSS material" }
              )
            ),
            ...t(!0),
            ...i.show_modes === !1 ? [] : $(
              "Mode buttons",
              _(
                { ...s("modes_glass", "Mode pill material", "Default (liquid glass)"), helper: "The pill at the bottom right that opens the modes" },
                { ...k("modes_color"), label: "Mode buttons colour", helper: "Tints a CSS material" }
              )
            )
          ] : [],
          ...o === "room" ? [
            ...$(
              "Divider",
              _(
                {
                  ...f("divider", [
                    ["", "Line (default)"],
                    ["fade", "Line fading at the ends"],
                    ["groove", "Groove pressed into the card"],
                    ["glass", "Glass bar"],
                    ["none", "None"]
                  ]),
                  label: "Under the graph"
                },
                { name: "divider_thickness", label: "Thickness (px)", selector: { number: { min: 1, max: 10, step: 1, mode: "box" } } },
                ...i.divider === "glass" ? [s("divider_glass", "Material", "Default (frosted)")] : [],
                { ...k("divider_color"), label: "Colour" }
              )
            ),
            ...$("− / + buttons", _(s("buttons_glass", "Material", "Default (quiet pill, + in the card's colour)"), { ...k("buttons_color"), label: "Colour", helper: "Tints a CSS material" }))
          ] : [],
          ...o === "stepper" ? [
            ...$("Bar", _({ ...s("pill_glass", "Bar material", "Default (flat)"), helper: "The upright bar with ▲ / ▼" }, { ...k("pill_color"), label: "Bar colour", helper: "Tints a CSS material" })),
            ...$("▲ / ▼ buttons", _(s("buttons_glass", "▲ / ▼ buttons material", "Default (frosted)"), { ...k("buttons_color"), label: "Buttons colour", helper: "Tints a CSS material" })),
            ...t(!1)
          ] : [],
          // dial and stepper: the card's colour and glow, the modes' colours, the animations
          ...o === "tile" ? [] : [
            ...$(
              "Card",
              _(
                {
                  ...f("color_source", [
                    ["", "Accent, else the mode's (default)"],
                    ["mode", "The mode's colour"]
                  ]),
                  label: "Colour",
                  helper: "The dock's accent – or always the mode's own colour (cooling blue, heating orange…)"
                },
                ...o === "room" ? [] : [{ name: "glow", label: "Glow", helper: o === "dial" ? "A soft breath of the colour from where the ring comes" : "Behind the number", selector: { boolean: {} } }]
              )
            ),
            ...o === "dial" ? [
              ...$(
                "Dial",
                _(
                  { ...k("dial_band_color"), label: "Band", helper: "The recessed band with the scale" },
                  { ...k("dial_tick_color"), label: "Ticks" },
                  { ...k("dial_way_color"), label: "Ticks still to go", helper: "Between the room's temperature and the set point. Default: the card's colour" },
                  { ...k("dial_now_color"), label: "The room's tick" },
                  { name: "dial_rims", label: "Edges catch the light", selector: { boolean: {} } },
                  { name: "dial_x", label: "Dial position X", helper: "The scale with its knob, px from its place: right, with a minus left", selector: { number: { min: -300, max: 300, step: 1, mode: "box", unit_of_measurement: "px" } } },
                  { name: "dial_y", label: "Dial position Y", helper: "The scale with its knob, px from its place: down, with a minus up", selector: { number: { min: -300, max: 300, step: 1, mode: "box", unit_of_measurement: "px" } } }
                )
              ),
              ...$("Handle", { name: "handle_zoom", label: "Magnification", helper: "How much the knob's glass enlarges the scale. Default 1.55", selector: { number: { min: 1, max: 2.5, step: 0.05, mode: "slider" } } })
            ] : o === "stepper" ? [
              ...$("Bar", { ...k("pill_fill_color"), label: "Fill colour", helper: "Default: the card's colour" }),
              ...$("▲ / ▼ buttons", _({ name: "up_icon", label: "▲ icon", selector: { icon: {} } }, { name: "down_icon", label: "▼ icon", selector: { icon: {} } }))
            ] : [],
            ...$(
              "Mode colours",
              _(
                { ...k("cool_color"), label: "Cooling" },
                { ...k("heat_color"), label: "Heating" },
                { ...k("heat_cool_color"), label: "Heat / cool" },
                { ...k("auto_color"), label: "Auto" },
                { ...k("dry_color"), label: "Dry" },
                { ...k("fan_only_color"), label: "Airflow" }
              )
            )
          ],
          ...Fe(
            i,
            ...a || o === "room" ? [] : [{ name: "animate_entrance", label: "Entrance", helper: o === "dial" ? "The number counts up, the scale turns in" : "The number counts up, the bar fills", selector: { boolean: {} } }],
            {
              ...f("animate_set", [
                ["", "Roll over (default)"],
                ["none", "None"]
              ]),
              label: "Setting the temperature",
              helper: "The digits that change roll over, as an odometer"
            },
            {
              ...f("animate_now", [
                ["", "Melt (default)"],
                ["roll", "Roll over"],
                ["none", "None"]
              ]),
              label: "The room's temperature changing",
              helper: "Melt: the glass flows into the next number (plain text rolls over)"
            }
          )
        ]
      },
      ...a ? [] : [
        {
          custom: "section",
          key: "behaviour",
          title: "Behaviour",
          schema: [
            _(
              {
                name: "hold_time",
                label: "Set point stays (s)",
                helper: o === "dial" ? "Then the room's temperature comes back. Default 2.5" : "Then the room's temperature comes back. Default 1.7",
                selector: { number: { min: 0, max: 15, step: 0.5, mode: "box" } }
              },
              { name: "show_saving", label: "Sending and Saved", helper: "Three dots while it's on its way, then Saved", selector: { boolean: {} } },
              { name: "haptics", label: "Haptics", helper: "A tick on the phone with each step", selector: { boolean: {} } }
            )
          ]
        }
      ],
      ...a ? [{ custom: "section", key: "actions", title: "Actions", schema: re(i, ["tap_action", "hold_action", "double_tap_action"]) }] : [],
      { custom: "section", key: "advanced", title: "Advanced", schema: [...a ? [ve] : [], R("styles")] }
    ];
  }
}, Aa = (i, e) => e === "sidebar" && (i.layout ?? "card") === "card" && i.show !== "library" && i.speaker_panel !== "menu" && (i.sidebar_tabs ?? i.show !== "player"), Cr = {
  parts: rs,
  lists: [
    {
      name: "speaker_images",
      title: "Speaker photos",
      label: (i) => i.name || V(i.entity) || ne("Speaker"),
      create: () => ({ entity: "" }),
      item: () => [
        { name: "entity", label: "Speaker", selector: { entity: { domain: "media_player" } } },
        { name: "image", label: "Photo", helper: "URL of a photo without a background (PNG / WebP with transparency), e.g. /local/devices/sonos-era-100.png", selector: { text: {} } },
        { name: "name", label: "Name in the sidebar", selector: { text: {} } }
      ]
    },
    {
      name: "tv_sources",
      title: "Soundbars",
      label: (i) => i.speaker ? V(i.speaker) : ne("The card's player"),
      create: () => ({ sources: [] }),
      item: () => [
        { name: "speaker", label: "Soundbar", helper: "Empty: the card's player", selector: { entity: { domain: "media_player" } } },
        {
          name: "tv",
          label: "TV",
          helper: "Optional: with it, only the devices on the input shown count – an Apple TV paused behind the PlayStation stays hidden",
          selector: { entity: { domain: "media_player" } }
        }
      ]
    },
    {
      name: "sources",
      title: "Devices on the TV",
      label: (i) => [V(i.entity) || ne("Device"), i.input].filter(Boolean).join(" · "),
      create: () => ({ entity: "" }),
      item: (i, e) => [
        { name: "entity", label: "Device", helper: "An Apple TV, a PlayStation – or Plex, YouTube on it", selector: { entity: { domain: "media_player" } } },
        e?.tv ? { name: "input", label: "The TV's input", helper: "Where the device is plugged in, as the TV calls it", selector: { state: { entity_id: e.tv, attribute: "source" } } } : { name: "input", label: "The TV's input", helper: "As the TV entity calls it (its source) – pick the TV above for a list", selector: { text: {} } }
      ]
    }
  ],
  sidebarSections: ["controls"],
  // what the card does with a setting left out – some of it depends on where it sits and on its other settings
  defaults: (i, e) => ({
    layout: "card",
    show: "all",
    art_background: !0,
    speakers: !0,
    speaker_panel: "sidebar",
    library: !0,
    library_layout: "sheet",
    library_close: 8,
    visualizer: !0,
    clock: !0,
    follow_playing: !0,
    volume_bar: "row",
    sidebar_tabs: i.show !== "player",
    sidebar_player: i.layout === "tile",
    sidebar_library: Aa(i, e) || i.show === "player"
  }),
  form: (i, e, t) => {
    const o = i.layout === "tile", a = i.layout === "screen", s = o || a ? "player" : i.show ?? "all", n = s !== "library", r = i.speaker_panel !== "menu" && !a, l = Aa(i, t), d = r && !l && (i.sidebar_player ?? o), p = r && (l ? i.library !== !1 && i.sidebar_library !== !1 : i.sidebar_library ?? i.show === "player"), m = !o && !a && !l && (s === "library" || s === "all" && i.library !== !1), h = m && s === "all" && i.library_layout === "below", u = new Set([i.entity, ...i.entities ?? []].filter(Boolean)).size > 1;
    return [
      {
        custom: "section",
        key: "player",
        title: "Player",
        open: !0,
        schema: [
          { name: "entity", label: "Player", selector: { entity: { domain: "media_player" } } },
          {
            name: "entities",
            label: "More players",
            helper: "It shows the one playing; a tap on the player's name picks another",
            selector: { entity: { domain: "media_player", multiple: !0 } }
          },
          ...u ? [
            {
              name: "follow_playing",
              label: "Move to the one playing",
              helper: "Off: always the player above – another one only while you picked it",
              selector: { boolean: {} }
            }
          ] : [],
          _(
            { name: "name", label: "Name", selector: { text: {} } },
            {
              ...f("layout", [
                ["card", "Card – cover, controls and volume"],
                ["tile", "Tile – one pill, drag it for the volume"],
                ["screen", "Screen – the whole screen, for a screensaver"]
              ]),
              label: "Layout"
            }
          ),
          ...a ? [{ name: "clock", label: "Time and date", selector: { boolean: {} } }] : [],
          ...o || a ? [] : [
            {
              ...f("show", [
                ["all", "All – the player with its library"],
                ["player", "The player alone"],
                ["library", "The library alone"]
              ]),
              label: "Show",
              helper: "Two cards with the same players are linked: a player picked in one shows in the other – the player on one side of a pop-up, its library on the other"
            },
            {
              name: "fill_height",
              label: "Fill the screen's height",
              helper: "The card reaches down to the dock (glass-dock, Bubble Card's buttons) or the screen's bottom – a phone's whole screen for the player and its library",
              selector: { boolean: {} }
            }
          ]
        ]
      },
      {
        custom: "section",
        key: "controls",
        title: "Controls",
        schema: [
          // (the tile has no menu of its own: only to get back from one)
          ...a || o && r ? [] : [
            {
              ...f("speaker_panel", [
                ["sidebar", "Sidebar – a tile with each speaker's photo"],
                ["menu", "Menu over the card"]
              ]),
              label: "Speaker list",
              helper: "Where the players to pick and the speakers to group show"
            }
          ],
          // right in another card's sidebar: its tabs there (the player or the library alone has none by itself)
          ...r && t === "sidebar" && !o && s !== "library" ? [
            {
              name: "sidebar_tabs",
              label: "Tabs in a sidebar",
              helper: "The player is the first tab, the ones switched on below come after it. Off: the player without tabs",
              selector: { boolean: {} }
            }
          ] : [],
          ...r && !l && !o ? [
            {
              name: "sidebar_player",
              label: "Player in the sidebar",
              helper: "A tab with the whole player: the cover, seeking, previous and next, the volume",
              selector: { boolean: {} }
            }
          ] : [],
          ...r ? [{ name: "speakers", label: "Play together in the sidebar", helper: "A tab with the speakers of the same kind to play along", selector: { boolean: {} } }] : a || o || s === "library" ? [] : [{ name: "speakers", label: "Speakers to group", helper: "The button by the volume: speakers of the same kind to play along", selector: { boolean: {} } }],
          ...r ? [
            {
              // (`library: false` takes the tab away too: that one is switched then)
              name: l && i.library === !1 ? "library" : "sidebar_library",
              label: "Library in the sidebar",
              helper: l || o || !n ? "A tab with the player's playlists, albums and artists" : "A tab with the player's playlists, albums and artists – a tap on the player opens it",
              selector: { boolean: {} }
            },
            {
              ...f("sidebar_tab", [
                ["", "Automatic"],
                ...l || d ? [["player", "Player"]] : [],
                ...!l || u ? [["play", "Speakers"]] : [],
                ...i.speakers === !1 ? [] : [["group", "Play together"]],
                ...p ? [["library", "Library"]] : []
              ]),
              label: "Sidebar opens on",
              helper: l ? "The tab shown first. Automatic: Player" : "The tab shown first. Automatic: Player where there is one, Library after a tap on the player, else Speakers"
            }
          ] : [],
          ...o || !n ? [] : [
            {
              name: "visualizer",
              label: "Visualizer",
              helper: "A tap on the cover shows its colours moving to the music, a swipe another look – off: the tap action",
              selector: { boolean: {} }
            }
          ],
          ...n ? [
            {
              name: "media_keys",
              label: "Keyboard media keys",
              helper: "Play / pause, next and previous on a computer's keyboard play on this player – also with the window minimised or the pop-up closed. The tab plays silence for it (a speaker on the tab); after loading, one click on the page",
              selector: { boolean: {} }
            }
          ] : []
        ]
      },
      ...!p && (o || a || l || s === "player") ? [] : [
        {
          custom: "section",
          key: "library",
          title: "Library",
          schema: [
            ...s === "all" && !l ? [
              {
                name: "library",
                label: "Library",
                helper: "The player's playlists, albums and artists in rows – open while nothing plays, a handle on top while it does",
                selector: { boolean: {} }
              }
            ] : [],
            ...s === "all" && m ? [
              _(
                {
                  ...f("library_layout", [
                    ["sheet", "A sheet over the player, its handle on top"],
                    ["below", "Below the player"]
                  ]),
                  label: "Library layout"
                },
                ...h ? [] : [
                  {
                    name: "library_close",
                    label: "Hide the library after",
                    helper: "Opened while something plays (0 = it stays open)",
                    selector: { number: { min: 0, max: 120, mode: "box", unit_of_measurement: "s" } }
                  }
                ]
              )
            ] : [],
            ...m || p ? [
              {
                name: "library_from",
                label: "Library from",
                helper: "Another player's library for the other players – YouTube Music on a Sonos: a tap plays it through that player on the one picked",
                selector: { entity: { domain: "media_player" } }
              },
              { ...R("library_sections"), label: "Library rows", helper: "Which rows, in this order (their titles); empty: all of them, played and new first" },
              { ...R("favorites"), label: "Favorites", helper: "Your own covers: the first row of the library" }
            ] : []
          ]
        }
      ],
      {
        custom: "section",
        key: "music_assistant",
        title: "Music Assistant",
        schema: [
          {
            custom: "hint",
            text: "Optional. With Music Assistant's address and a token the card talks to Music Assistant itself: the rows of its home (your mixes, top picks), every playlist and album opens to its tracks, a track plays the playlist on from there, the kind of each player. The token is stored in the dashboard's configuration in plain text – anyone who can open the dashboard's settings, or read the network traffic of a dashboard on plain http, can read it and control Music Assistant with it. Fill it in only if that's fine with you."
          },
          _(
            {
              name: "music_assistant_url",
              label: "Music Assistant address",
              helper: "e.g. http://192.168.1.10:8095 – the browser must reach it (a dashboard on https can't reach plain http)",
              selector: { text: { type: "url" } }
            },
            {
              name: "music_assistant_token",
              label: "Music Assistant token",
              helper: "Made in Music Assistant: Settings → profile → tokens",
              selector: { text: { type: "password" } }
            }
          )
        ]
      },
      {
        custom: "section",
        key: "look",
        title: "Look",
        schema: [
          ...a ? [] : [j, ...$("Card", { name: "art_background", label: "Blurred cover behind the glass", selector: { boolean: {} } })],
          ...a || i.art_background === !1 ? [] : $(
            "Card",
            {
              ...f("art_glass", [
                ["", "Automatic – light by day, dark at night"],
                ["liquid", "Liquid glass – the cover's colours"],
                ["dark-liquid", "Dark liquid glass – the cover's colours"]
              ]),
              label: "Material with the cover",
              helper: "The glass the blurred cover lights; in a panel (a pop-up's side) the whole panel"
            }
          ),
          ...$(
            "Buttons",
            _(
              { ...f("controls_glass", [["", "Default"], ...z]), label: "Buttons and bars material", helper: "Default: liquid glass (WebGL) over the blurred cover; dark at night" },
              { ...k("controls_color"), label: "Buttons colour" },
              {
                ...k("accent_color"),
                label: "Bars' fill colour",
                helper: "Default: the cover's colour"
              },
              {
                ...k("play_color"),
                label: "Play button colour",
                helper: "Default: graphite by day, light at night"
              }
            ),
            ...a || o || !n || h || i.fill_height ? [] : [
              { ...f("volume_bar", [["row", "Under the player"], ["vertical", "Upright at the right"]]), label: "Volume bar", helper: "Upright: not on a phone, where the card stacks" },
              ...i.volume_bar === "vertical" ? $(
                "Volume bar",
                _(
                  {
                    ...f("volume_glass", [["", "Default"], ...z]),
                    label: "Volume bar material",
                    helper: "Default: liquid glass (WebGL) over the blurred cover, frosted on the card's colour"
                  },
                  { ...k("volume_color"), label: "Volume bar colour" }
                ),
                _(
                  {
                    ...f("volume_buttons_glass", [["", "Default (frosted)"], ...z]),
                    label: "Mute and speakers buttons",
                    helper: "The round buttons on the volume bar"
                  },
                  { ...k("volume_buttons_color"), label: "Their colour" }
                )
              ) : []
            ],
            ...r ? $(
              "Speaker tiles",
              _(
                { ...f("speakers_glass", [["", "Default"], ...z]), label: "Speaker tiles", helper: "The speakers in the sidebar" },
                { ...k("speakers_color"), label: "Their colour" }
              )
            ) : []
          )
        ]
      },
      ...r ? [
        {
          custom: "section",
          key: "speaker_images",
          title: "Speaker photos",
          secondary: i.speaker_images?.length ? "" : "Optional",
          schema: [{ custom: "list", list: "speaker_images" }]
        }
      ] : [],
      ...n ? [
        {
          custom: "section",
          key: "tv",
          title: "Soundbar on the TV",
          secondary: i.tv_sources?.length ? "" : "Optional",
          schema: [
            {
              custom: "hint",
              text: `While a soundbar plays the TV's sound, the card shows what plays on the TV – an Apple TV's app, a film in Plex, a PlayStation's game – instead of "TV Audio".`
            },
            { custom: "list", list: "tv_sources" },
            {
              custom: "hint",
              text: "Order matters: if an app on the Apple TV has its own player in Home Assistant (Plex, YouTube), put it above the Apple TV. The card then takes the poster or the video's picture from it – but only while the Apple TV itself plays."
            },
            // each soundbar's devices
            ...(i.tv_sources ?? []).map((g, y) => ({
              custom: "list",
              list: "sources",
              at: ["tv_sources", y],
              title: `${ne("Devices on the TV")} – ${g.speaker ? V(g.speaker) : ne("the card's player")}`
            }))
          ]
        }
      ] : [],
      ...n ? [{ custom: "section", key: "actions", title: "Actions", schema: [
        // the visualizer takes the cover's tap: the tap action is left with the icon of a player at rest
        ...!o && i.visualizer !== !1 ? [{ custom: "hint", text: a ? "A tap on the cover shows the visualizer – switch it off in Controls to use a tap action." : "While something plays, a tap on the cover shows the visualizer – the tap action works only with nothing playing. Switch the visualizer off in Controls to use it always." }] : [],
        ...re(i, a && i.visualizer !== !1 ? ["hold_action"] : ["tap_action", "hold_action"])
      ] }] : [],
      {
        custom: "section",
        key: "advanced",
        title: "Advanced",
        schema: [
          R("styles")
        ]
      }
    ];
  }
}, Ca = ["100", "200", "300", "400", "500", "600", "700", "800", "900"].map((i) => [i, i]), Or = {
  parts: bs,
  // its background is its own (colour, gradient, picture)
  noGlass: !0,
  defaults: (i) => ({
    layout: "flip",
    appearance: "auto",
    fill_height: !0,
    height: 260,
    size: i.layout === "glass" ? 80 : 100,
    number_size: 100,
    direction: "auto",
    seconds: "none",
    date: i.layout === "glass" ? "none" : "panels",
    date_style: "long",
    date_size: (i.date ?? "panels") === "panels" && i.layout !== "glass" ? 6 : 14,
    date_gap: i.layout === "glass" && !i.panel ? 14 : 8,
    date_align: "center",
    shift: !!i.fullscreen,
    background: i.layout === "glass" ? "radial" : "color",
    background_angle: 160,
    image_dim: 20,
    dim: 0,
    panel_opacity: 100,
    panel_radius: 7,
    number_weight: "600",
    animate_number: "melt",
    music_delay: 30,
    clock: !0,
    visualizer: !0,
    follow_playing: !0,
    animations: !0,
    number_tint: 55,
    transition: "fade",
    transition_time: 1.2,
    sensors_position: "bottom",
    sensors_direction: "auto",
    sensors_size: 3.5,
    sensors_gap: i.sensors_glass && i.sensors_glass !== "none" ? 60 : 140,
    sensors_on_player: !1
  }),
  adjust: (i, e) => {
    const t = { ...i };
    for (const a of ["number_weight", "morph_weight"]) typeof t[a] == "string" && t[a] !== "" && (t[a] = Number(t[a]));
    t.layout !== e.layout && t.layout === "glass" && t.date === "panels" && (t.date = void 0);
    const o = (a) => (a.date ?? "panels") === "panels" && a.layout !== "glass";
    return o(t) !== o(e) && (t.date_size = void 0), t;
  },
  normalize: (i) => ({
    ...i,
    ...i.number_weight ? { number_weight: String(i.number_weight) } : {},
    ...i.morph_weight ? { morph_weight: String(i.morph_weight) } : {},
    // HA's media picker keeps a picture as an object
    ...typeof i.image == "string" && i.image ? { image: { media_content_id: i.image, media_content_type: "image/jpeg", metadata: {} } } : {}
  }),
  form: (i) => {
    const e = (u, g, y = "Default") => ({ ...f(u, [["", y], ...z]), label: g }), t = (u, g, y, w, v) => ({ name: u, label: g, ...v ? { helper: v } : {}, selector: { number: { min: y, max: w, step: 1, mode: "slider", unit_of_measurement: "%" } } }), o = i.layout === "player", a = i.layout === "glass", s = !o && !a, n = i.date ?? (a ? "none" : "panels"), r = i.date === "above" || i.date === "below", l = s || !!i.panel, d = i.background ?? (a ? "radial" : "color"), p = o || !!i.music, m = !!i.sensors?.length, h = !i.number_glass || i.number_glass === "liquid-gl" || i.number_glass === "dark-liquid-gl";
    return [
      {
        custom: "section",
        key: "screensaver",
        title: "Screensaver",
        open: !0,
        schema: [
          {
            ...f("layout", [
              ["flip", "Flip clock"],
              ["glass", "Liquid glass clock"],
              ["player", "Media player"]
            ]),
            label: "Layout",
            helper: ""
          },
          {
            name: "fullscreen",
            label: "Fullscreen",
            helper: "Over Home Assistant's header and sidebar too. A touch shows a cross that closes it, on a computer Esc does. Off while you edit the dashboard.",
            selector: { boolean: {} }
          },
          _(
            { name: "fill_height", label: "Fill the screen's height", helper: "Off: a card of its own height", selector: { boolean: {} } },
            ...i.fill_height === !1 ? [{ name: "height", selector: { number: { min: 80, max: 2e3, mode: "box", unit_of_measurement: "px" } } }] : []
          ),
          { ...f("appearance", [["auto", "Follow the dashboard or the HA theme"], ["sun", "By the sun (dark at night)"], ["light", "Always light"], ["dark", "Always dark"]]), label: "Day / night", helper: "When the night look is used – set it in Appearance, At night" }
        ]
      },
      ...o ? [] : [
        {
          custom: "section",
          key: "clock",
          title: "Clock",
          open: !0,
          schema: [
            t("size", "Clock size", 10, 100, "Of the largest that fits the screen"),
            ...l ? [t("number_size", "Digits in the panels", 30, 120, "100 %: as large as their panel allows")] : [],
            { custom: "spot", name: "position", label: "Position on the screen", default: "middle", compact: !0, helper: "The clock with its date" },
            _(
              {
                ...f("seconds", [
                  ["none", "None"],
                  ["small", "Small, beside the minutes"],
                  ["panel", "As big as the minutes"]
                ]),
                label: "Seconds"
              },
              {
                ...f("direction", [
                  ["auto", "Automatic by the screen"],
                  ["row", "Side by side"],
                  ["column", "Hours above minutes"]
                ]),
                label: "Direction"
              }
            ),
            ...a ? [
              { name: "panel", label: "Panels behind the digits", helper: "As the flip clock has", selector: { boolean: {} } },
              ...h ? [
                {
                  ...f("animate_number", [
                    ["melt", "Melt (default)"],
                    ["roll", "Roll over"],
                    ["none", "None"]
                  ]),
                  label: "Digits changing",
                  helper: "Melt: the glass flows into the next digit"
                }
              ] : []
            ] : [],
            { name: "shift", label: "Move a little every minute", helper: "Nothing burns into the display", selector: { boolean: {} } }
          ]
        },
        {
          custom: "section",
          key: "date",
          title: "Date",
          schema: [
            _(
              {
                ...f("date", [
                  ...s ? [["panels", "Small, on the panels"]] : [],
                  ["above", "Above the clock"],
                  ["below", "Below the clock"],
                  ["none", "None"]
                ]),
                label: "Date"
              },
              ...r ? [
                {
                  ...f("date_style", [
                    ["long", "Long – with the weekday"],
                    ["numeric", "Numeric"]
                  ]),
                  label: "Date format",
                  helper: "In the language and format of your Home Assistant profile"
                },
                {
                  ...f("date_align", [
                    ["left", "Left"],
                    ["center", "Center"],
                    ["right", "Right"]
                  ]),
                  label: "Date alignment",
                  helper: "Across the clock's width"
                }
              ] : []
            ),
            ...n !== "none" ? [t("date_size", "Date size", 2, n === "panels" ? 10 : 60, "Of the clock's height")] : [],
            ...r ? [t("date_gap", "Distance from the clock", 0, 100, "Of the clock's height")] : []
          ]
        }
      ],
      {
        custom: "section",
        key: "player",
        title: "Media player",
        open: o,
        schema: [
          ...o ? [] : [{ name: "music", label: "Show the player while music plays", helper: "It takes the clock's place", selector: { boolean: {} } }],
          ...p ? [
            { name: "entity", label: "Player", selector: { entity: { domain: "media_player" } } },
            { name: "entities", label: "More players", helper: "The one playing shows", selector: { entity: { domain: "media_player", multiple: !0 } } },
            _(
              { name: "follow_playing", label: "Move to the one playing", selector: { boolean: {} } },
              { name: "clock", label: "Time and date", selector: { boolean: {} } },
              { name: "visualizer", label: "Visualizer", helper: "A tap on the cover shows its colours moving to the music", selector: { boolean: {} } },
              ...o ? [] : [{ name: "music_delay", label: "Clock comes back after", helper: "After a pause this long; within 3 s when nothing is left to play", selector: { number: { min: 0, max: 3600, mode: "box", unit_of_measurement: "s" } } }]
            ),
            ...o ? [] : [
              _(
                {
                  ...f("transition", [
                    ["fade", "Fade – one into the other"],
                    ["black", "Through black"],
                    ["none", "None"]
                  ]),
                  label: "Clock and player change"
                },
                ...(i.transition ?? "fade") === "none" ? [] : [{ name: "transition_time", label: "Takes", selector: { number: { min: 0.2, max: 5, step: 0.1, mode: "box", unit_of_measurement: "s" } } }]
              )
            ]
          ] : []
        ]
      },
      {
        custom: "section",
        key: "sensors",
        title: "Sensors",
        secondary: m ? `${i.sensors.length}` : "Optional",
        schema: [
          { custom: "hint", text: "Values shown with the clock – the temperature outside, the power, what the doors say." },
          { custom: "list", list: "sensors" },
          ...m ? [
            { custom: "spot", name: "sensors_position", label: "Position on the screen", default: "bottom", compact: !0, helper: o ? "" : "In the middle: right under the clock" },
            _(
              {
                ...f("sensors_direction", [
                  ["auto", "Automatic by the place"],
                  ["row", "Side by side"],
                  ["column", "Under each other"]
                ]),
                label: "Direction"
              },
              ...!o && i.music ? [{ name: "sensors_on_player", label: "Over the player too", selector: { boolean: {} } }] : []
            ),
            { ...t("sensors_size", "Size", 1, 12, "Of the screen's shorter side"), selector: { number: { min: 1, max: 12, step: 0.5, mode: "slider", unit_of_measurement: "%" } } },
            t("sensors_gap", "Gap", 0, 400, "Of their text's size")
          ] : []
        ]
      },
      {
        custom: "section",
        key: "look",
        title: "Look",
        schema: [
          ...o ? [] : $(
            "Background",
            {
              ...f("background", [
                ["color", "One colour"],
                ["linear", "Gradient – linear"],
                ["radial", "Gradient – from the middle"],
                ["image", "Picture"],
                ["none", "None – the dashboard shows through"]
              ]),
              label: "Background"
            },
            ...d === "color" || d === "linear" || d === "radial" ? [{ ...k("background_color"), label: d === "color" ? "Background colour" : d === "radial" ? "Colour in the middle" : "First colour" }] : [],
            ...d === "linear" || d === "radial" ? [{ ...k("background_color_2"), label: d === "radial" ? "Colour at the edges" : "Second colour" }] : [],
            ...d === "linear" ? [{ name: "background_angle", label: "Direction", selector: { number: { min: 0, max: 360, step: 5, mode: "slider", unit_of_measurement: "°" } } }] : [],
            ...d === "image" ? [{ name: "image", label: "Picture", helper: "Upload one, pick it in the media library or enter its address, e.g. /local/wallpapers/night.jpg", selector: { media: { accept: ["image/*"], image_upload: !0, clearable: !0, hide_content_type: !0 } } }, t("image_dim", "Darken the picture", 0, 90)] : []
          ),
          ...$("Background", t("dim", "Dim the whole screen", 0, 95, "For the night: set it under At night")),
          ...o ? [] : $(
            "Digits",
            ...a ? [{ ...e("number_glass", "Digits material", "Default (liquid glass)"), helper: "Liquid glass (WebGL): rods of glass bent into the digits; any other: plain digits" }] : [],
            { ...k("number_color"), label: "Digits colour" },
            ...a && h && i.number_color && i.number_color !== "none" ? [t("number_tint", "Colour strength", 5, 100, "Low: a light tint in the glass")] : [],
            ...a ? [
              _(
                { ...f("number_weight", Ca), label: "Weight at rest" },
                ...h && (i.animate_number ?? "melt") === "melt" ? [{ ...f("morph_weight", [["", "As at rest"], ...Ca]), label: "Weight while changing", helper: "Half-way from one digit to the next" }] : []
              )
            ] : []
          ),
          ...o || !l ? [] : $("Panels", e("panel_glass", "Panels material", "Default (plain colour)"), { ...k("panel_color"), label: "Panels colour" }, t("panel_opacity", "Panels opacity", 0, 100), t("panel_radius", "Rounded corners", 0, 40)),
          ...o || n === "none" && (i.seconds ?? "none") !== "small" ? [] : $("Date", ...r ? [e("date_glass", "Date material", "None")] : [], { ...k("date_color"), label: "Date and small seconds colour" }),
          ...m ? $(
            "Sensors",
            { ...e("sensors_glass", "Pill material", "None (default)"), helper: "None: the text alone" },
            ...i.sensors_glass && i.sensors_glass !== "none" ? [{ ...k("sensors_color"), label: "Pill colour" }] : [],
            { ...k("sensors_text_color"), label: "Text colour" }
          ) : [],
          ...p ? $(
            "Player",
            { ...e("controls_glass", "Buttons and bars material") },
            { ...k("controls_color"), label: "Buttons colour" },
            { ...k("accent_color"), label: "Bars' fill colour", helper: "Default: the cover's colour" },
            { ...k("play_color"), label: "Play button colour" }
          ) : [],
          ...i.fullscreen ? $("Close button", e("close_glass", "Close button material", "Default (dark glass)"), { ...k("close_color"), label: "Close button colour" }) : [],
          ...Fe(i)
        ]
      },
      ...o ? [] : [{ custom: "section", key: "actions", title: "Actions", schema: re(i, ["tap_action"]) }],
      { custom: "section", key: "advanced", title: "Advanced", schema: [R("styles")] }
    ];
  },
  lists: [
    {
      name: "sensors",
      title: "Sensors",
      label: (i) => i.name ?? i.text ?? V(i.entity) ?? "Sensor",
      create: () => ({ entity: "" }),
      defaults: { hide_unavailable: !0, format: "state" },
      item: () => [
        { name: "entity", selector: { entity: {} } },
        _({ name: "name", label: "Name", helper: "Before the value", selector: { text: {} } }, { name: "icon", helper: "none: without one", selector: { icon: {} } }),
        _(
          f("format", [
            ["state", "State (default)"],
            ["number", "Number"],
            ["power", "Power W/kW"],
            ["energy", "Energy Wh/kWh"],
            ["data_rate", "Speed kB/s, MB/s"],
            ["duration", "Duration"],
            ["none", "Icon only"]
          ]),
          { name: "text", selector: { text: {} } }
        ),
        _({ name: "precision", selector: { number: { min: 0, max: 4, mode: "box" } } }, { name: "unit", selector: { text: {} } }),
        _({ ...k("color"), label: "Icon colour" }, { name: "hide_unavailable", selector: { boolean: {} } }),
        G("Visibility and rules", [R("visible"), R("rules")])
      ]
    }
  ]
}, Tr = {
  sidebarSections: ["lights", "scenes"],
  parts: ns,
  defaults: { active_color: "yellow", show_name: !0, show_light_name: !0, show_state: !0, layout: "bars", fill_style: "fade", fill_strength: 34, fill_source: "light" },
  form: (i) => [
    {
      custom: "section",
      key: "card",
      title: "Card",
      open: !0,
      schema: [
        _({ name: "name", selector: { text: {} } }, { name: "icon", selector: { icon: {} } }),
        _(
          {
            ...f("layout", [
              ["bars", "Bars – brightness slider"],
              ["buttons", "Round buttons (switches)"]
            ]),
            label: "Layout"
          },
          { name: "show_name", selector: { boolean: {} } }
        ),
        ...i.layout === "buttons" ? [] : [
          { name: "fill_height", label: "As tall as its place", helper: "The last light's drawer grows down to the card's foot", selector: { boolean: {} } },
          {
            ...f("drawers", [
              ["lit", "While the light is on"],
              ["always", "Always – the card keeps its height"],
              ["panel", "None – a button opens the light's settings from the right"]
            ]),
            label: "Drawers under the lights"
          }
        ]
      ]
    },
    {
      custom: "section",
      key: "lights",
      title: "Lights",
      open: !0,
      schema: [
        { custom: "list", list: "lights" },
        _(
          { name: "show_light_name", label: "Light name", selector: { boolean: {} } },
          ...i.layout === "buttons" ? [] : [{ name: "show_state", label: "Light state", selector: { boolean: {} } }]
        ),
        { ...k("active_color"), label: "Colour when on", group: "Icon" }
      ]
    },
    {
      custom: "section",
      key: "scenes",
      title: "Scenes",
      secondary: ao(i) ? "" : "Optional",
      open: !!ao(i),
      schema: [
        { custom: "hint", text: "Round buttons with a photo, in the drawer under a light's bar; under the whole card when not meant for one light." },
        // each light's own, then the card's
        ...(i.lights ?? []).map((e, t) => ({ custom: "list", list: "scenes", at: ["lights", t], title: e.name ?? V(e.entity) ?? `${t + 1}` })),
        { custom: "list", list: "scenes", title: "Under all the lights" }
      ]
    },
    {
      custom: "section",
      key: "look",
      title: "Look",
      schema: [
        ...$("Bar", _({ ...f("pill_glass", [["", "Default (flat)"], ...z]), label: "Bar (pill) material" }, { ...k("pill_color"), label: "Bar colour" })),
        ...$(
          "Icon",
          _(
            { ...f("icon_glass", [["", "Default (frosted)"], ...z]), label: "Icon material when off" },
            { ...f("icon_on_glass", [["", "Default (lit)"], ...z]), label: "Icon material when on" }
          )
        ),
        ...i.drawers === "panel" ? $(
          "Settings button",
          _(
            { ...f("settings_glass", [["", "Default (frosted)"], ...z]), label: "Settings button material", helper: "The round button at a bar's end" },
            { ...k("settings_color"), label: "Settings button colour" }
          )
        ) : [],
        ...$(
          "Bar",
          _(
            {
              ...f("fill_style", [
                ["fade", "Fading"],
                ["solid", "Solid"],
                ["glow", "Glowing towards the value"],
                ["none", "None"]
              ]),
              label: "Brightness fill"
            },
            { name: "fill_strength", label: "Fill strength (%)", selector: { number: { min: 5, max: 100, step: 1, mode: "slider" } } }
          ),
          _(
            {
              ...f("fill_source", [
                ["light", "The light's own colour"],
                ["accent", "Colour when on"]
              ]),
              label: "Fill colour from"
            },
            { ...k("fill_color"), label: "Fill colour" }
          )
        ),
        ...$("Icon", { ...k("icon_background"), label: "Icon background" }),
        ...$("Modes", _({ ...f("modes_glass", [["", "Default"], ...z]), label: "Picked mode material" }, { ...k("modes_color"), label: "Picked mode colour" })),
        ...$("Presets", _({ ...f("presets_glass", [["", "Default"], ...z]), label: "Picked preset material" }, { ...k("presets_color"), label: "Picked preset colour" })),
        // scene buttons: only when it has scenes (its own or a light's)
        ...ao(i) ? $("Scenes", _({ ...f("scenes_glass", [["", "Default"], ...z]), label: "Scene buttons material" }, { ...k("scenes_color"), label: "Scene buttons colour" })) : [],
        ...$("Drawer", _({ ...f("tray_glass", [["", "Default"], ...z]), label: "Drawer material" }, { ...k("tray_color"), label: "Drawer colour" }))
      ]
    },
    {
      custom: "section",
      key: "advanced",
      title: "Advanced",
      schema: [
        ...$("Card", { ...j, label: "Tile material" }),
        ...$("Buttons", { ...ve, label: "Bars and buttons material" }),
        R("styles")
      ]
    }
  ],
  lists: [
    {
      name: "lights",
      title: "Lights",
      label: (i) => i.name ?? V(i.entity) ?? "Light",
      create: () => ({ entity: "" }),
      item: (i) => [
        { name: "entity", selector: { entity: { domain: ["light", "switch", "scene"] } } },
        _({ name: "name", selector: { text: {} } }, { name: "icon", selector: { icon: {} } }),
        { name: "presets", selector: { entity: { domain: "select" } } },
        { name: "temperatures", label: "Warm, neutral and cool chips", helper: "Under the bar, also while it dims, instead of the temperature on the bar – a light with white temperature", selector: { boolean: {} } },
        G("Several lights as one", [
          { custom: "hint", text: "On while any is on; a tap switches all of them." },
          { name: "entities", selector: { entity: { domain: ["light", "switch"], multiple: !0 } } }
        ]),
        G("More", [
          { name: "off_scene", label: "Scene that switches it off", helper: "With a scene as the entity: together they act as one switch", selector: { entity: { domain: "scene" } } },
          R("levels"),
          R("preset_options"),
          ...re(i, ["hold_action"])
        ])
      ]
    },
    {
      name: "scenes",
      title: "Scenes",
      label: (i) => i.name ?? V(i.entity) ?? "Scene",
      create: () => ({ entity: "" }),
      item: () => [
        { name: "entity", selector: { entity: { domain: "scene" } } },
        _({ name: "name", selector: { text: {} } }, { name: "icon", selector: { icon: {} } }),
        { name: "image", label: "Photo", helper: "URL, e.g. /local/scenes/evening.jpg", selector: { text: {} } }
      ]
    }
  ]
};
function ao(i) {
  return (i.scenes ?? []).length + (i.lights ?? []).reduce((e, t) => e + (t.scenes ?? []).length, 0);
}
const Pr = {
  parts: as,
  defaults: { show_animation: !0, show_modes: !0 },
  form: (i) => [
    {
      custom: "section",
      key: "main",
      title: "Gas boiler",
      open: !0,
      schema: [
        { name: "name", selector: { text: {} } },
        { custom: "hint", text: "Pick what your boiler has: what has no entity is left out and the rest closes up." },
        {
          type: "expandable",
          name: "entities",
          title: "Scheme",
          expanded: !0,
          schema: [
            { name: "boiler", label: "Boiler running", selector: { entity: { domain: ["binary_sensor", "switch", "input_boolean"] } } },
            { name: "gas", label: "Gas used", helper: "The number in the gas node, in the sensor's own unit", selector: { entity: { domain: "sensor" } } },
            { name: "pump", label: "Circulation pump", selector: { entity: { domain: ["binary_sensor", "switch", "input_boolean"] } } },
            { name: "indoor", label: "Indoor temperature", selector: { entity: { domain: "sensor" } } },
            { name: "demand", label: "Heating demand", helper: "A ring around the house until the heat flows", selector: { entity: { domain: ["binary_sensor", "input_boolean"] } } }
          ]
        },
        {
          type: "expandable",
          name: "entities",
          title: "Hot water",
          schema: [
            { name: "dhw", label: "Hot water temperature", selector: { entity: { domain: "sensor" } } },
            { name: "dhw_active", label: "Heating the water", selector: { entity: { domain: ["binary_sensor", "switch", "input_boolean"] } } }
          ]
        },
        {
          type: "expandable",
          name: "entities",
          title: "Weather compensation",
          schema: [{ name: "outside", label: "Outside temperature", helper: "Shown over the boiler, which sets its heat by it", selector: { entity: { domain: "sensor" } } }]
        },
        {
          type: "expandable",
          name: "entities",
          title: "Manual block and hold",
          schema: [
            { name: "blocked", label: "Manual block", helper: "A badge on the boiler while on", selector: { entity: { domain: ["input_boolean", "binary_sensor", "switch"] } } },
            { name: "manual_hold", label: "Manual hold", helper: "A badge on the boiler while on", selector: { entity: { domain: ["input_boolean", "binary_sensor", "switch"] } } }
          ]
        }
      ]
    },
    {
      custom: "section",
      key: "modes",
      title: "Heating modes",
      secondary: "Optional",
      schema: [
        {
          type: "expandable",
          name: "entities",
          title: "Entity",
          expanded: !0,
          schema: [{ name: "mode", label: "Heating mode", helper: "A drop-down helper, a select or a thermostat: its options become the buttons", selector: { entity: { domain: ["input_select", "select", "climate"] } } }]
        },
        ...i.entities?.mode ? [
          { name: "show_modes", label: "Show the modes", selector: { boolean: {} } },
          ...i.show_modes === !1 ? [] : [{ ...f("modes_style", [["", "Automatic – a drop-down from five modes on"], ["buttons", "Buttons"], ["dropdown", "Drop-down"]]), label: "Shown as" }]
        ] : []
      ]
    },
    {
      custom: "section",
      key: "look",
      title: "Look",
      schema: [
        { name: "show_animation", label: "Animation", selector: { boolean: {} } },
        ...$("Modes", _({ ...f("modes_glass", [["", "Default"], ...z]), label: "Modes' track material" }, { ...k("modes_color"), label: "Track colour" })),
        ...$("Modes", _({ ...f("active_glass", [["", "Default"], ...z]), label: "Picked mode material" }, { ...k("active_color"), label: "Picked mode colour" })),
        ...$("Diagram", _({ ...k("gas_color"), label: "Gas node" }, { ...k("heating_color"), label: "Heating node" })),
        ...$("Diagram", _({ ...k("dhw_color"), label: "Hot water node" }, { ...k("idle_color"), label: "Idle nodes" })),
        j
      ]
    },
    G("Advanced", [R("styles")])
  ]
}, Lr = {
  parts: ss,
  defaults: { show_animation: !0, show_modes: !0, show_dhw_setpoint: !0, show_settings: !0 },
  form: [
    {
      custom: "section",
      key: "main",
      title: "Heat pump",
      open: !0,
      schema: [
        { name: "device", helper: "Its entities are found by name (Viessmann); set others below.", selector: { device: {} } },
        { name: "name", selector: { text: {} } }
      ]
    },
    {
      custom: "section",
      key: "show",
      title: "Show",
      schema: [
        _({ name: "show_animation", label: "Animation", selector: { boolean: {} } }, { name: "show_modes", label: "Heating mode", selector: { boolean: {} } }),
        _({ name: "show_dhw_setpoint", label: "Hot water − / +", selector: { boolean: {} } }, { name: "show_settings", label: "Settings drawer", selector: { boolean: {} } }),
        { name: "settings_open", label: "Settings open to start", selector: { boolean: {} } }
      ]
    },
    {
      custom: "section",
      key: "entities",
      title: "Entities",
      secondary: "Optional",
      schema: [
        { custom: "hint", text: "Any heat pump: pick what it has. What is found on the device is used unless set here; what has no entity is left out and the rest closes up." },
        {
          type: "expandable",
          name: "entities",
          title: "Scheme",
          schema: [
            { name: "outside", label: "Outside temperature", selector: { entity: { domain: "sensor" } } },
            { name: "supply", label: "Heating supply temperature", selector: { entity: { domain: "sensor" } } },
            { name: "return", label: "Return temperature", selector: { entity: { domain: "sensor" } } },
            { name: "dhw", label: "Hot water temperature", selector: { entity: { domain: "sensor" } } },
            { name: "compressor", label: "Compressor running", selector: { entity: { domain: ["binary_sensor", "switch", "input_boolean"] } } },
            { name: "pump", label: "Circulation pump", selector: { entity: { domain: ["binary_sensor", "switch"] } } },
            { name: "frost", label: "Frost protection", selector: { entity: { domain: ["binary_sensor", "switch"] } } },
            { name: "rod", label: "Heating rod running", selector: { entity: { domain: ["binary_sensor", "switch", "sensor"] } } },
            { name: "heating_active", label: "Heating the house", selector: { entity: { domain: ["binary_sensor", "sensor", "input_boolean"] } } },
            { name: "dhw_active", label: "Heating the water", selector: { entity: { domain: ["binary_sensor", "sensor", "input_boolean"] } } },
            { name: "phase", label: "Compressor phase", selector: { entity: { domain: "sensor" } } }
          ]
        },
        {
          type: "expandable",
          name: "entities",
          title: "Controls",
          schema: [
            { name: "climate", label: "Heating (climate)", selector: { entity: { domain: "climate" } } },
            { name: "water_heater", label: "Hot water (water heater)", selector: { entity: { domain: "water_heater" } } },
            { name: "dhw_mode", label: "Hot water mode", selector: { entity: { domain: ["select", "input_select"] } } },
            { name: "curve_shift", label: "Heating curve shift", selector: { entity: { domain: ["number", "input_number"] } } },
            { name: "curve_slope", label: "Heating curve slope", selector: { entity: { domain: ["number", "input_number"] } } }
          ]
        },
        {
          type: "expandable",
          name: "entities",
          title: "Service",
          schema: [
            { name: "compressor_starts", label: "Compressor starts", selector: { entity: { domain: "sensor" } } },
            { name: "compressor_hours", label: "Compressor hours", selector: { entity: { domain: "sensor" } } },
            { name: "rod_starts", label: "Heating rod starts", selector: { entity: { domain: "sensor" } } },
            { name: "rod_hours", label: "Heating rod hours", selector: { entity: { domain: "sensor" } } },
            { name: "pressure", label: "Pressure", selector: { entity: { domain: "sensor" } } },
            { name: "flow", label: "Flow", selector: { entity: { domain: "sensor" } } }
          ]
        }
      ]
    },
    {
      custom: "section",
      key: "look",
      title: "Look",
      schema: [
        ...$("Modes", _({ ...f("modes_glass", [["", "Default"], ...z]), label: "Modes' track material" }, { ...k("modes_color"), label: "Track colour" })),
        ...$("Modes", _({ ...f("active_glass", [["", "Default"], ...z]), label: "Picked mode material" }, { ...k("active_color"), label: "Picked mode colour" })),
        ...$("− / + buttons", _({ ...f("buttons_glass", [["", "Default"], ...z]), label: "− / + buttons material" }, { ...k("buttons_color"), label: "Buttons colour" })),
        ...$("Diagram", _({ ...k("outside_color"), label: "Outside node" }, { ...k("heating_color"), label: "Heating node" })),
        ...$("Diagram", _({ ...k("dhw_color"), label: "Hot water node" }, { ...k("rod_color"), label: "Heating rod" })),
        ...$("Diagram", { ...k("idle_color"), label: "Idle nodes" }),
        j
      ]
    },
    G("Advanced", [R("styles")])
  ]
}, Dr = {
  parts: Vi,
  defaults: { layout: "bars", kind: "auto", fill_ink: "auto", pause_glass: "dark", positions_glass: "none", tilts_glass: "dark", fill_style: "fade", fill_strength: 34, show_icon: !0, show_bar_text: !0, show_title: !0, show_positions: !0, percent_only: !1 },
  form: (i) => [
    {
      custom: "section",
      key: "blind",
      title: "Blind",
      open: !0,
      schema: [
        { name: "entity", selector: { entity: { domain: ["cover", "number", "input_number"] } } },
        {
          ...f("layout", [
            ["bars", "Bars – position and slats"],
            ["vertical", "Vertical – the bars standing up, a tall narrow tile"]
          ]),
          label: "Layout"
        },
        {
          ...f("kind", [
            ["auto", "Automatic (by the entity)"],
            ["blind", "Blind with tilting slats"],
            ["roller", "Blind or shutter without tilt"],
            ["gate", "Gate, garage door, window…"],
            ["desk", "Desk (a number: its height)"]
          ]),
          label: "Kind"
        },
        _({ name: "name", selector: { text: {} } }, { name: "icon", selector: { icon: {} } }),
        { name: "percent_only", label: "Percentages only", helper: "The bars show only the percentage", selector: { boolean: {} } },
        { name: "show_title", label: "Show the title – icon, name and state", helper: "Off, and with the pause button hidden too, the card is just its bars", selector: { boolean: {} } },
        ...$("Bars", _({ ...k("active_color"), label: i.kind === "gate" ? "Colour when open" : "Colour when down" })),
        ...$("Pause button", { ...k("pause_color"), label: "Pause ring colour" }),
        ...i.layout === "vertical" ? $("Card", { ...k("color"), label: "Card colour", helper: "A gradient, lighter at the top – empty: the card's glass" }) : []
      ]
    },
    {
      custom: "section",
      key: "positions",
      title: "Positions",
      secondary: (i.positions ?? []).length ? "" : i.kind === "gate" ? "Close and Open" : "Up and Down",
      schema: [
        {
          custom: "hint",
          text: i.kind === "gate" ? "Quick choices on the bar: a script is run, or a position 0–100 % set (100 = open). None = Close and Open." : "Quick choices under the blind: a script is run, or a position 0–100 % set. None = Up and Down."
        },
        { name: "show_positions", label: "Show the position buttons on the bar", helper: "The button at the start of the bar goes all the way up or down (a gate: open or closed) either way, or stops it while it moves", selector: { boolean: {} } },
        ...i.show_positions === !1 ? [] : [{ custom: "list", list: "positions" }]
      ]
    },
    // the slats: a blind's only (automatic: the card shows them when the entity tilts)
    ...i.kind === "roller" || i.kind === "gate" ? [] : [
      {
        custom: "section",
        key: "tilts",
        title: "Slats",
        secondary: i.slats === "none" ? "Hidden" : i.slats === "bar" ? "Bar only" : (i.tilts ?? []).length ? "" : "Close, Half, Open",
        schema: [
          {
            ...f("slats", [
              ["full", "Bar and quick tilts"],
              ["bar", "Bar only"],
              ["none", "Hidden"]
            ]),
            label: "Slats"
          },
          ...i.slats === "none" || i.slats === "bar" ? [] : [
            { custom: "hint", text: "Tilts of the slats in the drawer: a script, or a value 0–100 % (0 = shut, 100 = open)." },
            { custom: "list", list: "tilts" }
          ]
        ]
      }
    ],
    {
      custom: "section",
      key: "pause",
      title: "Automation pause",
      secondary: i.pause ? "" : "Optional",
      schema: [
        { custom: "hint", text: "The room's automation pause: shown with the time left as a ring." },
        _(
          { name: "pause", selector: { entity: { domain: ["switch", "input_boolean"] } } },
          { name: "pause_duration", selector: { number: { min: 60, max: 86400, mode: "box", unit_of_measurement: "s" } } }
        ),
        { name: "hide_pause", label: "Hide the pause button", selector: { boolean: {} } }
      ]
    },
    {
      custom: "section",
      key: "look",
      title: "Look",
      schema: [
        ...$("Bars", { ...ve, label: "Material of the bars" }),
        ...$("Bars", _({ ...f("bar_glass", [["", i.layout === "vertical" ? "Default (flat)" : "Default"], ...z]), label: "Position bar material" }, { ...k("bar_color"), label: "Position bar colour" })),
        ...$("Bars", _({ ...f("slats_glass", [["", i.layout === "vertical" ? "Default (flat)" : "Default"], ...z]), label: "Slats bar material" }, { ...k("slats_color"), label: "Slats bar colour" })),
        ...$(
          "Bars",
          _(
            {
              ...f("fill_style", [
                ["fade", "Fading"],
                ["solid", "Solid"],
                ["glow", "Glowing towards the value"],
                ["none", "None"]
              ]),
              label: "Fill"
            },
            { name: "fill_strength", label: "Fill strength (%)", selector: { number: { min: 5, max: 100, step: 1, mode: "slider" } } }
          ),
          { ...k("fill_color"), label: "Fill colour" }
        ),
        ...$("Icon", { name: "show_icon", label: "Show the icon on the bar", selector: { boolean: {} } }),
        ...$("Bars", { name: "show_bar_text", label: "Show the state on the bar", helper: "Off: the state and percentage go under the name", selector: { boolean: {} } }),
        ...$("Icon", _({ ...f("icon_glass", [["", "Default"], ...z]), label: "Icon material when up" }, { ...f("icon_on_glass", [["", "Default"], ...z]), label: "Icon material when down" })),
        ...$("Icon", { ...k("icon_background"), label: "Icon background" }),
        ...$("Drawer", _({ ...f("tray_glass", [["", "Default"], ...z]), label: "Drawer material" }, { ...k("tray_color"), label: "Drawer colour" })),
        ...i.layout === "vertical" ? [
          ...$("Icon", _({ ...f("buttons_glass", [["", "Default (frosted)"], ...z]), label: "Round buttons material" }, { ...k("buttons_color"), label: "Round buttons colour" })),
          ...$("Bars", {
            ...f("fill_ink", [
              ["auto", "Automatic – by the fill's colour"],
              ["light", "Light"],
              ["dark", "Dark"]
            ]),
            label: "Text and icons on the fill"
          })
        ] : [],
        ...$("Pause button", _({ ...f("pause_glass", He), label: "Pause button material" }, { ...k("pause_button_color"), label: "Pause button colour" })),
        ...$("Quick choices", _({ ...f("positions_glass", He), label: "Position buttons material" }, { ...f("tilts_glass", He), label: "Tilt buttons material" })),
        ...$("Quick choices", { ...k("choices_color"), label: "Quick choice buttons' colour" })
      ]
    },
    { custom: "section", key: "advanced", title: "Advanced", schema: [{ ...j, group: "Card" }, R("styles")] }
  ],
  lists: [
    { name: "positions", title: "Positions", label: (i) => i.name ?? i.icon ?? "Position", create: () => ({ name: "", value: 50 }), item: () => Ci },
    { name: "tilts", title: "Slats", label: (i) => i.name ?? "Tilt", create: () => ({ name: "", value: 50 }), item: () => Er, initial: () => $s() }
  ]
}, Ci = [
  _({ name: "name", selector: { text: {} } }, { name: "icon", selector: { icon: {} } }),
  { name: "script", label: "Script", helper: "Run instead of setting a value", selector: { entity: { domain: "script" } } },
  { name: "value", label: "Value", selector: { number: { min: 0, max: 100, mode: "slider", unit_of_measurement: "%" } } }
], Er = [
  _({ name: "name", selector: { text: {} } }, { name: "icon", helper: "Empty = the slats drawn as this tilt sets them", selector: { icon: {} } }),
  ...Ci.slice(1)
], He = z, zr = (i) => ({
  custom: "section",
  key: "titles",
  title: "Title",
  schema: [
    _({ name: "title", label: "Title", helper: i, selector: { text: {} } }, { name: "show_title", label: "Show the title", selector: { boolean: {} } })
  ]
}), Rr = {
  name: "sheet_glass",
  selector: { select: { mode: "dropdown", options: [{ value: "", label: "Its own glass" }, ...j.selector.select.options.filter((i) => i.value)] } }
}, Br = "Calendars whose all-day events are days off: the Holiday integration's public holidays, a calendar of your holidays… An alarm on weekdays doesn't ring on them, an alarm with a weekend day rings on them as on a weekend (each alarm can turn that off in its settings). Events with a time – a meeting at 6:00 – don't count.", Mr = {
  parts: Gi,
  defaults: { display: "modal", style: "photo", snooze: 10 },
  form: (i) => [
    {
      custom: "section",
      key: "ring",
      title: "When an alarm rings",
      open: !0,
      schema: [
        { custom: "hint", text: "Invisible until an alarm of the Glass alarms card rings: then Snooze (a tap, or a swipe up) and slide to stop. Put it once on the dashboard. See the documentation: Alarm ringing." },
        {
          ...f("display", [
            ["modal", "Modal over the dashboard"],
            ["popup", "Bubble Card pop-up (opens it)"],
            ["card", "In this card (the one inside the pop-up)"]
          ]),
          label: "Show as",
          helper: "Modal needs nothing else. A Bubble Card pop-up: this card opens it – put a second one into the pop-up, shown as In this card"
        },
        ...i.display === "popup" ? [
          { name: "popup", label: "The pop-up's hash", helper: "#alarm – the Bubble Card pop-up to open", selector: { text: {} } }
        ] : [],
        ...i.display === "card" ? [{ name: "height", label: "Height", helper: "100% – the whole pop-up (its size: over the dashboard or the whole screen)", selector: { text: {} } }] : [],
        {
          ...f("snooze", [
            ["5", "5 minutes"],
            ["9", "9 minutes"],
            ["10", "10 minutes"],
            ["15", "15 minutes"]
          ]),
          label: "Snooze"
        },
        ...i.display === "card" || i.inline ? [{ name: "preview", label: "Show a sample", helper: "While nothing rings – to see its look", selector: { boolean: {} } }] : []
      ]
    },
    {
      custom: "section",
      key: "look",
      title: "Look",
      schema: [
        {
          ...f("style", [
            ["photo", "A morning photo under liquid glass"],
            ["simple", "Simple: the time and the buttons on glass"]
          ]),
          label: "Layout"
        },
        ...i.style !== "simple" ? [
          { name: "image", label: "Photo", helper: "Empty = the cards' own morning photo", selector: { text: {} } },
          _({ ...f("panel_glass", [["", "Default"], ...z]), label: "Glass over the photo" }, { ...k("panel_color"), label: "Its colour" }),
          { name: "night_image", label: "Photo at night", helper: "While the sun is below the horizon (sun.sun). Empty = the cards' own night photo, none = the day photo all the time", selector: { text: {} } },
          ...i.night_image !== "none" ? [_({ ...f("night_panel_glass", [["", "Default"], ...z]), label: "Glass at night" }, { ...k("night_panel_color"), label: "Its colour" })] : []
        ] : [],
        _({ ...f("controls_glass", [["", "Default"], ...z]), label: "Buttons' material" }, { ...k("controls_color"), label: "Buttons' colour" })
      ]
    }
  ]
}, Nr = {
  sidebarSections: ["alarms", "holidays", "sound"],
  parts: Ki,
  defaults: { show_next: !0, next_place: "below", layout: "list" },
  form: (i) => [
    {
      custom: "section",
      key: "alarms",
      title: "Alarms",
      open: !0,
      schema: [
        { custom: "hint", text: "+ in the card creates an alarm with its own helpers and an automation from the Glass alarm blueprint (administrators). Each alarm's time, days, speakers and sound are set in the card. See the documentation: Alarm." },
        { name: "title", label: "Title", helper: "Empty = none, only +", selector: { text: {} } },
        {
          ...f("layout", [
            ["list", "A list of all the alarms"],
            ["carousel", "One alarm, the others a swipe away"]
          ]),
          label: "Layout"
        },
        { name: "show_next", label: "When the soonest alarm rings", helper: "Above the alarms: Alarm in 3 days, Mon 16. 11. 6:30", selector: { boolean: {} } },
        ...i.show_next === !1 ? [] : [
          {
            ...f("next_place", [
              ["below", "Centred, under the title"],
              ["head", "As the heading, beside +"]
            ]),
            label: "Where it says so"
          }
        ],
        {
          ...f("minute_step", [
            ["1", "Every minute"],
            ["5", "5 minutes"],
            ["10", "10 minutes"],
            ["15", "15 minutes"],
            ["30", "30 minutes"]
          ]),
          label: "Minutes in the picker"
        },
        ...$("Alarms", { ...k("active_color"), label: "Colour when on" })
      ]
    },
    {
      custom: "section",
      key: "holidays",
      title: "Days off",
      secondary: (i.skip_calendars ?? []).length ? "" : "Optional",
      schema: [
        { custom: "hint", text: Br },
        { name: "skip_calendars", label: "Calendars with days off", selector: { entity: { domain: "calendar", multiple: !0 } } }
      ]
    },
    {
      custom: "section",
      key: "sound",
      title: "Speakers and sound",
      secondary: i.players?.length || i.sounds?.length ? "" : "Optional",
      schema: [
        { name: "players", label: "Speakers offered", helper: "Empty = every media player", selector: { entity: { domain: "media_player", multiple: !0 } } },
        { name: "tap_opens_panel", label: "A tap opens the alarms from the right", helper: "Anywhere on the card but its + and the alarms themselves", selector: { boolean: {} } },
        { name: "only_players", label: "Only alarms ringing on", helper: "A room's card: its own speakers – empty = every alarm", selector: { entity: { domain: "media_player", multiple: !0 } } },
        { custom: "hint", text: "Sounds offered beside the cards' own melody – in YAML: sounds: [{ name: Radio, url: https://… }]." }
      ]
    },
    {
      custom: "section",
      key: "look",
      title: "Look",
      schema: [
        ...$("Alarms", _({ ...f("list_glass", [["", "Default"], ...z]), label: "Alarms' group material" }, { ...k("list_color"), label: "Alarms' group colour" })),
        ...$("Alarms", { ...k("days_color"), label: "Days it rings on" }),
        ...$("Switches", _({ ...f("switch_glass", [["", "Plain track"], ...z]), label: "Switch material when off" }, { ...k("switch_color"), label: "Switch colour when on" })),
        ...$("+ button", _({ ...f("add_glass", [["", "Default"], ...z]), label: "+ button material" }, { ...k("add_color"), label: "+ button colour" })),
        ...$("Settings window", _({ ...Rr, label: "Window material" }, { ...k("sheet_color"), label: "Window colour" })),
        ...$("Settings window", _({ ...f("controls_glass", [["", "Default"], ...z]), label: "Controls' material" }, { ...k("controls_color"), label: "Controls' colour" }))
      ]
    },
    { custom: "section", key: "advanced", title: "Advanced", schema: [{ ...j, group: "Card" }, R("styles")] }
  ]
}, Wr = {
  kind: "requires",
  name: "WebRTC Camera",
  url: "https://github.com/AlexxIT/WebRTC",
  author: "AlexxIT",
  author_url: "https://github.com/AlexxIT",
  note: "Plays the live picture (RTSP through go2rtc); its settings go through this card."
}, Ir = {
  kind: "inspired",
  name: "Advanced Camera Card (Frigate card)",
  url: "https://github.com/dermotduffy/advanced-camera-card",
  author: "dermotduffy",
  author_url: "https://github.com/dermotduffy",
  note: "Frigate's recordings next to the live picture, played in its place."
}, Oa = (i) => [
  ...i ? [] : [{ name: "url", label: "Live picture: RTSP or go2rtc stream", helper: "Played by WebRTC Camera (HACS). Empty: the camera entity's own stream", selector: { text: {} } }],
  {
    name: "poster",
    label: "Picture before the stream runs",
    helper: i ? "An image's URL or a camera / image entity" : "An image's URL or a camera / image entity – default: the camera's own picture",
    selector: { text: {} }
  },
  _(
    { name: "mode", label: "Ways to play (in order)", helper: "webrtc,mse,hls,mjpeg", selector: { text: {} } },
    { name: "media", label: "Media", helper: "video,audio (microphone: talk back)", selector: { text: {} } }
  ),
  _(
    { name: "server", label: "go2rtc server", helper: "Default: the WebRTC integration's", selector: { text: {} } },
    { name: "intersection", label: "Plays when this much is seen", helper: "0–1, default 0.75; 0 = always", selector: { number: { min: 0, max: 1, step: 0.05, mode: "box" } } }
  ),
  _({ name: "muted", label: "Muted", selector: { boolean: {} } }, { name: "ui", label: "Its own controls", selector: { boolean: {} } }),
  _({ name: "background", label: "Plays when not seen", selector: { boolean: {} } }, { name: "poster_remote", label: "Poster from go2rtc", selector: { boolean: {} } }),
  { name: "title", label: "Its title", selector: { text: {} } },
  { custom: "hint", text: "Pan / tilt, shortcuts, digital zoom, more streams and its CSS – in YAML, as in its documentation." },
  R("ptz"),
  R("shortcuts"),
  R("digital_ptz"),
  R("streams"),
  R("style")
], qr = {
  parts: ys,
  defaults: { layout: "card", keypad: "ask", keyboard: !0, close_popup: !0, show_sensors: !0, drawer: !0, drawer_style: "pill", sensor_items: "list" },
  form: [
    { custom: "hint", text: "Any alarm (alarm_control_panel). With Alarmo it also shows which modes can be armed now, the exact countdown and a wrong code, and offers skip delay and arm anyway." },
    { name: "entity", selector: { entity: { domain: "alarm_control_panel" } } },
    {
      ...f("layout", [
        ["card", "The whole panel"],
        ["header", "Only the mode buttons (for a pop-up header)"],
        ["keypad", "Only the keypad (for a pop-up of its own)"]
      ]),
      label: "Layout"
    },
    { name: "height", label: "Height", helper: "Layout keypad: 100% – the whole pop-up (its size: over the dashboard or the whole screen)", selector: { text: {} } },
    _(
      { name: "labels", label: "Names on the header's buttons", helper: "Off: round icons only (a phone)", selector: { boolean: {} } },
      { ...f("align", [["start", "At the start"], ["end", "At the end"], ["stretch", "Across the whole width"]]), label: "Header's buttons" }
    ),
    {
      name: "keypad_popup",
      label: "Keypad in a pop-up",
      helper: "The #hash of a Bubble Card pop-up with the keypad (layout: keypad). Empty: over the screen",
      selector: { text: {} }
    },
    _({ name: "name", selector: { text: {} } }, { ...f("keypad", [["ask", "When an action needs it (over the screen)"], ["auto", "Whenever a code is needed (in the card)"], ["always", "Always"], ["never", "Never"]]), label: "Keypad" }),
    {
      name: "modes",
      label: "Arm buttons",
      helper: "Default: the modes the alarm supports",
      selector: {
        select: {
          multiple: !0,
          options: [
            { value: "away", label: "Away" },
            { value: "home", label: "Home" },
            { value: "night", label: "Night" },
            { value: "vacation", label: "Vacation" },
            { value: "custom_bypass", label: "Custom" }
          ]
        }
      }
    },
    _(
      { name: "keyboard", label: "Physical keypad types into it", helper: "A USB / Bluetooth keypad or keyboard: digits, Enter, Backspace, Esc", selector: { boolean: {} } },
      { name: "close_popup", label: "Close the pop-up when it's over", helper: "In a Bubble Card pop-up: closes once the alarm is disarmed or armed", selector: { boolean: {} } }
    ),
    _(
      { name: "show_sensors", label: "Open and bypassed sensors", helper: "Under the state: what's open, what started it", selector: { boolean: {} } },
      { name: "drawer", label: "Sensors' drawer", helper: "A bar that says what's open; a tap shows every sensor", selector: { boolean: {} } }
    ),
    { name: "sensors", label: "Sensors", helper: "Default: Alarmo's sensors of this alarm", selector: { entity: { multiple: !0, domain: "binary_sensor" } } },
    _(
      { ...f("drawer_style", [["pill", "A pill with an arrow"], ["bar", "A bar with a round button"]]), label: "Drawer's bar" },
      { ...f("sensor_items", [["list", "Rows"], ["pills", "Pills"]]), label: "Sensors in the drawer" }
    ),
    {
      custom: "section",
      key: "look",
      title: "Look",
      schema: [
        { ...j, group: "Card" },
        { ...we("glass_tint", "Glass color"), group: "Card" },
        { ...ve, group: "Buttons" },
        ...$("Bar", _({ ...f("bar_glass", [["", "Control glass (default)"], ...z]), label: "Bar material" }, { ...k("bar_color"), label: "Bar colour" })),
        ...$("Mode buttons", _({ ...f("buttons_glass", [["", "Default"], ...z]), label: "Buttons' material" }, { ...k("buttons_color"), label: "Buttons' colour" })),
        ...$(
          "Round button, Arm anyway",
          _({ ...f("actions_glass", [["", "Control glass (default)"], ...z]), label: "Material" }, { ...k("actions_color"), label: "Colour" })
        ),
        ...$(
          "Header: the button in force",
          _({ ...f("active_glass", [["", "Dark (default)"], ...z]), label: "Material" }, { ...k("active_color"), label: "Colour" })
        ),
        ...$("Keypad", _({ ...f("keys_glass", [["", "Control glass (default)"], ...z]), label: "Keys' material" }, { ...k("keys_color"), label: "Keys' colour" })),
        ...$("Sensors' drawer", _({ ...f("tray_glass", [["", "Default"], ...z]), label: "Drawer material" }, { ...k("tray_color"), label: "Drawer colour" })),
        ...$("Sensors", _({ ...f("sensors_glass", [["", "Control glass (default)"], ...z]), label: "Pills' material" }, { ...k("sensors_color"), label: "Pills' colour" })),
        ...$("Message", _({ ...f("message_glass", [["", "Default"], ...z]), label: "Message material" }, { ...k("message_color"), label: "Message colour" }))
      ]
    },
    G("Advanced", [R("styles")])
  ]
}, Hr = {
  parts: Xi,
  credits: [Wr, Ir],
  defaults: {
    layout: "auto",
    aspect_ratio: "16/9",
    fit: "cover",
    controls: "below",
    severity: "all",
    hours: 48,
    return_after: 30,
    show_live: !0,
    show_events: !0,
    show_controls: !0,
    show_detections: !0,
    show_timeline: !1,
    show_severity: !0,
    show_fullscreen: !0,
    zoom: !0,
    sticky: !0,
    badge_position: "top-left"
  },
  form: (i) => [
    {
      custom: "section",
      key: "view",
      title: "Layout",
      open: !0,
      schema: [
        {
          ...f("layout", [
            ["auto", "By the card's width"],
            ["side", "Recordings beside the picture"],
            ["stacked", "Picture above the recordings (phone)"]
          ]),
          label: "Layout"
        },
        _(
          { ...f("aspect_ratio", [["16/9", "16 : 9"], ["4/3", "4 : 3"], ["1/1", "1 : 1"], ["9/16", "9 : 16 (doorbell)"]]), label: "Picture shape" },
          { ...f("fit", [["cover", "Fill (crop the edges)"], ["contain", "Whole picture"]]), label: "Picture fit" }
        ),
        { ...f("controls", [["below", "Under the picture"], ["overlay", "On the picture"]]), label: "Camera's entities" },
        _(
          ...i.layout === "stacked" ? [] : [{ name: "list_width", label: "Recordings' column", helper: "Default as a dashboard's left side: minmax(320px, 0.36fr)", selector: { text: {} } }],
          { name: "list_columns", label: "Thumbnails in a row", helper: "Empty = as many as fit", selector: { number: { min: 1, max: 6, mode: "box" } } }
        ),
        { name: "height", label: "Card height", helper: "Empty = as tall as the picture; fill = down to the dock / the screen's bottom; or CSS, e.g. 640px – the recordings fill it and scroll", selector: { text: {} } },
        {
          ...f("badge_position", [
            ["top-left", "Top left"],
            ["top-right", "Top right"],
            ["bottom-left", "Bottom left"],
            ["bottom-right", "Bottom right"]
          ]),
          label: "Where Live sits on the picture"
        },
        ...i.layout === "side" ? [] : [{ name: "sticky", label: "Picture stays at the top while the recordings scroll", selector: { boolean: {} } }]
      ]
    },
    {
      custom: "section",
      key: "parts",
      title: "Parts",
      schema: [
        _({ name: "show_live", label: "Live picture", selector: { boolean: {} } }, { name: "show_events", label: "Recordings", selector: { boolean: {} } }),
        _(
          { name: "show_switcher", label: "Camera switch", helper: "Default: only when no camera is switched elsewhere (its `active`, e.g. a pop-up header's buttons)", selector: { boolean: {} } },
          { name: "show_controls", label: "Camera's entities", selector: { boolean: {} } }
        ),
        _({ name: "show_detections", label: "What it sees now", selector: { boolean: {} } }, { name: "show_timeline", label: "Time line", selector: { boolean: {} } }),
        _(
          { name: "show_severity", label: "Alerts / detections switch", helper: "Above the recordings: All · Alerts · Detections", selector: { boolean: {} } },
          { name: "show_fullscreen", label: "Full-screen button", selector: { boolean: {} } }
        ),
        ...i.show_severity === !1 ? [] : [{ ...f("severity_position", [["top", "Above the recordings"], ["bottom", "Under the recordings"]]), label: "Where the switch sits" }],
        _(
          { name: "zoom", label: "Zoom into the picture", helper: "Mouse wheel or two fingers; a double tap back", selector: { boolean: {} } },
          { name: "show_today", label: '"Today" heading', helper: "Off: today's recordings start right at the top", selector: { boolean: {} } }
        )
      ]
    },
    {
      custom: "section",
      key: "frigate",
      title: "Recordings (Frigate)",
      schema: [
        { custom: "hint", text: "Recordings come from the Frigate integration (HACS) – Frigate's own cameras find them by themselves." },
        _(
          { ...f("severity", [["all", "Alerts and detections"], ["alert", "Alerts only"], ["detection", "Detections only"]]), label: "Which" },
          { name: "hours", label: "Hours back", selector: { number: { min: 1, max: 720, mode: "box" } } }
        ),
        _(
          { name: "return_after", label: "Back to live after (s)", helper: "After a recording ended or was paused; 0 = stay", selector: { number: { min: 0, max: 600, mode: "box" } } },
          { name: "all_cameras", label: "Every camera's recordings", selector: { boolean: {} } }
        )
      ]
    },
    {
      custom: "section",
      key: "look",
      title: "Look",
      schema: [
        ...$("Recordings", _({ ...f("list_glass", [["", "Default"], ...z]), label: "Recordings' material" }, { ...k("list_color"), label: "Recordings' colour" })),
        ...$("Recordings", _({ ...f("label_glass", [["", "Default"], ...z]), label: "Labels' material" }, { ...k("label_color"), label: "Labels' colour" })),
        ...$("Recordings", _({ ...k("alert_color"), label: "Alerts' colour" }, { ...k("selected_color"), label: "The one playing" }, { ...k("event_color"), label: "Other recordings on the time line" })),
        ...$("On the picture", _({ ...f("badge_glass", [["", "Default"], ...z]), label: "Live / time material" }, { ...k("badge_color"), label: "Live / time colour" })),
        ...$("On the picture", _({ ...f("seen_glass", [["", "Default"], ...z]), label: "What it sees – material" }, { ...k("seen_color"), label: "What it sees – colour" })),
        ...$("Player", _({ ...f("player_glass", [["", "Default"], ...z]), label: "Player's material" }, { ...k("player_color"), label: "Player's colour" })),
        ...$("Cameras", _({ ...f("switcher_glass", [["", "Default"], ...z]), label: "Camera switch material" }, { ...k("switcher_color"), label: "Camera switch colour" })),
        ...$("Camera's entities", _({ ...f("controls_glass", [["", "Default"], ...z]), label: "Pills' material" }, { ...k("controls_color"), label: "Pills' colour" })),
        ...$("Time line", _({ ...f("timeline_glass", [["", "Default"], ...z]), label: "Time line material" }, { ...k("timeline_color"), label: "Time line colour" }))
      ]
    },
    {
      custom: "section",
      key: "advanced",
      title: "Advanced",
      schema: [{ ...j, group: "Card" }, R("styles")]
    },
    {
      custom: "section",
      key: "webrtc",
      title: "Live picture (WebRTC Camera)",
      schema: [{ custom: "hint", text: "WebRTC Camera's settings for every camera – a camera's own (in its list item) win." }, ...Oa(!0)]
    }
  ],
  lists: [
    {
      name: "cameras",
      title: "Cameras",
      label: (i) => i.name ?? V(i.camera) ?? "Camera",
      create: () => ({ camera: "" }),
      item: () => [
        { name: "camera", label: "Camera", selector: { entity: { domain: "camera" } } },
        _({ name: "name", label: "Name", selector: { text: {} } }, { name: "icon", label: "Icon", selector: { icon: {} } }),
        { custom: "hint", text: "Entities under the picture (a light, night vision…) – as the status bar's pills: an entity, or { entity, dropdown: true, rules: … }." },
        R("items"),
        { custom: "hint", text: "Optional: shown while a condition holds (switched elsewhere, e.g. a pop-up header's buttons) – { entity: input_boolean.camera_1, state: on }." },
        R("active"),
        ...Oa(!1),
        { custom: "hint", text: "Optional: any other card as the live picture; Frigate's camera name when it differs." },
        R("live_card"),
        { name: "frigate_camera", label: "Frigate camera name", selector: { text: {} } }
      ]
    }
  ]
}, jr = {
  parts: Do,
  defaults: { show_title: !0, show_state: !0 },
  form: (i) => [
    {
      custom: "section",
      key: "main",
      title: "Automation",
      open: !0,
      schema: [
        { name: "entity", label: "Automation", helper: "Or any switch / input_boolean", selector: { entity: { domain: ["automation", "switch", "input_boolean"] } } },
        _({ name: "icon", selector: { icon: {} } }, { name: "show_state", label: "On / Off beside the switch", selector: { boolean: {} } }),
        ...$("Switch", { ...k("color"), label: "Colour when on" })
      ]
    },
    {
      custom: "section",
      key: "look",
      title: "Look",
      schema: [{ ...f("switch_glass", [["", "Plain track"], ...He]), label: "Switch material", group: "Switch" }]
    },
    {
      custom: "section",
      key: "pause",
      title: "Switching off for a while",
      secondary: i.pause_for ? "" : "Optional",
      schema: [
        {
          custom: "hint",
          text: "Three helpers of your own: a dropdown (input_select) with how long – e.g. 1 hour, Until tomorrow, Until a time, For good – a date and time when it comes back, and a time for “until a time”. The card shows and sets them; switching back on is a small automation in HA. See the documentation: Automation cards."
        },
        { name: "pause_for", label: "How long (input_select)", selector: { entity: { domain: "input_select" } } },
        _(
          { name: "resume_at", label: "Comes back at (input_datetime)", selector: { entity: { domain: "input_datetime" } } },
          { name: "pause_until", label: "Time for “until” (input_datetime)", selector: { entity: { domain: "input_datetime" } } }
        )
      ]
    },
    zr("Empty = the automation's name"),
    { custom: "section", key: "advanced", title: "Advanced", schema: [R("styles")] }
  ]
}, Fr = {
  parts: Do,
  defaults: { show_title: !0, show_compass: !0, show_details: !0, layout: "side", compass_glass: "watch", sun_style: "icon", show_letters: !0, show_ticks: !0, size: 124, ring_width: 9 },
  form: (i) => [
    {
      custom: "section",
      key: "main",
      title: "What it shows",
      open: !0,
      schema: [
        _({ name: "sun", label: "Sun", selector: { entity: { domain: "sun" } } }, { name: "light", label: "Light outside (lx)", selector: { entity: { domain: "sensor" } } }),
        _(
          { name: "shading", label: "Shading decision", helper: "A sensor: open / min / mid / max", selector: { entity: {} } },
          { name: "target_tilt", label: "Target tilt", selector: { entity: {} } }
        ),
        _({ name: "show_compass", label: "Compass", selector: { boolean: {} } }, { name: "show_details", label: "Text beside it", selector: { boolean: {} } }),
        _({ name: "title", label: "Title", helper: "Empty = Current state", selector: { text: {} } }, { name: "show_title", label: "Show the title", selector: { boolean: {} } })
      ]
    },
    {
      custom: "section",
      key: "azimuth",
      title: "Shading azimuth",
      secondary: i.azimuth_from !== void 0 ? "" : "Optional",
      schema: [
        {
          custom: "hint",
          text: "The sun's directions (azimuth) in which it shines into the room: 90° east, 180° south, 270° west. Inside this range the automation shades fully – also with a low sun, when the light sensor alone can't be relied on. Drawn on the compass as a sector."
        },
        _(
          { name: "azimuth_from", label: "From (°)", selector: { number: { min: 0, max: 360, step: 1, mode: "slider", unit_of_measurement: "°" } } },
          { name: "azimuth_to", label: "To (°)", selector: { number: { min: 0, max: 360, step: 1, mode: "slider", unit_of_measurement: "°" } } }
        ),
        G("When the sun is high", [
          { custom: "hint", text: "A high sun only glances off the glass from the side (a roof overhang, a balcony): above this height a narrower range applies. Leave empty if not needed." },
          { name: "azimuth_high_above", label: "Above (° of height)", selector: { number: { min: 0, max: 90, mode: "slider", unit_of_measurement: "°" } } },
          _(
            { name: "azimuth_high_from", label: "From (°)", selector: { number: { min: 0, max: 360, mode: "slider", unit_of_measurement: "°" } } },
            { name: "azimuth_high_to", label: "To (°)", selector: { number: { min: 0, max: 360, mode: "slider", unit_of_measurement: "°" } } }
          )
        ]),
        { name: "horizon", label: "Horizon (°)", helper: "Roofs or a hill: below this height the sun counts as set", selector: { number: { min: 0, max: 30, mode: "slider", unit_of_measurement: "°" } } }
      ]
    },
    {
      custom: "section",
      key: "look",
      title: "Look",
      schema: [
        _(
          ...$("Compass", { ...f("compass_glass", [["watch", "Watch face (glass, glare)"], ...He]), label: "Compass material" }),
          { ...f("sun_style", [["icon", "Realistic sun"], ["dot", "Dot"]]), label: "Sun" }
        ),
        _({ name: "show_letters", label: "Cardinal points (N E S W)", selector: { boolean: {} } }, { name: "show_ticks", label: "Ticks", selector: { boolean: {} } }),
        _(
          { ...f("layout", [["side", "Text beside the compass"], ["below", "Text under the compass"]]), label: "Layout" },
          { name: "size", label: "Compass size", selector: { number: { min: 80, max: 240, mode: "slider", unit_of_measurement: "px" } } }
        ),
        { name: "ring_width", label: "Light ring width", selector: { number: { min: 2, max: 14, mode: "slider" } } },
        ...$("Compass", _({ ...k("band_color"), label: "Shading azimuth colour" }, { ...k("light_color"), label: "Light ring colour" })),
        ...$("Compass", { ...k("sun_color"), label: "Sun colour (dot)" })
      ]
    },
    {
      custom: "section",
      key: "advanced",
      title: "Advanced",
      schema: [
        { custom: "hint", text: "labels: the shading states in your words, e.g. { open: No shading, max: Strong shading }. thresholds_attribute: an attribute of the shading sensor with lux per level – marks on the light ring." },
        R("labels"),
        { name: "thresholds_attribute", selector: { text: {} } },
        R("styles")
      ]
    }
  ]
}, Ur = {
  parts: Do,
  defaults: { show_title: !0, show_months: !0, current_glass: "dark", field_glass: "flat" },
  form: (i) => [
    {
      custom: "section",
      key: "main",
      title: "Table",
      open: !0,
      schema: [
        {
          custom: "hint",
          text: "Numbers (input_number) in a table with − / + on each. Columns are modes – e.g. Strong sun and Weak sun – rows the levels (Min, Medium, Max). The current column is marked: by its months, or by a sensor's state. The automation reads the numbers itself; the card only shows and sets them. See the documentation: Automation cards."
        },
        _({ name: "title", label: "Title", selector: { text: {} } }, { name: "unit", label: "Unit", helper: "e.g. %", selector: { text: {} } }),
        _({ name: "show_title", label: "Show the title", selector: { boolean: {} } }, { name: "show_months", label: "Months on the card", selector: { boolean: {} } })
      ]
    },
    {
      custom: "section",
      key: "columns",
      title: "Columns (modes)",
      secondary: `${(i.columns ?? []).length}`,
      schema: [
        { custom: "hint", text: "Each column: its months (from – to, 1–12; over New Year works too). The column without months is the rest of the year. Months in input_numbers can be changed right on the card." },
        { custom: "list", list: "columns" }
      ]
    },
    {
      custom: "section",
      key: "rows",
      title: "Rows",
      secondary: `${(i.rows ?? []).length}`,
      schema: [{ custom: "hint", text: "Each row: its numbers, one per column in the columns' order." }, { custom: "list", list: "rows" }]
    },
    {
      custom: "section",
      key: "active",
      title: "Current column by a state",
      secondary: i.active ? "" : "Optional",
      schema: [
        { custom: "hint", text: "Instead of months: a sensor whose state says the mode (e.g. summer / winter); each column then has the state it stands for." },
        { name: "active", label: "Sensor", selector: { entity: {} } }
      ]
    },
    {
      custom: "section",
      key: "look",
      title: "Look",
      schema: [
        ...$("Fields", _({ ...f("current_glass", He), label: "Current column's fields material" }, { ...f("field_glass", He), label: "Other fields material" })),
        ...$("Fields", _({ ...k("active_color"), label: "Current column colour" }, { ...k("cell_color"), label: "Other fields' colour" }))
      ]
    },
    { custom: "section", key: "advanced", title: "Advanced", schema: [R("styles")] }
  ],
  lists: [
    {
      name: "columns",
      title: "Columns (modes)",
      label: (i) => i.name ?? "Column",
      create: () => ({ name: "" }),
      item: () => [
        _({ name: "name", selector: { text: {} } }, { name: "icon", selector: { icon: {} } }),
        _(
          { name: "months_from", label: "From month (input_number)", selector: { entity: { domain: ["input_number", "number"] } } },
          { name: "months_to", label: "To month (input_number)", selector: { entity: { domain: ["input_number", "number"] } } }
        ),
        _(
          { name: "from_month", label: "Or fixed: from month", selector: { number: { min: 1, max: 12, mode: "box" } } },
          { name: "to_month", label: "to month", selector: { number: { min: 1, max: 12, mode: "box" } } }
        ),
        { name: "state", label: "State (with a sensor)", helper: "Only with “Current column by a state”", selector: { text: {} } }
      ]
    },
    {
      name: "rows",
      title: "Rows",
      label: (i) => i.name ?? "Row",
      create: () => ({ name: "", entities: [] }),
      item: () => [
        { name: "name", selector: { text: {} } },
        { name: "entities", label: "Numbers, one per column", selector: { entity: { multiple: !0, domain: ["input_number", "number"] } } }
      ]
    }
  ]
}, Gr = {
  noGlass: !0,
  parts: os,
  defaults: { indicator: "pill", show_icons: !0, bare: !1, scroll: !1, fade: !1, side: "bottom" },
  // an old `inline: true` is the fourth place: `side: inline` (cards/dock takes both)
  // the phone's own place and size (responsive.mobile) as fields of their own
  normalize: (i) => {
    const e = i.inline && i.side !== "inline" ? { ...i, side: "inline" } : { ...i }, t = i.responsive?.mobile ?? {};
    return e.mobile_side = t.side ?? "same", t.compact !== void 0 && (e.mobile_compact = t.compact), t.labels !== void 0 && (e.mobile_labels = t.labels), t.status !== void 0 && (e.mobile_status = t.status), t.stretch !== void 0 && (e.mobile_stretch = t.stretch), e;
  },
  adjust: (i) => {
    const {
      inline: e,
      mobile_side: t,
      mobile_compact: o,
      mobile_labels: a,
      mobile_stretch: s,
      mobile_status: n,
      ...r
    } = i, l = { ...r.responsive ?? {} }, d = { ...l.mobile ?? {} };
    return t && t !== "same" ? d.side = t : delete d.side, o !== void 0 && (d.compact = o), a !== void 0 && (d.labels = a), s !== void 0 && (d.stretch = s), n && typeof n == "object" && Object.keys(n).length ? d.status = n : delete d.status, Object.keys(d).length ? l.mobile = d : delete l.mobile, Object.keys(l).length ? r.responsive = l : delete r.responsive, r;
  },
  // only what applies where it is: at a side the names are tips and nothing scrolls under it,
  // in a panel it neither floats, shrinks nor fades
  form: (i) => {
    const e = i.inline || i.side === "inline" ? "inline" : i.side === "left" || i.side === "right" || i.side === "top" ? i.side : "bottom", t = e === "bottom", o = t || e === "top", a = [
      ["bottom", "At the bottom of the screen"],
      ["top", "At the top of the screen"],
      ["left", "A column at the left edge"],
      ["right", "A column at the right edge"],
      ["inline", "In a panel"]
    ], s = (i.items ?? []).length;
    return [
      {
        custom: "section",
        key: "place",
        title: "Position",
        secondary: a.find(([n]) => n === e)?.[1] ?? "",
        open: !0,
        schema: [
          { ...f("side", a), label: "Where" },
          ...e === "inline" ? [{ name: "columns", label: "Buttons per row", helper: "More buttons make more rows in one rounded panel", selector: { number: { min: 1, max: 12, mode: "box" } } }] : [],
          ...t ? [
            {
              name: "collapse",
              label: "Shrink after (s)",
              helper: "Left alone this long, it shrinks to the open button – its name and pages stay; a tap opens it again. Empty = never",
              selector: { number: { min: 0, max: 120, mode: "box", unit_of_measurement: "s" } }
            }
          ] : [],
          ...e === "inline" ? [] : [
            {
              ...f("mobile_side", [
                ["same", "As here"],
                ["bottom", "At the bottom"],
                ["top", "At the top"]
              ]),
              label: "On a phone",
              helper: "Where it floats on a phone's screen; the cards scroll under it"
            }
          ]
        ]
      },
      { custom: "section", key: "buttons", title: "Buttons", secondary: `${s}`, open: !0, schema: [{ custom: "list", list: "items" }] },
      ...o ? [
        {
          custom: "section",
          key: "scrolling",
          title: "Scrolling",
          secondary: i.fade || i.scroll ? "" : "Optional",
          schema: [
            ...t ? [
              { name: "fade", label: "Fade what scrolls under it", helper: "The page fades into the wallpaper above the dock", selector: { boolean: {} } }
            ] : [],
            { name: "scroll", label: "The full width – for phones", selector: { boolean: {} } }
          ]
        }
      ] : [],
      ...e === "inline" || e === "left" || e === "right" ? [] : [
        {
          custom: "section",
          key: "status",
          title: "Status pill",
          secondary: i.status || i.mobile_status ? "" : "Optional",
          schema: [
            {
              custom: "hint",
              text: "A card in a capsule of its own after the buttons – e.g. a status bar with the layout “One at a time” (layout: rotate): secured, the power, one after another. Delete it to remove the pill."
            },
            { ...R("status"), label: "Status card" },
            { ...R("mobile_status"), label: "Status card on a phone" }
          ]
        }
      ],
      {
        custom: "section",
        key: "pages",
        title: "Pages without pop-ups",
        secondary: i.group ? String(i.group) : "Optional",
        schema: [
          { custom: "hint", text: "Buttons with a page id pick it in this group; cards show for it with the condition “select”." },
          { name: "group", label: "Page group", selector: { text: {} } }
        ]
      },
      {
        custom: "section",
        key: "look",
        title: "Look",
        schema: [
          ...$(
            "Dock",
            {
              ...f("indicator", [
                ["pill", "Dark segment under the open one"],
                ["light", "White segment under the open one"],
                ["dot", "White dot under the open one"],
                ["accent", "The dashboard's accent under the open one"]
              ]),
              label: "The open one"
            },
            {
              name: "bare",
              label: "Icons only, no glass capsule",
              selector: { boolean: {} }
            },
            {
              name: "compact",
              label: "Small",
              helper: "Smaller buttons; with names they sit small under the icons",
              selector: { boolean: {} }
            },
            ...e === "left" || e === "right" ? [] : [
              { name: "labels", label: "Names beside the icons", selector: { boolean: {} } },
              ...i.labels ? [{ name: "show_icons", label: "Icons with the names", selector: { boolean: {} } }] : []
            ],
            ...e === "inline" ? [] : [
              _(
                {
                  name: "mobile_compact",
                  label: "Small on a phone",
                  selector: { boolean: {} }
                },
                {
                  name: "mobile_labels",
                  label: "Names on a phone",
                  selector: { boolean: {} }
                }
              ),
              ...e === "top" || e === "bottom" || i.mobile_side === "top" || i.mobile_side === "bottom" ? [_(
                { name: "stretch", label: "The screen's full width", helper: "Less 16 px a side; the buttons share it", selector: { boolean: {} } },
                { name: "mobile_stretch", label: "Full width on a phone", selector: { boolean: {} } }
              )] : []
            ]
          ),
          ...$(
            "Dock",
            _(
              {
                ...f("pill_glass", [["", "Default"], ...z]),
                label: "The open one's material"
              },
              { ...k("pill_color"), label: "The open one's colour" }
            )
          ),
          ...i.status || i.mobile_status ? $(
            "Status pill",
            _(
              {
                ...f("status_glass", [
                  ["", "As the dock"],
                  ...z
                ]),
                label: "Status pill material"
              },
              {
                ...k("status_color"),
                label: "Status pill colour"
              }
            )
          ) : []
        ]
      },
      {
        custom: "section",
        key: "advanced",
        title: "Advanced",
        schema: [
          ...e === "inline" ? [] : [{ name: "align", label: "Centred under the area", helper: "A dashboard area's name (e.g. main); empty = the screen", selector: { text: {} } }],
          R("styles")
        ]
      }
    ];
  },
  lists: [
    {
      name: "items",
      title: "Buttons",
      label: (i) => i.name ?? i.id ?? i.link ?? i.icon ?? "Button",
      create: () => ({ icon: "mdi:circle-outline", link: "#" }),
      item: (i, e) => [
        _({ name: "icon", selector: { icon: {} } }, { name: "name", selector: { text: {} } }),
        _(qt("link"), { name: "home", selector: { boolean: {} } }),
        // a page id only means something with the dock's page group; a capsule of its own not in a panel
        ...e?.group ? [{ name: "id", label: "Page id", selector: { text: {} } }] : [],
        ...e?.inline || e?.side === "inline" ? [] : [{ name: "break", label: "A capsule of its own from this button on", selector: { boolean: {} } }],
        {
          name: "badge",
          label: "Count important alerts",
          helper: "A number on the button while important messages of this notifications sensor wait (sensor.glass_notifications)",
          selector: { entity: { filter: { domain: "sensor" } } }
        },
        G("Actions", re(i, ["tap_action"]))
      ]
    }
  ]
}, Kr = {
  parts: cs,
  // the card hides itself while nothing is on unless told otherwise
  defaults: { hide_empty: !0, density: "normal", dividers: !0 },
  form: (i) => {
    const e = (i.lights ?? []).length, t = (i.items ?? []).length;
    return [
      {
        custom: "section",
        key: "now-card",
        title: "Card",
        secondary: i.title ?? "",
        open: !0,
        schema: [
          { name: "title", label: "Title", helper: "E.g. “Running now”; empty = no heading.", selector: { text: {} } },
          { name: "hide_empty", label: "Hide while nothing is on", helper: "Off: shows “Nothing on”.", selector: { boolean: {} } }
        ]
      },
      {
        custom: "section",
        key: "now-lights",
        title: "Lights",
        secondary: e ? `${e} ${c(e === 1 ? "room" : "rooms")}` : "",
        open: !0,
        schema: [
          { custom: "hint", text: "Lights that are on are counted in one row: “4 lights · Living room 2 · Bathroom”. Its button switches off one room or all." },
          { custom: "list", list: "lights" },
          _({ name: "light_icon", label: "Icon", selector: { icon: {} } }, k("light_color"))
        ]
      },
      {
        custom: "section",
        key: "now-items",
        title: "Devices",
        secondary: t ? `${t}` : "",
        open: !0,
        schema: [
          { custom: "hint", text: "One row each while it is on: players, consoles, machines – with a button to switch it off, or what a washer or robot is doing." },
          { custom: "list", list: "items" }
        ]
      },
      {
        custom: "section",
        key: "look",
        title: "Look",
        schema: [
          _(
            { group: "Rows", ...f("density", [
              ["compact", "Compact"],
              ["normal", "Normal"],
              ["roomy", "Roomy"]
            ]), label: "Row height" },
            { group: "Rows", name: "dividers", label: "Lines between rows", selector: { boolean: {} } }
          ),
          { group: "Rows", name: "icon_size", label: "Icon circle (empty = 36)", selector: { number: { min: 24, max: 64, mode: "box", unit_of_measurement: "px" } } },
          { name: "button_size", label: "Button size (empty = 36)", selector: { number: { min: 24, max: 64, mode: "box", unit_of_measurement: "px" } } }
        ]
      },
      { custom: "section", key: "advanced", title: "Advanced", schema: [R("styles")] }
    ];
  },
  lists: [
    {
      name: "lights",
      title: "Lights by room",
      label: (i) => i.name ?? "Room",
      create: () => ({ name: "", entities: [] }),
      item: () => [
        _({ name: "name", selector: { text: {} } }, { name: "icon", selector: { icon: {} } }),
        { name: "entities", label: "Lights", helper: "A light group counts its members.", selector: { entity: { multiple: !0 } } }
      ]
    },
    {
      name: "items",
      title: "Devices",
      label: (i) => i.name ?? V(i.entity) ?? "Device",
      create: () => ({ entity: "" }),
      item: (i) => {
        const e = i.type ?? "entity", t = e === "mower" || e === "vacuum";
        return [
          f("type", [
            ["entity", "On / off (switched off with the button)"],
            ["washer", "Washer or dryer"],
            ["mower", "Robot mower"],
            ["vacuum", "Robot vacuum"]
          ]),
          { name: "entity", selector: { entity: {} } },
          _(
            { name: "name", selector: { text: {} } },
            { name: "room", helper: e === "vacuum" ? "Text, or the entity of the room it is in" : void 0, selector: { text: {} } }
          ),
          _({ name: "icon", selector: { icon: {} } }, k("color")),
          ...e === "entity" ? [{ name: "detail", helper: "A value after the room, e.g. a CPU load.", selector: { entity: {} } }] : [],
          ...e === "washer" ? [{ name: "completion", helper: "Empty = found from the job state's name.", selector: { entity: {} } }] : [],
          ...t ? [_({ name: "progress", selector: { entity: {} } }, { name: "time_left", selector: { entity: {} } }), ...e === "mower" ? [{ name: "area", selector: { entity: {} } }] : []] : [],
          ...e === "entity" ? [G("When it counts as on and how it switches off", [R("active"), R("off_action")])] : [],
          G("Actions", re(i, ["tap_action"]))
        ];
      }
    }
  ]
}, Ta = [
  { id: "security", name: "Security", icon: "mdi:shield-home-outline" },
  { id: "devices", name: "Devices", icon: "mdi:devices" },
  { id: "energy", name: "Energy", icon: "mdi:lightning-bolt-outline", color: "#e0a43a" }
], Vr = {
  parts: ls,
  defaults: { entity: "sensor.glass_notifications", place: "between", size: 36, snooze: 3600, row_style: "lines", icon_tint: "category", badge: "important", badge_style: "count", overlay_position: "top" },
  form: (i, e) => {
    const t = i.place === "list", o = !!e && !e.states[i.entity ?? "sensor.glass_notifications"];
    return [
      _(
        {
          ...f("place", [
            ["between", "Inline – in the free space beside the cards before it"],
            ["block", "A line of its own"],
            ["overlay", "Over its panel"],
            ["list", "A list of every message"]
          ]),
          label: "Layout"
        },
        ...t ? [] : [{ name: "size", selector: { number: { min: 24, max: 64, mode: "box", unit_of_measurement: "px" } } }]
      ),
      ...t ? [] : [
        {
          custom: "hint",
          text: "One message shows: the most serious (Alert, then Warning, then Info), the newest of them. The others are counted beside it (+2) – a tap opens them all."
        }
      ],
      ...i.place === "overlay" ? [{ custom: "spot", name: "overlay_position", label: "Where on the panel", default: "top", helper: "The middle column: across the panel; a side: a shorter pill there. The panel's other cards stay under it." }] : [],
      {
        custom: "section",
        key: "badge",
        title: "Badge",
        secondary: "On the dock's button that opens this pop-up",
        schema: [
          {
            custom: "hint",
            text: "In a glass pop-up: the dock's button that opens it shows a badge while messages wait – also while the pop-up is closed. Important: the alerts with Important on, and the messages an automation sends with important: true."
          },
          _(
            {
              ...f("badge", [
                ["important", "Important messages (default)"],
                ["all", "Every message"],
                ["none", "No badge"]
              ]),
              label: "Counts"
            },
            ...i.badge === "none" ? [] : [
              {
                ...f("badge_style", [
                  ["count", "The number (default)"],
                  ["dot", "A mark only"]
                ]),
                label: "Shows"
              }
            ]
          )
        ]
      },
      ...i.badge === "none" ? [] : [
        {
          custom: "section",
          key: "look",
          schema: [
            { ...f("badge_glass", [["", "Solid (default)"], ...z]), label: "Badge material", group: "Badge" },
            { ...k("badge_color"), label: "Badge colour", helper: "Default: red", group: "Badge" }
          ]
        }
      ],
      {
        custom: "section",
        key: "sources",
        title: "Where the alerts come from",
        secondary: "Automations and your sensors",
        open: !0,
        schema: [
          { custom: "hint", text: "Two kinds: messages your automations send (kept in a sensor), and alerts from your sensors below – shown while their condition holds." },
          { name: "entity", label: "Messages from automations", selector: { entity: { filter: { domain: "sensor" } } } },
          o ? { custom: "hint", text: "This sensor does not exist yet: copy packages/glass_notifications.yaml into config/packages and restart Home Assistant. It adds the sensor and the scripts glass_notify and glass_notify_dismiss." } : { custom: "hint", text: "An automation sends one with the action script.glass_notify: id, level, category, title, message, icon, link, important. The same id replaces it." },
          { custom: "list", list: "alerts" },
          { name: "snooze", label: "Dismissed alert hidden for", selector: { number: { min: 60, max: 86400, step: 60, mode: "box", unit_of_measurement: "s" } } }
        ]
      },
      {
        custom: "section",
        key: "categories",
        title: "Categories",
        secondary: "The filters on top and each message's colour",
        schema: [
          { custom: "hint", text: "A message or an alert names its category by the id; the list shows a filter for each category it has messages in." },
          { custom: "list", list: "categories" }
        ]
      },
      ...t ? [
        _({ name: "filters", label: "Filters on top", default: !0, selector: { boolean: {} } }, {
          ...f("icon_tint", [
            ["category", "By category and level (default)"],
            ["level", "By level only"],
            ["none", "None"]
          ]),
          label: "Icon colour"
        }),
        {
          name: "filter_group",
          label: "Filter picked in a group",
          helper: "A Tabs card with this group picks the filter – e.g. a drop-down in the pop-up's header (turn the filters on top off then)",
          selector: { text: {} }
        },
        {
          custom: "section",
          key: "look",
          schema: [
            {
              ...f("row_style", [
                ["lines", "Lines between them (default)"],
                ["tiles", "Each a glass tile"]
              ]),
              label: "Rows",
              group: "Rows"
            },
            ...i.row_style === "tiles" ? [
              { ...f("row_glass", [["", "Liquid glass (WebGL, default)"], ...z]), label: "Rows material", group: "Rows" },
              { ...k("row_color"), label: "Rows colour", group: "Rows" }
            ] : [],
            { ...f("icon_glass", [["", "A tinted circle (default)"], ...z]), label: "Icons material", group: "Icons" },
            { ...k("icon_color"), label: "Icons colour", group: "Icons" },
            { ...f("filter_glass", [["", "Control glass (default)"], ...z]), label: "Filters material", group: "Filter" },
            { ...k("filter_color"), label: "Filters colour", group: "Filter" }
          ]
        }
      ] : [],
      G("Advanced", [R("styles")])
    ];
  },
  lists: [
    {
      name: "alerts",
      title: "Alerts from your sensors",
      hint: "Each shows while its sensor is in the state you pick (or above / below a number).",
      label: (i) => i.title || i.condition?.entity || c("New alert"),
      create: () => ({ id: `alert_${Date.now().toString(36)}`, level: "warning", condition: { entity: "", state: "on" } }),
      item: (i, e) => {
        const t = e?.categories ?? Ta;
        return [
          {
            type: "grid",
            name: "condition",
            schema: [
              { name: "entity", label: "Sensor", selector: { entity: {} } },
              { name: "state", label: "When its state is", selector: { state: {} }, context: { filter_entity: "entity" } },
              { name: "above", label: "Or above", selector: { number: { mode: "box", step: "any" } } },
              { name: "below", label: "Or below", selector: { number: { mode: "box", step: "any" } } }
            ]
          },
          _({ name: "title", selector: { text: {} } }, { name: "icon", selector: { icon: {} } }),
          { name: "message", label: "Message", helper: "{state} – the sensor's state", selector: { text: {} } },
          _(
            {
              ...f("level", [
                ["info", "Info"],
                ["warning", "Warning"],
                ["alert", "Alert"]
              ]),
              label: "Level"
            },
            {
              name: "category",
              label: "Category",
              selector: { select: { mode: "dropdown", custom_value: !0, options: t.map((o) => ({ value: o.id, label: c(o.name ?? o.id) })) } }
            }
          ),
          _(qt("link"), { name: "important", label: "Important – counted on the dock", selector: { boolean: {} } }),
          G("More", [{ name: "id", helper: "Dismissing it hides it everywhere for the snooze time", selector: { text: {} } }, { ...R("condition"), label: "Condition (YAML)", helper: "Several sensors: and / or / not" }])
        ];
      }
    },
    {
      name: "categories",
      title: "Categories",
      label: (i) => c(i.name ?? i.id ?? "Category"),
      create: () => ({ id: `cat_${Date.now().toString(36)}`, name: "", icon: "mdi:tag-outline" }),
      initial: () => Ta.map((i) => ({ ...i })),
      item: () => [
        _({ name: "name", selector: { text: {} } }, { name: "id", helper: "What messages send as category", selector: { text: {} } }),
        _({ name: "icon", selector: { icon: {} } }, k("color")),
        { ...qt("link"), helper: "A tap on its messages goes there – those with no link of their own" }
      ]
    }
  ]
}, Pl = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
  __proto__: null,
  PANEL_LISTS: ae,
  PROGRAMS_LIST: he,
  airQualitySpec: _r,
  alarmRingSpec: Mr,
  alarmsSpec: Nr,
  applianceSpec: kr,
  automationSpec: jr,
  blindSpec: Dr,
  calendarSpec: mr,
  calendarViewSpec: hr,
  cameraSpec: Hr,
  chartSpec: yr,
  clockWeatherSpec: tr,
  dashboardSpec: ki,
  dateHeaderSpec: Vn,
  dividerSpec: sr,
  dockSpec: Gr,
  gasBoilerSpec: Pr,
  graphSpec: ar,
  heatPumpSpec: Lr,
  lightSpec: Tr,
  mediaSpec: Cr,
  notificationsSpec: Vr,
  nowSpec: Kr,
  panelSpec: or,
  peopleSpec: Jn,
  periodBarSpec: br,
  popupHeaderSpec: vr,
  popupSpec: wr,
  radarSpec: ur,
  roomMapSpec: $r,
  roomSpec: Qn,
  scheduleSpec: ir,
  screensaverSpec: Or,
  securitySpec: qr,
  statusBarSpec: Yn,
  sunShadingSpec: Fr,
  tabsSpec: xr,
  thermostatSpec: Ar,
  tileSpec: Ao,
  timerSpec: Sr,
  valueGridSpec: Ur
}, Symbol.toStringTag, { value: "Module" })), Yr = { title: "Glass demo", views: [{ title: "Home", path: "home", type: "panel", cards: [{ type: "custom:glass-dashboard", left_width: "minmax(340px, 0.36fr)", left: [{ type: "custom:glass-panel", padding: "26px 28px", cards: [{ type: "custom:glass-panel", layout: "row", align: "start", gap: 8, padding: 0, cards: [{ type: "custom:glass-date-header", align: "start", styles: { date_size: "15px", date_line_size: "13px" }, view_layout: { grow: 1 }, nameday: "sensor.nameday", holidays: "calendar.holidays" }, { type: "custom:glass-notifications", entity: "sensor.glass_notifications", size: 28, alerts: [{ id: "mower_error", level: "alert", icon: "mdi:robot-mower-outline", title: "The mower reports an error", message: "Probably stuck", condition: { entity: "lawn_mower.mower", state: "error" } }, { id: "mower_low", level: "warning", icon: "mdi:battery-alert-variant-outline", title: "The mower's battery is low", message: "Under 10 % and not charging", condition: { entity: "sensor.mower_battery", below: 10, and: { entity: "binary_sensor.mower_charging", state: "off" } } }, { id: "braava_error", level: "warning", icon: "mdi:robot-vacuum-alert", title: "The mop reports an error", message: "{state}", condition: { entity: "sensor.mop_error", state_not: ["unknown", "unavailable", "none", ""] } }], visible_on: ["tablet", "desktop"] }, { type: "custom:glass-people", people: [{ entity: "person.alex", battery: "sensor.alex_phone_battery", battery_state: "sensor.alex_phone_battery_state" }, { entity: "person.sam", battery: "sensor.sam_phone_battery", battery_state: "sensor.sam_phone_battery_state" }], responsive: { mobile: { size: 36, gap: 8, battery_style: "ring", show_location: "never", view_layout: { shrink: 0, align: "start" } } }, view_layout: { shrink: 0 }, visible_on: ["tablet", "desktop"], size: 30 }], view_layout: { height: "auto", grow: 0 }, glass: "none" }, { type: "custom:glass-clock-weather", weather: "weather.home", forecast_type: "hourly", forecast_rows: 5, show_weather: !1, clock_align: "center", temperature_entity: "sensor.heat_pump_outside_temperature" }, { type: "custom:glass-clock-weather", weather: "weather.home", show_clock: !1, hourly_forecast: 5, rain_nowcast: !0, daily_forecast: 0, show_condition: !0, dividers: !0, now_style: "line", icon_style: "mdi", forecast_style: "columns", rain_bars: !1, now_align: "center", temperature_entity: "sensor.heat_pump_outside_temperature", icons: { weather: { color: "rgba(255,255,255,0.92)" } } }, { type: "custom:glass-divider" }, { type: "custom:glass-status-bar", items: [{ entity: "alarm_control_panel.home_alarm", icon: "mdi:shield-check-outline", text: "Secured", visible: { state_not: ["disarmed", "unavailable", "unknown"] } }, { entity: "alarm_control_panel.home_alarm", icon: "mdi:shield-off-outline", text: "Not secured", visible: { state: "disarmed" } }, { entity: "sensor.hot_water_temperature", icon: "dot", text: "Hot water {value}°", precision: 0, color: "blue", rules: [{ above: 43, color: "yellow" }, { above: 45, color: "red" }, { entity: "sensor.water_heating_on", state: "on", animation: "glow" }] }, { entity: "sensor.active_power", format: "power", abs: !0, icon: "mdi:arrow-up-bold", rules: [{ below: 0, icon: "mdi:arrow-down-bold" }, { state: ["0", "0.0"], icon: "mdi:minus", color: "gray" }] }, { entity: "sensor.energy_virtual_batery_day", icon: "mdi:battery-outline", unit: "kWh", rules: [{ above: 0, icon: "mdi:battery-charging" }], precision: 0 }, { entity: "sensor.router_download_speed", format: "data_rate", icon: "mdi:swap-vertical-bold", visible: { above: 0 } }, { entities: ["sensor.sabnzbd_speed", "sensor.qbittorrent_download_speed"], aggregate: "sum", format: "data_rate", icon: "mdi:download", visible: { or: [{ entity: "sensor.sabnzbd_status", state: "Downloading" }, { entity: "sensor.qbittorrent_status", state: ["downloading", "up_down"] }] } }, { entity: "sensor.washer_remaining_time", icon: "mdi:washing-machine", visible: { entity: "sensor.washer_machine_state", state: "run", and: { entity: "sensor.washer_job_state", state_not: ["finish", "none", "unknown", "unavailable"] } } }, { entity: "binary_sensor.heat_pump_compressor", icon: "mdi:heat-pump-outline", text: "Heat pump", animation: "pulse", visible: { state: "on" } }, { entity: "lawn_mower.mower", icon: "mdi:robot-mower", format: "none", animation: "bounce", visible: { state: "mowing" }, text: "Mowing" }, { entity: "input_boolean.alarmed_toggle", icon: "mdi:alarm-note", format: "none", visible: { state: "on" }, text: "Alarm" }, { entity: "sensor.media_server_streams", icon: "mdi:plex", text: "Plex: {value}", precision: 0, visible: { above: 0 } }], size: 26, gap: 5, wrap: !0, view_layout: { margin: "0 11px" }, pack: !0, styles: { chip_padding: "0 12px 0 10px" } }, { type: "custom:glass-calendar", calendar_view: { days_off: ["calendar.holidays"] }, days: 14, max_events: 6, calendars: [{ entity: "calendar.family", color: "blue" }, { entity: "calendar.utilities", color: "orange" }], hide_empty: !0, fit: !0 }], visible_on: ["tablet", "desktop"], justify: "start", styles: { home_side_a: 0.35, liquid_edge_intensity: 0.18, liquid_edge_distance: 0.12 }, gap: 22 }], main: [{ type: "custom:glass-panel", layout: "column", gap: 14, padding: 20, cards: [{ type: "custom:glass-panel", layout: "grid", columns: 3, rows: 3, gap: 14, padding: 0, view_layout: { grow: 1, basis: "0" }, cards: [{ type: "custom:glass-room-card", name: "Living room", icon: "mdi:sofa", entities: [{ entity: "light.living_room", icon: "mdi:lightbulb-outline" }, { entity: "media_player.apple_tv_4k", icon: "mdi:television", name: "TV" }, { entity: "media_player.playstation_5", icon: "mdi:sony-playstation", active_states: ["on"], name: "PS5", active: { state_not: ["off", "standby", "unavailable", "unknown"] } }], layout: "image-full", image: "https://images.unsplash.com/photo-1631679706909-1844bbd07221?w=1800&q=80&auto=format&fit=crop", image_position: "center 92%", image_color: "active", show_name: !0, info: [{ entity: "sensor.room_temperature_4", precision: 1 }], view_layout: { span: 2 }, image_entities: ["light.living_room", "media_player.apple_tv_4k", "media_player.playstation_5"], max_entities: 2, bar: "split", contextual: [{ entity: "media_player.playstation_5", name: "PS5", icon: "mdi:sony-playstation", visible: { state_not: ["off", "standby", "unavailable", "unknown"] }, active: { state_not: ["off", "standby", "unavailable", "unknown"] }, artwork: !1 }] }, { type: "custom:glass-room-card", name: "Office", icon: "mdi:desk", entities: [{ entity: "sensor.portainer_containers_status", icon: "mdi:server-outline", tap_action: { action: "more-info" }, rules: [{ state: "running", color: "blue" }, { state: "unhealthy", color: "orange", animation: "pulse", badge: "!" }, { state: "stopped", color: "red", badge: "!" }] }, { entity: "cover.office", icon: "mdi:blinds-horizontal", active_states: ["closed"], state_icons: { closed: "mdi:blinds-horizontal-closed" }, tap_action: { action: "menu", items: [{ icon: "mdi:numeric-1-box", perform_action: "script.tilt_blinds_office_min" }, { icon: "mdi:numeric-2-box", perform_action: "script.tilt_blinds_office_mid" }, { icon: "mdi:numeric-3-box", perform_action: "script.tilt_blinds_office_max" }, { icon: "mdi:window-shutter-open", perform_action: "script.open_blinds_office", active: { state: "open" } }, { icon: "mdi:window-shutter", perform_action: "script.close_blinds_office", active: { state: "closed" } }, { icon: "mdi:timer-pause-outline", name: "Pause the automation for an hour", perform_action: "switch.toggle", target: { entity_id: "switch.office_blinds_user_switch" }, active: { entity: "switch.office_blinds_user_switch", state: "on" }, color: "orange", countdown: { entity: "switch.office_blinds_user_switch", duration: 3600 } }] } }, { entity: "sensor.office_pc_cpu_load", icon: "mdi:laptop", name: "PC", active: { state_not: ["unavailable", "unknown"] } }], image: "https://images.unsplash.com/photo-1606223226350-4cf4cd93a221?w=1100&q=80&auto=format&fit=crop", layout: "image-full", image_color: "active", show_name: !0, info: [{ entity: "sensor.room_temperature", precision: 1 }], max_entities: 2, image_position: "center 55%", image_on: { entity: "sensor.office_pc_cpu_load", state_not: ["unavailable", "unknown"] }, contextual: [{ entity: "sensor.office_pc_cpu_load", name: "PC", icon: "mdi:laptop", visible: { state_not: ["unavailable", "unknown"] }, active: { state_not: ["unavailable", "unknown"] } }] }, { type: "custom:glass-room-card", name: "Kitchen", icon: "mdi:silverware-fork-knife", entities: [{ entity: "binary_sensor.kitchen_lights_any_on", icon: "mdi:lightbulb-outline", active_color: "yellow", tap_action: { action: "menu", items: [{ icon: "mdi:power", active: { entity: "binary_sensor.kitchen_lights_off_on", state: "on" }, perform_action: "select.select_option", data: { entity_id: "select.kitchen_led_preset", option: "Lights off" } }, { icon: "mdi:arrow-up-bold-circle", active: { entity: "binary_sensor.kitchen_lights_upper_on", state: "on" }, perform_action: "select.select_option", data: { entity_id: "select.kitchen_led_preset", option: "Upper light" } }, { icon: "mdi:arrow-down-bold-circle", active: { entity: "binary_sensor.kitchen_lights_lower_on", state: "on" }, perform_action: "select.select_option", data: { entity_id: "select.kitchen_led_preset", option: "Lower light" } }, { icon: "mdi:lightbulb-group", active: { entity: "binary_sensor.kitchen_lights_all_on", state: "on" }, perform_action: "select.select_option", data: { entity_id: "select.kitchen_led_preset", option: "All lights" } }, { icon: "mdi:ceiling-light", name: "Bar", perform_action: "light.toggle", target: { entity_id: "light.kitchen_bar" }, active: { entity: "light.kitchen_bar", state: "on" } }] }, active: { or: [{ entity: "binary_sensor.kitchen_lights_any_on", state: "on" }, { entity: "light.kitchen_bar", state: "on" }] }, count: ["binary_sensor.kitchen_lights_any_on", "light.kitchen_bar"] }, { entity: "media_player.office", icon: "mdi:speaker", active_states: ["playing"], tap_action: { action: "toggle" }, name: "music", active: { state: "playing" } }], image: "https://images.unsplash.com/photo-1723470917889-31b8a36056f9?w=2400&q=82&auto=format&fit=crop", layout: "image-full", image_color: "active", show_name: !0, info: [{ entity: "sensor.room_temperature_4", precision: 1 }], view_layout: { span: 2 }, max_entities: 1, bar: "split", contextual: [{ entity: "media_player.office", name: "music", visible: { state: "playing" }, active: { state: "playing" }, icon: "mdi:music-note", artwork: !1 }], image_position: "center 60%" }, { type: "custom:glass-room-card", name: "Kids' room", icon: "mdi:teddy-bear", entities: [{ entity: "input_boolean.kids_radio", icon: "mdi:weather-night", name: "bedtime", active_color: "blue", active: { or: [{ entity: "input_boolean.kids_radio", state: "on" }, { entity: "input_boolean.star_projector", state: "on" }] }, tap_action: { action: "menu", labels: !0, items: [{ icon: "mdi:music-note", name: "Stories", tap_action: { action: "perform-action", perform_action: "script.kids_radio_button_toggle" }, active: { entity: "input_boolean.kids_radio", state: "on" } }, { icon: "mdi:projector", name: "Projector", tap_action: { action: "perform-action", perform_action: "input_boolean.toggle", target: { entity_id: "input_boolean.star_projector" } }, active: { entity: "input_boolean.star_projector", state: "on" } }, { icon: "mdi:power", name: "Both off", tap_action: { action: "perform-action", perform_action: "script.kids_bedtime", data: { volba: "off" } }, visible: { or: [{ entity: "input_boolean.kids_radio", state: "on" }, { entity: "input_boolean.star_projector", state: "on" }] } }, { icon: "mdi:weather-night", name: "Both on", tap_action: { action: "perform-action", perform_action: "script.kids_bedtime", data: { volba: "both" } }, visible: { not: { or: [{ entity: "input_boolean.kids_radio", state: "on" }, { entity: "input_boolean.star_projector", state: "on" }] } } }] }, hold_action: { action: "perform-action", perform_action: "script.kids_bedtime" } }, { entity: "cover.kids_room", icon: "mdi:blinds-horizontal", active_states: ["closed"], state_icons: { closed: "mdi:blinds-horizontal-closed" }, tap_action: { action: "menu", items: [{ icon: "mdi:numeric-1-box", perform_action: "script.tilt_blinds_kids_min" }, { icon: "mdi:numeric-2-box", perform_action: "script.tilt_blinds_kids_mid" }, { icon: "mdi:numeric-3-box", perform_action: "script.tilt_blinds_kids_max" }, { icon: "mdi:window-shutter-open", perform_action: "script.open_blinds_kids", active: { state: "open" } }, { icon: "mdi:window-shutter", perform_action: "script.close_blinds_kids", active: { state: "closed" } }, { icon: "mdi:timer-pause-outline", name: "Pause the automation for an hour", perform_action: "switch.toggle", target: { entity_id: "switch.kids_blinds_user_switch" }, active: { entity: "switch.kids_blinds_user_switch", state: "on" }, color: "orange", countdown: { entity: "switch.kids_blinds_user_switch", duration: 3600 } }] } }], image: "https://images.unsplash.com/photo-1721395288477-b546804ce392?fm=jpg&q=70&w=900&auto=format&fit=crop", layout: "image-full", image_color: "active", show_name: !0, info: [{ entity: "sensor.radiator_current_temperature_4", precision: 1, visible: { entity: "input_boolean.kids_radio", state_not: "on" } }], image_entities: ["input_boolean.star_projector", "input_boolean.kids_radio"], max_entities: 2 }, { type: "custom:glass-room-card", name: "Bedroom", icon: "mdi:bed", entities: [{ entity: "media_player.bedroom_speaker", icon: "mdi:speaker", active_states: ["playing"], tap_action: { action: "toggle" }, name: "music" }, { entity: "cover.balcony", icon: "mdi:blinds-horizontal", active_states: ["closed"], state_icons: { closed: "mdi:blinds-horizontal-closed" }, tap_action: { action: "menu", items: [{ icon: "mdi:numeric-1-box", perform_action: "script.tilt_blinds_bedroom_min" }, { icon: "mdi:numeric-2-box", perform_action: "script.tilt_blinds_bedroom_mid" }, { icon: "mdi:numeric-3-box", perform_action: "script.tilt_blinds_bedroom_max" }, { icon: "mdi:window-shutter-open", perform_action: "script.open_blinds_bedroom", active: { state: "open" } }, { icon: "mdi:window-shutter", perform_action: "script.close_blinds_bedroom", active: { state: "closed" } }, { icon: "mdi:timer-pause-outline", name: "Pause the automation for an hour", perform_action: "switch.toggle", target: { entity_id: "switch.bedroom_blinds_user_switch" }, active: { entity: "switch.bedroom_blinds_user_switch", state: "on" }, color: "orange", countdown: { entity: "switch.bedroom_blinds_user_switch", duration: 3600 } }] } }], image: "https://images.unsplash.com/photo-1766431066492-9bec8410a57b?w=1100&q=80&auto=format&fit=crop", layout: "image-full", image_color: "active", show_name: !0, info: [{ entity: "sensor.room_temperature_3", precision: 1 }], image_entities: ["media_player.bedroom_speaker"], max_entities: 2, image_position: "center 85%" }, { type: "custom:glass-room-card", name: "Laundry", icon: "mdi:tshirt-crew-outline", entities: [{ entity: "switch.wall_switch_2", icon: "mdi:lightbulb-outline", active_color: "yellow" }, { entity: "sensor.washer_job_state", icon: "mdi:washing-machine", active_color: "blue", tap_action: { action: "more-info" } }], image: "glass:demo/laundry.jpg", layout: "image-full", image_color: "active", show_name: !0, info: [{ entity: "sensor.washer_remaining_time", visible: { entity: "sensor.washer_machine_state", state: "run", and: { entity: "sensor.washer_job_state", state_not: ["finish", "none", "unknown", "unavailable"] } } }], max_entities: 2, image_position: "center 74%" }, { type: "custom:glass-room-card", name: "Bathroom", icon: "mdi:bathtub-outline", entities: [{ entity: "switch.switch_switch2", icon: "mdi:lightbulb-outline", active_color: "yellow", active: { or: [{ entity: "switch.switch", state: "on" }, { entity: "switch.switch_switch1", state: "on" }, { entity: "switch.switch_switch2", state: "on" }] }, tap_action: { action: "perform-action", perform_action: "script.bathroom_lights_toggle" }, count: ["switch.switch", "switch.switch_switch1", "switch.switch_switch2"] }, { entity: "binary_sensor.motion_sensor", icon: "mdi:minus-circle", tap_action: { action: "none" }, active: { or: [{ state: "on" }, { entity: "media_player.bathroom", state: "playing" }] } }, { entity: "media_player.bathroom", icon: "mdi:speaker", active_states: ["playing"], tap_action: { action: "toggle" }, name: "music", active: { state: "playing" } }], image: "https://images.unsplash.com/photo-1688786219616-598ed96aa19d?w=1100&q=80&auto=format&fit=crop", layout: "image-full", show_name: !0, info: [], max_entities: 2, image_position: "center 100%", contextual: [{ entity: "media_player.bathroom", name: "music", visible: { state: "playing" }, active: { state: "playing" }, icon: "mdi:music-note", artwork: !1 }], image_on: { or: [{ entity: "switch.switch", state: "on" }, { entity: "switch.switch_switch1", state: "on" }, { entity: "switch.switch_switch2", state: "on" }] } }], glass: "none" }, { type: "custom:glass-panel", layout: "grid", columns: 2, gap: 14, padding: 0, cards: [{ type: "custom:glass-room-card", name: "Hallway", icon: "mdi:coat-rack", entities: [{ entity: "light.hallway", icon: "mdi:lightbulb-outline" }], image: "https://images.unsplash.com/photo-1689263132088-c9d2233ca5b1?fm=jpg&q=70&w=900&auto=format&fit=crop", layout: "image-full", image_color: "active", show_name: !0, info: [{ entity: "sensor.room_temperature_2", precision: 1 }], max_entities: 2, bar: "split" }, { type: "custom:glass-room-card", name: "Toilet", icon: "mdi:toilet", entities: [{ entity: "switch.wall_switch", icon: "mdi:lightbulb-outline", active_color: "yellow" }, { entity: "binary_sensor.toilet_occupied", icon: "mdi:minus-circle", tap_action: { action: "none" }, name: "occupied" }], image: "https://images.unsplash.com/photo-1737233536991-8ee3f92b7781?w=900&q=75&auto=format&fit=crop", layout: "image-full", image_color: "active", show_name: !0, info: [{ entity: "sensor.radiator_current_temperature_2", precision: 1 }], max_entities: 2, bar: "split", image_position: "35% 80%" }], view_layout: { height: "auto", shrink: 0 }, glass: "none" }], responsive: { mobile: { columns: 2, rows: null, gap: 8, padding: 6 } }, control_tint: { strength: 0, color: [0, 0, 0] }, styles: { home_border: "rgba(255, 255, 255, 0.12)", home_surface: "transparent" } }], breakpoints: { mobile: 700, desktop: 1500 }, responsive: { mobile: { gap: 12, padding: "10px 12px 12px", overlay_source: { dashboard: "glass-demo-popups", view: "mobile", nav: !1 }, styles: { room_button_size: "46px", room_icon_size: "40px" }, left: null, main: [{ type: "custom:glass-panel", glass: "none", layout: "row", align: "center", gap: 10, padding: 0, cards: [{ type: "custom:glass-clock-weather", weather: "weather.home", show_clock: !1, hourly_forecast: 0, rain_nowcast: !0, daily_forecast: 0, show_condition: !0, dividers: !1, now_style: "line", icon_style: "mdi", forecast_style: "columns", rain_bars: !1, now_align: "start", temperature_entity: "sensor.heat_pump_outside_temperature", view_layout: { grow: 1 }, icons: { weather: { color: "rgba(255,255,255,0.92)" } }, glass: "none" }, { type: "custom:glass-people", people: [{ entity: "person.alex", battery: "sensor.alex_phone_battery", battery_state: "sensor.alex_phone_battery_state" }, { entity: "person.sam", battery: "sensor.sam_phone_battery", battery_state: "sensor.sam_phone_battery_state" }], view_layout: { shrink: 0 }, size: 34, gap: 6, battery_style: "ring", show_location: "never" }] }, { type: "custom:glass-date-header", greeting: !0, align: "start", styles: { date_size: "26px", date_line_size: "14px" } }, { type: "custom:glass-status-bar", items: [{ entity: "alarm_control_panel.home_alarm", icon: "mdi:shield-check-outline", text: "Secured", visible: { state_not: ["disarmed", "unavailable", "unknown"] } }, { entity: "alarm_control_panel.home_alarm", icon: "mdi:shield-off-outline", text: "Not secured", visible: { state: "disarmed" } }, { entity: "sensor.hot_water_temperature", icon: "dot", text: "Hot water {value}°", precision: 0, color: "blue", rules: [{ above: 43, color: "yellow" }, { above: 45, color: "red" }, { entity: "sensor.water_heating_on", state: "on", animation: "glow" }] }, { entity: "sensor.active_power", format: "power", abs: !0, icon: "mdi:arrow-up-bold", rules: [{ below: 0, icon: "mdi:arrow-down-bold" }, { state: ["0", "0.0"], icon: "mdi:minus", color: "gray" }] }, { entity: "sensor.energy_virtual_batery_day", icon: "mdi:battery-outline", unit: "kWh", rules: [{ above: 0, icon: "mdi:battery-charging" }], precision: 0 }, { entity: "sensor.router_download_speed", format: "data_rate", icon: "mdi:swap-vertical-bold", visible: { above: 0 } }, { entities: ["sensor.sabnzbd_speed", "sensor.qbittorrent_download_speed"], aggregate: "sum", format: "data_rate", icon: "mdi:download", visible: { or: [{ entity: "sensor.sabnzbd_status", state: "Downloading" }, { entity: "sensor.qbittorrent_status", state: ["downloading", "up_down"] }] } }, { entity: "sensor.washer_remaining_time", icon: "mdi:washing-machine", visible: { entity: "sensor.washer_machine_state", state: "run", and: { entity: "sensor.washer_job_state", state_not: ["finish", "none", "unknown", "unavailable"] } } }, { entity: "binary_sensor.heat_pump_compressor", icon: "mdi:heat-pump-outline", text: "Heat pump", animation: "pulse", visible: { state: "on" } }, { entity: "lawn_mower.mower", icon: "mdi:robot-mower", format: "none", animation: "bounce", visible: { state: "mowing" }, text: "Mowing" }, { entity: "input_boolean.alarmed_toggle", icon: "mdi:alarm-note", format: "none", visible: { state: "on" }, text: "Alarm" }, { entity: "sensor.media_server_streams", icon: "mdi:plex", text: "Plex: {value}", precision: 0, visible: { above: 0 } }], size: 26, gap: 5, wrap: !1 }, { type: "custom:glass-divider", name: "Rooms", line: !1 }, { type: "custom:glass-panel", glass: "none", layout: "row", scroll: !0, item_width: "max(150px, calc((100vw - 48px) / 2.25))", height: "clamp(200px, 34dvh, 320px)", gap: 12, padding: 0, cards: [{ type: "custom:glass-room-card", name: "Living room", icon: "mdi:sofa", entities: [{ entity: "light.living_room", icon: "mdi:lightbulb-outline" }, { entity: "media_player.apple_tv_4k", icon: "mdi:television", name: "TV" }, { entity: "media_player.playstation_5", icon: "mdi:sony-playstation", active_states: ["on"], name: "PS5", active: { state_not: ["off", "standby", "unavailable", "unknown"] } }], layout: "image-full", image: "https://images.unsplash.com/photo-1631679706909-1844bbd07221?w=1800&q=80&auto=format&fit=crop", image_position: "center 92%", image_color: "active", show_name: !0, info: [{ entity: "sensor.room_temperature_4", precision: 1 }], view_layout: { span: 2 }, image_entities: ["light.living_room", "media_player.apple_tv_4k", "media_player.playstation_5"], max_entities: 2, bar: "full", contextual: [{ entity: "media_player.playstation_5", name: "PS5", icon: "mdi:sony-playstation", visible: { state_not: ["off", "standby", "unavailable", "unknown"] }, active: { state_not: ["off", "standby", "unavailable", "unknown"] }, artwork: !1 }], status_below: !0, buttons: "top-center" }, { type: "custom:glass-room-card", name: "Office", icon: "mdi:desk", entities: [{ entity: "sensor.portainer_containers_status", icon: "mdi:server-outline", tap_action: { action: "more-info" }, rules: [{ state: "running", color: "blue" }, { state: "unhealthy", color: "orange", animation: "pulse", badge: "!" }, { state: "stopped", color: "red", badge: "!" }] }, { entity: "cover.office", icon: "mdi:blinds-horizontal", active_states: ["closed"], state_icons: { closed: "mdi:blinds-horizontal-closed" }, tap_action: { action: "menu", items: [{ icon: "mdi:numeric-1-box", perform_action: "script.tilt_blinds_office_min" }, { icon: "mdi:numeric-2-box", perform_action: "script.tilt_blinds_office_mid" }, { icon: "mdi:numeric-3-box", perform_action: "script.tilt_blinds_office_max" }, { icon: "mdi:window-shutter-open", perform_action: "script.open_blinds_office", active: { state: "open" } }, { icon: "mdi:window-shutter", perform_action: "script.close_blinds_office", active: { state: "closed" } }, { icon: "mdi:timer-pause-outline", name: "Pause the automation for an hour", perform_action: "switch.toggle", target: { entity_id: "switch.office_blinds_user_switch" }, active: { entity: "switch.office_blinds_user_switch", state: "on" }, color: "orange", countdown: { entity: "switch.office_blinds_user_switch", duration: 3600 } }] } }, { entity: "sensor.office_pc_cpu_load", icon: "mdi:laptop", name: "PC", active: { state_not: ["unavailable", "unknown"] } }], image: "https://images.unsplash.com/photo-1606223226350-4cf4cd93a221?w=1100&q=80&auto=format&fit=crop", layout: "image-full", image_color: "active", show_name: !0, info: [{ entity: "sensor.room_temperature", precision: 1 }], max_entities: 2, image_position: "center 55%", image_on: { entity: "sensor.office_pc_cpu_load", state_not: ["unavailable", "unknown"] }, contextual: [{ entity: "sensor.office_pc_cpu_load", name: "PC", icon: "mdi:laptop", visible: { state_not: ["unavailable", "unknown"] }, active: { state_not: ["unavailable", "unknown"] } }], status_below: !0, bar: "full", buttons: "top-center" }, { type: "custom:glass-room-card", name: "Kitchen", icon: "mdi:silverware-fork-knife", entities: [{ entity: "binary_sensor.kitchen_lights_any_on", icon: "mdi:lightbulb-outline", active_color: "yellow", tap_action: { action: "menu", items: [{ icon: "mdi:power", active: { entity: "binary_sensor.kitchen_lights_off_on", state: "on" }, perform_action: "select.select_option", data: { entity_id: "select.kitchen_led_preset", option: "Lights off" } }, { icon: "mdi:arrow-up-bold-circle", active: { entity: "binary_sensor.kitchen_lights_upper_on", state: "on" }, perform_action: "select.select_option", data: { entity_id: "select.kitchen_led_preset", option: "Upper light" } }, { icon: "mdi:arrow-down-bold-circle", active: { entity: "binary_sensor.kitchen_lights_lower_on", state: "on" }, perform_action: "select.select_option", data: { entity_id: "select.kitchen_led_preset", option: "Lower light" } }, { icon: "mdi:lightbulb-group", active: { entity: "binary_sensor.kitchen_lights_all_on", state: "on" }, perform_action: "select.select_option", data: { entity_id: "select.kitchen_led_preset", option: "All lights" } }, { icon: "mdi:ceiling-light", name: "Bar", perform_action: "light.toggle", target: { entity_id: "light.kitchen_bar" }, active: { entity: "light.kitchen_bar", state: "on" } }] }, active: { or: [{ entity: "binary_sensor.kitchen_lights_any_on", state: "on" }, { entity: "light.kitchen_bar", state: "on" }] }, count: ["binary_sensor.kitchen_lights_any_on", "light.kitchen_bar"] }, { entity: "media_player.office", icon: "mdi:speaker", active_states: ["playing"], tap_action: { action: "toggle" }, name: "music", active: { state: "playing" } }], image: "https://images.unsplash.com/photo-1723470917889-31b8a36056f9?w=2400&q=82&auto=format&fit=crop", layout: "image-full", image_color: "active", show_name: !0, info: [{ entity: "sensor.room_temperature_4", precision: 1 }], view_layout: { span: 2 }, max_entities: 2, bar: "full", contextual: [{ entity: "media_player.office", name: "music", visible: { state: "playing" }, active: { state: "playing" }, icon: "mdi:music-note", artwork: !1 }], image_position: "center 60%", status_below: !0, buttons: "top-center" }, { type: "custom:glass-room-card", name: "Kids' room", icon: "mdi:teddy-bear", entities: [{ entity: "input_boolean.kids_radio", icon: "mdi:weather-night", name: "bedtime", active_color: "blue", active: { or: [{ entity: "input_boolean.kids_radio", state: "on" }, { entity: "input_boolean.star_projector", state: "on" }] }, tap_action: { action: "menu", labels: !0, items: [{ icon: "mdi:music-note", name: "Stories", tap_action: { action: "perform-action", perform_action: "script.kids_radio_button_toggle" }, active: { entity: "input_boolean.kids_radio", state: "on" } }, { icon: "mdi:projector", name: "Projector", tap_action: { action: "perform-action", perform_action: "input_boolean.toggle", target: { entity_id: "input_boolean.star_projector" } }, active: { entity: "input_boolean.star_projector", state: "on" } }, { icon: "mdi:power", name: "Both off", tap_action: { action: "perform-action", perform_action: "script.kids_bedtime", data: { volba: "off" } }, visible: { or: [{ entity: "input_boolean.kids_radio", state: "on" }, { entity: "input_boolean.star_projector", state: "on" }] } }, { icon: "mdi:weather-night", name: "Both on", tap_action: { action: "perform-action", perform_action: "script.kids_bedtime", data: { volba: "both" } }, visible: { not: { or: [{ entity: "input_boolean.kids_radio", state: "on" }, { entity: "input_boolean.star_projector", state: "on" }] } } }] }, hold_action: { action: "perform-action", perform_action: "script.kids_bedtime" } }, { entity: "cover.kids_room", icon: "mdi:blinds-horizontal", active_states: ["closed"], state_icons: { closed: "mdi:blinds-horizontal-closed" }, tap_action: { action: "menu", items: [{ icon: "mdi:numeric-1-box", perform_action: "script.tilt_blinds_kids_min" }, { icon: "mdi:numeric-2-box", perform_action: "script.tilt_blinds_kids_mid" }, { icon: "mdi:numeric-3-box", perform_action: "script.tilt_blinds_kids_max" }, { icon: "mdi:window-shutter-open", perform_action: "script.open_blinds_kids", active: { state: "open" } }, { icon: "mdi:window-shutter", perform_action: "script.close_blinds_kids", active: { state: "closed" } }, { icon: "mdi:timer-pause-outline", name: "Pause the automation for an hour", perform_action: "switch.toggle", target: { entity_id: "switch.kids_blinds_user_switch" }, active: { entity: "switch.kids_blinds_user_switch", state: "on" }, color: "orange", countdown: { entity: "switch.kids_blinds_user_switch", duration: 3600 } }] } }], image: "https://images.unsplash.com/photo-1721395288477-b546804ce392?fm=jpg&q=70&w=900&auto=format&fit=crop", layout: "image-full", image_color: "active", show_name: !0, info: [{ entity: "sensor.radiator_current_temperature_4", precision: 1, visible: { entity: "input_boolean.kids_radio", state_not: "on" } }], image_entities: ["input_boolean.star_projector", "input_boolean.kids_radio"], max_entities: 2, status_below: !0, bar: "full", buttons: "top-center" }, { type: "custom:glass-room-card", name: "Bedroom", icon: "mdi:bed", entities: [{ entity: "media_player.bedroom_speaker", icon: "mdi:speaker", active_states: ["playing"], tap_action: { action: "toggle" }, name: "music" }, { entity: "cover.balcony", icon: "mdi:blinds-horizontal", active_states: ["closed"], state_icons: { closed: "mdi:blinds-horizontal-closed" }, tap_action: { action: "menu", items: [{ icon: "mdi:numeric-1-box", perform_action: "script.tilt_blinds_bedroom_min" }, { icon: "mdi:numeric-2-box", perform_action: "script.tilt_blinds_bedroom_mid" }, { icon: "mdi:numeric-3-box", perform_action: "script.tilt_blinds_bedroom_max" }, { icon: "mdi:window-shutter-open", perform_action: "script.open_blinds_bedroom", active: { state: "open" } }, { icon: "mdi:window-shutter", perform_action: "script.close_blinds_bedroom", active: { state: "closed" } }, { icon: "mdi:timer-pause-outline", name: "Pause the automation for an hour", perform_action: "switch.toggle", target: { entity_id: "switch.bedroom_blinds_user_switch" }, active: { entity: "switch.bedroom_blinds_user_switch", state: "on" }, color: "orange", countdown: { entity: "switch.bedroom_blinds_user_switch", duration: 3600 } }] } }], image: "https://images.unsplash.com/photo-1766431066492-9bec8410a57b?w=1100&q=80&auto=format&fit=crop", layout: "image-full", image_color: "active", show_name: !0, info: [{ entity: "sensor.room_temperature_3", precision: 1 }], image_entities: ["media_player.bedroom_speaker"], max_entities: 2, image_position: "center 85%", status_below: !0, bar: "full", buttons: "top-center" }, { type: "custom:glass-room-card", name: "Laundry", icon: "mdi:tshirt-crew-outline", entities: [{ entity: "switch.wall_switch_2", icon: "mdi:lightbulb-outline", active_color: "yellow" }, { entity: "sensor.washer_job_state", icon: "mdi:washing-machine", active_color: "blue", tap_action: { action: "more-info" } }], image: "glass:demo/laundry.jpg", layout: "image-full", image_color: "active", show_name: !0, info: [{ entity: "sensor.washer_remaining_time", visible: { entity: "sensor.washer_machine_state", state: "run", and: { entity: "sensor.washer_job_state", state_not: ["finish", "none", "unknown", "unavailable"] } } }], max_entities: 2, image_position: "center 74%", status_below: !0, bar: "full", buttons: "top-center" }, { type: "custom:glass-room-card", name: "Bathroom", icon: "mdi:bathtub-outline", entities: [{ entity: "switch.switch_switch2", icon: "mdi:lightbulb-outline", active_color: "yellow", active: { or: [{ entity: "switch.switch", state: "on" }, { entity: "switch.switch_switch1", state: "on" }, { entity: "switch.switch_switch2", state: "on" }] }, tap_action: { action: "perform-action", perform_action: "script.bathroom_lights_toggle" }, count: ["switch.switch", "switch.switch_switch1", "switch.switch_switch2"] }, { entity: "binary_sensor.motion_sensor", icon: "mdi:minus-circle", tap_action: { action: "none" }, active: { or: [{ state: "on" }, { entity: "media_player.bathroom", state: "playing" }] } }, { entity: "media_player.bathroom", icon: "mdi:speaker", active_states: ["playing"], tap_action: { action: "toggle" }, name: "music", active: { state: "playing" } }], image: "https://images.unsplash.com/photo-1688786219616-598ed96aa19d?w=1100&q=80&auto=format&fit=crop", layout: "image-full", show_name: !0, info: [], max_entities: 2, image_position: "center 100%", contextual: [{ entity: "media_player.bathroom", name: "music", visible: { state: "playing" }, active: { state: "playing" }, icon: "mdi:music-note", artwork: !1 }], image_on: { or: [{ entity: "switch.switch", state: "on" }, { entity: "switch.switch_switch1", state: "on" }, { entity: "switch.switch_switch2", state: "on" }] }, status_below: !0, bar: "full", buttons: "top-center" }, { type: "custom:glass-room-card", name: "Hallway", icon: "mdi:coat-rack", entities: [{ entity: "light.hallway", icon: "mdi:lightbulb-outline" }], image: "https://images.unsplash.com/photo-1689263132088-c9d2233ca5b1?fm=jpg&q=70&w=900&auto=format&fit=crop", layout: "image-full", image_color: "active", show_name: !0, info: [{ entity: "sensor.room_temperature_2", precision: 1 }], max_entities: 2, bar: "full", status_below: !0, buttons: "top-center" }, { type: "custom:glass-room-card", name: "Toilet", icon: "mdi:toilet", entities: [{ entity: "switch.wall_switch", icon: "mdi:lightbulb-outline", active_color: "yellow" }, { entity: "binary_sensor.toilet_occupied", icon: "mdi:minus-circle", tap_action: { action: "none" }, name: "occupied" }], image: "https://images.unsplash.com/photo-1737233536991-8ee3f92b7781?w=900&q=75&auto=format&fit=crop", layout: "image-full", image_color: "active", show_name: !0, info: [{ entity: "sensor.radiator_current_temperature_2", precision: 1 }], max_entities: 2, bar: "full", image_position: "35% 80%", status_below: !0, buttons: "top-center" }] }, { type: "custom:glass-divider", name: "Running now", line: !1 }, { type: "custom:glass-now", lights: [{ name: "Living room", entities: ["light.living_room"], icon: "mdi:sofa" }, { name: "Kitchen", entities: ["light.wled_segment_1", "light.wled_segment_2", "light.kitchen_bar"], icon: "mdi:silverware-fork-knife" }, { name: "Laundry", entities: ["switch.wall_switch_2"], icon: "mdi:tshirt-crew-outline" }, { name: "Bathroom", entities: ["switch.switch", "switch.switch_switch1", "switch.switch_switch2"], icon: "mdi:bathtub-outline" }, { name: "Hallway", entities: ["light.hallway"], icon: "mdi:coat-rack" }, { name: "Toilet", entities: ["switch.wall_switch"], icon: "mdi:toilet" }], items: [{ entity: "media_player.apple_tv_4k", name: "TV", room: "Living room", icon: "mdi:television" }, { entity: "media_player.playstation_5", name: "PS5", room: "Living room", icon: "mdi:sony-playstation", active: { state_not: ["off", "standby", "unavailable", "unknown"] } }, { entity: "sensor.office_pc_cpu_load", name: "PC", room: "Office", icon: "mdi:laptop", detail: "sensor.office_pc_cpu_load" }, { entity: "media_player.office", name: "Music", room: "Kitchen", icon: "mdi:music-note" }, { entity: "media_player.bedroom_speaker", name: "Music", room: "Bedroom", icon: "mdi:music-note" }, { entity: "media_player.bathroom", name: "Music", room: "Bathroom", icon: "mdi:music-note" }, { entity: "input_boolean.kids_radio", name: "Stories", room: "Kids' room", icon: "mdi:music-note", off_action: { action: "perform-action", perform_action: "script.kids_radio_button_toggle" } }, { entity: "input_boolean.star_projector", name: "Projector", room: "Kids' room", icon: "mdi:projector" }, { type: "washer", entity: "sensor.washer_job_state", name: "Washing machine", room: "Laundry" }, { type: "mower", entity: "lawn_mower.mower", name: "Mower", progress: "sensor.mower_progress", time_left: "sensor.mower_time_left", area: "sensor.mower_work_area" }, { type: "vacuum", entity: "vacuum.vacuum", name: "Vacuuming", room: "device_tracker.vacuum", progress: "sensor.vacuum_mission_progress" }, { type: "vacuum", entity: "vacuum.mop", name: "Mopping", icon: "mdi:robot-mop", room: "device_tracker.mop", progress: "sensor.mop_mission_progress" }] }, { type: "custom:glass-divider", name: "Soon", line: !1 }, { type: "custom:glass-calendar", calendar_view: { days_off: ["calendar.holidays"] }, days: 14, max_events: 2, calendars: [{ entity: "calendar.family", color: "blue" }, { entity: "calendar.utilities", color: "orange" }], hide_empty: !0 }], overlay: [{ type: "custom:glass-alarm-ring" }, { type: "custom:glass-dock", items: [{ icon: "mdi:lightbulb-group", link: "#lights" }, { icon: "mdi:blinds-horizontal", link: "#blinds" }, { icon: "mdi:weather-partly-cloudy", link: "#weather" }, { icon: "mdi:music-note", link: "#media" }, { icon: "mdi:solar-power-variant", link: "#energy" }, { icon: "mdi:radiator", link: "#heating" }, { icon: "mdi:cctv", link: "#security" }, { icon: "mdi:broom", link: "#cleaning" }, { icon: "mdi:dots-horizontal-circle-outline", link: "#more" }], indicator: "dot", bare: !0, scroll: !0, fade: !0 }] } }, liquid: { rim_width: 1.25 }, appearance: "sun", time_tint: !1, overlay_source: { dashboard: "glass-demo-popups", view: "tablet", nav: !1 }, styles: { room_button_size: "46px", corner_shape: "round", liquid_squircle: 0, radius: "32px", room_strip_radius: "999px", liquid_edge_intensity: 0.09, liquid_edge_distance: 0.08, liquid_specular: 0.55, liquid_rim_light: 0.6, liquid_tint: 0.2 }, wallpaper: "glass:hills-day", look: "apple-home", overlay: [{ type: "custom:glass-alarm-ring" }, { type: "custom:glass-dock", items: [{ icon: "mdi:lightbulb-group", link: "#lights" }, { icon: "mdi:blinds-horizontal", link: "#blinds" }, { icon: "mdi:weather-partly-cloudy", link: "#weather" }, { icon: "mdi:music-note", link: "#media" }, { icon: "mdi:solar-power-variant", link: "#energy" }, { icon: "mdi:radiator", link: "#heating" }, { icon: "mdi:cctv", link: "#security" }, { icon: "mdi:broom", link: "#cleaning" }, { icon: "mdi:dots-horizontal-circle-outline", link: "#more" }], indicator: "dot", bare: !0, fade: !0 }], preset: "sidebar", dark: { wallpaper: "glass:hills-night-blue-soft" }, demo: !0 }] }] }, Jr = { title: "Glass demo – pop-ups", views: [{ title: "Tablet", path: "tablet", type: "sections", max_columns: 4, sections: [{ type: "grid", cards: [{ type: "custom:glass-popup", hash: "#heating", fit: "dashboard", background_opacity: 0, background_blur: 90, width: "1280px", auto_close: 60, icon: "mdi:radiator", name: "Room heating", scrim: "none", cards: [{ type: "custom:glass-popup-header", name: "Room heating", icon: "mdi:radiator" }, { type: "custom:glass-panel", glass: "none", layout: "row", gap: 22, padding: "0 6px", align: "stretch", height: "100%", cards: [{ type: "custom:glass-panel", role: "sidebar", gap: 26, padding: 22, view_layout: { grow: 0, shrink: 0, basis: "max(340px, calc((100% - 22px) * 0.36 / 1.36))" }, cards: [{ type: "custom:glass-heat-pump", view_layout: { shrink: 0 }, entities: { climate: "climate.heat_pump_heating", water_heater: "water_heater.heat_pump_domestic_hot_water", compressor: "binary_sensor.heat_pump_compressor", pump: "binary_sensor.heat_pump_circulation_pump", frost: "binary_sensor.heat_pump_frost_protection", phase: "sensor.heat_pump_compressor_phase", outside: "sensor.heat_pump_outside_temperature", supply: "sensor.heat_pump_secondary_circuit_supply_temperature", return: "sensor.heat_pump_return_temperature", dhw: "sensor.hot_water_temperature", dhw_mode: "select.heat_pump_dhw_operating_mode", curve_shift: "number.heat_pump_heating_curve_shift", curve_slope: "number.heat_pump_heating_curve_slope", compressor_starts: "sensor.heat_pump_compressor_starts", compressor_hours: "sensor.heat_pump_compressor_hours", rod_starts: "sensor.heat_pump_heating_rod_starts", rod_hours: "sensor.heat_pump_heating_rod_hours", pressure: "sensor.heat_pump_supply_pressure", flow: "sensor.heat_pump_volumetric_flow", dhw_active: "sensor.water_heating_on", rod: "binary_sensor.heat_pump_heating_rod" }, show_dhw_setpoint: !1 }, { type: "custom:glass-thermostat", entity: "sensor.heat_pump_supply_temperature", name: "Heating water", icon: "mdi:radiator", hours: 12, graph_entities: ["sensor.heating_on"], active: { entity: "sensor.heating_on", state: "on" }, view_layout: { grow: 1, basis: "80px" }, smoothing: 4, active_color: "orange", inline_value: !0 }, { type: "custom:glass-thermostat", entity: "sensor.current_water_temperature", name: "Water temperature", icon: "mdi:water-boiler", hours: 12, graph_entities: ["sensor.water_temperature"], active: { entity: "sensor.water_heating_on", state: "on" }, view_layout: { grow: 1, basis: "80px" }, smoothing: 4, active_color: "orange", inline_value: !0 }] }, { type: "custom:glass-panel", glass: "none", layout: "grid", columns: 3, rows: 3, gap: 16, padding: 0, view_layout: { grow: 1, basis: "0px" }, cards: [{ type: "custom:glass-thermostat", entity: "climate.radiator_6", temperature_entity: "sensor.room_temperature_4", name: "Living room", icon: "mdi:sofa", hours: 24 }, { type: "custom:glass-thermostat", entity: "climate.radiator_5", temperature_entity: "sensor.room_temperature_4", name: "Kitchen", icon: "mdi:silverware-fork-knife", hours: 24 }, { type: "custom:glass-thermostat", entity: "climate.radiator", temperature_entity: "sensor.room_temperature", name: "Office", icon: "mdi:chair-rolling", hours: 24 }, { type: "custom:glass-thermostat", entity: "climate.radiator_7", temperature_entity: "sensor.room_temperature_3", name: "Bedroom", icon: "mdi:bed-queen", hours: 24 }, { type: "custom:glass-thermostat", entity: "climate.radiator_4", name: "Kids' room", icon: "mdi:teddy-bear", hours: 24, temperature_entity: "sensor.radiator_current_temperature_4" }, { type: "custom:glass-thermostat", entity: "climate.radiator_3", temperature_entity: "sensor.room_temperature_2", name: "Hallway", icon: "mdi:hanger", hours: 24 }, { type: "custom:glass-thermostat", entity: "climate.radiator_2", name: "Toilet", icon: "mdi:toilet", hours: 24, temperature_entity: "sensor.radiator_current_temperature_2" }, { type: "custom:glass-thermostat", entity: "sensor.heat_pump_outside_temperature", name: "Outside", icon: "mdi:bench-back", hours: 48, view_layout: { span: 2 }, min_max: 24 }] }] }], header: !1 }] }, { type: "grid", cards: [{ type: "custom:glass-popup", hash: "#lights", fit: "dashboard", background_opacity: 0, background_blur: 90, width: "1280px", auto_close: 60, icon: "mdi:lightbulb-group", name: "Lights", scrim: "none", cards: [{ type: "custom:glass-popup-header", name: "Lights", icon: "mdi:lightbulb-group", buttons: [{ name: "All on", icon: "mdi:lightbulb-group", tap_action: { action: "perform-action", perform_action: "homeassistant.turn_on", target: { entity_id: ["light.living_room", "light.kitchen", "light.kitchen_led", "light.hallway", "switch.wall_switch", "switch.wall_switch_2", "switch.switch", "switch.switch_switch1", "switch.switch_switch2", "light.hub_light"] } } }, { name: "All off", icon: "mdi:lightbulb-group-off", tap_action: { action: "perform-action", perform_action: "homeassistant.turn_off", target: { entity_id: ["light.living_room", "light.kitchen", "light.kitchen_led", "light.hallway", "switch.wall_switch", "switch.wall_switch_2", "switch.switch", "switch.switch_switch1", "switch.switch_switch2", "light.hub_light"] } } }] }, { type: "custom:glass-panel", glass: "none", layout: "row", gap: 22, padding: "0 6px", align: "stretch", height: "100%", cards: [{ type: "custom:glass-panel", role: "sidebar", layout: "column", gap: 18, padding: 22, justify: "space-between", view_layout: { grow: 0, shrink: 0, basis: "max(340px, calc((100% - 22px) * 0.36 / 1.36))" }, cards: [{ type: "custom:glass-status-bar", layout: "pills", columns: 1, items: [{ entity: "automation.living_room_lights_by_daylight", icon: "mdi:brightness-auto", name: "Living room by daylight", text: "Off", tap_action: { action: "perform-action", perform_action: "automation.toggle", target: { entity_id: ["automation.living_room_lights_by_daylight", "automation.living_room_ligts_luminance_day_on_bright", "automation.living_room_ligts_luminance_dusk_on", "automation.living_room_ligts_luminance_day_off", "automation.living_room_ligts_luminance_night_nightlight", "automation.living_room_ligts_luminance_night_off", "automation.living_room_lights_off_by_sensor"] } }, rules: [{ state: "on", text: "On", icon_color: "orange" }] }, { entity: "automation.living_room_circadian", icon: "mdi:sun-clock-outline", name: "Living room – circadian", text: "Off", tap_action: { action: "toggle" }, rules: [{ state: "on", text: "On", icon_color: "orange" }] }, { entity: "automation.netflix_playing_living_room", icon: "mdi:television-play", name: "Living room during TV", text: "Off", tap_action: { action: "toggle" }, rules: [{ state: "on", text: "On", icon_color: "orange" }] }, { entity: "automation.turn_wled_kitchen_presence_on", icon: "mdi:account-arrow-right", name: "Counter by presence", text: "Off", tap_action: { action: "perform-action", perform_action: "automation.toggle", target: { entity_id: ["automation.turn_wled_kitchen_presence_on", "automation.turn_wled_kitchen_presence_off"] } }, rules: [{ state: "on", text: "On", icon_color: "orange" }] }, { entity: "automation.lights_kitchen_wled_water_temperature", icon: "mdi:water-thermometer-outline", name: "Counter – water temperature", text: "Off", tap_action: { action: "toggle" }, rules: [{ state: "on", text: "On", icon_color: "orange" }] }, { entity: "automation.hallway_night_light", icon: "mdi:weather-night", name: "Hallway – night light", text: "Off", tap_action: { action: "toggle" }, rules: [{ state: "on", text: "On", icon_color: "orange" }] }, { entity: "automation.toilet_light_by_motion", icon: "mdi:motion-sensor", name: "Toilet by motion", text: "Off", tap_action: { action: "toggle" }, rules: [{ state: "on", text: "On", icon_color: "orange" }] }, { entity: "automation.lights_bathroom", icon: "mdi:motion-sensor", name: "Bathroom by motion", text: "Off", tap_action: { action: "toggle" }, rules: [{ state: "on", text: "On", icon_color: "orange" }] }, { entity: "automation.kids_star_projector", icon: "mdi:clock-star-four-points-outline", name: "Projector on a timer", text: "Off", tap_action: { action: "toggle" }, rules: [{ state: "on", text: "On", icon_color: "orange" }] }, { entity: "automation.garden_lights_at_the_entrance", icon: "mdi:walk", name: "Garden by the entrance", text: "Off", tap_action: { action: "toggle" }, rules: [{ state: "on", text: "On", icon_color: "orange" }] }], view_layout: { grow: 1 }, gap: 6, styles: { pill_height: "44px" }, detail: "last_triggered" }] }, { type: "custom:glass-panel", glass: "none", layout: "column", gap: 16, padding: 0, view_layout: { grow: 1, basis: "0px" }, cards: [{ type: "custom:glass-panel", glass: "none", layout: "grid", columns: 3, gap: 16, padding: 0, view_layout: { shrink: 0, height: "auto" }, cards: [{ type: "custom:glass-light", name: "Living room", lights: [{ entity: "light.living_room", name: "Sofa", levels: [25, 50, 75, 100], scenes: [{ entity: "scene.living_room_relax", name: "Relax", image: "glass:demo/scene-relax.png" }, { entity: "scene.living_room_concentrate", name: "Focus", image: "glass:demo/scene-concentrate.png" }, { entity: "scene.living_room_read", name: "Read", image: "glass:demo/scene-read.png" }, { entity: "scene.living_room_nightlight", name: "Night", image: "glass:demo/scene-night.png" }, { entity: "scene.living_room_natural_light", name: "Natural", image: "glass:demo/scene-natural.png" }] }] }, { type: "custom:glass-light", name: "Kitchen", lights: [{ entity: "light.kitchen", name: "Bar", levels: [25, 50, 75, 100], scenes: [{ entity: "scene.kitchen_relax", name: "Relax", image: "glass:demo/scene-relax.png" }, { entity: "scene.kitchen_concentrate", name: "Focus", image: "glass:demo/scene-concentrate.png" }, { entity: "scene.kitchen_read", name: "Read", image: "glass:demo/scene-read.png" }, { entity: "scene.kitchen_nightlight", name: "Night", image: "glass:demo/scene-night.png" }, { entity: "scene.kitchen_natural_light", name: "Natural", image: "glass:demo/scene-natural.png" }] }, { entity: "light.kitchen_led", name: "Counter LED", presets: "select.kitchen_led_preset", preset_options: [{ option: "Upper light", name: "Upper", icon: "mdi:light-flood-up" }, { option: "Lower light", name: "Lower", icon: "mdi:light-flood-down" }, { option: "All lights", name: "All", icon: "mdi:led-strip-variant" }] }] }, { type: "custom:glass-light", name: "Hallway", lights: [{ entity: "light.hallway", name: "Ceiling", levels: [25, 50, 75, 100], scenes: [{ entity: "scene.hallway_relax", name: "Relax", image: "glass:demo/scene-relax.png" }, { entity: "scene.hallway_concentrate", name: "Focus", image: "glass:demo/scene-concentrate.png" }, { entity: "scene.hallway_read", name: "Read", image: "glass:demo/scene-read.png" }, { entity: "scene.hallway_nightlight", name: "Night", image: "glass:demo/scene-night.png" }, { entity: "scene.hallway_natural_light", name: "Natural", image: "glass:demo/scene-natural.png" }] }, { entity: "light.hub_light", name: "Hub", icon: "mdi:lightbulb-night-outline" }] }, { type: "custom:glass-light", name: "Kids' room", lights: [{ entity: "input_boolean.star_projector", name: "Star projector", icon: "mdi:star-shooting-outline" }] }, { type: "custom:glass-light", name: "Bathroom", lights: [{ entity: "switch.switch", entities: ["switch.switch", "switch.switch_switch1", "switch.switch_switch2"], name: "Lights", icon: "mdi:ceiling-light" }] }, { type: "custom:glass-light", name: "Toilet", lights: [{ entity: "switch.wall_switch", name: "Ceiling", icon: "mdi:ceiling-light" }] }, { type: "custom:glass-light", name: "Laundry", lights: [{ entity: "switch.wall_switch_2", name: "Ceiling", icon: "mdi:ceiling-light" }] }, { type: "custom:glass-light", name: "Garden", lights: [{ entity: "light.garden_front", name: "Path lights" }] }], equal_rows: !1, masonry: !0 }], justify: "start" }] }], header: !1 }] }, { type: "grid", cards: [{ type: "custom:glass-popup", hash: "#blinds", fit: "dashboard", background_opacity: 0, background_blur: 90, width: "1120px", auto_close: 60, scrim: "none", icon: "mdi:blinds-horizontal", name: "Blinds", cards: [{ type: "custom:glass-popup-header", name: "Blinds", icon: "mdi:blinds-horizontal", buttons: [{ name: "All up", icon: "mdi:arrow-collapse-up", confirm: !0, tap_action: { action: "perform-action", perform_action: "cover.open_cover", target: { entity_id: ["cover.office", "cover.kids_room", "cover.balcony"] } } }, { name: "All down", icon: "mdi:arrow-collapse-down", confirm: !0, tap_action: { action: "perform-action", perform_action: "cover.close_cover", target: { entity_id: ["cover.office", "cover.kids_room", "cover.balcony"] } } }] }, { type: "custom:glass-panel", glass: "none", layout: "row", gap: 22, padding: "0 6px", align: "stretch", cards: [{ type: "custom:glass-panel", role: "sidebar", gap: 10, padding: 16, view_layout: { grow: 0, shrink: 0, basis: "max(340px, calc((100% - 22px) * 0.36 / 1.36))" }, cards: [{ type: "custom:glass-automation", entity: "automation.blinds_auto", title: "Blinds automation", pause_for: "input_select.blinds_auto_pause", resume_at: "input_datetime.blinds_auto_resume", pause_until: "input_datetime.blinds_auto_until" }, { type: "custom:glass-sun-shading", sun: "sun.sun", light: "sensor.sun_sensor_luminance", shading: "sensor.blinds_shading_level", target_tilt: "sensor.blinds_target_tilt", horizon: 4, azimuth_from: 195, azimuth_to: 305, azimuth_high_from: 215, azimuth_high_to: 305, azimuth_high_above: 20 }, { type: "custom:glass-value-grid", title: "Slat tilt", columns: [{ name: "Strong sun", icon: "mdi:white-balance-sunny", months_from: "input_number.blinds_summer_from", months_to: "input_number.blinds_summer_to" }, { name: "Weak sun", icon: "mdi:weather-sunny-off" }], rows: [{ name: "Min", entities: ["input_number.blinds_summer_min", "input_number.blinds_winter_min"] }, { name: "Mid", entities: ["input_number.blinds_summer_medium", "input_number.blinds_winter_medium"] }, { name: "Max", entities: ["input_number.blinds_summer_max", "input_number.blinds_winter_max"] }] }] }, { type: "custom:glass-panel", glass: "none", layout: "grid", columns: 3, gap: 16, padding: 0, equal_rows: !1, view_layout: { grow: 1, basis: "0px" }, cards: [{ type: "custom:glass-blind", entity: "cover.office", name: "Office", icon: "mdi:desk", pause: "switch.office_blinds_user_switch", pause_duration: 3600, positions: [{ name: "Up", icon: "mdi:chevron-up", script: "script.open_blinds_office" }, { name: "Down", icon: "mdi:chevron-down", script: "script.close_blinds_office" }], tilts: [{ name: "Min", script: "script.tilt_blinds_office_min" }, { name: "Mid", script: "script.tilt_blinds_office_mid" }, { name: "Max", script: "script.tilt_blinds_office_max" }], view_layout: { align: "start" } }, { type: "custom:glass-blind", entity: "cover.kids_room", name: "Kids' room", icon: "mdi:teddy-bear", pause: "switch.kids_blinds_user_switch", pause_duration: 3600, positions: [{ name: "Up", icon: "mdi:chevron-up", script: "script.open_blinds_kids" }, { name: "Down", icon: "mdi:chevron-down", script: "script.close_blinds_kids" }], tilts: [{ name: "Min", script: "script.tilt_blinds_kids_min" }, { name: "Mid", script: "script.tilt_blinds_kids_mid" }, { name: "Max", script: "script.tilt_blinds_kids_max" }], view_layout: { align: "start" } }, { type: "custom:glass-blind", entity: "cover.balcony", name: "Bedroom", icon: "mdi:bed", pause: "switch.bedroom_blinds_user_switch", pause_duration: 3600, positions: [{ name: "Up", icon: "mdi:chevron-up", script: "script.open_blinds_bedroom" }, { name: "Down", icon: "mdi:chevron-down", script: "script.close_blinds_bedroom" }], tilts: [{ name: "Min", script: "script.tilt_blinds_bedroom_min" }, { name: "Mid", script: "script.tilt_blinds_bedroom_mid" }, { name: "Max", script: "script.tilt_blinds_bedroom_max" }], view_layout: { align: "start" } }], align: "start" }] }], header: !1 }] }, { type: "grid", cards: [{ type: "custom:glass-popup", hash: "#cleaning", fit: "dashboard", background_opacity: 0, background_blur: 90, width: "1280px", auto_close: 60, icon: "mdi:broom", name: "Cleaning", scrim: "none", cards: [{ type: "custom:glass-popup-header", name: "Cleaning", icon: "mdi:broom", buttons: [{ name: "Vacuum everywhere", icon: "mdi:robot-vacuum-variant", tap_action: { action: "perform-action", perform_action: "vacuum.start", target: { entity_id: "vacuum.vacuum" } }, confirm: !0 }, { name: "Mop everywhere", icon: "mdi:water-outline", tap_action: { action: "perform-action", perform_action: "vacuum.start", target: { entity_id: "vacuum.mop" } }, confirm: !0 }, { name: "Vacuum and mop", icon: "mdi:broom", tap_action: { action: "perform-action", perform_action: "script.turn_on", target: { entity_id: "script.vacuum_and_mop" } }, confirm: !0 }] }, { type: "custom:glass-panel", glass: "none", layout: "row", gap: 22, padding: "0 6px", align: "stretch", height: "100%", cards: [{ type: "custom:glass-panel", role: "sidebar", layout: "column", gap: 18, padding: 22, view_layout: { grow: 0, shrink: 0, basis: "max(340px, calc((100% - 22px) * 0.36 / 1.36))" }, cards: [{ type: "custom:glass-appliance", select_group: "cleaning", entity: "vacuum.vacuum", name: "Vacuum", icon: "mdi:robot-vacuum-variant", battery: "sensor.vacuum_battery", select: "roomba", progress: "sensor.vacuum_mission_progress", charging: "sensor.vacuum_phase", room_names: { Hallway: "Hallway", "Living Room": "Living room", Kitchen: "Kitchen" } }, { type: "custom:glass-appliance", select_group: "cleaning", entity: "vacuum.mop", name: "Mop", icon: "mdi:robot-vacuum", battery: "sensor.mop_battery", select: "braava", progress: "sensor.mop_mission_progress", charging: "sensor.mop_phase", room_names: { Hallway: "Hallway", "Living Room": "Living room", Kitchen: "Kitchen" } }, { type: "custom:glass-appliance", select_group: "cleaning", entity: "lawn_mower.mower", name: "Mower", icon: "mdi:robot-mower", progress: "sensor.mower_progress", battery: "sensor.mower_battery", charging: "binary_sensor.mower_charging", pause: { action: "perform-action", perform_action: "script.mower_pause" }, resume: { action: "perform-action", perform_action: "script.mower_unpause" }, nudge: { up: "button.mower_emergency_nudge_forward", left: "button.mower_emergency_nudge_left", right: "button.mower_emergency_nudge_right", down: "button.mower_emergency_nudge_back" }, select: "mower", picked_first: !0 }, { type: "custom:glass-appliance", select_group: "cleaning", entity: "sensor.washer_job_state", name: "Washing machine", icon: "mdi:washing-machine", machine: "sensor.washer_machine_state", remaining: "sensor.washer_remaining_time", kind: "washer" }] }, { type: "custom:glass-panel", bar: !0, layout: "column", gap: 12, padding: 14, view_layout: { grow: 1, basis: "0px" }, cards: [{ type: "custom:glass-room-map", entity: "vacuum.vacuum", map: "image.vacuum_rooms_map", room_names: { Hallway: "Hallway", "Living Room": "Living room", Kitchen: "Kitchen" }, options: [{ entity: "select.vacuum_carpet_boost_select", name: "Suction", icon: "mdi:fan", option_names: { automatic: "Automatic", eco: "Eco", performance: "Strong" } }, { entity: "select.vacuum_cleaning_passes", name: "Passes", icon: "mdi:repeat", option_names: { Auto: "Automatic", "One pass": "Once", "Two passes": "Twice" } }], visibility: [{ condition: "select", group: "cleaning", id: "roomba" }], view_layout: { grow: 1 } }, { type: "custom:glass-room-map", entity: "vacuum.mop", map: "image.mop_rooms_map", room_names: { "Living room": "Living room", Hallway: "Hallway" }, options: [{ entity: "select.mop_reusable_pad_wetness", name: "Water", icon: "mdi:water-outline", option_names: { 1: "A little", 2: "Medium", 3: "A lot" } }], visibility: [{ condition: "select", group: "cleaning", id: "braava" }], view_layout: { grow: 1 } }, { type: "custom:glass-tabs", group: "cleaning_mower", default: "front", tabs: [{ id: "front", name: "Camera", icon: "mdi:cctv" }, { id: "zones", name: "Zones", icon: "mdi:map-marker-radius-outline" }], visibility: [{ condition: "select", group: "cleaning", id: "mower" }] }, { type: "picture", image: "https://images.unsplash.com/photo-1558904541-efa843a96f01?w=1100&q=80&auto=format&fit=crop&h=619", view_layout: { grow: 1 }, visibility: [{ condition: "select", group: "cleaning", id: "mower" }, { condition: "select", group: "cleaning_mower", id: "front" }] }, { type: "custom:glass-room-map", entity: "lawn_mower.mower", tracker: "device_tracker.mower", room_names: { "Area 3": "Zone 3", "Area 5": "Zone 5" }, settings: { angle: "number.mower_cutting_path_angle", height: "number.mower_blade_height", speed: "number.mower_working_speed", spacing: "number.mower_path_spacing" }, visibility: [{ condition: "select", group: "cleaning", id: "mower" }, { condition: "select", group: "cleaning_mower", id: "zones" }], view_layout: { grow: 1 }, satellite: !1 }] }] }], header: !1 }] }, { type: "grid", cards: [{ type: "custom:glass-popup", hash: "#weather", fit: "dashboard", background_opacity: 0, background_blur: 90, width: "1080px", auto_close: 60, icon: "mdi:weather-partly-cloudy", name: "Weather", scrim: "none", cards: [{ type: "custom:glass-popup-header", name: "Weather", icon: "mdi:weather-partly-cloudy" }, { type: "custom:glass-panel", glass: "none", layout: "row", gap: 16, padding: 0, align: "stretch", height: "100%", cards: [{ type: "custom:glass-panel", role: "sidebar", view_layout: { grow: 0, shrink: 0, basis: "max(340px, calc((100% - 22px) * 0.36 / 1.36))" }, padding: 22, cards: [{ type: "custom:glass-clock-weather", weather: "weather.home", show_clock: !1, show_date: !1, show_condition: !0, daily_forecast: 4, hourly_forecast: 4, details: ["humidity", "pressure", "wind", "apparent_temperature", "cloud_coverage", "precipitation", "sunrise", "sunset"], details_columns: 2, tap_action: { action: "none" }, dividers: !0, temperature_entity: "sensor.heat_pump_outside_temperature" }] }, { type: "custom:glass-panel", glass: "none", layout: "column", gap: 16, padding: 0, view_layout: { grow: 1 }, cards: [{ type: "custom:glass-radar", controls_glass: "liquid-gl", zoom: 7, frames: 7, height: "fill", style: "rain", styles: ["rain", "clouds"], view_layout: { grow: 1, basis: "0px" }, forecast: 3 }, { type: "custom:glass-air-quality", entity: "sensor.air_quality_index_air_quality_index", view_layout: { shrink: 0 }, pollutants: ["sensor.air_quality_index_nitrogen_dioxide", "sensor.air_quality_index_ozone", "sensor.air_quality_index_pm10", "sensor.air_quality_index_pm2_5", "sensor.air_quality_index_sulphur_dioxide"] }] }] }], header: !1 }] }, { type: "grid", cards: [{ type: "custom:glass-popup", hash: "#media", fit: "dashboard", background_opacity: 0, background_blur: 90, width: "1280px", auto_close: 120, icon: "mdi:music-note", name: "Music", scrim: "none", cards: [{ type: "custom:glass-popup-header", name: "Music", icon: "mdi:music-note", search: !0, search_placeholder: "Search music", title_width: "calc(max(340px, calc((100cqw - 22px) * 0.36 / 1.36)) - 20px)" }, { type: "custom:glass-panel", glass: "none", layout: "row", gap: 16, padding: 0, align: "stretch", height: "100%", cards: [{ type: "custom:glass-panel", role: "sidebar", view_layout: { grow: 0, shrink: 0, basis: "max(340px, calc((100% - 22px) * 0.36 / 1.36))" }, padding: 22, cards: [{ type: "custom:glass-media", entity: "media_player.kitchen_speaker", entities: ["media_player.office_speaker", "media_player.living_room_speaker", "media_player.bathroom_speaker"], library_from: "media_player.youtube_music", music_assistant_url: "http://music-assistant.demo.invalid:8095", music_assistant_token: "demo", tv_sources: [{ speaker: "media_player.living_room_speaker", tv: "media_player.living_room_tv", sources: [{ entity: "media_player.living_room_youtube", input: "Apple TV" }, { entity: "media_player.living_room_apple_tv", input: "Apple TV" }] }], show: "player" }] }, { type: "custom:glass-media", entity: "media_player.kitchen_speaker", entities: ["media_player.office_speaker", "media_player.living_room_speaker", "media_player.bathroom_speaker"], library_from: "media_player.youtube_music", music_assistant_url: "http://music-assistant.demo.invalid:8095", music_assistant_token: "demo", tv_sources: [{ speaker: "media_player.living_room_speaker", tv: "media_player.living_room_tv", sources: [{ entity: "media_player.living_room_youtube", input: "Apple TV" }, { entity: "media_player.living_room_apple_tv", input: "Apple TV" }] }], show: "library", view_layout: { grow: 1, basis: "0px" } }] }], header: !1 }] }, { type: "grid", cards: [{ type: "custom:glass-popup", hash: "#energy", fit: "dashboard", background_opacity: 0, background_blur: 50, width: "1280px", auto_close: 60, icon: "mdi:solar-power-variant", name: "Energy", scrim: "none", cards: [{ type: "custom:glass-panel", glass: "none", layout: "column", gap: 10, padding: "0 6px", height: "100%", cards: [{ type: "custom:glass-popup-header", name: "Energy", icon: "mdi:solar-power-variant", view_layout: { height: "auto" }, cards: [{ type: "custom:glass-period-bar", offset_entity: "input_number.counter_graph", select_entity: "input_select.graph_day_month_year", current_entity: "input_boolean.switch_current", now_label: "Now" }] }, { type: "custom:glass-panel", glass: "none", layout: "row", gap: 22, padding: 0, align: "stretch", cards: [{ type: "custom:glass-panel", role: "sidebar", gap: 20, padding: 18, view_layout: { grow: 0, shrink: 0, basis: "max(340px, calc((100% - 22px) * 0.36 / 1.36))" }, styles: { "--mod-card-background": "transparent", "--mod-card-border": "transparent", "--mod-card-shadow": "transparent", "--mod-card-inset-shadow": "transparent", "--mod-card-gradient-start": "transparent", "--mod-card-gradient-mid": "transparent", "--mod-card-gradient-end": "transparent", "--text-color": "var(--glass-text, #fff)" }, cards: [{ type: "custom:solar-arc-card", arc: { solar_production: "sensor.pv_power", house_consumption: "sensor.house_consumption", grid_power: "sensor.active_power", arc_title_show: !1, flow_style: "laser", flow_count_slow: 4, flow_count_fast: 2, style: { arc_pill_bg_color: "var(--glass-energy-pill, rgba(255,255,255,0.14))", arc_pill_text_color: "var(--glass-energy-text, var(--glass-text, #fff))", arc_text_color: "var(--glass-energy-text, var(--glass-text, #fff))", arc_home_color: "#ff9f0a", arc_sun_flow_color: "#febc2e", arc_flow_line_color: "color-mix(in srgb, var(--glass-energy-text, var(--glass-text, #fff)) 12%, transparent)" } }, sankey: { sankey_show: !0, sankey_title_show: !1, layout: "horizontal", sections: [{ entities: [{ entity_id: "sensor.grid_consumption", name: "Grid", color: "#0084FF", children: ["sensor.house_consumption"] }, { entity_id: "sensor.pv_power", name: "Sun", color: "#febc2e", children: ["sensor.house_consumption", "sensor.power_sell"] }] }, { entities: [{ entity_id: "sensor.house_consumption", name: "House", color: "#ff9f0a", children: ["sensor.house_consumption_1floor", "sensor.house_consumption_0floor", "sensor.house_consumption_rest", "sensor.consumption_inverter"] }, { entity_id: "sensor.power_sell", type: "remaining_parent_state", name: "Export", color: "#32D74B" }] }, { entities: [{ entity_id: "sensor.house_consumption_1floor", name: "Phase 1", color: "#5AC8FA" }, { entity_id: "sensor.house_consumption_0floor", name: "Phase 2", color: "#5AC8FA" }, { entity_id: "sensor.house_consumption_rest", name: "Phase 3", color: "#5AC8FA" }, { entity_id: "sensor.consumption_inverter", name: "Inverter", color: "#5AC8FA" }] }], style: { sankey_text_color_primary: "var(--glass-energy-text, var(--glass-text, #fff))", sankey_text_color_secondary: "var(--glass-energy-text-2, var(--glass-text-secondary, rgba(235,235,245,0.85)))" }, sankey_title_icon_show: !1 }, view_layout: { shadow_css: ".card { background: none !important; border: 0 !important; box-shadow: none !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important; padding: 0 !important; } .card::before, .card::after { display: none !important; } #sun-pill foreignObject { transform-box: fill-box; transform-origin: center; transform: scale(1.18); }" } }, { type: "custom:glass-status-bar", layout: "figures", columns: 3, items: [{ name: "Total", entity: "sensor.virtual_battery_contract", unit: "kWh", secondary: { entity: "sensor.electricity_cost_year", unit: "USD" }, tap_action: { action: "none" } }, { name: "Month", entity: "sensor.virtual_battery_month", unit: "kWh", secondary: { entity: "sensor.electricity_cost_month", unit: "USD" }, tap_action: { action: "none" } }, { name: "Today", entity: "sensor.energy_virtual_batery_day", unit: "kWh", secondary: { entity: "sensor.electricity_cost_day", unit: "USD" }, tap_action: { action: "none" } }], graph: { entity: "sensor.energy_virtual_batery_day", hours: 24 }, styles: { "--glass-graph-height": "36px" } }], justify: "start" }, { type: "custom:glass-panel", layout: "column", gap: 10, padding: 16, cards: [{ type: "custom:glass-status-bar", layout: "pills", columns: 4, items: [{ name: "Export", icon: "mdi:transmission-tower-import", icon_color: "orange", entity: "sensor.electricity_statistics", attribute: "data.Production", unit: "kWh", tap_action: { action: "none" }, hold_action: { action: "none" }, rules: [{ when: [{ entity: "input_select.graph_day_month_year", state: "Day" }, { entity: "input_number.counter_graph", above: -1 }], entity: "sensor.energy_buy_daily", attribute: null }] }, { name: "Use", icon: "mdi:home-import-outline", icon_color: "orange", entity: "sensor.electricity_statistics", attribute: "data.Consumption", unit: "kWh", tap_action: { action: "none" }, hold_action: { action: "none" }, rules: [{ when: [{ entity: "input_select.graph_day_month_year", state: "Day" }, { entity: "input_number.counter_graph", above: -1 }], entity: "sensor.energy_consumption_daily", attribute: null }] }, { name: "Bought", icon: "mdi:transmission-tower-export", icon_color: "orange", entity: "sensor.electricity_statistics", attribute: "data.GridBuy", unit: "kWh", tap_action: { action: "none" }, hold_action: { action: "none" }, rules: [{ when: [{ entity: "input_select.graph_day_month_year", state: "Day" }, { entity: "input_number.counter_graph", above: -1 }], entity: "sensor.energy_sell_daily", attribute: null }] }, { name: "Solar", icon: "mdi:solar-power-variant-outline", icon_color: "orange", entity: "sensor.energy_generation_daily", tap_action: { action: "none" }, hold_action: { action: "none" }, rules: [{ when: { entity: "input_select.graph_day_month_year", state: "Month" }, entity: "sensor.energy_generation_monthly" }, { when: { entity: "input_select.graph_day_month_year", state: "Year" }, entity: "sensor.energy_generation_yearly" }] }] }, { type: "custom:glass-divider", name: "Solar and use", icon: "mdi:home-lightning-bolt-outline", margin: 0, line: !1 }, { type: "custom:glass-chart", offset_entity: "input_number.counter_graph", select_entity: "input_select.graph_day_month_year", card: { type: "custom:apexcharts-card", stacked: !0, apex_config: { chart: { type: "area" } } }, day: { update_interval: "15m", series: [{ entity: "sensor.total_load", name: "Use", unit: "kW", transform: "return -x", type: "column", group_by: { func: "diff", start_with_last: !0 }, opacity: 0.5 }, { entity: "sensor.today_s_pv_generation", name: "Solar", unit: "kW", type: "column", group_by: { func: "diff", start_with_last: !0 } }] }, month: { update_interval: "1h", series: [{ entity: "sensor.pnd_data", name: "Use", unit: "kW", type: "column", attribute: "consumption", data_generator: `return entity.attributes.pnddate.map((pnd, index) => {
  return [new Date(pnd).getTime(), Number(entity.attributes.consumption[index])];
});
`, invert: !0, group_by: { func: "sum" }, opacity: 0.5 }, { entity: "sensor.pnd_data", name: "Export", unit: "kW", type: "column", attribute: "production", data_generator: `return entity.attributes.pnddate.map((pnd, index) => {
  return [new Date(pnd).getTime(), Number(entity.attributes.production[index])];
});
`, group_by: { func: "sum" } }] }, year: { update_interval: "1h", series: [{ entity: "sensor.pnd_data", name: "Use", unit: "kW", type: "column", attribute: "consumption", data_generator: `return entity.attributes.pnddate.map((pnd, index) => {
  return [new Date(pnd).getTime(), Number(entity.attributes.consumption[index])];
});
`, invert: !0, group_by: { func: "sum" }, opacity: 0.5 }, { entity: "sensor.pnd_data", name: "Export", unit: "kW", type: "column", attribute: "production", data_generator: `return entity.attributes.pnddate.map((pnd, index) => {
  return [new Date(pnd).getTime(), Number(entity.attributes.production[index])];
});
`, group_by: { func: "sum" } }], apex_config: { yaxis: [{ labels: { show: !1 }, axisBorder: { show: !1 }, axisTicks: { show: !1 } }] } }, height: 214 }, { type: "custom:glass-divider", name: "Export to the grid", icon: "mdi:transmission-tower-import", margin: 0, line: !1 }, { type: "custom:glass-chart", offset_entity: "input_number.counter_graph", select_entity: "input_select.graph_day_month_year", card: { type: "custom:apexcharts-card", apex_config: { chart: { type: "area" } }, yaxis: [{ decimals: 0 }] }, day: { series: [{ entity: "sensor.active_power", transform: "return x/1000", unit: "kW", type: "column", group_by: { duration: "15m", func: "max" }, name: "Export" }], update_interval: "15m" }, month: { series: [{ entity: "sensor.pnd_data", unit: "kW", type: "column", attribute: "production", data_generator: `return entity.attributes.pnddate.map((pnd, index) => {
  return [new Date(pnd).getTime(), Number(entity.attributes.production[index])];
});
`, group_by: { func: "sum" }, name: "Export" }] }, year: { series: [{ entity: "sensor.total_energy_buy", unit: "kWh", type: "column", group_by: { func: "diff", start_with_last: !0 }, name: "Export" }], update_interval: "1h" }, height: 174 }], bar: !0, glass_tint: { color: [255, 255, 255], strength: 30 }, view_layout: { grow: 1, basis: "0px" } }], view_layout: { grow: 1, shrink: 1, basis: "0px" } }] }], header: !1 }] }, { type: "grid", cards: [{ type: "custom:glass-popup", hash: "#security", fit: "dashboard", background_opacity: 0, background_blur: 50, width: "1280px", auto_close: 60, icon: "mdi:cctv", name: "Security", scrim: "none", cards: [{ type: "custom:glass-popup-header", name: "Security", icon: "mdi:cctv", cards: [{ type: "custom:glass-security", entity: "alarm_control_panel.hub_security", layout: "header", modes: ["home", "away", "night"] }], buttons: [{ name: "Entrance", icon: "mdi:door", tap_action: { action: "perform-action", perform_action: "script.multi_tap_action", data: { actions: [{ service: "input_boolean.turn_off", entity_id: "input_boolean.switch_security_camera_2" }, { service: "input_boolean.turn_on", entity_id: "input_boolean.switch_security_camera_1" }] } }, active: { entity: "input_boolean.switch_security_camera_1", state: "on" } }, { name: "Garden", icon: "mdi:tree-outline", tap_action: { action: "perform-action", perform_action: "script.multi_tap_action", data: { actions: [{ service: "input_boolean.turn_off", entity_id: "input_boolean.switch_security_camera_1" }, { service: "input_boolean.turn_on", entity_id: "input_boolean.switch_security_camera_2" }] } }, active: { entity: "input_boolean.switch_security_camera_2", state: "on" } }] }, { type: "custom:glass-camera", layout: "side", list_glass: "dark-liquid-gl", height: "100%", player_glass: "liquid-gl", badge_glass: "liquid-gl", show_timeline: !0, cameras: [{ camera: "camera.front_door", name: "Entrance", icon: "mdi:door", frigate_camera: "frontdoor", active: { entity: "input_boolean.switch_security_camera_1", state: "on" }, items: [{ entity: "switch.front_door_light", name: "Light", icon: "mdi:lightbulb-outline", text: "Off", rules: [{ state: "on", text: "On", icon_color: "orange" }] }, { entity: "select.front_door_nightvision", name: "Night vision", icon: "mdi:weather-night", dropdown: !0, rules: [{ state_not: "Off", icon_color: "orange" }], option_names: { Off: "Off", "B&W Night Vision": "Black and white", "Color Night Vision": "Colour" } }] }, { camera: "camera.garden", name: "Garden", icon: "mdi:tree-outline", frigate_camera: "garden", active: { entity: "input_boolean.switch_security_camera_2", state: "on" }, items: [{ entity: "switch.garden_light", name: "Light", icon: "mdi:lightbulb-outline", text: "Off", rules: [{ state: "on", text: "On", icon_color: "orange" }] }, { entity: "select.garden_nightvision", name: "Night vision", icon: "mdi:weather-night", dropdown: !0, rules: [{ state_not: "Off", icon_color: "orange" }], option_names: { Off: "Off", "B&W Night Vision": "Black and white", "Color Night Vision": "Colour" } }] }] }], header: !1 }] }, { type: "grid", cards: [{ type: "custom:glass-popup", hash: "#more", fit: "dashboard", background_opacity: 0, background_blur: 50, width: "1080px", auto_close: 60, icon: "mdi:dots-horizontal-circle-outline", name: "More", scrim: "none", cards: [{ type: "custom:glass-popup-header", name: "More", icon: "mdi:dots-horizontal-circle-outline" }, { type: "custom:glass-panel", glass: "none", layout: "column", gap: 14, padding: "0 6px", cards: [{ type: "custom:glass-panel", glass: "none", layout: "column", gap: 14, padding: 0, collapsible: !0, title: "Security", icon: "mdi:shield-home", description: "Arm and disarm the alarm – the keypad and what's open", cards: [{ type: "custom:glass-security", entity: "alarm_control_panel.hub_security" }] }, { type: "custom:glass-panel", glass: "none", layout: "column", gap: 14, padding: 0, collapsible: !0, title: "Alarms", icon: "mdi:alarm", description: "Wake-up alarms – their times, days and sound", cards: [{ type: "custom:glass-alarms" }] }, { type: "custom:glass-panel", glass: "none", layout: "column", gap: 14, padding: 0, collapsible: !0, title: "Alarm ringing", icon: "mdi:alarm-bell", description: "An alarm over the whole dashboard – snooze it or slide to stop", cards: [{ type: "custom:glass-room-card", layout: "compact", name: "Ring an alarm", image: "glass:demo/alarm-morning.jpg", status: "info", info: [{ text: "Kids' room – snooze it or slide to stop" }], tap_action: { action: "perform-action", perform_action: "input_boolean.turn_on", target: { entity_id: "input_boolean.glass_alarm_1_ringing" } }, entities: [{ entity: "input_boolean.glass_alarm_1_ringing", icon: "mdi:alarm-bell", name: "Ring" }] }] }, { type: "custom:glass-panel", glass: "none", layout: "column", gap: 14, padding: 0, collapsible: !0, title: "Screensaver player", icon: "mdi:monitor-screenshot", description: "The media player as the whole screen – a kiosk's screensaver", cards: [{ type: "custom:glass-room-card", layout: "compact", name: "Open the screensaver", image: "https://yt3.googleusercontent.com/93wEzW_3yAmPTCz4Ifov5EMT27W1_u1VRL0BpPtx14nAaDn1Cc_0xOZF6S0tJlXVymXLUy_mQZXPfLme5g=w544-h544-l90-rj", status: "info", info: [{ text: "What plays, big – a touch for the buttons" }], tap_action: { action: "navigate", navigation_path: "#screensaver" } }] }, { type: "custom:glass-panel", glass: "none", layout: "column", gap: 14, padding: 0, collapsible: !0, title: "Calendar", icon: "mdi:calendar-month", description: "The family's month and week – tap a day to add an event", cards: [{ type: "custom:glass-calendar-view", height: "680px", close: !1, days_off: ["calendar.holidays"], calendars: [{ entity: "calendar.family", color: "blue" }, { entity: "calendar.utilities", color: "orange" }] }] }] }], header: !1 }] }, { type: "grid", cards: [{ type: "custom:glass-popup", hash: "#security_front", fit: "dashboard", background_opacity: 0, background_blur: 90, width: "1280px", auto_close: 60, icon: "mdi:cctv", name: "Security", scrim: "none", cards: [{ type: "custom:glass-popup-header", name: "Security", icon: "mdi:cctv" }, { type: "custom:layout-card", layout_type: "custom:grid-layout", layout: { "grid-template-columns": "1fr", "grid-template-rows": "min-content", "grid-template-areas": `"security_stream_front"
` }, cards: [{ type: "picture", image: "glass:demo/camera-front.jpg", view_layout: { "grid-area": "security_stream_front" } }] }], header: !1 }] }, { type: "grid", cards: [{ type: "custom:glass-popup", hash: "#security_garden", fit: "dashboard", background_opacity: 0, background_blur: 90, width: "1280px", auto_close: 60, icon: "mdi:cctv", name: "Security", scrim: "none", cards: [{ type: "custom:glass-popup-header", name: "Security", icon: "mdi:cctv" }, { type: "custom:layout-card", layout_type: "custom:grid-layout", layout: { "grid-template-columns": "1fr", "grid-template-rows": "min-content", "grid-template-areas": `"security_stream_garden"
` }, cards: [{ type: "picture", image: "glass:demo/camera-garden.jpg", view_layout: { "grid-area": "security_stream_garden" } }] }], header: !1 }] }] }, { title: "Mobile", path: "mobile", type: "sections", max_columns: 4, sections: [{ type: "grid", cards: [{ type: "custom:glass-popup", hash: "#heating", fit: "dashboard", background_opacity: 0, background_blur: 50, width: "340px", icon: "mdi:radiator", name: "Room heating", scrim: "none", cards: [{ type: "custom:glass-panel", glass: "none", layout: "column", gap: 14, padding: 0, cards: [{ type: "custom:glass-popup-header", name: "Room heating", icon: "mdi:radiator", view_layout: { height: "auto" } }, { type: "custom:glass-panel", role: "sidebar", gap: 26, padding: 22, view_layout: { height: "auto" }, cards: [{ type: "custom:glass-heat-pump", view_layout: { shrink: 0 }, entities: { climate: "climate.heat_pump_heating", water_heater: "water_heater.heat_pump_domestic_hot_water", compressor: "binary_sensor.heat_pump_compressor", pump: "binary_sensor.heat_pump_circulation_pump", frost: "binary_sensor.heat_pump_frost_protection", phase: "sensor.heat_pump_compressor_phase", outside: "sensor.heat_pump_outside_temperature", supply: "sensor.heat_pump_secondary_circuit_supply_temperature", return: "sensor.heat_pump_return_temperature", dhw: "sensor.hot_water_temperature", dhw_mode: "select.heat_pump_dhw_operating_mode", curve_shift: "number.heat_pump_heating_curve_shift", curve_slope: "number.heat_pump_heating_curve_slope", compressor_starts: "sensor.heat_pump_compressor_starts", compressor_hours: "sensor.heat_pump_compressor_hours", rod_starts: "sensor.heat_pump_heating_rod_starts", rod_hours: "sensor.heat_pump_heating_rod_hours", pressure: "sensor.heat_pump_supply_pressure", flow: "sensor.heat_pump_volumetric_flow", dhw_active: "sensor.water_heating_on", rod: "binary_sensor.heat_pump_heating_rod" }, show_dhw_setpoint: !1 }, { type: "custom:glass-thermostat", entity: "sensor.heat_pump_supply_temperature", name: "Heating water", icon: "mdi:radiator", hours: 12, graph_entities: ["sensor.heating_on"], active: { entity: "sensor.heating_on", state: "on" }, view_layout: { grow: 1, basis: "80px" }, smoothing: 4, active_color: "orange", inline_value: !0 }, { type: "custom:glass-thermostat", entity: "sensor.current_water_temperature", name: "Water temperature", icon: "mdi:water-boiler", hours: 12, graph_entities: ["sensor.water_temperature"], active: { entity: "sensor.water_heating_on", state: "on" }, view_layout: { grow: 1, basis: "80px" }, smoothing: 4, active_color: "orange", inline_value: !0 }] }, { type: "custom:glass-panel", glass: "none", layout: "grid", columns: 1, rows: 3, gap: 16, padding: 0, view_layout: { height: "auto" }, cards: [{ type: "custom:glass-thermostat", entity: "climate.radiator_6", temperature_entity: "sensor.room_temperature_4", name: "Living room", icon: "mdi:sofa", hours: 24, compact: !0 }, { type: "custom:glass-thermostat", entity: "climate.radiator_5", temperature_entity: "sensor.room_temperature_4", name: "Kitchen", icon: "mdi:silverware-fork-knife", hours: 24, compact: !0 }, { type: "custom:glass-thermostat", entity: "climate.radiator", temperature_entity: "sensor.room_temperature", name: "Office", icon: "mdi:chair-rolling", hours: 24, compact: !0 }, { type: "custom:glass-thermostat", entity: "climate.radiator_7", temperature_entity: "sensor.room_temperature_3", name: "Bedroom", icon: "mdi:bed-queen", hours: 24, compact: !0 }, { type: "custom:glass-thermostat", entity: "climate.radiator_4", name: "Kids' room", icon: "mdi:teddy-bear", hours: 24, temperature_entity: "sensor.radiator_current_temperature_4", compact: !0 }, { type: "custom:glass-thermostat", entity: "climate.radiator_3", temperature_entity: "sensor.room_temperature_2", name: "Hallway", icon: "mdi:hanger", hours: 24, compact: !0 }, { type: "custom:glass-thermostat", entity: "climate.radiator_2", name: "Toilet", icon: "mdi:toilet", hours: 24, temperature_entity: "sensor.radiator_current_temperature_2", compact: !0 }, { type: "custom:glass-thermostat", entity: "sensor.heat_pump_outside_temperature", name: "Outside", icon: "mdi:bench-back", hours: 48, view_layout: {}, min_max: 24, compact: !0 }], min_column_width: 180 }] }], header: !1 }] }, { type: "grid", cards: [{ type: "custom:glass-popup", hash: "#lights", fit: "dashboard", background_opacity: 0, background_blur: 50, width: "340px", icon: "mdi:lightbulb-group", name: "Lights", scrim: "none", cards: [{ type: "custom:glass-panel", glass: "none", layout: "column", gap: 14, padding: 0, cards: [{ type: "custom:glass-popup-header", name: "Lights", icon: "mdi:lightbulb-group", view_layout: { height: "auto" }, buttons: [{ icon: "mdi:lightbulb-group", tap_action: { action: "perform-action", perform_action: "homeassistant.turn_on", target: { entity_id: ["light.living_room", "light.kitchen", "light.kitchen_led", "light.hallway", "switch.wall_switch", "switch.wall_switch_2", "switch.switch", "switch.switch_switch1", "switch.switch_switch2", "light.hub_light"] } } }, { icon: "mdi:lightbulb-group-off", tap_action: { action: "perform-action", perform_action: "homeassistant.turn_off", target: { entity_id: ["light.living_room", "light.kitchen", "light.kitchen_led", "light.hallway", "switch.wall_switch", "switch.wall_switch_2", "switch.switch", "switch.switch_switch1", "switch.switch_switch2", "light.hub_light"] } } }] }, { type: "custom:glass-panel", role: "sidebar", layout: "column", gap: 18, padding: 22, justify: "start", view_layout: { height: "auto", order: 1 }, cards: [{ type: "custom:glass-status-bar", layout: "pills", columns: 1, items: [{ entity: "automation.living_room_lights_by_daylight", icon: "mdi:brightness-auto", name: "Living room by daylight", text: "Off", tap_action: { action: "perform-action", perform_action: "automation.toggle", target: { entity_id: ["automation.living_room_lights_by_daylight", "automation.living_room_ligts_luminance_day_on_bright", "automation.living_room_ligts_luminance_dusk_on", "automation.living_room_ligts_luminance_day_off", "automation.living_room_ligts_luminance_night_nightlight", "automation.living_room_ligts_luminance_night_off", "automation.living_room_lights_off_by_sensor"] } }, rules: [{ state: "on", text: "On", icon_color: "orange" }] }, { entity: "automation.living_room_circadian", icon: "mdi:sun-clock-outline", name: "Living room – circadian", text: "Off", tap_action: { action: "toggle" }, rules: [{ state: "on", text: "On", icon_color: "orange" }] }, { entity: "automation.netflix_playing_living_room", icon: "mdi:television-play", name: "Living room during TV", text: "Off", tap_action: { action: "toggle" }, rules: [{ state: "on", text: "On", icon_color: "orange" }] }, { entity: "automation.turn_wled_kitchen_presence_on", icon: "mdi:account-arrow-right", name: "Counter by presence", text: "Off", tap_action: { action: "perform-action", perform_action: "automation.toggle", target: { entity_id: ["automation.turn_wled_kitchen_presence_on", "automation.turn_wled_kitchen_presence_off"] } }, rules: [{ state: "on", text: "On", icon_color: "orange" }] }, { entity: "automation.lights_kitchen_wled_water_temperature", icon: "mdi:water-thermometer-outline", name: "Counter – water temperature", text: "Off", tap_action: { action: "toggle" }, rules: [{ state: "on", text: "On", icon_color: "orange" }] }, { entity: "automation.hallway_night_light", icon: "mdi:weather-night", name: "Hallway – night light", text: "Off", tap_action: { action: "toggle" }, rules: [{ state: "on", text: "On", icon_color: "orange" }] }, { entity: "automation.toilet_light_by_motion", icon: "mdi:motion-sensor", name: "Toilet by motion", text: "Off", tap_action: { action: "toggle" }, rules: [{ state: "on", text: "On", icon_color: "orange" }] }, { entity: "automation.lights_bathroom", icon: "mdi:motion-sensor", name: "Bathroom by motion", text: "Off", tap_action: { action: "toggle" }, rules: [{ state: "on", text: "On", icon_color: "orange" }] }, { entity: "automation.kids_star_projector", icon: "mdi:clock-star-four-points-outline", name: "Projector on a timer", text: "Off", tap_action: { action: "toggle" }, rules: [{ state: "on", text: "On", icon_color: "orange" }] }, { entity: "automation.garden_lights_at_the_entrance", icon: "mdi:walk", name: "Garden by the entrance", text: "Off", tap_action: { action: "toggle" }, rules: [{ state: "on", text: "On", icon_color: "orange" }] }], view_layout: {}, gap: 6, styles: { pill_height: "44px" }, detail: "last_triggered" }] }, { type: "custom:glass-panel", glass: "none", layout: "column", gap: 16, padding: 0, view_layout: { height: "auto" }, cards: [{ type: "custom:glass-panel", glass: "none", layout: "grid", columns: 1, gap: 16, padding: 0, view_layout: { height: "auto" }, cards: [{ type: "custom:glass-light", name: "Living room", lights: [{ entity: "light.living_room", name: "Sofa", levels: [25, 50, 75, 100], scenes: [{ entity: "scene.living_room_relax", name: "Relax", image: "glass:demo/scene-relax.png" }, { entity: "scene.living_room_concentrate", name: "Focus", image: "glass:demo/scene-concentrate.png" }, { entity: "scene.living_room_read", name: "Read", image: "glass:demo/scene-read.png" }, { entity: "scene.living_room_nightlight", name: "Night", image: "glass:demo/scene-night.png" }, { entity: "scene.living_room_natural_light", name: "Natural", image: "glass:demo/scene-natural.png" }] }], icon: "mdi:sofa" }, { type: "custom:glass-light", name: "Kitchen", lights: [{ entity: "light.kitchen", name: "Bar", levels: [25, 50, 75, 100], scenes: [{ entity: "scene.kitchen_relax", name: "Relax", image: "glass:demo/scene-relax.png" }, { entity: "scene.kitchen_concentrate", name: "Focus", image: "glass:demo/scene-concentrate.png" }, { entity: "scene.kitchen_read", name: "Read", image: "glass:demo/scene-read.png" }, { entity: "scene.kitchen_nightlight", name: "Night", image: "glass:demo/scene-night.png" }, { entity: "scene.kitchen_natural_light", name: "Natural", image: "glass:demo/scene-natural.png" }] }, { entity: "light.kitchen_led", name: "Counter LED", presets: "select.kitchen_led_preset", preset_options: [{ option: "Upper light", name: "Upper", icon: "mdi:light-flood-up" }, { option: "Lower light", name: "Lower", icon: "mdi:light-flood-down" }, { option: "All lights", name: "All", icon: "mdi:led-strip-variant" }] }], icon: "mdi:silverware-fork-knife" }, { type: "custom:glass-light", name: "Hallway", lights: [{ entity: "light.hallway", name: "Ceiling", levels: [25, 50, 75, 100], scenes: [{ entity: "scene.hallway_relax", name: "Relax", image: "glass:demo/scene-relax.png" }, { entity: "scene.hallway_concentrate", name: "Focus", image: "glass:demo/scene-concentrate.png" }, { entity: "scene.hallway_read", name: "Read", image: "glass:demo/scene-read.png" }, { entity: "scene.hallway_nightlight", name: "Night", image: "glass:demo/scene-night.png" }, { entity: "scene.hallway_natural_light", name: "Natural", image: "glass:demo/scene-natural.png" }] }, { entity: "light.hub_light", name: "Hub", icon: "mdi:lightbulb-night-outline" }], icon: "mdi:hanger" }, { type: "custom:glass-light", name: "Kids' room", lights: [{ entity: "input_boolean.star_projector", name: "Star projector", icon: "mdi:star-shooting-outline" }], icon: "mdi:teddy-bear" }, { type: "custom:glass-light", name: "Bathroom", lights: [{ entity: "switch.switch", entities: ["switch.switch", "switch.switch_switch1", "switch.switch_switch2"], name: "Lights", icon: "mdi:ceiling-light" }], icon: "mdi:shower" }, { type: "custom:glass-light", name: "Toilet", lights: [{ entity: "switch.wall_switch", name: "Ceiling", icon: "mdi:ceiling-light" }], icon: "mdi:toilet" }, { type: "custom:glass-light", name: "Laundry", lights: [{ entity: "switch.wall_switch_2", name: "Ceiling", icon: "mdi:ceiling-light" }], icon: "mdi:washing-machine" }, { type: "custom:glass-light", name: "Garden", lights: [{ entity: "light.garden_front", name: "Path lights" }], icon: "mdi:tree-outline" }], equal_rows: !1, masonry: !0, min_column_width: 180 }], justify: "start" }] }], header: !1 }] }, { type: "grid", cards: [{ type: "custom:glass-popup", hash: "#blinds", fit: "dashboard", background_opacity: 0, background_blur: 50, width: "340px", scrim: "none", icon: "mdi:blinds-horizontal", name: "Blinds", cards: [{ type: "custom:glass-panel", glass: "none", layout: "column", gap: 14, padding: 0, cards: [{ type: "custom:glass-popup-header", name: "Blinds", icon: "mdi:blinds-horizontal", buttons: [{ icon: "mdi:arrow-collapse-up", confirm: !0, tap_action: { action: "perform-action", perform_action: "cover.open_cover", target: { entity_id: ["cover.office", "cover.kids_room", "cover.balcony"] } }, title: "All up" }, { icon: "mdi:arrow-collapse-down", confirm: !0, tap_action: { action: "perform-action", perform_action: "cover.close_cover", target: { entity_id: ["cover.office", "cover.kids_room", "cover.balcony"] } }, title: "All down" }], view_layout: { height: "auto" } }, { type: "custom:glass-panel", role: "sidebar", gap: 16, padding: 18, view_layout: { height: "auto", order: 1 }, cards: [{ type: "custom:glass-automation", entity: "automation.blinds_auto", title: "Blinds automation", pause_for: "input_select.blinds_auto_pause", resume_at: "input_datetime.blinds_auto_resume", pause_until: "input_datetime.blinds_auto_until" }, { type: "custom:glass-sun-shading", sun: "sun.sun", light: "sensor.sun_sensor_luminance", shading: "sensor.blinds_shading_level", target_tilt: "sensor.blinds_target_tilt", horizon: 4, azimuth_from: 195, azimuth_to: 305, azimuth_high_from: 215, azimuth_high_to: 305, azimuth_high_above: 20 }, { type: "custom:glass-value-grid", title: "Slat tilt", columns: [{ name: "Strong sun", icon: "mdi:white-balance-sunny", months_from: "input_number.blinds_summer_from", months_to: "input_number.blinds_summer_to" }, { name: "Weak sun", icon: "mdi:weather-sunny-off" }], rows: [{ name: "Min", entities: ["input_number.blinds_summer_min", "input_number.blinds_winter_min"] }, { name: "Mid", entities: ["input_number.blinds_summer_medium", "input_number.blinds_winter_medium"] }, { name: "Max", entities: ["input_number.blinds_summer_max", "input_number.blinds_winter_max"] }] }] }, { type: "custom:glass-panel", glass: "none", layout: "grid", gap: 12, padding: 0, view_layout: { height: "auto" }, cards: [{ type: "custom:glass-blind", entity: "cover.office", name: "Office", icon: "mdi:desk", pause: "switch.office_blinds_user_switch", pause_duration: 3600, positions: [{ name: "Up", icon: "mdi:chevron-up", script: "script.open_blinds_office" }, { name: "Down", icon: "mdi:chevron-down", script: "script.close_blinds_office" }], tilts: [{ name: "Min", script: "script.tilt_blinds_office_min" }, { name: "Mid", script: "script.tilt_blinds_office_mid" }, { name: "Max", script: "script.tilt_blinds_office_max" }], view_layout: { align: "start" } }, { type: "custom:glass-blind", entity: "cover.kids_room", name: "Kids' room", icon: "mdi:teddy-bear", pause: "switch.kids_blinds_user_switch", pause_duration: 3600, positions: [{ name: "Up", icon: "mdi:chevron-up", script: "script.open_blinds_kids" }, { name: "Down", icon: "mdi:chevron-down", script: "script.close_blinds_kids" }], tilts: [{ name: "Min", script: "script.tilt_blinds_kids_min" }, { name: "Mid", script: "script.tilt_blinds_kids_mid" }, { name: "Max", script: "script.tilt_blinds_kids_max" }], view_layout: { align: "start" } }, { type: "custom:glass-blind", entity: "cover.balcony", name: "Bedroom", icon: "mdi:bed", pause: "switch.bedroom_blinds_user_switch", pause_duration: 3600, positions: [{ name: "Up", icon: "mdi:chevron-up", script: "script.open_blinds_bedroom" }, { name: "Down", icon: "mdi:chevron-down", script: "script.close_blinds_bedroom" }], tilts: [{ name: "Min", script: "script.tilt_blinds_bedroom_min" }, { name: "Mid", script: "script.tilt_blinds_bedroom_mid" }, { name: "Max", script: "script.tilt_blinds_bedroom_max" }], view_layout: { align: "start" } }], columns: 2, equal_rows: !0 }] }], header: !1 }] }, { type: "grid", cards: [{ type: "custom:glass-popup", hash: "#cleaning", fit: "dashboard", background_opacity: 0, background_blur: 50, width: "340px", scrim: "none", icon: "mdi:broom", name: "Cleaning", cards: [{ type: "custom:glass-panel", glass: "none", layout: "column", gap: 14, padding: 0, cards: [{ type: "custom:glass-popup-header", name: "Cleaning", icon: "mdi:broom", buttons: [{ icon: "mdi:robot-vacuum-variant", tap_action: { action: "perform-action", perform_action: "vacuum.start", target: { entity_id: "vacuum.vacuum" } }, confirm: !0 }, { icon: "mdi:water-outline", tap_action: { action: "perform-action", perform_action: "vacuum.start", target: { entity_id: "vacuum.mop" } }, confirm: !0 }, { icon: "mdi:broom", tap_action: { action: "perform-action", perform_action: "script.turn_on", target: { entity_id: "script.vacuum_and_mop" } }, confirm: !0 }], view_layout: { height: "auto" } }, { type: "custom:glass-panel", role: "sidebar", layout: "column", gap: 18, padding: 22, view_layout: { height: "auto" }, cards: [{ type: "custom:glass-appliance", select_group: "cleaning", entity: "vacuum.vacuum", name: "Vacuum", icon: "mdi:robot-vacuum-variant", battery: "sensor.vacuum_battery", select: "roomba", progress: "sensor.vacuum_mission_progress", charging: "sensor.vacuum_phase", room_names: { Hallway: "Hallway", "Living Room": "Living room", Kitchen: "Kitchen" } }, { type: "custom:glass-appliance", select_group: "cleaning", entity: "vacuum.mop", name: "Mop", icon: "mdi:robot-vacuum", battery: "sensor.mop_battery", select: "braava", progress: "sensor.mop_mission_progress", charging: "sensor.mop_phase", room_names: { Hallway: "Hallway", "Living Room": "Living room", Kitchen: "Kitchen" } }, { type: "custom:glass-appliance", select_group: "cleaning", entity: "lawn_mower.mower", name: "Mower", icon: "mdi:robot-mower", progress: "sensor.mower_progress", battery: "sensor.mower_battery", charging: "binary_sensor.mower_charging", pause: { action: "perform-action", perform_action: "script.mower_pause" }, resume: { action: "perform-action", perform_action: "script.mower_unpause" }, nudge: { up: "button.mower_emergency_nudge_forward", left: "button.mower_emergency_nudge_left", right: "button.mower_emergency_nudge_right", down: "button.mower_emergency_nudge_back" }, select: "mower", picked_first: !0 }, { type: "custom:glass-appliance", select_group: "cleaning", entity: "sensor.washer_job_state", name: "Washing machine", icon: "mdi:washing-machine", machine: "sensor.washer_machine_state", remaining: "sensor.washer_remaining_time", kind: "washer" }] }, { type: "custom:glass-panel", bar: !0, layout: "column", gap: 12, padding: 14, view_layout: { height: "auto" }, cards: [{ type: "custom:glass-room-map", entity: "vacuum.vacuum", map: "image.vacuum_rooms_map", room_names: { Hallway: "Hallway", "Living Room": "Living room", Kitchen: "Kitchen" }, options: [{ entity: "select.vacuum_carpet_boost_select", name: "Suction", icon: "mdi:fan", option_names: { automatic: "Automatic", eco: "Eco", performance: "Strong" } }, { entity: "select.vacuum_cleaning_passes", name: "Passes", icon: "mdi:repeat", option_names: { Auto: "Automatic", "One pass": "Once", "Two passes": "Twice" } }], visibility: [{ condition: "select", group: "cleaning", id: "roomba" }], view_layout: { grow: 1 } }, { type: "custom:glass-room-map", entity: "vacuum.mop", map: "image.mop_rooms_map", room_names: { "Living room": "Living room", Hallway: "Hallway" }, options: [{ entity: "select.mop_reusable_pad_wetness", name: "Water", icon: "mdi:water-outline", option_names: { 1: "A little", 2: "Medium", 3: "A lot" } }], visibility: [{ condition: "select", group: "cleaning", id: "braava" }], view_layout: { grow: 1 } }, { type: "custom:glass-tabs", group: "cleaning_mower", default: "front", tabs: [{ id: "front", name: "Camera", icon: "mdi:cctv" }, { id: "zones", name: "Zones", icon: "mdi:map-marker-radius-outline" }], visibility: [{ condition: "select", group: "cleaning", id: "mower" }] }, { type: "picture", image: "https://images.unsplash.com/photo-1558904541-efa843a96f01?w=1100&q=80&auto=format&fit=crop&h=619", view_layout: { grow: 1 }, visibility: [{ condition: "select", group: "cleaning", id: "mower" }, { condition: "select", group: "cleaning_mower", id: "front" }] }, { type: "custom:glass-room-map", entity: "lawn_mower.mower", tracker: "device_tracker.mower", room_names: { "Area 3": "Zone 3", "Area 5": "Zone 5" }, settings: { angle: "number.mower_cutting_path_angle", height: "number.mower_blade_height", speed: "number.mower_working_speed", spacing: "number.mower_path_spacing" }, visibility: [{ condition: "select", group: "cleaning", id: "mower" }, { condition: "select", group: "cleaning_mower", id: "zones" }], view_layout: { grow: 1 }, satellite: !1 }] }] }], header: !1 }] }, { type: "grid", cards: [{ type: "custom:glass-popup", hash: "#weather", fit: "dashboard", background_opacity: 0, background_blur: 50, width: "340px", scrim: "none", icon: "mdi:weather-partly-cloudy", name: "Weather", cards: [{ type: "custom:glass-panel", glass: "none", layout: "column", gap: 14, padding: 0, cards: [{ type: "custom:glass-popup-header", name: "Weather", icon: "mdi:weather-partly-cloudy", view_layout: { height: "auto" } }, { type: "custom:glass-panel", role: "sidebar", view_layout: { height: "auto" }, padding: 22, cards: [{ type: "custom:glass-clock-weather", weather: "weather.home", show_clock: !1, show_date: !1, show_condition: !0, daily_forecast: 5, hourly_forecast: 5, details: ["humidity", "pressure", "wind", "apparent_temperature", "cloud_coverage", "precipitation", "sunrise", "sunset"], details_columns: 2, tap_action: { action: "none" }, dividers: !0, temperature_entity: "sensor.heat_pump_outside_temperature" }] }, { type: "custom:glass-panel", glass: "none", layout: "column", gap: 16, padding: 0, view_layout: { height: "auto" }, cards: [{ type: "custom:glass-radar", controls_glass: "liquid-gl", zoom: 7, frames: 7, height: 320, style: "rain", styles: ["rain", "clouds"], view_layout: {}, forecast: 3 }, { type: "custom:glass-air-quality", entity: "sensor.air_quality_index_air_quality_index", view_layout: {}, pollutants: ["sensor.air_quality_index_nitrogen_dioxide", "sensor.air_quality_index_ozone", "sensor.air_quality_index_pm10", "sensor.air_quality_index_pm2_5", "sensor.air_quality_index_sulphur_dioxide"] }] }] }], header: !1 }] }, { type: "grid", cards: [{ type: "custom:glass-popup", hash: "#media", fit: "dashboard", background_opacity: 0, background_blur: 50, width: "340px", scrim: "none", icon: "mdi:music-note", name: "Music", cards: [{ type: "custom:glass-panel", glass: "none", layout: "column", gap: 14, padding: 0, cards: [{ type: "custom:glass-popup-header", name: "Music", icon: "mdi:music-note", search: !0, search_placeholder: "Search music", view_layout: { height: "auto" } }, { type: "custom:glass-media", entity: "media_player.kitchen_speaker", entities: ["media_player.office_speaker", "media_player.living_room_speaker", "media_player.bathroom_speaker"], library_from: "media_player.youtube_music", music_assistant_url: "http://music-assistant.demo.invalid:8095", music_assistant_token: "demo", tv_sources: [{ speaker: "media_player.living_room_speaker", tv: "media_player.living_room_tv", sources: [{ entity: "media_player.living_room_youtube", input: "Apple TV" }, { entity: "media_player.living_room_apple_tv", input: "Apple TV" }] }], show: "all", fill_height: !0, view_layout: { height: "auto" } }] }], header: !1 }] }, { type: "grid", cards: [{ type: "custom:glass-popup", hash: "#energy", fit: "dashboard", background_opacity: 0, background_blur: 50, width: "340px", scrim: "none", icon: "mdi:solar-power-variant", name: "Energy", cards: [{ type: "custom:glass-panel", glass: "none", layout: "column", gap: 14, padding: 0, cards: [{ type: "custom:glass-popup-header", name: "Energy", icon: "mdi:solar-power-variant", view_layout: { height: "auto" } }, { type: "custom:glass-panel", role: "sidebar", gap: 24, padding: 18, styles: { "--mod-card-background": "transparent", "--mod-card-border": "transparent", "--mod-card-shadow": "transparent", "--mod-card-inset-shadow": "transparent", "--mod-card-gradient-start": "transparent", "--mod-card-gradient-mid": "transparent", "--mod-card-gradient-end": "transparent", "--text-color": "var(--glass-text, #fff)" }, cards: [{ type: "custom:solar-arc-card", arc: { solar_production: "sensor.pv_power", house_consumption: "sensor.house_consumption", grid_power: "sensor.active_power", arc_title_show: !1, flow_style: "laser", flow_count_slow: 4, flow_count_fast: 2, style: { arc_pill_bg_color: "var(--glass-energy-pill, rgba(255,255,255,0.14))", arc_pill_text_color: "var(--glass-energy-text, var(--glass-text, #fff))", arc_text_color: "var(--glass-energy-text, var(--glass-text, #fff))", arc_home_color: "#ff9f0a", arc_sun_flow_color: "#febc2e", arc_flow_line_color: "color-mix(in srgb, var(--glass-energy-text, var(--glass-text, #fff)) 12%, transparent)" } }, sankey: { sankey_show: !0, sankey_title_show: !1, layout: "horizontal", sections: [{ entities: [{ entity_id: "sensor.grid_consumption", name: "Grid", color: "#0084FF", children: ["sensor.house_consumption"] }, { entity_id: "sensor.pv_power", name: "Sun", color: "#febc2e", children: ["sensor.house_consumption", "sensor.power_sell"] }] }, { entities: [{ entity_id: "sensor.house_consumption", name: "House", color: "#ff9f0a", children: ["sensor.house_consumption_1floor", "sensor.house_consumption_0floor", "sensor.house_consumption_rest", "sensor.consumption_inverter"] }, { entity_id: "sensor.power_sell", type: "remaining_parent_state", name: "Export", color: "#32D74B" }] }, { entities: [{ entity_id: "sensor.house_consumption_1floor", name: "Phase 1", color: "#5AC8FA" }, { entity_id: "sensor.house_consumption_0floor", name: "Phase 2", color: "#5AC8FA" }, { entity_id: "sensor.house_consumption_rest", name: "Phase 3", color: "#5AC8FA" }, { entity_id: "sensor.consumption_inverter", name: "Inverter", color: "#5AC8FA" }] }], style: { sankey_text_color_primary: "var(--glass-energy-text, var(--glass-text, #fff))", sankey_text_color_secondary: "var(--glass-energy-text-2, var(--glass-text-secondary, rgba(235,235,245,0.85)))" }, sankey_title_icon_show: !1 }, view_layout: { shadow_css: ".card { background: none !important; border: 0 !important; box-shadow: none !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important; padding: 0 !important; } .card::before, .card::after { display: none !important; } #sun-pill foreignObject { transform-box: fill-box; transform-origin: center; transform: scale(1.18); }" } }, { type: "custom:glass-status-bar", layout: "figures", columns: 3, items: [{ name: "Total", entity: "sensor.virtual_battery_contract", unit: "kWh", secondary: { entity: "sensor.electricity_cost_year", unit: "USD" }, tap_action: { action: "none" } }, { name: "Month", entity: "sensor.virtual_battery_month", unit: "kWh", secondary: { entity: "sensor.electricity_cost_month", unit: "USD" }, tap_action: { action: "none" } }, { name: "Today", entity: "sensor.energy_virtual_batery_day", unit: "kWh", secondary: { entity: "sensor.electricity_cost_day", unit: "USD" }, tap_action: { action: "none" } }], graph: { entity: "sensor.energy_virtual_batery_day", hours: 24 }, styles: { "--glass-graph-height": "44px" } }], justify: "start", view_layout: { height: "auto" } }, { type: "custom:glass-period-bar", offset_entity: "input_number.counter_graph", select_entity: "input_select.graph_day_month_year", current_entity: "input_boolean.switch_current", now_label: "Today", compact: !0, view_layout: { height: "auto", z_index: 5 }, spread: !0 }, { type: "custom:glass-panel", layout: "column", gap: 10, padding: 14, view_layout: { height: "auto" }, cards: [{ type: "custom:glass-status-bar", layout: "pills", columns: 2, items: [{ name: "Export", icon: "mdi:transmission-tower-import", icon_color: "orange", entity: "sensor.electricity_statistics", attribute: "data.Production", unit: "kWh", tap_action: { action: "none" }, hold_action: { action: "none" }, rules: [{ when: [{ entity: "input_select.graph_day_month_year", state: "Day" }, { entity: "input_number.counter_graph", above: -1 }], entity: "sensor.energy_buy_daily", attribute: null }] }, { name: "Use", icon: "mdi:home-import-outline", icon_color: "orange", entity: "sensor.electricity_statistics", attribute: "data.Consumption", unit: "kWh", tap_action: { action: "none" }, hold_action: { action: "none" }, rules: [{ when: [{ entity: "input_select.graph_day_month_year", state: "Day" }, { entity: "input_number.counter_graph", above: -1 }], entity: "sensor.energy_consumption_daily", attribute: null }] }, { name: "Bought", icon: "mdi:transmission-tower-export", icon_color: "orange", entity: "sensor.electricity_statistics", attribute: "data.GridBuy", unit: "kWh", tap_action: { action: "none" }, hold_action: { action: "none" }, rules: [{ when: [{ entity: "input_select.graph_day_month_year", state: "Day" }, { entity: "input_number.counter_graph", above: -1 }], entity: "sensor.energy_sell_daily", attribute: null }] }, { name: "Solar", icon: "mdi:solar-power-variant-outline", icon_color: "orange", entity: "sensor.energy_generation_daily", tap_action: { action: "none" }, hold_action: { action: "none" }, rules: [{ when: { entity: "input_select.graph_day_month_year", state: "Month" }, entity: "sensor.energy_generation_monthly" }, { when: { entity: "input_select.graph_day_month_year", state: "Year" }, entity: "sensor.energy_generation_yearly" }] }] }, { type: "custom:glass-divider", name: "Solar and use", icon: "mdi:home-lightning-bolt-outline", margin: 0, line: !1 }, { type: "custom:glass-chart", offset_entity: "input_number.counter_graph", select_entity: "input_select.graph_day_month_year", card: { type: "custom:apexcharts-card", stacked: !0, apex_config: { chart: { type: "area" } } }, day: { update_interval: "15m", series: [{ entity: "sensor.total_load", name: "Use", unit: "kW", transform: "return -x", type: "column", group_by: { func: "diff", start_with_last: !0 }, opacity: 0.5 }, { entity: "sensor.today_s_pv_generation", name: "Solar", unit: "kW", type: "column", group_by: { func: "diff", start_with_last: !0 } }] }, month: { update_interval: "1h", series: [{ entity: "sensor.pnd_data", name: "Use", unit: "kW", type: "column", attribute: "consumption", data_generator: `return entity.attributes.pnddate.map((pnd, index) => {
  return [new Date(pnd).getTime(), Number(entity.attributes.consumption[index])];
});
`, invert: !0, group_by: { func: "sum" }, opacity: 0.5 }, { entity: "sensor.pnd_data", name: "Export", unit: "kW", type: "column", attribute: "production", data_generator: `return entity.attributes.pnddate.map((pnd, index) => {
  return [new Date(pnd).getTime(), Number(entity.attributes.production[index])];
});
`, group_by: { func: "sum" } }] }, year: { update_interval: "1h", series: [{ entity: "sensor.pnd_data", name: "Use", unit: "kW", type: "column", attribute: "consumption", data_generator: `return entity.attributes.pnddate.map((pnd, index) => {
  return [new Date(pnd).getTime(), Number(entity.attributes.consumption[index])];
});
`, invert: !0, group_by: { func: "sum" }, opacity: 0.5 }, { entity: "sensor.pnd_data", name: "Export", unit: "kW", type: "column", attribute: "production", data_generator: `return entity.attributes.pnddate.map((pnd, index) => {
  return [new Date(pnd).getTime(), Number(entity.attributes.production[index])];
});
`, group_by: { func: "sum" } }], apex_config: { yaxis: [{ labels: { show: !1 }, axisBorder: { show: !1 }, axisTicks: { show: !1 } }] } }, height: 200 }, { type: "custom:glass-divider", name: "Export to the grid", icon: "mdi:transmission-tower-import", margin: 0, line: !1 }, { type: "custom:glass-chart", offset_entity: "input_number.counter_graph", select_entity: "input_select.graph_day_month_year", card: { type: "custom:apexcharts-card", apex_config: { chart: { type: "area" } }, yaxis: [{ decimals: 0 }] }, day: { series: [{ entity: "sensor.active_power", transform: "return x/1000", unit: "kW", type: "column", group_by: { duration: "15m", func: "max" }, name: "Export" }], update_interval: "15m" }, month: { series: [{ entity: "sensor.pnd_data", unit: "kW", type: "column", attribute: "production", data_generator: `return entity.attributes.pnddate.map((pnd, index) => {
  return [new Date(pnd).getTime(), Number(entity.attributes.production[index])];
});
`, group_by: { func: "sum" }, name: "Export" }] }, year: { series: [{ entity: "sensor.total_energy_buy", unit: "kWh", type: "column", group_by: { func: "diff", start_with_last: !0 }, name: "Export" }], update_interval: "1h" }, height: 170 }], bar: !0 }] }], header: !1 }] }, { type: "grid", cards: [{ type: "custom:glass-popup", hash: "#security", fit: "dashboard", background_opacity: 0, background_blur: 50, width: "340px", scrim: "none", icon: "mdi:cctv", name: "Security", cards: [{ type: "custom:glass-panel", glass: "none", layout: "column", gap: 14, padding: 0, cards: [{ type: "custom:glass-popup-header", name: "Security", icon: "mdi:cctv", view_layout: { height: "auto" } }, { type: "custom:glass-popup-header", close: !1, view_layout: { height: "auto" }, cards: [{ type: "custom:glass-security", entity: "alarm_control_panel.hub_security", layout: "header", modes: ["home", "away", "night"], align: "stretch" }] }, { type: "custom:glass-panel", bar: !0, layout: "column", justify: "start", gap: 10, padding: 12, view_layout: { height: "auto" }, cards: [{ type: "custom:glass-popup-header", close: !1, view_layout: { height: "auto" }, buttons: [{ name: "Entrance", icon: "mdi:door", tap_action: { action: "perform-action", perform_action: "script.multi_tap_action", data: { actions: [{ service: "input_boolean.turn_off", entity_id: "input_boolean.switch_security_camera_2" }, { service: "input_boolean.turn_on", entity_id: "input_boolean.switch_security_camera_1" }] } }, active: { entity: "input_boolean.switch_security_camera_1", state: "on" } }, { name: "Garden", icon: "mdi:tree-outline", tap_action: { action: "perform-action", perform_action: "script.multi_tap_action", data: { actions: [{ service: "input_boolean.turn_off", entity_id: "input_boolean.switch_security_camera_1" }, { service: "input_boolean.turn_on", entity_id: "input_boolean.switch_security_camera_2" }] } }, active: { entity: "input_boolean.switch_security_camera_2", state: "on" } }] }, { type: "custom:glass-camera", layout: "stacked", list_glass: "dark-liquid", player_glass: "liquid-gl", badge_glass: "liquid-gl", show_timeline: !0, cameras: [{ camera: "camera.front_door", name: "Entrance", icon: "mdi:door", frigate_camera: "frontdoor", active: { entity: "input_boolean.switch_security_camera_1", state: "on" }, items: [{ entity: "switch.front_door_light", name: "Light", icon: "mdi:lightbulb-outline", text: "Off", rules: [{ state: "on", text: "On", icon_color: "orange" }] }, { entity: "select.front_door_nightvision", name: "Night vision", icon: "mdi:weather-night", dropdown: !0, rules: [{ state_not: "Off", icon_color: "orange" }], option_names: { Off: "Off", "B&W Night Vision": "Black and white", "Color Night Vision": "Colour" } }] }, { camera: "camera.garden", name: "Garden", icon: "mdi:tree-outline", frigate_camera: "garden", active: { entity: "input_boolean.switch_security_camera_2", state: "on" }, items: [{ entity: "switch.garden_light", name: "Light", icon: "mdi:lightbulb-outline", text: "Off", rules: [{ state: "on", text: "On", icon_color: "orange" }] }, { entity: "select.garden_nightvision", name: "Night vision", icon: "mdi:weather-night", dropdown: !0, rules: [{ state_not: "Off", icon_color: "orange" }], option_names: { Off: "Off", "B&W Night Vision": "Black and white", "Color Night Vision": "Colour" } }] }] }] }] }], header: !1 }] }, { type: "grid", cards: [{ type: "custom:glass-popup", hash: "#more", fit: "dashboard", background_opacity: 0, background_blur: 50, width: "340px", scrim: "none", icon: "mdi:dots-horizontal-circle-outline", name: "More", cards: [{ type: "custom:glass-panel", glass: "none", layout: "column", gap: 14, padding: 0, cards: [{ type: "custom:glass-popup-header", name: "More", icon: "mdi:dots-horizontal-circle-outline", view_layout: { height: "auto" } }, { type: "custom:glass-panel", glass: "none", layout: "column", gap: 14, padding: 0, collapsible: !0, title: "Security", icon: "mdi:shield-home", description: "Arm and disarm the alarm – the keypad and what's open", cards: [{ type: "custom:glass-security", entity: "alarm_control_panel.hub_security", view_layout: { height: "auto" } }] }, { type: "custom:glass-panel", glass: "none", layout: "column", gap: 14, padding: 0, collapsible: !0, title: "Alarms", icon: "mdi:alarm", description: "Wake-up alarms – their times, days and sound", cards: [{ type: "custom:glass-alarms", view_layout: { height: "auto" } }] }, { type: "custom:glass-panel", glass: "none", layout: "column", gap: 14, padding: 0, collapsible: !0, title: "Alarm ringing", icon: "mdi:alarm-bell", description: "An alarm over the whole dashboard – snooze it or slide to stop", cards: [{ type: "custom:glass-room-card", layout: "compact", name: "Ring an alarm", image: "glass:demo/alarm-morning.jpg", status: "info", info: [{ text: "Kids' room – snooze it or slide to stop" }], tap_action: { action: "perform-action", perform_action: "input_boolean.turn_on", target: { entity_id: "input_boolean.glass_alarm_1_ringing" } }, entities: [{ entity: "input_boolean.glass_alarm_1_ringing", icon: "mdi:alarm-bell", name: "Ring" }], view_layout: { height: "auto" } }] }, { type: "custom:glass-panel", glass: "none", layout: "column", gap: 14, padding: 0, collapsible: !0, title: "Screensaver player", icon: "mdi:monitor-screenshot", description: "The media player as the whole screen – a kiosk's screensaver", cards: [{ type: "custom:glass-room-card", layout: "compact", name: "Open the screensaver", image: "https://yt3.googleusercontent.com/93wEzW_3yAmPTCz4Ifov5EMT27W1_u1VRL0BpPtx14nAaDn1Cc_0xOZF6S0tJlXVymXLUy_mQZXPfLme5g=w544-h544-l90-rj", status: "info", info: [{ text: "What plays, big – a touch for the buttons" }], tap_action: { action: "navigate", navigation_path: "#screensaver" }, view_layout: { height: "auto" } }] }, { type: "custom:glass-panel", glass: "none", layout: "column", gap: 14, padding: 0, collapsible: !0, title: "Calendar", icon: "mdi:calendar-month", description: "The family's month and week – tap a day to add an event", cards: [{ type: "custom:glass-calendar-view", height: "600px", close: !1, days_off: ["calendar.holidays"], calendars: [{ entity: "calendar.family", color: "blue" }, { entity: "calendar.utilities", color: "orange" }], view_layout: { height: "auto" } }] }] }], header: !1 }] }] }] }, Xr = { title: "Glass demo – rooms", views: [{ title: "Home", path: "home", type: "panel", cards: [{ type: "custom:glass-dashboard", preset: "single", fill_height: !1, demo: !0, look: "apple-home", appearance: "sun", wallpaper: "glass:room-brown-day", dark: { wallpaper: "glass:room-brown-night" }, accent: "teal", overlay_source: { dashboard: "glass-demo-rooms-popups", view: "tablet", nav: !1 }, main: [{ type: "custom:glass-panel", layout: "column", glass: "frosted", tile_glass: "home", padding: 12, styles: { "--glass-frosted-panel": "linear-gradient(180deg, rgba(247,247,249,0.66), rgba(247,247,249,0.66))", "--glass-frosted-saturate": "100%" }, dark: { styles: { "--glass-frosted-panel": "linear-gradient(180deg, rgba(30,30,33,0.66), rgba(30,30,33,0.66))", "--glass-frosted-saturate": "100%" } }, cards: [{ type: "custom:glass-panel", layout: "row", align: "center", glass: "home", padding: "10px 18px", cards: [{ type: "custom:glass-status-bar", items: [{ entity: "alarm_control_panel.home_alarm", icon: "mdi:shield-check-outline", text: "Secured", visible: { state_not: ["disarmed", "unavailable", "unknown"] }, tap_action: { action: "navigate", navigation_path: "#security" } }, { entity: "alarm_control_panel.home_alarm", icon: "mdi:shield-off-outline", text: "Not secured", visible: { state: "disarmed" }, tap_action: { action: "navigate", navigation_path: "#security" } }, { entity: "sensor.active_power", format: "power", abs: !0, icon: "mdi:arrow-up-bold", rules: [{ below: 0, icon: "mdi:arrow-down-bold" }, { state: ["0", "0.0"], icon: "mdi:minus", color: "gray" }], tap_action: { action: "navigate", navigation_path: "#energy-overview" } }], size: 42, gap: 5, wrap: !1, pack: !0, styles: { chip_padding: "0 12px 0 10px" }, align: "start", view_layout: { grow: 1, basis: "0px" }, responsive: { mobile: { size: 34 } } }, { type: "custom:glass-people", people: [{ entity: "person.alex", battery: "sensor.alex_phone_battery", battery_state: "sensor.alex_phone_battery_state" }, { entity: "person.sam", battery: "sensor.sam_phone_battery", battery_state: "sensor.sam_phone_battery_state" }], responsive: { mobile: { size: 36, gap: 8, battery_style: "ring", show_location: "never", view_layout: { shrink: 0, align: "start" } } }, visible_on: ["tablet", "desktop"], size: 30, view_layout: { grow: 0, shrink: 0 } }], responsive: { mobile: { padding: "6px 14px" } } }, { type: "custom:glass-panel", layout: "grid", columns: 3, glass: "none", tile_glass: "home", column_widths: "2.8 1 1 1 1", row_heights: "220px 234px 150px 230px auto", cards: [{ type: "custom:glass-thermostat", entity: "climate.living_room_ac", name: "Air conditioner", layout: "dial", visibility: [{ condition: "select", group: "room", id: "living" }], view_layout: { row_span: 2 }, modes: ["cool", "heat", "fan_only"], fonts: { number: { weight: "800" } }, responsive: { mobile: { view_layout: { span: 2, row_span: 1 }, layout: "stepper", number_glass: "liquid-gl", number_size: 64, number_x: 16, number_y: -14 } } }, { type: "custom:glass-media", entity: "media_player.living_room_speaker", entities: ["media_player.kitchen_speaker", "media_player.bathroom_speaker", "media_player.office_speaker", "media_player.bedroom_display"], library_from: "media_player.youtube_music", music_assistant_url: "http://music-assistant.demo.invalid:8095", music_assistant_token: "demo", tv_sources: [{ speaker: "media_player.living_room_speaker", tv: "media_player.living_room_tv", sources: [{ entity: "media_player.living_room_youtube", input: "Apple TV" }, { entity: "media_player.living_room_apple_tv", input: "Apple TV" }] }], show: "player", art_background: !1, controls_glass: "flat", accent_color: "#1c1c1e", volume_bar: "vertical", visibility: [{ condition: "select", group: "room", id: "living" }], view_layout: { span: 4 }, follow_playing: !1, speaker_images: [{ entity: "media_player.kitchen_speaker", image: "glass:demo/device-sonos-era-100-white.webp" }, { entity: "media_player.living_room_speaker", image: "glass:demo/device-sonos-arc-ultra-era-300-set.webp" }, { entity: "media_player.bathroom_speaker", image: "glass:demo/device-sonos-roam.webp" }, { entity: "media_player.office_speaker", image: "glass:demo/device-google-nest-mini.webp" }, { entity: "media_player.bedroom_display", image: "glass:demo/device-nest-hub-max-store.webp" }], speaker_panel: "sidebar", responsive: { mobile: { view_layout: { span: 2, row_span: 1 }, layout: "tile", accent_color: "accent", play_color: "accent" } } }, { type: "custom:glass-appliance", entity: "media_player.living_room_speaker", name: "Speaker", size: "large", image: "glass:demo/device-sonos-era-100-white.webp", color: "#7c8cf0", visibility: [{ condition: "select", group: "room", id: "living" }], view_layout: { span: 2 }, show_state: !0, view: "tile", kind: "speaker", button: "play_pause", panel: { type: "custom:glass-media", entity: "media_player.living_room_speaker", library_from: "media_player.youtube_music", music_assistant_url: "http://music-assistant.demo.invalid:8095", music_assistant_token: "demo", art_background: !1, controls_glass: "flat", speaker_images: [{ entity: "media_player.kitchen_speaker", image: "glass:demo/device-sonos-era-100-white.webp" }, { entity: "media_player.living_room_speaker", image: "glass:demo/device-sonos-arc-ultra-era-300-set.webp" }, { entity: "media_player.bathroom_speaker", image: "glass:demo/device-sonos-roam.webp" }, { entity: "media_player.office_speaker", image: "glass:demo/device-google-nest-mini.webp" }, { entity: "media_player.bedroom_display", image: "glass:demo/device-nest-hub-max-store.webp" }] }, responsive: { mobile: { view_layout: { span: 1, row_span: 1 } } } }, { type: "custom:glass-appliance", entity: "fan.air_purifier", name: "Air purifier", size: "large", image: "glass:demo/device-dyson-big-quiet.webp", color: "#5fb3a6", value: "sensor.air_purifier_airflow", visibility: [{ condition: "select", group: "room", id: "living" }], view_layout: { span: 2 }, show_state: !0, view: "tile", kind: "purifier", button: "sidebar", sidebar: "lists", switches: [{ entity: "fan.air_purifier", name: "Power", icon: "mdi:power" }], pills: [{ name: "Air quality", icon: "mdi:air-filter" }, { name: "Filter", icon: "mdi:air-filter" }], numbers: [{ entity: "fan.air_purifier", name: "Speed", icon: "mdi:fan" }], selects: [{ entity: "fan.air_purifier", name: "Mode", icon: "mdi:tune-variant" }], responsive: { mobile: { view_layout: { span: 1, row_span: 1 } } } }, { type: "custom:glass-clock-weather", weather: "weather.home", variant: "tile", icon_style: "realistic", visibility: [{ condition: "select", group: "room", id: "living" }], view_layout: {}, sidebar_opens: "tap", sidebar: { title: "Weather", own: !1, width: 420, cards: [{ type: "custom:glass-tabs", group: "weather_side", default: "forecast", tabs: [{ id: "forecast", name: "Forecast", icon: "mdi:weather-partly-cloudy" }, { id: "radar", name: "Radar", icon: "mdi:radar" }] }, { type: "custom:glass-clock-weather", weather: "weather.home", show_clock: !1, show_date: !1, show_condition: !0, daily_forecast: 5, hourly_forecast: 5, details: ["humidity", "pressure", "wind", "apparent_temperature", "cloud_coverage", "precipitation", "sunrise", "sunset"], details_columns: 2, dividers: !0, tap_action: { action: "none" }, temperature_entity: "sensor.heat_pump_outside_temperature", visibility: [{ condition: "select", group: "weather_side", id: "forecast" }], icon_style: "realistic", divider_style: "fade" }, { type: "custom:glass-radar", zoom: 7, frames: 7, height: 560, style: "rain", styles: ["rain", "clouds"], forecast: 3, visibility: [{ condition: "select", group: "weather_side", id: "radar" }] }] }, responsive: { mobile: { view_layout: { span: 2, row_span: 1, height: "116px" } } } }, { type: "custom:glass-tile", entity: "light.floor_lamp", name: "Floor lamp", icon: "mdi:floor-lamp-outline", visibility: [{ condition: "select", group: "room", id: "living" }], view_layout: {}, responsive: { mobile: { view_layout: { span: 1, row_span: 1 } } } }, { type: "custom:glass-tile", entity: "light.sofa_lamps", name: "Sofa lamps", icon: "mdi:lamps-outline", visibility: [{ condition: "select", group: "room", id: "living" }], view_layout: {}, responsive: { mobile: { view_layout: { span: 1, row_span: 1 } } } }, { type: "custom:glass-camera", cameras: [{ camera: "camera.front_door", name: "Entrance", icon: "mdi:door", frigate_camera: "frontdoor", active: { entity: "input_boolean.switch_security_camera_1", state: "on" }, items: [] }], show_live: !0, show_events: !1, show_timeline: !1, show_switcher: !1, show_controls: !1, show_detections: !1, show_severity: !1, show_fullscreen: !1, zoom: !1, fit: "cover", aspect_ratio: "9/4", visibility: [{ condition: "select", group: "room", id: "living" }], view_layout: { span: 2 }, responsive: { mobile: { view_layout: { span: 2, row_span: 1 } } }, popup_link: "#security" }, { type: "custom:glass-thermostat", entity: "climate.radiator_7", name: "Thermostat", layout: "dial", visibility: [{ condition: "select", group: "room", id: "bedroom" }], view_layout: { row_span: 2 }, fonts: { number: { weight: "800" } }, responsive: { mobile: { view_layout: { span: 2, row_span: 1, order: 1 }, layout: "stepper", number_glass: "liquid-gl", number_size: 64, number_x: 16, number_y: -14 } } }, { type: "custom:glass-light", name: "Bedside lamps", icon: "mdi:lamp", lights: [{ entity: "light.bedside_lamps", name: "Left and right", temperatures: !0 }], fill_height: !0, styles: { "--glass-light-button-size": "64px" }, visibility: [{ condition: "select", group: "room", id: "bedroom" }], view_layout: { span: 4 }, responsive: { mobile: { view_layout: { span: 2, row_span: 1, order: 5 } } } }, { type: "custom:glass-tile", entity: "media_player.bedroom_display", tap_opens: "panel", panel: { type: "custom:glass-media", entity: "media_player.bedroom_display", library_from: "media_player.youtube_music", music_assistant_url: "http://music-assistant.demo.invalid:8095", music_assistant_token: "demo", art_background: !1, controls_glass: "flat", speaker_images: [{ entity: "media_player.kitchen_speaker", image: "glass:demo/device-sonos-era-100-white.webp" }, { entity: "media_player.living_room_speaker", image: "glass:demo/device-sonos-arc-ultra-era-300-set.webp" }, { entity: "media_player.bathroom_speaker", image: "glass:demo/device-sonos-roam.webp" }, { entity: "media_player.office_speaker", image: "glass:demo/device-google-nest-mini.webp" }, { entity: "media_player.bedroom_display", image: "glass:demo/device-nest-hub-max-store.webp" }] }, name: "Tablet", size: "large", image: "glass:demo/device-nest-hub-max-store.webp", color: "#7c8cf0", button: "play_pause", visibility: [{ condition: "select", group: "room", id: "bedroom" }], view_layout: { span: 2 }, show_state: !0, responsive: { mobile: { view_layout: { span: 1, row_span: 1, order: 2 } } } }, { type: "custom:glass-appliance", entity: "fan.bedroom_purifier", name: "Air purifier", size: "large", image: "glass:demo/device-purifier.webp", color: "#5fb3a6", value: "sensor.bedroom_purifier_airflow", visibility: [{ condition: "select", group: "room", id: "bedroom" }], view_layout: { span: 2 }, show_state: !0, view: "tile", kind: "purifier", button: "sidebar", sidebar: "lists", switches: [{ entity: "fan.bedroom_purifier", name: "Power", icon: "mdi:power" }], pills: [{ name: "Air quality", icon: "mdi:air-filter" }, { name: "Filter", icon: "mdi:air-filter" }], numbers: [{ entity: "fan.bedroom_purifier", name: "Speed", icon: "mdi:fan" }], selects: [{ entity: "fan.bedroom_purifier", name: "Mode", icon: "mdi:tune-variant" }], responsive: { mobile: { view_layout: { span: 1, row_span: 1, order: 3 } } } }, { type: "custom:glass-clock-weather", weather: "weather.home", variant: "tile", icon_style: "realistic", visibility: [{ condition: "select", group: "room", id: "bedroom" }], view_layout: {}, sidebar_opens: "tap", sidebar: { title: "Weather", own: !1, width: 420, cards: [{ type: "custom:glass-tabs", group: "weather_side", default: "forecast", tabs: [{ id: "forecast", name: "Forecast", icon: "mdi:weather-partly-cloudy" }, { id: "radar", name: "Radar", icon: "mdi:radar" }] }, { type: "custom:glass-clock-weather", weather: "weather.home", show_clock: !1, show_date: !1, show_condition: !0, daily_forecast: 5, hourly_forecast: 5, details: ["humidity", "pressure", "wind", "apparent_temperature", "cloud_coverage", "precipitation", "sunrise", "sunset"], details_columns: 2, dividers: !0, tap_action: { action: "none" }, temperature_entity: "sensor.heat_pump_outside_temperature", visibility: [{ condition: "select", group: "weather_side", id: "forecast" }], icon_style: "realistic", divider_style: "fade" }, { type: "custom:glass-radar", zoom: 7, frames: 7, height: 560, style: "rain", styles: ["rain", "clouds"], forecast: 3, visibility: [{ condition: "select", group: "weather_side", id: "radar" }] }] }, responsive: { mobile: { view_layout: { span: 2, row_span: 1, height: "116px", order: 4 } } } }, { type: "custom:glass-tile", entity: "light.reading_lamp", name: "Reading lamp", icon: "mdi:desk-lamp", visibility: [{ condition: "select", group: "room", id: "bedroom" }], view_layout: {}, responsive: { mobile: { view_layout: { span: 1, row_span: 1, order: 6 } } } }, { type: "custom:glass-tile", entity: "fan.ceiling_fan", name: "Ceiling fan", icon: "mdi:ceiling-fan", visibility: [{ condition: "select", group: "room", id: "bedroom" }], view_layout: {}, responsive: { mobile: { view_layout: { span: 1, row_span: 1, order: 7 } } } }, { type: "custom:glass-tile", entity: "light.night_light", name: "Night light", icon: "mdi:weather-night", visibility: [{ condition: "select", group: "room", id: "bedroom" }], view_layout: {}, responsive: { mobile: { view_layout: { span: 1, row_span: 1, order: 8 } } } }, { type: "custom:glass-blind", entity: "cover.balcony", layout: "vertical", name: "Blinds", visibility: [{ condition: "select", group: "room", id: "bedroom" }], view_layout: { row_span: 2 }, responsive: { mobile: { view_layout: { span: 1, row_span: 2, order: 9 } } } }, { type: "custom:glass-tile", entity: "media_player.bedroom_tv", tap_opens: "panel", panel: { type: "custom:glass-media", entity: "media_player.bedroom_tv", library_from: "media_player.youtube_music", music_assistant_url: "http://music-assistant.demo.invalid:8095", music_assistant_token: "demo", art_background: !1, controls_glass: "flat", speaker_images: [{ entity: "media_player.kitchen_speaker", image: "glass:demo/device-sonos-era-100-white.webp" }, { entity: "media_player.living_room_speaker", image: "glass:demo/device-sonos-arc-ultra-era-300-set.webp" }, { entity: "media_player.bathroom_speaker", image: "glass:demo/device-sonos-roam.webp" }, { entity: "media_player.office_speaker", image: "glass:demo/device-google-nest-mini.webp" }, { entity: "media_player.bedroom_display", image: "glass:demo/device-nest-hub-max-store.webp" }] }, name: "TV", size: "large", image: "https://images.unsplash.com/photo-1721742602789-03cdd4fe42bd?w=1100&q=80&auto=format", image_position: "30% 55%", image_mode: "cover", visibility: [{ condition: "select", group: "room", id: "bedroom" }], view_layout: {}, show_state: !0, responsive: { mobile: { view_layout: { span: 1, row_span: 1, order: 10 } } } }, { type: "custom:glass-alarms", next_place: "head", tap_opens_panel: !0, only_players: ["media_player.bedroom_speaker", "media_player.bedroom_display"], visibility: [{ condition: "select", group: "room", id: "bedroom" }], view_layout: { span: 3 }, responsive: { mobile: { view_layout: { span: 2, row_span: 1, order: 11 } } } }, { type: "custom:glass-thermostat", entity: "climate.radiator_5", name: "Thermostat", layout: "stepper", visibility: [{ condition: "select", group: "room", id: "kitchen" }], compact: !1, show_toggle: !1, view_layout: {}, number_glass: "liquid-gl", fonts: { number: { weight: "800" } }, responsive: { mobile: { view_layout: { span: 2, row_span: 1, order: 1 }, layout: "stepper", number_size: 64, number_x: 16, number_y: -14 } } }, { type: "custom:glass-media", entity: "media_player.kitchen_speaker", entities: ["media_player.living_room_speaker", "media_player.bathroom_speaker", "media_player.office_speaker", "media_player.bedroom_display"], library_from: "media_player.youtube_music", music_assistant_url: "http://music-assistant.demo.invalid:8095", music_assistant_token: "demo", tv_sources: [{ speaker: "media_player.living_room_speaker", tv: "media_player.living_room_tv", sources: [{ entity: "media_player.living_room_youtube", input: "Apple TV" }, { entity: "media_player.living_room_apple_tv", input: "Apple TV" }] }], show: "player", art_background: !1, controls_glass: "flat", accent_color: "#1c1c1e", volume_bar: "vertical", follow_playing: !1, visibility: [{ condition: "select", group: "room", id: "kitchen" }], view_layout: { span: 4 }, speaker_images: [{ entity: "media_player.kitchen_speaker", image: "glass:demo/device-sonos-era-100-white.webp" }, { entity: "media_player.living_room_speaker", image: "glass:demo/device-sonos-arc-ultra-era-300-set.webp" }, { entity: "media_player.bathroom_speaker", image: "glass:demo/device-sonos-roam.webp" }, { entity: "media_player.office_speaker", image: "glass:demo/device-google-nest-mini.webp" }, { entity: "media_player.bedroom_display", image: "glass:demo/device-nest-hub-max-store.webp" }], speaker_panel: "sidebar", responsive: { mobile: { view_layout: { span: 2, row_span: 1, order: 2 }, layout: "tile", accent_color: "accent", play_color: "accent" } } }, { type: "custom:glass-light", name: "Lights", drawers: "panel", lights: [{ entity: "light.kitchen", name: "Ceiling", levels: [25, 50, 75, 100], scenes: [{ entity: "scene.kitchen_relax", name: "Relax", image: "glass:demo/scene-relax.png" }, { entity: "scene.kitchen_concentrate", name: "Focus", image: "glass:demo/scene-concentrate.png" }, { entity: "scene.kitchen_read", name: "Read", image: "glass:demo/scene-read.png" }, { entity: "scene.kitchen_nightlight", name: "Night", image: "glass:demo/scene-night.png" }, { entity: "scene.kitchen_natural_light", name: "Natural", image: "glass:demo/scene-natural.png" }] }, { entity: "light.dining", name: "Dining" }, { entity: "light.kitchen_led", name: "Counter LED" }], visibility: [{ condition: "select", group: "room", id: "kitchen" }], layout: "bars", view_layout: {}, responsive: { mobile: { view_layout: { span: 2, row_span: 1, order: 6 } } } }, { type: "custom:glass-appliance", entity: "vacuum.vacuum", name: "Vacuum", size: "large", show_state: !0, color: "#7c8cf0", icon: "mdi:robot-vacuum", tap_opens: "panel", panel: { type: "custom:glass-room-map", entity: "vacuum.vacuum", map: "image.vacuum_rooms_map", room_names: { Hallway: "Hallway", "Living Room": "Living room", Kitchen: "Kitchen" }, options: [{ entity: "select.vacuum_carpet_boost_select", name: "Suction", icon: "mdi:fan", option_names: { automatic: "Automatic", eco: "Eco", performance: "Strong" } }, { entity: "select.vacuum_cleaning_passes", name: "Passes", icon: "mdi:repeat", option_names: { Auto: "Automatic", "One pass": "Once", "Two passes": "Twice" } }] }, panel_title: "Vacuum", visibility: [{ condition: "select", group: "room", id: "kitchen" }], view_layout: { span: 2 }, image: "glass:demo/device-roborock-saros10.webp", tile_color: "always", battery: "sensor.vacuum_battery", view: "tile", kind: "vacuum", progress: "sensor.vacuum_mission_progress", button: "sidebar", responsive: { mobile: { view_layout: { span: 1, row_span: 1, order: 3 } } } }, { type: "custom:glass-appliance", name: "Linea Mini", visibility: [{ condition: "select", group: "room", id: "kitchen" }], view_layout: { span: 2 }, size: "large", show_state: !0, color: "#5fb3a6", image: "glass:demo/device-la-marzocco-linea-mini.webp", effect: "steam", view: "tile", entity: "switch.linea_mini", kind: "coffee", button: "sidebar", sidebar: "lists", switches: [{ entity: "switch.linea_mini", name: "Power", icon: "mdi:power" }, { entity: "switch.linea_mini_steam_boiler", name: "Steam boiler", icon: "mdi:kettle-steam-outline" }], pills: [{ entity: "sensor.linea_mini_coffee_boiler_ready_time", name: "Ready at", icon: "mdi:clock-check-outline" }, { entity: "sensor.linea_mini_shot_timer", name: "Last shot", icon: "mdi:timer-outline" }, { entity: "binary_sensor.linea_mini_water_tank_empty", name: "Water tank", icon: "mdi:cup-water" }, { entity: "sensor.linea_mini_last_cleaning_time", name: "Cleaned", icon: "mdi:broom" }, { entity: "sensor.linea_mini_total_coffees_made", name: "Coffees", icon: "mdi:coffee" }, { entity: "sensor.linea_mini_total_flushes_made", name: "Flushes", icon: "mdi:water-sync" }], numbers: [{ entity: "number.linea_mini_coffee_target_temperature", name: "Coffee temperature", icon: "mdi:thermometer" }], selects: [{ entity: "select.linea_mini_steam_level", name: "Steam", icon: "mdi:weather-windy" }, { entity: "select.linea_mini_prebrew_infusion_mode", name: "Prebrew", icon: "mdi:water-outline" }], buttons: [{ entity: "button.linea_mini_start_backflush", name: "Backflush", icon: "mdi:water-sync" }], responsive: { mobile: { view_layout: { span: 1, row_span: 1, order: 4 } } } }, { type: "custom:glass-clock-weather", weather: "weather.home", variant: "tile", icon_style: "realistic", visibility: [{ condition: "select", group: "room", id: "kitchen" }], view_layout: {}, sidebar_opens: "tap", sidebar: { title: "Weather", own: !1, width: 420, cards: [{ type: "custom:glass-tabs", group: "weather_side", default: "forecast", tabs: [{ id: "forecast", name: "Forecast", icon: "mdi:weather-partly-cloudy" }, { id: "radar", name: "Radar", icon: "mdi:radar" }] }, { type: "custom:glass-clock-weather", weather: "weather.home", show_clock: !1, show_date: !1, show_condition: !0, daily_forecast: 5, hourly_forecast: 5, details: ["humidity", "pressure", "wind", "apparent_temperature", "cloud_coverage", "precipitation", "sunrise", "sunset"], details_columns: 2, dividers: !0, tap_action: { action: "none" }, temperature_entity: "sensor.heat_pump_outside_temperature", visibility: [{ condition: "select", group: "weather_side", id: "forecast" }], icon_style: "realistic", divider_style: "fade" }, { type: "custom:glass-radar", zoom: 7, frames: 7, height: 560, style: "rain", styles: ["rain", "clouds"], forecast: 3, visibility: [{ condition: "select", group: "weather_side", id: "radar" }] }] }, responsive: { mobile: { view_layout: { span: 2, row_span: 1, height: "116px", order: 5 } } } }, { type: "custom:glass-tile", entity: "binary_sensor.fridge_door", name: "Fridge", icon: "mdi:fridge-outline", color: "#5fb3a6", stats: [{ entity: "sensor.fridge_temperature", name: "", icon: "mdi:fridge-bottom" }, { entity: "sensor.freezer_temperature", name: "", icon: "mdi:snowflake" }], visibility: [{ condition: "select", group: "room", id: "kitchen" }], view_layout: {}, responsive: { mobile: { view_layout: { span: 1, row_span: 1, order: 9 } } } }, { type: "custom:glass-camera", cameras: [{ camera: "camera.front_door", name: "Entrance", icon: "mdi:door", frigate_camera: "frontdoor", active: { entity: "input_boolean.switch_security_camera_1", state: "on" }, items: [] }], show_live: !0, show_events: !1, show_timeline: !1, show_switcher: !1, show_controls: !1, show_detections: !1, show_severity: !1, show_fullscreen: !1, zoom: !1, fit: "cover", aspect_ratio: "9/4", visibility: [{ condition: "select", group: "room", id: "kitchen" }], view_layout: { span: 3 }, responsive: { mobile: { view_layout: { span: 2, row_span: 1, order: 11 } } }, popup_link: "#security" }, { type: "custom:glass-timer", entities: [{ entity: "timer.kitchen", name: "Kitchen" }, { entity: "timer.eggs", name: "Eggs" }], presets: [3, 5, 10, 15], visibility: [{ condition: "select", group: "room", id: "kitchen" }], view_layout: {}, responsive: { mobile: { view_layout: { span: 1, row_span: 1, order: 10 } } } }, { type: "custom:glass-tile", entity: "switch.oven", name: "Oven", size: "large", show_state: !0, color: "#7c8cf0", progress: "sensor.oven_progress", remaining: "sensor.oven_remaining", program: "Hot air 180°", visibility: [{ condition: "select", group: "room", id: "kitchen" }], view_layout: { span: 2 }, image: "glass:demo/device-oven.webp", tile_color: "always", pause_entity: "input_boolean.oven_paused", responsive: { mobile: { view_layout: { span: 1, row_span: 1, order: 8 } } } }, { type: "custom:glass-appliance", name: "Dishwasher", size: "large", show_state: !0, color: "#5fb3a6", visibility: [{ condition: "select", group: "room", id: "kitchen" }], view_layout: { span: 2 }, image: "glass:demo/device-dishwasher.webp", tile_color: "always", view: "tile", entity: "sensor.dishwasher_operation_state", kind: "dishwasher", button: "sidebar", sidebar: "lists", programs: [{ name: "Programs", icon: "mdi:format-list-checks", home_connect: "sensor.dishwasher_operation_state" }], responsive: { mobile: { view_layout: { span: 1, row_span: 1, order: 7 } } } }, { type: "custom:glass-panel", layout: "grid", glass: "none", tile_glass: "home", columns: 4, column_widths: "2.8 2.3 1.1 0.66", row_heights: "220 234 150", gap: 14, cards: [{ type: "custom:glass-thermostat", entity: "climate.office_radiator", name: "Thermostat", layout: "stepper", show_toggle: !1, view_layout: {}, number_glass: "liquid-gl", fonts: { number: { weight: "800" } }, responsive: { mobile: { view_layout: { span: 2, row_span: 1, order: 1 }, layout: "stepper", number_size: 64, number_x: 16, number_y: -14 } } }, { type: "custom:glass-media", entity: "media_player.office_speaker", entities: ["media_player.living_room_speaker", "media_player.kitchen_speaker", "media_player.bathroom_speaker", "media_player.bedroom_display"], library_from: "media_player.youtube_music", music_assistant_url: "http://music-assistant.demo.invalid:8095", music_assistant_token: "demo", tv_sources: [{ speaker: "media_player.living_room_speaker", tv: "media_player.living_room_tv", sources: [{ entity: "media_player.living_room_youtube", input: "Apple TV" }, { entity: "media_player.living_room_apple_tv", input: "Apple TV" }] }], show: "player", art_background: !1, controls_glass: "flat", accent_color: "#1c1c1e", volume_bar: "vertical", follow_playing: !1, view_layout: { span: 3 }, speaker_images: [{ entity: "media_player.kitchen_speaker", image: "glass:demo/device-sonos-era-100-white.webp" }, { entity: "media_player.living_room_speaker", image: "glass:demo/device-sonos-arc-ultra-era-300-set.webp" }, { entity: "media_player.bathroom_speaker", image: "glass:demo/device-sonos-roam.webp" }, { entity: "media_player.office_speaker", image: "glass:demo/device-google-nest-mini.webp" }, { entity: "media_player.bedroom_display", image: "glass:demo/device-nest-hub-max-store.webp" }], speaker_panel: "sidebar", responsive: { mobile: { view_layout: { span: 2, row_span: 1, order: 2 }, layout: "tile", accent_color: "accent", play_color: "accent" } } }, { type: "custom:glass-light", name: "Lights", drawers: "panel", lights: [{ entity: "light.office_ceiling", name: "Ceiling" }, { entity: "light.desk_lamp", name: "Desk lamp" }, { entity: "light.office_led", name: "LED strip" }], layout: "bars", view_layout: {}, responsive: { mobile: { view_layout: { span: 2, row_span: 1, order: 5 } } } }, { type: "custom:glass-panel", layout: "grid", columns: 1, rows: 2, glass: "none", tile_glass: "home", gap: 14, cards: [{ type: "custom:glass-appliance", entity: "binary_sensor.mac_mini", name: "Mac mini", size: "large", status: "sensor.mac_mini_health", icon: "mdi:apple", color: "#7c8cf0", view_layout: {}, tile_color: "always", image: "glass:demo/device-mac-mini.webp", status_icon: "mdi:server", value: "sensor.mac_mini_cpu", effect: "edge", image_scale: 1.25, view: "tile", kind: "computer", pills: [{ entity: "sensor.mac_mini_uptime", name: "Uptime", icon: "mdi:clock-outline" }, { entity: "sensor.mac_mini_temperature", name: "Temperature", icon: "mdi:thermometer" }, { entity: "binary_sensor.mac_mini", name: "Network", icon: "mdi:lan" }, { entity: "sensor.mac_mini_download", name: "Download", icon: "mdi:arrow-down" }, { entity: "sensor.mac_mini_upload", name: "Upload", icon: "mdi:arrow-up" }], charts: [{ entity: "sensor.mac_mini_cpu", name: "CPU", icon: "mdi:cpu-64-bit", hours: 24 }, { entity: "sensor.mac_mini_memory", name: "Memory", icon: "mdi:memory", hours: 24 }], meters: [{ entity: "sensor.mac_mini_disk", name: "Disk", icon: "mdi:harddisk", max: 100 }], button: "sidebar", sidebar: "lists", responsive: { mobile: { view_layout: { row_span: 1, height: "230px" }, image_scale: 1.05 } } }, { type: "custom:glass-appliance", entity: "switch.gaming_pc", name: "PC", size: "large", status: "switch.gaming_pc", icon: "mdi:desktop-tower", color: "#5fb3a6", view_layout: {}, image: "glass:demo/device-lian-li-q58-white.webp", status_icon: "mdi:desktop-tower", value: "sensor.gaming_pc_power", tile_color: "always", effect: "edge", image_scale: 1.25, view: "tile", kind: "computer", pills: [{ name: "Uptime", icon: "mdi:clock-outline" }, { name: "Temperature", icon: "mdi:thermometer" }, { entity: "binary_sensor.gaming_pc", name: "Network", icon: "mdi:lan" }, { entity: "sensor.gaming_pc_download", name: "Download", icon: "mdi:arrow-down" }, { entity: "sensor.gaming_pc_upload", name: "Upload", icon: "mdi:arrow-up" }, { entity: "sensor.gaming_pc_energy_today", name: "Today", icon: "mdi:lightning-bolt" }, { entity: "sensor.gaming_pc_last_on", name: "Last on", icon: "mdi:history" }], charts: [{ name: "CPU", icon: "mdi:cpu-64-bit", hours: 24 }, { name: "Memory", icon: "mdi:memory", hours: 24 }, { entity: "sensor.gaming_pc_power", name: "Power draw", icon: "mdi:flash" }], button: "sidebar", sidebar: "lists", meters: [{ name: "Disk", icon: "mdi:harddisk", max: 100 }], responsive: { mobile: { view_layout: { row_span: 1, height: "230px" }, image_scale: 1.05 } } }], view_layout: { row_span: 2 }, responsive: { mobile: { view_layout: { span: 2, row_span: 1, order: 3 }, column_widths: "1 1", row_heights: "", rows: 1 } } }, { type: "custom:glass-blind", entity: "cover.office", name: "Blinds", view_layout: { row_span: 2 }, layout: "vertical", responsive: { mobile: { view_layout: { span: 1, row_span: 1, order: 6, height: "300px" } } } }, { type: "custom:glass-blind", entity: "number.desk_height", name: "Desk", view_layout: { row_span: 2 }, positions: [{ name: "Sitting", value: 72, icon: "mdi:chair-rolling" }, { name: "Standing", value: 112, icon: "mdi:human-handsup" }], layout: "vertical", responsive: { mobile: { view_layout: { span: 1, row_span: 1, order: 7, height: "300px" } } } }, { type: "custom:glass-air-quality", entity: "sensor.office_co2", name: "Air", layout: "bar", view_layout: {}, pollutants: ["sensor.office_voc", "sensor.office_humidity"], responsive: { mobile: { view_layout: { span: 2, row_span: 1, order: 4 } } } }], visibility: [{ condition: "select", group: "room", id: "office" }], view_layout: { span: 5, row_span: 3 }, responsive: { mobile: { view_layout: { span: 2, row_span: 1 }, column_widths: "1 1", row_heights: "" } } }], pages: !0, pages_off: ["bedroom"], gap: 14, pages_fill: !0, responsive: { mobile: { column_widths: "1 1", row_heights: "" } } }], gap: 14 }], overlay: [{ type: "custom:glass-alarm-ring", display: "popup", popup: "#alarm" }, { type: "custom:glass-dock", side: "left", items: [{ icon: "mdi:home-variant-outline", name: "Home", home: !0 }, { icon: "mdi:lightning-bolt-outline", name: "Energy", link: "#energy-overview" }, { icon: "mdi:bell-outline", name: "Alerts", link: "#alerts", badge: "sensor.glass_notifications" }, { icon: "mdi:devices", name: "Devices", link: "#devices", break: !0 }, { icon: "mdi:home-thermometer-outline", name: "Climate", link: "#heating" }, { icon: "mdi:cctv", name: "Security", link: "#security" }], responsive: { mobile: { side: "bottom", compact: !0, labels: !0 } } }, { type: "custom:glass-dock", group: "room", indicator: "light", labels: !0, show_icons: !1, styles: { "--g-icon-shadow": "none" }, items: [{ icon: "mdi:sofa-outline", name: "Living room", id: "living" }, { icon: "mdi:bed-outline", name: "Bedroom", id: "bedroom" }, { icon: "mdi:stove", name: "Kitchen", id: "kitchen" }, { icon: "mdi:desk", name: "Office", id: "office" }], responsive: { mobile: { side: "top", scroll: !0, compact: !0, show_icons: !0, labels: !1, stretch: !0 } } }], responsive: { mobile: { padding: "12px 14px 16px" } }, padding: "12px 24px 8px", time_tint: !1 }] }, { title: "Number", path: "number", type: "panel", cards: [{ type: "custom:glass-dashboard", preset: "single", fill_height: !1, demo: !0, look: "apple-home", appearance: "sun", wallpaper: "glass:room-brown-day", dark: { wallpaper: "glass:room-brown-night" }, accent: "teal", overlay_source: { dashboard: "glass-demo-rooms-popups", view: "tablet", nav: !1 }, overlay: [{ type: "custom:glass-alarm-ring", display: "popup", popup: "#alarm" }, { type: "custom:glass-dock", side: "left", items: [{ icon: "mdi:home-variant-outline", name: "Home", home: !0 }, { icon: "mdi:lightning-bolt-outline", name: "Energy", link: "#energy-overview" }, { icon: "mdi:bell-outline", name: "Alerts", link: "#alerts", badge: "sensor.glass_notifications" }, { icon: "mdi:devices", name: "Devices", link: "#devices", break: !0 }, { icon: "mdi:home-thermometer-outline", name: "Climate", link: "#heating" }, { icon: "mdi:cctv", name: "Security", link: "#security" }] }], responsive: { mobile: { padding: "12px 14px 16px", overlay_source: { dashboard: "glass-demo-rooms-popups", view: "mobile", nav: !1 } } }, padding: "12px 24px 8px", main: [{ type: "custom:glass-panel", layout: "column", glass: "frosted", tile_glass: "home", padding: 12, styles: { "--glass-frosted-panel": "linear-gradient(180deg, rgba(247,247,249,0.66), rgba(247,247,249,0.66))", "--glass-frosted-saturate": "100%" }, dark: { styles: { "--glass-frosted-panel": "linear-gradient(180deg, rgba(30,30,33,0.66), rgba(30,30,33,0.66))", "--glass-frosted-saturate": "100%" } }, cards: [{ type: "custom:glass-panel", layout: "grid", columns: 1, glass: "none", tile_glass: "home", column_widths: "1", row_heights: "760px", cards: [{ type: "custom:glass-thermostat", entity: "climate.living_room_ac", name: "Air conditioner", layout: "dial", modes: ["cool", "heat", "fan_only"], fonts: { number: { weight: "800" } }, view_layout: {} }], gap: 14 }], gap: 14 }], time_tint: !1 }] }, { title: "Climate", path: "climate", type: "panel", cards: [{ type: "custom:glass-dashboard", preset: "single", fill_height: !1, demo: !0, look: "apple-home", appearance: "sun", wallpaper: "glass:room-brown-day", dark: { wallpaper: "glass:room-brown-night" }, accent: "teal", overlay_source: { dashboard: "glass-demo-rooms-popups", view: "tablet", nav: !1 }, overlay: [{ type: "custom:glass-alarm-ring", display: "popup", popup: "#alarm" }, { type: "custom:glass-dock", side: "left", items: [{ icon: "mdi:home-variant-outline", name: "Home", home: !0 }, { icon: "mdi:lightning-bolt-outline", name: "Energy", link: "#energy-overview" }, { icon: "mdi:bell-outline", name: "Alerts", link: "#alerts", badge: "sensor.glass_notifications" }, { icon: "mdi:devices", name: "Devices", link: "#devices", break: !0 }, { icon: "mdi:home-thermometer-outline", name: "Climate", link: "#heating" }, { icon: "mdi:cctv", name: "Security", link: "#security" }] }], responsive: { mobile: { padding: "12px 14px 16px", overlay_source: { dashboard: "glass-demo-rooms-popups", view: "mobile", nav: !1 } } }, padding: "12px 24px 8px", main: [{ type: "custom:glass-panel", layout: "column", glass: "frosted", tile_glass: "home", padding: 12, styles: { "--glass-frosted-panel": "linear-gradient(180deg, rgba(247,247,249,0.66), rgba(247,247,249,0.66))", "--glass-frosted-saturate": "100%" }, dark: { styles: { "--glass-frosted-panel": "linear-gradient(180deg, rgba(30,30,33,0.66), rgba(30,30,33,0.66))", "--glass-frosted-saturate": "100%" } }, gap: 14, cards: [{ type: "custom:glass-panel", layout: "grid", columns: 4, glass: "none", tile_glass: "home", row_heights: "300px", gap: 14, cards: [{ type: "custom:glass-thermostat", entity: "climate.heat_pump_heating", name: "Whole house", layout: "room", device_name: "Heat pump", device_kind: "heat_pump", link_name: "Heat pump settings", divider: "fade" }, { type: "custom:glass-thermostat", entity: "climate.living_room_ac", name: "Living room", layout: "room", device_name: "Air conditioner", link_name: "Air conditioner settings", device_kind: "aircon" }, { type: "custom:glass-thermostat", entity: "climate.radiator_7", name: "Bedroom", layout: "room", device_name: "Radiator", divider: "fade", link_name: "Radiator settings", link_action: { action: "more-info" } }, { type: "custom:glass-thermostat", entity: "climate.office_radiator", name: "Office", layout: "room", device_name: "Radiator", humidity_entity: "sensor.office_humidity", divider: "groove" }] }] }], time_tint: !1 }] }] }, Zr = { title: "Glass demo – rooms – pop-ups", views: [{ title: "Tablet", path: "tablet", type: "sections", max_columns: 4, sections: [{ type: "grid", cards: [{ type: "custom:glass-popup", hash: "#heating", width: "1280px", auto_close: 60, icon: "mdi:home-thermometer-outline", name: "Climate", scrim: "none", cards: [], header: !1, background_opacity: 0, background_blur: 90, fit: "dashboard", pages: [{ name: "Rooms", cards: [{ type: "custom:glass-panel", glass: "none", layout: "column", gap: 14, padding: "0 6px", height: "100%", cards: [{ type: "custom:glass-popup-header", name: "Climate", icon: "mdi:home-thermometer-outline", view_layout: { height: "auto" }, responsive: { mobile: { icon_place: "apart" } } }, { type: "custom:glass-panel", glass: "none", layout: "grid", gap: 14, padding: 0, view_layout: { grow: 1, shrink: 1, basis: "0px" }, cards: [{ type: "custom:glass-appliance", entity: "climate.heat_pump_heating", kind: "heat_pump", name: "Heat pump", size: "large", show_state: !0, color: "#7c8cf0", view: "tile", button: "sidebar", image: "glass:demo/device-viessmann-vitocal-200-s.webp", image_scale: 0.95, view_layout: { span: 6 }, responsive: { mobile: { view_layout: { span: 1, row_span: 1, height: "210px" } } } }, { type: "custom:glass-appliance", entity: "climate.living_room_ac", kind: "aircon", name: "Air conditioner", size: "large", show_state: !0, color: "#5fb3a6", view: "tile", button: "sidebar", view_layout: { span: 6 }, image: "glass:demo/device-midea-elite-indoor.webp", responsive: { mobile: { view_layout: { span: 1, row_span: 1, height: "210px" } } } }, { type: "custom:glass-thermostat", entity: "climate.radiator_6", temperature_entity: "sensor.room_temperature_4", name: "Living room", icon: "mdi:sofa", hours: 24, layout: "room", view_layout: { span: 4 }, responsive: { mobile: { view_layout: { span: 1, row_span: 1, height: "210px" } } } }, { type: "custom:glass-thermostat", entity: "climate.radiator_5", temperature_entity: "sensor.room_temperature_4", name: "Kitchen", icon: "mdi:silverware-fork-knife", hours: 24, layout: "room", view_layout: { span: 4 }, responsive: { mobile: { view_layout: { span: 1, row_span: 1, height: "210px" } } } }, { type: "custom:glass-thermostat", entity: "climate.radiator", temperature_entity: "sensor.room_temperature", name: "Office", icon: "mdi:chair-rolling", hours: 24, layout: "room", view_layout: { span: 4 }, responsive: { mobile: { view_layout: { span: 1, row_span: 1, height: "210px" } } } }, { type: "custom:glass-thermostat", entity: "climate.radiator_7", temperature_entity: "sensor.room_temperature_3", name: "Bedroom", icon: "mdi:bed-queen", hours: 24, layout: "room", view_layout: { span: 4 }, responsive: { mobile: { view_layout: { span: 1, row_span: 1, height: "210px" } } } }, { type: "custom:glass-thermostat", entity: "climate.radiator_4", name: "Kids' room", icon: "mdi:teddy-bear", hours: 24, temperature_entity: "sensor.radiator_current_temperature_4", layout: "room", view_layout: { span: 4 }, responsive: { mobile: { view_layout: { span: 1, row_span: 1, height: "210px" } } } }, { type: "custom:glass-thermostat", entity: "climate.radiator_3", temperature_entity: "sensor.room_temperature_2", name: "Hallway", icon: "mdi:hanger", hours: 24, layout: "room", view_layout: { span: 4 }, responsive: { mobile: { view_layout: { span: 1, row_span: 1, height: "210px" } } } }, { type: "custom:glass-thermostat", entity: "climate.radiator_2", temperature_entity: "sensor.radiator_current_temperature_2", name: "Toilet", icon: "mdi:toilet", hours: 24, layout: "room", view_layout: { span: 4 }, responsive: { mobile: { view_layout: { span: 1, row_span: 1, height: "210px" } } } }], columns: 20, scroll: !1, row_heights: ["1fr", "1fr"], responsive: { mobile: { column_widths: "1 1", row_heights: "", view_layout: { grow: 0, basis: "auto" } } } }] }] }, { name: "Schedule", hash: "#schedule", cards: [{ type: "custom:glass-panel", glass: "none", layout: "column", gap: 14, padding: "0 6px", height: "100%", cards: [{ type: "custom:glass-popup-header", name: "Climate", icon: "mdi:home-thermometer-outline", view_layout: { height: "auto" }, responsive: { mobile: { icon_place: "apart" } } }, { type: "custom:glass-panel", glass: "none", layout: "grid", columns: 20, scroll: !1, gap: 14, padding: 0, view_layout: { grow: 1, shrink: 1, basis: "0px" }, cards: [{ type: "custom:glass-schedule", view_layout: { span: 20 }, responsive: { mobile: { view_layout: { span: 2, row_span: 1, height: "640px" }, orientation: "vertical", visible_days: 5, peek_day: 35 } } }], row_heights: ["1fr"], responsive: { mobile: { column_widths: "1 1", row_heights: "", view_layout: { grow: 0, basis: "auto" } } } }] }], auto_close: 0 }, { name: "Air", hash: "#air", cards: [{ type: "custom:glass-panel", glass: "none", layout: "column", gap: 14, padding: "0 6px", height: "100%", cards: [{ type: "custom:glass-popup-header", name: "Climate", icon: "mdi:home-thermometer-outline", view_layout: { height: "auto" }, responsive: { mobile: { icon_place: "apart" } } }, { type: "custom:glass-panel", glass: "none", layout: "grid", columns: 20, scroll: !1, gap: 14, padding: 0, view_layout: { grow: 1, shrink: 1, basis: "0px" }, cards: [{ type: "custom:glass-air-quality", entity: "sensor.air_quality_index_air_quality_index", pollutants: ["sensor.air_quality_index_nitrogen_dioxide", "sensor.air_quality_index_ozone", "sensor.air_quality_index_pm10", "sensor.air_quality_index_pm2_5", "sensor.air_quality_index_sulphur_dioxide"], view_layout: { span: 8, row_span: 2 }, layout: "radial", name: "Outside air", responsive: { mobile: { view_layout: { span: 2, row_span: 1, height: "260px" } } } }, { type: "custom:glass-graph", hours: 24, entities: [{ entity: "sensor.living_room_pm2_5" }, { entity: "sensor.office_co2", name: "CO₂" }, { entity: "sensor.office_humidity" }, { entity: "sensor.office_voc", name: "VOC" }], view_layout: { span: 12 }, responsive: { mobile: { view_layout: { span: 2, row_span: 1, height: "220px" } } } }, { type: "custom:glass-appliance", entity: "fan.bedroom_purifier", name: "Bedroom purifier", size: "large", image: "glass:demo/device-purifier.webp", color: "#7c8cf0", value: "sensor.bedroom_pm2_5", show_state: !0, view: "tile", kind: "purifier", button: "sidebar", sidebar: "lists", switches: [{ entity: "fan.bedroom_purifier", name: "Power", icon: "mdi:power" }], pills: [{ name: "Air quality", icon: "mdi:air-filter" }, { name: "Filter", icon: "mdi:air-filter" }], numbers: [{ entity: "fan.bedroom_purifier", name: "Speed", icon: "mdi:fan" }], selects: [{ entity: "fan.bedroom_purifier", name: "Mode", icon: "mdi:tune-variant" }], view_layout: { span: 6 }, value_scale: "air", responsive: { mobile: { view_layout: { span: 1, row_span: 1, height: "210px" } } } }, { type: "custom:glass-appliance", entity: "fan.air_purifier", name: "Living room purifier", size: "large", image: "glass:demo/device-dyson-big-quiet.webp", color: "#5fb3a6", value: "sensor.living_room_pm2_5", show_state: !0, view: "tile", kind: "purifier", button: "sidebar", sidebar: "lists", switches: [{ entity: "fan.air_purifier", name: "Power", icon: "mdi:power" }], pills: [{ name: "Air quality", icon: "mdi:air-filter" }, { name: "Filter", icon: "mdi:air-filter" }], numbers: [{ entity: "fan.air_purifier", name: "Speed", icon: "mdi:fan" }], selects: [{ entity: "fan.air_purifier", name: "Mode", icon: "mdi:tune-variant" }], view_layout: { span: 6 }, value_scale: "air", responsive: { mobile: { view_layout: { span: 1, row_span: 1, height: "210px" } } } }, { type: "custom:glass-clock-weather", weather: "weather.home", variant: "tile", icon_style: "realistic", view_layout: { span: 5 }, responsive: { mobile: { view_layout: { span: 2, row_span: 1, height: "116px" } } }, sidebar_opens: "tap", sidebar: { title: "Weather", own: !1, width: 420, cards: [{ type: "custom:glass-tabs", group: "weather_side", default: "forecast", tabs: [{ id: "forecast", name: "Forecast", icon: "mdi:weather-partly-cloudy" }, { id: "radar", name: "Radar", icon: "mdi:radar" }] }, { type: "custom:glass-clock-weather", weather: "weather.home", show_clock: !1, show_date: !1, show_condition: !0, daily_forecast: 5, hourly_forecast: 5, details: ["humidity", "pressure", "wind", "apparent_temperature", "cloud_coverage", "precipitation", "sunrise", "sunset"], details_columns: 2, dividers: !0, tap_action: { action: "none" }, temperature_entity: "sensor.heat_pump_outside_temperature", visibility: [{ condition: "select", group: "weather_side", id: "forecast" }], icon_style: "realistic", divider_style: "fade" }, { type: "custom:glass-radar", zoom: 7, frames: 7, height: 560, style: "rain", styles: ["rain", "clouds"], forecast: 3, visibility: [{ condition: "select", group: "weather_side", id: "radar" }] }] } }, { type: "custom:glass-thermostat", entity: "sensor.office_co2", layout: "room", view_layout: { span: 5 }, responsive: { mobile: { view_layout: { span: 1, row_span: 1, height: "210px" } } } }, { type: "custom:glass-thermostat", entity: "sensor.office_humidity", layout: "room", view_layout: { span: 5 }, responsive: { mobile: { view_layout: { span: 1, row_span: 1, height: "210px" } } } }, { type: "custom:glass-thermostat", entity: "sensor.office_voc", layout: "room", view_layout: { span: 5 }, responsive: { mobile: { view_layout: { span: 2, row_span: 1, height: "210px" } } } }], row_heights: ["minmax(220px, 220fr)", "minmax(234px, 234fr)", "minmax(150px, 150fr)"], responsive: { mobile: { column_widths: "1 1", row_heights: "", view_layout: { grow: 0, basis: "auto" } } } }] }] }] }] }, { type: "grid", cards: [{ type: "custom:glass-popup", hash: "#devices", width: "1280px", auto_close: 60, icon: "mdi:devices", name: "Devices", scrim: "none", header: !1, background_opacity: 60, background_blur: 90, fit: "dashboard", cards: [{ type: "custom:glass-popup-header", icon: "mdi:devices", cards: [{ type: "custom:glass-tabs", group: "devices", style: "chips", tabs: [{ id: "all", name: "All devices", short_name: "Devices" }, { id: "lights", name: "Lights", icon: "mdi:lightbulb-group-outline" }, { id: "blinds", name: "Blinds", icon: "mdi:blinds-horizontal" }, { id: "cleaning", name: "Cleaning", icon: "mdi:robot-vacuum" }, { id: "appliances", name: "Appliances", icon: "mdi:washing-machine" }, { id: "other", name: "Other", icon: "mdi:devices" }], responsive: { mobile: { style: "dropdown", stretch: !0 } } }, { type: "custom:glass-tabs", group: "devices_room", style: "dropdown", responsive: { mobile: { stretch: !0 } } }], responsive: { mobile: { icon_place: "apart" } } }, { type: "custom:glass-panel", glass: "none", padding: "0 6px", gap: 26, cards: [{ type: "custom:glass-panel", glass: "none", title: "Lights", icon: "mdi:lightbulb-group-outline", count: !0, layout: "grid", min_column_width: 168, row_height: 150, gap: 14, room_group: "devices_room", visibility: [{ condition: "or", conditions: [{ condition: "select", group: "devices", id: "all" }, { condition: "select", group: "devices", id: "lights" }] }], cards: [{ type: "custom:glass-tile", entity: "light.floor_lamp", size: "small", panel_side: "right", label: "Living room", room: "Living room", tap_opens: "panel" }, { type: "custom:glass-tile", entity: "light.sofa_lamps", size: "small", panel_side: "right", label: "Living room", room: "Living room", tap_opens: "panel" }, { type: "custom:glass-tile", entity: "light.reading_lamp", size: "small", panel_side: "right", label: "Bedroom", room: "Bedroom", tap_opens: "panel" }, { type: "custom:glass-tile", entity: "light.bedside_lamps", size: "small", panel_side: "right", label: "Bedroom", room: "Bedroom", tap_opens: "panel" }, { type: "custom:glass-tile", entity: "light.night_light", size: "small", panel_side: "right", label: "Bedroom", room: "Bedroom", tap_opens: "panel" }, { type: "custom:glass-tile", entity: "light.dining", size: "small", panel_side: "right", label: "Kitchen", room: "Kitchen", tap_opens: "panel" }, { type: "custom:glass-tile", entity: "light.kitchen_led", size: "small", panel_side: "right", label: "Kitchen", room: "Kitchen", tap_opens: "panel", name: "Counter LED" }, { type: "custom:glass-tile", entity: "light.office_ceiling", size: "small", panel_side: "right", label: "Office", room: "Office", tap_opens: "panel", name: "Ceiling" }, { type: "custom:glass-tile", entity: "light.desk_lamp", size: "small", panel_side: "right", label: "Office", room: "Office", tap_opens: "panel" }, { type: "custom:glass-tile", entity: "light.office_led", size: "small", panel_side: "right", label: "Office", room: "Office", tap_opens: "panel" }], responsive: { mobile: { layout: "row", scroll: !0, item_width: 150, scroll_bleed: 19 } } }, { type: "custom:glass-panel", glass: "none", title: "Blinds", icon: "mdi:blinds-horizontal", count: !0, layout: "grid", min_column_width: 168, row_height: 150, gap: 14, room_group: "devices_room", visibility: [{ condition: "or", conditions: [{ condition: "select", group: "devices", id: "all" }, { condition: "select", group: "devices", id: "blinds" }] }], cards: [{ type: "custom:glass-tile", entity: "cover.balcony", size: "small", panel_side: "right", label: "Bedroom", room: "Bedroom", tap_opens: "panel", panel: { type: "custom:glass-blind", entity: "cover.balcony", show_title: !1, layout: "vertical" } }, { type: "custom:glass-tile", entity: "cover.office", size: "small", panel_side: "right", label: "Office", room: "Office", tap_opens: "panel", panel: { type: "custom:glass-blind", entity: "cover.office", show_title: !1, layout: "vertical" } }, { type: "custom:glass-tile", entity: "cover.kids_room", size: "small", panel_side: "right", label: "Kids' room", room: "Kids' room", tap_opens: "panel", panel: { type: "custom:glass-blind", entity: "cover.kids_room", show_title: !1, layout: "vertical" } }], responsive: { mobile: { layout: "row", scroll: !0, item_width: 150, scroll_bleed: 19 } } }, { type: "custom:glass-panel", glass: "none", title: "Cleaning", icon: "mdi:robot-vacuum", count: !0, layout: "grid", min_column_width: 168, row_height: 150, gap: 14, room_group: "devices_room", visibility: [{ condition: "or", conditions: [{ condition: "select", group: "devices", id: "all" }, { condition: "select", group: "devices", id: "cleaning" }] }], cards: [{ type: "custom:glass-appliance", view: "tile", panel_side: "right", label: "Kitchen", battery: "sensor.vacuum_battery", progress: "sensor.vacuum_mission_progress", charging: "sensor.vacuum_phase", sidebar_cards: [{ type: "custom:glass-room-map", entity: "vacuum.vacuum", map: "image.vacuum_rooms_map", room_names: { Hallway: "Hallway", "Living Room": "Living room", Kitchen: "Kitchen" }, options: [{ entity: "select.vacuum_carpet_boost_select", name: "Suction", icon: "mdi:fan", option_names: { automatic: "Automatic", eco: "Eco", performance: "Strong" } }, { entity: "select.vacuum_cleaning_passes", name: "Passes", icon: "mdi:repeat", option_names: { Auto: "Automatic", "One pass": "Once", "Two passes": "Twice" } }], view_layout: { height: "380px" } }], panel_order: ["cards", "pills", "selects", "buttons"], entity: "vacuum.vacuum", name: "Vacuum", room_names: { Hallway: "Hallway", "Living Room": "Living room", Kitchen: "Kitchen" }, progress_overlay: !0, size: "small", room: "Kitchen" }, { type: "custom:glass-appliance", view: "tile", panel_side: "right", label: "Living room", battery: "sensor.mop_battery", progress: "sensor.mop_mission_progress", charging: "sensor.mop_phase", sidebar_cards: [{ type: "custom:glass-room-map", entity: "vacuum.mop", map: "image.mop_rooms_map", room_names: { "Living room": "Living room", Hallway: "Hallway" }, options: [{ entity: "select.mop_reusable_pad_wetness" }], view_layout: { height: "380px" } }], panel_order: ["cards", "pills", "selects", "buttons"], entity: "vacuum.mop", name: "Mop", icon: "mdi:robot-vacuum", room_names: { "Living room": "Living room", Hallway: "Hallway" }, progress_overlay: !0, size: "small", room: "Living room" }, { type: "custom:glass-appliance", view: "tile", panel_side: "right", label: "Garden", battery: "sensor.mower_battery", progress: "sensor.mower_progress", remaining: "sensor.mower_time_left", charging: "binary_sensor.mower_charging", sidebar_cards: [{ type: "custom:glass-room-map", entity: "lawn_mower.mower", tracker: "device_tracker.mower", settings: { angle: "number.mower_cutting_path_angle", height: "number.mower_blade_height", speed: "number.mower_working_speed", spacing: "number.mower_path_spacing" }, satellite: !1, room_names: { "Area 3": "Zone 3", "Area 5": "Zone 5" }, view_layout: { height: "380px" } }], panel_order: ["cards", "pills", "selects", "buttons"], entity: "lawn_mower.mower", name: "Mower", room_names: { "Area 3": "Zone 3", "Area 5": "Zone 5" }, pause: { action: "perform-action", perform_action: "script.mower_pause" }, resume: { action: "perform-action", perform_action: "script.mower_unpause" }, progress_overlay: !0, size: "small", room: "Garden" }], responsive: { mobile: { layout: "row", scroll: !0, item_width: 150, scroll_bleed: 19 } } }, { type: "custom:glass-panel", glass: "none", title: "Appliances", icon: "mdi:washing-machine", count: !0, layout: "grid", min_column_width: 168, row_height: 150, gap: 14, room_group: "devices_room", visibility: [{ condition: "or", conditions: [{ condition: "select", group: "devices", id: "all" }, { condition: "select", group: "devices", id: "appliances" }] }], cards: [{ type: "custom:glass-tile", entity: "media_player.living_room_speaker", size: "small", panel_side: "right", label: "Living room", room: "Living room", tap_opens: "panel", name: "Speaker", panel: { type: "custom:glass-media", entity: "media_player.living_room_speaker", library_from: "media_player.youtube_music", music_assistant_url: "http://music-assistant.demo.invalid:8095", music_assistant_token: "demo", art_background: !1, controls_glass: "flat", speaker_images: [{ entity: "media_player.kitchen_speaker", image: "glass:demo/device-sonos-era-100-white.webp" }, { entity: "media_player.living_room_speaker", image: "glass:demo/device-sonos-arc-ultra-era-300-set.webp" }, { entity: "media_player.bathroom_speaker", image: "glass:demo/device-sonos-roam.webp" }, { entity: "media_player.office_speaker", image: "glass:demo/device-google-nest-mini.webp" }, { entity: "media_player.bedroom_display", image: "glass:demo/device-nest-hub-max-store.webp" }] } }, { type: "custom:glass-tile", entity: "media_player.living_room_tv", size: "small", panel_side: "right", label: "Living room", room: "Living room", tap_opens: "panel", name: "TV", panel: { type: "custom:glass-media", entity: "media_player.living_room_tv", library_from: "media_player.youtube_music", music_assistant_url: "http://music-assistant.demo.invalid:8095", music_assistant_token: "demo", art_background: !1, controls_glass: "flat", speaker_images: [{ entity: "media_player.kitchen_speaker", image: "glass:demo/device-sonos-era-100-white.webp" }, { entity: "media_player.living_room_speaker", image: "glass:demo/device-sonos-arc-ultra-era-300-set.webp" }, { entity: "media_player.bathroom_speaker", image: "glass:demo/device-sonos-roam.webp" }, { entity: "media_player.office_speaker", image: "glass:demo/device-google-nest-mini.webp" }, { entity: "media_player.bedroom_display", image: "glass:demo/device-nest-hub-max-store.webp" }] } }, { type: "custom:glass-appliance", entity: "fan.air_purifier", name: "Air purifier", value: "sensor.air_purifier_airflow", show_state: !0, view: "tile", kind: "purifier", button: "sidebar", sidebar: "lists", switches: [{ entity: "fan.air_purifier", name: "Power", icon: "mdi:power" }], pills: [{ name: "Air quality", icon: "mdi:air-filter" }, { name: "Filter", icon: "mdi:air-filter" }], numbers: [{ entity: "fan.air_purifier", name: "Speed", icon: "mdi:fan" }], selects: [{ entity: "fan.air_purifier", name: "Mode", icon: "mdi:tune-variant" }], size: "small", panel_side: "right", label: "Living room", room: "Living room", icon: "mdi:weather-windy" }, { type: "custom:glass-tile", entity: "media_player.bedroom_display", size: "small", panel_side: "right", label: "Bedroom", room: "Bedroom", tap_opens: "panel", name: "Tablet", panel: { type: "custom:glass-media", entity: "media_player.bedroom_display", library_from: "media_player.youtube_music", music_assistant_url: "http://music-assistant.demo.invalid:8095", music_assistant_token: "demo", art_background: !1, controls_glass: "flat", speaker_images: [{ entity: "media_player.kitchen_speaker", image: "glass:demo/device-sonos-era-100-white.webp" }, { entity: "media_player.living_room_speaker", image: "glass:demo/device-sonos-arc-ultra-era-300-set.webp" }, { entity: "media_player.bathroom_speaker", image: "glass:demo/device-sonos-roam.webp" }, { entity: "media_player.office_speaker", image: "glass:demo/device-google-nest-mini.webp" }, { entity: "media_player.bedroom_display", image: "glass:demo/device-nest-hub-max-store.webp" }] }, icon: "mdi:tablet" }, { type: "custom:glass-tile", entity: "media_player.bedroom_tv", size: "small", panel_side: "right", label: "Bedroom", room: "Bedroom", tap_opens: "panel", name: "TV", panel: { type: "custom:glass-media", entity: "media_player.bedroom_tv", library_from: "media_player.youtube_music", music_assistant_url: "http://music-assistant.demo.invalid:8095", music_assistant_token: "demo", art_background: !1, controls_glass: "flat", speaker_images: [{ entity: "media_player.kitchen_speaker", image: "glass:demo/device-sonos-era-100-white.webp" }, { entity: "media_player.living_room_speaker", image: "glass:demo/device-sonos-arc-ultra-era-300-set.webp" }, { entity: "media_player.bathroom_speaker", image: "glass:demo/device-sonos-roam.webp" }, { entity: "media_player.office_speaker", image: "glass:demo/device-google-nest-mini.webp" }, { entity: "media_player.bedroom_display", image: "glass:demo/device-nest-hub-max-store.webp" }] } }, { type: "custom:glass-appliance", entity: "fan.bedroom_purifier", name: "Air purifier", value: "sensor.bedroom_purifier_airflow", show_state: !0, view: "tile", kind: "purifier", button: "sidebar", sidebar: "lists", switches: [{ entity: "fan.bedroom_purifier", name: "Power", icon: "mdi:power" }], pills: [{ name: "Air quality", icon: "mdi:air-filter" }, { name: "Filter", icon: "mdi:air-filter" }], numbers: [{ entity: "fan.bedroom_purifier", name: "Speed", icon: "mdi:fan" }], selects: [{ entity: "fan.bedroom_purifier", name: "Mode", icon: "mdi:tune-variant" }], size: "small", panel_side: "right", label: "Bedroom", room: "Bedroom", icon: "mdi:weather-windy" }, { type: "custom:glass-tile", entity: "fan.ceiling_fan", size: "small", panel_side: "right", label: "Bedroom", room: "Bedroom", tap_opens: "panel", name: "Ceiling fan", icon: "mdi:ceiling-fan", panel: { type: "custom:glass-device-panel", switches: [{ entity: "fan.ceiling_fan", name: "Power", icon: "mdi:power" }], numbers: [{ entity: "fan.ceiling_fan", name: "Speed" }] } }, { type: "custom:glass-tile", entity: "media_player.kitchen_speaker", size: "small", panel_side: "right", label: "Kitchen", room: "Kitchen", tap_opens: "panel", name: "Speaker", panel: { type: "custom:glass-media", entity: "media_player.kitchen_speaker", library_from: "media_player.youtube_music", music_assistant_url: "http://music-assistant.demo.invalid:8095", music_assistant_token: "demo", art_background: !1, controls_glass: "flat", speaker_images: [{ entity: "media_player.kitchen_speaker", image: "glass:demo/device-sonos-era-100-white.webp" }, { entity: "media_player.living_room_speaker", image: "glass:demo/device-sonos-arc-ultra-era-300-set.webp" }, { entity: "media_player.bathroom_speaker", image: "glass:demo/device-sonos-roam.webp" }, { entity: "media_player.office_speaker", image: "glass:demo/device-google-nest-mini.webp" }, { entity: "media_player.bedroom_display", image: "glass:demo/device-nest-hub-max-store.webp" }] } }, { type: "custom:glass-appliance", name: "Linea Mini", show_state: !0, view: "tile", entity: "switch.linea_mini", kind: "coffee", button: "sidebar", sidebar: "lists", switches: [{ entity: "switch.linea_mini", name: "Power", icon: "mdi:power" }, { entity: "switch.linea_mini_steam_boiler", name: "Steam boiler", icon: "mdi:kettle-steam-outline" }], pills: [{ entity: "sensor.linea_mini_coffee_boiler_ready_time", name: "Ready at", icon: "mdi:clock-check-outline" }, { entity: "sensor.linea_mini_shot_timer", name: "Last shot", icon: "mdi:timer-outline" }, { entity: "binary_sensor.linea_mini_water_tank_empty", name: "Water tank", icon: "mdi:cup-water" }, { entity: "sensor.linea_mini_last_cleaning_time", name: "Cleaned", icon: "mdi:broom" }, { entity: "sensor.linea_mini_total_coffees_made", name: "Coffees", icon: "mdi:coffee" }, { entity: "sensor.linea_mini_total_flushes_made", name: "Flushes", icon: "mdi:water-sync" }], numbers: [{ entity: "number.linea_mini_coffee_target_temperature", name: "Coffee temperature", icon: "mdi:thermometer" }], selects: [{ entity: "select.linea_mini_steam_level", name: "Steam", icon: "mdi:weather-windy" }, { entity: "select.linea_mini_prebrew_infusion_mode", name: "Prebrew", icon: "mdi:water-outline" }], buttons: [{ entity: "button.linea_mini_start_backflush", name: "Backflush", icon: "mdi:water-sync" }], size: "small", panel_side: "right", label: "Kitchen", room: "Kitchen" }, { type: "custom:glass-appliance", name: "Dishwasher", show_state: !0, view: "tile", entity: "sensor.dishwasher_operation_state", kind: "dishwasher", button: "sidebar", sidebar: "lists", programs: [{ name: "Programs", icon: "mdi:format-list-checks", home_connect: "sensor.dishwasher_operation_state" }], size: "small", panel_side: "right", label: "Kitchen", room: "Kitchen" }, { type: "custom:glass-tile", panel_side: "right", label: "Kitchen", panel: { type: "custom:glass-device-panel", switches: [{ entity: "switch.oven", name: "Power", icon: "mdi:power" }] }, tap_opens: "panel", entity: "switch.oven", name: "Oven", progress: "sensor.oven_progress", remaining: "sensor.oven_remaining", pause_entity: "input_boolean.oven_paused", icon: "mdi:stove", progress_overlay: !0, size: "small", room: "Kitchen", program: "Hot air 180°" }, { type: "custom:glass-tile", entity: "binary_sensor.fridge_door", size: "small", panel_side: "right", label: "Kitchen", room: "Kitchen", tap_opens: "panel", name: "Fridge", icon: "mdi:fridge-outline", stats: [{ entity: "sensor.fridge_temperature", name: "", icon: "mdi:fridge-bottom" }, { entity: "sensor.freezer_temperature", name: "", icon: "mdi:snowflake" }] }, { type: "custom:glass-tile", entity: "media_player.office_speaker", size: "small", panel_side: "right", label: "Office", room: "Office", tap_opens: "panel", name: "Speaker", panel: { type: "custom:glass-media", entity: "media_player.office_speaker", library_from: "media_player.youtube_music", music_assistant_url: "http://music-assistant.demo.invalid:8095", music_assistant_token: "demo", art_background: !1, controls_glass: "flat", speaker_images: [{ entity: "media_player.kitchen_speaker", image: "glass:demo/device-sonos-era-100-white.webp" }, { entity: "media_player.living_room_speaker", image: "glass:demo/device-sonos-arc-ultra-era-300-set.webp" }, { entity: "media_player.bathroom_speaker", image: "glass:demo/device-sonos-roam.webp" }, { entity: "media_player.office_speaker", image: "glass:demo/device-google-nest-mini.webp" }, { entity: "media_player.bedroom_display", image: "glass:demo/device-nest-hub-max-store.webp" }] } }, { type: "custom:glass-appliance", entity: "binary_sensor.mac_mini", name: "Mac mini", status: "sensor.mac_mini_health", icon: "mdi:apple", status_icon: "mdi:server", value: "sensor.mac_mini_cpu", view: "tile", kind: "computer", pills: [{ entity: "sensor.mac_mini_uptime", name: "Uptime", icon: "mdi:clock-outline" }, { entity: "sensor.mac_mini_temperature", name: "Temperature", icon: "mdi:thermometer" }, { entity: "binary_sensor.mac_mini", name: "Network", icon: "mdi:lan" }, { entity: "sensor.mac_mini_download", name: "Download", icon: "mdi:arrow-down" }, { entity: "sensor.mac_mini_upload", name: "Upload", icon: "mdi:arrow-up" }], charts: [{ entity: "sensor.mac_mini_cpu", name: "CPU", icon: "mdi:cpu-64-bit", hours: 24 }, { entity: "sensor.mac_mini_memory", name: "Memory", icon: "mdi:memory", hours: 24 }], meters: [{ entity: "sensor.mac_mini_disk", name: "Disk", icon: "mdi:harddisk", max: 100 }], button: "sidebar", sidebar: "lists", size: "small", panel_side: "right", label: "Office", room: "Office" }, { type: "custom:glass-appliance", entity: "switch.gaming_pc", name: "PC", status: "switch.gaming_pc", icon: "mdi:desktop-tower", status_icon: "mdi:desktop-tower", value: "sensor.gaming_pc_power", view: "tile", kind: "computer", pills: [{ name: "Uptime", icon: "mdi:clock-outline" }, { name: "Temperature", icon: "mdi:thermometer" }, { entity: "binary_sensor.gaming_pc", name: "Network", icon: "mdi:lan" }, { entity: "sensor.gaming_pc_download", name: "Download", icon: "mdi:arrow-down" }, { entity: "sensor.gaming_pc_upload", name: "Upload", icon: "mdi:arrow-up" }, { entity: "sensor.gaming_pc_energy_today", name: "Today", icon: "mdi:lightning-bolt" }, { entity: "sensor.gaming_pc_last_on", name: "Last on", icon: "mdi:history" }], charts: [{ name: "CPU", icon: "mdi:cpu-64-bit", hours: 24 }, { name: "Memory", icon: "mdi:memory", hours: 24 }, { entity: "sensor.gaming_pc_power", name: "Power draw", icon: "mdi:flash" }], button: "sidebar", sidebar: "lists", meters: [{ name: "Disk", icon: "mdi:harddisk", max: 100 }], size: "small", panel_side: "right", label: "Office", room: "Office" }, { type: "custom:glass-tile", entity: "media_player.bathroom_speaker", size: "small", panel_side: "right", label: "Bathroom", room: "Bathroom", tap_opens: "panel", name: "Speaker", panel: { type: "custom:glass-media", entity: "media_player.bathroom_speaker", library_from: "media_player.youtube_music", music_assistant_url: "http://music-assistant.demo.invalid:8095", music_assistant_token: "demo", art_background: !1, controls_glass: "flat", speaker_images: [{ entity: "media_player.kitchen_speaker", image: "glass:demo/device-sonos-era-100-white.webp" }, { entity: "media_player.living_room_speaker", image: "glass:demo/device-sonos-arc-ultra-era-300-set.webp" }, { entity: "media_player.bathroom_speaker", image: "glass:demo/device-sonos-roam.webp" }, { entity: "media_player.office_speaker", image: "glass:demo/device-google-nest-mini.webp" }, { entity: "media_player.bedroom_display", image: "glass:demo/device-nest-hub-max-store.webp" }] } }, { type: "custom:glass-appliance", view: "tile", panel_side: "right", label: "Bathroom", entity: "sensor.washer_job_state", name: "Washing machine", kind: "washer", machine: "sensor.washer_machine_state", remaining: "sensor.washer_remaining_time", progress_overlay: !0, size: "small", room: "Bathroom" }], responsive: { mobile: { layout: "row", scroll: !0, item_width: 150, scroll_bleed: 19 } } }, { type: "custom:glass-panel", glass: "none", title: "Other", icon: "mdi:devices", count: !0, layout: "grid", min_column_width: 168, row_height: 150, gap: 14, room_group: "devices_room", visibility: [{ condition: "or", conditions: [{ condition: "select", group: "devices", id: "all" }, { condition: "select", group: "devices", id: "other" }] }], cards: [{ type: "custom:glass-tile", entity: "number.desk_height", size: "small", panel_side: "right", label: "Office", room: "Office", tap_opens: "panel", name: "Desk", icon: "mdi:desk", panel: { type: "custom:glass-blind", entity: "number.desk_height", show_title: !1, layout: "vertical", positions: [{ name: "Sitting", value: 72, icon: "mdi:chair-rolling" }, { name: "Standing", value: 112, icon: "mdi:human-handsup" }] } }, { type: "custom:glass-tile", panel_side: "right", label: "Living room", panel: { type: "custom:glass-device-panel", switches: [{ entity: "switch.christmas_tree", name: "Power", icon: "mdi:power" }], pills: ["sensor.christmas_tree_power"], charts: [{ entity: "sensor.christmas_tree_power", hours: 12 }] }, value: "sensor.christmas_tree_power", tap_opens: "panel", entity: "switch.christmas_tree", icon: "mdi:pine-tree", size: "small", room: "Living room" }, { type: "custom:glass-tile", panel_side: "right", label: "Living room", panel: { type: "custom:glass-device-panel", switches: [{ entity: "switch.balcony_heater", name: "Power", icon: "mdi:power" }] }, tap_opens: "panel", entity: "switch.balcony_heater", icon: "mdi:radiator", size: "small", room: "Living room" }, { type: "custom:glass-tile", panel_side: "right", label: "Kitchen", panel: { type: "custom:glass-device-panel", switches: [{ entity: "switch.coffee_grinder", name: "Power", icon: "mdi:power" }], pills: ["sensor.coffee_grinder_power"], charts: [{ entity: "sensor.coffee_grinder_power", hours: 12 }] }, value: "sensor.coffee_grinder_power", tap_opens: "panel", entity: "switch.coffee_grinder", icon: "mdi:coffee-maker-outline", size: "small", room: "Kitchen" }, { type: "custom:glass-tile", entity: "input_boolean.star_projector", size: "small", panel_side: "right", label: "Kids' room", room: "Kids' room", tap_opens: "panel", name: "Star projector", icon: "mdi:star-shooting-outline" }, { type: "custom:glass-tile", entity: "input_boolean.kids_radio", size: "small", panel_side: "right", label: "Kids' room", room: "Kids' room", tap_opens: "panel", name: "Radio", icon: "mdi:radio" }, { type: "custom:glass-tile", panel_side: "right", label: "Hallway", panel: { type: "custom:glass-device-panel", order: ["pills", "buttons"], pills: [{ entity: "lock.front_door", name: "State", icon: "mdi:lock-outline" }, "sensor.front_door_battery", "binary_sensor.front_door"], buttons: [{ name: "Lock", icon: "mdi:lock-outline", action: { action: "perform-action", perform_action: "lock.lock", target: { entity_id: "lock.front_door" } } }, { name: "Unlock", icon: "mdi:lock-open-variant-outline", action: { action: "perform-action", perform_action: "lock.unlock", target: { entity_id: "lock.front_door" } } }, { name: "Open", icon: "mdi:door-open", action: { action: "perform-action", perform_action: "lock.open", target: { entity_id: "lock.front_door" } } }] }, tap_opens: "panel", entity: "lock.front_door", size: "small", room: "Hallway" }, { type: "custom:glass-tile", panel_side: "right", label: "Garden", panel: { type: "custom:glass-device-panel", order: ["pills", "buttons"], pills: [{ entity: "lock.back_door", name: "State", icon: "mdi:lock-outline" }], buttons: [{ name: "Lock", icon: "mdi:lock-outline", action: { action: "perform-action", perform_action: "lock.lock", target: { entity_id: "lock.back_door" } } }, { name: "Unlock", icon: "mdi:lock-open-variant-outline", action: { action: "perform-action", perform_action: "lock.unlock", target: { entity_id: "lock.back_door" } } }] }, tap_opens: "panel", entity: "lock.back_door", size: "small", room: "Garden" }, { type: "custom:glass-tile", panel_side: "right", label: "Garden", entity: "cover.gate", size: "small", room: "Garden" }, { type: "custom:glass-tile", panel_side: "right", label: "Garage", entity: "cover.garage_door", icon: "mdi:garage", size: "small", room: "Garage" }], responsive: { mobile: { layout: "row", scroll: !0, item_width: 150, scroll_bleed: 19 } } }], empty: "No devices here", card_size: { height: "auto" } }], bottom_menu: "hidden", responsive: { mobile: { background_opacity: 0, card_radius: 30 } } }] }, { type: "grid", cards: [{ type: "custom:glass-popup", hash: "#alerts", width: "1080px", auto_close: 120, icon: "mdi:bell-outline", name: "Alerts", scrim: "none", cards: [{ type: "custom:glass-popup-header", name: "Alerts", icon: "mdi:bell-outline", responsive: { mobile: { cards: [{ type: "custom:glass-tabs", group: "alerts-filter", style: "dropdown" }], icon_place: "apart" } } }, { type: "custom:glass-panel", padding: 0, glass: "none", cards: [{ type: "custom:glass-notifications", entity: "sensor.glass_notifications", place: "list", badge_style: "dot", filter_group: "alerts-filter", responsive: { mobile: { filters: !1 } }, categories: [{ id: "security", name: "Security", icon: "mdi:shield-home-outline", link: "#security" }, { id: "devices", name: "Devices", icon: "mdi:devices", link: "#devices" }, { id: "energy", name: "Energy", icon: "mdi:lightning-bolt-outline", color: "#e0a43a", link: "#energy-overview" }] }], height: "100%", responsive: { mobile: { height: "auto" } } }], header: !1, background_opacity: 0, background_blur: 90, fit: "dashboard", card_radius: "concentric", responsive: { mobile: { card_radius: 30 } } }] }, { type: "grid", cards: [{ type: "custom:glass-popup", hash: "#security", width: "1280px", auto_close: 60, icon: "mdi:cctv", name: "Security", scrim: "none", cards: [{ type: "custom:glass-popup-header", name: "Security", icon: "mdi:cctv", cards: [{ type: "custom:glass-security", entity: "alarm_control_panel.home_alarm", layout: "header", modes: ["home", "away", "night"], keypad_popup: "#alarm-keypad", align: "end", responsive: { mobile: { align: "stretch" } } }], responsive: { mobile: { icon_place: "apart" } } }, { type: "custom:glass-panel", height: "100%", glass: "none", padding: 0, cards: [{ type: "custom:glass-camera", layout: "side", list_glass: "home", cameras: [{ camera: "camera.front_door", name: "Entrance", icon: "mdi:door", active: { entity: "input_boolean.switch_security_camera_1", state: "on" }, items: [{ entity: "switch.front_door_light", name: "Light", icon: "mdi:lightbulb-outline", text: "Off", rules: [{ state: "on", text: "On", icon_color: "accent" }] }, { entity: "select.front_door_nightvision", name: "Night vision", icon: "mdi:weather-night", rules: [{ state_not: "Off", icon_color: "accent" }], dropdown: !0, option_names: { Off: "Off", "B&W Night Vision": "Black and white", "Color Night Vision": "Colour" } }], frigate_camera: "frontdoor" }, { camera: "camera.garden", name: "Garden", icon: "mdi:tree-outline", active: { entity: "input_boolean.switch_security_camera_2", state: "on" }, items: [{ entity: "switch.garden_light", name: "Light", icon: "mdi:lightbulb-outline", text: "Off", rules: [{ state: "on", text: "On", icon_color: "accent" }] }, { entity: "select.garden_nightvision", name: "Night vision", icon: "mdi:weather-night", rules: [{ state_not: "Off", icon_color: "accent" }], dropdown: !0, option_names: { Off: "Off", "B&W Night Vision": "Black and white", "Color Night Vision": "Colour" } }], frigate_camera: "garden" }], height: "100%", player_glass: "liquid-gl", badge_glass: "liquid-gl", show_timeline: !0, timeline_glass: "home", controls_glass: "home", alert_color: "accent", event_color: "accent", severity_position: "bottom", show_today: !1, responsive: { mobile: { layout: "stacked", glass: "home" } }, glass: "none" }] }], header: !1, background_opacity: 60, background_blur: 90, fit: "dashboard", menu_buttons: [{ name: "Entrance", tap_action: { action: "perform-action", perform_action: "script.multi_tap_action", data: { actions: [{ service: "input_boolean.turn_off", entity_id: "input_boolean.switch_security_camera_2" }, { service: "input_boolean.turn_on", entity_id: "input_boolean.switch_security_camera_1" }] } }, active: { entity: "input_boolean.switch_security_camera_1", state: "on" } }, { name: "Garden", tap_action: { action: "perform-action", perform_action: "script.multi_tap_action", data: { actions: [{ service: "input_boolean.turn_off", entity_id: "input_boolean.switch_security_camera_1" }, { service: "input_boolean.turn_on", entity_id: "input_boolean.switch_security_camera_2" }] } }, active: { entity: "input_boolean.switch_security_camera_2", state: "on" } }], bottom_menu: "buttons", card_radius: "concentric", responsive: { mobile: { background_opacity: 0, card_radius: 30 } } }] }, { type: "grid", cards: [{ type: "custom:glass-popup", hash: "#security_front", auto_close: 60, icon: "mdi:cctv", name: "Security", scrim: "none", cards: [{ type: "custom:glass-popup-header", name: "Security", icon: "mdi:cctv", responsive: { mobile: { icon_place: "apart" } } }, { type: "custom:glass-camera", cameras: [{ camera: "camera.front_door", name: "Entrance" }], height: "100%", show_events: !1, show_switcher: !1, show_timeline: !1 }], header: !1, background_opacity: 0, background_blur: 90, fit: "screen" }] }, { type: "grid", cards: [{ type: "custom:glass-popup", hash: "#security_garden", auto_close: 60, icon: "mdi:cctv", name: "Security", scrim: "none", cards: [{ type: "custom:glass-popup-header", name: "Security", icon: "mdi:cctv", responsive: { mobile: { icon_place: "apart" } } }, { type: "custom:glass-camera", cameras: [{ camera: "camera.garden", name: "Garden" }], height: "100%", show_events: !1, show_switcher: !1, show_timeline: !1 }], header: !1, background_opacity: 0, background_blur: 90, fit: "screen" }] }, { type: "grid", cards: [{ type: "custom:glass-popup", hash: "#alarm-keypad", name: "Code", icon: "mdi:dialpad", header: !1, cards: [{ type: "custom:glass-security", entity: "alarm_control_panel.home_alarm", layout: "keypad", glass: "home", height: "100%" }], background_opacity: 0, background_blur: 60, fit: "screen" }] }, { type: "grid", cards: [{ type: "custom:glass-popup", hash: "#energy-overview", fit: "dashboard", background_blur: 90, width: "1280px", auto_close: 60, icon: "mdi:lightning-bolt-outline", name: "Energy", scrim: "none", header: !1, cards: [{ type: "custom:glass-panel", glass: "none", layout: "column", gap: 14, padding: "0 6px", height: "100%", cards: [{ type: "custom:glass-popup-header", name: "Energy", icon: "mdi:lightning-bolt-outline", view_layout: { height: "auto" }, cards: [{ type: "custom:glass-period-bar", group: "energy-overview", periods: ["day", "week", "month", "year"], now_label: "Now", parts: ["nav"], accent: !0, center: !0, label_now: !0, responsive: { mobile: { nav_ends: !0 } } }], responsive: { mobile: { icon_place: "apart" } } }, { type: "custom:glass-status-bar", layout: "tiles", columns: 4, sidebar_opens: "tap", sidebar: { id: "energy-flow", title: "Energy flow", icon: "mdi:transit-connection-variant", cards: [{ type: "custom:solar-arc-card", arc: { solar_production: "sensor.inverter_pv_power", house_consumption: "sensor.inverter_house_consumption", grid_power: "sensor.home_grid_power", arc_title_show: !1, flow_style: "laser", flow_count_slow: 4, flow_count_fast: 2, style: { arc_pill_bg_color: "var(--glass-energy-pill, rgba(255,255,255,0.14))", arc_pill_text_color: "var(--glass-energy-text, var(--glass-text, #fff))", arc_text_color: "var(--glass-energy-text, var(--glass-text, #fff))", arc_home_color: "#ff9f0a", arc_sun_flow_color: "#febc2e", arc_flow_line_color: "color-mix(in srgb, var(--glass-energy-text, var(--glass-text, #fff)) 12%, transparent)", arc_battery_charge_color: "#32D74B", arc_battery_discharge_color: "#32D74B" }, battery_power: "sensor.home_battery_power" }, sankey: { sankey_show: !0, sankey_title_show: !1, layout: "horizontal", sections: [{ entities: [{ entity_id: "sensor.home_grid_import_power", name: "Grid", color: "#0084FF", children: ["sensor.inverter_house_consumption"] }, { entity_id: "sensor.inverter_pv_power", name: "Sun", color: "#febc2e", children: ["sensor.inverter_house_consumption", "sensor.home_grid_export_power", "sensor.home_battery_charge_power"] }, { entity_id: "sensor.home_battery_discharge_power", name: "Battery", color: "#32D74B", children: ["sensor.inverter_house_consumption"] }] }, { entities: [{ entity_id: "sensor.inverter_house_consumption", name: "House", color: "#ff9f0a", children: ["sensor.inverter_load_l1", "sensor.inverter_load_l2", "sensor.inverter_load_l3"] }, { entity_id: "sensor.home_grid_export_power", name: "Export", color: "#0084FF" }, { entity_id: "sensor.home_battery_charge_power", name: "Charging", color: "#32D74B" }] }, { entities: [{ entity_id: "sensor.inverter_load_l1", name: "Phase 1", color: "#5AC8FA" }, { entity_id: "sensor.inverter_load_l2", name: "Phase 2", color: "#5AC8FA" }, { entity_id: "sensor.inverter_load_l3", name: "Phase 3", color: "#5AC8FA" }] }], style: { sankey_text_color_primary: "var(--glass-energy-text, var(--glass-text, #fff))", sankey_text_color_secondary: "var(--glass-energy-text-2, var(--glass-text-secondary, rgba(235,235,245,0.85)))" }, sankey_title_icon_show: !1 }, view_layout: { shadow_css: ".card { background: none !important; border: 0 !important; box-shadow: none !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important; padding: 0 !important; } .card::before, .card::after { display: none !important; } #sun-pill foreignObject { transform-box: fill-box; transform-origin: center; transform: scale(1.18); } .card { margin-bottom: -10px !important; }" } }, { type: "custom:glass-status-bar", layout: "figures", columns: 3, items: [{ name: "Today", entity: "sensor.inverter_total_load", statistic: { period: "day" }, unit: "kWh", precision: 1, secondary: { entity: "sensor.inverter_meter_total_energy_import", statistic: { period: "day" }, scale: 0.3, unit: "USD", precision: 2, text: "{value} {unit} bought" }, tap_action: { action: "none" } }, { name: "Month", entity: "sensor.inverter_total_load", statistic: { period: "month" }, unit: "kWh", precision: 1, secondary: { entity: "sensor.inverter_meter_total_energy_import", statistic: { period: "month" }, scale: 0.3, unit: "USD", precision: 2, text: "{value} {unit} bought" }, tap_action: { action: "none" } }, { name: "Year", entity: "sensor.inverter_total_load", statistic: { period: "year" }, unit: "kWh", precision: 1, secondary: { entity: "sensor.inverter_meter_total_energy_import", statistic: { period: "year" }, scale: 0.3, unit: "USD", precision: 2, text: "{value} {unit} bought" }, tap_action: { action: "none" } }], graph: { entity: "sensor.inverter_house_consumption", hours: 24 }, styles: { "--glass-graph-height": "36px" } }], glass: "dark-liquid" }, items: [{ name: "Using now", icon: "mdi:lightning-bolt", color: "var(--glass-accent)", entity: "sensor.inverter_house_consumption", format: "power", secondary: { entity: "sensor.inverter_pv_power", format: "power", text: "Solar {value} {unit}" } }, { name: "Used", icon: "mdi:home-lightning-bolt-outline", color: "#5863d6", entity: "sensor.inverter_total_load", unit: "kWh", precision: 1, statistic: { period: "bar", group: "energy-overview" }, secondary: { entities: ["sensor.inverter_meter_total_energy_import", "sensor.inverter_total_load"], statistic: { period: "bar", group: "energy-overview" }, aggregate: "rest", text: "{value} {unit} without the grid" } }, { name: "Made", icon: "mdi:solar-power-variant-outline", color: "#d4891c", entity: "sensor.inverter_total_pv_generation", unit: "kWh", precision: 1, statistic: { period: "bar", group: "energy-overview" }, secondary: { entities: ["sensor.inverter_total_pv_generation", "sensor.inverter_total_load"], statistic: { period: "bar", group: "energy-overview" }, aggregate: "ratio", text: "{value} {unit} of what the home used" } }, { name: "Bought", icon: "mdi:cash", color: "#d4644a", entity: "sensor.inverter_meter_total_energy_import", statistic: { period: "bar", group: "energy-overview" }, unit: "USD", precision: 2, secondary: { entity: "sensor.inverter_meter_total_energy_export", statistic: { period: "bar", group: "energy-overview" }, scale: 0.08, unit: "USD", precision: 2, text: "Sold for {value} {unit}" }, scale: 0.3 }], responsive: { mobile: { columns: 2 } } }, { type: "custom:glass-panel", glass: "none", layout: "row", gap: 14, padding: 0, align: "stretch", view_layout: { grow: 1, shrink: 1, basis: "0px" }, cards: [{ type: "custom:glass-panel", layout: "column", gap: 8, padding: 16, view_layout: { grow: 1, basis: "0px" }, cards: [{ type: "custom:glass-divider", name: "Used and made", secondary: { day: "Each hour · {period} · kWh", week: "Each day · {period} · kWh", month: "Each day · {period} · kWh", year: "Each month · {period} · kWh" }, margin: 0, line: !1, period: { group: "energy-overview" } }, { type: "custom:glass-chart", period: !0, group: "energy-overview", height: "fill", card: { type: "custom:apexcharts-card", series: [{ entity: "sensor.inverter_total_load", name: "Used", color: "var(--glass-accent)", type: "column", unit: "kWh", statistics: { type: "change" } }, { entity: "sensor.inverter_total_pv_generation", name: "Solar", color: "#d4891c", type: "column", unit: "kWh", statistics: { type: "change" } }] }, legend: !0, grid: !0, time: !0, gradient: !1, glow: !1, column_width: 78, view_layout: { grow: 1, shrink: 1, basis: "0px" } }], responsive: { mobile: { view_layout: { grow: 0, basis: "auto", height: "300px" } } } }, { type: "custom:glass-panel", layout: "column", gap: 8, padding: 16, view_layout: { grow: 0, shrink: 0, basis: "330px" }, cards: [{ type: "custom:glass-divider", name: "Solar", margin: 0, line: !1, secondary: "{period}", period: { group: "energy-overview" } }, { type: "custom:glass-status-bar", layout: "figures", columns: 2, ring: { entities: ["sensor.inverter_meter_total_energy_export", "sensor.inverter_total_pv_generation"], statistic: { period: "bar", group: "energy-overview" }, aggregate: "rest", name: "used at home", color: "#d4891c", size: 136, lift: 22 }, items: [{ name: "Made", entity: "sensor.inverter_total_pv_generation", unit: "kWh", precision: 1, statistic: { period: "bar", group: "energy-overview" }, tap_action: { action: "none" } }, { name: "Sold back", entity: "sensor.inverter_meter_total_energy_export", unit: "kWh", precision: 1, statistic: { period: "bar", group: "energy-overview" }, tap_action: { action: "none" } }, { name: "Bought", entity: "sensor.inverter_meter_total_energy_import", unit: "kWh", precision: 1, statistic: { period: "bar", group: "energy-overview" }, tap_action: { action: "none" } }, { name: "From battery", entity: "sensor.home_battery_discharged", unit: "kWh", precision: 1, statistic: { period: "bar", group: "energy-overview" }, tap_action: { action: "none" } }], inline: !0 }], responsive: { mobile: { view_layout: { grow: 0, shrink: 0, basis: "auto" } } } }], responsive: { mobile: { layout: "column", view_layout: { grow: 0, shrink: 0, basis: "auto" } } } }, { type: "custom:glass-panel", layout: "column", gap: 6, padding: "12px 16px", cards: [{ type: "custom:glass-divider", name: "Where it went", secondary: "By room · {period}", margin: 0, line: !1, period: { group: "energy-overview" } }, { type: "custom:glass-status-bar", layout: "bars", sort: !0, top: 3, gap: 6, other: { name: "Always on & other", entity: "sensor.inverter_total_load", statistic: { period: "bar", group: "energy-overview" }, unit: "kWh", precision: 1, secondary: { scale: 0.3, unit: "USD", precision: 2 } }, items: [{ name: "Kitchen", entity: "sensor.home_kitchen_energy", color: "var(--glass-accent)", unit: "kWh", precision: 1, statistic: { period: "bar", group: "energy-overview" }, tap_action: { action: "none" }, secondary: { entity: "sensor.home_kitchen_energy", statistic: { period: "bar", group: "energy-overview" }, scale: 0.3, unit: "USD", precision: 2 } }, { name: "Living room", entity: "sensor.home_living_room_energy", color: "var(--glass-accent)", unit: "kWh", precision: 1, statistic: { period: "bar", group: "energy-overview" }, tap_action: { action: "none" }, secondary: { entity: "sensor.home_living_room_energy", statistic: { period: "bar", group: "energy-overview" }, scale: 0.3, unit: "USD", precision: 2 } }, { name: "Office", entity: "sensor.home_office_energy", color: "var(--glass-accent)", unit: "kWh", precision: 1, statistic: { period: "bar", group: "energy-overview" }, tap_action: { action: "none" }, secondary: { entity: "sensor.home_office_energy", statistic: { period: "bar", group: "energy-overview" }, scale: 0.3, unit: "USD", precision: 2 } }, { name: "Bedroom", entity: "sensor.home_bedroom_energy", color: "var(--glass-accent)", unit: "kWh", precision: 1, statistic: { period: "bar", group: "energy-overview" }, tap_action: { action: "none" }, secondary: { entity: "sensor.home_bedroom_energy", statistic: { period: "bar", group: "energy-overview" }, scale: 0.3, unit: "USD", precision: 2 } }] }] }], responsive: { mobile: { height: "auto" } } }], dock: { group: "energy-overview", periods: ["day", "week", "month", "year"] }, background_opacity: 0, card_radius: "concentric" }] }, { type: "grid", cards: [{ type: "custom:glass-popup", hash: "#alarm", name: "Alarm ringing", icon: "mdi:alarm-bell", header: !1, close_outside: !1, cards: [{ type: "custom:glass-alarm-ring", display: "card", height: "100%" }], background_opacity: 0, background_blur: 90, fit: "screen" }] }] }, { title: "Mobile", path: "mobile", type: "sections", max_columns: 4, sections: [{ type: "grid", cards: [{ type: "custom:glass-popup", hash: "#heating", width: "340px", icon: "mdi:home-thermometer-outline", name: "Climate", scrim: "none", cards: [{ type: "custom:glass-panel", glass: "none", layout: "column", gap: 14, padding: 0, cards: [{ type: "custom:glass-popup-header", name: "Climate", icon: "mdi:home-thermometer-outline", view_layout: { height: "auto" } }, { type: "custom:glass-panel", role: "sidebar", gap: 26, padding: 22, view_layout: { height: "auto" }, cards: [{ type: "custom:glass-heat-pump", view_layout: { shrink: 0 }, entities: { climate: "climate.heat_pump_heating", water_heater: "water_heater.heat_pump_domestic_hot_water", compressor: "binary_sensor.heat_pump_compressor", pump: "binary_sensor.heat_pump_circulation_pump", frost: "binary_sensor.heat_pump_frost_protection", phase: "sensor.heat_pump_compressor_phase", outside: "sensor.heat_pump_outside_temperature", supply: "sensor.heat_pump_secondary_circuit_supply_temperature", return: "sensor.heat_pump_return_temperature", dhw: "sensor.hot_water_temperature", dhw_mode: "select.heat_pump_dhw_operating_mode", curve_shift: "number.heat_pump_heating_curve_shift", curve_slope: "number.heat_pump_heating_curve_slope", compressor_starts: "sensor.heat_pump_compressor_starts", compressor_hours: "sensor.heat_pump_compressor_hours", rod_starts: "sensor.heat_pump_heating_rod_starts", rod_hours: "sensor.heat_pump_heating_rod_hours", pressure: "sensor.heat_pump_supply_pressure", flow: "sensor.heat_pump_volumetric_flow", dhw_active: "sensor.water_heating_on", rod: "binary_sensor.heat_pump_heating_rod" }, show_dhw_setpoint: !1 }, { type: "custom:glass-thermostat", entity: "sensor.heat_pump_supply_temperature", name: "Heating water", icon: "mdi:radiator", hours: 12, graph_entities: ["sensor.heating_on"], active: { entity: "sensor.heating_on", state: "on" }, view_layout: { grow: 1, basis: "80px" }, smoothing: 4, active_color: "orange", inline_value: !0 }, { type: "custom:glass-thermostat", entity: "sensor.current_water_temperature", name: "Water temperature", icon: "mdi:water-boiler", hours: 12, graph_entities: ["sensor.water_temperature"], active: { entity: "sensor.water_heating_on", state: "on" }, view_layout: { grow: 1, basis: "80px" }, smoothing: 4, active_color: "orange", inline_value: !0 }] }, { type: "custom:glass-panel", glass: "none", layout: "grid", columns: 1, rows: 3, gap: 16, padding: 0, view_layout: { height: "auto" }, cards: [{ type: "custom:glass-thermostat", entity: "climate.radiator_6", temperature_entity: "sensor.room_temperature_4", name: "Living room", icon: "mdi:sofa", hours: 24, compact: !0 }, { type: "custom:glass-thermostat", entity: "climate.radiator_5", temperature_entity: "sensor.room_temperature_4", name: "Kitchen", icon: "mdi:silverware-fork-knife", hours: 24, compact: !0 }, { type: "custom:glass-thermostat", entity: "climate.radiator", temperature_entity: "sensor.room_temperature", name: "Office", icon: "mdi:chair-rolling", hours: 24, compact: !0 }, { type: "custom:glass-thermostat", entity: "climate.radiator_7", temperature_entity: "sensor.room_temperature_3", name: "Bedroom", icon: "mdi:bed-queen", hours: 24, compact: !0 }, { type: "custom:glass-thermostat", entity: "climate.radiator_4", name: "Kids' room", icon: "mdi:teddy-bear", hours: 24, temperature_entity: "sensor.radiator_current_temperature_4", compact: !0 }, { type: "custom:glass-thermostat", entity: "climate.radiator_3", temperature_entity: "sensor.room_temperature_2", name: "Hallway", icon: "mdi:hanger", hours: 24, compact: !0 }, { type: "custom:glass-thermostat", entity: "climate.radiator_2", name: "Toilet", icon: "mdi:toilet", hours: 24, temperature_entity: "sensor.radiator_current_temperature_2", compact: !0 }, { type: "custom:glass-thermostat", entity: "sensor.heat_pump_outside_temperature", name: "Outside", icon: "mdi:bench-back", hours: 48, view_layout: {}, min_max: 24, compact: !0 }], min_column_width: 180 }] }], header: !1, background_opacity: 0, background_blur: 50, fit: "dashboard" }] }, { type: "grid", cards: [{ type: "custom:glass-popup", hash: "#devices", width: "1280px", auto_close: 60, icon: "mdi:devices", name: "Devices", scrim: "none", header: !1, background_opacity: 60, background_blur: 90, fit: "dashboard", cards: [{ type: "custom:glass-popup-header", icon: "mdi:devices", cards: [{ type: "custom:glass-tabs", group: "devices", style: "chips", tabs: [{ id: "all", name: "All devices", short_name: "Devices" }, { id: "lights", name: "Lights", icon: "mdi:lightbulb-group-outline" }, { id: "blinds", name: "Blinds", icon: "mdi:blinds-horizontal" }, { id: "cleaning", name: "Cleaning", icon: "mdi:robot-vacuum" }, { id: "appliances", name: "Appliances", icon: "mdi:washing-machine" }, { id: "other", name: "Other", icon: "mdi:devices" }] }, { type: "custom:glass-tabs", group: "devices_room", style: "dropdown" }] }, { type: "custom:glass-panel", glass: "none", padding: "0 6px", gap: 26, cards: [{ type: "custom:glass-panel", glass: "none", title: "Lights", icon: "mdi:lightbulb-group-outline", count: !0, layout: "grid", min_column_width: 168, row_height: 150, gap: 14, room_group: "devices_room", visibility: [{ condition: "or", conditions: [{ condition: "select", group: "devices", id: "all" }, { condition: "select", group: "devices", id: "lights" }] }], cards: [{ type: "custom:glass-tile", entity: "light.floor_lamp", size: "small", panel_side: "right", label: "Living room", room: "Living room", tap_opens: "panel" }, { type: "custom:glass-tile", entity: "light.sofa_lamps", size: "small", panel_side: "right", label: "Living room", room: "Living room", tap_opens: "panel" }, { type: "custom:glass-tile", entity: "light.reading_lamp", size: "small", panel_side: "right", label: "Bedroom", room: "Bedroom", tap_opens: "panel" }, { type: "custom:glass-tile", entity: "light.bedside_lamps", size: "small", panel_side: "right", label: "Bedroom", room: "Bedroom", tap_opens: "panel" }, { type: "custom:glass-tile", entity: "light.night_light", size: "small", panel_side: "right", label: "Bedroom", room: "Bedroom", tap_opens: "panel" }, { type: "custom:glass-tile", entity: "light.dining", size: "small", panel_side: "right", label: "Kitchen", room: "Kitchen", tap_opens: "panel" }, { type: "custom:glass-tile", entity: "light.kitchen_led", size: "small", panel_side: "right", label: "Kitchen", room: "Kitchen", tap_opens: "panel", name: "Counter LED" }, { type: "custom:glass-tile", entity: "light.office_ceiling", size: "small", panel_side: "right", label: "Office", room: "Office", tap_opens: "panel", name: "Ceiling" }, { type: "custom:glass-tile", entity: "light.desk_lamp", size: "small", panel_side: "right", label: "Office", room: "Office", tap_opens: "panel" }, { type: "custom:glass-tile", entity: "light.office_led", size: "small", panel_side: "right", label: "Office", room: "Office", tap_opens: "panel" }] }, { type: "custom:glass-panel", glass: "none", title: "Blinds", icon: "mdi:blinds-horizontal", count: !0, layout: "grid", min_column_width: 168, row_height: 150, gap: 14, room_group: "devices_room", visibility: [{ condition: "or", conditions: [{ condition: "select", group: "devices", id: "all" }, { condition: "select", group: "devices", id: "blinds" }] }], cards: [{ type: "custom:glass-tile", entity: "cover.balcony", size: "small", panel_side: "right", label: "Bedroom", room: "Bedroom", tap_opens: "panel", panel: { type: "custom:glass-blind", entity: "cover.balcony", show_title: !1, layout: "vertical" } }, { type: "custom:glass-tile", entity: "cover.office", size: "small", panel_side: "right", label: "Office", room: "Office", tap_opens: "panel", panel: { type: "custom:glass-blind", entity: "cover.office", show_title: !1, layout: "vertical" } }, { type: "custom:glass-tile", entity: "cover.kids_room", size: "small", panel_side: "right", label: "Kids' room", room: "Kids' room", tap_opens: "panel", panel: { type: "custom:glass-blind", entity: "cover.kids_room", show_title: !1, layout: "vertical" } }] }, { type: "custom:glass-panel", glass: "none", title: "Cleaning", icon: "mdi:robot-vacuum", count: !0, layout: "grid", min_column_width: 168, row_height: 150, gap: 14, room_group: "devices_room", visibility: [{ condition: "or", conditions: [{ condition: "select", group: "devices", id: "all" }, { condition: "select", group: "devices", id: "cleaning" }] }], cards: [{ type: "custom:glass-appliance", view: "tile", panel_side: "right", label: "Kitchen", battery: "sensor.vacuum_battery", progress: "sensor.vacuum_mission_progress", charging: "sensor.vacuum_phase", sidebar_cards: [{ type: "custom:glass-room-map", entity: "vacuum.vacuum", map: "image.vacuum_rooms_map", room_names: { Hallway: "Hallway", "Living Room": "Living room", Kitchen: "Kitchen" }, options: [{ entity: "select.vacuum_carpet_boost_select", name: "Suction", icon: "mdi:fan", option_names: { automatic: "Automatic", eco: "Eco", performance: "Strong" } }, { entity: "select.vacuum_cleaning_passes", name: "Passes", icon: "mdi:repeat", option_names: { Auto: "Automatic", "One pass": "Once", "Two passes": "Twice" } }], view_layout: { height: "380px" } }], panel_order: ["cards", "pills", "selects", "buttons"], entity: "vacuum.vacuum", name: "Vacuum", room_names: { Hallway: "Hallway", "Living Room": "Living room", Kitchen: "Kitchen" }, progress_overlay: !0, size: "small", room: "Kitchen" }, { type: "custom:glass-appliance", view: "tile", panel_side: "right", label: "Living room", battery: "sensor.mop_battery", progress: "sensor.mop_mission_progress", charging: "sensor.mop_phase", sidebar_cards: [{ type: "custom:glass-room-map", entity: "vacuum.mop", map: "image.mop_rooms_map", room_names: { "Living room": "Living room", Hallway: "Hallway" }, options: [{ entity: "select.mop_reusable_pad_wetness" }], view_layout: { height: "380px" } }], panel_order: ["cards", "pills", "selects", "buttons"], entity: "vacuum.mop", name: "Mop", icon: "mdi:robot-vacuum", room_names: { "Living room": "Living room", Hallway: "Hallway" }, progress_overlay: !0, size: "small", room: "Living room" }, { type: "custom:glass-appliance", view: "tile", panel_side: "right", label: "Garden", battery: "sensor.mower_battery", progress: "sensor.mower_progress", remaining: "sensor.mower_time_left", charging: "binary_sensor.mower_charging", sidebar_cards: [{ type: "custom:glass-room-map", entity: "lawn_mower.mower", tracker: "device_tracker.mower", settings: { angle: "number.mower_cutting_path_angle", height: "number.mower_blade_height", speed: "number.mower_working_speed", spacing: "number.mower_path_spacing" }, satellite: !1, room_names: { "Area 3": "Zone 3", "Area 5": "Zone 5" }, view_layout: { height: "380px" } }], panel_order: ["cards", "pills", "selects", "buttons"], entity: "lawn_mower.mower", name: "Mower", room_names: { "Area 3": "Zone 3", "Area 5": "Zone 5" }, pause: { action: "perform-action", perform_action: "script.mower_pause" }, resume: { action: "perform-action", perform_action: "script.mower_unpause" }, progress_overlay: !0, size: "small", room: "Garden" }] }, { type: "custom:glass-panel", glass: "none", title: "Appliances", icon: "mdi:washing-machine", count: !0, layout: "grid", min_column_width: 168, row_height: 150, gap: 14, room_group: "devices_room", visibility: [{ condition: "or", conditions: [{ condition: "select", group: "devices", id: "all" }, { condition: "select", group: "devices", id: "appliances" }] }], cards: [{ type: "custom:glass-tile", entity: "media_player.living_room_speaker", size: "small", panel_side: "right", label: "Living room", room: "Living room", tap_opens: "panel", name: "Speaker", panel: { type: "custom:glass-media", entity: "media_player.living_room_speaker", library_from: "media_player.youtube_music", music_assistant_url: "http://music-assistant.demo.invalid:8095", music_assistant_token: "demo", art_background: !1, controls_glass: "flat", speaker_images: [{ entity: "media_player.kitchen_speaker", image: "glass:demo/device-sonos-era-100-white.webp" }, { entity: "media_player.living_room_speaker", image: "glass:demo/device-sonos-arc-ultra-era-300-set.webp" }, { entity: "media_player.bathroom_speaker", image: "glass:demo/device-sonos-roam.webp" }, { entity: "media_player.office_speaker", image: "glass:demo/device-google-nest-mini.webp" }, { entity: "media_player.bedroom_display", image: "glass:demo/device-nest-hub-max-store.webp" }] } }, { type: "custom:glass-tile", entity: "media_player.living_room_tv", size: "small", panel_side: "right", label: "Living room", room: "Living room", tap_opens: "panel", name: "TV", panel: { type: "custom:glass-media", entity: "media_player.living_room_tv", library_from: "media_player.youtube_music", music_assistant_url: "http://music-assistant.demo.invalid:8095", music_assistant_token: "demo", art_background: !1, controls_glass: "flat", speaker_images: [{ entity: "media_player.kitchen_speaker", image: "glass:demo/device-sonos-era-100-white.webp" }, { entity: "media_player.living_room_speaker", image: "glass:demo/device-sonos-arc-ultra-era-300-set.webp" }, { entity: "media_player.bathroom_speaker", image: "glass:demo/device-sonos-roam.webp" }, { entity: "media_player.office_speaker", image: "glass:demo/device-google-nest-mini.webp" }, { entity: "media_player.bedroom_display", image: "glass:demo/device-nest-hub-max-store.webp" }] } }, { type: "custom:glass-appliance", entity: "fan.air_purifier", name: "Air purifier", value: "sensor.air_purifier_airflow", show_state: !0, view: "tile", kind: "purifier", button: "sidebar", sidebar: "lists", switches: [{ entity: "fan.air_purifier", name: "Power", icon: "mdi:power" }], pills: [{ name: "Air quality", icon: "mdi:air-filter" }, { name: "Filter", icon: "mdi:air-filter" }], numbers: [{ entity: "fan.air_purifier", name: "Speed", icon: "mdi:fan" }], selects: [{ entity: "fan.air_purifier", name: "Mode", icon: "mdi:tune-variant" }], size: "small", panel_side: "right", label: "Living room", room: "Living room", icon: "mdi:weather-windy" }, { type: "custom:glass-tile", entity: "media_player.bedroom_display", size: "small", panel_side: "right", label: "Bedroom", room: "Bedroom", tap_opens: "panel", name: "Tablet", panel: { type: "custom:glass-media", entity: "media_player.bedroom_display", library_from: "media_player.youtube_music", music_assistant_url: "http://music-assistant.demo.invalid:8095", music_assistant_token: "demo", art_background: !1, controls_glass: "flat", speaker_images: [{ entity: "media_player.kitchen_speaker", image: "glass:demo/device-sonos-era-100-white.webp" }, { entity: "media_player.living_room_speaker", image: "glass:demo/device-sonos-arc-ultra-era-300-set.webp" }, { entity: "media_player.bathroom_speaker", image: "glass:demo/device-sonos-roam.webp" }, { entity: "media_player.office_speaker", image: "glass:demo/device-google-nest-mini.webp" }, { entity: "media_player.bedroom_display", image: "glass:demo/device-nest-hub-max-store.webp" }] }, icon: "mdi:tablet" }, { type: "custom:glass-tile", entity: "media_player.bedroom_tv", size: "small", panel_side: "right", label: "Bedroom", room: "Bedroom", tap_opens: "panel", name: "TV", panel: { type: "custom:glass-media", entity: "media_player.bedroom_tv", library_from: "media_player.youtube_music", music_assistant_url: "http://music-assistant.demo.invalid:8095", music_assistant_token: "demo", art_background: !1, controls_glass: "flat", speaker_images: [{ entity: "media_player.kitchen_speaker", image: "glass:demo/device-sonos-era-100-white.webp" }, { entity: "media_player.living_room_speaker", image: "glass:demo/device-sonos-arc-ultra-era-300-set.webp" }, { entity: "media_player.bathroom_speaker", image: "glass:demo/device-sonos-roam.webp" }, { entity: "media_player.office_speaker", image: "glass:demo/device-google-nest-mini.webp" }, { entity: "media_player.bedroom_display", image: "glass:demo/device-nest-hub-max-store.webp" }] } }, { type: "custom:glass-appliance", entity: "fan.bedroom_purifier", name: "Air purifier", value: "sensor.bedroom_purifier_airflow", show_state: !0, view: "tile", kind: "purifier", button: "sidebar", sidebar: "lists", switches: [{ entity: "fan.bedroom_purifier", name: "Power", icon: "mdi:power" }], pills: [{ name: "Air quality", icon: "mdi:air-filter" }, { name: "Filter", icon: "mdi:air-filter" }], numbers: [{ entity: "fan.bedroom_purifier", name: "Speed", icon: "mdi:fan" }], selects: [{ entity: "fan.bedroom_purifier", name: "Mode", icon: "mdi:tune-variant" }], size: "small", panel_side: "right", label: "Bedroom", room: "Bedroom", icon: "mdi:weather-windy" }, { type: "custom:glass-tile", entity: "fan.ceiling_fan", size: "small", panel_side: "right", label: "Bedroom", room: "Bedroom", tap_opens: "panel", name: "Ceiling fan", icon: "mdi:ceiling-fan", panel: { type: "custom:glass-device-panel", switches: [{ entity: "fan.ceiling_fan", name: "Power", icon: "mdi:power" }], numbers: [{ entity: "fan.ceiling_fan", name: "Speed" }] } }, { type: "custom:glass-tile", entity: "media_player.kitchen_speaker", size: "small", panel_side: "right", label: "Kitchen", room: "Kitchen", tap_opens: "panel", name: "Speaker", panel: { type: "custom:glass-media", entity: "media_player.kitchen_speaker", library_from: "media_player.youtube_music", music_assistant_url: "http://music-assistant.demo.invalid:8095", music_assistant_token: "demo", art_background: !1, controls_glass: "flat", speaker_images: [{ entity: "media_player.kitchen_speaker", image: "glass:demo/device-sonos-era-100-white.webp" }, { entity: "media_player.living_room_speaker", image: "glass:demo/device-sonos-arc-ultra-era-300-set.webp" }, { entity: "media_player.bathroom_speaker", image: "glass:demo/device-sonos-roam.webp" }, { entity: "media_player.office_speaker", image: "glass:demo/device-google-nest-mini.webp" }, { entity: "media_player.bedroom_display", image: "glass:demo/device-nest-hub-max-store.webp" }] } }, { type: "custom:glass-appliance", name: "Linea Mini", show_state: !0, view: "tile", entity: "switch.linea_mini", kind: "coffee", button: "sidebar", sidebar: "lists", switches: [{ entity: "switch.linea_mini", name: "Power", icon: "mdi:power" }, { entity: "switch.linea_mini_steam_boiler", name: "Steam boiler", icon: "mdi:kettle-steam-outline" }], pills: [{ entity: "sensor.linea_mini_coffee_boiler_ready_time", name: "Ready at", icon: "mdi:clock-check-outline" }, { entity: "sensor.linea_mini_shot_timer", name: "Last shot", icon: "mdi:timer-outline" }, { entity: "binary_sensor.linea_mini_water_tank_empty", name: "Water tank", icon: "mdi:cup-water" }, { entity: "sensor.linea_mini_last_cleaning_time", name: "Cleaned", icon: "mdi:broom" }, { entity: "sensor.linea_mini_total_coffees_made", name: "Coffees", icon: "mdi:coffee" }, { entity: "sensor.linea_mini_total_flushes_made", name: "Flushes", icon: "mdi:water-sync" }], numbers: [{ entity: "number.linea_mini_coffee_target_temperature", name: "Coffee temperature", icon: "mdi:thermometer" }], selects: [{ entity: "select.linea_mini_steam_level", name: "Steam", icon: "mdi:weather-windy" }, { entity: "select.linea_mini_prebrew_infusion_mode", name: "Prebrew", icon: "mdi:water-outline" }], buttons: [{ entity: "button.linea_mini_start_backflush", name: "Backflush", icon: "mdi:water-sync" }], size: "small", panel_side: "right", label: "Kitchen", room: "Kitchen" }, { type: "custom:glass-appliance", name: "Dishwasher", show_state: !0, view: "tile", entity: "sensor.dishwasher_operation_state", kind: "dishwasher", button: "sidebar", sidebar: "lists", programs: [{ name: "Programs", icon: "mdi:format-list-checks", home_connect: "sensor.dishwasher_operation_state" }], size: "small", panel_side: "right", label: "Kitchen", room: "Kitchen" }, { type: "custom:glass-tile", panel_side: "right", label: "Kitchen", panel: { type: "custom:glass-device-panel", switches: [{ entity: "switch.oven", name: "Power", icon: "mdi:power" }] }, tap_opens: "panel", entity: "switch.oven", name: "Oven", progress: "sensor.oven_progress", remaining: "sensor.oven_remaining", pause_entity: "input_boolean.oven_paused", icon: "mdi:stove", progress_overlay: !0, size: "small", room: "Kitchen", program: "Hot air 180°" }, { type: "custom:glass-tile", entity: "binary_sensor.fridge_door", size: "small", panel_side: "right", label: "Kitchen", room: "Kitchen", tap_opens: "panel", name: "Fridge", icon: "mdi:fridge-outline", stats: [{ entity: "sensor.fridge_temperature", name: "", icon: "mdi:fridge-bottom" }, { entity: "sensor.freezer_temperature", name: "", icon: "mdi:snowflake" }] }, { type: "custom:glass-tile", entity: "media_player.office_speaker", size: "small", panel_side: "right", label: "Office", room: "Office", tap_opens: "panel", name: "Speaker", panel: { type: "custom:glass-media", entity: "media_player.office_speaker", library_from: "media_player.youtube_music", music_assistant_url: "http://music-assistant.demo.invalid:8095", music_assistant_token: "demo", art_background: !1, controls_glass: "flat", speaker_images: [{ entity: "media_player.kitchen_speaker", image: "glass:demo/device-sonos-era-100-white.webp" }, { entity: "media_player.living_room_speaker", image: "glass:demo/device-sonos-arc-ultra-era-300-set.webp" }, { entity: "media_player.bathroom_speaker", image: "glass:demo/device-sonos-roam.webp" }, { entity: "media_player.office_speaker", image: "glass:demo/device-google-nest-mini.webp" }, { entity: "media_player.bedroom_display", image: "glass:demo/device-nest-hub-max-store.webp" }] } }, { type: "custom:glass-appliance", entity: "binary_sensor.mac_mini", name: "Mac mini", status: "sensor.mac_mini_health", icon: "mdi:apple", status_icon: "mdi:server", value: "sensor.mac_mini_cpu", view: "tile", kind: "computer", pills: [{ entity: "sensor.mac_mini_uptime", name: "Uptime", icon: "mdi:clock-outline" }, { entity: "sensor.mac_mini_temperature", name: "Temperature", icon: "mdi:thermometer" }, { entity: "binary_sensor.mac_mini", name: "Network", icon: "mdi:lan" }, { entity: "sensor.mac_mini_download", name: "Download", icon: "mdi:arrow-down" }, { entity: "sensor.mac_mini_upload", name: "Upload", icon: "mdi:arrow-up" }], charts: [{ entity: "sensor.mac_mini_cpu", name: "CPU", icon: "mdi:cpu-64-bit", hours: 24 }, { entity: "sensor.mac_mini_memory", name: "Memory", icon: "mdi:memory", hours: 24 }], meters: [{ entity: "sensor.mac_mini_disk", name: "Disk", icon: "mdi:harddisk", max: 100 }], button: "sidebar", sidebar: "lists", size: "small", panel_side: "right", label: "Office", room: "Office" }, { type: "custom:glass-appliance", entity: "switch.gaming_pc", name: "PC", status: "switch.gaming_pc", icon: "mdi:desktop-tower", status_icon: "mdi:desktop-tower", value: "sensor.gaming_pc_power", view: "tile", kind: "computer", pills: [{ name: "Uptime", icon: "mdi:clock-outline" }, { name: "Temperature", icon: "mdi:thermometer" }, { entity: "binary_sensor.gaming_pc", name: "Network", icon: "mdi:lan" }, { entity: "sensor.gaming_pc_download", name: "Download", icon: "mdi:arrow-down" }, { entity: "sensor.gaming_pc_upload", name: "Upload", icon: "mdi:arrow-up" }, { entity: "sensor.gaming_pc_energy_today", name: "Today", icon: "mdi:lightning-bolt" }, { entity: "sensor.gaming_pc_last_on", name: "Last on", icon: "mdi:history" }], charts: [{ name: "CPU", icon: "mdi:cpu-64-bit", hours: 24 }, { name: "Memory", icon: "mdi:memory", hours: 24 }, { entity: "sensor.gaming_pc_power", name: "Power draw", icon: "mdi:flash" }], button: "sidebar", sidebar: "lists", meters: [{ name: "Disk", icon: "mdi:harddisk", max: 100 }], size: "small", panel_side: "right", label: "Office", room: "Office" }, { type: "custom:glass-tile", entity: "media_player.bathroom_speaker", size: "small", panel_side: "right", label: "Bathroom", room: "Bathroom", tap_opens: "panel", name: "Speaker", panel: { type: "custom:glass-media", entity: "media_player.bathroom_speaker", library_from: "media_player.youtube_music", music_assistant_url: "http://music-assistant.demo.invalid:8095", music_assistant_token: "demo", art_background: !1, controls_glass: "flat", speaker_images: [{ entity: "media_player.kitchen_speaker", image: "glass:demo/device-sonos-era-100-white.webp" }, { entity: "media_player.living_room_speaker", image: "glass:demo/device-sonos-arc-ultra-era-300-set.webp" }, { entity: "media_player.bathroom_speaker", image: "glass:demo/device-sonos-roam.webp" }, { entity: "media_player.office_speaker", image: "glass:demo/device-google-nest-mini.webp" }, { entity: "media_player.bedroom_display", image: "glass:demo/device-nest-hub-max-store.webp" }] } }, { type: "custom:glass-appliance", view: "tile", panel_side: "right", label: "Bathroom", entity: "sensor.washer_job_state", name: "Washing machine", kind: "washer", machine: "sensor.washer_machine_state", remaining: "sensor.washer_remaining_time", progress_overlay: !0, size: "small", room: "Bathroom" }] }, { type: "custom:glass-panel", glass: "none", title: "Other", icon: "mdi:devices", count: !0, layout: "grid", min_column_width: 168, row_height: 150, gap: 14, room_group: "devices_room", visibility: [{ condition: "or", conditions: [{ condition: "select", group: "devices", id: "all" }, { condition: "select", group: "devices", id: "other" }] }], cards: [{ type: "custom:glass-tile", entity: "number.desk_height", size: "small", panel_side: "right", label: "Office", room: "Office", tap_opens: "panel", name: "Desk", icon: "mdi:desk", panel: { type: "custom:glass-blind", entity: "number.desk_height", show_title: !1, layout: "vertical", positions: [{ name: "Sitting", value: 72, icon: "mdi:chair-rolling" }, { name: "Standing", value: 112, icon: "mdi:human-handsup" }] } }, { type: "custom:glass-tile", panel_side: "right", label: "Living room", panel: { type: "custom:glass-device-panel", switches: [{ entity: "switch.christmas_tree", name: "Power", icon: "mdi:power" }], pills: ["sensor.christmas_tree_power"], charts: [{ entity: "sensor.christmas_tree_power", hours: 12 }] }, value: "sensor.christmas_tree_power", tap_opens: "panel", entity: "switch.christmas_tree", icon: "mdi:pine-tree", size: "small", room: "Living room" }, { type: "custom:glass-tile", panel_side: "right", label: "Living room", panel: { type: "custom:glass-device-panel", switches: [{ entity: "switch.balcony_heater", name: "Power", icon: "mdi:power" }] }, tap_opens: "panel", entity: "switch.balcony_heater", icon: "mdi:radiator", size: "small", room: "Living room" }, { type: "custom:glass-tile", panel_side: "right", label: "Kitchen", panel: { type: "custom:glass-device-panel", switches: [{ entity: "switch.coffee_grinder", name: "Power", icon: "mdi:power" }], pills: ["sensor.coffee_grinder_power"], charts: [{ entity: "sensor.coffee_grinder_power", hours: 12 }] }, value: "sensor.coffee_grinder_power", tap_opens: "panel", entity: "switch.coffee_grinder", icon: "mdi:coffee-maker-outline", size: "small", room: "Kitchen" }, { type: "custom:glass-tile", entity: "input_boolean.star_projector", size: "small", panel_side: "right", label: "Kids' room", room: "Kids' room", tap_opens: "panel", name: "Star projector", icon: "mdi:star-shooting-outline" }, { type: "custom:glass-tile", entity: "input_boolean.kids_radio", size: "small", panel_side: "right", label: "Kids' room", room: "Kids' room", tap_opens: "panel", name: "Radio", icon: "mdi:radio" }, { type: "custom:glass-tile", panel_side: "right", label: "Hallway", panel: { type: "custom:glass-device-panel", order: ["pills", "buttons"], pills: [{ entity: "lock.front_door", name: "State", icon: "mdi:lock-outline" }, "sensor.front_door_battery", "binary_sensor.front_door"], buttons: [{ name: "Lock", icon: "mdi:lock-outline", action: { action: "perform-action", perform_action: "lock.lock", target: { entity_id: "lock.front_door" } } }, { name: "Unlock", icon: "mdi:lock-open-variant-outline", action: { action: "perform-action", perform_action: "lock.unlock", target: { entity_id: "lock.front_door" } } }, { name: "Open", icon: "mdi:door-open", action: { action: "perform-action", perform_action: "lock.open", target: { entity_id: "lock.front_door" } } }] }, tap_opens: "panel", entity: "lock.front_door", size: "small", room: "Hallway" }, { type: "custom:glass-tile", panel_side: "right", label: "Garden", panel: { type: "custom:glass-device-panel", order: ["pills", "buttons"], pills: [{ entity: "lock.back_door", name: "State", icon: "mdi:lock-outline" }], buttons: [{ name: "Lock", icon: "mdi:lock-outline", action: { action: "perform-action", perform_action: "lock.lock", target: { entity_id: "lock.back_door" } } }, { name: "Unlock", icon: "mdi:lock-open-variant-outline", action: { action: "perform-action", perform_action: "lock.unlock", target: { entity_id: "lock.back_door" } } }] }, tap_opens: "panel", entity: "lock.back_door", size: "small", room: "Garden" }, { type: "custom:glass-tile", panel_side: "right", label: "Garden", entity: "cover.gate", size: "small", room: "Garden" }, { type: "custom:glass-tile", panel_side: "right", label: "Garage", entity: "cover.garage_door", icon: "mdi:garage", size: "small", room: "Garage" }] }], empty: "No devices here", card_size: { height: "auto" } }], bottom_menu: "hidden" }] }, { type: "grid", cards: [{ type: "custom:glass-popup", hash: "#alerts", width: "340px", scrim: "none", icon: "mdi:bell-outline", name: "Alerts", cards: [{ type: "custom:glass-panel", padding: 0, glass: "none", cards: [{ type: "custom:glass-notifications", entity: "sensor.glass_notifications", place: "list", categories: [{ id: "security", name: "Security", icon: "mdi:shield-home-outline", link: "#security" }, { id: "devices", name: "Devices", icon: "mdi:devices", link: "#devices" }, { id: "energy", name: "Energy", icon: "mdi:lightning-bolt-outline", color: "#e0a43a", link: "#energy-overview" }] }] }] }] }, { type: "grid", cards: [{ type: "custom:glass-popup", hash: "#security", width: "340px", scrim: "none", icon: "mdi:cctv", name: "Security", cards: [{ type: "custom:glass-panel", glass: "none", layout: "column", gap: 14, padding: 0, cards: [{ type: "custom:glass-popup-header", name: "Security", icon: "mdi:cctv", view_layout: { height: "auto" } }, { type: "custom:glass-popup-header", close: !1, view_layout: { height: "auto" }, cards: [{ type: "custom:glass-security", entity: "alarm_control_panel.home_alarm", layout: "header", modes: ["home", "away", "night"], align: "stretch" }] }, { type: "custom:glass-panel", bar: !0, layout: "column", justify: "start", gap: 10, padding: 12, view_layout: { height: "auto" }, cards: [{ type: "custom:glass-popup-header", close: !1, view_layout: { height: "auto" }, buttons: [{ name: "Entrance", icon: "mdi:door", tap_action: { action: "perform-action", perform_action: "script.multi_tap_action", data: { actions: [{ service: "input_boolean.turn_off", entity_id: "input_boolean.switch_security_camera_2" }, { service: "input_boolean.turn_on", entity_id: "input_boolean.switch_security_camera_1" }] } }, active: { entity: "input_boolean.switch_security_camera_1", state: "on" } }, { name: "Garden", icon: "mdi:tree-outline", tap_action: { action: "perform-action", perform_action: "script.multi_tap_action", data: { actions: [{ service: "input_boolean.turn_off", entity_id: "input_boolean.switch_security_camera_1" }, { service: "input_boolean.turn_on", entity_id: "input_boolean.switch_security_camera_2" }] } }, active: { entity: "input_boolean.switch_security_camera_2", state: "on" } }] }, { type: "custom:glass-camera", layout: "stacked", list_glass: "dark-liquid", cameras: [{ camera: "camera.front_door", name: "Entrance", icon: "mdi:door", active: { entity: "input_boolean.switch_security_camera_1", state: "on" }, items: [{ entity: "switch.front_door_light", name: "Light", icon: "mdi:lightbulb-outline", text: "Off", rules: [{ state: "on", text: "On", icon_color: "accent" }] }, { entity: "select.front_door_nightvision", name: "Night vision", icon: "mdi:weather-night", rules: [{ state_not: "Off", icon_color: "accent" }], dropdown: !0, option_names: { Off: "Off", "B&W Night Vision": "Black and white", "Color Night Vision": "Colour" } }], frigate_camera: "frontdoor" }, { camera: "camera.garden", name: "Garden", icon: "mdi:tree-outline", active: { entity: "input_boolean.switch_security_camera_2", state: "on" }, items: [{ entity: "switch.garden_light", name: "Light", icon: "mdi:lightbulb-outline", text: "Off", rules: [{ state: "on", text: "On", icon_color: "accent" }] }, { entity: "select.garden_nightvision", name: "Night vision", icon: "mdi:weather-night", rules: [{ state_not: "Off", icon_color: "accent" }], dropdown: !0, option_names: { Off: "Off", "B&W Night Vision": "Black and white", "Color Night Vision": "Colour" } }], frigate_camera: "garden" }], alert_color: "accent", event_color: "accent" }] }] }], header: !1, background_opacity: 0, background_blur: 50, fit: "dashboard" }] }, { type: "grid", cards: [{ type: "custom:glass-popup", hash: "#alarm-keypad", name: "Code", icon: "mdi:dialpad", header: !1, cards: [{ type: "custom:glass-security", entity: "alarm_control_panel.home_alarm", layout: "keypad", glass: "home", height: "100%" }], background_opacity: 0, background_blur: 60, fit: "screen" }] }, { type: "grid", cards: [{ type: "custom:glass-popup", hash: "#alarm", name: "Alarm ringing", icon: "mdi:alarm-bell", header: !1, close_outside: !1, cards: [{ type: "custom:glass-alarm-ring", display: "card", height: "100%" }], background_opacity: 0, background_blur: 90, fit: "screen" }] }] }] }, Qr = "glass-demo-popups", Oi = [
  "Camera – the live picture and Frigate's recordings, zoom and swipe: in the Security pop-up",
  "Alarms – your alarm clocks with their days, speakers and sound: in the new More pop-up",
  "Alarm ringing – Snooze and slide to stop over the whole dashboard, by day and at night: ring one from the More pop-up",
  "Security – the alarm's modes, the countdown and a keypad: in the Security and More pop-ups",
  "Full calendar – your calendars in full on a photo of the month: add events, move them with a finger and change them. Try it in the More pop-up",
  "Media player – the speakers with the cover's colours under liquid glass, grouping, and YouTube Music's library with a search: in the new Music pop-up of the dock",
  "More pop-up – each part folds away under its header, with a line on what it's for; and the media player as a screensaver: open it from the More pop-up",
  "Pop-ups without Bubble Card – the demo's pop-ups are glass pop-ups now, so the whole demo works with Glass Cards alone",
  "The same home by room – a second demo: a dock at the side opens the pop-ups, the dock at the bottom picks the room. Pick By room under Demo dashboard",
  "Devices – every device of the rooms demo by category and room, in a pop-up of its own; drag across a small lamp's tile to set its brightness",
  "Rooms on a phone – the rooms demo laid out for a phone: the rooms at the top, the pop-ups at the bottom, sidebars over the whole screen"
];
async function ke(i) {
  const [e, t] = await Promise.all([
    i.callWS({ type: "lovelace/dashboards/list" }).catch(() => []),
    i.callWS({ type: "lovelace/info" }).catch(() => ({ mode: "storage" }))
  ]);
  return [
    { url: null, title: "Overview", mode: t?.mode === "yaml" ? "yaml" : "storage" },
    ...e.map((o) => ({ url: String(o.url_path), title: String(o.title ?? o.url_path), mode: o.mode === "yaml" ? "yaml" : "storage" }))
  ];
}
async function Se(i, e) {
  try {
    return await i.callWS({ type: "lovelace/config", url_path: e, force: !0 });
  } catch (t) {
    if (t?.code === "config_not_found") return { views: [] };
    throw t;
  }
}
function je(i, e, t) {
  return i.callWS({ type: "lovelace/config/save", url_path: e, config: t });
}
const J = {
  classic: { kind: "classic", ...Uo.classic, title: "Glass demo", dash: Yr, popups: Jr, version: Fo.classic },
  rooms: { kind: "rooms", ...Uo.rooms, title: "Glass demo – rooms", dash: Xr, popups: Zr, version: Fo.rooms }
}, el = J.classic.url;
J.classic.latest;
J.classic.version;
function fe(i) {
  return Object.values(J).find((e) => e.url === i || e.latest === i);
}
const Me = (i) => {
  const e = fe(i);
  return e ? i === e.latest ? `${e.title} – newest` : e.title : i;
};
function Ht(i, e, t) {
  return i === e ? t : Array.isArray(i) ? i.map((o) => Ht(o, e, t)) : i && typeof i == "object" ? Object.fromEntries(Object.entries(i).map(([o, a]) => [o, Ht(a, e, t)])) : i;
}
const Ti = (i, e) => ({ ...i, glass_demo: { v: e.version, k: e.kind, sum: Eo(i), news: Oi.length } });
async function Oe(i) {
  return i.callWS({ type: "lovelace/dashboards/list" });
}
async function bt(i, e, t, o = Me(t), a = !0) {
  const s = await Oe(i), n = Ee(t), r = { ...Ht(structuredClone(e.dash), Qr, n), title: o }, l = { ...structuredClone(e.popups), title: `${o} – pop-ups` };
  for (const [d, p, m] of [
    [n, l, !1],
    [t, r, !0]
  ]) {
    if (s.some((h) => h.url_path === d)) {
      const h = await Se(i, d).catch(() => {
      });
      h?.views?.length && await Tt(d, h);
    } else
      await i.callWS({ type: "lovelace/dashboards/create", url_path: d, title: m ? o : `${o} – pop-ups`, icon: m ? e.kind === "rooms" ? "mdi:view-dashboard-variant-outline" : "mdi:creation-outline" : "mdi:window-restore", show_in_sidebar: m && a, require_admin: !1, mode: "storage" });
    await je(i, d, Ti(p, e));
  }
}
async function jt(i, e = "classic", t = !0) {
  const o = J[e], a = await Oe(i);
  if (a.some((s) => s.url_path === o.url)) {
    const s = Ee(o.url);
    return a.some((n) => n.url_path === s) || (await i.callWS({ type: "lovelace/dashboards/create", url_path: s, title: `${o.title} – pop-ups`, icon: "mdi:window-restore", show_in_sidebar: !1, require_admin: !1, mode: "storage" }), await je(i, s, Ti({ ...structuredClone(o.popups), title: `${o.title} – pop-ups` }, o))), o.url;
  }
  return await bt(i, o, o.url, o.title, t), o.url;
}
const Pi = "glass-rooms-demo";
async function qo(i) {
  return (await i.callWS({ type: "frontend/get_user_data", key: Pi }).catch(() => {
  }))?.value ?? {};
}
async function Ho(i, e) {
  await i.callWS({ type: "frontend/set_user_data", key: Pi, value: { ...await qo(i), ...e } }).catch(() => {
  });
}
async function tl(i, e = "rooms") {
  const t = J[e === "rooms" ? "classic" : "rooms"], o = (await Oe(i)).some((s) => s.url_path === t.url), a = await jt(i, e);
  return o || await jt(i, t.kind, !1), await Ho(i, { added: !0 }), { url: a, also: o ? void 0 : t };
}
async function ol(i) {
  const e = await Oe(i);
  if (!e.some((o) => o.url_path === J.classic.url) || (await qo(i)).added) return !1;
  const t = e.some((o) => o.url_path === J.rooms.url);
  return t || await jt(i, "rooms", !1), await Ho(i, { added: !0 }), !t;
}
async function al(i) {
  return (await Oe(i)).some((t) => t.url_path === J.classic.url || t.url_path === J.rooms.url) ? !1 : (await qo(i)).later !== J.rooms.version;
}
const il = (i) => Ho(i, { later: J.rooms.version });
async function sl(i, e) {
  const t = (await Oe(i)).find((o) => o.url_path === e);
  t && await i.callWS({ type: "lovelace/dashboards/update", dashboard_id: t.id, show_in_sidebar: !0 });
}
async function nl(i, e) {
  const t = fe(e);
  if (!t) return;
  const o = await Os(i, t.kind, e);
  return o && { url: e, outdated: o.outdated, changed: o.changed, news: Oi.slice(o.news) };
}
async function rl(i, e) {
  const t = await Oe(i).catch(() => []), o = { updated: [], outdated: [] };
  for (const a of Object.values(J)) {
    const s = t.some((n) => n.url_path === a.latest);
    for (const n of [a.url, a.latest]) {
      if (!t.some((l) => l.url_path === n)) continue;
      const r = await nl(i, n).catch(() => {
      });
      r?.outdated && (r.changed ? (n !== a.url || !s) && o.outdated.push(r) : n !== e && (await bt(i, a, n), o.updated.push(n)));
    }
  }
  return o;
}
async function ll(i, e = el) {
  const t = fe(e) ?? J.classic;
  return await bt(i, t, t.latest), t.latest;
}
async function cl(i, e) {
  return await bt(i, fe(e) ?? J.classic, e), e;
}
async function dl(i, e) {
  const t = fe(e) ?? J.classic, o = await Oe(i);
  let a = 1;
  for (; o.some((p) => p.url_path === `${t.url}-mine-${a}`); ) a++;
  const s = `${t.url}-mine-${a}`, n = `${t.title} – mine${a > 1 ? ` ${a}` : ""}`, [r, l] = await Promise.all([Se(i, e), Se(i, Ee(e)).catch(() => {
  })]), d = (p) => {
    const { glass_demo: m, ...h } = p;
    return h;
  };
  return l?.views?.length && (await i.callWS({ type: "lovelace/dashboards/create", url_path: Ee(s), title: `${n} – pop-ups`, icon: "mdi:window-restore", show_in_sidebar: !1, require_admin: !1, mode: "storage" }), await je(i, Ee(s), { ...d(l), title: `${n} – pop-ups` })), await i.callWS({ type: "lovelace/dashboards/create", url_path: s, title: n, icon: "mdi:creation-outline", show_in_sidebar: !0, require_admin: !1, mode: "storage" }), await je(i, s, { ...Ht(d(r), Ee(e), Ee(s)), title: n }), await bt(i, t, e), { url: s, title: n };
}
async function pl(i, e) {
  const t = await Oe(i);
  for (const o of [e, Ee(e)]) {
    const a = t.find((s) => s.url_path === o);
    a && await i.callWS({ type: "lovelace/dashboards/delete", dashboard_id: a.id });
  }
}
function xt(i) {
  const e = [], t = (o, a, s) => {
    if (!(!o || typeof o != "object")) {
      if (o.type === "custom:glass-dashboard") {
        e.push({ path: a, label: s });
        return;
      }
      Array.isArray(o.cards) && o.cards.forEach((n, r) => t(n, [...a, "cards", r], s)), o.card && t(o.card, [...a, "card"], s);
    }
  };
  return (i.views ?? []).forEach((o, a) => {
    const s = String(o.title ?? o.path ?? `${a + 1}`);
    (o.cards ?? []).forEach((n, r) => t(n, ["views", a, "cards", r], s)), (o.sections ?? []).forEach((n, r) => (n.cards ?? []).forEach((l, d) => t(l, ["views", a, "sections", r, "cards", d], s)));
  }), e;
}
function Pa(i, e, t) {
  const o = structuredClone(i);
  let a = o;
  for (const s of e.slice(0, -1)) a = a[s] ??= {};
  return a[e[e.length - 1]] = t, o;
}
const ml = 5;
function Jt() {
  return new Promise((i, e) => {
    const t = indexedDB.open("glass-studio", 1);
    t.onupgradeneeded = () => t.result.createObjectStore("backups", { keyPath: "id", autoIncrement: !0 }).createIndex("url", "url"), t.onsuccess = () => i(t.result), t.onerror = () => e(t.error);
  });
}
const hl = (i, e) => i.over === void 0 ? void 0 : i.over === Eo(e);
async function Li(i) {
  const e = await Jt();
  return new Promise((t, o) => {
    const a = e.transaction("backups").objectStore("backups").index("url").getAll(i ?? "");
    a.onsuccess = () => t(a.result.sort((s, n) => n.time - s.time)), a.onerror = () => o(a.error);
  });
}
async function Tt(i, e, t) {
  try {
    const o = await Li(i), s = (await Jt()).transaction("backups", "readwrite").objectStore("backups");
    s.add({ url: i ?? "", time: Date.now(), config: e, ...t ? { over: Eo(t) } : {} });
    for (const n of o.slice(ml - 1)) s.delete(n.id);
  } catch (o) {
    console.warn("glass-studio: backup", o);
  }
}
async function ul(i) {
  try {
    return (await Li(i))[0];
  } catch {
    return;
  }
}
async function _l(i) {
  try {
    const e = await i.callWS({ type: "lovelace/dashboards/list" });
    if (!Array.isArray(e)) return;
    const t = /* @__PURE__ */ new Set(["", "lovelace", ...e.map((n) => String(n.url_path))]), a = (await Jt()).transaction("backups", "readwrite").objectStore("backups"), s = a.getAll();
    s.onsuccess = () => {
      for (const n of s.result) !t.has(n.url) && Date.now() - n.time > 720 * 3600 * 1e3 && a.delete(n.id);
    };
  } catch {
  }
}
async function gl(i) {
  (await Jt()).transaction("backups", "readwrite").objectStore("backups").delete(i);
}
const pt = "glass-home", tt = [
  { name: "Living room", re: /living|lounge|obyv|wohn/i, icon: "mdi:sofa", image: "photo-1631679706909-1844bbd07221", position: "center 92%" },
  { name: "Office", re: /office|study|pracov|b[uü]ro|arbeit/i, icon: "mdi:desk", image: "photo-1606223226350-4cf4cd93a221", position: "center 55%" },
  // i18n-ok
  { name: "Kitchen", re: /kitchen|kuchy|(?<!wasch)k[uü]che/i, icon: "mdi:silverware-fork-knife", image: "photo-1723470917889-31b8a36056f9", position: "center 60%" },
  // i18n-ok
  { name: "Kids' room", re: /kid|child|nursery|d[eě]t|kinder/i, icon: "mdi:teddy-bear", image: "photo-1721395288477-b546804ce392" },
  // i18n-ok
  { name: "Bedroom", re: /bed|lo[zž]nic|schlaf/i, icon: "mdi:bed-king-outline", image: "photo-1766431066492-9bec8410a57b", position: "center 85%" },
  // i18n-ok
  { name: "Bathroom", re: /bath|koupel|\bbad/i, icon: "mdi:shower", image: "photo-1688786219616-598ed96aa19d", position: "center 100%" },
  { name: "Toilet", re: /toilet|wc|z[aá]chod/i, icon: "mdi:toilet", image: "photo-1737233536991-8ee3f92b7781", position: "35% 80%" },
  // i18n-ok
  { name: "Hallway", re: /hall|entr|corridor|chodb|p[rř]eds|flur|diele|eingang/i, icon: "mdi:coat-rack", image: "photo-1689263132088-c9d2233ca5b1" },
  // i18n-ok
  { name: "Laundry", re: /laundry|utility|pr[aá]delna|wasch/i, icon: "mdi:washing-machine" },
  // i18n-ok
  { name: "Garage", re: /garage|gar[aá][zž]/i, icon: "mdi:garage" },
  // i18n-ok
  { name: "Garden", re: /garden|yard|terrace|zahrad|terasa|garten|terrasse/i, icon: "mdi:flower-outline" }
], bl = (i) => `https://images.unsplash.com/${i}?w=1100&q=80&auto=format&fit=crop`, Di = ["unavailable", "unknown"];
function yl(i) {
  const e = /* @__PURE__ */ new Map();
  for (const t of Object.values(i.entities ?? {})) {
    if (t.hidden || t.entity_category || !i.states[t.entity_id]) continue;
    const o = t.area_id ?? (t.device_id ? i.devices?.[t.device_id]?.area_id : void 0);
    o && e.set(o, [...e.get(o) ?? [], t.entity_id]);
  }
  return e;
}
const _e = (i) => i.split(".")[0], Ze = (i, e) => i.states[e]?.attributes.device_class;
function Ei(i, e, t) {
  const o = t.filter((m) => _e(m) === "light"), a = t.filter((m) => _e(m) === "cover" && Ze(i, m) !== "garage" && Ze(i, m) !== "gate"), s = t.filter((m) => _e(m) === "climate"), n = t.filter((m) => _e(m) === "media_player" && !i.states[m].attributes.entity_id), r = t.find((m) => _e(m) === "sensor" && Ze(i, m) === "temperature" && !Di.includes(i.states[m].state)) ?? s.find((m) => i.states[m].attributes.current_temperature !== void 0);
  if (!o.length && !a.length && !s.length && !n.length && !r) return;
  const l = [
    // a light group first: the button then counts its members
    ...o.sort((m, h) => +!!i.states[h].attributes.entity_id - +!!i.states[m].attributes.entity_id).slice(0, 2).map((m) => ({ entity: m, icon: "mdi:lightbulb-outline" })),
    ...a.slice(0, 1).map((m) => ({ entity: m, icon: "mdi:blinds-horizontal", active_states: ["closed"], state_icons: { closed: "mdi:blinds-horizontal-closed" } })),
    ...s.slice(0, 1).map((m) => ({ entity: m, icon: "mdi:radiator", active_states: ["heat", "cool", "heat_cool", "auto"] })),
    ...n.slice(0, 1).map((m) => ({ entity: m, icon: Ze(i, m) === "tv" ? "mdi:television" : "mdi:speaker", active: { state_not: ["off", "standby", "idle", "unavailable", "unknown"] } }))
  ], d = tt.find((m) => m.re.test(e.name) || ne(m.name) === e.name), p = e.picture || (d?.image ? bl(d.image) : void 0);
  return {
    type: "custom:glass-room-card",
    name: e.name,
    icon: e.icon || d?.icon || "mdi:home-outline",
    entities: l,
    ...p ? { layout: "image-full", image: p, image_color: "active", ...d?.position && !e.picture ? { image_position: d.position } : {} } : {},
    show_name: !0,
    ...r ? { info: [_e(r) === "climate" ? { entity: r, attribute: "current_temperature", precision: 1, unit: "°" } : { entity: r, precision: 1 }] } : {},
    max_entities: 2,
    bar: "split",
    ...o.length ? { image_entities: o.slice(0, 2) } : {}
  };
}
function fl(i) {
  const e = Object.keys(i.states).filter((r) => {
    const l = i.entities?.[r];
    if (l?.hidden || l?.entity_category || Di.includes(i.states[r].state)) return !1;
    const d = _e(r);
    return d === "light" || d === "climate" || d === "media_player" || d === "cover" && !["garage", "gate"].includes(Ze(i, r) ?? "") || d === "sensor" && Ze(i, r) === "temperature";
  }), t = (r) => `${r.split(".")[1].replace(/_/g, " ")} ${i.states[r].attributes.friendly_name ?? ""}`, o = /* @__PURE__ */ new Map(), a = [];
  for (const r of e) {
    const l = tt.find((d) => d.re.test(t(r)));
    l ? o.set(l, [...o.get(l) ?? [], r]) : a.push(r);
  }
  const s = tt.slice(0, 5), n = (r) => a.filter((l) => _e(l) === r);
  for (const r of ["light", "cover", "climate", "media_player"])
    n(r).forEach((l, d) => {
      const p = s[d % s.length];
      o.set(p, [...o.get(p) ?? [], l]);
    });
  return tt.filter((r) => o.has(r)).map((r) => Ei(i, { name: ne(r.name) }, o.get(r))).filter((r) => !!r);
}
function wl(i) {
  return {
    type: "custom:glass-popup",
    hash: "#weather",
    width: "1080px",
    background_blur: 90,
    background_opacity: 0,
    auto_close: 60,
    icon: "mdi:weather-partly-cloudy",
    name: ne("Weather"),
    scrim: "none",
    header: !1,
    cards: [
      { type: "custom:glass-popup-header", name: ne("Weather"), icon: "mdi:weather-partly-cloudy" },
      {
        type: "custom:glass-panel",
        glass: "none",
        layout: "row",
        gap: 16,
        padding: 0,
        align: "stretch",
        height: "624px",
        responsive: { mobile: { layout: "column", height: "auto" } },
        cards: [
          {
            type: "custom:glass-panel",
            role: "sidebar",
            view_layout: { grow: 0, shrink: 0, basis: "max(340px, calc((100% - 22px) * 0.36 / 1.36))" },
            padding: 22,
            cards: [
              {
                type: "custom:glass-clock-weather",
                weather: i,
                show_clock: !1,
                show_date: !1,
                show_condition: !0,
                daily_forecast: 5,
                hourly_forecast: 5,
                details: ["humidity", "pressure", "wind", "apparent_temperature", "cloud_coverage", "precipitation", "sunrise", "sunset"],
                details_columns: 2,
                tap_action: { action: "none" },
                dividers: !0
              }
            ]
          },
          { type: "custom:glass-radar", zoom: 7, frames: 7, height: "fill", style: "rain", styles: ["rain", "clouds"], forecast: 3, view_layout: { grow: 1, basis: "0px" } }
        ]
      }
    ]
  };
}
function vl(i) {
  const e = Object.keys(i.states), t = e.find((y) => _e(y) === "weather"), o = e.filter((y) => _e(y) === "person").map((y) => ({ entity: y })), a = e.filter((y) => _e(y) === "calendar").slice(0, 4).map((y) => ({ entity: y })), s = yl(i);
  let n = Object.values(i.areas ?? {}).map((y) => Ei(i, y, s.get(y.area_id) ?? [])).filter((y) => !!y);
  n.length || (n = fl(i));
  const r = n.findIndex((y) => tt[0].re.test(y.name) || y.name === ne(tt[0].name)), l = r >= 0 ? r : n.reduce((y, w, v) => w.entities.length > (n[y]?.entities.length ?? -1) ? v : y, -1), d = n.map((y, w) => w === l && n.length > 2 ? { ...y, view_layout: { span: 2 } } : y), p = [
    {
      type: "custom:glass-panel",
      layout: "row",
      align: "start",
      gap: 8,
      padding: 0,
      glass: "none",
      view_layout: { height: "auto", grow: 0 },
      cards: [
        { type: "custom:glass-date-header", align: "start", styles: { date_size: "15px", date_line_size: "13px" }, view_layout: { grow: 1 } },
        ...o.length ? [{ type: "custom:glass-people", people: o, size: 30, view_layout: { shrink: 0 } }] : []
      ]
    },
    t ? { type: "custom:glass-clock-weather", weather: t, forecast_type: "hourly", forecast_rows: 5, show_weather: !1, clock_align: "center" } : { type: "custom:glass-clock-weather", show_weather: !1, clock_align: "center" },
    ...t ? [
      {
        type: "custom:glass-clock-weather",
        weather: t,
        show_clock: !1,
        hourly_forecast: 5,
        rain_nowcast: !0,
        daily_forecast: 0,
        show_condition: !0,
        dividers: !0,
        now_style: "line",
        icon_style: "mdi",
        forecast_style: "columns",
        rain_bars: !1,
        now_align: "center",
        icons: { weather: { color: "rgba(255,255,255,0.92)" } },
        tap_action: { action: "navigate", navigation_path: "#weather" }
      }
    ] : [],
    ...a.length ? [{ type: "custom:glass-divider" }, { type: "custom:glass-calendar", days: 14, max_events: 6, calendars: a, hide_empty: !0, fit: !0 }] : []
  ], m = {
    type: "custom:glass-panel",
    glass: "none",
    layout: "row",
    align: "center",
    gap: 10,
    padding: 0,
    cards: [
      t ? { type: "custom:glass-clock-weather", variant: "compact", weather: t, glass: "none", view_layout: { grow: 1 }, tap_action: { action: "navigate", navigation_path: "#weather" } } : { type: "custom:glass-date-header", align: "start", view_layout: { grow: 1 } },
      ...o.length ? [{ type: "custom:glass-people", people: o, size: 34, gap: 6, view_layout: { shrink: 0 } }] : []
    ]
  }, h = t ? [wl(t)] : [], u = h.length ? [{ type: "custom:glass-dock", items: [{ icon: "mdi:weather-partly-cloudy", link: "#weather" }], indicator: "dot", bare: !0, fade: !0 }] : [], g = { type: "markdown", content: ne("No lights, blinds or thermostats found yet. Add some to Home Assistant, then add this dashboard again in Dashboard Studio.") };
  return {
    title: "Glass",
    views: [
      {
        title: ne("Home"),
        path: "home",
        type: "panel",
        cards: [
          {
            type: "custom:glass-dashboard",
            preset: "sidebar",
            left_width: "minmax(340px, 0.36fr)",
            left: [{ type: "custom:glass-panel", padding: "26px 28px", gap: 22, justify: "start", cards: p, visible_on: ["tablet", "desktop"] }],
            main: [
              {
                type: "custom:glass-panel",
                layout: "column",
                gap: 14,
                padding: 20,
                cards: [
                  n.length ? { type: "custom:glass-panel", layout: "grid", columns: 3, gap: 14, padding: 0, glass: "none", view_layout: { grow: 1, basis: "0" }, responsive: { mobile: { columns: 2, gap: 8 } }, cards: d } : g
                ]
              }
            ],
            breakpoints: { mobile: 700, desktop: 1500 },
            responsive: {
              mobile: {
                gap: 12,
                padding: "10px 12px 12px",
                left: null,
                main: [
                  {
                    type: "custom:glass-panel",
                    glass: "none",
                    gap: 12,
                    padding: 0,
                    cards: [
                      m,
                      { type: "custom:glass-divider", name: ne("Rooms"), line: !1 },
                      n.length ? { type: "custom:glass-panel", glass: "none", layout: "row", scroll: !0, item_width: "max(150px, calc((100vw - 48px) / 2.25))", height: "clamp(200px, 34dvh, 320px)", gap: 12, padding: 0, cards: n } : g
                    ]
                  }
                ],
                ...u.length ? { overlay: [...h, { ...u[0], scroll: !0 }] } : {}
              }
            },
            ...u.length ? { overlay: [...h, ...u] } : {},
            appearance: "sun",
            time_tint: !1,
            look: "apple-home",
            ...structuredClone(Ga),
            liquid: { rim_width: 1.25 },
            styles: {
              room_button_size: "46px",
              corner_shape: "round",
              liquid_squircle: 0,
              radius: "32px",
              room_strip_radius: "999px",
              liquid_edge_intensity: 0.09,
              liquid_edge_distance: 0.08,
              liquid_specular: 0.55,
              liquid_rim_light: 0.6,
              liquid_tint: 0.2
            }
          }
        ]
      }
    ]
  };
}
async function kl(i) {
  if ((await i.callWS({ type: "lovelace/dashboards/list" })).some((o) => o.url_path === pt)) return pt;
  const t = vl(i);
  return await i.callWS({ type: "lovelace/dashboards/create", url_path: pt, title: "Glass", icon: "mdi:home-variant-outline", show_in_sidebar: !0, require_admin: !1, mode: "storage" }), await je(i, pt, t), pt;
}
const Ye = (i) => !!i && typeof i == "object" && !Array.isArray(i), ot = (i) => JSON.stringify(i, (e, t) => Ye(t) ? Object.fromEntries(Object.entries(t).sort(([o], [a]) => o < a ? -1 : 1)) : t) ?? "", oe = (i, e) => i === e || ot(i) === ot(e), xl = (i) => {
  const e = ["hash", "path", "id"].filter((t) => typeof i[t] == "string" && i[t]);
  return ["type", ...e.length ? e : ["entity", "name", "title"]].map((t) => `${t}=${ot(i[t])}`).join();
};
function La(i, e) {
  const t = Array.from({ length: i.length + 1 }, () => new Array(e.length + 1).fill(0));
  for (let a = i.length - 1; a >= 0; a--) for (let s = e.length - 1; s >= 0; s--) t[a][s] = i[a] === e[s] ? t[a + 1][s + 1] + 1 : Math.max(t[a + 1][s], t[a][s + 1]);
  const o = /* @__PURE__ */ new Map();
  for (let a = 0, s = 0; a < i.length && s < e.length; )
    i[a] === e[s] ? o.set(a++, s++) : t[a + 1][s] >= t[a][s + 1] ? a++ : s++;
  return o;
}
function io(i, e, t) {
  const o = [], a = (h, u) => (o.includes(h) || o.push(h), u), s = (h, u, g, y) => {
    if (oe(u, g) || oe(g, h)) return u;
    if (oe(u, h)) return g;
    if (Ye(h) && Ye(u) && Ye(g)) {
      if (h.type !== u.type || h.type !== g.type) return a(y, u);
      const w = typeof u.type == "string" || Array.isArray(u.cards) ? u : y, v = {};
      for (const x of /* @__PURE__ */ new Set([...Object.keys(u), ...Object.keys(g)])) {
        const S = s(h[x], u[x], g[x], w);
        S !== void 0 && (v[x] = S);
      }
      return v;
    }
    return Array.isArray(h) && Array.isArray(u) && Array.isArray(g) && [...h, ...u, ...g].every(Ye) ? n(h, u, g, y) : a(y, u);
  }, n = (h, u, g, y) => {
    const w = h.map(ot), v = La(w, u.map(ot)), x = La(w, g.map(ot)), S = [];
    let [E, B, T] = [0, 0, 0];
    for (let P = 0; P <= h.length; P++) {
      const D = P === h.length;
      if (!D && !(v.has(P) && x.has(P))) continue;
      const C = D ? u.length : v.get(P), L = D ? g.length : x.get(P);
      S.push(...r(h.slice(E, P), u.slice(B, C), g.slice(T, L), y)), D || S.push(u[C]), [E, B, T] = [P + 1, C + 1, L + 1];
    }
    return S;
  }, r = (h, u, g, y) => {
    if (oe(u, g) || oe(g, h)) return u;
    if (oe(u, h)) return g;
    const [w, v, x] = [h, u, g].map((T) => T.map(xl));
    if (!h.length && !v.some((T) => x.includes(T))) return [...g, ...u];
    const S = [w, v, x].every((T) => new Set(T).size === T.length), E = oe(v, w) ? { ids: x, from: g } : oe(x, w) || oe(v, x) ? { ids: v, from: u } : void 0;
    if (S && E) {
      const T = E.from === u ? { ids: x, l: g } : { ids: v, l: u };
      return w.some((D, C) => !E.ids.includes(D) && !oe(T.l[T.ids.indexOf(D)], h[C])) ? a(y, u) : E.ids.map((D, C) => {
        const [L, N, M] = [w, v, x].map((q) => q.indexOf(D));
        return L < 0 ? E.from[C] : s(h[L], u[N], g[M], y);
      });
    }
    const B = (T) => T.some((P, D) => h.some((C, L) => D !== L && oe(P, C)));
    return h.length === u.length && h.length === g.length && !B(u) && !B(g) && h.every((T, P) => oe(u[P], T) || oe(g[P], T) || w[P] === v[P] && w[P] === x[P]) ? h.map((T, P) => s(T, u[P], g[P], y)) : a(y, u);
  }, l = (h) => JSON.parse(JSON.stringify(h)), [d, p, m] = [l(i), l(e), l(t)];
  return { value: s(d, p, m, Ye(p) ? p : {}), conflicts: o };
}
const so = "__glass_here", no = ["header", "top", "left", "main", "right"], O = (i, e) => e.reduce((t, o) => t?.[o], i);
function $t(i) {
  const e = i?.visibility, o = (Array.isArray(e) ? e : e ? [e] : []).find((a) => a?.condition === "select" && a.group && a.id !== void 0);
  return o ? { group: String(o.group), id: String(Array.isArray(o.id) ? o.id[0] : o.id) } : void 0;
}
const Da = (i) => Array.isArray(i) ? i.find((e) => e?.type === "custom:glass-tabs" && Array.isArray(e.tabs) && e.tabs.length > 1) : void 0, Pt = (i) => String(i.group ?? "main");
function Ea(i, e, t) {
  const o = Pt(e), a = [i.visibility ?? []].flat().filter((s) => !(s?.condition === "select" && String(s.group) === o));
  return ei(i, t === void 0 ? a : [{ condition: "select", group: o, id: t }, ...a]);
}
const I = (i, e) => i.length === e.length && i.every((t, o) => t === e[o]), le = (i, e) => i.length >= e.length && e.every((t, o) => i[o] === t), Ke = ["programs", "switches", "buttons", "pills", "selects", "numbers", "charts", "meters", "cards", "sidebar_cards", "footer"], $l = {
  left: void 0,
  glass: void 0,
  tint: void 0,
  header: void 0,
  closeButton: void 0,
  headerSticky: void 0,
  width: void 0,
  height: void 0,
  position: void 0,
  inset: void 0,
  radius: void 0,
  phoneMode: void 0,
  scrim: void 0,
  closeOutside: void 0,
  push: void 0,
  autoClose: void 0
}, me = ["cards", "sidebar_cards"], Ve = ["pills", "buttons", "counters"], Sl = { selects: ["selects", "numbers"] }, ro = (i) => i === "numbers" ? "selects" : me.includes(i) ? "cards" : i === "programs" ? "top" : i, lo = (i, e) => (Sl[i] ?? [i]).filter((t) => t === i || (e[t] ?? []).length), Al = { coffee: "Coffee machine", dishwasher: "Dishwasher", washer: "Washer", dryer: "Dryer", vacuum: "Vacuum", mower: "Mower", computer: "Computer", purifier: "Air purifier", speaker: "Speaker" };
let ut = 0;
const xe = (i) => Math.min(ut, Math.max(0, (i.pages?.length ?? 1) - 1)), ge = (i) => i?.type === "custom:glass-popup" && Array.isArray(i.pages) && i.pages.length > 0;
function pe(i) {
  if (ge(i)) {
    const e = xe(i);
    return { at: ["pages", e, "cards"], list: i.pages[e]?.cards ?? [] };
  }
  if (Array.isArray(i?.cards)) return { at: ["cards"], list: i.cards };
}
const St = [
  { name: "Phone – small (iPhone SE)", w: 375, h: 667 },
  { name: "Phone (Galaxy S24)", w: 360, h: 780 },
  { name: "Phone (iPhone 16)", w: 393, h: 852 },
  { name: "Phone (Pixel 8)", w: 412, h: 915 },
  { name: "Phone – large (iPhone 16 Pro Max)", w: 440, h: 956 },
  { name: "Galaxy Tab A8", w: 1280, h: 800 },
  { name: "Nest Hub Max", w: 1280, h: 800 },
  { name: "iPad mini", w: 1133, h: 744 },
  { name: "iPad", w: 1180, h: 820 },
  { name: 'iPad Pro 13"', w: 1376, h: 1032 },
  { name: "Laptop", w: 1440, h: 900 },
  { name: "Computer (Full HD)", w: 1920, h: 1080 }
], mt = (i) => typeof i[i.length - 1] == "number";
function Be(i, e = Y(i)) {
  return i.name && !i.studio_name ? [String(i.name), Q(i) ? e.title : oi(i)] : [e.title, e.sub];
}
const zi = "glass-studio-size", za = "glass-studio-welcome", Cl = "https://glass.argalas.org/docs/studio", Ol = "https://www.youtube.com/playlist?list=PLIpSbG71Ky3o", Ra = "glass-studio-panes", co = "glass-studio-zoom", Ba = "glass-studio-placement", Ri = "glass-studio-dashboard", Ma = [0.25, 0.33, 0.5, 0.67, 0.75, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 2], po = { tree: 280, insp: 420, yaml: 640 }, Na = { tree: 180, insp: 280, yaml: 360 }, at = "This window";
function To() {
  const i = parseFloat(getComputedStyle(document.querySelector("home-assistant") ?? document.documentElement).getPropertyValue("--header-height")) || 56;
  return { w: window.innerWidth, h: window.innerHeight - i };
}
function Lt() {
  let i = {};
  try {
    i = JSON.parse(localStorage.getItem(zi) ?? "{}");
  } catch {
  }
  const e = To();
  for (const t of ["mobile", "tablet"]) i[t]?.name === at && (i[t] = { ...e, name: at });
  return !i.tablet && e.w >= 700 && (i.tablet = { ...e, name: at }), i;
}
const Gt = class Gt extends Lo {
  constructor() {
    super(), this._yamlRev = 0, this.standalone = !1, this._demoChecked = !1, this._srcBase = {}, this._past = [], this._future = [], this._demoRev = 0, this._demoWas = !1, this._json = /* @__PURE__ */ new WeakMap(), this._dragged = !1, this._overStage = !1, this._space = !1, this._panned = !1, this._onSpace = (e) => {
      if (e.code !== "Space" && e.key !== " " || e.composedPath()[0]?.matches?.("input, textarea, select, [contenteditable], ha-code-editor, .cm-content") || !this.isConnected) return;
      const o = this.renderRoot.querySelector("main.stage");
      if (e.type === "keydown") {
        if (!this._overStage && !this._space) return;
        e.preventDefault(), this._space = !0, o?.classList.add("space");
      } else this._space && (e.preventDefault(), this._space = !1, o?.classList.remove("space"));
    }, this._onBlur = () => {
      this._space = !1, this.renderRoot.querySelector("main.stage")?.classList.remove("space");
    }, this._pan = {
      // capture: before the preview picks or moves a card
      capture: !0,
      handleEvent: (e) => {
        const t = e.currentTarget;
        if (e.type === "click") {
          this._panned && (e.stopPropagation(), e.preventDefault(), this._panned = !1);
          return;
        }
        if (e.type === "mousedown") {
          e.button === 1 && e.preventDefault();
          return;
        }
        const o = e;
        if (e.type === "pointerdown") {
          if (o.pointerType === "touch") return;
          const s = t.scrollWidth > t.clientWidth + 1 || t.scrollHeight > t.clientHeight + 1;
          if (!(o.button === 1 || o.button === 0 && (this._space || s && this._emptyAt(e))) || !s) return;
          e.stopPropagation(), e.preventDefault(), this._panning = { id: o.pointerId, x: o.clientX, y: o.clientY, sl: t.scrollLeft, st: t.scrollTop, moved: !1 }, t.setPointerCapture?.(o.pointerId), t.classList.add("panning");
          return;
        }
        const a = this._panning;
        if (!(!a || o.pointerId !== a.id)) {
          if (e.stopPropagation(), e.type === "pointermove") {
            const s = o.clientX - a.x, n = o.clientY - a.y;
            Math.abs(s) + Math.abs(n) > 3 && (a.moved = !0), t.scrollLeft = a.sl - s, t.scrollTop = a.st - n;
            return;
          }
          this._panned = a.moved, this._panning = void 0, t.releasePointerCapture?.(o.pointerId), t.classList.remove("panning");
        }
      }
    }, this._onPreviewClick = (e) => {
      const t = e.composedPath(), o = this._sideOpen;
      if (o && t.some((p) => p.classList?.contains("glass-studio-side")) && !this._sbHits(e).length) {
        if (e.stopPropagation(), e.preventDefault(), e.type !== "click" || this._dragged) return;
        if (this._addAt || this._del) {
          this._addAt = void 0, this._del = void 0;
          return;
        }
        const p = t.find((m) => m.classList?.contains("side-add"));
        if (p) {
          const m = this._box(p.getBoundingClientRect());
          this._addAt = { list: [...o, "pills"], i: -1, x: m.x + m.w / 2, y: m.y + m.h };
          return;
        }
        this._sel = t.some((m) => m.localName === "button" && m.classList?.contains("x")) ? this._sbOwner(o) : [...o, "__sidebar"];
        return;
      }
      if (e.composedPath().some((p) => p.classList?.contains("grid-grip") || p.classList?.contains("flex-grip")) || e.composedPath().some((p) => p.hasAttribute?.("data-studio-live"))) return;
      if (!this._lock || Wa(e.composedPath())) {
        if (e.type === "click" && !this._dragged) {
          const p = this._cards(e)[0];
          p && (this._sel = p.path);
        }
        return;
      }
      const s = Go(e.composedPath());
      if (s && e.type !== "click" && e.type !== "contextmenu" || (e.stopPropagation(), e.preventDefault(), s?.hasAttribute("data-dragged"))) return;
      if (e.type === "pointerdown") {
        const p = e;
        if (p.button !== 0) return;
        const m = this._cards(e)[0];
        if (!m) return;
        const h = this._rect(m.el);
        this._press = { path: m.path, x: p.clientX, y: p.clientY, w: h.width, h: h.height, dx: p.clientX - h.left, dy: p.clientY - h.top }, this._dragged = !1;
        return;
      }
      if (e.type === "pointerup") {
        this._dragged && this._press && this._target && this._dropAt(this._press.path, this._target), this._autoScroll(void 0), this._press = void 0, this._pdrag = void 0, this._target = void 0;
        return;
      }
      if (e.type !== "click" || this._dragged) return;
      if (this._addAt || this._del) {
        this._addAt = void 0, this._del = void 0;
        return;
      }
      if (e.composedPath().some((p) => p.localName === "glass-dock" && p._loan)) {
        if (this._dockNav(e), this._popAt) {
          const p = O(this._config, this._popAt), m = p?.type === "custom:glass-popup" ? -1 : (p?.cards ?? []).findIndex((g) => g.type === "custom:glass-popup"), h = m < 0 ? this._popAt : [...this._popAt, "cards", m], u = O(this._config, h);
          this._keepPop = !0, this._sel = h, u?.type === "custom:glass-popup" && da("glass-popup", ["pages", "dots"].includes(Dt(u).kind) ? ["bottom_menu", "pages"] : ["bottom_menu"]);
        }
        return;
      }
      const r = t.find((p) => p.lentBy)?.lentBy;
      if (r && ie.has(r)) {
        const p = this._find(ie.get(r), r);
        if (p) {
          this._sel = p;
          return;
        }
      }
      const l = this._cards(e)[0], d = e;
      if (l && (this._marking || d.metaKey || d.ctrlKey || d.shiftKey) && mt(l.path) && !this._sbCardOf(l.path)) {
        d.shiftKey ? this._markTo(l.path) : this._mark(l.path);
        return;
      }
      l ? this._sel = l.path : this._popAt && e.composedPath().some((p) => p.classList?.contains("glass-studio-pop")) && (this._sel = this._popAt), this._dockNav(e);
    }, this._onPreviewMove = (e) => {
      const t = this._press;
      if (t && e.buttons & 1 && (this._dragged || Math.hypot(e.clientX - t.x, e.clientY - t.y) > 6)) {
        this._dragged = !0, this._hover = void 0;
        const n = this._box(new DOMRect(e.clientX - t.dx, e.clientY - t.dy, t.w, t.h));
        this._pdrag = n, this._target = this._targetAt(e), this._autoScroll(e);
        return;
      }
      t && !(e.buttons & 1) && (this._press = void 0);
      const o = this._hover;
      if (o && o.h < 56 && this._hoverPath) {
        const n = this._box(new DOMRect(e.clientX, e.clientY, 0, 0));
        if (n.x >= Math.min(o.x, o.x + o.w - 80) && n.x <= o.x + o.w + 4 && n.y >= this._toolsTop(o) - 4 && n.y <= o.y + 2) return;
      }
      const a = this._cards(e)[0];
      this._hover = a ? this._box(this._rect(a.el)) : void 0, this._hoverPath = a?.path;
      const s = e.composedPath();
      this._gapEvent = { clientX: e.clientX, clientY: e.clientY, composedPath: () => s }, !this._addAt && !this._gapRaf && (this._gapRaf = requestAnimationFrame(() => {
        this._gapRaf = 0;
        const n = this._gapEvent && this._gapAt(this._gapEvent);
        n ? (!this._plus || !I(n.list, this._plus.list) || n.i !== this._plus.i || Math.abs(n.x - this._plus.x) > 1 || Math.abs(n.y - this._plus.y) > 1) && (this._plus = n) : this._plus = void 0;
      }));
    }, this._gapRaf = 0, this._settle = [], this._foldKeys = /* @__PURE__ */ new Set(), this._tclick = !1, this._onWinMove = (e) => {
      const t = this._wpress;
      if (t && e.buttons & 1 && (this._wdrag || Math.hypot(e.clientX - t.x, e.clientY - t.y) > 5)) {
        if (!this._wdrag) {
          this._wdrag = { path: t.path, label: t.label };
          const n = t.el.cloneNode(!0);
          n.classList.remove("on", "dragging"), n.classList.add("wclone"), n.style.width = `${t.w}px`, n.style.height = `${t.h}px`;
          const r = t.el.querySelectorAll("ha-icon");
          n.querySelectorAll("ha-icon").forEach((l, d) => l.icon = r[d]?.icon), t.el.parentElement?.appendChild(n), this._wclone = n;
        }
        this._dragged = !0, this._target = this._wireTarget(e), this._wclone && (this._wclone.style.left = `${e.clientX - t.dx}px`, this._wclone.style.top = `${e.clientY - t.dy}px`);
        const s = this.renderRoot.querySelector(".chip");
        this._chipAt = { x: e.clientX - t.dx - 14, y: e.clientY - t.dy + t.h - 2 }, s && (s.style.left = `${this._chipAt.x + 14}px`, s.style.top = `${this._chipAt.y + 10}px`), this._autoScroll(e);
        return;
      }
      const o = this._tpress;
      if (o && e.buttons & 1 && (this._tdrag || Math.hypot(e.clientX - o.x, e.clientY - o.y) > 5)) {
        this._tdrag || (this._tdrag = { ...o, x: e.clientX, y: e.clientY }), this._tdrag.x = e.clientX, this._tdrag.y = e.clientY;
        const s = this.renderRoot.querySelector(".chip");
        s && (s.style.left = `${e.clientX + 14}px`, s.style.top = `${e.clientY + 10}px`);
        const n = this._treeTarget(e), r = this._drop;
        (!n != !r || n && r && (!I(n.list, r.list) || n.i !== r.i || !!n.into != !!r.into)) && (this._drop = n), this._autoScroll(e);
        return;
      }
      const a = this._press;
      a && this._dragged && e.buttons & 1 && !e.composedPath().includes(this.renderRoot.querySelector(".stage")) && (this._pdrag = this._box(new DOMRect(e.clientX - a.dx, e.clientY - a.dy, a.w, a.h)), this._target = void 0, this._autoScroll(void 0));
    }, this._onWinUp = () => {
      this._wdrag && (this._target && this._dropAt(this._wdrag.path, this._target), this._target = void 0, setTimeout(() => this._dragged = !1)), this._wpress = void 0, this._wdrag = void 0, this._wclone?.remove(), this._wclone = void 0, this._tdrag && (this._drop && this._dropAt(this._tdrag.path, { list: this._drop.list, i: this._drop.i, label: "" }), this._tclick = !0, setTimeout(() => this._tclick = !1)), this._tpress = void 0, this._tdrag = void 0, this._drop = void 0, this._press && (this._press = void 0, this._pdrag = void 0, this._target = void 0), this._autoScroll(void 0);
    }, this._pgCache = /* @__PURE__ */ new WeakMap(), this._popEls = [], this._keepPop = !1, this._onEditSidebar = (e) => {
      e.stopPropagation();
      const t = this._sbCardOf(this._sel) ?? this._sbHolderOf(this._sel);
      t && (this._sel = [...t, "__sidebar"]);
    }, this._placeOpen = (() => {
      try {
        return localStorage.getItem(Ba) === "1";
      } catch {
        return !1;
      }
    })(), this._onResizeMove = (e) => {
      const t = this._rz;
      if (!t) return;
      const o = 8, a = (t.w - o * (t.span - 1)) / t.span, s = (t.h - o * (t.rows - 1)) / t.rows, n = Math.max(1, Math.min(t.cols, Math.round((t.w + e.clientX - t.x + o) / (a + o)))), r = Math.max(1, Math.min(6, Math.round((t.h + e.clientY - t.y + o) / (s + o))));
      (n !== this._resizing?.span || r !== this._resizing?.rows) && (this._resizing = { path: t.path, span: n, rows: r });
    }, this._onResizeUp = () => {
      window.removeEventListener("pointermove", this._onResizeMove), window.removeEventListener("pointerup", this._onResizeUp);
      const e = this._rz, t = this._resizing;
      this._rz = void 0, this._resizing = void 0, !(!e || !t || t.span === e.span && t.rows === e.rows) && (this._set(this._with(e.path, this._withSpan(O(this._config, e.path), t.span, t.rows))), this._sel = e.path);
    }, this._onWireMove = (e) => {
      if (this._wpress || this._wdrag || this._addAt) return;
      const t = e.composedPath();
      if (t.some((o) => o instanceof Element && o.classList.contains("wtools"))) {
        this._plus && (this._plus = void 0);
        return;
      }
      this._gapEvent = { clientX: e.clientX, clientY: e.clientY, composedPath: () => t }, this._gapRaf || (this._gapRaf = requestAnimationFrame(() => {
        this._gapRaf = 0;
        const o = this._gapEvent && this._wireGapAt(this._gapEvent);
        o ? (!this._plus || !I(o.list, this._plus.list) || o.i !== this._plus.i || Math.abs(o.x - this._plus.x) > 1 || Math.abs(o.y - this._plus.y) > 1) && (this._plus = o) : this._plus = void 0;
      }));
    }, this._onWireLeave = (e) => {
      e.relatedTarget?.closest?.(".plus") || (this._plus = void 0);
    }, this._onLang = () => this.requestUpdate(), this._wheelSideways = {
      handleEvent: (e) => {
        if (!e.shiftKey || e.ctrlKey || e.metaKey) return;
        const t = e.currentTarget;
        if (t.scrollWidth <= t.clientWidth) return;
        const o = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        o && (e.preventDefault(), t.scrollLeft += e.deltaMode === 1 ? o * 16 : o);
      },
      passive: !1
    }, this._onClip = (e) => {
      const t = e.detail;
      t?.copied ? this._say(t.cut ? c("Cut: {what}. Paste it where it belongs.", { what: t.copied }) : c("Copied: {what}. Paste it here or on another dashboard.", { what: t.copied })) : t?.look && this._say(c("Look copied: {what}.", { what: t.look })), this.requestUpdate();
    }, this._onPreviewDark = (e) => this._pvDark = !!e.detail, this._onWinDown = (e) => {
      this._menu && !e.composedPath().some((o) => o instanceof Element && (o.classList.contains("ctxmenu") || o.classList.contains("menubtn"))) && (this._menu = void 0), this._demoPick && !e.composedPath().some((o) => o instanceof Element && o.classList.contains("demo-wrap")) && (this._demoPick = !1), !(!this._addAt || e.composedPath().some((o) => o instanceof Element && (o.classList.contains("add-pop") || o.classList.contains("plus")))) && (this._addAt = void 0);
    }, this._config = {}, this._sel = [];
    try {
      this._collapsed = new Set(JSON.parse(localStorage.getItem("glass-studio-collapsed") ?? "[]"));
    } catch {
      this._collapsed = /* @__PURE__ */ new Set();
    }
    this._fast = localStorage.getItem("glass-studio-fast") !== "0", this._anim = localStorage.getItem("glass-studio-anim") !== "0", this._lock = localStorage.getItem("glass-studio-lock") !== "0", this.studioTheme = localStorage.getItem("glass-studio-theme") ?? "", this._pvBg = localStorage.getItem("glass-studio-bg") !== "0", this._hideTree = !1, this._hideInspector = !1;
    try {
      this._panes = { ...po, ...JSON.parse(localStorage.getItem(Ra) ?? "{}") };
    } catch {
      this._panes = { ...po };
    }
    this._pvZoom = 1;
    try {
      const e = Number(localStorage.getItem(co));
      this._zoomPick = Ma.includes(e) ? e : void 0;
    } catch {
    }
    this._yaml = !1, this._guiAvail = !0, this._marks = [], this._marking = !1, this._rename = !1, this._confirmCancel = !1;
    try {
      this._wire = localStorage.getItem("glass-studio-wire") === "1";
    } catch {
      this._wire = !1;
    }
  }
  willUpdate(e) {
    if (e.has("_sel") && (this._yaml = !1, this._guiAvail = !0, this._renameOf !== this._sel && (this._rename = !1)), this._marks?.length && (this._sel !== this._markSel || this._config !== this._markCfg)) {
      const t = this._marking && mt(this._sel);
      this._marks = t ? [this._sel] : [], this._markSel = this._sel, this._markCfg = this._config;
    }
  }
  set config(e) {
    this._config = e;
  }
  /** New states go straight to the preview and the open editor (no re-render of the studio). */
  set hass(e) {
    const t = !this._hass;
    ja(e), this._hass = e, this._dash && (this._dash.hass = e), this._pushCardHass(), t && this.requestUpdate();
  }
  get hass() {
    return this._hass;
  }
  /**
   * What the cards and their editors get: HA's hass, or – when the edited dashboard has `demo` –
   * the demo home built on it, as glass-dashboard gives its own cards. The pop-up preview and the
   * card editors are drawn here, not by the dashboard, so they need it from here.
   * Everything else (loading and saving dashboards) keeps HA's own hass.
   */
  get _cardHass() {
    const e = this._hass;
    return !e || !this._main()?.demo ? e : ((this._demoOf?.real !== e || this._demoOf.rev !== this._demoRev) && (this._demoOf = { real: e, rev: this._demoRev, hass: Ts(e) }), this._demoOf.hass);
  }
  /** New states for the pop-up preview and every open card editor. */
  _pushCardHass() {
    const e = this._cardHass;
    e && this._popEls.length && Ko(this._popEls, e), this._dashEditor && (this._dashEditor.hass = e), this._own && (this._own.el.hass = e), this.renderRoot?.querySelectorAll?.("hui-card-element-editor").forEach((t) => t.hass = e);
  }
  /** Demo on: follow the demo home's changes (covers moving, a scene…); off or closed: stop. */
  _syncDemo() {
    const e = !!this._main()?.demo && this.isConnected;
    e && !this._demoUnsub && (this._demoUnsub = Ps(() => {
      this._demoRev++, this._pushCardHass();
    })), !e && this._demoUnsub && (this._demoUnsub(), this._demoUnsub = void 0), e !== this._demoWas && (this._demoWas = e, this._demoOf = void 0, this._pushCardHass());
  }
  /* ── state ─────────────────────────────────────────────────────────────── */
  _set(e, t = !0) {
    t && (this._past = [...this._past.slice(-49), this._config], this._future = []), this._config = e, clearTimeout(this._emitTimer), this._emitTimer = window.setTimeout(() => this.flush(), 600);
  }
  /** Hands the pending change to the card editor now (e.g. on close). */
  flush() {
    clearTimeout(this._emitTimer), this._emitTimer = void 0, this._sent !== this._main() && (this._sent = this._main(), this.onChange?.(this._main()));
  }
  _undo() {
    const e = this._past.pop();
    e && (this._future.push(this._config), this._set(e, !1), this.requestUpdate());
  }
  _redo() {
    const e = this._future.pop();
    e && (this._past.push(this._config), this._set(e, !1), this.requestUpdate());
  }
  /** Copy of the config with the node at `path` replaced (undefined removes a list item / key). */
  /**
   * A copy of the config to change: the dashboard's own part in full; of the pop-up
   * dashboards (large) only the parts at `touch` – the rest stays shared with the history.
   */
  _draft(...e) {
    const { __sources: t, ...o } = this._config, a = structuredClone(o);
    if (!t) return a;
    a.__sources = t;
    for (const s of e) {
      if (s[0] !== "__sources") continue;
      let n = a;
      for (let r = 0; r < s.length; r++) {
        const l = n?.[s[r]];
        if (!l || typeof l != "object") break;
        n[s[r]] = r === s.length - 1 ? structuredClone(l) : Array.isArray(l) ? [...l] : { ...l }, n = n[s[r]];
      }
    }
    return a;
  }
  _main() {
    if (this._mainOf?.from !== this._config) {
      const { __sources: e, ...t } = this._config;
      this._mainOf = { from: this._config, main: this._config.__sources ? t : this._config };
    }
    return this._mainOf.main;
  }
  _with(e, t) {
    const o = this._draft(e.slice(0, -1)), a = O(o, e.slice(0, -1)), s = e[e.length - 1];
    return Array.isArray(a) && typeof s == "number" ? t === void 0 ? a.splice(s, 1) : a[s] = t : a && (t === void 0 ? delete a[s] : a[s] = t), o;
  }
  /** The areas shown for the device being previewed: its own (responsive) list if it has one. */
  _areas() {
    const e = this._config, t = F.mode, o = e.responsive?.[t] ?? {}, a = be(Je((o.grid ?? e.grid)?.areas)).filter((r) => r !== "." && !no.includes(r) && !(r in (e.areas ?? {}))), s = [...no, ...Object.keys(e.areas ?? {}).map((r) => `areas.${r}`), ...a.map((r) => `areas.${r}`), "overlay"], n = [];
    for (const r of s) {
      const l = r.startsWith("areas.") ? ["areas", r.slice(6)] : [r], d = r.startsWith("areas.") ? o.areas?.[r.slice(6)] : o[r];
      d !== null && (Array.isArray(d) ? n.push({ name: r, path: ["responsive", t, ...l], own: !0 }) : (Array.isArray(O(e, l)) || r === "overlay" || r.startsWith("areas.") && a.includes(r.slice(6)) || no.includes(r) && be(Je((o.grid ?? e.grid)?.areas)).includes(r)) && n.push({ name: r, path: l, own: !1 }));
    }
    return n;
  }
  _jsonOf(e) {
    let t = this._json.get(e);
    return t === void 0 && this._json.set(e, t = JSON.stringify(e)), t;
  }
  /** Where a config object sits: the same object, else an equal one – the one `el` shows, if given. */
  _find(e, t) {
    let o = this._index;
    if (!o || o.cfg !== this._config || o.mode !== F.mode) {
      o = { cfg: this._config, mode: F.mode, byObj: /* @__PURE__ */ new Map(), byJson: /* @__PURE__ */ new Map() };
      const u = (y, w) => {
        o.byObj.set(y, w);
        const v = this._jsonOf(y);
        o.byJson.set(v, [...o.byJson.get(v) ?? [], w]);
        const x = pe(y);
        x && g(x.list, [...w, ...x.at]);
      }, g = (y, w) => y.forEach((v, x) => u(v, [...w, x]));
      for (const y of this._areas()) g(O(this._config, y.path) ?? [], y.path);
      for (const y of this._srcLists())
        y.list.forEach((w, v) => {
          Q(w) && u(w, [...y.path, v]);
        });
      this._index = o;
    }
    const a = o.byObj.get(e);
    if (a) return a;
    const s = o.byJson.get(this._jsonOf(e)) ?? [];
    if (s.length < 2 || !t) return s[0];
    const n = this._sectionOf(t), r = (n?.getAttribute("style") ?? "").match(/grid-area:\s*([\w-]+)/)?.[1], l = this._areas().find((u) => u.name === r || u.name === `areas.${r}`), d = l ? s.filter((u) => I(u.slice(0, l.path.length), l.path)) : s;
    if (d.length < 2 || !n) return d[0] ?? s[0];
    const p = this._jsonOf(e), m = [], h = (u, g) => {
      for (const y of u.querySelectorAll("*"))
        ie.has(y) && this._jsonOf(ie.get(y)) === p && m.push(y), y.shadowRoot && g < 8 && h(y.shadowRoot, g + 1);
    };
    return h(n, 0), d[m.indexOf(t)] ?? d[0];
  }
  /** The dashboard area (its `section.area`) an element of the preview sits in. */
  _sectionOf(e) {
    let t = e;
    for (; t && t !== this._dash; ) {
      if (t instanceof Element && t.localName === "section" && t.classList.contains("area")) return t;
      t = t.parentNode instanceof ShadowRoot ? t.parentNode.host : t.parentNode;
    }
  }
  /* ── moving ────────────────────────────────────────────────────────────── */
  /**
   * A drop from the preview: next to `anchor`, or around it in a new row / column
   * (both cards wrapped in a panel of their own), keeping per-device order right.
   */
  _dropAt(e, t) {
    const o = this._dragSet(e);
    if (o.length > 1) return this._dropAll(o, t);
    this._dropOne(e, t);
  }
  /** What a drag of the card at `from` moves: every picked card when it is one of them. */
  _dragSet(e) {
    return this._marks?.length > 1 && this._marks.some((t) => I(t, e)) ? this._markPaths() : [e];
  }
  /** Is `path` (in) a card being dragged? */
  _inDrag(e, t) {
    return this._dragSet(e).some((o) => le(t, o));
  }
  /** "3 cards · After Kitchen": how many cards a drag of several moves. */
  _dragCount(e) {
    const t = e ? this._dragSet(e).length : 1;
    return t > 1 ? `${c("{n} cards", { n: t })} · ` : "";
  }
  /**
   * Several cards dropped together, in the dashboard's order, as one step for Undo: the first goes where
   * a single one would, the others right after it.
   */
  _dropAll(e, t) {
    const [o, ...a] = e;
    if (e.some((w) => le(t.list, w) || t.group && le(t.group.anchor, w)) || !Array.isArray(O(this._config, t.list))) return;
    const s = this._config, n = this._past, r = (w, v) => a.filter((x) => I(x.slice(0, -1), w) && x[x.length - 1] < v).length, l = (w) => w.map((v, x) => typeof v == "number" ? v - r(w.slice(0, x), v) : v), d = a.map((w) => structuredClone(O(s, w))), p = this._draft(...a.map((w) => w.slice(0, -1)));
    for (const w of [...a].reverse()) O(p, w.slice(0, -1)).splice(w[w.length - 1], 1);
    this._set(p, !1), this._sel = l(o), this._dropOne(this._sel, {
      ...t,
      list: l(t.list),
      i: t.i - r(t.list, t.i),
      ...t.group ? { group: { ...t.group, anchor: l(t.group.anchor) } } : {}
    }), this._insertRest(d);
    const m = this._sel, h = m.slice(0, -1), u = m[m.length - 1], g = e.map((w, v) => [...h, u + v]);
    if (t.anchor)
      for (let w = 1; w < g.length; w++)
        this._sel = g[w], this._reorder(h, O(this._config, g[w - 1]), !0);
    const y = JSON.stringify(this._config) !== JSON.stringify(s);
    this._past = y ? [...n.slice(-49), s] : n, y ? this._future = [] : this._set(s, !1), this._setMarks(g);
  }
  _dropOne(e, t) {
    if (t.group) return this._group(e, t.group.anchor, t.group.layout, t.group.after);
    this._move(e, t.list, t.i), t.anchor && this._reorder(t.list, t.anchor, t.after);
  }
  /** Wraps the card at `anchor` and the dragged one into a new row / column panel. */
  _group(e, t, o, a) {
    if (le(t, e) || I(t, e)) return;
    const s = this._draft(e.slice(0, -1), t.slice(0, -1)), n = O(s, e), r = O(s, t), { view_layout: l, ...d } = r, p = {
      type: "custom:glass-panel",
      layout: o,
      gap: 14,
      padding: 0,
      transparent: !0,
      ...l ? { view_layout: l } : {},
      cards: a ? [d, n] : [n, d]
    }, m = O(s, t.slice(0, -1));
    m[t[t.length - 1]] = p;
    const h = O(s, e.slice(0, -1));
    h.splice(h.indexOf(n), 1), this._set(s);
    const u = this._findIn(s, p);
    this._sel = u ? [...u, "cards", a ? 1 : 0] : [];
  }
  /**
   * A new card beside `anchor`, across its container's axis. The only card of a panel:
   * the panel turns that way; otherwise the anchor and the new card become a group.
   */
  _groupAdd(e, t) {
    const o = this._draft(e.anchor.slice(0, -2)), a = O(o, e.anchor.slice(0, -1)), s = O(o, e.anchor.slice(0, -2)), n = e.anchor[e.anchor.length - 1];
    if (!Array.isArray(s) && s?.type === "custom:glass-panel" && this._parentLayout(e.anchor) === "grid") {
      a.splice(e.after ? n + 1 : n, 0, t), this._set(o), this._sel = [...e.anchor.slice(0, -1), e.after ? n + 1 : n];
      return;
    }
    if (!Array.isArray(s) && s?.type === "custom:glass-panel" && a.length === 1) {
      s.layout = e.layout, a.splice(e.after ? 1 : 0, 0, t), this._set(o), this._sel = [...e.anchor.slice(0, -1), e.after ? 1 : 0];
      return;
    }
    const r = a[n], { view_layout: l, ...d } = r, p = {
      type: "custom:glass-panel",
      layout: e.layout,
      gap: 14,
      padding: 0,
      transparent: !0,
      ...l ? { view_layout: l } : {},
      cards: e.after ? [d, t] : [t, d]
    };
    a[n] = p, this._set(o), this._sel = [...e.anchor, "cards", e.after ? 1 : 0];
  }
  _findIn(e, t) {
    const o = (a, s) => {
      if (a === t) return s;
      if (a && typeof a == "object")
        for (const [n, r] of Object.entries(a)) {
          const l = o(r, [...s, Array.isArray(a) ? Number(n) : n]);
          if (l) return l;
        }
    };
    return o(e, []);
  }
  /**
   * The list's cards have their own order on this device: the preview shows that
   * order, not the list's – so the moved card is put next to the anchor there too
   * (every card of the list gets its place on this device).
   */
  _reorder(e, t, o) {
    const a = F.mode, s = O(this._config, e), n = this._sel.length ? O(this._config, this._sel) : void 0;
    if (!s || !n || !s.some((u) => Ct(u, a) !== "")) return;
    const r = (u, g) => (Ct(u, a) === "" ? 0 : Number(Ct(u, a))) * 1e3 + g, d = s.map((u, g) => ({ c: u, k: r(u, g) })).sort((u, g) => u.k - g.k).map((u) => u.c).filter((u) => u !== n), p = d.findIndex((u) => this._jsonOf(u) === this._jsonOf(t));
    if (p < 0) return;
    d.splice(o ? p + 1 : p, 0, n);
    const m = this._draft(e), h = O(m, e);
    s.forEach((u, g) => h[g] = Qa(h[g], a, String(d.indexOf(u) + 1))), this._set(m, !1);
  }
  /** Moves the node at `from` into list `to` before index `i`. */
  _move(e, t, o) {
    if (le(t, e)) return;
    const a = this._draft(e.slice(0, -1), t), s = O(a, e.slice(0, -1)), n = O(a, t), r = e[e.length - 1];
    if (!Array.isArray(s) || !Array.isArray(n)) return;
    if (s === n) {
      if (o === r || o === r + 1) return;
      const m = Pe(s, r, o > r ? o - 1 : o);
      s.splice(0, s.length, ...m), this._set(a), this._sel = [...t, o > r ? o - 1 : o];
      return;
    }
    const [l] = s.splice(r, 1), d = I(t.slice(0, e.length - 1), e.slice(0, -1)) && typeof t[e.length - 1] == "number" && t[e.length - 1] > r;
    n.splice(o, 0, l), this._set(a);
    const p = d ? [...t.slice(0, e.length - 1), t[e.length - 1] - 1, ...t.slice(e.length)] : t;
    this._sel = [...p, o];
  }
  _insert(e, t, o) {
    const a = this._draft(e);
    let s = O(a, e);
    if (!Array.isArray(s)) {
      let r = a;
      for (const l of e.slice(0, -1)) r = r[l] ??= {};
      s = r[e[e.length - 1]] = [];
    }
    const n = o ?? s.length;
    s.splice(n, 0, t), this._set(a), this._sel = [...e, n], this._checkPage(e, t, n);
  }
  /** The preview's paged panel that shows `list`. */
  _pagedPanel(e) {
    const t = this._dash?.shadowRoot;
    if (!t) return;
    let o;
    const a = JSON.stringify(e), s = (n, r) => {
      for (const l of n.querySelectorAll("*")) {
        if (o) return;
        l.localName === "glass-panel" && l._paged && (l._config?.cards === e || JSON.stringify(l._config?.cards) === a) && (o = l), l.shadowRoot && r < 8 && s(l.shadowRoot, r + 1);
      }
    };
    return s(t, 0), o;
  }
  /**
   * A card added to a paged panel: on the page of the card before it? If it went on to the next
   * page, ask – fit it on that page (its rows a little lower) or leave it on the next one.
   */
  _checkPage(e, t, o) {
    this._pageAsk = void 0, setTimeout(() => {
      const a = O(this._config, e);
      if (!Array.isArray(a) || !a.includes(t)) return;
      const s = this._pagedPanel(a), n = s?._starts;
      if (!s || !n) return;
      const r = (u) => {
        let g = 0;
        for (; g + 1 < n.length && u >= n[g + 1]; ) g++;
        return g;
      }, l = (u) => s._children.find((g) => ie.get(g) === u && g.isConnected && g.offsetHeight), d = l(t), p = a.slice(0, a.indexOf(t)).reverse().map(l).find(Boolean);
      if (!d || !p) return;
      const m = r(p.offsetTop), h = r(d.offsetTop);
      h <= m || (this._pageAsk = { list: e, card: t, page: m, rows: this._fitRows(s, m, d), text: `${c("The card didn't fit on page")} ${m + 1} – ${c("it is on page")} ${h + 1}.` });
    }, 700);
  }
  /** Row heights that fit the page's rows and the card's row on the page (px rows scaled down, at most by 40 %). */
  _fitRows(e, t, o) {
    const a = e.shadowRoot?.querySelector(".body");
    if (!a) return;
    const s = getComputedStyle(a).gridTemplateRows.split(/\s+/).map((S) => parseFloat(S) || 0), n = e._config?.gap ?? 16, r = [];
    let l = 0;
    for (const S of s)
      r.push(l), l += S + n;
    const d = (S) => r.findIndex((E, B) => S >= E - 1 && S < (r[B + 1] ?? 1 / 0) - 1), p = d(e._starts[t]), m = d(o.offsetTop + o.offsetHeight - 1);
    if (p < 0 || m < p) return;
    const h = ze(e._config?.row_heights).map(String), u = (S) => /^\d*\.?\d+px$/.test(h[S] ?? "");
    let g = 0, y = 0;
    for (let S = p; S <= m; S++) u(S) ? g += s[S] : y += s[S];
    const v = (e._pageH - y - (m - p) * n) / g;
    if (!g || v >= 1 || v < 0.6) return;
    const x = s.map((S, E) => h[E] ?? `${Math.round(S)}px`);
    for (let S = p; S <= m; S++) u(S) && (x[S] = `${Math.floor(s[S] * v)}px`);
    return x.slice(0, Math.max(h.length, m + 1)).join(" ");
  }
  /** Fits the added card on its page: the panel's rows there a little lower. */
  _fitPage() {
    const e = this._pageAsk;
    if (this._pageAsk = void 0, !e?.rows) return;
    const t = e.list.slice(0, -1), o = O(this._config, t);
    o && this._set(this._with(t, { ...o, row_heights: e.rows }));
  }
  /* ── preview ───────────────────────────────────────────────────────────── */
  /** Cards under the pointer, innermost first, each with where its config sits. */
  _cards(e) {
    if (this._sideOpen && e.composedPath().some((o) => o.classList?.contains("glass-studio-side"))) return this._sbHits(e);
    const t = [];
    for (const o of e.composedPath()) {
      if (o === this._dash) break;
      if (o instanceof Element && ie.has(o)) {
        const a = this._find(ie.get(o), o);
        a && t.push({ el: o, path: a });
      }
    }
    return t;
  }
  /** The dashboard area under the pointer (its `section.area`), if any. */
  _areaAt(e) {
    for (const t of e.composedPath()) {
      if (t === this._dash) break;
      if (t instanceof Element && t.localName === "section" && t.classList.contains("area")) {
        const o = (t.getAttribute("style") ?? "").match(/grid-area:\s*([\w-]+)/)?.[1], a = this._areas().find((s) => s.name === o || s.name === `areas.${o}`);
        if (a) return { el: t, path: a.path };
      }
    }
  }
  _rect(e) {
    return (!(e.dataset?.row !== void 0 || e.dataset?.group !== void 0 || e.classList.contains("sheet")) && e.firstElementChild && !e.shadowRoot ? e.firstElementChild : e).getBoundingClientRect();
  }
  /** A viewport rect in the stage's (scrolling) coordinates. */
  _box(e) {
    if (!e) return;
    const t = this.renderRoot.querySelector(".stage"), o = t.getBoundingClientRect();
    return { x: e.left - o.left + t.scrollLeft, y: e.top - o.top + t.scrollTop, w: e.width, h: e.height };
  }
  /** Where a drop at the pointer would go. */
  _targetAt(e) {
    const t = this._press.path, o = (r) => Y(O(this._config, r)), a = (r) => {
      if (this._sbCardOf(r)) return this._sbLabel(r);
      const l = o(r);
      return l.sub && l.title === c("Room") ? l.sub : l.sub ? `${l.title} ${l.sub}` : l.title;
    }, s = 16;
    for (const { el: r, path: l } of this._cards(e)) {
      if (this._inDrag(t, l)) return;
      if (this._sbCardOf(t)) return this._sbTargetAt(e, t, r, l) ?? void 0;
      const d = this._rect(r), p = O(this._config, l), m = pe(p), h = e.clientX > d.left + s && e.clientX < d.right - s && e.clientY > d.top + s && e.clientY < d.bottom - s;
      if (m && h) return { list: [...l, ...m.at], i: m.list.length, into: this._box(d), label: `${c("Into")} ${a(l)}` };
      const u = l.slice(0, -1), g = l[l.length - 1], y = this._parentLayout(l), w = y === "row" || y === "grid", v = (e.clientX - d.left) / d.width, x = (e.clientY - d.top) / d.height;
      if (!m && y !== "grid" && !this._sbCardOf(l)) {
        const B = w ? x < 0.25 ? "before" : x > 0.75 ? "after" : "" : v < 0.25 ? "before" : v > 0.75 ? "after" : "";
        if (B) {
          const T = B === "after", P = w ? this._box(new DOMRect(d.left, (T ? d.bottom : d.top) - 2, d.width, 4)) : this._box(new DOMRect((T ? d.right : d.left) - 2, d.top, 4, d.height));
          return {
            list: u,
            i: g,
            line: P,
            group: { anchor: l, layout: w ? "column" : "row", after: T },
            label: `${c(w ? T ? "Below" : "Above" : T ? "Right of" : "Left of")} ${a(l)} (${c(w ? "new column" : "new row")})`
          };
        }
      }
      const S = w ? v > 0.5 : x > 0.5, E = w ? this._box(new DOMRect((S ? d.right : d.left) - 2, d.top, 4, d.height)) : this._box(new DOMRect(d.left, (S ? d.bottom : d.top) - 2, d.width, 4));
      return { list: u, i: S ? g + 1 : g, line: E, anchor: p, after: S, label: `${c(S ? "After" : "Before")} ${a(l)}` };
    }
    if (this._sbCardOf(t)) return;
    const n = this._areaAt(e);
    if (n) {
      const r = O(this._config, n.path) ?? [];
      return { list: n.path, i: r.length, into: this._box(this._rect(n.el)), label: `${c("At the end of")} ${c(Ce[n.path[n.path.length - 1]]?.[0] ?? String(n.path[n.path.length - 1]))}` };
    }
  }
  /** The preview scrolls (more than fits the window): the empty area offers to move it. */
  _panCheck() {
    const e = this.renderRoot.querySelector("main.stage");
    e && e.classList.toggle("can-pan", e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1);
  }
  /** The empty area: the stage itself, around the dashboard (not the dashboard, its bar or a "+"). */
  _emptyAt(e) {
    const t = e.composedPath()[0];
    return t instanceof HTMLElement && (t.matches("main.stage") || t.matches(".stage-inner"));
  }
  _cycleTheme() {
    this.studioTheme = this.studioTheme === "" ? "light" : this.studioTheme === "light" ? "dark" : "", localStorage.setItem("glass-studio-theme", this.studioTheme);
  }
  /**
   * A click on a dock's button in the preview: the studio shows where it leads – the pop-up it opens
   * (drawn by the studio), the dashboard itself (home), a room / page of a grouped dock – without
   * leaving the studio (a link to another dashboard is not followed: the edits would be lost).
   */
  _dockNav(e) {
    const t = e.composedPath(), o = t.find((m) => m.dataset?.i !== void 0 && m.localName === "button"), a = o && t.find((m) => m.localName === "glass-dock");
    if (!o || !a?._config) return;
    const s = a._loan;
    if (s) {
      const m = s.items[Number(o.dataset.i)];
      m && s.pick(m.id);
      return;
    }
    const n = a._config.items?.[Number(o.dataset.i)];
    if (!n) return;
    const r = a._config;
    if (r.group && n.id && !n.tap_action)
      return a._tap?.(n, e), this._revealRoom(String(r.group), String(n.id));
    const l = String(n.link ?? (n.tap_action?.action === "navigate" ? n.tap_action.navigation_path : "") ?? ""), d = a._dots;
    if (d && l === d.dots) return Ls(d);
    const p = (m) => {
      a._hash = m ?? "", a.requestUpdate();
    };
    if (n.home || l === "#" || !l && !n.tap_action)
      return this._closePopup(), this._dash && Xt(Zt(this._dash), 0), p("");
    if (l.startsWith("#") && (this._popPath(l) || this._srcPops?.some((m) => m.items.some((h) => h.hash === l)))) {
      const m = this._popPath(l);
      m ? this._sel = m : this._selShown = this._sel, this._showPopup(l), p(l), m && this._flashRow(`.left .node[data-path="${CSS.escape(JSON.stringify(m))}"]`);
    }
  }
  _autoScroll(e) {
    if (this._scroll && cancelAnimationFrame(this._scroll.raf), this._scroll = void 0, !e) return;
    const t = 48;
    for (const o of e.composedPath()) {
      if (!(o instanceof Element)) continue;
      const a = getComputedStyle(o), s = o.scrollWidth > o.clientWidth + 1 && /(auto|scroll)/.test(a.overflowX), n = o.scrollHeight > o.clientHeight + 1 && /(auto|scroll)/.test(a.overflowY);
      if (!s && !n) {
        if (o === this.renderRoot.querySelector(".stage")) break;
        continue;
      }
      const r = o.getBoundingClientRect(), l = s ? e.clientX < r.left + t ? -1 : e.clientX > r.right - t ? 1 : 0 : 0, d = n ? e.clientY < r.top + t ? -1 : e.clientY > r.bottom - t ? 1 : 0 : 0;
      if (!l && !d) continue;
      const p = () => {
        o.scrollBy(l * 12, d * 12), this._scroll = { el: o, dx: l, dy: d, raf: requestAnimationFrame(p) };
      };
      p();
      return;
    }
  }
  /** The cards of a list as they sit in the preview: their elements, by index. */
  _childEls(e, t) {
    const o = /* @__PURE__ */ new Map(), a = (s, n) => {
      for (const r of s.querySelectorAll("*")) {
        if (ie.has(r)) {
          const l = this._find(ie.get(r), r);
          l && l.length === e.length + 1 && I(l.slice(0, -1), e) && o.set(l[l.length - 1], r);
          continue;
        }
        r.shadowRoot && n < 8 && a(r.shadowRoot, n + 1);
      }
    };
    return a(t, 0), o;
  }
  /** Where a "+" goes for the pointer in the free space of a container (panel or area). */
  _gapAt(e) {
    const t = this._cards(e);
    let o, a, s = "column";
    const n = t[0];
    if (n && this._sbCardOf(n.path)) return this._sbGapAt(e, n);
    if (n && O(this._config, n.path)?.type === "custom:glass-dock") return this._dockPlus(n);
    if (n) {
      const p = O(this._config, n.path), m = pe(p);
      if (!m) {
        const h = t.slice(1).find((g) => pe(O(this._config, g.path))) ?? this._areaAt(e), u = () => {
          if (!h) return [];
          const g = n.path.slice(0, -1), y = this._childEls(g, h.el.shadowRoot ?? h.el), w = (O(this._config, g) ?? []).length;
          return [...Array(w).keys()].map((v) => y.get(v) ? this._rect(y.get(v)) : void 0);
        };
        return this._edgeAt(e, n, void 0, u);
      }
      o = [...n.path, ...m.at], a = n.el.shadowRoot ?? n.el, s = p.layout === "grid" && p.masonry ? "masonry" : p.layout ?? "column";
    } else {
      const p = this._areaAt(e);
      if (!p) return;
      o = p.path, a = p.el;
    }
    const r = this._childEls(o, a), l = (O(this._config, o) ?? []).length, d = [...Array(l).keys()].map((p) => r.get(p) ? this._rect(r.get(p)) : void 0);
    return this._gapPlus(e, o, d, s, () => this._rect(n ? n.el : a));
  }
  /**
   * A dock's "+": after its last button – under it in a dock at the side, right of it at the bottom.
   * Not on a dock lent to a pop-up (its items are the pop-up's) nor on one inside a panel (a card there).
   */
  _dockPlus(e) {
    const t = e.el, o = O(this._config, e.path);
    if (t._loan || o.side === "inline") return;
    const a = [...t.shadowRoot?.querySelectorAll("nav.dock") ?? []].map((d) => this._rect(d)).filter((d) => d.width && d.height), s = a.length ? new DOMRect(
      Math.min(...a.map((d) => d.left)),
      Math.min(...a.map((d) => d.top)),
      Math.max(...a.map((d) => d.right)) - Math.min(...a.map((d) => d.left)),
      Math.max(...a.map((d) => d.bottom)) - Math.min(...a.map((d) => d.top))
    ) : this._rect(t), n = o.side === "left" || o.side === "right", r = this._box(new DOMRect(n ? s.left + s.width / 2 : s.right + 14, n ? s.bottom + 14 : s.top + s.height / 2, 0, 0)), l = (o.items ?? []).length;
    return { list: [...e.path, "items"], i: l, x: r.x, y: r.y, dock: e.path };
  }
  /** The pop-ups a dock button can open: this dashboard's and those from another one. */
  _allPops() {
    const e = this._areas().find((a) => a.name === "overlay"), o = ((e ? O(this._config, e.path) : []) ?? []).map((a) => Q(a)).filter(Boolean);
    for (const a of this._srcPops ?? []) for (const s of a.items) o.some((n) => n.hash === s.hash) || o.push(s);
    return o;
  }
  /** The dock's "+": a button for a pop-up – a new one (named here, made in the dashboard's pop-ups) or one there is. */
  _dockAdd(e, t) {
    const o = this._areas().find((d) => d.name === "overlay");
    let a = t?.hash, s = t?.name, n = t?.icon;
    const r = this._draft(e, ...o ? [o.path] : []), l = O(r, e);
    if (l.group && !t) {
      const d = this._newPop.trim();
      if (!d) return;
      const p = d.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || "room", m = new Set((l.items ?? []).map((u) => String(u.id ?? "")));
      let h = p;
      for (let u = 2; m.has(h); u++) h = `${p}_${u}`;
      l.items = [...l.items ?? [], { id: h, name: d, icon: "mdi:door" }], this._newPop = "", this._addAt = void 0, this._plus = void 0, this._set(r), this._sel = e;
      return;
    }
    if (!t) {
      if (s = this._newPop.trim(), !s || !o) return;
      const d = s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""), p = new Set(this._allPops().map((u) => u.hash));
      a = `#${d || "page"}`;
      for (let u = 2; p.has(a); u++) a = `#${d || "page"}-${u}`;
      n = "mdi:window-maximize";
      const m = { hash: a, name: s, icon: n, cards: [{ type: "custom:glass-panel", layout: "column", cards: [] }] };
      let h = O(r, o.path);
      if (!Array.isArray(h)) {
        let u = r;
        for (const g of o.path.slice(0, -1)) u = u[g] ??= {};
        h = u[o.path[o.path.length - 1]] = [];
      }
      h.push({ type: "custom:glass-popup", ...m });
    }
    l.items = [...l.items ?? [], { icon: n ?? "mdi:window-maximize", name: s ?? a, link: a }], this._newPop = "", this._addAt = void 0, this._plus = void 0, this._set(r), this._sel = e;
  }
  /** The "+" between the cards of a container: the insertion index before the pointer and its spot. */
  _gapPlus(e, t, o, a, s) {
    if (a === "masonry") {
      const g = o.flatMap((y, w) => y && e.clientX >= y.left && e.clientX <= y.right ? [{ r: y, k: w }] : []).sort((y, w) => y.r.top - w.r.top);
      if (g.length) {
        const y = g.filter((B) => B.r.top + B.r.height / 2 < e.clientY), w = y[y.length - 1], v = g[y.length], x = (w ?? v).r, S = w && v ? (w.r.bottom + v.r.top) / 2 : w ? w.r.bottom + 8 : v.r.top - 8, E = this._box(new DOMRect(x.left + x.width / 2, S, 0, 0));
        return { list: t, i: w ? w.k + 1 : v.k, x: E.x, y: E.y };
      }
      a = "grid";
    }
    const n = a === "row", r = a === "grid";
    let l = 0;
    o.forEach((g, y) => {
      if (!g) return;
      (n ? e.clientX > g.left + g.width / 2 : r ? e.clientY > g.bottom || e.clientY >= g.top && e.clientX > g.left + g.width / 2 : e.clientY > g.top + g.height / 2) && (l = y + 1);
    });
    const d = o[l - 1], p = o[l];
    let m, h;
    if (!d && !p) {
      const g = s();
      m = g.left + g.width / 2, h = g.top + g.height / 2;
    } else if (n || r && d && p && Math.abs(d.top - p.top) < 4 || r && d && !p) {
      const g = d ?? p;
      m = d && p ? (d.right + p.left) / 2 : d ? d.right + 8 : p.left - 8, h = g.top + g.height / 2;
    } else {
      const g = d ?? p;
      m = g.left + g.width / 2, h = d && p ? (d.bottom + p.top) / 2 : d ? d.bottom + 8 : p.top - 8;
    }
    const u = this._box(new DOMRect(m, h, 0, 0));
    return { list: t, i: l, x: u.x, y: u.y };
  }
  /**
   * Near the edge of a card along its container's axis (left / right in a row or
   * grid, top / bottom in a column): a "+" on that edge. The first and last card of
   * a row or column have no gap outside them, so this is the way to add there.
   */
  _edgeAt(e, t, o, a) {
    const n = o ?? this._rect(t.el), r = t.path.slice(0, -1), l = t.path[t.path.length - 1], d = this._parentLayout(t.path), p = d === "row" || d === "grid", m = e.clientX < n.left + 16 ? -1 : e.clientX > n.right - 16 ? 1 : 0, h = e.clientY < n.top + 16 ? -1 : e.clientY > n.bottom - 16 ? 1 : 0, u = (w, v) => {
      const x = this._box(new DOMRect(w === "x" ? v > 0 ? n.right : n.left : n.left + n.width / 2, w === "y" ? v > 0 ? n.bottom : n.top : n.top + n.height / 2, 0, 0));
      return { x: x.x, y: x.y };
    }, g = p ? m : h;
    if (g) return { list: r, i: g > 0 ? l + 1 : l, ...u(p ? "x" : "y", g) };
    if (d === "grid" && h > 0 && a) {
      const w = a(), v = w.flatMap((P, D) => P && D !== l && P.top >= n.bottom - 1 ? [{ s: P, k: D }] : []), x = Math.min(...v.map((P) => P.s.top)), S = v.filter((P) => Math.abs(P.s.top - x) < 4).sort((P, D) => P.s.left - D.s.left), E = S.find((P) => P.s.right > n.left + 1), B = E ? E.k : S.length ? S[S.length - 1].k + 1 : w.length, T = this._box(new DOMRect(n.left + n.width / 2, n.bottom, 0, 0));
      return { list: r, i: B, x: T.x, y: T.y, below: !0 };
    }
    const y = p ? h : m;
    if (y && d !== "grid")
      return { list: r, i: l, ...u(p ? "y" : "x", y), group: { anchor: t.path, layout: p ? "column" : "row", after: y > 0 } };
  }
  _mountPreview() {
    const e = this.renderRoot.querySelector(".stage-inner");
    if (!e) return;
    if (!this._dash) {
      this._dash = document.createElement("glass-dashboard"), e.appendChild(this._dash), this._dash.preview = !0, this._dash.style.isolation = "isolate", this._dash.gridGrips = !0, this._anim || this._applyAnim(), this._dash.addEventListener("glass-grid-resize", (n) => this._gridResize(n.detail)), this._dash.addEventListener("glass-panel-resize", (n) => this._panelResize(n.detail)), this._dash.addEventListener("glass-card-resize", (n) => this._cardResize(n.detail)), this._dash.addEventListener("glass-preview-scroll", () => {
        this._hover = void 0, this._plus = void 0, requestAnimationFrame(() => this._placeSelBox());
      }), this._dash.addEventListener("glass-preview-zoom", (n) => {
        const r = n.detail.zoom;
        Math.abs(r - this._pvZoom) > 1e-3 && (this._pvZoom = r);
      }), this._dash.setPreviewZoom(this._zoomPick);
      for (const n of ["click", "pointerdown", "pointerup", "mousedown", "mouseup", "touchstart", "touchend", "contextmenu"])
        e.addEventListener(n, this._onPreviewClick, { capture: !0 });
      e.addEventListener("pointermove", this._onPreviewMove);
      for (const n of ["pointermove", "pointerover", "pointerenter", "mouseover", "mousemove", "mouseenter", "wheel", "keydown", "keyup", "input"])
        e.addEventListener(
          n,
          (r) => {
            const l = r.composedPath();
            !this._lock || Wa(l) || (n === "wheel" || n === "pointermove") && Go(l) || l.some((d) => d instanceof Element && (d.classList.contains("grid-grip") || d.classList.contains("flex-grip") || d.hasAttribute("data-studio-live"))) || (n === "pointermove" && this._onPreviewMove(r), r.stopPropagation());
          },
          { capture: !0 }
        );
      e.addEventListener("pointerleave", (n) => {
        n.relatedTarget?.closest?.(".trash, .pvmenu") || (this._hover = void 0);
      }), window.addEventListener("keydown", (n) => {
        const r = n.composedPath()[0]?.matches?.("input, textarea, [contenteditable]");
        if ((n.metaKey || n.ctrlKey) && n.key.toLowerCase() === "z" && !r && this.isConnected) {
          n.preventDefault(), n.stopPropagation(), n.shiftKey ? this._redo() : this._undo();
          return;
        }
        if (n.key === "Escape" && (this._addAt || this._del || this._menu)) {
          n.preventDefault(), n.stopPropagation(), this._addAt = void 0, this._del = void 0, this._menu = void 0;
          return;
        }
        if (n.key === "Escape" && (this._marks?.length > 1 || this._marking) && !this._pdrag && !r && this.isConnected) {
          n.preventDefault(), n.stopPropagation(), this._endMarks();
          return;
        }
        if (!r && this.isConnected && this._marks?.length > 1) {
          const l = n.metaKey || n.ctrlKey, d = n.key.toLowerCase(), p = this._markActions().find((m) => l ? m.k === d : m.danger && (n.key === "Delete" || n.key === "Backspace"));
          if (p) {
            n.preventDefault(), n.stopPropagation(), p.run();
            return;
          }
        }
        if (!r && this.isConnected && this._sel.length && typeof this._sel[this._sel.length - 1] == "number") {
          const l = n.metaKey || n.ctrlKey, d = n.key.toLowerCase(), p = n.key === "Delete" || n.key === "Backspace" ? "Remove" : l && d === "d" ? "Duplicate" : l && d === "c" ? "Copy" : l && d === "x" ? "Cut" : l && d === "v" ? "Paste after" : n.key === "F2" ? "Rename…" : "", m = p && this._actions(this._sel).find((h) => h.label === p && !h.disabled);
          if (m) {
            n.preventDefault(), n.stopPropagation(), m.run();
            return;
          }
        }
        n.key !== "Escape" || !this._pdrag || (n.stopPropagation(), this._press = void 0, this._pdrag = void 0, this._target = void 0);
      }, { capture: !0 });
    }
    const t = this._dash;
    (t.previewBackground !== this._pvBg || t.previewDark !== this._pvDark) && (t.previewBackground = this._pvBg, t.previewDark = this._pvDark, t.requestUpdate());
    const o = this._fast ? "fast" : "glass";
    if (this._shown === this._config && this._shownKey === o) return;
    const a = this._popOpen, s = this._shownKey !== o;
    this._shown = this._config, this._shownKey = o, this._settle.forEach(clearTimeout), this._settle = [150, 450, 900].map((n) => window.setTimeout(() => this.isConnected && this._placeSelBox(), n)), this._dash.hass = this.hass;
    try {
      this._dash.style.setProperty("--glass-blur-scale", this._fast ? "0" : "1"), this._dash.toggleAttribute("glass-fast", this._fast), s && Ds.refreshPreview(), this._dash.setConfig(this._main()), a && requestAnimationFrame(() => this._popOpen === a && this._showPopup(a));
      const n = this._sideOpen;
      n && requestAnimationFrame(() => this._sideOpen === n && this._showSidebar(n));
    } catch (n) {
      console.warn("glass-studio: preview", n);
    }
  }
  updated() {
    if (this._syncDemo(), this._panCheck(), !this._demoChecked && this.hass?.user?.is_admin && typeof this.hass.callWS == "function" && (this._demoChecked = !0, this._checkDemo(), _l(this.hass)), this._mountPreview(), this._sel !== this._selShown) {
      this._selShown = this._sel;
      const e = this._popOfSel(this._sel), t = this._pageOfSel(this._sel);
      e && (e !== this._popOpen || t) ? this._showPopup(e) : !e && this._popOpen && this._sel.length && !this._keepPop && this._closePopup(), this._keepPop = !1;
      const o = this._sbCardOf(this._sel);
      o ? this._showSidebar(o) : this._sideOpen && this._closeSidebar(), this._showRoomOf(this._sel), this._revealSel(), this._wide && this._wide !== "card" && this._yamlScopes().card && (this._wide = "card");
    } else requestAnimationFrame(() => this._placeSelBox());
    this._sideOpen && requestAnimationFrame(() => this._sbTheme()), this._fitAddPop(), this._loadSources(), this._dashEditor && this._dashEditor._studioCfg !== this._main() && (this._dashEditor._studioCfg = this._main(), this._dashEditor.hass = this._cardHass, this._dashEditor.lovelace = this.lovelace, this._dashEditor.setConfig(this._main()));
  }
  _setMarks(e) {
    this._marks = e, this._sel = e[e.length - 1] ?? [], this._markSel = this._sel, this._markCfg = this._config;
  }
  _startMarks() {
    this._marking = !0, this._setMarks(mt(this._sel) && !this._sbCardOf(this._sel) ? [this._sel] : []);
  }
  _endMarks() {
    this._marking = !1, this._marks = [];
  }
  /** What is ticked so far – with nothing ticked, the picked card counts. */
  _marked() {
    return this._marks?.length ? this._marks : !this._marking && mt(this._sel) && !this._sbCardOf(this._sel) ? [this._sel] : [];
  }
  _mark(e) {
    const t = this._marked();
    this._setMarks(t.some((o) => I(o, e)) ? t.filter((o) => !I(o, e)) : [...t, e]);
  }
  /** Shift + click: every card between the picked one and this one, as the structure shows them. */
  _markTo(e) {
    const t = this._marked(), o = [...this.renderRoot.querySelectorAll(".tree .node[data-path]")].map((r) => JSON.parse(r.dataset.path)), a = o.findIndex((r) => t.length && I(r, t[t.length - 1])), s = o.findIndex((r) => I(r, e));
    if (a < 0 || s < 0) return this._mark(e);
    const n = o.slice(Math.min(a, s), Math.max(a, s) + 1).filter((r) => mt(r) && !I(r, e) && !t.some((l) => I(l, r)));
    this._setMarks([...t.filter((r) => !I(r, e)), ...n, e]);
  }
  /** The ticked cards in the dashboard's order; one inside another ticked card comes with it. */
  _markPaths() {
    const e = this._areas().map((s) => s.path), t = (s) => {
      const n = e.findIndex((r) => le(s, r));
      return n < 0 ? e.length : n;
    }, o = (s, n) => {
      const r = t(s) - t(n);
      if (r) return r;
      for (let l = 0; l < Math.min(s.length, n.length); l++)
        if (s[l] !== n[l])
          return typeof s[l] == "number" && typeof n[l] == "number" ? s[l] - n[l] : String(s[l]).localeCompare(String(n[l]));
      return s.length - n.length;
    }, a = this._marks ?? [];
    return a.filter((s) => O(this._config, s) && !a.some((n) => !I(s, n) && le(s, n))).sort(o);
  }
  /** What the ticked cards can do together – each one step for Undo. */
  _markActions() {
    const e = this._markPaths(), t = () => e.map((s) => O(this._config, s)), o = (s) => {
      const n = this._draft(...e.map((r) => r.slice(0, -1)));
      for (const r of [...e].reverse()) s(O(n, r.slice(0, -1)), r[r.length - 1]);
      this._set(n);
    }, a = () => {
      o((s, n) => s.splice(n, 1)), this._endMarks(), this._sel = e[0].slice(0, -1);
    };
    return [
      { icon: "mdi:content-copy", label: "Copy", key: "⌘C", k: "c", run: () => $e(t()) },
      {
        icon: "mdi:content-cut",
        label: "Cut",
        key: "⌘X",
        k: "x",
        run: () => {
          $e(t(), !0), a();
        }
      },
      {
        icon: "mdi:content-duplicate",
        label: "Duplicate",
        key: "⌘D",
        k: "d",
        run: () => {
          o((s, n) => s.splice(n + 1, 0, structuredClone(s[n]))), this._endMarks(), this._sel = e[0];
        }
      },
      { icon: "mdi:delete-outline", label: "Remove", key: "Del", run: a, danger: !0 }
    ];
  }
  /** The settings' place while several cards are picked: which ones, and what to do with them. */
  _marksPane() {
    const e = this._markPaths();
    return b`<div class="pane-title"><span class="pt-name">${c("Cards picked: {n}", { n: e.length })}</span></div>
      <div class="marks">
        ${e.map((t) => {
      const o = O(this._config, t), a = Y(o), [s, n] = Be(o, a);
      return b`<div><ha-icon .icon=${a.icon}></ha-icon><span class="label"><b>${s}</b>${n ? b`<small>${n}</small>` : A}</span></div>`;
    })}
      </div>
      <div class="mark-acts">
        ${this._markActions().map(
      (t) => b`<button class=${t.danger ? "warn" : ""} @click=${() => t.run()}><ha-icon .icon=${t.icon}></ha-icon><span>${c(t.label)}</span><kbd>${t.key}</kbd></button>`
    )}
      </div>
      ${qe() ? b`<div class="hint">${c("To paste, pick a card or an area – on another dashboard too.")}</div>` : A}
      <button class="link" @click=${() => this._endMarks()}>${c("Clear selection")}</button>`;
  }
  _startRename(e) {
    this._endMarks(), this._wide = void 0, this._hideInspector = !1, this._sel = this._renameOf = e, this._rename = !0, this.updateComplete.then(() => {
      const t = this.renderRoot.querySelector(".rename input");
      t?.focus(), t?.select();
    });
  }
  _renameBox(e, t) {
    const o = (a) => {
      this._rename && (this._rename = !1, a.trim() !== String(e.studio_name ?? "") && this._set(this._with(t, Ot(e, a))));
    };
    return b`<div class="rename">
      <input
        maxlength="60"
        placeholder=${Be(Ae(e))[0]}
        aria-label=${c("Name in the Studio")}
        .value=${String(e.studio_name ?? "")}
        @keydown=${(a) => {
      a.stopPropagation(), a.key === "Enter" ? o(a.target.value) : a.key === "Escape" && (a.preventDefault(), this._rename = !1);
    }}
        @blur=${(a) => o(a.target.value)}
      />
      <div class="hint">${c("A name for the Studio only, to find the card when copying. The dashboard doesn't show it; leave it empty for none.")}</div>
    </div>`;
  }
  /** What one can do with the card at `path` (also the keyboard shortcuts). */
  _actions(e) {
    const t = this._sbCardOf(e);
    if (t && e[e.length - 1] === "__panel") {
      const o = { icon: "mdi:plus", label: "Add a row", run: () => this._sbAddBelowTop(t) };
      return [...this._sbPartMoves(t, e), ...this._actionsTop(t, o)];
    }
    if (t && e[e.length - 1] !== "__sidebar" && typeof e[e.length - 1] != "number") {
      const o = String(e[e.length - 1]);
      return [
        ...this._sbPartMoves(t, e),
        { icon: "mdi:plus", label: "Add a row", run: () => this._sbAddAt(e, (O(this._config, e) ?? []).length) },
        { icon: "mdi:delete-outline", label: "Remove", key: "Del", danger: !0, run: () => this._sbRemoveGroup(t, o) }
      ];
    }
    return this._actionsRest(e, t);
  }
  /** The menu of a sidebar's own part on top: a new row under it, removed / hidden where it can be. */
  _actionsTop(e, t) {
    return O(this._config, e)?.panel ? [t, { icon: "mdi:delete-outline", label: "Remove", key: "Del", danger: !0, run: () => this._sbRemoveGroup(e, "__panel") }] : this._sbOwnTop(e) ? [t, { icon: "mdi:delete-outline", label: "Remove", key: "Del", danger: !0, run: () => this._sbSetOwn(e, !1) }] : [t];
  }
  /** A sidebar's row or card (moved along its own list), else a card of the dashboard. */
  _actionsRest(e, t) {
    if (t && e[e.length - 1] !== "__sidebar") {
      const o = /* @__PURE__ */ new Set(["Move up", "Move down", "Duplicate", "Remove"]);
      return this._cardActions(e).filter((a) => o.has(a.label));
    }
    return this._cardActions(e);
  }
  _cardActions(e) {
    const t = O(this._config, e);
    if (!t || typeof e[e.length - 1] != "number") return [];
    const o = e.slice(0, -1), a = e[e.length - 1], s = (O(this._config, o) ?? []).length, n = qe(), r = zo(), l = vn(t, this._cardHass), d = pe(t), p = () => {
      this._set(this._with(e, void 0)), le(this._sel, e) && (this._sel = s > 1 ? [...o, Math.min(a, s - 2)] : o);
    }, m = (h, u) => {
      n && this._pasteClip(h, u);
    };
    return [
      { icon: "mdi:arrow-up", label: "Move up", run: () => this._move(e, o, a - 1), disabled: a === 0 },
      { icon: "mdi:arrow-down", label: "Move down", run: () => this._move(e, o, a + 2), disabled: a >= s - 1 },
      { icon: "mdi:rename-outline", label: "Rename…", key: "F2", run: () => this._startRename(e) },
      { icon: "mdi:content-duplicate", label: "Duplicate", key: "⌘D", run: () => this._insert(o, structuredClone(t), a + 1) },
      { icon: "mdi:content-copy", label: "Copy", key: "⌘C", run: () => $e([t]) },
      {
        icon: "mdi:content-cut",
        label: "Cut",
        key: "⌘X",
        run: () => {
          $e([t], !0), p();
        }
      },
      ...n ? [{ icon: "mdi:content-paste", label: "Paste after", key: "⌘V", run: () => m(o, a + 1) }] : [],
      // its look: materials, colours, fonts and icons – no entities (see look-clip)
      ...l ? [{ icon: "mdi:palette-swatch-outline", label: "Copy card look", run: () => Ro({ kind: "card", title: Y(t).title, items: Bo(l, t) }) }] : [],
      ...l && r && JSON.stringify(Mt(t, l, r)) !== JSON.stringify(t) ? [{ icon: "mdi:format-paint", label: r.kind === "card" ? "Paste look" : "Paste look on every part", run: () => this._set(this._with(e, Mt(t, l, r))) }] : [],
      ...n && d ? [{ icon: "mdi:tray-arrow-down", label: "Paste into", run: () => m([...e, ...d.at]) }] : [],
      // in a paged panel: this card starts a page of its own (or not any more)
      ...(() => {
        const h = O(this._config, o.slice(0, -1));
        return h && Ne(h, F.mode)?.pages;
      })() ? [
        {
          icon: "mdi:format-page-break",
          label: t.view_layout?.page_break ? "Don't start a new page here" : "Start a new page here",
          run: () => {
            const h = { ...t.view_layout ?? {} };
            h.page_break ? delete h.page_break : h.page_break = !0;
            const u = { ...t };
            Object.keys(h).length ? u.view_layout = h : delete u.view_layout, this._set(this._with(e, u));
          }
        }
      ] : [],
      { icon: "mdi:delete-outline", label: "Remove", key: "Del", run: p, danger: !0 }
    ];
  }
  /** The "⋮" button that opens the menu for `path`. */
  _menuBtn(e, t = "") {
    return b`<button
      class="menubtn ${t}"
      title=${c("More actions")}
      @pointerdown=${(o) => o.stopPropagation()}
      @click=${(o) => {
      o.stopPropagation();
      const a = o.currentTarget.getBoundingClientRect();
      this._menu = this._menu && I(this._menu.path, e) ? void 0 : { path: e, x: a.right, y: a.bottom + 4 };
    }}
    >
      <ha-icon .icon=${"mdi:dots-vertical"}></ha-icon>
    </button>`;
  }
  _menuView() {
    const e = this._menu;
    if (!e) return A;
    const t = this._actions(e.path).filter((s) => !s.danger);
    if (!t.length) return A;
    const o = t.length * 36 + 12, a = e.y + o > window.innerHeight - 8 ? Math.max(8, e.y - o - 40) : e.y;
    return b`<div class="ctxmenu" style="left:${Math.max(200, e.x)}px;top:${a}px" @pointerdown=${(s) => s.stopPropagation()}>
      ${t.map(
      (s) => b`<button
          class=${s.danger ? "warn" : ""}
          ?disabled=${s.disabled}
          @click=${() => {
        this._menu = void 0, s.run();
      }}
        >
          <ha-icon .icon=${s.icon}></ha-icon><span>${c(s.label)}</span>${s.key ? b`<kbd>${s.key}</kbd>` : A}
        </button>`
    )}
    </div>`;
  }
  /** The picked card's element in the preview. */
  _selEl() {
    if (!(!this._sel.length || !this._dash?.shadowRoot))
      return this._sbCardOf(this._sel) ? this._sbEl(this._sel) : this._elOf(this._sel);
  }
  /** A card's element in the preview, by its path. */
  _elOf(e) {
    if (!e.length || !this._dash?.shadowRoot) return;
    const t = (o) => {
      for (const a of o.querySelectorAll("*")) {
        if (ie.has(a)) {
          const s = this._find(ie.get(a), a);
          if (s && I(s, e)) return a;
        }
        if (a.shadowRoot) {
          const s = t(a.shadowRoot);
          if (s) return s;
        }
      }
    };
    return t(this._dash.shadowRoot);
  }
  /** Opens the tree down to the picked card and scrolls it into view in the tree, the preview and the schematic. */
  /** A room picked in a grouped dock: its branch of the tree (and the branches above it) opened, scrolled to and lit. */
  _revealRoom(e, t) {
    const o = `#${e}:${t}`;
    if (this._collapsed?.size) {
      const a = new Set(this._collapsed), s = (n, r) => {
        if (!n || typeof n != "object") return;
        if (Array.isArray(n)) return n.forEach((d, p) => s(d, [...r, p]));
        const l = $t(n);
        if (l && l.group === e && l.id === t) {
          for (let d = 1; d < r.length; d++) a.delete(JSON.stringify(r.slice(0, d)));
          a.delete(`${JSON.stringify(r.slice(0, -1))}${o}`);
        }
        for (const [d, p] of Object.entries(n)) d !== "__sources" && p && typeof p == "object" && s(p, [...r, d]);
      };
      s(this._config, []);
      for (const n of this._collapsed) {
        if (!n.endsWith(o)) continue;
        a.delete(n);
        const r = JSON.parse(n.slice(0, -o.length));
        for (let l = 1; l <= r.length; l++) a.delete(JSON.stringify(r.slice(0, l)));
      }
      a.size !== this._collapsed.size && (this._collapsed = a);
    }
    this._flashRow(`.left .node[data-room="${CSS.escape(`${e}:${t}`)}"]`);
  }
  /** The tree's row matched by `sel` brought into sight (when out of it) and lit for a moment. */
  _flashRow(e) {
    this.requestUpdate(), this.updateComplete.then(
      () => requestAnimationFrame(() => {
        const t = this.renderRoot.querySelector(e), o = t?.closest(".left");
        if (!t || !o) return;
        const a = t.getBoundingClientRect(), s = o.getBoundingClientRect();
        (a.top < Math.max(s.top, 0) || a.bottom > Math.min(s.bottom, window.innerHeight)) && t.scrollIntoView({ block: "center", inline: "nearest", behavior: "smooth" }), t.classList.remove("flash"), t.offsetWidth, t.classList.add("flash");
      })
    );
  }
  /** A pop-up's page picked in its dock: that page's branch of the tree opened and scrolled to. */
  _revealPage() {
    const e = this._popAt;
    if (e && this._collapsed?.size) {
      const t = O(this._config, e), o = t?.type === "custom:glass-popup" ? -1 : (t?.cards ?? []).findIndex((r) => r.type === "custom:glass-popup"), a = o < 0 ? e : [...e, "cards", o], s = new Set(this._collapsed);
      for (let r = 1; r <= a.length; r++) s.delete(JSON.stringify(a.slice(0, r)));
      const n = O(this._config, a);
      n && ge(n) && s.delete(JSON.stringify([...a, "pages", xe(n)])), ["bar", "pops"].forEach((r) => s.delete(r)), s.size !== this._collapsed.size && (this._collapsed = s);
    }
    this._flashRow(".left .branch.page > .node.shown");
  }
  _revealSel() {
    const e = this._sel;
    if (e.length && this._collapsed?.size) {
      const t = new Set(this._collapsed);
      for (let o = 1; o < e.length; o++)
        if (t.delete(JSON.stringify(e.slice(0, o))), typeof e[o] == "number") {
          const a = $t(O(this._config, e.slice(0, o + 1)));
          a && t.delete(`${JSON.stringify(e.slice(0, o))}#${a.group}:${a.id}`);
        }
      e[0] === "overlay" && ["bar", "pops"].forEach((o) => t.delete(o)), t.size !== this._collapsed.size && (this._collapsed = t);
    }
    requestAnimationFrame(() => {
      const t = JSON.stringify(e), o = { block: "nearest", inline: "nearest" }, a = [...this.renderRoot.querySelectorAll(".left .node[data-path], .left .node[data-sbpath]")].find((n) => (n.dataset.path ?? n.dataset.sbpath) === t), s = a?.closest(".left");
      if (a && s) {
        const n = a.getBoundingClientRect(), r = s.getBoundingClientRect();
        (n.top < Math.max(r.top, 0) || n.bottom > Math.min(r.bottom, window.innerHeight)) && a.scrollIntoView({ block: "center", inline: "nearest", behavior: "smooth" });
      }
      this._wire ? [...this.renderRoot.querySelectorAll(".wire [data-path]")].find((n) => n.dataset.path === t)?.scrollIntoView(o) : this._selEl()?.scrollIntoView(o), this._placeSelBox();
    });
  }
  _placeSelBox() {
    const e = this._wire ? void 0 : this._selEl(), t = e ? this._box(this._rect(e)) : void 0, o = this._selBox;
    (t ? !o || Math.abs(t.x - o.x) > 0.5 || Math.abs(t.y - o.y) > 0.5 || Math.abs(t.w - o.w) > 0.5 || Math.abs(t.h - o.h) > 0.5 : o) && (this._selBox = t);
    const a = this._wire || !(this._marks?.length > 1) ? [] : this._marks.filter((s) => !I(s, this._sel)).flatMap((s) => this._box(((n) => n && this._rect(n))(this._elOf(s))) ?? []);
    JSON.stringify(a) !== JSON.stringify(this._markBoxes ?? []) && (this._markBoxes = a), this._placeCover();
  }
  _placeCover() {
    const e = this._sideOpen && !this._wire ? this._sbEl([...this._sideOpen, "__sidebar"]) : void 0, t = e ? this._box(e.getBoundingClientRect()) : void 0, o = this._cover;
    (t ? !o || Math.abs(t.x - o.x) > 0.5 || Math.abs(t.y - o.y) > 0.5 || Math.abs(t.w - o.w) > 0.5 || Math.abs(t.h - o.h) > 0.5 : o) && (this._cover = t);
  }
  /** A path in a sidebar (its rows, groups, cards – or the sidebar itself). */
  _inSide(e) {
    return !!e && (!!this._sbCardOf(e) || !!this._sbCardOf([...e, 0]) || e.includes("sidebar") || e.includes("sidebar_cards"));
  }
  /** A dashboard point (the "+") under the open sidebar. */
  _coverHides(e, t, o) {
    const a = this._cover;
    return !!a && !this._inSide(o) && e >= a.x && e <= a.x + a.w && t >= a.y && t <= a.y + a.h;
  }
  /** A dashboard outline at `b` with the open sidebar cut out of it. */
  _underCover(e, t) {
    const o = this._cover;
    if (!o || this._inSide(t)) return "";
    const a = o.x - e.x, s = o.y - e.y, n = a + o.w, r = s + o.h;
    return n <= 0 || r <= 0 || a >= e.w || s >= e.h ? "" : `clip-path:path(evenodd,"M-8 -8H${e.w + 8}V${e.h + 8}H-8Z M${a} ${s}H${n}V${r}H${a}Z");`;
  }
  /* ── render ────────────────────────────────────────────────────────────── */
  /** Drag on a side panel's edge: the panel follows the pointer; the width is kept for next time. */
  _resizePane(e, t) {
    if (t.button !== 0) return;
    t.preventDefault();
    const o = t.currentTarget, a = o.parentElement;
    o.setPointerCapture(t.pointerId), o.classList.add("on");
    const s = t.clientX, n = this._panes[e], r = (d) => {
      const p = e === "tree" ? this._hideInspector ? 0 : this._panes[this._wide ? "yaml" : "insp"] : this._hideTree ? 0 : this._panes.tree, m = Math.max(Na[e], a.clientWidth - p - 360), h = d.clientX - s, u = Math.round(Math.min(m, Math.max(Na[e], n + (e === "tree" ? h : -h))));
      this._panes[e] = u, a.style.setProperty(e === "tree" ? "--tree-w" : "--insp-w", `${u}px`);
    }, l = () => {
      o.removeEventListener("pointermove", r), o.removeEventListener("pointerup", l), o.removeEventListener("pointercancel", l), o.classList.remove("on"), this._savePanes();
    };
    o.addEventListener("pointermove", r), o.addEventListener("pointerup", l), o.addEventListener("pointercancel", l);
  }
  /** A line between the layout's columns / rows dragged in the preview: its own grid on a phone, else the main one. */
  _gridResize(e) {
    const t = this._config;
    e.mode === "mobile" && t.responsive?.mobile?.grid ? this._set({ ...t, responsive: { ...t.responsive, mobile: { ...t.responsive.mobile, [e.key]: e.value } } }) : this._set({ ...t, [e.key]: e.value }), this.requestUpdate();
  }
  /** A line between a grid panel's columns / rows dragged in the preview: on a phone its own mobile sizes if it has them. */
  _panelResize(e) {
    const t = this._find(ie.get(e.panel), e.panel);
    if (!t) return;
    const o = O(this._config, t), a = e.mode === "mobile" ? o.responsive?.mobile : void 0, n = a && (e.key in a || "layout" in a || "columns" in a || "rows" in a) ? { ...o, responsive: { ...o.responsive, mobile: { ...a, [e.key]: e.value } } } : { ...o, [e.key]: e.value };
    this._set(this._with(t, n)), this._sel = t, this.requestUpdate();
  }
  /** A card's edge dragged in a line / column panel: its view_layout width / height (on a phone its own mobile one if it has it). */
  _cardResize(e) {
    const t = this._find(ie.get(e.card), e.card);
    if (!t) return;
    const o = O(this._config, t), a = (l) => {
      const d = { ...l ?? {} };
      return e.value === void 0 ? delete d[e.key] : (d[e.key] = e.value, delete d.grow), Object.keys(d).length ? d : void 0;
    }, s = (l, d) => {
      const { view_layout: p, ...m } = l;
      return d ? { ...m, view_layout: d } : m;
    }, n = e.mode === "mobile" ? o.responsive?.mobile : void 0, r = n?.view_layout ? { ...o, responsive: { ...o.responsive, mobile: s(n, a(n.view_layout)) } } : s(o, a(o.view_layout));
    this._set(this._with(t, r)), this._sel = t, this.requestUpdate();
  }
  _resetPane(e) {
    this._panes[e] = po[e], this._savePanes(), this.requestUpdate();
  }
  _savePanes() {
    try {
      localStorage.setItem(Ra, JSON.stringify(this._panes));
    } catch {
    }
  }
  _device(e) {
    const t = this._popOpen, o = t && this._popAt && le(this._sel, this._popAt);
    ho(e, Lt()[e]), t && this._reopen(t, !!o), this._sel.length && O(this._config, this._sel) === void 0 && (this._sel = []), this.requestUpdate();
  }
  /** A screen size: mobile below the dashboard's mobile breakpoint, tablet / computer above. */
  _setSize(e, t, o) {
    e = Math.round(Math.min(3840, Math.max(240, e || 0))), t = Math.round(Math.min(2400, Math.max(240, t || 0)));
    const a = this._config, s = e < (a.breakpoints?.mobile ?? a.breakpoint ?? 700) ? "mobile" : "tablet";
    try {
      localStorage.setItem(zi, JSON.stringify({ ...Lt(), [s]: { w: e, h: t, name: o } }));
    } catch {
    }
    s !== F.mode ? this._device(s) : (ho(s, { w: e, h: t }), this.requestUpdate());
  }
  _sizeBar() {
    const { w: e, h: t } = Es(F.mode), o = Lt()[F.mode]?.name, a = (p) => p.w === e && p.h === t, s = St.findIndex((p) => a(p) && p.name === o), n = To(), r = o === at && n.w === e && n.h === t, l = r ? -2 : s >= 0 ? s : St.findIndex(a), d = (p, m, h) => b`<input type="number" title=${c(h)} .value=${String(p)} min="240" max="3840" @change=${(u) => m(Number(u.target.value))} />`;
    return b`<span class="size">
      <select
        title=${c("Device")}
        @change=${(p) => {
      const m = Number(p.target.value), h = m === -2 ? { ...To(), name: at } : St[m];
      h && this._setSize(h.w, h.h, h.name);
    }}
      >
        <option value="-2" ?selected=${r}>${c(at)} (${n.w} × ${n.h})</option>
        ${St.map((p, m) => b`<option value=${m} ?selected=${m === l}>${c(p.name)}</option>`)}
        <option value="-1" ?selected=${l === -1} disabled>${c("Custom size")}</option>
      </select>
      ${d(e, (p) => this._setSize(p, t), "Width (px)")}<span class="x">×</span>${d(t, (p) => this._setSize(e, p), "Height (px)")}
      <button class="icon small" title=${c("Rotate")} @click=${() => this._setSize(t, e)}><ha-icon .icon=${"mdi:phone-rotate-landscape"}></ha-icon></button>
      <select
        class="zoom ${Math.abs(this._pvZoom - 1) > 5e-3 ? "scaled" : ""}"
        title=${c("Preview scale – 100 % is the device's real size")}
        @change=${(p) => this._setZoom(p.target.value)}
      >
        <option value="fit" ?selected=${this._zoomPick === void 0}>${c("Fit")} (${Math.round(this._pvZoom * 100)} %)</option>
        ${Ma.map((p) => b`<option value=${p} ?selected=${this._zoomPick === p}>${Math.round(p * 100)} %</option>`)}
      </select>
    </span>`;
  }
  /** The preview's scale: a fixed one (larger than the stage scrolls), or "fit" to the width. */
  _setZoom(e) {
    this._zoomPick = e === "fit" ? void 0 : Number(e);
    try {
      this._zoomPick === void 0 ? localStorage.removeItem(co) : localStorage.setItem(co, String(this._zoomPick));
    } catch {
    }
    this._dash?.setPreviewZoom(this._zoomPick), this.requestUpdate();
  }
  /**
   * A glass pop-up with pages in the tree: its own cards (over every page), then each page as a branch
   * of its own with its cards – the one shown in the preview marked. A page's row shows that page.
   */
  _pageNodes(e, t, o, a) {
    const s = xe(e);
    return b`${Array.isArray(e.cards) && e.cards.length ? a(e.cards, [...t, "cards"], o) : A}
    ${e.pages.map((n, r) => {
      const l = [...t, "pages", r], d = JSON.stringify(l), p = n.cards ?? [], m = r === s;
      return b`<div class="branch page">
        <div class="node group ${m ? "shown" : ""}" style="--depth:${o}" title=${c("Show it in the preview")} @click=${() => this._showPage(t, r)}>
          ${this._twisty(d)}
          <ha-icon .icon=${String(n.icon ?? "mdi:book-open-page-variant-outline")}></ha-icon>
          <span class="label"><b>${String(n.name ?? `${c("Page")} ${r + 1}`)}</b><small>${c("Page")} · ${p.length} ${c(p.length === 1 ? "card" : "cards")}</small></span>
          ${m ? b`<span class="badge">${c("Shown")}</span>` : A}
        </div>
        ${this._isOpen(d) ? a(p, [...l, "cards"], o + 1) : A}
      </div>`;
    })}`;
  }
  /** A page of the glass pop-up at `p` shown in the preview: the pop-up picked (its Pages first), opened on it. */
  _showPage(e, t) {
    const o = O(this._config, e);
    if (!o || !ge(o)) return;
    ut = t, this._index = void 0, da("glass-popup", ["pages"]);
    const a = this._popOfSel(e);
    a && a === this._popOpen && this._showPopup(a), this._sel = e, this.requestUpdate();
  }
  /** A card on a pop-up's page picked (in the tree): that page shown in the preview. */
  _pageOfSel(e) {
    for (let t = e.length - 2; t > 0; t--) {
      if (e[t] !== "pages" || typeof e[t + 1] != "number") continue;
      const o = O(this._config, e.slice(0, t));
      return !ge(o) || xe(o) === e[t + 1] ? !1 : (ut = e[t + 1], this._index = void 0, !0);
    }
    return !1;
  }
  _isOpen(e) {
    return !this._collapsed?.has(e);
  }
  /** All branches open, or all rolled up. */
  _foldAll(e) {
    this._collapsed = e ? new Set(this._foldKeys) : /* @__PURE__ */ new Set();
    try {
      localStorage.setItem("glass-studio-collapsed", JSON.stringify([...this._collapsed]));
    } catch {
    }
  }
  _toggle(e) {
    const t = new Set(this._collapsed ?? []);
    t.has(e) ? t.delete(e) : t.add(e), this._collapsed = t;
    try {
      localStorage.setItem("glass-studio-collapsed", JSON.stringify([...t]));
    } catch {
    }
  }
  /** The chevron of a branch that can roll up; an empty slot keeps rows aligned. */
  _twisty(e) {
    if (!e) return b`<span class="tw"></span>`;
    this._foldKeys.add(e);
    const t = this._isOpen(e);
    return b`<button
      class="tw"
      title=${c(t ? "Collapse" : "Expand")}
      @pointerdown=${(o) => o.stopPropagation()}
      @click=${(o) => {
      o.stopPropagation(), this._toggle(e);
    }}
    >
      <ha-icon .icon=${t ? "mdi:chevron-down" : "mdi:chevron-right"}></ha-icon>
    </button>`;
  }
  _row(e, t, o, a, s, n) {
    const r = I(a, this._sel), l = typeof a[a.length - 1] == "number", d = l ? a.slice(0, -1) : void 0, p = l ? a[a.length - 1] : 0, m = d ? O(this._config, d)?.length ?? 0 : 0, h = d && this._drop && I(this._drop.list, d) ? this._drop.i === p ? "before" : this._drop.i === p + 1 && p === m - 1 ? "after" : "" : "", u = l && !!n?.draggable, g = u && !!this._marks?.some((y) => I(y, a));
    return b`<div
      class="node ${r || g ? "on" : ""} ${h} ${this._tdrag && this._inDrag(this._tdrag.path, a) ? "dragging" : ""}"
      style="--depth:${s}"
      data-path=${JSON.stringify(a)}
      @click=${(y) => {
      this._tclick || (u && y.shiftKey ? this._markTo(a) : u && (this._marking || y.metaKey || y.ctrlKey) ? this._mark(a) : this._sel = a);
    }}
      @dblclick=${() => u && !this._marking && this._startRename(a)}
      @pointerdown=${(y) => {
      !n?.draggable || y.button !== 0 || (this._tpress = { path: a, label: e, x: y.clientX, y: y.clientY });
    }}
    >
      ${this._twisty(n?.fold)}
      <ha-icon .icon=${u && this._marking ? g ? "mdi:checkbox-marked" : "mdi:checkbox-blank-outline" : o}></ha-icon>
      <span class="label"><b>${e}</b>${t ? b`<small>${t}</small>` : A}</span>
      ${(n?.badges ?? []).map((y) => b`<span class="badge">${y}</span>`)}
      ${u && !this._marking && !(g && this._marks.length > 1) ? b`<span class="rowtools">
            ${this._actions(a).filter((y) => y.icon === "mdi:arrow-up" || y.icon === "mdi:arrow-down" || y.danger).map(
      (y) => b`<button
                  class="menubtn ${y.danger ? "warn" : ""}"
                  title=${c(y.label)}
                  ?disabled=${y.disabled}
                  @pointerdown=${(w) => w.stopPropagation()}
                  @click=${(w) => {
        w.stopPropagation(), y.run();
      }}
                >
                  <ha-icon .icon=${y.icon}></ha-icon>
                </button>`
    )}
          </span>` : A}
    </div>`;
  }
  /** The tree row under the pointer → where the dragged node would go. */
  _treeTarget(e) {
    const t = this._tdrag.path, o = e.composedPath().find((p) => p instanceof HTMLElement && p.classList.contains("node") && this.renderRoot.contains(p));
    if (!o?.dataset.path) return;
    const a = JSON.parse(o.dataset.path), s = o.getBoundingClientRect(), n = (e.clientY - s.top) / s.height, r = typeof a[a.length - 1] == "number";
    if (!a.length) return;
    if (!r) return { list: a, i: n < 0.5 ? 0 : O(this._config, a)?.length ?? 0 };
    if (this._inDrag(t, a)) return;
    const l = pe(O(this._config, a));
    if (l && n > 0.25 && n < 0.75) return { list: [...a, ...l.at], i: l.list.length, into: !0 };
    const d = a[a.length - 1];
    return { list: a.slice(0, -1), i: n < 0.5 ? d : d + 1 };
  }
  /** The rooms a dock (or tabs) of the dashboard picks in `group`: their names and icons, in its order. */
  _roomNames(e) {
    const t = [], o = (a) => {
      if (!(!a || typeof a != "object")) {
        if (Array.isArray(a)) return a.forEach(o);
        if (a.group === e && Array.isArray(a.items))
          for (const s of a.items) s?.id !== void 0 && !t.some((n) => n.id === String(s.id)) && t.push({ id: String(s.id), name: s.name ?? String(s.id), icon: s.icon });
        Object.values(a).forEach(o);
      }
    };
    return o(this._config), t;
  }
  _pagesOf(e) {
    const t = this._pgCache.get(e);
    if (t !== void 0) return t ?? void 0;
    const o = this._pagesFound(e);
    return this._pgCache.set(e, o ?? null), o;
  }
  _pagesFound(e) {
    const t = this._dash?.shadowRoot;
    if (!t) return;
    const o = [], a = (p, m) => {
      for (const h of p.querySelectorAll("*"))
        h.localName === "glass-panel" && h._paged && o.push(h), h.shadowRoot && m < 8 && a(h.shadowRoot, m + 1);
    };
    a(t, 0);
    const s = JSON.stringify(e), n = o.find((p) => p._config?.cards === e || JSON.stringify(p._config?.cards) === s), r = n?._starts;
    if (!n || !r || r.length < 2) return;
    const l = /* @__PURE__ */ new Map(), d = /* @__PURE__ */ new Set();
    for (const p of n._children) {
      if (!p.isConnected || !p.offsetHeight) continue;
      const m = ie.get(p), h = m && JSON.stringify(m), u = e.find((y) => !d.has(y) && (y === m || JSON.stringify(y) === h));
      if (!u) continue;
      d.add(u);
      let g = 0;
      for (; g + 1 < r.length && p.offsetTop >= r[g + 1]; ) g++;
      l.set(u, g);
    }
    return l;
  }
  /** A picked card of another room (or page): the preview switches to it. */
  _showRoomOf(e) {
    for (let a = e.length; a > 0; a--) {
      const s = $t(O(this._config, e.slice(0, a)));
      s && wt(s.group) !== s.id && vt(s.group, s.id);
    }
    const t = O(this._config, e), o = O(this._config, e.slice(0, -1));
    !t || !Array.isArray(o) || setTimeout(() => {
      this._pgCache = /* @__PURE__ */ new WeakMap();
      const a = this._pagesOf(o)?.get(t);
      a !== void 0 && this._dash && Xt(Zt(this._dash), a);
    }, 650);
  }
  _tree() {
    const e = (t, o, a, s) => {
      const n = t.map((l) => $t(l)), r = n.find(Boolean)?.group;
      if (!s && r && n.filter((l) => l?.group === r).length >= 2) {
        const l = this._roomNames(r), d = [...new Set(n.filter((u) => u?.group === r).map((u) => u.id))].sort((u, g) => {
          const y = l.findIndex((v) => v.id === u), w = l.findIndex((v) => v.id === g);
          return (y < 0 ? 999 : y) - (w < 0 ? 999 : w);
        }), p = wt(r) ?? l[0]?.id, m = this._pagesOf(t), h = t.filter((u, g) => n[g]?.group !== r);
        return [
          ...d.map((u) => {
            const g = l.find((S) => S.id === u), y = t.filter((S, E) => n[E]?.group === r && n[E].id === u), w = `${JSON.stringify(o)}#${r}:${u}`, v = u === p, x = v && m ? [...new Set(y.map((S) => m.get(S) ?? 0))].sort((S, E) => S - E) : [];
            return b`<div class="branch room">
              <div class="node group ${v ? "shown" : ""}" data-room=${`${r}:${u}`} style="--depth:${a}" @click=${() => vt(r, u)} title=${c("Show it in the preview")}>
                ${this._twisty(w)}
                <ha-icon .icon=${g?.icon ?? "mdi:door"}></ha-icon>
                <span class="label"><b>${g?.name ?? u}</b><small>${y.length} ${c(y.length === 1 ? "card" : "cards")}</small></span>
                ${v ? b`<span class="badge">${c("Shown")}</span>` : A}
              </div>
              ${this._isOpen(w) ? x.length > 1 ? x.map(
              (S) => b`<div class="node group page" style="--depth:${a + 1}" @click=${() => this._dash && Xt(Zt(this._dash), S)}>
                          <span class="tw"></span><ha-icon .icon=${"mdi:book-open-page-variant-outline"}></ha-icon>
                          <span class="label"><b>${c("Page")} ${S + 1}</b></span>
                        </div>
                        ${e(t, o, a + 2, (E) => y.includes(E) && (m.get(E) ?? 0) === S)}`
            ) : e(t, o, a + 1, (S) => y.includes(S)) : A}
            </div>`;
          }),
          ...h.length ? e(t, o, a, (u) => h.includes(u)) : []
        ];
      }
      return t.map((l, d) => {
        if (s && !s(l)) return A;
        const p = [...o, d], m = Y(l), h = pe(l), u = this._drop?.into && h && I(this._drop.list, [...p, ...h.at]) ? "into" : "", g = this._sbTree(l, p, a + 1), y = h || g !== A ? JSON.stringify(p) : void 0, w = !y || this._isOpen(y);
        return b`<div class="branch ${u}">
          ${this._row(...Be(l, m), m.icon, p, a, { badges: m.badges, draggable: !0, fold: y })}
          ${h && w ? ge(l) ? this._pageNodes(l, p, a + 1, e) : e(h.list, [...p, ...h.at], a + 1) : A}
          ${w ? g : A}
        </div>`;
      });
    };
    return b`<div class="tree">
      <div class="tree-tools">
        <button
          class=${this._marking ? "on" : ""}
          title=${c("Pick several cards (also ⌘ / Ctrl or Shift + click)")}
          @click=${() => this._marking ? this._endMarks() : this._startMarks()}
        >
          <ha-icon .icon=${"mdi:checkbox-multiple-marked-outline"}></ha-icon>${c("Select")}
        </button>
        <button title=${c("Expand all")} @click=${() => this._foldAll(!1)}><ha-icon .icon=${"mdi:unfold-more-horizontal"}></ha-icon></button>
        <button title=${c("Collapse all")} @click=${() => this._foldAll(!0)}><ha-icon .icon=${"mdi:unfold-less-horizontal"}></ha-icon></button>
      </div>
      ${this._row(c("Dashboard"), c("Layout, look, sizes"), "mdi:view-dashboard-outline", [], 0)}
      ${this._areas().map((t) => {
      if (t.name === "overlay") return A;
      const o = c(Ce[t.name.replace(/^areas\./, "")]?.[0] ?? t.name.replace(/^areas\./, "")), a = O(this._config, t.path) ?? [];
      return b`<div class="area">
          ${this._row(o, `${a.length} ${c(a.length === 1 ? "card" : "cards")}`, "mdi:view-grid-outline", t.path, 0, {
        badges: t.own ? [c(De[F.mode])] : [],
        fold: JSON.stringify(t.path)
      })}
          ${this._isOpen(JSON.stringify(t.path)) ? e(a, t.path, 1) : A}
        </div>`;
    })}
      ${this._overlayTree(e)}
    </div>`;
  }
  /** The preview's "+": cards added where it is. */
  _addHere(e) {
    const t = this._addAt;
    !t || !e.length || (this._addAt = void 0, this._plus = void 0, t.group ? this._groupAdd(t.group, e[0]) : this._insert(t.list, e[0], t.i), this._insertRest(e.slice(1)));
  }
  _addPicker(e) {
    const t = (o) => {
      this._picker = void 0, this._insert(e, o[0]), this._insertRest(o.slice(1));
    };
    return this._choices((o) => t([o]), t);
  }
  _sources() {
    const e = this._config, t = e.responsive?.[F.mode]?.overlay_source, o = t === null ? void 0 : t ?? e.overlay_source;
    return o ? Array.isArray(o) ? o : [o] : [];
  }
  async _loadSources() {
    const e = this._sources(), t = JSON.stringify(e);
    if (t === this._srcKey || !this.hass) return;
    this._srcKey = t;
    const o = [], a = this.standalone ? void 0 : this.lovelace?.urlPath ?? (this.haDialog && this._panel()?.lovelace?.urlPath);
    this._dashList ??= await ke(this.hass).catch(() => []);
    const s = {};
    for (const n of e) {
      const r = await Ia(this.hass, n).catch(() => {
      }) ?? [], l = this._dashList.find((d) => d.url === n.dashboard)?.mode === "storage" && n.dashboard !== a;
      if (l && !this._config.__sources?.[n.dashboard]) {
        const d = await Se(this.hass, n.dashboard).catch(() => {
        });
        d && (s[n.dashboard] = d, this._srcBase[n.dashboard] = JSON.stringify(d));
      }
      o.push({
        label: `${n.dashboard}${n.view !== void 0 ? ` / ${n.view}` : ""}`,
        url: `/${n.dashboard}/${n.view ?? ""}`,
        dashboard: n.dashboard,
        src: n,
        editable: l && !!(s[n.dashboard] ?? this._config.__sources?.[n.dashboard]),
        items: r.map((d) => Q(d) ? { ...Q(d), card: d } : void 0).filter(Boolean)
      });
    }
    t === this._srcKey && (Object.keys(s).length && this._attachSources(s), this._srcPops = o);
  }
  /** Pop-up dashboards into the config (and its history, so undo keeps them) – not a change of its own. */
  _attachSources(e) {
    const t = (o) => ({ ...o, __sources: { ...o.__sources ?? {}, ...e } });
    this._config = t(this._config), this._past = this._past.map(t), this._future = this._future.map(t), this._sent = this._main();
  }
  /** The lists of the opened pop-up dashboards that hold pop-ups (only the views the source names). */
  _srcLists(e) {
    const t = [];
    for (const [o, a] of Object.entries(this._config.__sources ?? {})) {
      if (e && e.dashboard !== o) continue;
      const s = e && (e.views ?? (e.view !== void 0 ? [e.view] : void 0));
      (a.views ?? []).forEach((n, r) => {
        s && !s.some((l) => l === r || l === n.path || l === n.title || String(l) === String(r)) || (Array.isArray(n.cards) && t.push({ url: o, list: n.cards, path: ["__sources", o, "views", r, "cards"] }), Array.isArray(n.sections) && t.push({ url: o, list: n.sections, path: ["__sources", o, "views", r, "sections"] }));
      });
    }
    return t;
  }
  /** "#hash" links used anywhere but in the pop-ups themselves (dock, actions, menus). */
  _usedLinks() {
    const e = (t) => Array.isArray(t) ? t.map(e) : !t || typeof t != "object" ? t : Q(t) ? null : Object.fromEntries(Object.entries(t).map(([o, a]) => [o, e(a)]));
    return new Set(JSON.stringify(e(this._main())).match(/#[A-Za-z0-9_-]+/g) ?? []);
  }
  /** What a pop-up shows: a standalone pop-up's own `cards`, or the cards after it in its stack. */
  _popContent(e) {
    if (ge(e)) return [...e.cards ?? [], ...e.pages[xe(e)]?.cards ?? []];
    if ((e.type === "custom:bubble-card" || e.type === "custom:glass-popup") && Array.isArray(e.cards)) return e.cards;
    const t = Array.isArray(e.cards) ? e.cards : [], o = t.findIndex((s) => Q(s));
    if (o < 0) return [];
    const a = t[o];
    return ge(a) ? this._popContent(a) : (a.type === "custom:bubble-card" || a.type === "custom:glass-popup") && Array.isArray(a.cards) ? a.cards : t.slice(o + 1);
  }
  /**
   * Shows a pop-up in the preview: its content drawn in a sheet over the dashboard
   * (inside it, so it gets the dashboard's look). Bubble Card opens its pop-ups from
   * the URL, which HA rewrites while editing – so the studio draws them itself.
   */
  _showPopup(e) {
    const t = this._popPath(e), o = (t ? O(this._config, t) : void 0) ?? this._srcPops?.flatMap((W) => W.items).find((W) => W.hash === e)?.card, a = F.mode === "mobile", s = this._dash?.shadowRoot, n = s?.querySelector(a ? ".pv-frame.phone" : ".pv-screen") ?? s?.querySelector(".dash");
    if (!o || !n) return;
    const r = Q(o), l = r.card;
    let d = this._popOpen === e ? n.querySelector(":scope > .glass-studio-pop") : null;
    if (!d) {
      this._popOpen !== e && (ut = 0), this._closePopup(), d = document.createElement("div"), d.className = "glass-studio-pop";
      const W = document.createElement("div");
      W.className = "pop-body", W.style.cssText = "display:flex;flex-direction:column;gap:14px", d.appendChild(W), getComputedStyle(n).position === "static" && (n.style.position = "relative"), this._dash.style.setProperty("--glass-grips", "none"), d.style.setProperty("--glass-grips", "block"), n.appendChild(d);
    }
    const p = d.querySelector(":scope > .pop-body"), m = l.type === "custom:glass-popup", h = (W, H) => W === void 0 || W === "" ? H : /^-?\d+(\.\d+)?$/.test(String(W)) ? `${W}px` : String(W), u = m ? h(l.top, "0px") : String((a ? l.margin_top_mobile : l.margin_top_desktop) ?? "0px"), g = a ? "100%" : `min(100%, ${m ? h(l.width, "540px") : l.width_desktop ?? "540px"})`, y = Math.min(100, Math.max(0, Number(l.background_opacity ?? (this._sbDark() ? 74 : 80)))) / 100, w = m ? this._sbDark() ? `rgba(36, 36, 40, ${y})` : `rgba(255, 255, 255, ${y})` : `color-mix(in srgb, ${l.bg_color ?? "var(--card-background-color, #fff)"} ${l.bg_opacity ?? 88}%, transparent)`, v = m ? zs(l.glass_tint) : void 0, x = v ? `linear-gradient(rgba(${v.rgb}, ${v.a}), rgba(${v.rgb}, ${v.a})), `.repeat(l.glass ? 2 : 1) : "", S = m ? `${Number(l.background_blur ?? 30) || 0}px` : `${parseFloat(l.bg_blur ?? 10) || 0}px`, E = m && l.fit === "screen" && !a ? { l: 0, t: n.scrollTop, w: n.offsetWidth, h: n.clientHeight, radius: "0px", pad: void 0 } : void 0;
    this._dash?.toggleAttribute("pv-cover", !!E);
    const B = E ?? (m && l.fit === "dashboard" && !a ? this._popFit(n) : void 0), T = m ? h(l.radius, B?.radius ?? "30px") : l.border_radius ?? "32px", P = B ? `left:${B.l}px;top:${B.t}px;width:${B.w}px;height:${B.h}px;padding:${B.pad ?? "18px"};border-radius:${T};` : `left:50%;top:max(0px, ${/^-?\d+$/.test(u) ? `${u}px` : u});bottom:0;transform:translateX(-50%);width:${g};padding:18px;border-radius:${T} ${T} 0 0;`;
    d.style.cssText = `position:absolute;z-index:50;${P}box-sizing:border-box;overflow:auto;scrollbar-width:none;background:${x}${w};-webkit-backdrop-filter:blur(${S});backdrop-filter:blur(${S});border:1px solid ${this._sbDark() ? "rgba(255,255,255,.16)" : "rgba(255,255,255,.7)"};box-shadow:0 -6px 40px rgba(0,0,0,.2);color:${m ? this._sbDark() ? "#fff" : "#1c1c1e" : "var(--primary-text-color)"}`;
    const D = a && m ? n.querySelector(":scope > .pv-bar:not(.pv-top)") : null;
    D && (d.style.paddingBottom = `${18 + D.offsetHeight}px`);
    const C = this._popContent(o), L = B, N = m ? Rs(ge(l) ? { ...l, cards: C } : l, this._cardHass, { mode: F.mode, fill: !!L, reuse: this._popEls }) : void 0, M = N?.els ?? Bs(C, this._cardHass, { nested: !1, glass: "frosted", mode: F.mode, reuse: this._popEls });
    if (N && (p.style.cssText = N.box.style.cssText, L || (p.style.height = "")), m && l.header_sticky !== !1) {
      const W = C[0], H = W?.type !== "custom:glass-popup-header", X = parseFloat(H ? String(W?.gap ?? 14) : p.style.gap) || 0;
      !H && M[0] && (M[0].style.marginBottom = ""), d.style.setProperty("--glass-popup-header-gap", `${6 - X}px`);
    }
    d.glassPopup = this;
    const q = new Set(M);
    for (const W of [...p.children]) q.has(W) || W.remove();
    if ((m ? l.header !== !1 : l.show_header !== !1) && !JSON.stringify(C).includes('"custom:glass-popup-header"')) {
      const W = document.createElement("div");
      W.className = "pop-head", W.style.cssText = "display:flex;align-items:center;gap:10px;font-size:20px;font-weight:600";
      const H = document.createElement("ha-icon");
      H.icon = r.icon ?? "mdi:window-maximize";
      const X = document.createElement("span");
      X.textContent = r.name ?? e, W.append(H, X), p.appendChild(W);
    }
    for (const W of M) p.appendChild(W);
    if (!M.length) {
      const W = document.createElement("div");
      W.style.cssText = "opacity:.7;padding:30px;text-align:center;border:2px dashed rgba(127,127,127,.4);border-radius:16px", W.textContent = c("This pop-up has no cards yet – add them in its settings."), p.appendChild(W);
    }
    const U = this._cardHass;
    U && Ko(M, U), this._popEls = M, this._popOpen = e, this._lendPop(e, l), requestAnimationFrame(() => d.isConnected && (this._popTop = Math.max(8, d.getBoundingClientRect().top - 44))), this._popAt = t;
  }
  /**
   * After the device changed: the same pop-up again, as this device has it (its own view of the
   * source may still be loading – then once it is). A pick inside the old one moves to the new one.
   */
  _reopen(e, t, o = 0) {
    requestAnimationFrame(() => {
      const a = this._popPath(e), s = this._srcKey !== JSON.stringify(this._sources()) || this._sources().some((n) => !this._srcPops?.some((r) => r.dashboard === n.dashboard));
      if (!a && s && o < 40) return void setTimeout(() => this._reopen(e, t, o + 1), 150);
      if (this._closePopup(), !a && !this._srcPops?.some((n) => n.items.some((r) => r.hash === e))) {
        t && (this._sel = []);
        return;
      }
      t && a && (this._sel = a), this._showPopup(e);
    });
  }
  /**
   * A glass-popup over the dashboard (fit: dashboard) in the preview: the box of the dashboard's areas,
   * in the coordinates of the element it is drawn in, and its panel's corners and edge (as on the dashboard).
   */
  _popFit(e) {
    const t = this._dash, a = [...t?.shadowRoot?.querySelectorAll("section.area") ?? []].filter((h) => !h.closest(".overlay")).map((h) => h.getBoundingClientRect()).filter((h) => h.width && h.height);
    if (!a.length) return;
    const s = e.getBoundingClientRect(), n = e.offsetWidth ? s.width / e.offsetWidth : 1, r = Math.min(...a.map((h) => h.left)), l = Math.min(...a.map((h) => h.top)), d = Math.max(...a.map((h) => h.right)), p = Math.min(s.bottom, Math.max(...a.map((h) => h.bottom))), m = t?._areaShell?.();
    return { l: (r - s.left) / n, t: (l - s.top) / n + e.scrollTop, w: (d - r) / n, h: (p - l) / n, radius: m?.radius, pad: m?.pad };
  }
  /** A pop-up's place: this dashboard's own overlay, else an opened pop-up dashboard. */
  _popPath(e) {
    const t = this._areas().find((s) => s.name === "overlay"), a = (t ? O(this._config, t.path) ?? [] : []).findIndex((s) => Q(s)?.hash === e);
    if (t && a >= 0) return [...t.path, a];
    for (const s of this._sources().flatMap((n) => this._srcLists(n))) {
      const n = s.list.findIndex((r) => Q(r)?.hash === e);
      if (n >= 0) return [...s.path, n];
    }
  }
  /** The list a pop-up's cards are in: a standalone pop-up's `cards`, else its stack's (after the pop-up card). */
  _popList(e) {
    const t = O(this._config, e);
    if (ge(t)) return [...e, "pages", xe(t), "cards"];
    if ((t?.type === "custom:bubble-card" || t?.type === "custom:glass-popup") && Array.isArray(t.cards)) return [...e, "cards"];
    const o = Array.isArray(t?.cards) ? t.cards : [], a = o.findIndex((n) => Q(n)), s = o[a];
    return ge(s) ? [...e, "cards", a, "pages", xe(s), "cards"] : (s?.type === "custom:bubble-card" || s?.type === "custom:glass-popup") && Array.isArray(s.cards) ? [...e, "cards", a, "cards"] : [...e, "cards"];
  }
  /** The pop-up a picked node belongs to (the pop-up itself or anything in it). */
  _popOfSel(e) {
    const t = this._areas().find((n) => n.name === "overlay"), o = t && le(e, t.path) && e.length > t.path.length, a = e[0] === "__sources";
    if (!o && !a) return;
    const s = o ? t.path.length + 1 : 6;
    if (!(e.length < s))
      return Q(O(this._config, e.slice(0, s)) ?? {})?.hash;
  }
  /** The preview's bottom dock lent to the shown pop-up, as on the dashboard: its pages (picked: that
   *  page shown and edited here), or the pop-ups of its theme (bottom_menu: popups – that one shown). */
  _lendPop(e, t) {
    const a = t.type === "custom:glass-popup" ? Dt(t) : void 0, s = a?.kind === "pages" || a?.kind === "dots", n = a?.kind === "popups";
    if (a?.kind === "periods")
      return Ms(this._cardHass), lt({
        owner: this,
        studio: !0,
        items: a.periods.map((p) => ({ id: p, name: qs(p) })),
        current: () => Is(this._cardHass, a.source, a.periods).kind,
        pick: (p) => Ws(a.source, { kind: p, offset: 0 }),
        subscribe: (p) => Vo(Ns(a.source), p)
      });
    const r = { current: () => {
    }, pick: () => {
    }, subscribe: () => () => {
    } };
    if (a?.kind === "hidden") return lt({ owner: this, studio: !0, hidden: !0, items: [], ...r });
    if (a?.kind === "select") {
      const p = a.group, m = () => {
        if (this._popOpen !== e) return;
        const h = (Ys(p) ?? []).map((g) => ({ id: g.id, name: g.name ?? g.id })), u = () => {
          const g = wt(p);
          return h.some((y) => y.id === g) ? g : h[0]?.id;
        };
        lt({
          owner: this,
          studio: !0,
          hidden: h.length < 2,
          items: h,
          current: u,
          pick: (g) => vt(p, g),
          subscribe: (g) => {
            const y = Vo(p, g), w = Js(p, () => m());
            return () => (y(), w());
          }
        });
      };
      return m();
    }
    if (a?.kind === "buttons") {
      const p = () => this._cardHass;
      return lt({
        owner: this,
        studio: !0,
        items: a.buttons.map((m, h) => ({ id: String(h), name: m.name })),
        current: () => {
          const m = p() ? a.buttons.findIndex((h) => h.active !== void 0 && Hs(h.active, p())) : -1;
          return m < 0 ? void 0 : String(m);
        },
        pick: () => {
        },
        subscribe: () => () => {
        }
      });
    }
    if (!s && !n) return Yo(this);
    const l = (p) => `#${String(p).replace(/^#/, "")}`;
    let d;
    lt({
      owner: this,
      studio: !0,
      dots: a?.kind === "dots" && F.mode !== "mobile" ? l(e) : void 0,
      items: s ? t.pages.map((p, m) => ({ id: String(m), name: String(p.name ?? m + 1) })) : a.popups.map((p) => ({ id: l(p.hash), name: String(p.name ?? p.hash) })),
      current: () => s ? String(xe(t)) : e,
      pick: (p) => {
        if (s) {
          if (Number(p) === xe(t)) return;
          ut = Number(p), this._index = void 0, this._showPopup(e), this.requestUpdate(), d?.(), this._revealPage();
        } else if (p !== e && (this._popPath(p) || this._srcPops?.some((m) => m.items.some((h) => h.hash === p)))) {
          const m = this._popPath(p);
          m && (this._sel = m), this._showPopup(p);
        }
      },
      subscribe: (p) => (d = p, () => d = void 0)
    });
  }
  _closePopup() {
    Yo(this), this._popOpen = void 0, this._popAt = void 0, this._popEls = [], this._dash?.style.removeProperty("--glass-grips"), this._dash?.removeAttribute("pv-cover"), this._dash?.shadowRoot?.querySelectorAll(".glass-studio-pop").forEach((e) => e.remove());
  }
  /** The card a node belongs to when it is that card's sidebar ([…card, "__sidebar"]) or one of its rows ([…card, "pills", 2]). */
  /**
   * Where the node's sidebar rows live (its "holder") when it is a sidebar ([…holder, "__sidebar"]) or one of its rows
   * ([…holder, "pills", 2]): an appliance / a tile itself, another glass card's `sidebar` ([…card, "sidebar"]).
   */
  _sbCardOf(e) {
    if (e[e.length - 1] === "__sidebar" || e[e.length - 1] === "__panel") return this._sbHolderOk(e.slice(0, -1)) ? e.slice(0, -1) : void 0;
    if (e.length >= 2 && Ke.includes(String(e[e.length - 1]))) return this._sbHolderOk(e.slice(0, -1)) ? e.slice(0, -1) : void 0;
    if (e.length < 3 || typeof e[e.length - 1] != "number" || !Ke.includes(String(e[e.length - 2]))) return;
    const t = e.slice(0, -2);
    return this._sbHolderOk(t) ? t : void 0;
  }
  /** An appliance or a tile: the rows of its sidebar on the card itself. */
  _sbCapable(e) {
    return !!e && !Array.isArray(e) && /glass-(appliance|tile)$/.test(String(e.type ?? ""));
  }
  /** A glass card that opens a sidebar of its own (`sidebar_opens`, its content in `sidebar`). */
  _sbGeneric(e) {
    return !e || Array.isArray(e) || this._sbCapable(e) ? !1 : !!customElements.get(String(e.type ?? "").replace(/^custom:/, ""))?.sidebarCapable;
  }
  /** A path that holds a sidebar's rows. */
  _sbHolderOk(e) {
    return this._sbCapable(O(this._config, e)) ? !0 : e[e.length - 1] === "sidebar" && this._sbGeneric(O(this._config, e.slice(0, -1)));
  }
  /** Where a card's sidebar rows live (none: it has no sidebar). */
  /** The add modal over the sidebar, open on its cards (glass, Home Assistant, HACS – as on the dashboard). */
  _sbAddCard(e) {
    this._showSidebar(e);
    const t = this._sbEl([...e, "__sidebar"]), o = t ? this._box(t.getBoundingClientRect()) : void 0;
    this._addAt = { list: [...e, this._sbCardsKey(e)], i: -1, x: o ? o.x + o.w / 2 : 400, y: o ? o.y + 80 : 200 };
  }
  _sbHolderOf(e) {
    const t = O(this._config, e);
    return this._sbCapable(t) ? e : this._sbGeneric(t) ? [...e, "sidebar"] : void 0;
  }
  /** The card a sidebar's holder belongs to. */
  _sbOwner(e) {
    return e[e.length - 1] === "sidebar" && this._sbGeneric(O(this._config, e.slice(0, -1))) ? e.slice(0, -1) : e;
  }
  /** What its list of whole cards is called: a glass card's own sidebar "cards", an appliance's / a tile's "sidebar_cards". */
  _sbCardsKey(e) {
    return I(this._sbOwner(e), e) ? "sidebar_cards" : "cards";
  }
  /** A row the template had and no entity was found for (whole cards never are). */
  _sbMissing(e, t) {
    return !me.includes(e) && !t.entity && !t.action && !t.home_connect && !t.close && !t.open_sidebar;
  }
  /** A row's icon. */
  _sbIcon(e, t) {
    return me.includes(e) ? Y(t).icon : t.icon ?? [...ae, he].find((o) => o.name === e)?.icon ?? "mdi:circle-small";
  }
  /** Its rows: [list, index, row] in the order the sidebar shows them. */
  _sbRows(e) {
    const t = [];
    for (const o of Ke) (e[o] ?? []).forEach((a, s) => t.push({ list: o, i: s, row: typeof a == "string" ? { entity: a } : a }));
    return t;
  }
  /** The kind's template not laid out yet (a card written by hand): offered in its sidebar's settings. */
  _sbTemplate(e) {
    return String(e.type).endsWith("glass-appliance") && e.sidebar !== "lists" && !!_o[e.kind ?? ""];
  }
  /**
   * What the sidebar shows, as the dashboard shows it – and what its card on top is picked as: a card of its own or
   * the appliance's own sidebar ("__panel", one block), a Home Connect appliance's programs ("programs:0"); the rows
   * the card adds under it, each to pick.
   */
  _sbConfig(e) {
    const t = this._sbConfigBase(e);
    return { ...t, config: js(t.config, Fs(e, e.type ? "panel_" : "")) };
  }
  _sbConfigBase(e) {
    const t = {};
    for (const n of Ke) (e[n] ?? []).length && n !== "programs" && !me.includes(n) && (t[n] = e[n]);
    const o = [...e.cards ?? [], ...e.sidebar_cards ?? []];
    o.length && (t.cards = o);
    const a = "custom:glass-device-panel";
    if (e.panel) return { config: { type: a, card: e.panel, ...t }, top: "__panel" };
    const s = String(e.type).endsWith("glass-appliance");
    if (s && e.sidebar === "lists") {
      const n = Qe(this._cardHass, e);
      if (n) return { config: { ...uo(n, e), ...o.length ? { cards: o } : {} }, top: "programs:0" };
    }
    if (s) {
      const n = { ...e };
      for (const l of Ke) delete n[l];
      delete n.sidebar_cards;
      const r = Qe(this._cardHass, n);
      if (r) return { config: { type: a, card: uo(r, n), ...t }, top: "__panel" };
    }
    return { config: { type: a, ...t }, top: "programs:0" };
  }
  /** Where a sidebar's own keys sit: a glass card's in its `sidebar` (plain), an appliance's / a tile's on the card ("panel_"). */
  _sbPre(e) {
    return e[e.length - 1] === "sidebar" ? "" : "panel_";
  }
  /** Its parts top to bottom, as it shows them (its `order`, the rest after in their usual order). */
  _sbOrder(e) {
    const o = ((O(this._config, e) ?? {})[`${this._sbPre(e)}order`] ?? []).filter((a) => Jo.includes(a));
    return [.../* @__PURE__ */ new Set([...o, ...Jo])];
  }
  /** The parts a sidebar shows, in its order: what the card shows by itself, each group of rows, its cards. */
  _sbParts(e) {
    const t = O(this._config, e) ?? {}, o = [], a = (n) => (t[n] ?? []).length, s = (n) => `${n} ${c(n === 1 ? "row" : "rows")}`;
    for (const n of this._sbOrder(e))
      if (n === "top")
        this._sbHasTop(t) || this._sbOwnTop(e) ? o.push({ part: n, path: [...e, "__panel"], label: this._sbLabel([...e, "__panel"]), sub: c(t.panel ? "A card of its own" : this._sbOwnTop(e) ? "What the card shows by itself" : "What the appliance shows by itself"), icon: t.panel ? Y(t.panel).icon : "mdi:dock-right" }) : this._sbConfigBase(t).top === "programs:0" && a("programs") && o.push({ part: n, path: [...e, "programs", 0], label: this._sbLabel([...e, "programs", 0]), sub: c(he.title), icon: he.icon ?? "mdi:play-box-outline" });
      else if (n === "cards") {
        const r = this._sbCardsKey(e);
        a(r) && o.push({ part: n, path: [...e, r, 0], label: c("Cards"), sub: `${a(r)} ${c(a(r) === 1 ? "card" : "cards")}`, icon: "mdi:card-multiple-outline" });
      } else {
        const r = n === "selects" && !a("selects") ? "numbers" : n, l = n === "selects" ? a("selects") + a("numbers") : a(r), d = ae.find((p) => p.name === r);
        l && o.push({ part: n, path: [...e, r], label: this._sbLabel([...e, r]), sub: s(l), icon: d?.icon ?? "mdi:view-agenda-outline" });
      }
    return a("footer") && o.push({ part: "footer", path: [...e, "footer"], label: this._sbLabel([...e, "footer"]), sub: s(a("footer")), icon: "mdi:dock-bottom" }), o;
  }
  /** A sidebar's own keys written (an empty value: the key removed; a glass card's `sidebar` left with nothing: gone). */
  _sbSetKeys(e, t) {
    const o = { ...O(this._config, e) ?? {} };
    for (const [a, s] of Object.entries(t))
      s === void 0 || s === "" || s === null || Array.isArray(s) && !s.length ? delete o[a] : o[a] = s;
    this._set(this._with(e, Object.keys(o).length || this._sbPre(e) ? o : void 0));
  }
  /** A part of the sidebar one place up / down (the parts it shows, in its `order`). */
  _sbMovePart(e, t, o) {
    const a = this._sbParts(e).map((r) => r.part).filter((r) => r !== "footer"), s = a.indexOf(t), n = s + o;
    s < 0 || n < 0 || n >= a.length || ([a[s], a[n]] = [a[n], a[s]], this._sbSetKeys(e, { [`${this._sbPre(e)}order`]: a }));
  }
  /** The "Move up / down" of a sidebar's part (its own part, a group of rows) in the menus. */
  _sbPartMoves(e, t) {
    const o = this._sbParts(e), a = o.findIndex((n) => I(n.path, t) || n.part === "selects" && I([...e, "selects"], t) || n.part === "selects" && I([...e, "numbers"], t));
    if (a < 0 || o.length < 2) return [];
    const s = o[a].part;
    return [
      { icon: "mdi:arrow-up", label: "Move up", run: () => this._sbMovePart(e, s, -1), disabled: a === 0 },
      { icon: "mdi:arrow-down", label: "Move down", run: () => this._sbMovePart(e, s, 1), disabled: a === o.length - 1 }
    ];
  }
  /** The appliance's own sidebar is shown on top (a card of its own, or its machine's). */
  /** A glass card with a sidebar of its own (Air's details, Lights' settings, Alarms' list): shown on top, the rows under it – as on the dashboard. */
  _sbOwnTop(e) {
    return this._sbOwnable(e) && O(this._config, e)?.own !== !1;
  }
  /** The card has a sidebar of its own (shown, or hidden with `own: false`). */
  _sbOwnable(e) {
    if (!e || e[e.length - 1] !== "sidebar") return !1;
    const t = O(this._config, e.slice(0, -1));
    return !!(t && customElements.get(String(t.type ?? "").replace(/^custom:/, "")))?.hasOwnSidebar?.(t);
  }
  /** The card's own part of its sidebar shown or hidden (`own: false`); the rows under it stay. */
  _sbSetOwn(e, t) {
    const o = { ...O(this._config, e) ?? {} };
    t ? delete o.own : o.own = !1, this._set(this._with(e, Object.keys(o).length ? o : void 0)), this._sel = [...e, "__sidebar"];
  }
  /** The add chooser for a new row under the part on top (as its "+"). */
  _sbAddBelowTop(e) {
    const t = this._sbEl([...e, "__panel"]), o = t ? this._rect(t) : void 0, a = o ? this._box(new DOMRect(o.left + o.width / 2, o.bottom + 4, 0, 0)) : void 0;
    this._addAt = { list: [...e, "pills"], i: -1, x: a?.x ?? 400, y: a?.y ?? 200 };
  }
  _sbOwnPart(e) {
    const t = O(this._config, e), o = JSON.stringify([e, t]);
    if (this._sideOwn?.key === o) return this._sideOwn;
    let a = this._elOf(e);
    !a?.ownSidebar && t && (a = document.createElement(String(t.type ?? "").replace(/^custom:/, "")), a.setConfig(t), a.hass = this._cardHass);
    const s = a?.ownSidebar?.();
    return this._sideOwn = { key: o, el: s?.el, title: s?.title }, this._sideOwn;
  }
  _sbHasTop(e) {
    return !!e.panel || String(e.type).endsWith("glass-appliance") && e.sidebar !== "lists" && !!Qe(this._cardHass, e);
  }
  _sbItemKey(e) {
    return typeof e[e.length - 1] == "number" ? `${e[e.length - 2]}:${e[e.length - 1]}` : void 0;
  }
  /*
   * The open sidebar's rows and groups take part in the preview's editing like cards: _cards() returns them,
   * so the hover, the outline of the pick, the trash and "⋮" buttons, the "+" and dragging are the dashboard's own.
   */
  /** The open sidebar's rows / groups under the pointer, innermost first. */
  _sbHits(e) {
    const t = this._sideOpen, o = [];
    if (!t) return o;
    for (const a of e.composedPath())
      if (a instanceof HTMLElement) {
        if (a.classList.contains("glass-studio-side")) break;
        if (a.dataset.row === "__panel") o.push({ el: a, path: [...t, "__panel"] });
        else if (a.dataset.row) {
          const [s, n] = a.dataset.row.split(":");
          o.push({ el: a, path: [...t, s, Number(n)] });
        } else a.dataset.group && o.push({ el: a, path: [...t, a.dataset.group] });
      }
    return o;
  }
  /** The element of a sidebar's row, group or the sidebar itself. */
  _sbEl(e) {
    const t = this._dash?.shadowRoot?.querySelector("glass-sheet.glass-studio-side"), o = e[e.length - 1];
    if (!t || o === "__sidebar") return t?.shadowRoot?.querySelector(".sheet") ?? t;
    const a = this._sidePanel?.shadowRoot;
    if (a)
      return o === "__panel" ? a.querySelector('[data-row="__panel"]') ?? void 0 : typeof o == "number" ? a.querySelector(`[data-row="${e[e.length - 2]}:${o}"]`) ?? void 0 : a.querySelector(`[data-group="${o}"]`) ?? a.querySelector(`[data-row^="${o}:"]`)?.parentElement ?? void 0;
  }
  /** A row's / group's name, for labels. */
  _sbLabel(e) {
    const t = e[e.length - 1];
    if (t === "__panel") {
      const r = O(this._config, e.slice(0, -1));
      return r?.panel ? Y(r.panel).title : this._sbOwnTop(e.slice(0, -1)) && this._sbOwnPart(e.slice(0, -2)).title || c("Its own sidebar");
    }
    const o = String(typeof t == "number" ? e[e.length - 2] : t), a = [...ae, he].find((r) => r.name === o);
    if (typeof t != "number") return c(a?.title ?? (me.includes(o) ? "Cards" : o));
    const s = O(this._config, e);
    if (me.includes(o) && s && typeof s == "object") return String(s.name ?? s.title ?? Y(s).title);
    const n = typeof s == "string" ? { entity: s } : s ?? {};
    return String(n.name ?? (n.entity ? this._cardHass?.states[n.entity]?.attributes.friendly_name ?? n.entity : c(a?.title ?? o)));
  }
  /** The rows of a sidebar's list as they show: their boxes, by index. */
  _sbRects(e) {
    const t = this._sidePanel?.shadowRoot, o = (O(this._config, e) ?? []).length, a = String(e[e.length - 1]);
    return [...Array(o).keys()].map((s) => {
      const n = t?.querySelector(`[data-row="${a}:${s}"]`);
      return n ? n.getBoundingClientRect() : void 0;
    });
  }
  /** The "+" in a sidebar: at a row's edge along its list, or in the gaps of a group. */
  _sbGapAt(e, t) {
    const o = t.path[t.path.length - 1];
    if (o === "__panel") {
      const d = this._rect(t.el);
      if (e.clientY < d.bottom - Math.min(16, d.height / 4)) return;
      const p = this._box(new DOMRect(d.left + d.width / 2, d.bottom + 4, 0, 0));
      return { list: [...t.path.slice(0, -1), "pills"], i: -1, x: p.x, y: p.y };
    }
    if (typeof o != "number") {
      const d = t.path;
      return this._gapPlus(e, d, this._sbRects(d), Ve.includes(String(o)) ? "grid" : "column", () => this._rect(t.el));
    }
    const a = this._rect(t.el), s = this._parentLayout(t.path) === "row", n = Math.min(16, (s ? a.width : a.height) / 3), r = this._edgeAt(e, t, a);
    return !r || r.group ? void 0 : (s ? e.clientX < a.left + n || e.clientX > a.right - n : e.clientY < a.top + n || e.clientY > a.bottom - n) ? r : void 0;
  }
  /** Where a dragged sidebar row would go: before / after a row of its own list (null: not over the sidebar). */
  _sbTargetAt(e, t, o, a) {
    if (!this._sbCardOf(a)) return null;
    const s = t.slice(0, -1), n = a[a.length - 1];
    if (typeof n != "number") {
      if (!I(a, s)) return;
      const m = this._gapPlus(e, s, this._sbRects(s), Ve.includes(String(n)) ? "grid" : "column", () => this._rect(o));
      if (!m) return;
      const h = this._rect(o), u = this._box(h), g = Ve.includes(String(n)) ? { x: m.x - 2, y: m.y - 12, w: 4, h: 24 } : { x: u.x, y: m.y - 2, w: u.w, h: 4 };
      return { list: s, i: m.i, line: g, label: `${c("Into")} ${this._sbLabel(a)}` };
    }
    if (!I(a.slice(0, -1), s)) return;
    const r = this._rect(o), l = this._parentLayout(a) === "row", d = l ? (e.clientX - r.left) / r.width > 0.5 : (e.clientY - r.top) / r.height > 0.5, p = l ? this._box(new DOMRect((d ? r.right : r.left) - 2, r.top, 4, r.height)) : this._box(new DOMRect(r.left, (d ? r.bottom : r.top) - 2, r.width, 4));
    return { list: s, i: d ? n + 1 : n, line: p, label: `${c(d ? "After" : "Before")} ${this._sbLabel(a)}` };
  }
  /** A group of the sidebar removed: every list it shows. */
  _sbRemoveGroup(e, t) {
    const o = O(this._config, e) ?? {}, a = { ...o };
    if (t === "__panel") {
      delete a.panel, this._set(this._with(e, a)), this._sel = [...e, "__sidebar"];
      return;
    }
    for (const s of lo(t, o)) delete a[s];
    String(o.type).endsWith("glass-appliance") && (a.sidebar = "lists"), this._set(this._with(e, a)), this._sel = [...e, "__sidebar"];
  }
  /** A new row of a sidebar's list at `i`, picked. */
  _sbAddAt(e, t) {
    const o = this._sbCardOf(e), a = String(e[e.length - 1]), s = [...ae, he].find((r) => r.name === a), n = [...O(this._config, e) ?? []];
    n.splice(t, 0, s ? s.create() : { entity: "" }), this._plus = void 0, this._sbSet(o, a, n, [...e, t]);
  }
  /** The hover's buttons: inside its top edge, above it when it is too small to hold them. */
  _toolsTop(e) {
    return e.h < 56 ? e.y - 34 : e.y + 8;
  }
  /** The right edge of a dashboard card's "⋮" and trash: left of the open sidebar when it covers them (none: no room left). */
  _toolsRight(e, t) {
    const o = e.x + e.w;
    if (!this._coverHides(o - 40, this._toolsTop(e) + 16, t ?? []) && !this._coverHides(o - 76, this._toolsTop(e) + 16, t ?? [])) return o;
    const a = this._cover.x - 4;
    return a - 80 >= e.x ? a : void 0;
  }
  /** The add modal in a sidebar: what kind of row – one of the list the "+" sits in goes right there, another at the end of its own. */
  /** The dock's "+" opened: a new page by name, or a button for a pop-up the dock has no button for yet. */
  _dockChoices(e) {
    const t = O(this._config, e), o = new Set((t?.items ?? []).map((s) => String(s.link ?? s.tap_action?.navigation_path ?? ""))), a = t?.group ? [] : this._allPops().filter((s) => !o.has(s.hash));
    return b`<div class="hint">${c(t?.group ? "A new room in the dock: show cards in it with a condition on the dock's group (Visibility)." : "A new glass pop-up and its button in the dock.")}</div>
      <div class="newpop">
        <input
          placeholder=${c("Name, e.g. Kitchen")}
          .value=${this._newPop ?? ""}
          @input=${(s) => this._newPop = s.target.value}
          @keydown=${(s) => s.key === "Enter" && this._dockAdd(e)}
        />
        <button class="done" ?disabled=${!(this._newPop ?? "").trim()} @click=${() => this._dockAdd(e)}>${c("Create")}</button>
      </div>
      ${a.length ? b`<div class="add-sub">${c("Or a button for a pop-up there is")}</div>
            <div class="add-list">
              ${a.map(
      (s) => b`<button class="add-item" @click=${() => this._dockAdd(e, s)}>
                  <ha-icon .icon=${s.icon ?? "mdi:window-maximize"}></ha-icon><span>${s.name ?? s.hash}</span><code>${s.hash}</code>
                </button>`
    )}
            </div>` : A}`;
  }
  _sbChoices(e) {
    const t = this._sbCardOf([...e.list, 0]), o = e.i >= 0 ? String(e.list[e.list.length - 1]) : "", a = O(this._config, t) ?? {}, s = this._sbCardsKey(t), n = (l) => {
      this._addAt = void 0, this._plus = void 0;
      const d = [...a[s] ?? []], p = o === s ? e.i : d.length, m = Da(d), h = m && (wt(Pt(m), m.default) ?? m.tabs[0]?.id);
      d.splice(p, 0, m && h && !l.visibility && l.type !== "custom:glass-tabs" ? Ea(l, m, String(h)) : l), this._sbSet(t, s, d, [...t, s, p]);
    };
    if (me.includes(o)) return b`${this._choices((l) => n(l))}`;
    const r = [...ae].sort((l, d) => l.name === o ? -1 : d.name === o ? 1 : 0);
    return b`<div class="sbpicks">
      ${r.map(
      (l) => b`<button
          class="sbpick"
          @click=${() => {
        this._addAt = void 0, this._plus = void 0, this._sbAddAt([...t, l.name], l.name === o ? e.i : (a[l.name] ?? []).length);
      }}
        >
          <ha-icon .icon=${l.icon ?? "mdi:plus"}></ha-icon><b>${c(l.title)}</b><small>${l.hint ? c(l.hint) : ""}</small>
        </button>`
    )}
    </div>
    <div class="pane-title sub">${c("Or a card")}</div>
    ${this._choices((l) => n(l))}`;
  }
  /**
   * The card's sidebar over the preview: the dashboard's own (glass-sheet, inline in the preview) – from the right,
   * on a phone from the bottom, by day or by night as the preview – its rows to pick, move and add as cards.
   */
  _showSidebar(e) {
    const t = this._sbOwner(e), o = O(this._config, t), a = o ? O(this._config, e) ?? {} : void 0, s = F.mode === "mobile", n = this._dash?.shadowRoot, r = n?.querySelector(s ? ".pv-frame.phone" : ".pv-screen") ?? n?.querySelector(".dash");
    if (!a || !r) return;
    this._popOpen && this._closePopup();
    const d = this._sbOwnTop(e) ? this._sbOwnPart(t) : void 0, p = this._sbPre(e), m = String(a[`${p}title`] ?? (p ? void 0 : o.sidebar_title) ?? d?.title ?? o.name ?? o.title ?? this._cardHass?.states[o.entity]?.attributes.friendly_name ?? c("Sidebar")), h = a[`${p}icon`];
    let u = r.querySelector(":scope > glass-sheet.glass-studio-side");
    if (!u || !I(this._sideOpen ?? [], e)) {
      u?.remove();
      const v = document.createElement("glass-device-panel");
      v.studio = !0, v.setAttribute("glass-inherited", ""), v.setAttribute("glass", "none"), v.style.setProperty("--g-text", "inherit"), v.style.setProperty("--g-text-2", "inherit"), this._sidePanel = v, u = document.createElement("glass-sheet"), u.className = "glass-studio-side", u.opts = {
        inline: !0,
        side: !0,
        // an empty sidebar: the one way in (with rows, a "+" at their edges adds)
        render: () => {
          const x = this._sideOpen && (O(this._config, this._sideOpen) ?? {}), S = !!x && !this._sbRows(x).length && !this._sbHasTop(x) && !this._sbOwnTop(this._sideOpen);
          return b`${v}${S ? b`<button
                class="side-add"
                style="width:100%;padding:12px;border-radius:18px;border:1.5px dashed color-mix(in srgb,currentColor 30%,transparent);background:none;color:inherit;font:inherit;font-size:14px;cursor:pointer"
              >
                ${c("+ Add to the sidebar")}
              </button>` : A}`;
        }
      }, getComputedStyle(r).position === "static" && (r.style.position = "relative"), r.appendChild(u);
    }
    const g = !u.opts.title;
    Object.assign(u.opts, { title: m, icon: h, phone: s, dark: this._sbDark(), host: this._elOf(t), ...$l, ...Us(a, p) }), g && setTimeout(() => this._placeSelBox(), 420), u.requestUpdate();
    const y = this._sidePanel;
    y.hass = this._cardHass, y.selected = this._sbItemKey(this._sel);
    const w = this._sbConfig(a);
    y.topKey = d?.el ? "__panel" : w.top, y.topEl = d?.el, y.cardsKey = this._sbCardsKey(e), y.setConfig(w.config), y.requestUpdate(), this._sideOpen = e;
  }
  /** Night in the preview (its day / night switch, else the dashboard's own). */
  _sbDark() {
    return this._pvDark ?? !!this._dash?.hasAttribute?.("dark");
  }
  /** The open sidebar follows the preview's day / night. */
  _sbTheme() {
    const e = this._dash?.shadowRoot?.querySelector("glass-sheet.glass-studio-side");
    !e || e.opts.dark === this._sbDark() || (e.opts.dark = this._sbDark(), e.requestUpdate(), this._sidePanel?.requestUpdate?.());
  }
  _closeSidebar() {
    this._sideOpen = void 0, this._sidePanel = void 0, this._sideOwn = void 0, this._cover = void 0, this._dash?.shadowRoot?.querySelectorAll("glass-sheet.glass-studio-side").forEach((e) => e.close());
  }
  /** Writes the card's row at `list`/`i` (undefined removes it); the pick follows. */
  _sbSet(e, t, o, a) {
    const s = O(this._config, e) ?? {}, n = { ...s, [t]: o };
    o.length || delete n[t], String(s.type).endsWith("glass-appliance") && (n.sidebar = "lists"), this._set(this._with(e, n)), a && (this._sel = a);
  }
  /** The tree's "Sidebar" branch under a card: its rows, picked, reordered by dragging, removed. */
  _sbTree(e, t, o) {
    const a = this._sbHolderOf(t);
    if (!a) return A;
    const s = O(this._config, a) ?? {}, n = this._sbOwnTop(a);
    if (!I(a, t) && !e.sidebar_opens && !this._sbRows(s).length && !this._sbOwnable(a)) return A;
    const r = this._sbRows(s), l = String(s.type).endsWith("glass-appliance"), d = this._sbHasTop(s) || n;
    if (I(a, t) && !r.length && !d && !(l && this._sbTemplate(s))) return A;
    const p = `sb:${JSON.stringify(a)}`, h = !!this._sbCardOf(this._sel) && le(this._sel, a) || !!this._collapsed?.has(p), u = r.filter((y) => this._sbMissing(y.list, y.row)).length, g = [...a, "__sidebar"];
    return b`<div class="branch sb">
      <div class="node ${I(this._sel, g) ? "on" : ""}" style="--depth:${o}" data-sbpath=${JSON.stringify(g)} @click=${() => this._sel = g}>
        <button
          class="tw"
          title=${c(h ? "Collapse" : "Expand")}
          @click=${(y) => {
      y.stopPropagation(), this._toggle(p);
    }}
        >
          <ha-icon .icon=${h ? "mdi:chevron-down" : "mdi:chevron-right"}></ha-icon>
        </button>
        <ha-icon .icon=${"mdi:dock-right"}></ha-icon>
        <span class="label"><b>${c("Sidebar")}</b><small>${d && !r.length ? this._sbLabel([...a, "__panel"]) : `${r.length} ${c(r.length === 1 ? "row" : "rows")}`}</small></span>
        ${u ? b`<span class="badge warn">${u} ${c("not found")}</span>` : A}
      </div>
      ${h ? this._sbTreeSeq(a, r, d).map((y) => {
      if (y === "top")
        return b`<div class="node sbrow ${I(this._sel, [...a, "__panel"]) ? "on" : ""}" style="--depth:${o + 1}" data-sbpath=${JSON.stringify([...a, "__panel"])} @click=${() => this._sel = [...a, "__panel"]}>
                <span class="tw"></span>
                <ha-icon .icon=${s.panel ? Y(s.panel).icon : "mdi:dock-right"}></ha-icon>
                <span class="label"><b>${this._sbLabel([...a, "__panel"])}</b><small>${c(s.panel ? "A card of its own" : n ? "What the card shows by itself" : "What the appliance shows by itself")}</small></span>
              </div>`;
      const { list: w, i: v, row: x } = y, S = [...a, w, v], E = this._sbMissing(w, x), B = [...ae, he].find((P) => P.name === w), T = this._sbDrag && I(this._sbDrag.card, a) && this._sbDrag.list === w;
      return b`<div
              class="node sbrow ${I(this._sel, S) ? "on" : ""}"
              style="--depth:${o + 1}"
              data-sbpath=${JSON.stringify(S)}
              draggable="true"
              @click=${() => this._sel = S}
              @dragstart=${(P) => {
        this._sbDrag = { card: a, list: w, i: v }, P.dataTransfer?.setData("text/plain", "");
      }}
              @dragend=${() => this._sbDrag = void 0}
              @dragover=${(P) => T && P.preventDefault()}
              @drop=${(P) => {
        P.preventDefault();
        const D = this._sbDrag;
        if (this._sbDrag = void 0, !D || !T || D.i === v) return;
        const C = [...s[w] ?? []], [L] = C.splice(D.i, 1);
        C.splice(v, 0, L), this._sbSet(a, w, C, [...a, w, v]);
      }}
            >
              <span class="tw"></span>
              <ha-icon .icon=${this._sbIcon(w, x)}></ha-icon>
              <span class="label"><b>${this._sbLabel(S)}</b><small>${c(B?.title ?? (me.includes(w) ? "Card" : w))}</small></span>
              ${E ? b`<span class="badge warn">${c("Not found")}</span>` : A}
              <span class="rowtools">
                <button class="menubtn" title=${c("Up")} ?disabled=${v === 0} @click=${(P) => (P.stopPropagation(), this._sbMove(a, w, v, -1))}><ha-icon .icon=${"mdi:arrow-up"}></ha-icon></button>
                <button class="menubtn" title=${c("Down")} ?disabled=${v === (s[w] ?? []).length - 1} @click=${(P) => (P.stopPropagation(), this._sbMove(a, w, v, 1))}><ha-icon .icon=${"mdi:arrow-down"}></ha-icon></button>
                <button class="menubtn warn" title=${c("Remove")} @click=${(P) => (P.stopPropagation(), this._sbRemove(a, w, v))}><ha-icon .icon=${"mdi:delete-outline"}></ha-icon></button>
              </span>
            </div>`;
    }) : A}
    </div>`;
  }
  /** What can be added to a sidebar: a group of rows of each kind, or a card. */
  _sbPicks(e, t) {
    return b`<div class="sbpicks">
      ${ae.map(
      (o) => b`<button
          class="sbpick"
          @click=${() => {
        const a = [...t[o.name] ?? [], o.create()];
        this._sbSet(e, o.name, a, [...e, o.name, a.length - 1]);
      }}
        >
          <ha-icon .icon=${o.icon ?? "mdi:plus"}></ha-icon><b>${c(o.title)}</b><small>${o.hint ? c(o.hint) : ""}</small>
        </button>`
    )}
      <button class="sbpick" @click=${() => this._sbAddCard(e)}>
        <ha-icon .icon=${"mdi:card-plus-outline"}></ha-icon><b>${c("Card")}</b><small>${c("Any card – glass, Home Assistant or HACS")}</small>
      </button>
    </div>`;
  }
  /**
   * The sidebar as a panel, in sections as a panel's settings: what is in it (picked, moved, removed, added),
   * its window (title, icon, the edge it comes from), its layout (one column) and its appearance (the levels of
   * glass: the window, its cards and wells, its controls). `extra`: what goes on top of "Content" (a template).
   */
  _sbPartsView(e, t, o = A) {
    const a = this._sbParts(e), s = a.filter((D) => D.part !== "footer").length, n = this._sbPre(e), r = O(this._config, e) ?? {}, l = (D) => D.part === "top" ? this._actions(D.path).some((C) => C.danger) : D.part !== "cards", d = (D) => {
      D.part === "top" ? this._actions(D.path).find((C) => C.danger)?.run() : this._sbRemoveGroup(e, String(D.path[D.path.length - 1]));
    }, p = (D) => D.map(([C, L]) => ({ value: C, label: c(L) })), m = (D, C, L = {}) => {
      const N = { ...L };
      for (const M of D) r[n + M] !== void 0 && (N[M] = r[n + M]);
      return b`<ha-form
        .hass=${this._cardHass}
        .data=${N}
        .schema=${At(C)}
        .computeLabel=${(M) => M.label ? c(String(M.label)) : ""}
        .computeHelper=${(M) => M.helper ? c(String(M.helper)) : ""}
        @value-changed=${(M) => {
        M.stopPropagation();
        const q = M.detail.value, U = {};
        for (const W of D) JSON.stringify(q[W]) !== JSON.stringify(N[W]) && (U[n + W] = q[W] === "" || q[W] === L[W] ? void 0 : q[W]);
        Object.keys(U).length && this._sbSetKeys(e, U);
      }}
      ></ha-form>`;
    }, h = (D, C, L, N, M = !1) => b`<ha-expansion-panel outlined class="sbsec" .header=${c(D)} .secondary=${L} ?expanded=${M}>
        <ha-icon slot="leading-icon" .icon=${C}></ha-icon>
        <div class="sbsec-body">${N}</div>
      </ha-expansion-panel>`, u = [
      ["liquid", "Liquid glass (WebGL)"],
      ["dark-liquid", "Dark liquid glass (WebGL, Apple Home sidebar)"],
      ["frosted", "Frosted glass"],
      ["light", "Light glass (no live blur)"],
      ["flat", "No blur"],
      ["solid", "Solid (fastest)"],
      ["home", "Home (Apple Home look)"],
      ["none", "None (no glass)"]
    ], g = [
      ["glass", "glass_tint", "The window", "The sidebar's own glass, behind everything in it.", "Its own glass"],
      ["tile_glass", "tile_tint", "Cards and groups", "The cards in it and the boxes around groups of rows and graphs.", "On the window"],
      ["control_glass", "control_tint", "Buttons and chips", "Buttons, choices, values, switches and − / + – also in its cards.", "As they are"]
    ], y = (D, C) => c(u.find(([L]) => L === D)?.[1] ?? C), w = ([D, C, L, N, M]) => {
      const q = r[n + C], U = [y(r[n + D], M), q?.color ? `${c("color")} ${q.strength ?? 30} %` : ""].filter(Boolean).join(" · "), W = { type: r[n + D] ?? "", color: q?.color, strength: q?.strength ?? 30 }, H = [{ name: n + D, selector: { select: { options: [{ value: "" }, ...u.map(([Z]) => ({ value: Z }))] } } }, { name: n + C, tint: !0 }], X = (Z) => {
        const ee = gt(r, H, Z);
        this._sbSetKeys(e, { [n + D]: ee[n + D], [n + C]: ee[n + C] });
      };
      return b`<ha-expansion-panel outlined class="sblevel" .header=${c(L)} .secondary=${U}>
        ${fo(c(L), H, r, X)}
        <div class="hint">${c(N)}</div>
        <ha-form
          .hass=${this._cardHass}
          .data=${W}
          .schema=${At([
        { name: "type", label: "Glass", selector: { select: { mode: "dropdown", options: [{ value: "", label: c(M) }, ...p(u)] } } },
        {
          type: "grid",
          name: "",
          schema: [
            { name: "color", label: "Colour", selector: { color_rgb: {} } },
            { name: "strength", label: "Strength", selector: { number: { min: 0, max: 100, step: 5, mode: "slider", unit_of_measurement: "%" } } }
          ]
        }
      ])}
          .computeLabel=${(Z) => Z.label ? c(String(Z.label)) : ""}
          @value-changed=${(Z) => {
        Z.stopPropagation();
        const ee = Z.detail.value;
        this._sbSetKeys(e, {
          [n + D]: ee.type || void 0,
          [n + C]: Array.isArray(ee.color) && Number(ee.strength) > 0 ? { color: ee.color, strength: Number(ee.strength) } : void 0
        });
      }}
        ></ha-form>
        ${q?.color ? b`<button class="link" @click=${() => this._sbSetKeys(e, { [n + C]: void 0 })}>${c("Remove color")}</button>` : A}
      </ha-expansion-panel>`;
    }, v = [["stretch", "Stretch"], ["start", "Start"], ["center", "Center"], ["end", "End"]], x = [["start", "Start"], ["center", "Center"], ["end", "End"], ["space-between", "Space between"], ["space-evenly", "Space evenly"]], S = r[n + "gap"], E = r[n + "side"] === "left" ? "left" : "right", B = b`${o}
      ${a.length ? b`<div class="sbparts">
            ${a.map(
      (D, C) => b`<div class="sbpart ${I(t, D.path) ? "on" : ""}" @click=${() => this._sel = D.path}>
                <ha-icon .icon=${D.icon}></ha-icon>
                <span class="label"><b>${D.label}</b><small>${D.sub}</small></span>
                <button class="menubtn" title=${c("Up")} ?disabled=${C === 0 || D.part === "footer"} @click=${(L) => (L.stopPropagation(), this._sbMovePart(e, D.part, -1))}><ha-icon .icon=${"mdi:arrow-up"}></ha-icon></button>
                <button class="menubtn" title=${c("Down")} ?disabled=${C >= s - 1 || D.part === "footer"} @click=${(L) => (L.stopPropagation(), this._sbMovePart(e, D.part, 1))}><ha-icon .icon=${"mdi:arrow-down"}></ha-icon></button>
                ${l(D) ? b`<button class="menubtn warn" title=${c("Remove")} @click=${(L) => (L.stopPropagation(), d(D))}><ha-icon .icon=${"mdi:delete-outline"}></ha-icon></button>` : b`<span class="menubtn-sp"></span>`}
              </div>`
    )}
          </div>` : b`<div class="hint">${c("Nothing in it yet.")}</div>`}
      ${this._sbOwnable(e) && !this._sbOwnTop(e) ? b`<button class="link" @click=${() => this._sbSetOwn(e, !0)}>
            <ha-icon .icon=${"mdi:eye-outline"}></ha-icon> ${c("Show what the card shows by itself")}
          </button>` : A}
      <div class="pane-title sub">${c("+ Add to the sidebar")}</div>
      ${this._sbPicks(e, r)}`, T = [
      [
        "Settings",
        "mdi:tune-variant",
        () => b`${h("Content", "mdi:format-list-bulleted", `${a.length} ${c(a.length === 1 ? "part" : "parts")}`, B, !0)}
          ${h(
          "Window",
          "mdi:dock-window",
          [r[n + "title"] ? String(r[n + "title"]) : "", c(E === "left" ? "From the left" : "From the right")].filter(Boolean).join(" · "),
          m(["title", "icon", "side", "header", "close_button", "header_sticky"], [
            { type: "grid", name: "", schema: [{ name: "title", label: "Title", helper: "Empty: the card's name", selector: { text: {} } }, { name: "icon", label: "Icon", selector: { icon: {} } }] },
            { name: "side", label: "Comes in from", selector: { select: { mode: "box", options: p([["right", "The right edge"], ["left", "The left edge"]]) } } },
            { name: "header", label: "Title bar", helper: "Off: a header card of your own on top instead (its × or a button with “Then close the sidebar” closes it)", selector: { boolean: {} } },
            ...r[n + "header"] === !1 ? [] : [{ type: "grid", name: "", schema: [{ name: "close_button", label: "Close button", selector: { boolean: {} } }, { name: "header_sticky", label: "Stays at the top", selector: { boolean: {} } }] }]
          ], { side: "right", header: !0, close_button: !0, header_sticky: !0 })
        )}
          ${h(
          "Size",
          "mdi:arrow-expand-horizontal",
          [`${r[n + "width"] ?? 400}${/^\d+$/.test(String(r[n + "width"] ?? 400)) ? " px" : ""}`, c(r[n + "height"] === "auto" ? "As tall as its content" : "The whole height")].join(" · "),
          m(["width", "height", "position"], [
            { name: "width", label: "Width", helper: "px, or e.g. 30vw", selector: { text: {} } },
            { name: "height", label: "Height", selector: { select: { mode: "box", options: p([["full", "The whole height"], ["auto", "As tall as its content"]]) } } },
            ...r[n + "height"] === "auto" ? [{ name: "position", label: "Where", selector: { select: { mode: "box", options: p([["top", "Top"], ["center", "Center"], ["bottom", "Bottom"]]) } } }] : []
          ], { height: "full", position: "center" })
        )}
          ${h(
          "Layout",
          "mdi:view-agenda-outline",
          `${c("One column")} · ${S ?? 14} px`,
          b`<div class="hint">${c("A column: one part under another.")}</div>
              ${m(["gap"], [{ name: "gap", label: "Gap", selector: { number: { min: 0, max: 60, mode: "box", unit_of_measurement: "px" } } }])}`
        )}
          ${h(
          "Behaviour",
          "mdi:gesture-tap",
          [
            c(r[n + "scrim"] === "none" ? "The page stays usable" : r[n + "scrim"] === "blur" ? "Blurs the page" : "Dims the page"),
            r[n + "push"] ? c("Pushes the dashboard aside") : "",
            r[n + "auto_close"] ? `${c("closes after")} ${r[n + "auto_close"]} s` : "",
            r[n + "id"] ? `#${r[n + "id"]}` : ""
          ].filter(Boolean).join(" · "),
          m(["scrim", "close_outside", "push", "auto_close", "phone", "id"], [
            { name: "scrim", label: "Behind it", selector: { select: { mode: "dropdown", options: p([["dim", "The page dimmed"], ["blur", "The page blurred"], ["none", "Nothing – the page stays usable"]]) } } },
            { type: "grid", name: "", schema: [
              { name: "close_outside", label: "A tap beside it closes it", selector: { boolean: {} } },
              { name: "push", label: "Pushes the dashboard aside", selector: { boolean: {} } }
            ] },
            { name: "auto_close", label: "Closes by itself after", helper: "Seconds untouched – e.g. on a wall tablet; empty: never", selector: { number: { min: 0, max: 3600, mode: "box", unit_of_measurement: "s" } } },
            { name: "phone", label: "On a phone", selector: { select: { mode: "dropdown", options: p([["full", "The whole screen (default)"], ["side", "From the side, as here"], ["bottom", "A sheet from the bottom"]]) } } },
            { name: "id", label: "ID", helper: "Opens it from anywhere: a button's “Open the sidebar”, the action open-sidebar or a link to #id", selector: { text: {} } }
          ], { scrim: "dim", close_outside: !0, push: !1, phone: "full" })
        )}`
      ],
      ["Appearance", "mdi:palette-outline", () => b`${g.map(w)}`],
      [
        "Advanced",
        "mdi:code-braces",
        () => b`<div class="hint">${c("How its parts sit in the column: the space around them, their width and where they gather.")}</div>
          ${m(["padding", "align", "justify", "inset", "radius"], [
          { name: "padding", label: "Padding", helper: "e.g. 0 4px", selector: { text: {} } },
          { type: "grid", name: "", schema: [
            { name: "inset", label: "From the screen's edges", helper: "px, default 12", selector: { number: { min: 0, max: 80, mode: "box", unit_of_measurement: "px" } } },
            { name: "radius", label: "Corners", helper: "px, default 30", selector: { number: { min: 0, max: 60, mode: "box", unit_of_measurement: "px" } } }
          ] },
          { type: "grid", name: "", schema: [{ name: "align", label: "Align", selector: { select: { mode: "dropdown", options: p(v) } } }, { name: "justify", label: "Justify", selector: { select: { mode: "dropdown", options: p(x) } } }] }
        ])}`
      ]
    ], P = Math.min(this._sbTab ?? 0, T.length - 1);
    return b`<div class="sbtabs" role="tablist">
        ${T.map(
      ([D, C], L) => b`<button role="tab" class="sbtab ${L === P ? "on" : ""}" aria-selected=${L === P ? "true" : "false"} @click=${() => this._sbTab = L}>
            <ha-icon .icon=${C}></ha-icon><span>${c(D)}</span>
          </button>`
    )}
      </div>
      ${T[P][2]()}`;
  }
  /** The sidebar's tree in its order: its own part ("top") where it shows, each list's rows where their part does. */
  _sbTreeSeq(e, t, o) {
    const a = [];
    for (const s of this._sbOrder(e))
      s === "top" && o && a.push("top"), a.push(...t.filter((n) => ro(n.list) === s));
    return a.push(...t.filter((s) => s.list === "footer")), a;
  }
  _sbMove(e, t, o, a) {
    const s = [...O(this._config, [...e, t]) ?? []], n = o + a;
    n < 0 || n >= s.length || ([s[o], s[n]] = [s[n], s[o]], this._sbSet(e, t, s, [...e, t, n]));
  }
  _sbRemove(e, t, o) {
    const a = (O(this._config, [...e, t]) ?? []).filter((s, n) => n !== o);
    this._sbSet(e, t, a, [...e, "__sidebar"]);
  }
  /** The settings of the sidebar (what it is, adding a row, the template) or of one of its rows. */
  _sbInspector(e) {
    const t = this._sbCardOf(e), o = O(this._config, t) ?? {}, a = String(o.kind ?? ""), s = b`<button class="link" @click=${() => this._sel = this._sbOwner(t)}><ha-icon .icon=${"mdi:arrow-left"}></ha-icon> ${c("Back to the card")}</button>`;
    if (e[e.length - 1] === "__sidebar") {
      const E = this._sbRows(o).filter((P) => !P.row.entity && !P.row.action && !P.row.home_connect && !P.row.close && !P.row.open_sidebar).length, B = Al[a], T = o[this._sbPre(t) + "side"] === "left";
      return b`<div class="pane-title"><ha-icon .icon=${T ? "mdi:dock-left" : "mdi:dock-right"}></ha-icon><span>${c("Sidebar")}</span><span class="grow"></span></div>
        ${s}
        <div class="hint">
          ${B && o.sidebar === "lists" ? c("{0}: its sidebar from a template – what the device has is filled in. A row marked “not found”: pick its entity, or delete it.").replace("{0}", c(B)) : c("A panel the card opens at the side. Click a part in the preview to change it.")}
        </div>
        ${this._sbPartsView(
        t,
        e,
        b`${this._sbTemplate(o) ? b`<button class="done sbwide" @click=${() => this._set(this._with(t, { ...o, ...go(this._cardHass, o), sidebar: "lists" }))}>
                <ha-icon .icon=${"mdi:auto-fix"}></ha-icon> ${c("Lay it out from the template")}
              </button>` : A}
          ${E && _o[a] ? b`<button class="link" @click=${() => this._set(this._with(t, Ua(this._cardHass, o)))}>
                <ha-icon .icon=${"mdi:auto-fix"}></ha-icon> ${c("Fill in again from the device")}
              </button>` : A}`
      )}`;
    }
    if (e[e.length - 1] === "__panel")
      return b`<div class="pane-title">
          <ha-icon .icon=${o.panel ? Y(o.panel).icon : "mdi:dock-right"}></ha-icon><span>${this._sbLabel(e)}</span>
          <span class="grow"></span>
          ${o.panel ? b`<button class="menubtn warn" title=${c("Remove")} @click=${() => this._sbRemoveGroup(t, "__panel")}><ha-icon .icon=${"mdi:delete-outline"}></ha-icon></button>` : this._sbOwnTop(t) ? b`<button class="menubtn warn" title=${c("Remove")} @click=${() => this._sbSetOwn(t, !1)}><ha-icon .icon=${"mdi:delete-outline"}></ha-icon></button>` : A}
        </div>
        <button class="link" @click=${() => this._sel = [...t, "__sidebar"]}><ha-icon .icon=${"mdi:arrow-left"}></ha-icon> ${c("Sidebar")}</button>
        <div class="hint">
          ${o.panel ? c("Shows a card of your own – its settings below.") : this._sbOwnTop(t) ? c("What the card shows by itself, as on the dashboard. Rows and cards you add come under it.") : c("What the appliance shows by itself, from its entities. Rows you add come under it.")}
        </div>
        ${!o.panel && this._sbTemplate(o) ? b`<div class="hint">${c("Laid out from the template instead, every row is yours to change, move or delete.")}</div>
              <button class="done sbwide" @click=${() => this._set(this._with(t, { ...o, ...go(this._cardHass, o), sidebar: "lists" }))}>
                <ha-icon .icon=${"mdi:auto-fix"}></ha-icon> ${c("Lay it out from the template")}
              </button>` : A}
        ${o.panel ? this._ownSidebarEditor([...t, "panel"]) : this._sbOwnTop(t) ? this._ownSidebarEditor(t.slice(0, -1)) : this._sbHasTop(o) ? this._ownSidebarEditor(t) : A}`;
    if (typeof e[e.length - 1] != "number") {
      const S = String(e[e.length - 1]), E = lo(S, o), B = (P) => [...ae, he].find((D) => D.name === P), T = B(S);
      return b`<div class="pane-title">
          <ha-icon .icon=${T?.icon ?? "mdi:view-agenda-outline"}></ha-icon><span>${E.map((P) => c(B(P)?.title ?? P)).join(" · ")}</span>
          <span class="grow"></span>
          <button class="menubtn warn" title=${c("Remove")} @click=${() => this._sbRemoveGroup(t, S)}><ha-icon .icon=${"mdi:delete-outline"}></ha-icon></button>
        </div>
        <button class="link" @click=${() => this._sel = [...t, "__sidebar"]}><ha-icon .icon=${"mdi:arrow-left"}></ha-icon> ${c("Sidebar")}</button>
        ${E.map((P) => {
        const D = B(P), C = this._sbRows(o).filter((L) => L.list === P);
        return b`${E.length > 1 ? b`<div class="pane-title sub">${c(D?.title ?? P)}</div>` : A}
            ${D?.hint ? b`<div class="hint">${c(D.hint)}</div>` : A}
            <div class="sbgroup">
              ${C.map(
          (L) => b`<button class="sbgrow" @click=${() => this._sel = [...t, P, L.i]}>
                  <ha-icon .icon=${L.row.icon ?? D?.icon ?? "mdi:circle-small"}></ha-icon><span>${this._sbLabel([...t, P, L.i])}</span>
                  ${!L.row.entity && !L.row.action && !L.row.home_connect && !L.row.close && !L.row.open_sidebar ? b`<span class="badge warn">${c("Not found")}</span>` : A}
                </button>`
        )}
            </div>
            <button class="link" @click=${() => this._sbAddAt([...t, P], C.length)}><ha-icon .icon=${"mdi:plus"}></ha-icon> ${c("Add a row")}</button>`;
      })}`;
    }
    const n = String(e[e.length - 2]), r = e[e.length - 1], l = o[n] ?? [], d = l[r];
    if (d === void 0) return b`${s}`;
    const p = typeof d == "string" ? { entity: d } : d, m = [...ae, he].find((S) => S.name === n), h = m ? m.item(p) : [], u = h.find((S) => S.name === "entity")?.selector?.entity?.domain ?? void 0, g = !p.entity && !p.action && !p.home_connect && !p.close && !p.open_sidebar, y = this._cardHass, w = new Set(this._sbRows(o).map((S) => S.row.entity).filter(Boolean)), v = n === "programs" ? [] : Gs(y, o.entity).filter((S) => (!u || u.includes(S.split(".")[0])) && S !== p.entity && !w.has(S)).slice(0, 12), x = (S) => {
      const E = [...l];
      E[r] = S, this._sbSet(t, n, E);
    };
    return b`<div class="pane-title">
        <ha-icon .icon=${p.icon ?? m?.icon ?? "mdi:circle-small"}></ha-icon><span>${p.name ?? c(m?.title ?? n)}</span>
        <span class="grow"></span>
        <button class="menubtn" title=${c("Up")} ?disabled=${r === 0} @click=${() => this._sbMove(t, n, r, -1)}><ha-icon .icon=${"mdi:arrow-up"}></ha-icon></button>
        <button class="menubtn" title=${c("Down")} ?disabled=${r === l.length - 1} @click=${() => this._sbMove(t, n, r, 1)}><ha-icon .icon=${"mdi:arrow-down"}></ha-icon></button>
        <button
          class="menubtn"
          title=${c("Duplicate")}
          @click=${() => {
      const S = [...l];
      S.splice(r + 1, 0, structuredClone(p)), this._sbSet(t, n, S, [...t, n, r + 1]);
    }}
        >
          <ha-icon .icon=${"mdi:content-copy"}></ha-icon>
        </button>
        <button class="menubtn warn" title=${c("Remove")} @click=${() => this._sbRemove(t, n, r)}><ha-icon .icon=${"mdi:delete-outline"}></ha-icon></button>
      </div>
      <button class="link" @click=${() => this._sel = [...t, "__sidebar"]}><ha-icon .icon=${"mdi:arrow-left"}></ha-icon> ${c("Sidebar")} · ${c(m?.title ?? n)}</button>
      ${g ? b`<div class="hint warn">${c("Not found on the device – pick its entity, or delete the row.")}</div>` : A}
      ${v.length ? b`<div class="pane-title sub">${c("On this device")}</div>
            <div class="sbnear">
              ${v.map(
      (S) => b`<button class="sbchip" title=${S} @click=${() => x({ ...p, entity: S })}>
                  ${y?.states[S]?.attributes.friendly_name ?? S}
                </button>`
    )}
            </div>` : A}
      <ha-form
        .hass=${y}
        .data=${p}
        .schema=${At(h)}
        .computeLabel=${(S) => S.label ?? c(String(S.name).charAt(0).toUpperCase() + String(S.name).slice(1))}
        .computeHelper=${(S) => S.helper}
        @value-changed=${(S) => {
      S.stopPropagation();
      const E = { ...S.detail.value };
      for (const B of Object.keys(E)) (E[B] === "" || E[B] === void 0) && delete E[B];
      x(n === "programs" ? { ...E, home_connect: p.home_connect } : { entity: "", ...E });
    }}
      ></ha-form>`;
  }
  _createPopup(e) {
    const t = this._newPop.trim();
    if (!t) return;
    const o = t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    this._newPop = "";
    const a = { hash: `#${o || "popup"}`, name: t, icon: "mdi:window-maximize", cards: [{ type: "custom:glass-panel", layout: "column", cards: [] }] };
    this._insert(e, { type: "custom:glass-popup", ...a });
  }
  /**
   * The overlay split the way people think of it: the bottom bar (dock and anything else
   * floating) and one Pop-ups group – this dashboard's own and those loaded from another.
   */
  _overlayTree(e) {
    const t = this._areas().find((u) => u.name === "overlay");
    if (!t) return A;
    const o = O(this._config, t.path) ?? [], a = o.filter((u) => !Q(u)), s = [...new Set(a.filter((u) => u.type === "custom:glass-dock").map((u) => ti(u)[1]))], [n, r] = s.length > 1 ? ["Bars", "mdi:dock-window"] : s[0] === "mdi:dock-left" ? ["Bar on the left", "mdi:dock-left"] : s[0] === "mdi:dock-right" ? ["Bar on the right", "mdi:dock-right"] : ["Bottom bar", "mdi:dock-bottom"], l = o.filter((u) => Q(u)), d = this._srcPops ?? [], p = this._usedLinks(), m = (u) => p.has(u) ? [] : [c("unused")], h = t.own ? [c(De[F.mode])] : [];
    return b`${a.length ? b`<div class="area">
            <div class="node static" style="--depth:0">
              ${this._twisty("bar")}
              <ha-icon .icon=${r}></ha-icon>
              <span class="label"><b>${c(n)}</b><small>${c("Over the whole dashboard")}</small></span>
              ${h.map((u) => b`<span class="badge">${u}</span>`)}
            </div>
            ${this._isOpen("bar") ? e(o, t.path, 1, (u) => !Q(u)) : A}
          </div>` : A}
      ${b`<div class="area">
        ${this._row(c("Pop-ups"), `${l.length + d.reduce((u, g) => u + g.items.length, 0)} · ${c("opened by a #link")}`, "mdi:window-maximize", t.path, 0, { badges: h, fold: "pops" })}
        ${customElements.get("bubble-card") || !l.some((u) => mo(u)) ? A : b`<div class="tree-notice">${xo()}</div>`}
        ${this._isOpen("pops") ? b`${e(o, t.path, 1, (u) => !!Q(u))}
        ${d.map(
      (u) => u.editable ? b`<div class="node static" style="--depth:1">
                  ${this._twisty()}
                  <ha-icon .icon=${"mdi:link-variant"}></ha-icon>
                  <span class="label"><b>${u.label}</b><small>${c("Pop-ups from another dashboard")} · ${c("saved there with Save")}</small></span>
                  <a class="ext" href=${`${u.url}?edit=1`} target="_blank" title=${c("Edit there")}><ha-icon .icon=${"mdi:open-in-new"}></ha-icon></a>
                </div>
                ${this._srcLists(u.src).map((g) => e(g.list, g.path, 2, (y) => !!Q(y)))}` : u.items.map(
        (g) => b`<div class="node ${this._popOpen === g.hash ? "on" : ""}" style="--depth:1" @click=${() => this._showPopup(g.hash)}>
              ${this._twisty()}
              <ha-icon .icon=${g.icon ?? "mdi:window-maximize"}></ha-icon>
              <span class="label"><b>${g.name ?? g.hash}</b><small>${g.hash} · ${c("edited in")} ${u.label}</small></span>
              ${m(g.hash).map((y) => b`<span class="badge warn" title=${c("Nothing on this dashboard opens it")}>${y}</span>`)}
              <a class="ext" href=${`${u.url}?edit=1`} target="_blank" title=${c("Edit there")} @click=${(y) => y.stopPropagation()}
                ><ha-icon .icon=${"mdi:open-in-new"}></ha-icon
              ></a>
            </div>`
      )
    )}
        <div class="node add" style="--depth:1" @click=${() => this._sel = t.path}>
          ${this._twisty()}
          <ha-icon .icon=${"mdi:plus"}></ha-icon>
          <span class="label"><b>${c("New pop-up")}</b></span>
        </div>` : A}
      </div>`}`;
  }
  /** The dashboard's grid for the previewed device, as the dashboard card builds it. */
  _wireGrid() {
    const e = F.mode, t = Ne(this._config, e) ?? this._config, o = ce[t.preset ?? "classic"] ?? ce.classic, a = Je(t.grid?.areas);
    let s = a.length ? a : Je(o.areas.map((d) => `"${d}"`));
    const n = new Map(this._areas().map((d) => [d.name.replace(/^areas\./, ""), d])), r = Math.max(1, ...s.map((d) => d.length));
    for (const d of n.keys()) d !== "overlay" && !be(s).includes(d) && (s = [...s, Array(r).fill(d)]);
    s = s.filter((d) => d.some((p) => n.has(p)));
    let l = t.grid?.columns ?? (a.length ? `repeat(${r}, minmax(0, 1fr))` : o.columns(t.left_width ?? "minmax(320px, 0.36fr)"));
    return e === "mobile" && !t.grid && (s = be(s).map((d) => [d]), l = "minmax(0, 1fr)"), { template: s, columns: l, shown: n };
  }
  _spanOf(e) {
    const t = Ne(e, F.mode) ?? e;
    return { span: Number(t.view_layout?.span) || 1, rows: Number(t.view_layout?.row_span) || 1 };
  }
  /** The card with a new span (1 = no key). */
  _withSpan(e, t, o) {
    const a = { ...e.view_layout ?? {} };
    t > 1 ? a.span = t : delete a.span, o > 1 ? a.row_span = o : delete a.row_span;
    const { view_layout: s, ...n } = e;
    return Object.keys(a).length ? { ...n, view_layout: a } : n;
  }
  /** Columns of the grid panel a card sits in (0: not in a grid). */
  _gridCols(e) {
    const t = O(this._config, e.slice(0, -2));
    if (!t || Array.isArray(t) || t.layout !== "grid") return 0;
    const o = Ne(t, F.mode) ?? t;
    return ze(o.column_widths).length || Number(o.columns) || 3;
  }
  /** How the container of a card lays it out: "grid", "row" or "column" (an area is a column). */
  _parentLayout(e) {
    if (this._sbCardOf(e) && typeof e[e.length - 1] == "number") return Ve.includes(String(e[e.length - 2])) ? "row" : "column";
    if (e[e.length - 2] !== "cards") return "column";
    const t = O(this._config, e.slice(0, -2));
    if (!t || Array.isArray(t)) return "column";
    const o = Ne(t, F.mode) ?? t;
    return o.layout === "grid" ? "grid" : o.layout === "row" ? "row" : "column";
  }
  /**
   * Width and height of a card in its container, as view_layout:
   *   row:    width as its content / fill (grow) / fixed (basis px or %); height as the row / fixed px
   *   column: height as its content / fill (grow) / fixed px; width full / fixed px or %
   *   grid:   the cells it spans, plus a fixed height
   */
  /**
   * Where the card shows: the devices it is on and, in a grid, the cells it takes – one
   * collapsible box with that on its second line (open or closed as left, per browser).
   */
  _placement(e, t) {
    const o = this._parentLayout(e) === "grid", a = o ? this._gridCols(e) : 0, s = this._spanOf(t), n = (g, y) => this._set(this._with(e, this._withSpan(t, g, y))), r = et.filter((g) => Ie(t, g)), l = t.type === "custom:glass-tabs" ? void 0 : Da(O(this._config, e.slice(0, -1))), d = l ? [t.visibility ?? []].flat().filter((g) => g?.condition === "select" && String(g.group) === Pt(l)).flatMap((g) => [g.id].flat().map(String)) : [], p = (g) => String(g.name ?? g.id), m = (g) => {
      this._set(this._with(e, Ea(t, l, g))), g !== void 0 && vt(Pt(l), g);
    }, h = [
      l && d.length ? l.tabs.filter((g) => d.includes(String(g.id))).map(p).join(", ") : "",
      o ? `${s.span} × ${s.rows}` : "",
      r.length === et.length ? c("everywhere") : r.length ? r.map((g) => c(De[g])).join(", ") : c("hidden")
    ].filter(Boolean).join(" · "), u = (g, y, w, v) => b`<span class="stepper"
        >${c(g)} <button ?disabled=${y <= 1} @click=${() => v(y - 1)}>−</button><b>${y}</b><button ?disabled=${y >= w} @click=${() => v(y + 1)}>+</button></span
      >`;
    return b`<ha-expansion-panel
      outlined
      class="place"
      .header=${c("Placement")}
      .secondary=${h}
      .expanded=${this._placeOpen}
      @expanded-changed=${(g) => {
      if (g.target === g.currentTarget) {
        this._placeOpen = !!g.detail?.expanded;
        try {
          localStorage.setItem(Ba, this._placeOpen ? "1" : "0");
        } catch {
        }
      }
    }}
    >
      <div class="place-grid">
        <span>${c("Shown on")}</span>
        <span class="chips">
          ${et.map(
      (g) => b`<button class=${Ie(t, g) ? "on" : ""} @click=${() => this._set(this._with(e, Za(t, g, !Ie(t, g))))}>
              ${c(De[g])}
            </button>`
    )}
        </span>
        ${l ? b`<span>${c("Shown in tab")}</span>
              <span class="chips">
                <button class=${d.length ? "" : "on"} @click=${() => m(void 0)}>${c("All")}</button>
                ${l.tabs.map((g) => b`<button class=${d.includes(String(g.id)) ? "on" : ""} @click=${() => m(String(g.id))}>${p(g)}</button>`)}
              </span>` : A}
        ${o ? b`<span>${c("Size in the grid")}</span>
              <span class="steppers">${u("Width", s.span, a, (g) => n(g, s.rows))} ${u("Height", s.rows, 6, (g) => n(s.span, g))}</span>` : A}
      </div>
    </ha-expansion-panel>`;
  }
  _wireBox(e, t, o) {
    const a = F.mode;
    if (!Ie(e, a)) return A;
    const s = this._resizing && I(this._resizing.path, t) ? this._resizing : this._spanOf(e), n = o === "grid" ? `grid-column:span ${s.span};grid-row:span ${s.rows}` : "", r = o === "grid" ? b`<span
            class="wresize"
            title=${c("Drag to span more columns or rows")}
            @click=${(x) => x.stopPropagation()}
            @pointerdown=${(x) => {
      x.stopPropagation(), x.preventDefault();
      const S = x.currentTarget.parentElement.getBoundingClientRect(), E = this._spanOf(e);
      this._rz = { path: t, x: x.clientX, y: x.clientY, w: S.width, h: S.height, span: E.span, rows: E.rows, cols: this._gridCols(t) || 3 }, window.addEventListener("pointermove", this._onResizeMove), window.addEventListener("pointerup", this._onResizeUp);
    }}
          ></span>${s.span > 1 || s.rows > 1 ? b`<span class="wspan">${s.span}×${s.rows}</span>` : A}` : A, l = Y(e), d = pe(e), p = I(t, this._sel) || !!this._marks?.some((x) => I(x, t)), [m, h] = Be(e, l), u = this._wdrag && this._inDrag(this._wdrag.path, t), g = (x) => `wbox ${x} ${p ? "on" : ""} ${u ? "dragging" : ""}`, y = (x) => {
      if (x.button !== 0) return;
      x.stopPropagation();
      const S = x.currentTarget, E = S.getBoundingClientRect();
      this._dragged = !1, this._wpress = { path: t, label: m, x: x.clientX, y: x.clientY, el: S, dx: x.clientX - E.left, dy: x.clientY - E.top, w: E.width, h: E.height };
    }, w = (x) => {
      x.stopPropagation(), !this._dragged && (x.shiftKey ? this._markTo(t) : this._marking || x.metaKey || x.ctrlKey ? this._mark(t) : this._sel = t);
    }, v = b`<span class="wtools">
      ${this._menuBtn(t, "plain")}
      <button title=${c("Remove")} @pointerdown=${(x) => x.stopPropagation()} @click=${(x) => {
      x.stopPropagation();
      const S = x.currentTarget.getBoundingClientRect(), E = this._box(S);
      this._del = { path: t, x: E.x + 20, y: E.y + 30, label: m };
    }}><ha-icon .icon=${"mdi:delete-outline"}></ha-icon></button>
    </span>`;
    if (d) {
      const x = e.layout ?? "column", S = e.columns ?? 3, E = x === "grid" ? `display:grid;grid-template-columns:repeat(${a === "mobile" && e.responsive?.mobile?.columns ? e.responsive.mobile.columns : S},minmax(0,1fr))` : `display:flex;flex-direction:${x === "row" ? "row" : "column"}`;
      return b`<div class=${g("wpanel")} style=${n} data-path=${JSON.stringify(t)} data-layout=${x} @pointerdown=${y} @click=${w}>
        <div class="whead"><ha-icon .icon=${"mdi:view-dashboard-outline"}></ha-icon>${m}<small>${c(x === "grid" ? "Grid" : x === "row" ? "Line" : "Column")}${x === "grid" ? ` ${S}` : ""}</small>${v}</div>
        <div class="wbody" style=${E}>
          ${d.list.map((B, T) => this._wireBox(B, [...t, ...d.at, T], x))}
          ${this._wireAdd([...t, ...d.at], d.list.length)}
        </div>
        ${r}
      </div>`;
    }
    return b`<div class=${g("wcard")} style=${n} data-path=${JSON.stringify(t)} @pointerdown=${y} @click=${w}>
      <ha-icon .icon=${l.icon}></ha-icon>
      <span class="wname"><b>${m}</b>${h ? b`<small>${h}</small>` : A}</span>
      ${v} ${r}
    </div>`;
  }
  /** The always visible "+" at the end of a panel or area in the schematic. */
  _wireAdd(e, t) {
    return b`<button
      class="wadd ${t > 0 ? "filled" : ""}"
      title=${c("Add a card here")}
      @pointerdown=${(o) => o.stopPropagation()}
      @click=${(o) => {
      o.stopPropagation();
      const a = this._box(o.currentTarget.getBoundingClientRect());
      this._addAt = { list: e, i: t, x: a.x + a.w / 2, y: a.y + a.h / 2 };
    }}
    >
      <ha-icon .icon=${"mdi:plus"}></ha-icon>
    </button>`;
  }
  _wireView() {
    const e = this._sbCardOf(this._sel);
    if (e) return this._sbWire(e);
    if (this._popOpen) {
      const l = this._popAt;
      if (!l) return b`<div class="hint">${c("This pop-up is in a YAML dashboard – it can only be shown here, not edited.")}</div>`;
      const d = this._popList(l), p = O(this._config, d) ?? [], m = Q(O(this._config, l) ?? {});
      return b`<div class="wire" style="grid-template-columns:minmax(0, 1fr)" @pointermove=${this._onWireMove} @pointerleave=${this._onWireLeave}>
        <section class="warea" data-path=${JSON.stringify(d)} data-layout="column">
          <div class="wlabel">${c("Pop-up")}: ${m?.name ?? this._popOpen}</div>
          ${p.map((h, u) => this._wireBox(h, [...d, u], "column"))}
          ${this._wireAdd(d, p.length)}
        </section>
      </div>`;
    }
    const { template: t, columns: o, shown: a } = this._wireGrid(), s = be(t), n = a.get("overlay"), r = (l) => {
      const d = a.get(l);
      if (!d) return A;
      const p = O(this._config, d.path) ?? [], m = c(Ce[l]?.[0] ?? (l === "overlay" ? "Bottom bar and pop-ups" : l));
      return b`<section class="warea" style="grid-area:${l}" data-path=${JSON.stringify(d.path)} data-layout="column">
        <div class="wlabel">${m}</div>
        ${p.map((h, u) => this._wireBox(h, [...d.path, u], "column"))}
        ${this._wireAdd(d.path, p.length)}
      </section>`;
    };
    return b`<div
        class="wire"
        style="grid-template-columns:${o};grid-template-areas:${t.map((l) => `"${l.join(" ")}"`).join(" ")}"
        @pointermove=${this._onWireMove}
        @pointerleave=${this._onWireLeave}
      >
        ${s.map(r)}
      </div>
      ${n ? b`<div class="wire wire-overlay" @pointermove=${this._onWireMove} @pointerleave=${this._onWireLeave}>${r("overlay")}</div>` : A}`;
  }
  /**
   * Schematic of a card's sidebar: its groups (a panel of rows) and rows as boxes – picked, moved, removed
   * and added with the schematic's own tools, as cards are.
   */
  _sbWire(e) {
    const t = O(this._config, e) ?? {}, o = O(this._config, this._sbOwner(e)) ?? {}, a = this._sbRows(t), s = (d, p, m) => {
      const h = [...e, d, p], u = [...ae, he].find((w) => w.name === d), g = this._sbLabel(h), y = this._sbMissing(d, m);
      return b`<div
        class="wbox wcard ${I(h, this._sel) ? "on" : ""} ${this._wdrag && I(this._wdrag.path, h) ? "dragging" : ""}"
        data-path=${JSON.stringify(h)}
        @pointerdown=${(w) => this._wirePress(w, h, g)}
        @click=${(w) => (w.stopPropagation(), !this._dragged && (this._sel = h))}
      >
        <ha-icon .icon=${this._sbIcon(d, m)}></ha-icon>
        <span class="wname"><b>${g}</b><small>${c(u?.title ?? (me.includes(d) ? "Card" : d))}</small></span>
        ${y ? b`<span class="badge warn">${c("Not found")}</span>` : A}
        ${this._wireTools(h, g)}
      </div>`;
    }, n = [];
    for (const d of Ke)
      (t[d] ?? []).length && (d === "numbers" && (t.selects ?? []).length || n.push(d === "charts" || d === "programs" || me.includes(d) ? { lists: [d] } : { group: d, lists: lo(d, t) }));
    const r = this._sbOrder(e);
    n.sort((d, p) => r.indexOf(ro(d.lists[0])) - r.indexOf(ro(p.lists[0])));
    const l = String(t[`${this._sbPre(e)}title`] ?? o.name ?? o.title ?? this._cardHass?.states[o.entity]?.attributes.friendly_name ?? "");
    return b`<div class="wire" style="grid-template-columns:minmax(0, 1fr)" @pointermove=${this._onWireMove} @pointerleave=${this._onWireLeave}>
      <section class="warea" data-path=${JSON.stringify([...e, "__sidebar"])} data-layout="column">
        <div class="wlabel">${c("Sidebar")}${l ? `: ${l}` : ""}</div>
        ${this._sbHasTop(t) || this._sbOwnTop(e) ? b`<div
              class="wbox wcard ${I([...e, "__panel"], this._sel) ? "on" : ""}"
              data-path=${JSON.stringify([...e, "__panel"])}
              @click=${(d) => (d.stopPropagation(), this._sel = [...e, "__panel"])}
            >
              <ha-icon .icon=${t.panel ? Y(t.panel).icon : "mdi:dock-right"}></ha-icon>
              <span class="wname"><b>${this._sbLabel([...e, "__panel"])}</b><small>${c(t.panel ? "A card of its own" : this._sbOwnTop(e) ? "What the card shows by itself" : "What the appliance shows by itself")}</small></span>
              ${t.panel ? this._wireTools([...e, "__panel"], this._sbLabel([...e, "__panel"])) : A}
            </div>` : A}
        ${n.map(({ group: d, lists: p }) => {
      const m = a.filter((y) => p.includes(y.list));
      if (!d) return m.map((y) => s(y.list, y.i, y.row));
      const h = [...e, d], u = Ve.includes(d), g = this._sbLabel(h);
      return b`<div
            class="wbox wpanel ${I(h, this._sel) ? "on" : ""}"
            data-path=${JSON.stringify(h)}
            data-layout=${u ? "grid" : "column"}
            @click=${(y) => (y.stopPropagation(), !this._dragged && (this._sel = h))}
          >
            <div class="whead"><ha-icon .icon=${"mdi:view-agenda-outline"}></ha-icon>${p.map((y) => this._sbLabel([...e, y])).join(" · ")}${this._wireTools(h, g)}</div>
            <div class="wbody" style=${u ? "display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr))" : "display:flex;flex-direction:column"}>
              ${m.map((y) => s(y.list, y.i, y.row))} ${this._wireAdd([...e, d], (t[d] ?? []).length)}
            </div>
          </div>`;
    })}
        ${this._wireAdd([...e, "pills"], -1)}
      </section>
    </div>`;
  }
  /** A schematic box pressed: dragging it may start. */
  _wirePress(e, t, o) {
    if (e.button !== 0) return;
    e.stopPropagation();
    const a = e.currentTarget, s = a.getBoundingClientRect();
    this._dragged = !1, this._wpress = { path: t, label: o, x: e.clientX, y: e.clientY, el: a, dx: e.clientX - s.left, dy: e.clientY - s.top, w: s.width, h: s.height };
  }
  /** A schematic box's "⋮" and trash. */
  _wireTools(e, t) {
    return b`<span class="wtools">
      ${this._menuBtn(e, "plain")}
      <button
        title=${c("Remove")}
        @pointerdown=${(o) => o.stopPropagation()}
        @click=${(o) => {
      o.stopPropagation();
      const a = this._box(o.currentTarget.getBoundingClientRect());
      this._del = { path: e, x: a.x + 20, y: a.y + 30, label: t };
    }}
      >
        <ha-icon .icon=${"mdi:delete-outline"}></ha-icon>
      </button>
    </span>`;
  }
  /** Schematic: the "+" for the pointer – between the boxes of an area / panel, or on a card's edge. */
  _wireGapAt(e) {
    const t = e.composedPath().find((p) => p instanceof HTMLElement && p.dataset?.path && this.renderRoot.contains(p) && !p.classList.contains("wclone"));
    if (!t) return;
    const o = JSON.parse(t.dataset.path);
    if (this._sbCardOf(o) || o[o.length - 1] === "__sidebar") {
      const p = o[o.length - 1];
      if (p === "__sidebar" || p === "__panel") return;
      if (typeof p != "number") {
        const h = [];
        for (const u of t.querySelectorAll("[data-path]")) {
          const g = JSON.parse(u.dataset.path);
          g[g.length - 2] === p && !u.classList.contains("wclone") && (h[g[g.length - 1]] = u.getBoundingClientRect());
        }
        return h.length = (O(this._config, o) ?? []).length, this._gapPlus(e, o, h, Ve.includes(String(p)) ? "grid" : "column", () => t.getBoundingClientRect());
      }
      const m = this._edgeAt(e, { el: t, path: o }, t.getBoundingClientRect());
      return m && !m.group ? m : void 0;
    }
    const a = t.classList.contains("warea"), s = a ? void 0 : O(this._config, o), n = s && pe(s);
    if (!a && !n) {
      const p = () => {
        const m = o.slice(0, -1), h = t.parentElement?.closest("[data-path]"), u = [];
        for (const g of h?.querySelectorAll("[data-path]") ?? []) {
          if (g.classList.contains("wclone")) continue;
          const y = JSON.parse(g.dataset.path);
          y.length === m.length + 1 && I(y.slice(0, -1), m) && (u[y[y.length - 1]] = g.getBoundingClientRect());
        }
        return u.length = (O(this._config, m) ?? []).length, u;
      };
      return this._edgeAt(e, { el: t, path: o }, t.getBoundingClientRect(), p);
    }
    const r = a ? o : [...o, ...n.at], l = [];
    for (const p of t.querySelectorAll("[data-path]")) {
      if (p.classList.contains("wclone")) continue;
      const m = JSON.parse(p.dataset.path);
      m.length === r.length + 1 && I(m.slice(0, -1), r) && (l[m[m.length - 1]] = p.getBoundingClientRect());
    }
    const d = (O(this._config, r) ?? []).length;
    return l.length = d, this._gapPlus(e, r, l, a ? "column" : s.layout === "grid" && s.masonry ? "masonry" : s.layout ?? "column", () => t.getBoundingClientRect());
  }
  /** Where a schematic drop goes: before / after a box (its container's axis), into a panel's middle. */
  _wireTarget(e) {
    const t = this._wdrag.path, o = e.composedPath().find((x) => x instanceof HTMLElement && x.dataset?.path && this.renderRoot.contains(x) && !x.classList.contains("wclone"));
    if (!o || this._inDrag(t, JSON.parse(o.dataset.path))) return;
    const a = JSON.parse(o.dataset.path), s = o.getBoundingClientRect();
    if (this._sbCardOf(t)) {
      const x = t.slice(0, -1), S = a[a.length - 1];
      if (typeof S != "number") {
        const P = x.slice(0, -1), D = String(x[x.length - 1]), C = D === "numbers" && (O(this._config, [...P, "selects"]) ?? []).length ? "selects" : D;
        return I(a, [...P, C]) ? { list: x, i: (O(this._config, x) ?? []).length, into: this._box(s), label: `${c("Into")} ${this._sbLabel(a)}` } : void 0;
      }
      if (!I(a.slice(0, -1), x)) return;
      const E = this._parentLayout(a) === "row", B = E ? e.clientX > s.left + s.width / 2 : e.clientY > s.top + s.height / 2, T = E ? this._box(new DOMRect((B ? s.right : s.left) - 2, s.top, 4, s.height)) : this._box(new DOMRect(s.left, (B ? s.bottom : s.top) - 2, s.width, 4));
      return { list: x, i: B ? S + 1 : S, line: T, label: `${c(B ? "After" : "Before")} ${this._sbLabel(a)}` };
    }
    const n = o.classList.contains("warea"), r = n ? void 0 : O(this._config, a), l = r && pe(r), d = e.clientX > s.left + 16 && e.clientX < s.right - 16 && e.clientY > s.top + 16 && e.clientY < s.bottom - 16;
    if (n || l && d) {
      const x = n ? a : [...a, ...l.at], S = (O(this._config, x) ?? []).length;
      return { list: x, i: S, into: this._box(s), label: `${c("Into")} ${n ? c(Ce[String(a[a.length - 1])]?.[0] ?? "") : Be(r)[0]}` };
    }
    const p = a.slice(0, -1), m = a[a.length - 1], h = O(this._config, p.slice(0, -1)), u = Array.isArray(h) ? "column" : h?.layout ?? "column", g = u === "row" || u === "grid", y = g ? e.clientX > s.left + s.width / 2 : e.clientY > s.top + s.height / 2, w = g ? this._box(new DOMRect((y ? s.right : s.left) - 2, s.top, 4, s.height)) : this._box(new DOMRect(s.left, (y ? s.bottom : s.top) - 2, s.width, 4)), v = r ? Be(r)[0] : "";
    return { list: p, i: y ? m + 1 : m, line: w, label: `${c(y ? "After" : "Before")} ${v}` };
  }
  /** Every card of a dashboard (also inside stacks, panels and areas), for importing one. */
  async _loadImport(e) {
    this._impDash = e, this._impCards = "loading", this._impSel = void 0;
    try {
      const t = await Se(this.hass, e === "" ? null : e), o = [], a = (s, n, r, l = -1) => {
        if (!s || typeof s != "object" || n > 6) return;
        const d = typeof s.type == "string" ? o.push({ card: s, depth: n, where: r, up: l }) - 1 : l;
        for (const [p, m] of Object.entries(s))
          if (p !== "type") {
            if (Array.isArray(m)) m.forEach((h) => h && typeof h == "object" && typeof h.type == "string" && a(h, n + 1, r, d));
            else if (m && typeof m == "object" && typeof m.type == "string") a(m, n + 1, r, d);
            else if (m && typeof m == "object" && !Array.isArray(m) && p === "areas")
              for (const h of Object.values(m)) Array.isArray(h) && h.forEach((u) => a(u, n + 1, r, d));
          }
      };
      (t.views ?? []).forEach((s, n) => {
        const r = String(s.title ?? s.path ?? n + 1);
        (s.cards ?? []).forEach((l) => a(l, 0, r)), (s.sections ?? []).forEach((l) => (l.cards ?? []).forEach((d) => a(d, 0, r)));
      }), this._impDash === e && (this._impCards = o);
    } catch {
      this._impDash === e && (this._impCards = "error");
    }
  }
  /** The ticked cards in the dashboard's order; one inside another ticked card comes with it. */
  _impPicked() {
    const e = this._impCards, t = this._impSel;
    return !Array.isArray(e) || !t ? [] : [...t].sort((o, a) => o - a).filter((o) => !this._impInside(o)).map((o) => structuredClone(e[o].card));
  }
  /** Is a card around this one ticked? */
  _impInside(e) {
    const t = this._impCards;
    if (!Array.isArray(t)) return !1;
    for (let o = t[e]?.up ?? -1; o >= 0; o = t[o].up) if (this._impSel?.has(o)) return !0;
    return !1;
  }
  /** The rest of several cards added at once, after the first one (just added and picked) – one step for Undo. */
  _insertRest(e) {
    const t = this._sel, o = t?.[t.length - 1];
    if (!e.length || !t || typeof o != "number") return;
    const a = t.slice(0, -1), s = this._draft(a);
    O(s, a).splice(o + 1, 0, ...e), this._set(s, !1);
  }
  /**
   * Cards from another dashboard shown for a room (a tab) picked there: where nothing here picks it
   * they would never show, so that condition goes. Cards inside a copied panel keep theirs (a panel of
   * rooms would show them all at once). How many lost one, and how many inside stay hidden.
   */
  _freeRooms(e) {
    const t = /* @__PURE__ */ new Map(), o = (l) => {
      if (Array.isArray(l)) return l.forEach(o);
      if (!(!l || typeof l != "object")) {
        if (l.group && typeof l.type == "string" && !l.condition) {
          const d = String(l.group), m = [l.items, l.tabs].find(Array.isArray)?.map((h) => h?.id).filter((h) => h !== void 0).map(String);
          m?.length ? t.has(d) ? m.forEach((h) => t.get(d)?.add(h)) : t.set(d, new Set(m)) : t.set(d, void 0);
        }
        Object.values(l).forEach(o);
      }
    };
    o(this._main());
    for (const l of this._srcPops ?? []) o(l.items);
    o(e);
    const a = (l) => l?.condition === "select" && l.group && (!t.has(String(l.group)) || t.get(String(l.group)) && ![l.id].flat().some((d) => t.get(String(l.group)).has(String(d))));
    let s = 0;
    for (const l of e) {
      const d = [l.visibility ?? []].flat(), p = d.filter((m) => !a(m));
      p.length !== d.length && (s++, p.length ? l.visibility = p : delete l.visibility);
    }
    let n = 0;
    const r = (l) => {
      if (Array.isArray(l)) return l.forEach(r);
      !l || typeof l != "object" || (typeof l.type == "string" && !e.includes(l) && [l.visibility ?? []].flat().some(a) && n++, Object.values(l).forEach(r));
    };
    return r(e), { freed: s, hidden: n };
  }
  /** Cards from another dashboard, made to work here and added; what the user should know about them is said. */
  _import(e, t) {
    const { freed: o, hidden: a } = this._freeRooms(e), s = this._missingPops(e);
    t(), this._notice = void 0;
    const n = [
      o ? c("Cards that showed only for one room there show always here: {n}.", { n: o }) : "",
      a ? c("Cards inside that show only for a room picked in a dock or tabs: {n}. Copy that dock or tabs too, or they stay hidden.", { n: a }) : "",
      s.length ? c("This dashboard has no pop-up for {list} – add the pop-up too, or change what a tap does.", { list: s.join(", ") }) : ""
    ].filter(Boolean);
    n.length && (this._notice = { kind: "warn", text: n.join(" ") });
  }
  /** The pop-ups cards from elsewhere open and this dashboard doesn't have (their links). */
  _missingPops(e) {
    const t = ["link", "navigation_path", "url_path"], o = /* @__PURE__ */ new Set(), a = new Set(this._allPops().map((n) => n.hash)), s = (n, r) => {
      if (Array.isArray(n)) return n.forEach((l) => s(l, r));
      if (!(!n || typeof n != "object"))
        for (const [l, d] of Object.entries(n))
          typeof d != "string" ? s(d, r) : l === "hash" && d.startsWith("#") ? a.add(d) : t.includes(l) && /^#[\w-]+$/.test(d) && (r ? o : a).add(d);
    };
    s(this._main(), !1);
    for (const n of this._srcPops ?? []) s(n.items, !1);
    return s(e, !0), [...o].filter((n) => !a.has(n));
  }
  /**
   * The picker's "From another dashboard": a dashboard, then any of its cards – a copy is added.
   * With `many`, cards can be ticked and added together.
   */
  _importGroup(e, t, o) {
    this._dashList || ke(this.hass).then((s) => this._dashList = s).catch(() => this._dashList = []);
    const a = Array.isArray(this._impCards) ? this._impCards.map((s, n) => ({ ...s, i: n })).filter((s) => {
      const n = Y(s.card);
      return t(n.title, n.sub, s.card.type, s.where);
    }) : [];
    return b`<select
        class="search"
        @change=${(s) => {
      const n = s.target.value;
      n !== "-" && this._loadImport(n);
    }}
      >
        <option value="-" ?selected=${this._impDash === void 0}>${c("Choose a dashboard…")}</option>
        ${(this._dashList ?? []).map((s) => b`<option value=${s.url ?? ""} ?selected=${this._impDash === (s.url ?? "")}>${s.title}</option>`)}
      </select>
      ${this._impCards === "loading" ? b`<div class="hint">${c("Loading…")}</div>` : this._impCards === "error" ? b`<div class="hint">${c("The dashboard could not be loaded.")}</div>` : this._impCards && !a.length ? b`<div class="hint">${c("No cards")}</div>` : b`${o && a.length ? b`<div class="hint">${c("Click a card to add it, or tick several and add them together.")}</div>` : A}
              ${a.map(({ card: s, depth: n, where: r, i: l }) => {
      const d = Y(s), p = !!o && this._impInside(l);
      return b`<div class="imp" style=${n ? `margin-left:${Math.min(n, 4) * 14}px` : ""}>
                  ${o ? b`<input
                        type="checkbox"
                        aria-label=${`${c("Select")}: ${d.title}`}
                        title=${c(p ? "Comes with the card it is in" : "Select")}
                        .checked=${p || !!this._impSel?.has(l)}
                        ?disabled=${p}
                        @change=${(m) => {
        const h = new Set(this._impSel);
        m.target.checked ? h.add(l) : h.delete(l), this._impSel = h;
      }}
                      />` : A}
                  <button
                    class="pick"
                    @click=${() => {
        const m = structuredClone(s);
        this._import([m], () => e(m));
      }}
                  >
                    <ha-icon .icon=${d.icon}></ha-icon>
                    <span><b>${d.title}</b><small>${[r, d.sub].filter(Boolean).join(" · ")}</small></span>
                  </button>
                </div>`;
    })}`}
      ${o && this._impPicked().length ? b`<div class="imp-bar">
            <button
              class="done"
              @click=${() => {
      const s = this._impPicked();
      this._impSel = void 0, this._import(s, () => o(s));
    }}
            >
              ${c("Add selected cards ({n})", { n: this._impPicked().length })}
            </button>
            <button class="link" @click=${() => this._impSel = void 0}>${c("Clear selection")}</button>
          </div>` : A}`;
  }
  /**
   * Every card one can add: the glass cards first, then Home Assistant's own and all
   * custom cards installed (HACS) – the ones the user already has elsewhere.
   */
  _choices(e, t) {
    const o = (this._q ?? "").trim().toLowerCase(), a = (...u) => !o || u.some((g) => g?.toLowerCase().includes(o)), s = li.filter(([u, g, , y]) => u !== "markdown" && a(u, c(g), c(y), g)), n = (u) => Object.keys(this._cardHass?.states ?? {}).find((g) => g.startsWith(`${u}.`)) ?? "", l = [
      ["tile", "Tile", "mdi:card-outline", () => ({ type: "tile", entity: n("light") || n("switch") })],
      ["entities", "Entities", "mdi:format-list-bulleted", () => ({ type: "entities", entities: [n("light") || n("sensor")].filter(Boolean) })],
      ["button", "Button", "mdi:gesture-tap-button", () => ({ type: "button", entity: n("light") || n("switch") })],
      ["markdown", "Markdown", "mdi:language-markdown", () => ({ type: "markdown", content: "Text" })],
      ["weather-forecast", "Weather forecast", "mdi:weather-partly-cloudy", () => ({ type: "weather-forecast", entity: n("weather") })],
      ["thermostat", "Thermostat", "mdi:thermostat", () => ({ type: "thermostat", entity: n("climate") })],
      ["media-control", "Media control", "mdi:play-pause", () => ({ type: "media-control", entity: n("media_player") })],
      ["history-graph", "History graph", "mdi:chart-line", () => ({ type: "history-graph", entities: [n("sensor")].filter(Boolean) })],
      ["gauge", "Gauge", "mdi:gauge", () => ({ type: "gauge", entity: n("sensor") })],
      ["picture-entity", "Picture entity", "mdi:image-outline", () => ({ type: "picture-entity", entity: n("camera") || n("light") })],
      ["map", "Map", "mdi:map-outline", () => ({ type: "map", entities: [n("person")].filter(Boolean) })],
      ["area", "Area", "mdi:texture-box", () => ({ type: "area", area: Object.keys(this.hass?.areas ?? {})[0] ?? "" })]
    ].filter(([u, g]) => a(u, g, c(g))), d = (window.customCards ?? []).filter((u) => u?.type && !String(u.type).startsWith("glass-") && a(u.type, u.name, u.description)).sort((u, g) => String(u.name ?? u.type).localeCompare(String(g.name ?? g.type))), p = (u) => {
      const g = customElements.get(u);
      try {
        return { type: `custom:${u}`, ...g?.getStubConfig?.(this._cardHass) ?? {} };
      } catch {
        return { type: `custom:${u}` };
      }
    }, m = (u, g, y, w, v) => b`<button class="pick" ?disabled=${!!v} @click=${() => e(w())}>
      <ha-icon .icon=${u}></ha-icon>
      <span><b>${g}</b>${v ? b`<small class="missing">${v}</small>` : y ? b`<small>${y}</small>` : A}</span>
    </button>`, h = (u, g, y, w) => y === 0 ? A : b`<details class="pick-fold" ?open=${!!o && y > 0}>
            <summary class="pick-group">${g}${y > 0 ? b`<span class="count">${y}</span>` : A}</summary>
            <div class="picker">${w}</div>
          </details>`;
    return b`<div class="picker">
      <input
        class="search"
        type="search"
        placeholder=${c("Search cards (also HACS)…")}
        .value=${this._q ?? ""}
        @input=${(u) => this._q = u.target.value}
      />
      ${h("glass", c("Glass cards"), s.length, s.map(([u, g, y, w]) => m(y, c(g), c(w), () => vo(u, this._cardHass), si(u))))}
      ${h("ha", c("Home Assistant cards"), l.length, l.map(([, u, g, y]) => m(g, c(u), "", y)))}
      ${h("custom", c("Custom cards (HACS)"), d.length, d.map((u) => m("mdi:puzzle-outline", u.name ?? u.type, u.description ?? "", () => p(u.type))))}
      ${h("import", c("From another dashboard"), -1, this._importGroup(e, a, t))}
      ${h("other", c("Anything else"), -1, m("mdi:code-braces", c("Other card (YAML)"), c("Any card by its YAML – switch the editor to code after adding"), () => ({ type: "markdown", content: "Change `type:` in this card's YAML to any card you like." })))}
    </div>`;
  }
  /** The wide YAML editor on / off: it opens on the picked card, else on the whole dashboard. */
  _toggleWide() {
    this._wide = this._wide ? void 0 : this._yamlScopes().card ? "card" : "dashboard", this._wide && (this._hideInspector = !1), this._yamlShown = void 0;
  }
  /** What the YAML editor can show for the picked node: the card itself and the panel it is in. */
  _yamlScopes() {
    let e = this._sel;
    const t = this._sbCardOf(e);
    if (t) {
      const n = e[e.length - 1], r = O(this._config, t), l = typeof n == "number" ? O(this._config, e) : void 0;
      e = n === "__panel" && r?.panel ? [...t, "panel"] : l && typeof l == "object" ? e : this._sbOwner(t);
    }
    const o = e.length ? O(this._config, e) : void 0, a = o && typeof o == "object" && !Array.isArray(o) ? e : void 0;
    let s;
    for (let n = e.length; n > 0 && !s; n--) O(this._config, e.slice(0, n))?.type === "custom:glass-panel" && (s = e.slice(0, n));
    return { card: a, panel: s };
  }
  /**
   * The wide YAML editor: the card, its panel or the whole dashboard as YAML, the preview
   * beside it following as you type. Text that doesn't parse is not applied.
   */
  _yamlPane() {
    const e = this._yamlScopes(), t = this._wide === "card" && !e.card ? e.panel ? "panel" : "dashboard" : this._wide === "panel" && !e.panel ? "dashboard" : this._wide, o = t === "card" ? e.card : t === "panel" ? e.panel : [], { __sources: a, ...s } = this._config, n = o.length ? O(this._config, o) : s, r = JSON.stringify(n), l = `${t}|${JSON.stringify(o)}`;
    (r !== this._yamlShown || l !== this._yamlKey) && (this._yamlShown = r, this._yamlKey = l, this._yamlRev++, this._yamlErr = !1);
    const d = (h) => {
      clearTimeout(this._yamlTimer), this._yamlTimer = window.setTimeout(() => {
        if (!h || typeof h != "object" || Array.isArray(h) || o.length && !h.type && n?.type) return void (this._yamlErr = !0);
        this._yamlShown = JSON.stringify(h), this._set(o.length ? this._with(o, h) : a ? { ...h, __sources: a } : h);
      }, 350);
    }, p = e.card ? Y(O(this._config, e.card)) : void 0, m = (h, u, g) => b`<button class=${t === h ? "on" : ""} ?disabled=${!g} @click=${() => (this._wide = h, this._yamlShown = void 0)}>${u}</button>`;
    return b`<div class="pane-title">
        <ha-icon .icon=${"mdi:code-json"}></ha-icon><span>${c("YAML")}</span>
        <span class="grow"></span>
        <span class="seg">
          ${m("card", p?.title ?? c("Card"), !!e.card)} ${m("panel", c("Panel"), !!e.panel)} ${m("dashboard", c("Dashboard"), !0)}
        </span>
        <button class="icon small" title=${c("Close")} @click=${() => this._toggleWide()}><ha-icon .icon=${"mdi:close"}></ha-icon></button>
      </div>
      <div class="hint">
        ${c(t === "dashboard" ? "The whole dashboard." : t === "panel" ? "The panel with all its cards." : "The picked card.")}
        ${c("The preview follows as you type; YAML that doesn't parse is not applied.")}
      </div>
      ${this._yamlErr ? b`<div class="yaml-err"><ha-icon .icon=${"mdi:alert-circle-outline"}></ha-icon>${c("Not valid YAML for this – the last valid version stays.")}</div>` : A}
      ${customElements.get("ha-yaml-editor") ? Xo(
      `${l}|${this._yamlRev}`,
      b`<ha-yaml-editor
              .hass=${this._cardHass}
              .defaultValue=${n}
              @value-changed=${(h) => {
        h.stopPropagation(), h.detail?.isValid === !1 ? (clearTimeout(this._yamlTimer), this._yamlErr = !0) : (this._yamlErr = !1, d(h.detail?.value));
      }}
            ></ha-yaml-editor>`
    ) : b`<div class="hint">${c("Home Assistant's YAML editor is not loaded yet – open a card's code editor once, then come back.")}</div>`}`;
  }
  _inspector() {
    const e = this._sel;
    if (this._marks?.length > 1) return this._marksPane();
    if (!e.length)
      return this._dashEditor || (this._dashEditor = Ln(ki), this._dashEditor.addEventListener("config-changed", (n) => {
        n.stopPropagation();
        const r = n.detail?.config;
        r && this._set(this._config.__sources ? { ...r, __sources: this._config.__sources } : r);
      })), b`<div class="pane-title">${c("Dashboard")}</div>
        ${this._dashEditor}`;
    if (this._dashEditor = void 0, this._sbCardOf(e) && !(typeof e[e.length - 1] == "number" && me.includes(String(e[e.length - 2])))) return this._sbInspector(e);
    const t = O(this._config, e);
    if (Array.isArray(t) || t === void 0) {
      const n = e[e.length - 1] === "overlay";
      return b`${n ? b`<div class="pane-title">${c("New pop-up")}</div>
              <div class="hint">
                ${c("A glass pop-up opened by a #link – from the dock, a room or a radial menu.")}
              </div>
              <div class="newpop">
                <input
                  placeholder=${c("Name, e.g. Kitchen")}
                  .value=${this._newPop ?? ""}
                  @input=${(r) => this._newPop = r.target.value}
                  @keydown=${(r) => r.key === "Enter" && this._createPopup(e)}
                />
                <button class="done" ?disabled=${!(this._newPop ?? "").trim()} @click=${() => this._createPopup(e)}>${c("Create")}</button>
              </div>` : A}
        <div class="pane-title">${c("Cards in this area")}</div>
        <div class="hint">${c("Drag cards in the tree on the left to reorder them or move them to another area or panel.")}</div>
        ${this._paste(e)} ${this._addPicker(e)}`;
    }
    const o = t, a = Y(o), s = pe(o);
    return b`<div class="pane-title">
        <ha-icon .icon=${a.icon}></ha-icon
        ><span class="pt-name"
          >${a.title}<small class="pane-kind" title=${String(o.type ?? "")}
            >${oi(o)}${o.layout ? b` · ${c(String(o.layout).charAt(0).toUpperCase() + String(o.layout).slice(1))}` : A}<code>${String(o.type ?? "")}</code></small
          ></span
        >
        <span class="grow"></span>
        <button class="menubtn" title=${`${c("Rename…")} (F2)`} @click=${() => this._startRename(e)}><ha-icon .icon=${"mdi:rename-outline"}></ha-icon></button>
        ${customElements.get("hui-card-element-editor") ? b`<button
              class="menubtn ${this._yaml ? "on" : ""}"
              title=${c(this._yaml ? "Visual editor" : "Code editor (YAML)")}
              ?disabled=${!this._guiAvail && !this._yaml}
              @click=${() => this.renderRoot.querySelector("hui-card-element-editor")?.toggleMode?.()}
            >
              <ha-icon .icon=${this._yaml ? "mdi:form-select" : "mdi:code-braces"}></ha-icon>
            </button>` : A}
        ${this._menuBtn(e)}
        <button
          class="menubtn warn"
          title=${c("Remove")}
          @click=${() => this._actions(e).find((n) => n.danger)?.run()}
        >
          <ha-icon .icon=${"mdi:delete-outline"}></ha-icon>
        </button>
      </div>
      ${this._rename ? this._renameBox(o, e) : A}
      ${Q(o) ? mo(o) ? xo() : A : Tn(o)}
      ${Q(o) ? b`<div class="popline">
            <ha-icon .icon=${"mdi:link-variant"}></ha-icon><code>${Q(o).hash}</code>
            <span class="grow"></span>
            <button class="link" @click=${() => this._showPopup(Q(o).hash)}><ha-icon .icon=${"mdi:eye-outline"}></ha-icon> ${c("Show in the preview")}</button>
          </div>` : A}
      ${this._placement(e, o)}
      ${s ? b`<div class="sub-add">
            ${this._paste([...e, ...s.at])}
            ${this._picker && I(this._picker, [...e, ...s.at]) ? this._addPicker([...e, ...s.at]) : b`<button class="link" @click=${() => this._picker = [...e, ...s.at]}>${c("+ Add card into this panel")}</button>`}
          </div>` : A}
      ${customElements.get("hui-card-element-editor") ? b`${Xo(
      // a fresh editor per card: one without a visual editor leaves HA's editor in YAML for the next
      `${JSON.stringify(e)}|${o.type}`,
      b`<hui-card-element-editor
                .hass=${this._cardHass}
                .lovelace=${this.lovelace}
                .value=${Ae(o)}
                .glassPlace=${this._placeOf(e)}
                @GUImode-changed=${(n) => {
        n.stopPropagation(), this._yaml = !n.detail?.guiMode, this._guiAvail = n.detail?.guiModeAvailable !== !1;
      }}
                @config-changed=${(n) => {
        n.stopPropagation();
        const r = n.detail?.config, l = O(this._config, e);
        r && JSON.stringify(r) !== JSON.stringify(l && Ae(l)) && this._set(this._with(e, Ot(r, l?.studio_name)));
      }}
              ></hui-card-element-editor>`
    )}` : this._ownEditor(o, e)}`;
  }
  /** "Paste: …" for the card on the clipboard (shared with the small editor and other dashboards). */
  _paste(e, t) {
    const o = qe();
    return o ? b`<span class="paste-row"
      ><button
        class="link paste"
        title=${c(o.cut ? "Moves the cut card here" : "Adds a copy of the copied card here")}
        @click=${() => {
      this._addAt = void 0, this._pasteClip(e, t);
    }}
      >
        <ha-icon .icon=${"mdi:content-paste"}></ha-icon> ${c("Paste")}: ${Mo(o)}
      </button>
      ${o.cut ? A : b`<button class="menubtn" title=${c("Empty the clipboard")} @click=${() => $e()}><ha-icon .icon=${"mdi:close"}></ha-icon></button>`}</span
    >` : A;
  }
  /** The clipboard's cards into `list`, made to work here (see _import); what was cut leaves the clipboard. */
  _pasteClip(e, t) {
    const o = qe();
    if (!o) return;
    const a = structuredClone(o.cards);
    this._import(a, () => {
      this._insert(e, a[0], t), this._insertRest(a.slice(1));
    }), o.cut && $e();
  }
  _setWire(e) {
    this._wire = e, this._hover = void 0, this._plus = void 0;
    try {
      localStorage.setItem("glass-studio-wire", e ? "1" : "0");
    } catch {
    }
  }
  _close() {
    this.flush(), this.onClose?.();
  }
  /** Unsaved changes made here. */
  get _dirty() {
    return this._past.length > 0;
  }
  /** Pop-up dashboards changed here: what to write to each (merged with what was saved there meanwhile). */
  _sourceTargets() {
    const e = /* @__PURE__ */ new Map();
    for (const [t, o] of Object.entries(this._config.__sources ?? {}))
      this._srcBase[t] !== void 0 && JSON.stringify(o) !== this._srcBase[t] && e.set(t, { base: this._srcBase[t], next: o });
    return e;
  }
  /**
   * Writes dashboards straight to HA. Each is read again first: what someone saved there
   * meanwhile is merged in. Where both changed the same place nothing is written and the
   * user is asked (`again` saves with their version there). The version saved over is kept
   * in this browser (Undo the last save).
   */
  async _write(e, t, o = !1) {
    const a = this.hass, s = /* @__PURE__ */ new Map(), n = [];
    for (const [r, l] of e) {
      const d = await Se(a, r), p = JSON.parse(l.base), m = JSON.parse(JSON.stringify(l.next));
      if (oe(d, p)) {
        s.set(r, { now: d, cfg: m, path: l.card, merged: !1 });
        continue;
      }
      l.card && (O(m, l.card)[so] = !0);
      const { value: h, conflicts: u } = io(p, m, d), g = l.card && xt(h).find((y) => O(h, y.path)[so])?.path;
      g && delete O(h, g)[so];
      for (const y of u) {
        const w = typeof y.type == "string" && y.type.startsWith("custom:") ? Y(y).title : String(y.title ?? y.path ?? r ?? c("Overview"));
        n.includes(w) || n.push(w);
      }
      s.set(r, { now: d, cfg: h, path: g, merged: !0 });
    }
    if (n.length && !o) {
      this._askConflict(`${c("Someone else changed the same place meanwhile – nothing was saved yet:")} ${n.slice(0, 3).join(", ")}${n.length > 3 ? "…" : ""}.`, t);
      return;
    }
    for (const [r, l] of s) {
      await Tt(r, l.now, l.cfg);
      const d = e.get(r).save;
      if (await (d ? d(l.cfg) : je(a, r, l.cfg)), r !== null && this._srcBase[r] !== void 0) {
        this._srcBase[r] = JSON.stringify(l.cfg);
        const p = this._config.__sources?.[r];
        l.merged && p && this._attachSources({ [r]: io(e.get(r).next, p, l.cfg).value });
      }
    }
    return s;
  }
  /** Both sides changed the same place: whose version stays is the user's choice. */
  _askConflict(e, t) {
    this._notice = void 0, this._conflict = { text: e, again: t };
  }
  /** Conflict: takes the version in HA; what was changed here goes. */
  async _loadTheirs() {
    this._conflict = void 0, this.standalone && this._host ? (this._past = [], await this.openDashboard(this._host.url, this._host.which)) : (this._cancel(!0), await this._panel()?._fetchConfig?.(!1));
  }
  /** Standalone Save: the pop-up dashboards changed here and the dashboard with the edited card. */
  async _saveDirect(e = !1) {
    const t = this._host;
    if (!t || this._busy) return;
    if (t.mode === "yaml") {
      this._notice = { kind: "warn", text: c("This dashboard is kept in YAML files – the editor shows it but cannot save it.") };
      return;
    }
    this._busy = !0, this._conflict = void 0;
    const o = () => void this._saveDirect(!0);
    try {
      const a = this._sourceTargets(), s = this._config, n = this._main(), r = JSON.stringify(n);
      let l;
      if (r !== t.card || t.newView) {
        const p = a.get(t.url) ?? { base: t.base, next: t.full };
        let m, h = t.path;
        if (t.newView ? (m = structuredClone(p.next), m.views = [...m.views ?? [], { title: "Glass", path: "glass", type: "panel", cards: [n] }], h = ["views", m.views.length - 1, "cards", 0]) : m = Pa(p.next, t.path, n), a.set(t.url, { base: p.base, next: m, card: h }), !(l = await this._write(a, o, e))) return;
        const u = l.get(t.url), g = u.path ?? h, y = O(u.cfg, g), w = xt(u.cfg);
        if (this._host = { ...t, full: u.cfg, base: JSON.stringify(u.cfg), path: g, card: JSON.stringify(y), newView: !1, hits: w, which: Math.max(0, w.findIndex((v) => I(v.path, g))) }, u.merged) {
          const { __sources: v } = this._config, x = io(n, this._main(), y).value;
          this._config = v ? { ...x, __sources: v } : x, this._sent = this._main(), this._sel = [];
        }
        t.url !== null && this._config.__sources?.[t.url] && (this._attachSources({ [t.url]: u.cfg }), this._srcBase[t.url] = JSON.stringify(u.cfg));
      } else {
        if (!a.size) {
          this._notice = { kind: "ok", text: c("Nothing to save") };
          return;
        }
        if (!(l = await this._write(a, o, e))) return;
        const p = l.get(t.url);
        p && !p.merged && (this._host = { ...t, full: p.cfg, base: JSON.stringify(p.cfg) });
      }
      const d = [...l.values()].some((p) => p.merged);
      (d || this._config === s) && (this._past = [], this._future = []), this._notice = { kind: "ok", text: c(d ? "Saved – together with what was changed elsewhere meanwhile" : "Saved") };
    } catch (a) {
      this._notice = { kind: "error", text: `${c("Saving failed:")} ${a?.message ?? a}` };
    } finally {
      this._busy = !1;
    }
  }
  /** Standalone: puts back the version of the dashboard this browser kept before the last save. */
  async _restore() {
    const e = this._host;
    if (!e || e.mode === "yaml") return;
    const t = await ul(e.url);
    if (!t) {
      this._notice = { kind: "warn", text: c("No earlier version of this dashboard is kept in this browser.") };
      return;
    }
    try {
      const o = await Se(this.hass, e.url), a = hl(t, o), s = a === !1 ? ` ${c("The dashboard was changed again after that save – those changes go too. The version in place now is kept, Undo the last save brings it back.")}` : "";
      if (!confirm(`${c("Put back the version saved over at")} ${new Date(t.time).toLocaleString()}?${s} ${c("Changes not saved here are lost.")}`)) return;
      a || await Tt(e.url, o, t.config), await je(this.hass, e.url, t.config), await gl(t.id), this._past = [], await this.openDashboard(e.url, e.which), this._notice = { kind: "ok", text: c("The earlier version is back") };
    } catch (o) {
      this._notice = { kind: "error", text: `${c("Saving failed:")} ${o?.message ?? o}` };
    }
  }
  /** Standalone: edits a dashboard's glass-dashboard card (the `which`-th); none yet – a new one on Save. */
  async openDashboard(e, t = 0) {
    if (this._dirty && !confirm(c("Discard the changes?"))) {
      this.requestUpdate();
      return;
    }
    this._busy = !0;
    try {
      this._dashList ??= await ke(this.hass);
      const o = this._dashList.find((l) => l.url === e) ?? { url: e, title: e ?? "Overview", mode: "storage" }, a = await Se(this.hass, e), s = xt(a), n = s[t] ?? s[0], r = n ? O(a, n.path) : { type: "custom:glass-dashboard", ...structuredClone(Ga) };
      this._host = { url: e, mode: o.mode, full: a, base: JSON.stringify(a), path: n?.path ?? [], card: n ? JSON.stringify(r) : "", newView: !n, hits: s, which: n ? s.indexOf(n) : 0 }, this.lovelace = { config: a, urlPath: e, mode: o.mode, editMode: !0, locale: this.hass?.locale }, this._closePopup(), this._conflict = void 0, this._srcKey = void 0, this._srcBase = {}, this._srcPops = [], this._config = structuredClone(r), this._past = [], this._future = [], this._sel = [], this._notice = o.mode === "yaml" ? { kind: "warn", text: c("This dashboard is kept in YAML files – the editor shows it but cannot save it.") } : n ? void 0 : { kind: "warn", text: c("This dashboard has no glass dashboard yet – Save adds a view “Glass” with one.") };
      try {
        localStorage.setItem(Ri, JSON.stringify(e));
      } catch {
      }
    } catch (o) {
      this._notice = { kind: "error", text: `${c("The dashboard could not be loaded:")} ${o?.message ?? o}` };
    } finally {
      this._busy = !1;
    }
  }
  /** Standalone: which dashboard (and which of its glass dashboards) is edited. */
  _hostBar() {
    const e = this._host, t = this._dashList ?? [];
    return b`<span class="host">
      <ha-icon .icon=${"mdi:view-dashboard-edit-outline"}></ha-icon>
      <select
        title=${c("Dashboard to edit")}
        ?disabled=${this._busy}
        @change=${(o) => {
      const a = o.target.value;
      this.openDashboard(a === "" ? null : a);
    }}
      >
        ${t.map((o) => b`<option value=${o.url ?? ""} ?selected=${e?.url === o.url}>${o.url === null ? c("Overview") : o.title}${o.mode === "yaml" ? " (YAML)" : ""}</option>`)}
      </select>
      ${e && e.hits.length > 1 ? b`<select title=${c("Glass dashboard in it")} @change=${(o) => void this.openDashboard(e.url, Number(o.target.value))}>
            ${e.hits.map((o, a) => b`<option value=${a} ?selected=${a === e.which}>${o.label}</option>`)}
          </select>` : A}
      ${this.hass?.user?.is_admin ? b`<span class="demo-wrap">
            <button class="quiet" title=${c("A made-up home with every glass card on it – nothing it does reaches your devices")} ?disabled=${this._busy} @click=${() => this._dashList?.some((o) => o.url === J.classic.url || o.url === J.rooms.url) ? this._demoPick = !this._demoPick : void this._addDemo("rooms")}>
              <ha-icon .icon=${"mdi:creation-outline"}></ha-icon><span class="lbl">${c("Demo dashboard")}</span>
            </button>
            ${this._demoPick ? b`<div class="demo-pick" @pointerdown=${(o) => o.stopPropagation()}>
                  <div class="hint">${c("A made-up home – nothing it does reaches your devices.")}</div>
                  <button class="add-item" @click=${() => void this._addDemo("classic")}>
                    <ha-icon .icon=${"mdi:creation-outline"}></ha-icon>
                    <span><b>${c("Classic")}</b><small>${c("Room cards, a dock at the bottom")}</small></span>
                  </button>
                  <button class="add-item" @click=${() => void this._addDemo("rooms")}>
                    <ha-icon .icon=${"mdi:view-dashboard-variant-outline"}></ha-icon>
                    <span><b>${c("By room")}</b><small>${c("A dock at the side, rooms at the bottom")}</small></span>
                  </button>
                  <div class="hint">${c("Each comes with a hidden “– pop-ups” dashboard: its pop-ups and your changes to them live there – keep it.")}</div>
                </div>` : A}
          </span>
          <button class="quiet" title=${c("A Glass dashboard from your own areas: their lights, blinds and temperatures")} ?disabled=${this._busy} @click=${() => void this._addStarter()}>
            <ha-icon .icon=${"mdi:home-variant-outline"}></ha-icon><span class="lbl">${c("From your rooms")}</span>
          </button>` : A}
    </span>`;
  }
  /** Adds the dashboard built from the user's areas (once) and opens it here. */
  async _addStarter() {
    this._busy = !0;
    try {
      const e = await kl(this.hass);
      this._dashList = await ke(this.hass).catch(() => this._dashList), this._busy = !1, await this.openDashboard(e), this._notice = { kind: "ok", text: c("The dashboard is in the sidebar as “Glass”. Rooms without lights, blinds or a temperature were left out.") };
    } catch (e) {
      this._busy = !1, this._notice = { kind: "error", text: `${c("The dashboard could not be created:")} ${e?.message ?? e}` };
    }
  }
  /* ── the demo: the newest one beside a changed one ── */
  /** The dashboard being edited: its url (HA's dialog: the dashboard on screen). */
  _editedUrl() {
    return this.standalone ? this._host?.url : this.lovelace?.urlPath;
  }
  /** Demos older than the cards': unchanged ones brought up to date, changed ones offered the newest. */
  async _checkDemo() {
    const e = await rl(this.hass, this._editedUrl()).catch(() => {
    });
    if (!e) return;
    this.hass?.callWS({ type: "frontend/get_user_data", key: za }).then((a) => this._welcome = !a?.value).catch(() => {
    });
    const t = (() => {
      try {
        const a = sessionStorage.getItem(Zo);
        return sessionStorage.removeItem(Zo), a;
      } catch {
        return null;
      }
    })();
    t && (this._hiddenDemo = { url: t, why: "also" });
    const o = this.hass;
    await ol(o).catch(() => !1) ? (this._dashList = await ke(o).catch(() => this._dashList), this._hiddenDemo = { url: J.rooms.url, why: "added" }) : this._roomsOffer = await al(o).catch(() => !1), e.updated.length && (this._dashList = await ke(this.hass).catch(() => this._dashList), this.standalone && e.updated.includes(this._host?.url ?? "") && !this._dirty && await this.openDashboard(this._host.url), this._notice = { kind: "ok", text: c("The demo dashboard was brought up to the newest demo.") }), this._demoOffer = e.outdated.filter((a) => {
      try {
        return localStorage.getItem(`glass-demo-skip:${a.url}`) !== fe(a.url)?.version;
      } catch {
        return !0;
      }
    });
  }
  /** A demo dashboard written or kept: opened here (in HA's dialog: where it is told). */
  async _showDemo(e, t) {
    this._dashList = await ke(this.hass).catch(() => this._dashList), this.standalone && await this.openDashboard(e), this._notice = { kind: "ok", text: t };
  }
  async _demoAct(e, t) {
    if (t === "later")
      try {
        localStorage.setItem(`glass-demo-skip:${e.url}`, fe(e.url)?.version ?? "");
      } catch {
      }
    if (!(t === "replace" && !confirm(c("Replace it with the newest demo? What you changed is kept in this browser – Undo the last save puts it back."))) && (this._demoOffer = this._demoOffer?.filter((o) => o !== e), t !== "later")) {
      this._busy = !0;
      try {
        if (t === "newest") {
          const o = await ll(this.hass, e.url);
          this._busy = !1, await this._showDemo(o, c("The newest demo is in the sidebar as “{name}”. Yours stays as it is.", { name: Me(o) }));
        } else if (t === "replace") {
          const o = await cl(this.hass, e.url);
          this._busy = !1, await this._showDemo(o, c("The demo is the newest one now."));
        } else {
          const o = await dl(this.hass, e.url);
          this._busy = !1, await this._showDemo(e.url, c("Yours is kept as “{name}” in the sidebar; this is the newest demo now.", { name: o.title }));
        }
      } catch (o) {
        this._busy = !1, this._notice = { kind: "error", text: `${c("The demo dashboard could not be added:")} ${o?.message ?? o}` };
      }
    }
  }
  /** The newest demo removed (with its pop-ups); the user's demo opened, if any. */
  async _deleteLatest() {
    const e = fe(this._editedUrl());
    if (!e) return;
    const t = Me(e.latest);
    if (confirm(c("Delete “{name}” and its pop-ups from Home Assistant?", { name: t }))) {
      this._busy = !0;
      try {
        await pl(this.hass, e.latest), this._dashList = await ke(this.hass).catch(() => this._dashList), this._busy = !1, await this.openDashboard(this._dashList?.some((o) => o.url === e.url) ? e.url : null), this._notice = { kind: "ok", text: c("“{name}” was removed. Your own dashboards weren't touched.", { name: t }) };
      } catch (o) {
        this._busy = !1, this._notice = { kind: "error", text: `${o?.message ?? o}` };
      }
    }
  }
  /** The welcome read: not shown again. */
  _welcomeSeen() {
    this._welcome = !1, this.hass?.callWS({ type: "frontend/set_user_data", key: za, value: { at: (/* @__PURE__ */ new Date()).toISOString() } }).catch(() => {
    });
  }
  /** "Not now" to the rooms demo: asked again with a newer one. */
  _roomsNotNow() {
    this._roomsOffer = !1, il(this.hass);
  }
  /** The hidden demo shown in the sidebar too. */
  async _showHidden(e) {
    this._busy = !0;
    try {
      await sl(this.hass, e), this._hiddenDemo = void 0, this._notice = { kind: "ok", text: c("“{name}” is in the sidebar now.", { name: Me(e) }) };
    } catch (t) {
      this._notice = { kind: "error", text: `${t?.message ?? t}` };
    } finally {
      this._busy = !1;
    }
  }
  /** Under the bar: a newer demo for a changed one; on the newest demo, what it is. */
  _demoBars() {
    const e = (this._demoOffer ?? []).map((d) => {
      const p = d.url === fe(d.url)?.latest, m = d.news.map((h) => c(h)).join(" · ");
      return b`<div class="notice demo">
        <ha-icon .icon=${"mdi:creation-outline"}></ha-icon>
        <span
          >${p ? c("A new demo dashboard is available. “{name}” has changes of yours – keep them as your own dashboard, or replace them.", { name: Me(d.url) }) : c("A new demo dashboard is available. Your “{name}” stays as you changed it – the new one opens beside it.", { name: Me(d.url) })}${m ? b`<small>${c("New:")} ${m}</small>` : A}</span
        >
        ${p ? b`<button class="quiet" ?disabled=${this._busy} @click=${() => void this._demoAct(d, "keep")}>${c("Keep mine as my own")}</button>
              <button class="quiet" ?disabled=${this._busy} @click=${() => void this._demoAct(d, "replace")}>${c("Replace with the newest")}</button>` : b`<button class="done" ?disabled=${this._busy} @click=${() => void this._demoAct(d, "newest")}>${c("Open the newest demo")}</button>
              <button class="quiet" ?disabled=${this._busy} @click=${() => void this._demoAct(d, "replace")}>${c("Replace mine")}</button>`}
        <button class="quiet" @click=${() => void this._demoAct(d, "later")}>${c("Not now")}</button>
      </div>`;
    }), t = this._editedUrl(), o = fe(t)?.latest, a = o && t === o && !this._demoOffer?.some((d) => d.url === o) ? b`<div class="notice warn">
            <ha-icon .icon=${"mdi:information-outline"}></ha-icon>
            <span>${c("The newest demo: the next version of the cards writes over it. Keep your changes with Keep as my own.")}</span>
            <button class="quiet" ?disabled=${this._busy || this._dirty} title=${this._dirty ? c("Save first") : ""} @click=${() => void this._demoAct({ url: o, outdated: !1, changed: !0, news: [] }, "keep")}>
              ${c("Keep as my own")}
            </button>
            ${this.standalone ? b`<button class="quiet" ?disabled=${this._busy} @click=${() => void this._deleteLatest()}>${c("Delete this demo")}</button>` : A}
          </div>` : A, s = this._roomsOffer && !this._demoOffer?.length ? b`<div class="notice demo">
            <ha-icon .icon=${"mdi:view-dashboard-variant-outline"}></ha-icon>
            <span
              >${c("New: the demo home in a rooms layout.")}<small>${c("A dock at the side opens the pop-ups, the dock at the bottom picks the room. It opens beside your dashboards.")}</small></span
            >
            <button class="done" ?disabled=${this._busy} @click=${() => (this._roomsOffer = !1, void this._addDemo("rooms"))}>${c("Show it")}</button>
            <button class="quiet" @click=${() => this._roomsNotNow()}>${c("Not now")}</button>
          </div>` : A, n = this._hiddenDemo, r = n ? b`<div class="notice demo">
          <ha-icon .icon=${n.url === J.rooms.url ? "mdi:view-dashboard-variant-outline" : "mdi:creation-outline"}></ha-icon>
          <span
            >${n.why === "added" ? c("New: the demo home by room, added beside your demo.") : c("Also added: “{name}” – all the rooms together on one page.", { name: Me(n.url) })}<small
              >${c("It's hidden from the sidebar – you find it in Settings → Dashboards.")}</small
            ></span
          >
          ${this.standalone ? b`<button class="quiet" ?disabled=${this._busy} @click=${() => (this._hiddenDemo = void 0, void this.openDashboard(n.url))}>${c("Open it")}</button>` : A}
          <button class="done" ?disabled=${this._busy} @click=${() => void this._showHidden(n.url)}>${c("Show in the sidebar")}</button>
          <button class="quiet" @click=${() => this._hiddenDemo = void 0}>${c("OK")}</button>
        </div>` : A, l = this._welcome ? b`<div class="notice demo">
          <ha-icon .icon=${"mdi:hand-wave-outline"}></ha-icon>
          <span
            >${c("Welcome to Dashboard Studio – a complete dashboard editor. Create or edit dashboards without knowing YAML.")}<small
              >${c("Guides, training and videos are on the Glass Cards website.")}</small
            ></span
          >
          <a class="quiet" href=${Ol} target="_blank" rel="noopener">${c("Videos")}</a>
          <a class="quiet" href=${Cl} target="_blank" rel="noopener" @click=${() => this._welcomeSeen()}>${c("Learn more")}</a>
          <button class="done" @click=${() => this._welcomeSeen()}>${c("OK")}</button>
        </div>` : A;
    return b`${l}${e}${r}${s}${a}`;
  }
  /** Adds the demo dashboard to HA (once) and opens it here. */
  async _addDemo(e) {
    this._demoPick = !1, this._busy = !0;
    try {
      const t = !this._dashList?.some((s) => s.url === J.classic.url || s.url === J.rooms.url), { url: o, also: a } = t ? await tl(this.hass, e) : { url: await jt(this.hass, e), also: void 0 };
      this._dashList = await ke(this.hass).catch(() => this._dashList), this._busy = !1, await this.openDashboard(o), this._roomsOffer = !1, a && (this._hiddenDemo = { url: a.url, why: "also" }), this._notice = {
        kind: "ok",
        text: c("The demo dashboard is in the sidebar as “{name}”. Change anything – it runs on a made-up home. Its pop-ups are in “{name} – pop-ups” (hidden from the sidebar): keep it.", { name: J[e].title })
      };
    } catch (t) {
      this._busy = !1, this._notice = { kind: "error", text: `${c("The demo dashboard could not be added:")} ${t?.message ?? t}` };
    }
  }
  /** HA's dashboard panel behind its card dialog. */
  _panel() {
    return document.querySelector("home-assistant")?.shadowRoot?.querySelector("home-assistant-main")?.shadowRoot?.querySelector("ha-panel-lovelace") ?? void 0;
  }
  /**
   * Save: the change goes to HA's dialog, which saves the dashboard as its own Save button does.
   * That writes the whole dashboard as this page once loaded it, over anything saved since – so
   * when HA has another version by now, the change is merged into that one and written here.
   */
  async _save(e = !1) {
    if (this._busy) return;
    this._busy = !0, this._conflict = void 0;
    const t = this.haDialog;
    let o = !1;
    try {
      this.flush(), await new Promise((p) => setTimeout(p, 50));
      const s = () => void this._save(!0), n = this._sourceTargets(), r = t && this._panel()?.lovelace, l = r?.rawConfig;
      let d;
      if (r && l && r.mode === "storage" && !l.strategy) {
        const p = r.urlPath ?? null, m = await Se(this.hass, p), h = t._params?.cardConfig, u = xt(l), g = u.filter((v) => oe(O(l, v.path), h)), y = (u.find((v) => O(l, v.path) === h) ?? (g.length === 1 ? g[0] : void 0))?.path, w = y && Pa(l, y, t._cardConfig ?? this._main());
        if (oe(m, l)) d = { url: p, now: m, next: w };
        else if (w)
          o = !0, n.set(p, { base: JSON.stringify(l), next: w, card: y, save: (v) => r.saveConfig(v) });
        else if (e) d = { url: p, now: m };
        else {
          this._askConflict(c("The dashboard was changed elsewhere meanwhile and the two versions can't be put together – nothing was saved yet."), s);
          return;
        }
      }
      if (n.size && !await this._write(n, s, e)) return;
      d && await Tt(d.url, d.now, d.next), o && r.showToast?.({ message: c("Saved – together with what was changed elsewhere meanwhile") });
    } catch (s) {
      this._notice = { kind: "error", text: `${c("Saving failed:")} ${s?.message ?? s}` };
      return;
    } finally {
      this._busy = !1;
    }
    if (o) {
      this._cancel(!0);
      return;
    }
    const a = t && (typeof t._save == "function" ? t._save : void 0);
    if (this.onClose?.(), !!a)
      try {
        await a.call(t);
      } catch (s) {
        console.warn("glass-studio: save", s);
      }
  }
  /** Cancel: closes HA's dialog too, without saving. */
  _cancel(e = !1) {
    if (this._dirty && !e) {
      this._confirmCancel = !0;
      return;
    }
    clearTimeout(this._emitTimer), this.onClose?.();
    const t = this.haDialog;
    try {
      t?._discardDirtyStateChanges?.(), t?.closeDialog?.();
    } catch (o) {
      console.warn("glass-studio: close", o);
    }
  }
  /** The small editor (HA's dialog behind): for YAML or a quick change. */
  _quick() {
    this._close();
  }
  /** The first drawing waits a moment for the language's texts (i18n langReady). */
  scheduleUpdate() {
    const e = Ha(Vt());
    return e ? e.then(() => super.scheduleUpdate()) : super.scheduleUpdate();
  }
  connectedCallback() {
    super.connectedCallback(), window.addEventListener("glass-clipboard", this._onClip), window.addEventListener("glass-look-clipboard", this._onClip), this.addEventListener("glass-edit-sidebar", this._onEditSidebar), window.addEventListener("glass-lang", this._onLang), window.addEventListener("pointermove", this._onWinMove), window.addEventListener("pointerup", this._onWinUp), window.addEventListener("pointerdown", this._onWinDown, !0), window.addEventListener("keydown", this._onSpace, !0), window.addEventListener("keyup", this._onSpace, !0), window.addEventListener("blur", this._onBlur), window.addEventListener("glass-preview-dark", this._onPreviewDark);
    const e = () => (this._pgCache = /* @__PURE__ */ new WeakMap(), this.requestUpdate());
    this._unRooms = Ks(e), this._unPages = Vs(e), this._syncDemo();
  }
  /**
   * Animations on or off in the preview: off holds code-driven motion (entrances, visualizer,
   * dock…) and stops CSS animations and transitions in every shadow root of the preview –
   * swept again every second for cards rendered since.
   */
  _applyAnim() {
    const e = this.isConnected && !this._anim;
    Xs(e), clearInterval(this._stillTimer), this._stillTimer = void 0;
    const t = this._dash;
    t && Qo(t, e), e && (this._stillTimer = window.setInterval(() => this._dash && Qo(this._dash, !0), 1e3));
  }
  disconnectedCallback() {
    super.disconnectedCallback(), this._applyAnim(), window.removeEventListener("glass-clipboard", this._onClip), window.removeEventListener("glass-look-clipboard", this._onClip), window.removeEventListener("glass-lang", this._onLang), window.removeEventListener("pointermove", this._onWinMove), this._popOpen && this._closePopup(), window.removeEventListener("pointerup", this._onWinUp), window.removeEventListener("pointerdown", this._onWinDown, !0), window.removeEventListener("keydown", this._onSpace, !0), window.removeEventListener("keyup", this._onSpace, !0), window.removeEventListener("blur", this._onBlur), window.removeEventListener("glass-preview-dark", this._onPreviewDark), this._unRooms?.(), this._unPages?.(), this._autoScroll(void 0), this._syncDemo();
  }
  _say(e) {
    clearTimeout(this._toastTimer), this._toast = e, this._toastTimer = window.setTimeout(() => this._toast = void 0, 4e3);
  }
  /** Keeps "Add a card here" inside the preview: shifted from the edges, above the + when there is no room below. */
  _fitAddPop() {
    const e = this.shadowRoot?.querySelector(".add-pop"), t = e?.offsetParent;
    if (!e || !t || !this._addAt) return;
    const o = e.offsetWidth, a = e.offsetHeight, s = Math.min(Math.max(this._addAt.x, t.scrollLeft + o / 2 + 8), t.scrollLeft + t.clientWidth - o / 2 - 8), n = this._addAt.y + 22, r = t.scrollTop + t.clientHeight - 8, l = n + a <= r ? n : this._addAt.y - 22 - a >= t.scrollTop + 8 ? this._addAt.y - 22 - a : Math.max(t.scrollTop + 8, r - a);
    e.style.left = `${s}px`, e.style.top = `${l}px`;
  }
  _ownSidebarEditor(e) {
    const t = O(this._config, e), o = String(t?.type ?? "").replace(/^custom:/, ""), a = customElements.get(o);
    if (!t || !a?.getConfigElement) return A;
    if (this._ownSb?.type !== o) {
      const l = a.getConfigElement();
      l.addEventListener("config-changed", (d) => {
        d.stopPropagation();
        const p = d.detail?.config, m = this._ownSb.owner, h = O(this._config, m);
        p && h && JSON.stringify(p) !== JSON.stringify(h) && this._set(this._with(m, { type: h.type, ...p }));
      }), this._ownSb = { type: o, el: l, owner: e };
    }
    this._ownSb.owner = e;
    const s = this._ownSb.el, n = s.spec?.sidebarSections ?? [];
    s.firstSections !== n && (s.firstSections = n);
    const r = this._placeOf(e);
    return s.cardPlace !== r && (s.cardPlace = r, s.requestUpdate?.()), s.hass = this._cardHass, s.lovelace = this.lovelace, s._studioCfg !== t && (s._studioCfg = t, s.setConfig(t)), b`<div class="pane-title sub">${c("The card's settings")}</div>${s}`;
  }
  /** Where a card sits for its editor: right on a sidebar's window, deeper in one, or not in one (undefined). */
  _placeOf(e) {
    const t = e.length, o = e[t - 1] === "panel", a = typeof e[t - 1] == "number" && (e[t - 2] === "sidebar_cards" || e[t - 2] === "cards" && e[t - 3] === "sidebar");
    if (o || a) {
      const s = e.slice(0, o ? -1 : -2);
      return (O(this._config, s) ?? {})[`${this._sbPre(s)}tile_glass`] || a && O(this._config, e)?.glass ? "inner" : "sidebar";
    }
    return e.includes("sidebar_cards") || e.some((s, n) => s === "sidebar" && e[n + 1] === "cards" || s === "panel" && n < t - 1) ? "inner" : void 0;
  }
  _ownEditor(e, t) {
    const o = String(e.type ?? "").replace(/^custom:/, ""), a = customElements.get(o);
    if (!a?.getConfigElement) return b`<div class="hint">${c("Open the editor from the dashboard card's settings to edit this card.")}</div>`;
    if (this._own?.type !== o) {
      const r = a.getConfigElement();
      r.addEventListener("config-changed", (l) => {
        l.stopPropagation();
        const d = this._sel, p = l.detail?.config, m = O(this._config, d);
        p && JSON.stringify(p) !== JSON.stringify(m && Ae(m)) && this._set(this._with(d, Ot({ type: e.type, ...p }, m?.studio_name)));
      }), this._own = { type: o, el: r };
    }
    const s = this._own.el;
    s.hass = this._cardHass, s.lovelace = this.lovelace;
    const n = this._placeOf(t);
    return s.cardPlace !== n && (s.cardPlace = n, s.requestUpdate?.()), s._studioCfg !== e && (s._studioCfg = e, s.setConfig(Ae(e))), s;
  }
  render() {
    const e = [
      ["mobile", "mdi:cellphone"],
      ["tablet", "mdi:tablet"]
    ];
    return b`<div class="bar">
        <button class="icon" title=${c(this.haDialog ? "Cancel" : "Close")} @click=${() => this.haDialog || this.standalone ? this._cancel() : this._close()}>
          <ha-icon .icon=${"mdi:close"}></ha-icon>
        </button>
        ${this.standalone ? this._hostBar() : b`<span class="title">Dashboard Studio</span>`}
        <span class="seg">
          ${e.map(
      ([t, o]) => b`<button class=${F.mode === t ? "on" : ""} title=${c(De[t])} @click=${() => this._device(t)}>
              <ha-icon .icon=${o}></ha-icon><span class="lbl">${c(De[t])}</span>
            </button>`
    )}
        </span>
        <span class="seg">
          <button class=${this._wire ? "" : "on"} title=${c("Preview")} @click=${() => this._setWire(!1)}><ha-icon .icon=${"mdi:eye-outline"}></ha-icon><span class="lbl">${c("Preview")}</span></button>
          <button class=${this._wire ? "on" : ""} title=${c("Schematic")} @click=${() => this._setWire(!0)}><ha-icon .icon=${"mdi:view-quilt-outline"}></ha-icon><span class="lbl">${c("Schematic")}</span></button>
        </span>
        <span class="grow"></span>
        <button
          class="icon"
          title=${c(this.studioTheme === "dark" ? "Studio: dark" : this.studioTheme === "light" ? "Studio: light" : "Studio: as Home Assistant")}
          @click=${() => this._cycleTheme()}
        >
          <ha-icon .icon=${this.studioTheme === "dark" ? "mdi:weather-night" : this.studioTheme === "light" ? "mdi:white-balance-sunny" : "mdi:theme-light-dark"}></ha-icon>
        </button>
        <label class="lang" title=${c("Language of the studio – the cards follow your HA profile")}>
          <ha-icon .icon=${"mdi:translate"}></ha-icon>
          <select @change=${(t) => Va(t.target.value)}>
            <option value="auto" ?selected=${zt() === "auto"}>${c("As Home Assistant")}</option>
            ${Fa.map(([t, o]) => b`<option value=${t} ?selected=${zt() === t}>${o}</option>`)}
          </select>
        </label>
        ${this.hass?.demo ? A : b`<a class="coffee" href=${ni} target="_blank" rel="noreferrer" title=${c("Support glass cards")}>
              <img src=${ri} alt="Buy Me a Coffee" />
            </a>`}
        <button class="icon ${this._hideTree ? "" : "on"}" title=${c("Structure panel")} @click=${() => this._hideTree = !this._hideTree}>
          <ha-icon .icon=${"mdi:file-tree-outline"}></ha-icon>
        </button>
        <button class="icon ${this._hideInspector ? "" : "on"}" title=${c("Settings panel")} @click=${() => this._hideInspector = !this._hideInspector}>
          <ha-icon .icon=${"mdi:tune-vertical"}></ha-icon>
        </button>
        <button class="icon ${this._wide ? "on" : ""}" title=${c("Wide YAML editor, the preview next to it")} @click=${() => this._toggleWide()}>
          <ha-icon .icon=${"mdi:code-json"}></ha-icon>
        </button>
        <button class="icon" title=${c("Undo")} ?disabled=${!this._past.length} @click=${() => this._undo()}><ha-icon .icon=${"mdi:undo"}></ha-icon></button>
        <button class="icon" title=${c("Redo")} ?disabled=${!this._future.length} @click=${() => this._redo()}><ha-icon .icon=${"mdi:redo"}></ha-icon></button>
        ${this.haDialog ? b`<button class="quiet" title=${c("The small editor of Home Assistant (YAML of the whole card)")} @click=${() => this._quick()}>
                <ha-icon .icon=${"mdi:dock-window"}></ha-icon>${c("Classic editor")}
              </button>
              <button class="quiet" @click=${() => this._cancel()}>${c("Cancel")}</button>
              <button class="done" ?disabled=${this._busy} @click=${() => this._save()}>${c(this._busy ? "Saving…" : "Save")}</button>` : this.standalone ? b`<button class="icon" title=${c("Undo the last save (the version kept in this browser)")} ?disabled=${this._busy || this._host?.mode !== "storage"} @click=${() => this._restore()}>
                  <ha-icon .icon=${"mdi:backup-restore"}></ha-icon>
                </button>
                <button class="quiet" @click=${() => this._cancel()}>${c("Close")}</button>
                <button class="done" ?disabled=${this._busy || this._host?.mode !== "storage"} @click=${() => this._saveDirect()}>${c(this._busy ? "Saving…" : "Save")}</button>` : b`<button class="done" @click=${() => this._close()}>${c("Done")}</button>`}
        ${this._confirmCancel ? b`<div class="bar-confirm">
              ${c("Discard the changes?")}
              <button class="quiet" @click=${() => this._confirmCancel = !1}>${c("Keep editing")}</button>
              <button class="danger" @click=${() => this._cancel(!0)}>${c("Discard")}</button>
            </div>` : A}
      </div>
      ${this._notice ? b`<div class="notice ${this._notice.kind}">
            <ha-icon .icon=${this._notice.kind === "ok" ? "mdi:check-circle-outline" : this._notice.kind === "warn" ? "mdi:information-outline" : "mdi:alert-circle-outline"}></ha-icon>
            <span>${this._notice.text}</span>
            <button class="icon small" title=${c("Close")} @click=${() => this._notice = void 0}><ha-icon .icon=${"mdi:close"}></ha-icon></button>
          </div>` : A}
      ${this._conflict ? b`<div class="notice warn conflict">
            <ha-icon .icon=${"mdi:source-merge"}></ha-icon>
            <span
              >${this._conflict.text}<small
                >${c("Save mine: your version stays there, the other one is kept in this browser. Load theirs: your unsaved changes are lost.")}</small
              ></span
            >
            <button class="done" ?disabled=${this._busy} @click=${() => this._conflict?.again()}>${c("Save mine")}</button>
            <button class="quiet" ?disabled=${this._busy} @click=${() => void this._loadTheirs()}>${c("Load theirs")}</button>
            <button class="icon small" title=${c("Keep editing")} @click=${() => this._conflict = void 0}><ha-icon .icon=${"mdi:close"}></ha-icon></button>
          </div>` : A}
      ${this._pageAsk ? b`<div class="notice warn">
            <ha-icon .icon=${"mdi:book-open-page-variant-outline"}></ha-icon>
            <span
              >${this._pageAsk.text}<small
                >${this._pageAsk.rows ? `${c("Fitting it makes the panel's rows lower")} (${this._pageAsk.rows}) – ${c("in every room of the panel.")}` : c("Lower rows wouldn't make room for it on that page.")}</small
              ></span
            >
            ${this._pageAsk.rows ? b`<button class="done" @click=${() => this._fitPage()}>${c("Fit it on page")} ${this._pageAsk.page + 1}</button>` : A}
            <button class="quiet" @click=${() => this._pageAsk = void 0}>${c("Leave it on the next page")}</button>
          </div>` : A}
      ${this._demoBars()}
      <div
        class="body ${this._hideTree ? "no-tree" : ""} ${this._hideInspector ? "no-inspector" : ""}"
        style="--tree-w:${this._panes.tree}px;--insp-w:${this._wide ? this._panes.yaml : this._panes.insp}px"
      >
        ${this._hideTree ? A : b`<div
              class="grip grip-tree"
              title=${c("Drag to change the width, double-click for the default")}
              @pointerdown=${(t) => this._resizePane("tree", t)}
              @dblclick=${() => this._resetPane("tree")}
            ></div>`}
        ${this._hideInspector ? A : b`<div
              class="grip grip-insp"
              title=${c("Drag to change the width, double-click for the default")}
              @pointerdown=${(t) => this._resizePane(this._wide ? "yaml" : "insp", t)}
              @dblclick=${() => this._resetPane(this._wide ? "yaml" : "insp")}
            ></div>`}
        ${this._hideTree ? A : b`<aside class="left">${this._tree()}</aside>`}
        <main
          class="stage ${this._wire ? "wired" : ""}"
          @pointerdown=${this._pan}
          @pointermove=${this._pan}
          @pointerup=${this._pan}
          @pointercancel=${this._pan}
          @mousedown=${this._pan}
          @click=${this._pan}
          @pointerenter=${() => (this._overStage = !0, this._panCheck())}
          @pointerleave=${() => this._overStage = !1}
          @scroll=${() => this._panCheck()}
          @wheel=${this._wheelSideways}
        >
          ${this._wire ? A : b`<div class="stage-bar">
          ${this._sizeBar()}
                <label class="fast" title=${c("On: the preview with glass as on the device – slower to redraw")}>
              <input
                type="checkbox"
                .checked=${!this._fast}
                @change=${(t) => {
      this._fast = !t.target.checked;
      try {
        localStorage.setItem("glass-studio-fast", this._fast ? "1" : "0");
      } catch {
      }
    }}
              />${c("Glass")}
            </label>
            <label class="fast" title=${c("The wallpaper behind the preview, as on the device")}>
              <input
                type="checkbox"
                .checked=${this._pvBg}
                @change=${(t) => {
      this._pvBg = t.target.checked;
      try {
        localStorage.setItem("glass-studio-bg", this._pvBg ? "1" : "0");
      } catch {
      }
    }}
              />${c("Background")}
            </label>
            <label class="fast" title=${c("Off: the preview holds still – no animations or transitions")}>
              <input
                type="checkbox"
                .checked=${this._anim}
                @change=${(t) => {
      this._anim = t.target.checked;
      try {
        localStorage.setItem("glass-studio-anim", this._anim ? "1" : "0");
      } catch {
      }
      this._applyAnim();
    }}
              />${c("Animations")}
            </label>
            <label class="fast" title=${c("On: the cards in the preview can't be operated – no hover, wheel or typing changes them; only the docks' buttons and the view switches react")}>
              <input
                type="checkbox"
                .checked=${this._lock}
                @change=${(t) => {
      this._lock = t.target.checked;
      try {
        localStorage.setItem("glass-studio-lock", this._lock ? "1" : "0");
      } catch {
      }
    }}
              />${c("Lock cards")}
            </label>
            <button
              class="icon ${this._pvDark === void 0 ? "" : "on"}"
              title=${c(this._pvDark === void 0 ? "Day / night: by the appearance setting" : this._pvDark ? "Preview at night" : "Preview by day")}
              @click=${() => this._pvDark = this._pvDark === void 0 ? !1 : this._pvDark === !1 ? !0 : void 0}
            >
              <ha-icon .icon=${this._pvDark === void 0 ? "mdi:theme-light-dark" : this._pvDark ? "mdi:weather-night" : "mdi:weather-sunny"}></ha-icon>
            </button>
          </div>`}
          <div class="stage-inner"></div>
          ${this._wire ? this._wireView() : A}
          ${(this._wire ? [] : this._markBoxes ?? []).map((t) => b`<div class="selbox" style="left:${t.x}px;top:${t.y}px;width:${t.w}px;height:${t.h}px"></div>`)}
          ${this._selBox && !this._wire ? b`<div class="selbox" style="left:${this._selBox.x}px;top:${this._selBox.y}px;width:${this._selBox.w}px;height:${this._selBox.h}px;${this._underCover(this._selBox, this._sel)}"></div>` : A}
          ${this._hover ? b`<div class="hover" style="left:${this._hover.x}px;top:${this._hover.y}px;width:${this._hover.w}px;height:${this._hover.h}px;${this._underCover(this._hover, this._hoverPath)}"></div>` : A}
          ${this._target?.into ? b`<div class="into" style="left:${this._target.into.x}px;top:${this._target.into.y}px;width:${this._target.into.w}px;height:${this._target.into.h}px"></div>` : A}
          ${this._target?.line ? b`<div class="line" style="left:${this._target.line.x}px;top:${this._target.line.y}px;width:${this._target.line.w}px;height:${this._target.line.h}px"></div>` : A}
          ${this._hover && this._hoverPath && !this._pdrag && !this._del && this._toolsRight(this._hover, this._hoverPath) !== void 0 && this._actions(this._hoverPath).some((t) => t.danger) ? b`<button
                class="trash"
                style="left:${this._toolsRight(this._hover, this._hoverPath) - 40}px;top:${this._toolsTop(this._hover)}px"
                title=${c("Remove")}
                @click=${() => {
      const t = this._hoverPath, o = O(this._config, t), a = this._sbCardOf(t) ? this._sbLabel(t) : Be(o)[0];
      this._del = { path: t, x: this._toolsRight(this._hover, t) - 20, y: this._toolsTop(this._hover) + 36, label: a };
    }}
              >
                <ha-icon .icon=${"mdi:delete-outline"}></ha-icon>
              </button>
              <span class="pvmenu" style="left:${this._toolsRight(this._hover, this._hoverPath) - 76}px;top:${this._toolsTop(this._hover)}px">${this._menuBtn(this._hoverPath)}</span>` : A}
          ${this._del ? b`<div class="confirm" style="left:${Math.max(this._del.x, (this.renderRoot.querySelector(".stage")?.scrollLeft ?? 0) + 276)}px;top:${this._del.y}px">
                <div>${c(this._sbCardOf(this._del.path) ? typeof this._del.path[this._del.path.length - 1] == "number" ? "Remove the row" : "Remove the group" : "Remove the card")} <b>${this._del.label}</b>?</div>
                <div class="confirm-row">
                  <button class="link" @click=${() => this._del = void 0}>${c("Cancel")}</button>
                  <button
                    class="danger"
                    @click=${() => {
      const t = this._del.path;
      this._del = void 0, this._hover = void 0, this._hoverPath = void 0;
      const o = this._sbCardOf(t);
      o && typeof t[t.length - 1] != "number" ? this._sbRemoveGroup(o, String(t[t.length - 1])) : this._set(this._with(t, void 0)), le(this._sel, t) && (this._sel = o && typeof t[t.length - 1] != "number" ? [...o, "__sidebar"] : t.slice(0, -1));
    }}
                  >
                    ${c("Remove")}
                  </button>
                </div>
              </div>` : A}
          ${this._plus && !this._pdrag && !this._coverHides(this._plus.x, this._plus.y, this._plus.list) ? b`<button
                class="plus"
                style="left:${this._plus.x}px;top:${this._plus.y}px"
                title=${c(this._plus.dock ? O(this._config, this._plus.dock)?.group ? "Add a room" : "Add a page (a pop-up and its button)" : this._sbCardOf([...this._plus.list, 0]) ? "Add a row here" : this._plus.group ? this._plus.group.layout === "row" ? "Add a card beside (new row)" : "Add a card above / below (new column)" : this._plus.below ? "Add a card below" : "Add a card here")}
                @click=${() => this._addAt = this._plus}
              >
                <ha-icon .icon=${"mdi:plus"}></ha-icon>
              </button>` : A}
          ${this._addAt ? b`<div class="add-pop" style="left:${this._addAt.x}px;top:${this._addAt.y + 22}px" @pointerdown=${(t) => t.stopPropagation()}>
                <div class="add-head">
                  <b>${c(this._addAt.dock ? O(this._config, this._addAt.dock)?.group ? "Add a room" : "Add a page" : this._sbCardOf([...this._addAt.list, 0]) ? this._addAt.i < 0 ? "+ Add to the sidebar" : "Add a row here" : "Add a card here")}</b>
                  <button class="icon" title=${c("Close")} @click=${() => this._addAt = void 0}><ha-icon .icon=${"mdi:close"}></ha-icon></button>
                </div>
                ${this._addAt.dock ? this._dockChoices(this._addAt.dock) : this._sbCardOf([...this._addAt.list, 0]) ? this._sbChoices(this._addAt) : b`${this._paste(this._addAt.list, this._addAt.i)}
                ${this._choices((t) => this._addHere([t]), (t) => this._addHere(t))}`}
              </div>` : A}
          ${this._pdrag ? b`<div class="ghost" style="left:${this._pdrag.x}px;top:${this._pdrag.y}px;width:${this._pdrag.w}px;height:${this._pdrag.h}px"></div>` : A}
          ${this._pdrag && this._target ? b`<div class="tip" style="left:${this._pdrag.x + this._pdrag.w / 2}px;top:${this._pdrag.y + this._pdrag.h + 8}px">${this._dragCount(this._press?.path)}${this._target.label}</div>` : A}
        </main>
        ${this._hideInspector ? A : b`<aside class="right ${this._wide ? "yaml" : ""}">${this._wide ? this._yamlPane() : this._inspector()}</aside>`}
      </div>
      ${this._popOpen ? b`<button class="popclose" style=${this._popTop !== void 0 ? `top:${this._popTop}px` : ""} @click=${() => this._closePopup()}>
            <ha-icon .icon=${"mdi:close"}></ha-icon>${c("Close the pop-up preview")} <code>${this._popOpen}</code>
          </button>` : A}
      ${this._menuView()}
      <div class="toast ${this._toast ? "on" : ""}" role="status">${this._toast ? b`<ha-icon .icon=${"mdi:check"}></ha-icon><span>${this._toast}</span>` : A}</div>
      ${this._wdrag ? b`<div class="chip" style="left:${(this._chipAt?.x ?? 0) + 14}px;top:${(this._chipAt?.y ?? 0) + 10}px">
            <ha-icon .icon=${"mdi:drag"}></ha-icon>${this._dragCount(this._wdrag.path)}${this._target?.label ?? `${this._wdrag.label} – ${c("no change")}`}
          </div>` : A}
      ${this._tdrag ? b`<div class="chip" style="left:${this._tdrag.x + 14}px;top:${this._tdrag.y + 10}px">
            <ha-icon .icon=${"mdi:drag"}></ha-icon>${this._dragCount(this._tdrag.path) ? c("{n} cards", { n: this._dragSet(this._tdrag.path).length }) : this._tdrag.label}${this._drop ? A : b` – ${c("no change")}`}
          </div>` : A}
      ${this.haDialog || this.standalone || this.footer === "" ? A : b`<div class="foot">${this.footer ?? c("Changes go to the card editor behind this window – save them there with Save.")}</div>`}`;
  }
};
Gt.properties = {
  studioTheme: { type: String, reflect: !0, attribute: "studio-theme" },
  _config: { state: !0 },
  _sel: { state: !0 },
  _hover: { state: !0 },
  _drop: { state: !0 },
  _picker: { state: !0 },
  _pdrag: { state: !0 },
  _target: { state: !0 },
  _fast: { state: !0 },
  _anim: { state: !0 },
  _lock: { state: !0 },
  _sbTab: { state: !0 },
  _pvZoom: { state: !0 },
  _pvBg: { state: !0 },
  _pvDark: { state: !0 },
  _tdrag: { state: !0 },
  _plus: { state: !0 },
  _yaml: { state: !0 },
  _confirmCancel: { state: !0 },
  _q: { state: !0 },
  _impDash: { state: !0 },
  _impCards: { state: !0 },
  _impSel: { state: !0 },
  _marks: { state: !0 },
  _marking: { state: !0 },
  _rename: { state: !0 },
  _toast: { state: !0 },
  _markBoxes: { state: !0 },
  _wire: { state: !0 },
  _srcPops: { state: !0 },
  _host: { state: !0 },
  _dashList: { state: !0 },
  _notice: { state: !0 },
  _conflict: { state: !0 },
  _pageAsk: { state: !0 },
  _busy: { state: !0 },
  _demoOffer: { state: !0 },
  _roomsOffer: { state: !0 },
  _hiddenDemo: { state: !0 },
  _welcome: { state: !0 },
  _resizing: { state: !0 },
  _popOpen: { state: !0 },
  _popTop: { state: !0 },
  _newPop: { state: !0 },
  _demoPick: { state: !0 },
  _wdrag: { state: !0 },
  _guiAvail: { state: !0 },
  _del: { state: !0 },
  _addAt: { state: !0 },
  _hideTree: { state: !0 },
  _collapsed: { state: !0 },
  _selBox: { state: !0 },
  _cover: { state: !0 },
  _menu: { state: !0 },
  _hideInspector: { state: !0 },
  _wide: { state: !0 },
  _yamlErr: { state: !0 }
}, Gt.styles = [
  Kt`
    /* the studio's own light / dark (studioTheme): Home Assistant's colours set anew for all inside it –
       its panes, the card editors, HA's fields. The dashboard previewed keeps its own day / night. */
    :host([studio-theme="dark"]) {
      color-scheme: dark;
      --primary-background-color: #111318;
      --secondary-background-color: #1b1e25;
      --card-background-color: #1c1f26;
      --ha-card-background: #1c1f26;
      --app-header-background-color: #181b21;
      --app-header-text-color: #e6e8ec;
      --sidebar-background-color: #181b21;
      --primary-text-color: #e6e8ec;
      --secondary-text-color: #9aa1ad;
      --disabled-text-color: #6b717c;
      --text-primary-color: #fff;
      --divider-color: rgba(255, 255, 255, 0.12);
      --outline-color: rgba(255, 255, 255, 0.18);
      --clear-background-color: #111318;
      --input-fill-color: #23272f;
      --input-ink-color: #e6e8ec;
      --input-label-ink-color: #9aa1ad;
      --input-idle-line-color: rgba(255, 255, 255, 0.3);
      --input-hover-line-color: rgba(255, 255, 255, 0.5);
      --input-disabled-fill-color: #1b1e25;
      --input-dropdown-icon-color: #9aa1ad;
      --code-editor-background-color: #15171c;
      --codemirror-keyword: #c792ea;
      --codemirror-string: #c3e88d;
      --codemirror-number: #f78c6c;
      --codemirror-property: #82aaff;
      --codemirror-comment: #6b717c;
      --mdc-theme-surface: #1c1f26;
      --mdc-theme-background: #111318;
      --mdc-theme-on-surface: #e6e8ec;
      --mdc-theme-text-primary-on-background: #e6e8ec;
      --mdc-theme-text-secondary-on-background: #9aa1ad;
      --mdc-text-field-fill-color: #23272f;
      --mdc-text-field-ink-color: #e6e8ec;
      --mdc-text-field-label-ink-color: #9aa1ad;
      --mdc-text-field-idle-line-color: rgba(255, 255, 255, 0.3);
      --mdc-text-field-hover-line-color: rgba(255, 255, 255, 0.5);
      --mdc-text-field-disabled-fill-color: #1b1e25;
      --mdc-select-fill-color: #23272f;
      --mdc-select-ink-color: #e6e8ec;
      --mdc-select-label-ink-color: #9aa1ad;
      --mdc-select-idle-line-color: rgba(255, 255, 255, 0.3);
      --mdc-select-dropdown-icon-color: #9aa1ad;
      --mdc-checkbox-unchecked-color: #9aa1ad;
      --mdc-radio-unchecked-color: #9aa1ad;
      --mdc-ripple-color: #fff;
      --mdc-dialog-content-ink-color: #e6e8ec;
      --ha-color-fill-neutral-quiet-resting: #23272f;
      --ha-color-border-neutral-quiet: rgba(255, 255, 255, 0.18);
      --ha-color-text-primary: #e6e8ec;
      --ha-color-text-secondary: #9aa1ad;
      --ha-color-surface-default: #1c1f26;
      --ha-color-surface-low: #15171c;
      --switch-unchecked-button-color: #9aa1ad;
      --switch-unchecked-track-color: #6b717c;
      --ha-color-form-background: #23272f;
      --ha-color-form-background-hover: #2a2f38;
      --ha-color-form-background-disabled: #1b1e25;
      --ha-color-fill-neutral-quiet-hover: #2a2f38;
      --ha-color-fill-neutral-quiet-active: #23272f;
      --ha-color-fill-neutral-normal-resting: #2a2f38;
      --ha-color-fill-neutral-normal-hover: #343a45;
      --ha-color-fill-neutral-normal-active: #2a2f38;
      --ha-color-border-neutral-normal: rgba(255, 255, 255, 0.3);
      --ha-color-on-neutral-quiet: #9aa1ad;
      --ha-color-on-neutral-normal: #c0c5cd;
      --ha-color-surface-lower: #111318;
      --ha-color-on-surface-default: #e6e8ec;
      /* HA's warning / error / success boxes (an unknown entity in a picker): dark fills, light ink */
      --ha-color-fill-warning-quiet-resting: #3a2a14;
      --ha-color-fill-warning-quiet-hover: #45321a;
      --ha-color-fill-warning-normal-resting: #4a3418;
      --ha-color-on-warning-quiet: #ffb15c;
      --ha-color-on-warning-normal: #ffc285;
      --ha-color-fill-danger-quiet-resting: #3b1d20;
      --ha-color-fill-danger-quiet-hover: #472328;
      --ha-color-fill-danger-normal-resting: #4a2226;
      --ha-color-on-danger-quiet: #ff8a94;
      --ha-color-on-danger-normal: #ffa3ab;
      --ha-color-fill-success-quiet-resting: #16301f;
      --ha-color-on-success-quiet: #6fd68e;
      --ha-color-on-success-normal: #8fe3a7;
      --ha-color-fill-primary-quiet-resting: #1a2a3f;
      --ha-color-on-primary-quiet: #8ab8ff;
      --wa-color-brand-fill-quiet: #1d3a4a;
      --wa-color-neutral-fill-quiet: #2a2f38;
      --wa-color-neutral-fill-normal: #343a45;
      --wa-color-neutral-border-quiet: rgba(255, 255, 255, 0.12);
      --wa-color-neutral-border-normal: rgba(255, 255, 255, 0.3);
      --wa-color-neutral-on-quiet: #9aa1ad;
      --wa-color-neutral-on-normal: #c0c5cd;
      --wa-color-text-quiet: #9aa1ad;
      --wa-color-text-normal: #e6e8ec;
      --wa-color-surface-default: #1c1f26;
      --wa-color-surface-raised: #23272f;
      --wa-color-surface-border: rgba(255, 255, 255, 0.12);
      --wa-form-control-background-color: #1c1f26;
      --wa-form-control-border-color: rgba(255, 255, 255, 0.15);
      --wa-form-control-value-color: #e6e8ec;
      --wa-form-control-placeholder-color: #9aa1ad;
      --state-icon-color: #9aa1ad;
    }
    :host([studio-theme="light"]) {
      /* HA's warning / error boxes as by day, with HA itself at night too */
      --ha-color-fill-warning-quiet-resting: #fff0e4;
      --ha-color-fill-warning-normal-resting: #ffe0c8;
      --ha-color-on-warning-quiet: #c94e00;
      --ha-color-on-warning-normal: #9d3800;
      --ha-color-fill-danger-quiet-resting: #fff0ef;
      --ha-color-on-danger-quiet: #dc3146;
      color-scheme: light;
      --primary-background-color: #f5f5f5;
      --secondary-background-color: #e5e5e5;
      --card-background-color: #fff;
      --ha-card-background: #fff;
      --app-header-background-color: #fff;
      --app-header-text-color: #212121;
      --sidebar-background-color: #fff;
      --primary-text-color: #212121;
      --secondary-text-color: #727272;
      --disabled-text-color: #bdbdbd;
      --divider-color: rgba(0, 0, 0, 0.12);
      --outline-color: rgba(0, 0, 0, 0.18);
      --clear-background-color: #fff;
      --input-fill-color: #f5f5f5;
      --input-ink-color: #212121;
      --input-label-ink-color: #727272;
      --code-editor-background-color: #fafafa;
      --mdc-theme-surface: #fff;
      --mdc-theme-background: #f5f5f5;
      --mdc-theme-on-surface: #212121;
      --mdc-theme-text-primary-on-background: #212121;
      --mdc-text-field-fill-color: #f5f5f5;
      --mdc-text-field-ink-color: #212121;
      --mdc-text-field-label-ink-color: #727272;
      --mdc-select-fill-color: #f5f5f5;
      --mdc-select-ink-color: #212121;
      --mdc-select-label-ink-color: #727272;
      --ha-color-text-primary: #212121;
      --ha-color-text-secondary: #727272;
      --ha-color-surface-default: #fff;
      --ha-color-form-background: #f3f3f3;
      --ha-color-form-background-hover: #e6e6e6;
      --ha-color-form-background-disabled: #ccc;
      --ha-color-fill-neutral-quiet-resting: #f3f3f3;
      --ha-color-fill-neutral-quiet-hover: #e6e6e6;
      --ha-color-fill-neutral-normal-resting: #e6e6e6;
      --ha-color-border-neutral-quiet: #e6e6e6;
      --ha-color-on-neutral-quiet: #7a7a7a;
      --ha-color-on-neutral-normal: #5e5e5e;
      --ha-color-surface-low: #f3f3f3;
      --ha-color-surface-lower: #e6e6e6;
      --ha-color-on-surface-default: #141414;
      --wa-color-brand-fill-quiet: #dff3fc;
      --wa-color-neutral-fill-quiet: #e6e6e6;
      --wa-color-neutral-fill-normal: #e6e6e6;
      --wa-color-neutral-border-quiet: #e6e6e6;
      --wa-color-neutral-on-quiet: #7a7a7a;
      --wa-color-neutral-on-normal: #5e5e5e;
      --wa-color-text-quiet: #5e5e5e;
      --wa-color-text-normal: #141414;
      --wa-color-surface-default: #fff;
      --wa-color-surface-raised: #fff;
      --wa-color-surface-border: #e6e6e6;
      --wa-form-control-background-color: #fff;
      --wa-form-control-border-color: #e6e6e6;
      --wa-form-control-value-color: #141414;
      --wa-form-control-placeholder-color: #5e5e5e;
    }
    :host {
      position: fixed;
      inset: 0;
      display: flex;
      flex-direction: column;
      background: var(--primary-background-color, #f5f5f5);
      color: var(--primary-text-color);
      font-family: var(--ha-font-family-body, Roboto, sans-serif);
      z-index: 10;
    }
    button {
      font: inherit;
      color: inherit;
      background: none;
      border: none;
      cursor: pointer;
      border-radius: 8px;
    }
    button:disabled {
      opacity: 0.35;
      cursor: default;
    }
    .bar {
      display: flex;
      align-items: center;
      gap: 8px;
      height: 56px;
      padding: 0 12px;
      background: var(--app-header-background-color, var(--card-background-color, #fff));
      color: var(--app-header-text-color, var(--primary-text-color));
      border-bottom: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      flex: none;
    }
    .bar .title {
      font-size: 20px;
      margin: 0 16px 0 4px;
    }
    /* support: a yellow pill that hops now and then (once 20 s after opening, then every 2 min);
       in Home Assistant only – the web demo has its own on the page */
    .coffee {
      display: inline-flex;
      animation: coffee-hop 120s ease-in-out 20s infinite;
      transform-origin: 50% 100%;
    }
    .coffee img {
      display: block;
      height: 32px;
    }
    .coffee:hover {
      animation-play-state: paused;
      filter: brightness(1.05);
    }
    @keyframes coffee-hop {
      0%, 2.5%, 100% { transform: none; }
      0.5% { transform: translateY(-6px) rotate(-6deg); }
      1% { transform: translateY(0) rotate(0); }
      1.5% { transform: translateY(-3px) rotate(5deg); }
      2% { transform: translateY(0) rotate(0); }
    }
    @media (prefers-reduced-motion: reduce) {
      .coffee { animation: none; }
    }
    .icon {
      width: 40px;
      height: 40px;
      display: grid;
      place-items: center;
      border-radius: 50%;
    }
    .icon:hover:not(:disabled) {
      background: rgba(127, 127, 127, 0.14);
    }
    .seg {
      display: inline-flex;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.2));
      border-radius: 999px;
      overflow: hidden;
    }
    .seg button {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 14px;
      border-radius: 0;
      --mdc-icon-size: 18px;
    }
    .lang {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      margin-right: 8px;
      color: var(--secondary-text-color);
      --mdc-icon-size: 18px;
    }
    .lang select {
      border: 0;
      background: none;
      color: inherit;
      font: inherit;
      font-size: 14px;
      cursor: pointer;
    }
    /* a narrow bar (a Nest Hub, a laptop): the switches as icons (their titles say what), the
       language as its icon (the select still over it, unseen), no support pill */
    @container studio-bar (max-width: 1560px) {
      .bar .seg .lbl {
        display: none;
      }
      .bar .seg button {
        padding: 6px 10px;
      }
      .lang {
        position: relative;
        margin-right: 0;
        padding: 8px;
      }
      .lang select {
        position: absolute;
        inset: 0;
        opacity: 0;
      }
      .coffee {
        display: none;
      }
    }
    .size {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .size select,
    .size input {
      font: inherit;
      font-size: 13px;
      color: inherit;
      background: transparent;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.2));
      border-radius: 8px;
      padding: 5px 6px;
    }
    .size select {
      max-width: 190px;
      min-width: 70px;
      flex: 0 1 auto;
    }
    /* a full bar: the device picker narrows first, the buttons keep their text */
    .bar > .seg,
    .bar > .icon,
    .bar > button,
    .bar > .fast {
      flex: none;
    }
    .size {
      flex: 0 1 auto;
      min-width: 0;
    }
    .size input {
      width: 58px;
    }
    .size .x {
      opacity: 0.6;
    }
    .icon.small {
      width: 32px;
      height: 32px;
      --mdc-icon-size: 18px;
    }
    .seg button.on {
      background: var(--primary-color);
      color: var(--text-primary-color, #fff);
    }
    .quiet {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 8px 14px;
      border-radius: 999px;
      font-weight: 500;
      --mdc-icon-size: 18px;
    }
    a.quiet {
      color: inherit;
      text-decoration: none;
    }
    .quiet:hover {
      background: rgba(127, 127, 127, 0.14);
    }
    .bar {
      position: relative;
      container: studio-bar / inline-size;
    }
    .bar-confirm {
      position: absolute;
      right: 12px;
      top: 60px;
      z-index: 30;
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 10px 12px 10px 16px;
      border-radius: 14px;
      background: var(--card-background-color, #fff);
      box-shadow: 0 12px 40px rgba(0, 0, 0, 0.3);
    }
    .done {
      background: var(--primary-color);
      color: var(--text-primary-color, #fff);
      padding: 8px 20px;
      border-radius: 999px;
      font-weight: 500;
    }
    .grow {
      flex: 1;
    }
    .icon.on {
      color: var(--primary-color);
    }
    .fast {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      margin: 0 8px;
      font-size: 14px;
      cursor: pointer;
      white-space: nowrap;
    }
    .bar .seg button,
    .bar .title {
      white-space: nowrap;
    }
    /* checkboxes drawn by hand: the browser's own one comes out as a dark filled box in HA */
    .fast input,
    .imp > input {
      appearance: none;
      -webkit-appearance: none;
      width: 16px;
      height: 16px;
      margin: 0 6px 0 0;
      border: 2px solid var(--secondary-text-color, #727272);
      border-radius: 3px;
      background: transparent center / 12px no-repeat;
      cursor: pointer;
      flex: none;
    }
    .fast input:checked,
    .imp > input:checked {
      border-color: var(--primary-color);
      background-color: var(--primary-color);
      background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='none' stroke='white' stroke-width='3.2' d='M5 12.5l4.5 4.5L19 7.5'/%3E%3C/svg%3E");
    }
    .fast input:focus-visible,
    .imp > input:focus-visible {
      outline: 2px solid var(--primary-color);
      outline-offset: 2px;
    }
    .paste {
      display: flex;
      align-items: center;
      gap: 6px;
      --mdc-icon-size: 18px;
    }
    .body.no-tree {
      grid-template-columns: minmax(0, 1fr) var(--insp-w, 420px);
    }
    .body.no-inspector {
      grid-template-columns: var(--tree-w, 280px) minmax(0, 1fr);
    }
    .body.no-tree.no-inspector {
      grid-template-columns: minmax(0, 1fr);
    }
    .body {
      position: relative;
      flex: 1;
      min-height: 0;
      display: grid;
      grid-template-columns: var(--tree-w, 280px) minmax(0, 1fr) var(--insp-w, 420px);
    }
    /* the side panels' edges: drag to resize (a line shows on hover) */
    /* standalone: the dashboard picker in the bar */
    .host {
      display: flex;
      align-items: center;
      gap: 8px;
      /* its own width: squeezed, its buttons would slide under the ones beside it */
      flex: none;
      --mdc-icon-size: 20px;
    }
    /* its buttons never wrap onto the next ones: on a narrow bar just their icons (the title says what) */
    .host .quiet {
      flex: none;
      white-space: nowrap;
    }
    @container studio-bar (max-width: 1880px) {
      .host .quiet .lbl {
        display: none;
      }
      .host .quiet {
        padding: 8px;
      }
    }
    .host select {
      min-width: 120px;
      max-width: 200px;
      font: inherit;
      font-weight: 600;
      padding: 4px 6px;
      border-radius: 8px;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color);
    }
    /* saved / conflict / error, between the bar and the panels */
    .notice {
      flex: none;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 16px;
      font-size: 14px;
      --mdc-icon-size: 20px;
      border-bottom: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
    }
    .notice span {
      flex: 1;
    }
    .notice.ok {
      background: rgba(var(--rgb-success-color, 67, 160, 71), 0.14);
    }
    .notice.warn {
      background: rgba(var(--rgb-warning-color, 255, 166, 0), 0.16);
    }
    .notice.error {
      background: rgba(var(--rgb-error-color, 219, 68, 55), 0.16);
    }
    .notice.demo {
      background: rgba(var(--rgb-primary-color, 3, 169, 244), 0.12);
      flex-wrap: wrap;
    }
    .notice span small {
      display: block;
      opacity: 0.75;
      font-size: 12.5px;
    }
    /* the preview's scale: highlighted while it is not the device's real size */
    .size select.zoom.scaled {
      color: var(--warning-color, #ffa600);
      font-weight: 600;
    }
    .grip {
      position: absolute;
      top: 0;
      bottom: 0;
      z-index: 6;
      width: 9px;
      cursor: col-resize;
      touch-action: none;
    }
    .grip-tree {
      left: calc(var(--tree-w, 280px) - 5px);
    }
    .grip-insp {
      right: calc(var(--insp-w, 420px) - 4px);
    }
    .grip::after {
      content: "";
      position: absolute;
      top: 0;
      bottom: 0;
      left: 3px;
      width: 3px;
      border-radius: 2px;
      background: var(--primary-color);
      opacity: 0;
      transition: opacity 0.15s;
    }
    .grip:hover::after,
    .grip.on::after {
      opacity: 1;
    }
    aside {
      overflow: auto;
      background: var(--card-background-color, #fff);
    }
    .left {
      border-right: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      padding: 8px 0;
    }
    .right {
      border-left: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      padding: 16px;
    }
    /* the wide YAML editor: the text fills the panel's height */
    .right.yaml {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    .right.yaml ha-yaml-editor {
      flex: 1;
      min-height: 0;
      overflow: auto;
      font-size: 13px;
    }
    .yaml-err {
      display: flex;
      align-items: center;
      gap: 6px;
      color: var(--error-color, #db4437);
      font-size: 13px;
      --mdc-icon-size: 18px;
    }
    .stage {
      position: relative;
      overflow: auto;
      padding: 24px;
    }
    /* the preview's own toolbar: what it shows and how (device, schematic, glass, day / night) */
    .stage-bar {
      position: sticky;
      top: -24px;
      z-index: 5;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      margin: -24px -24px 16px;
      padding: 8px 24px;
      background: var(--primary-background-color, #fafafa);
      border-bottom: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
    }
    .stage-bar .grow {
      flex: 1;
    }
    .stage-bar .fast {
      margin: 0 2px;
    }
    .stage-inner {
      max-width: 100%;
      margin: 0 auto;
    }
    /* the picked card in the preview */
    .selbox {
      position: absolute;
      pointer-events: none;
      border: 2px solid var(--primary-color);
      border-radius: 14px;
    }
    .hover {
      position: absolute;
      pointer-events: none;
      border: 2px solid var(--primary-color);
      border-radius: 14px;
      box-shadow: 0 0 0 4px rgba(3, 169, 244, 0.15);
    }
    .stage {
      user-select: none;
    }
    /* it doesn't fit: the empty area around the dashboard moves it (a hand); Space – anywhere */
    .stage.can-pan {
      cursor: grab;
    }
    .stage.can-pan > .stage-bar,
    .stage.can-pan .stage-inner > * {
      cursor: auto;
    }
    .stage.space,
    .stage.space * {
      cursor: grab !important;
    }
    .stage.panning,
    .stage.panning * {
      cursor: grabbing !important;
    }
    .stage.wired .stage-inner {
      display: none;
    }
    .wire {
      display: grid;
      gap: 16px;
      align-items: start;
    }
    .wire-overlay {
      display: block;
      margin-top: 16px;
    }
    .warea {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding: 10px;
      border-radius: 16px;
      background: rgba(127, 127, 127, 0.06);
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.1));
      min-width: 0;
    }
    .wlabel {
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--secondary-text-color);
    }
    .wbox {
      position: relative;
      min-width: 0;
      cursor: grab;
      border-radius: 12px;
    }
    .wbox.on {
      outline: 2px solid var(--primary-color);
      outline-offset: 1px;
    }
    .wbox.dragging {
      opacity: 0.4;
    }
    .wpanel {
      border: 1.5px dashed rgba(127, 127, 127, 0.5);
      padding: 6px 8px 8px;
    }
    .whead {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      font-weight: 500;
      color: var(--secondary-text-color);
      margin-bottom: 6px;
      --mdc-icon-size: 16px;
    }
    .whead small {
      opacity: 0.8;
      font-weight: 400;
    }
    .wbody {
      gap: 8px;
      align-items: stretch;
    }
    .wcard {
      display: flex;
      align-items: center;
      gap: 10px;
      min-height: 48px;
      padding: 8px 10px;
      background: var(--card-background-color, #fff);
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      flex: 1 1 0;
      --mdc-icon-size: 20px;
    }
    .wcard:hover,
    .wpanel:hover {
      border-color: var(--primary-color);
    }
    .wname {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    .wname b {
      font-weight: 500;
      font-size: 13px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .wname small {
      font-size: 11px;
      color: var(--secondary-text-color);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    /* space kept even when hidden: showing the trash on hover must not change heights */
    .wtools {
      margin-left: auto;
      display: inline-flex;
      visibility: hidden;
    }
    .wbox:hover > .wtools,
    .wbox:hover > .whead > .wtools {
      visibility: visible;
    }
    .wtools button {
      width: 26px;
      height: 26px;
      display: grid;
      place-items: center;
      border-radius: 50%;
      color: var(--error-color, #db4437);
      --mdc-icon-size: 16px;
    }
    .wtools button:hover {
      background: rgba(219, 68, 55, 0.12);
    }
    .wresize {
      position: absolute;
      right: 2px;
      bottom: 2px;
      width: 14px;
      height: 14px;
      cursor: nwse-resize;
      border-right: 3px solid rgba(127, 127, 127, 0.6);
      border-bottom: 3px solid rgba(127, 127, 127, 0.6);
      border-bottom-right-radius: 8px;
      opacity: 0;
    }
    .wbox:hover > .wresize,
    .wbox.on > .wresize {
      opacity: 1;
    }
    .wresize:hover {
      border-color: var(--primary-color);
    }
    .wspan {
      position: absolute;
      right: 20px;
      bottom: 3px;
      font-size: 10px;
      color: var(--secondary-text-color);
    }
    .sizebox {
      display: grid;
      gap: 6px;
      margin: 4px 0 8px;
    }
    .sizeline {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 13px;
    }
    .sizeline > span {
      min-width: 64px;
      color: var(--secondary-text-color);
    }
    .sizeline select,
    .sizeline input {
      font: inherit;
      color: inherit;
      background: transparent;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.2));
      border-radius: 8px;
      padding: 4px 6px;
    }
    .sizeline input {
      width: 64px;
    }
    .sizeline small {
      color: var(--secondary-text-color);
    }
    /* the card's Placement box: labels left, controls right */
    .place {
      display: block;
      margin-bottom: 12px;
      border-radius: 12px;
      --expansion-panel-summary-padding: 0 12px;
      --ha-card-border-radius: 12px;
    }
    .place-grid {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr);
      align-items: center;
      gap: 10px 14px;
      padding: 4px 0 8px;
      color: var(--secondary-text-color);
      font-size: 14px;
    }
    .chips,
    .steppers {
      display: flex;
      flex-wrap: wrap;
      gap: 6px 14px;
    }
    .chips {
      gap: 6px;
    }
    .chips button {
      padding: 4px 12px;
      border-radius: 16px;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.2));
      background: none;
      color: var(--primary-text-color);
      font: inherit;
      cursor: pointer;
    }
    .chips button.on {
      border-color: var(--primary-color);
      background: color-mix(in srgb, var(--primary-color) 12%, transparent);
      color: var(--primary-color);
    }
    .stepper {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      white-space: nowrap;
      color: var(--primary-text-color);
    }
    .stepper button {
      width: 26px;
      height: 26px;
      border-radius: 50%;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.2));
      background: none;
      color: inherit;
      cursor: pointer;
    }
    .stepper button:disabled {
      opacity: 0.4;
      cursor: default;
    }
    .wadd {
      align-self: center;
      justify-self: center;
      width: 28px;
      height: 28px;
      min-height: 28px;
      display: grid;
      place-items: center;
      border-radius: 50%;
      border: 1.5px dashed rgba(127, 127, 127, 0.6);
      color: var(--secondary-text-color);
      --mdc-icon-size: 16px;
    }
    .wadd:hover {
      border-color: var(--primary-color);
      color: var(--primary-color);
    }
    @media (hover: hover) and (pointer: fine) {
      .wadd.filled {
        display: none;
      }
    }
    .into,
    .line,
    .ghost,
    .tip {
      position: absolute;
      pointer-events: none;
    }
    .into {
      border: 2px dashed var(--primary-color);
      border-radius: 16px;
      background: rgba(3, 169, 244, 0.06);
    }
    .line {
      background: var(--primary-color);
      border-radius: 2px;
    }
    .ghost {
      border: 2px solid var(--primary-color);
      border-radius: 14px;
      background: rgba(3, 169, 244, 0.12);
      box-shadow: 0 12px 32px rgba(0, 0, 0, 0.25);
    }
    /* the "⋮" of a card: in the tree (on hover / when picked), the schematic and the preview */
    .menubtn {
      width: 26px;
      height: 26px;
      display: grid;
      place-items: center;
      border-radius: 50%;
      color: var(--secondary-text-color);
      --mdc-icon-size: 18px;
      flex: none;
    }
    .menubtn:hover {
      background: rgba(127, 127, 127, 0.16);
      color: var(--primary-text-color);
    }
    /* a tree row's own buttons: up, down and "⋮" – shown on hover and on the picked row */
    /* over the row's right end, so they take no room from the label while hidden */
    .node {
      position: relative;
    }
    /* a dock's room (and its pages) in the tree: a heading, not a card */
    .node.group {
      cursor: pointer;
    }
    .node.group b {
      font-weight: 600;
    }
    .node.group.page {
      opacity: 0.75;
    }
    .node.group.page b {
      font-weight: 500;
    }
    /* a card's sidebar in the tree: its rows under it */
    .node .badge.warn {
      color: var(--warning-color, #c77700);
      background: color-mix(in srgb, var(--warning-color, #ffa600) 16%, transparent);
    }
    .node.sbrow:hover .rowtools {
      display: flex;
    }
    .hint.warn {
      color: var(--warning-color, #c77700);
    }
    .pane-title.sub {
      font-size: 13px;
      margin-top: 14px;
    }
    /* the sidebar's settings: sections as a panel's (what is in it, window, layout, appearance) */
    .sbsec {
      display: block;
      margin: 10px 0 0;
      --expansion-panel-summary-padding: 0 12px;
      --ha-card-border-radius: 12px;
    }
    .sbsec ha-icon[slot="leading-icon"] {
      --mdc-icon-size: 20px;
      color: var(--secondary-text-color);
    }
    .sbsec-body {
      display: flex;
      flex-direction: column;
      gap: 8px;
      padding: 4px 0 8px;
    }
    .sbsec-body > .pane-title.sub {
      margin-top: 8px;
    }
    .sblevel {
      display: block;
      margin: 0 0 10px;
      --expansion-panel-summary-padding: 0 12px;
    }
    /* the sidebar's tabs, as a card's editor's */
    .sbtabs {
      display: flex;
      gap: 4px;
      margin: 12px 0 14px;
      border-bottom: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      overflow-x: auto;
    }
    .sbtab {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 10px 12px;
      border: 0;
      border-bottom: 2px solid transparent;
      border-radius: 0;
      background: none;
      color: var(--secondary-text-color);
      font: inherit;
      font-weight: 500;
      cursor: pointer;
      white-space: nowrap;
    }
    .sbtab ha-icon {
      --mdc-icon-size: 18px;
    }
    .sbtab.on {
      color: var(--primary-color);
      border-bottom-color: var(--primary-color);
    }
    .sblevel .hint {
      margin: 4px 0 8px;
    }
    .sbwide {
      display: flex;
      align-items: center;
      gap: 6px;
      margin: 8px 0;
    }
    .sbgroup {
      display: flex;
      flex-direction: column;
      gap: 4px;
      margin: 8px 0;
    }
    .sbgrow {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 10px;
      border: 1px solid var(--divider-color);
      border-radius: 10px;
      background: none;
      color: var(--primary-text-color);
      font: inherit;
      font-size: 14px;
      cursor: pointer;
      text-align: left;
    }
    .sbgrow span:first-of-type {
      flex: 1;
    }
    .sbgrow:hover {
      background: color-mix(in srgb, var(--primary-color) 8%, transparent);
    }
    .sbpicks {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
      gap: 8px;
    }
    .sbpick {
      display: grid;
      grid-template-columns: auto 1fr;
      gap: 2px 8px;
      align-items: center;
      text-align: left;
      padding: 10px 12px;
      border-radius: 12px;
      border: 1px solid var(--divider-color);
      background: none;
      color: inherit;
      font: inherit;
      cursor: pointer;
    }
    .sbpick:hover {
      border-color: var(--primary-color);
    }
    .sbpick small {
      grid-column: 1 / -1;
      opacity: 0.65;
      font-size: 11.5px;
    }
    .sbnear {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-bottom: 12px;
    }
    .sbchip {
      border: 1px solid var(--divider-color);
      border-radius: 999px;
      padding: 5px 12px;
      background: none;
      color: inherit;
      font: inherit;
      font-size: 12.5px;
      cursor: pointer;
    }
    .sbchip:hover {
      border-color: var(--primary-color);
      color: var(--primary-color);
    }
    .node .rowtools {
      position: absolute;
      right: 4px;
      top: 50%;
      transform: translateY(-50%);
      display: none;
      border-radius: 999px;
      background: var(--card-background-color, #fff);
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.15);
    }
    .node:hover .rowtools,
    .node.on .rowtools {
      display: inline-flex;
    }
    .rowtools .menubtn {
      width: 24px;
      height: 24px;
      --mdc-icon-size: 16px;
    }
    .menubtn:disabled {
      opacity: 0.3;
    }
    .wtools .menubtn {
      color: var(--secondary-text-color);
    }
    .wtools .menubtn:hover {
      background: rgba(127, 127, 127, 0.16);
    }
    .menubtn.warn {
      color: var(--error-color, #db4437);
    }
    .menubtn.warn:hover {
      background: rgba(219, 68, 55, 0.12);
      color: var(--error-color, #db4437);
    }
    .sbparts {
      display: flex;
      flex-direction: column;
      gap: 4px;
      margin: 6px 0 4px;
    }
    .sbpart {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 6px 6px 6px 10px;
      border-radius: 10px;
      border: 1px solid var(--outline-color);
      cursor: pointer;
    }
    .sbpart.on {
      border-color: var(--primary-color);
      background: color-mix(in srgb, var(--primary-color) 10%, transparent);
    }
    .sbpart .label {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
    }
    .sbpart .label small {
      opacity: 0.65;
    }
    .sbpart .menubtn-sp {
      width: 28px;
    }
    .pvmenu {
      position: absolute;
      z-index: 3;
    }
    .pvmenu .menubtn {
      width: 32px;
      height: 32px;
      background: var(--card-background-color, #fff);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
    }
    .ctxmenu {
      position: fixed;
      z-index: 30;
      transform: translateX(-100%);
      min-width: 200px;
      padding: 6px;
      border-radius: 12px;
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color);
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.28);
      display: grid;
    }
    .ctxmenu button {
      display: flex;
      align-items: center;
      gap: 10px;
      height: 36px;
      padding: 0 10px;
      border-radius: 8px;
      text-align: left;
      font: inherit;
      font-size: 14px;
      --mdc-icon-size: 18px;
    }
    .ctxmenu button:hover:not(:disabled) {
      background: rgba(127, 127, 127, 0.14);
    }
    .ctxmenu button span {
      flex: 1;
    }
    .ctxmenu kbd {
      font: inherit;
      font-size: 12px;
      color: var(--secondary-text-color);
    }
    .ctxmenu button.warn {
      color: var(--error-color, #db4437);
    }
    .trash {
      position: absolute;
      z-index: 3;
      width: 32px;
      height: 32px;
      display: grid;
      place-items: center;
      border-radius: 50%;
      background: var(--card-background-color, #fff);
      color: var(--error-color, #db4437);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
      --mdc-icon-size: 18px;
    }
    .trash:hover {
      background: var(--error-color, #db4437);
      color: #fff;
    }
    .confirm {
      position: absolute;
      z-index: 5;
      transform: translateX(-100%);
      margin-left: 20px;
      width: 260px;
      padding: 12px 14px;
      border-radius: 14px;
      background: var(--card-background-color, #fff);
      box-shadow: 0 12px 40px rgba(0, 0, 0, 0.3);
    }
    .confirm-row {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      margin-top: 10px;
    }
    .danger {
      background: var(--error-color, #db4437);
      color: #fff;
      padding: 6px 14px;
      border-radius: 999px;
      font-weight: 500;
    }
    .plus {
      position: absolute;
      z-index: 3;
      width: 28px;
      height: 28px;
      margin: -14px 0 0 -14px;
      display: grid;
      place-items: center;
      border-radius: 50%;
      background: var(--primary-color);
      color: var(--text-primary-color, #fff);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
      --mdc-icon-size: 18px;
      transition: transform 0.12s;
    }
    .plus:hover {
      transform: scale(1.15);
    }
    .add-pop {
      position: absolute;
      z-index: 4;
      width: 320px;
      max-height: 60vh;
      overflow: auto;
      transform: translateX(-50%);
      padding: 8px 12px 12px;
      border-radius: 14px;
      background: var(--card-background-color, #fff);
      box-shadow: 0 12px 40px rgba(0, 0, 0, 0.3);
    }
    .left .branch.page > .node.shown b {
      color: var(--primary-color, #03a9f4);
    }
    .left .node.flash {
      animation: tree-flash 1.2s ease-out;
    }
    @keyframes tree-flash {
      0%,
      30% {
        background: color-mix(in srgb, var(--primary-color, #03a9f4) 28%, transparent);
      }
    }
    .demo-wrap {
      position: relative;
      display: inline-flex;
    }
    .demo-pick {
      position: absolute;
      top: calc(100% + 6px);
      left: 0;
      z-index: 20;
      width: 250px;
      display: flex;
      flex-direction: column;
      gap: 2px;
      padding: 10px;
      border-radius: 14px;
      background: var(--card-background-color, #fff);
      box-shadow: 0 12px 40px rgba(0, 0, 0, 0.3);
    }
    .demo-pick .add-item span {
      display: flex;
      flex-direction: column;
    }
    .demo-pick small {
      color: var(--secondary-text-color);
      font-size: 12px;
    }
    .add-sub {
      margin: 4px 0 6px;
      font-size: 12px;
      color: var(--secondary-text-color);
    }
    .add-list {
      display: flex;
      flex-direction: column;
      gap: 2px;
    }
    .add-item {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 7px 8px;
      border: 0;
      border-radius: 8px;
      background: none;
      color: var(--primary-text-color);
      font: inherit;
      text-align: left;
      cursor: pointer;
    }
    .add-item:hover {
      background: rgba(127, 127, 127, 0.12);
    }
    .add-item span {
      flex: 1;
    }
    .add-item code {
      font-size: 11px;
      color: var(--secondary-text-color);
    }
    .add-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 6px;
    }
    .tip {
      transform: translateX(-50%);
      padding: 4px 10px;
      border-radius: 999px;
      background: var(--primary-color);
      color: var(--text-primary-color, #fff);
      font-size: 12px;
      white-space: nowrap;
    }
    .tree {
      user-select: none;
    }
    .area + .area {
      margin-top: 6px;
      border-top: 1px solid var(--divider-color, rgba(0, 0, 0, 0.08));
      padding-top: 6px;
    }
    .node {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 6px 12px 6px calc(12px + var(--depth) * 18px);
      cursor: pointer;
      --mdc-icon-size: 20px;
      border-left: 3px solid transparent;
    }
    .node[draggable="true"] {
      cursor: grab;
    }
    .node:hover {
      background: rgba(127, 127, 127, 0.08);
    }
    .node.static {
      cursor: default;
    }
    .tw {
      flex: none;
      width: 18px;
      height: 18px;
      margin-right: -6px;
      display: grid;
      place-items: center;
      padding: 0;
      border: none;
      background: none;
      color: var(--secondary-text-color);
      cursor: pointer;
      --mdc-icon-size: 18px;
    }
    span.tw {
      cursor: inherit;
    }
    .node.add {
      color: var(--primary-color);
    }
    .ext {
      color: var(--secondary-text-color);
      --mdc-icon-size: 18px;
    }
    .badge.warn {
      background: rgba(255, 152, 0, 0.18);
      color: var(--warning-color, #e65100);
    }
    .bubble-notice {
      display: flex;
      gap: 10px;
      align-items: flex-start;
      padding: 10px 12px;
      margin: 0 0 12px;
      border-radius: 12px;
      background: rgba(255, 152, 0, 0.12);
      font-size: 13px;
      --mdc-icon-size: 20px;
    }
    .bubble-notice ha-icon {
      color: var(--warning-color, #e65100);
      flex: none;
    }
    .bubble-notice a {
      color: var(--primary-color);
    }
    .tree-notice {
      padding: 6px 12px 0;
    }
    .newpop {
      display: flex;
      gap: 8px;
      margin-bottom: 18px;
    }
    .newpop input {
      flex: 1;
      padding: 8px 12px;
      border-radius: 10px;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.2));
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color);
      font: inherit;
    }
    .popline {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 10px;
      --mdc-icon-size: 18px;
    }
    .popline .link {
      display: inline-flex;
      align-items: center;
      gap: 4px;
    }
    .popclose {
      position: fixed;
      top: 64px;
      left: 50%;
      transform: translateX(-50%);
      z-index: 100;
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 8px 16px;
      border-radius: 999px;
      background: var(--primary-color);
      color: var(--text-primary-color, #fff);
      box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
      --mdc-icon-size: 18px;
    }
    .node.dragging {
      opacity: 0.4;
    }
    .wclone {
      box-sizing: border-box;
      position: fixed !important;
      z-index: 19;
      margin: 0 !important;
      pointer-events: none;
      opacity: 0.92;
      box-shadow: 0 14px 34px rgba(0, 0, 0, 0.28);
    }
    .chip {
      position: fixed;
      z-index: 20;
      pointer-events: none;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 12px;
      border-radius: 999px;
      background: var(--primary-color);
      color: var(--text-primary-color, #fff);
      font-size: 13px;
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.25);
      --mdc-icon-size: 16px;
    }
    .node.on {
      background: rgba(3, 169, 244, 0.12);
      border-left-color: var(--primary-color);
    }
    .node.before {
      box-shadow: inset 0 2px 0 var(--primary-color);
    }
    .node.after {
      box-shadow: inset 0 -2px 0 var(--primary-color);
    }
    .branch.into > .node {
      outline: 2px dashed var(--primary-color);
      outline-offset: -2px;
    }
    .label {
      display: flex;
      flex-direction: column;
      min-width: 0;
      flex: 1;
    }
    .label b {
      font-weight: 500;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .label small {
      color: var(--secondary-text-color);
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .badge {
      font-size: 11px;
      padding: 1px 6px;
      border-radius: 999px;
      background: rgba(127, 127, 127, 0.16);
      color: var(--secondary-text-color);
    }
    .pane-title {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 18px;
      font-weight: 500;
      margin-bottom: 12px;
    }
    .tree-tools {
      display: flex;
      gap: 4px;
      justify-content: flex-end;
      padding: 0 4px 6px;
    }
    .tree-tools button {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 3px 8px;
      border: 0;
      border-radius: 999px;
      background: none;
      color: var(--secondary-text-color);
      font: inherit;
      font-size: 12px;
      cursor: pointer;
      --mdc-icon-size: 16px;
    }
    .toast {
      position: fixed;
      z-index: 40;
      left: 50%;
      bottom: 28px;
      transform: translate(-50%, 8px);
      display: flex;
      align-items: center;
      gap: 10px;
      box-sizing: border-box;
      max-width: calc(100vw - 32px);
      padding: 12px 18px;
      border-radius: 12px;
      background: var(--primary-text-color, #212121);
      color: var(--card-background-color, #fff);
      font-size: 14px;
      box-shadow: 0 10px 30px rgba(0, 0, 0, 0.28);
      pointer-events: none;
      opacity: 0;
      transition: opacity 0.18s ease, transform 0.18s ease;
      --mdc-icon-size: 20px;
    }
    .toast.on {
      opacity: 1;
      transform: translate(-50%, 0);
    }
    /* empty: no box left while it fades */
    .toast:not(.on) {
      visibility: hidden;
    }
    @media (prefers-reduced-motion: reduce) {
      .toast {
        transition: none;
      }
    }
    .tree-tools button:first-child {
      margin-right: auto;
    }
    .tree-tools button.on {
      background: rgba(3, 169, 244, 0.12);
      color: var(--primary-color);
    }
    .marks {
      display: grid;
      gap: 10px;
      margin: 4px 0 16px;
      --mdc-icon-size: 20px;
    }
    .marks > div {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
    }
    .mark-acts {
      display: grid;
      margin-bottom: 12px;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      border-radius: 12px;
      padding: 6px;
    }
    .mark-acts button {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 8px 10px;
      border: 0;
      border-radius: 8px;
      background: none;
      color: inherit;
      font: inherit;
      text-align: left;
      cursor: pointer;
      --mdc-icon-size: 18px;
    }
    .mark-acts button span {
      flex: 1;
    }
    .mark-acts button:hover {
      background: rgba(127, 127, 127, 0.12);
    }
    .mark-acts button.warn {
      color: var(--error-color, #db4437);
    }
    .mark-acts kbd {
      font: inherit;
      font-size: 12px;
      opacity: 0.6;
    }
    .rename input {
      box-sizing: border-box;
      width: 100%;
      padding: 10px 12px;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.2));
      border-radius: 8px;
      background: var(--card-background-color, #fff);
      color: inherit;
      font: inherit;
    }
    .rename {
      margin-bottom: 12px;
    }
    .paste-row {
      display: inline-flex;
      align-items: center;
      gap: 2px;
    }
    .tree-tools button:hover {
      background: color-mix(in srgb, var(--primary-text-color) 8%, transparent);
      color: var(--primary-text-color);
    }
    .pane-title .pt-name {
      display: flex;
      flex-direction: column;
      min-width: 0;
    }
    .pane-kind {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: 0 6px;
      font-size: 12px;
      font-weight: 500;
      color: var(--secondary-text-color);
    }
    .pane-kind code {
      font-size: 11px;
      opacity: 0.75;
    }
    .pane-title button {
      width: 36px;
      height: 36px;
      display: grid;
      place-items: center;
      border-radius: 50%;
      --mdc-icon-size: 20px;
    }
    .pane-title button:hover:not(:disabled) {
      background: rgba(127, 127, 127, 0.14);
    }
    .pane-title button.on {
      color: var(--primary-color);
    }
    .pane-title .del {
      color: var(--error-color, #db4437);
    }
    /* the YAML pane's card / panel / dashboard switch: text buttons, shortened when the pane is narrow */
    .pane-title .seg {
      flex: 0 1 auto;
      min-width: 0;
      font-size: 13px;
    }
    .pane-title .seg button {
      display: block;
      width: auto;
      height: auto;
      min-width: 0;
      max-width: 140px;
      padding: 5px 12px;
      border-radius: 0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .pane-title .seg button.on {
      background: var(--primary-color);
      color: var(--text-primary-color, #fff);
    }
    .pane-title .seg button:disabled {
      opacity: 0.4;
    }
    .hint {
      color: var(--secondary-text-color);
      margin-bottom: 12px;
    }
    .link {
      color: var(--primary-color);
      font-weight: 500;
      padding: 6px 0;
    }
    .sub-add {
      margin-bottom: 12px;
    }
    .picker {
      display: grid;
      gap: 6px;
    }
    .search {
      width: 100%;
      box-sizing: border-box;
      padding: 9px 12px;
      border-radius: 10px;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.2));
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color);
      font: inherit;
      margin-bottom: 4px;
    }
    .pick-fold > summary {
      cursor: pointer;
      list-style: none;
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 6px 0;
    }
    .pick-fold > summary::-webkit-details-marker {
      display: none;
    }
    .pick-fold > summary::before {
      content: "▸";
      transition: transform 0.15s;
    }
    .pick-fold[open] > summary::before {
      transform: rotate(90deg);
    }
    .pick-fold > summary .count {
      margin-left: auto;
      font-weight: 400;
    }
    .pick-fold > .picker {
      padding-bottom: 6px;
    }
    .pick-group {
      margin: 8px 0 2px;
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--secondary-text-color);
    }
    /* needs another card installed first: shown, not clickable */
    .pick:disabled {
      opacity: 0.6;
      cursor: not-allowed;
    }
    .pick:disabled small {
      color: var(--warning-color, #e65100);
    }
    .pick {
      display: flex;
      align-items: center;
      gap: 12px;
      text-align: start;
      padding: 10px 12px;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      border-radius: 12px;
    }
    /* a card of another dashboard: a tick beside it, to add several together */
    .imp {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .imp > input {
      margin: 0;
    }
    .imp > input:disabled {
      opacity: 0.45;
      cursor: default;
    }
    .imp > .pick {
      flex: 1;
      min-width: 0;
    }
    /* a long entity id breaks, or the narrow "Add a card here" scrolls sideways */
    .imp,
    .imp > .pick > span {
      min-width: 0;
      overflow-wrap: anywhere;
    }
    .imp-bar {
      position: sticky;
      /* down over the pane's padding, or the next row shows under it */
      bottom: -16px;
      z-index: 1;
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 10px 0 20px;
      background: var(--card-background-color, #fff);
    }
    .pick:hover {
      background: rgba(127, 127, 127, 0.08);
    }
    .pick span {
      display: flex;
      flex-direction: column;
    }
    .pick small {
      color: var(--secondary-text-color);
    }
    .foot {
      flex: none;
      padding: 6px 16px;
      font-size: 12px;
      color: var(--secondary-text-color);
      border-top: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      background: var(--card-background-color, #fff);
    }
    @media (max-width: 1100px) {
      .grip {
        display: none;
      }
      .body {
        grid-template-columns: minmax(0, 1fr) minmax(320px, 400px);
        grid-template-rows: minmax(0, 1fr) minmax(0, 1fr);
      }
      .left {
        grid-column: 2;
        grid-row: 1;
      }
      .stage {
        grid-column: 1;
        grid-row: 1 / span 2;
      }
      .right {
        grid-column: 2;
        grid-row: 2;
        border-top: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      }
    }
  `,
  Ya
];
let Po = Gt;
customElements.get("glass-studio") || customElements.define("glass-studio", Po);
function Bi(i) {
  i.mode && (F.mode = i.mode), F.mode === "desktop" && (F.mode = "tablet");
  const e = Lt()[F.mode];
  F.w = e?.w, F.h = e?.h;
  const t = document.createElement("dialog");
  t.className = "glass-studio-dialog", t.style.cssText = "position:fixed;inset:0;width:100vw;height:100dvh;max-width:none;max-height:none;margin:0;padding:0;border:none;background:transparent;overflow:hidden";
  const o = document.createElement("glass-studio");
  o.hass = i.hass, o.lovelace = i.lovelace, o.config = structuredClone(i.config), o.onChange = i.onChange;
  const a = () => {
    o.flush(), t.close(), t.remove(), window.dispatchEvent(new CustomEvent("glass-preview-mode", { detail: F.mode }));
  };
  return o.onClose = a, o.haDialog = i.dialog, o.standalone = !!i.standalone, o.footer = i.footer, t.addEventListener("cancel", (s) => {
    s.preventDefault(), a();
  }), t.appendChild(o), (document.querySelector("home-assistant")?.shadowRoot ?? document.body).appendChild(t), t.showModal(), o;
}
window.addEventListener("glass-open-studio", (i) => {
  const e = i.detail;
  e.studio = Bi(e);
});
function Wa(i) {
  return i.some((e) => e instanceof Element && (e.getAttribute("role") === "tab" || e.hasAttribute("data-view-switch")));
}
async function Ll(i) {
  const e = document.querySelector("home-assistant");
  if (!e?.hass || document.querySelector("home-assistant")?.shadowRoot?.querySelector("dialog.glass-studio-dialog")) return;
  (async () => {
    if (!customElements.get("hui-card-element-editor"))
      try {
        (await window.loadCardHelpers?.())?.createCardElement({ type: "vertical-stack", cards: [] }), await (await customElements.whenDefined("hui-vertical-stack-card")).getConfigElement?.();
      } catch {
      }
  })();
  let t;
  try {
    t = JSON.parse(localStorage.getItem(Ri) ?? "undefined");
  } catch {
    t = void 0;
  }
  const o = location.pathname.split("/")[1], a = i !== void 0 ? i : o && o !== "lovelace" && !o.startsWith("config") ? o : t ?? null, s = Bi({ config: {}, hass: e.hass, onChange: () => {
  }, standalone: !0 });
  customElements.whenDefined("hui-card-element-editor").then(() => s.requestUpdate());
  const n = window.setInterval(() => {
    if (!s.isConnected) return window.clearInterval(n);
    e.hass && s.hass !== e.hass && (s.hass = e.hass);
  }, 1e3);
  return await s.openDashboard(a), s;
}
export {
  Jr as DEMO_POPUPS,
  Zr as ROOMS_POPUPS,
  tl as addDemos,
  rl as checkDemos,
  zl as loadEditor,
  Ln as makeEditor,
  Ll as openStandaloneStudio,
  Bi as openStudio,
  Pl as specs
};
