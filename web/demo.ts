// The live demo for the web site: the real cards on the made-up demo home, no Home
// Assistant needed. The page around it steers it with the address or postMessage:
//   ?look=liquid|frosted|apple-home|light|solid  &night=1  &open=lights (a pop-up)
//   ?dash=house  the house dashboard, ?dash=rooms  the rooms dashboard (&view=number|climate its other pages) instead of the classic one
//   ?studio=1  Dashboard Studio over it, editing this very dashboard
//   ?weather=rain|snow|…  &garden=summer|autumn|bare|snow  &scene=modern|classic  the house dashboard in live weather
//   postMessage({ glass: { look, night, open, weather, garden, scene } })
// Phone or tablet is the frame's width, as on a real screen (under 700 px: phone).
import "./icons";
import "./ha-runtime";
import "./editor-shims";
import "../src/index";
import { DEMO_DASHBOARD, HOUSE_DASHBOARD, ROOMS_DASHBOARD } from "../src/demo/dashboard";
import { demoHass, onDemoChange } from "../src/demo/hass";
import { loadEditor } from "../src/editor/lazy";
import { setSelected } from "../src/core/select";

type Dash = HTMLElement & { setConfig(c: unknown): void; hass: unknown };

// the custom cards the dashboard uses besides the glass ones – the same releases as the
// author's own Home Assistant (copied to vendor/ when the demo is built). Bubble Card at once
// (the pop-ups and the dock need it), the others only once a card of theirs is on screen:
// the charts and layouts sit in pop-ups, and a page that never opens them never loads them.
const vendorBase = new URL("./vendor/", import.meta.url);
const loaded = new Set<string>();
function vendor(name: string) {
  if (loaded.has(name)) return;
  loaded.add(name);
  const s = document.createElement("script");
  s.type = "module";
  s.src = new URL(`${name}.js`, vendorBase).href;
  s.onerror = () => console.warn(`demo: ${name} not available`);
  document.head.appendChild(s);
}
vendor("bubble-card");
const ON_DEMAND: Record<string, string> = { "apexcharts-card": "apexcharts-card", "layout-card": "layout-card", "solar-arc-card": "solar-arc-card" };
(window as any).glassDemoNeed = (tag: string) => ON_DEMAND[tag] && vendor(ON_DEMAND[tag]);
// the rest in the background once the dashboard is up – or as soon as a pop-up opens
const rest = () => Object.values(ON_DEMAND).forEach(vendor);
window.addEventListener("load", () => setTimeout(rest, 2500), { once: true });
window.addEventListener("location-changed", () => location.hash && rest());

const q = new URLSearchParams(location.search);
// ?dash=rooms: the rooms demo (a dock at the side, rooms picked at the bottom); &view=number: another of its views
const DASHES: Record<string, typeof DEMO_DASHBOARD> = { rooms: ROOMS_DASHBOARD, house: HOUSE_DASHBOARD };
const views = (DASHES[q.get("dash") ?? ""] ?? DEMO_DASHBOARD).views;
const base = structuredClone((views.find((v: { path?: string }) => v.path === q.get("view")) ?? views[0]).cards[0]);
// a page that takes its pop-ups from another one: there is no Home Assistant to ask for it here
if (base.overlay_source?.view) {
  const from = views.find((v: { path?: string }) => v.path === base.overlay_source.view)?.cards[0];
  base.overlay = [...structuredClone(from?.overlay ?? []).filter((c: { type: string }) => c.type === "custom:glass-popup"), ...(base.overlay ?? [])];
  delete base.overlay_source;
}
// trying a pop-up out: cards kept in sessionStorage (glass-demo-overlay, a JSON list) join the overlay
try {
  const extra = JSON.parse(sessionStorage.getItem("glass-demo-overlay") ?? "[]");
  if (Array.isArray(extra) && extra.length) base.overlay = [...(base.overlay ?? []), ...extra];
} catch {
  /* nothing to add */
}
// the house in live weather: the pictures are beside the demo; what is asked for stays in the address (the dashboard reads it there)
if (q.get("dash") === "house" && (q.get("weather") || q.get("garden") || q.get("scene"))) base.house = { scene: q.get("scene") ?? "modern" };
function outside(m: { weather?: string; garden?: string; scene?: string }) {
  const u = new URL(location.href);
  for (const k of ["weather", "garden"] as const) if (m[k] !== undefined) m[k] ? u.searchParams.set(k, m[k]!) : u.searchParams.delete(k);
  history.replaceState(history.state, "", u);
  const house = { ...(base.house ?? { scene: "modern" }), ...(m.scene ? { scene: m.scene } : {}) };
  base.house = house;
  if (edited) edited = { ...edited, house };
  apply();
}
const state = { look: q.get("look") ?? base.look, night: q.get("night") === "1" };
// what Dashboard Studio changed: the dashboard keeps it while the page is open
let edited: Record<string, any> | undefined;

// part of a page that scrolls: the wheel is the page's (or a pop-up's), never a dial's or a slider's
if (window.parent !== window && q.get("studio") !== "1") {
  window.addEventListener("wheel", (e) => e.stopImmediatePropagation(), { capture: true, passive: true });
  // a panel in pages keeps the wheel to itself (overscroll-behavior: contain): here it lets it through to the page.
  // In the card's own styles, before the first panel is made: it writes its style attribute anew with every change
  const through = new CSSStyleSheet();
  through.replaceSync(".body.paged { overscroll-behavior: auto !important; }");
  (customElements.get("glass-panel") as unknown as { elementStyles?: unknown[] } | undefined)?.elementStyles?.push(through);
  // on a tablet the dashboard is the whole screen: no few pixels of the document to scroll first
  const still = document.createElement("style");
  still.textContent = "@media (min-width: 700px) { html, body { overflow: clip; } }";
  document.head.append(still);
}

const root = document.getElementById("root")!;
const dash = document.createElement("glass-dashboard") as Dash;

const haBase = () => ({ language: "en", locale: { language: "en", number_format: "language", time_format: "24" }, themes: { darkMode: state.night }, user: { id: "demo", name: "Demo", is_admin: true } });

function apply() {
  const night = state.night;
  // the made-up home's day / night: the dashboard follows HA's dark mode here
  dash.setConfig({ ...(edited ?? base), look: state.look, appearance: night ? "dark" : "light", offset: "0px" });
  dash.hass = haBase();
  document.documentElement.toggleAttribute("dark", night);
}

/** HA's router, as far as the demo needs it: #pop-up links and the back button. */
function go(path: string) {
  const url = path.startsWith("#") ? `${location.pathname}${location.search}${path}` : path;
  history.pushState(null, "", url);
  window.dispatchEvent(new CustomEvent("location-changed", { detail: { replace: false } }));
  window.dispatchEvent(new HashChangeEvent("hashchange"));
}
window.addEventListener("hass-action", (e) => {
  const { config, action } = (e as CustomEvent).detail ?? {};
  const a = config?.[`${action}_action`];
  if (a?.action === "navigate" && a.navigation_path) go(a.navigation_path);
  else if (a?.action === "url" && a.url_path) window.open(a.url_path, "_blank", "noopener");
});
// Bubble Card's own navigation event
window.addEventListener("location-changed", () => parent.postMessage({ glassDemo: { from: window.name, hash: location.hash } }, "*"));

apply();
root.appendChild(dash);

/** Dashboard Studio on this dashboard: changes show on it, nothing is saved anywhere. */
async function studio() {
  const { openStudio } = await loadEditor();
  if (document.querySelector("dialog.glass-studio-dialog")) return;
  openStudio({
    config: structuredClone(edited ?? { ...base, look: state.look }),
    hass: demoHass(haBase() as any) as any,
    footer: "",
    mode: q.get("mode") === "mobile" ? "mobile" : "tablet",
    onChange: (c) => {
      edited = c;
      apply();
    },
  });
}
if (q.get("studio") === "1") setTimeout(studio, 300);
if (q.get("open")) setTimeout(() => go(`#${q.get("open")}`), 1500);

window.addEventListener("message", (e) => {
  const m = (e.data as { glass?: { look?: string; night?: boolean; open?: string; studio?: boolean; weather?: string; garden?: string; scene?: string } })?.glass;
  if (!m) return;
  if (m.look) state.look = m.look;
  if (m.night !== undefined) state.night = m.night;
  if (m.look || m.night !== undefined) apply();
  if (m.weather !== undefined || m.garden !== undefined || m.scene !== undefined) outside(m);
  // nothing open: the house dashboard's first page too (Rooms is a page of its menu, not in the address)
  if (m.open === "" && q.get("dash") === "house") setSelected("page", "home");
  if (m.open !== undefined) go(m.open ? `#${m.open}` : location.pathname + location.search);
  if (m.studio) studio();
});

// A phone's dashboard swipes its rooms; on a computer the mouse drags them the same way
// (browsers only scroll sideways by touch or a trackpad). Not in the Studio, which has
// its own dragging.
let drag: { el: HTMLElement; x: number; left: number; moved: boolean } | undefined;
const sideways = (path: EventTarget[]) =>
  path.find((t): t is HTMLElement => {
    if (!(t instanceof HTMLElement)) return false;
    const o = getComputedStyle(t).overflowX;
    return (o === "auto" || o === "scroll") && t.scrollWidth > t.clientWidth + 4;
  });
window.addEventListener(
  "pointerdown",
  (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0 || document.querySelector("dialog.glass-studio-dialog")) return;
    const el = sideways(e.composedPath());
    if (el) drag = { el, x: e.clientX, left: el.scrollLeft, moved: false };
  },
  true,
);
window.addEventListener("pointermove", (e) => {
  if (!drag) return;
  const dx = e.clientX - drag.x;
  if (!drag.moved && Math.abs(dx) < 6) return;
  if (!drag.moved) {
    drag.moved = true;
    // follow the hand while it drags; the snap points take it again on release
    drag.el.style.scrollSnapType = "none";
    drag.el.style.scrollBehavior = "auto";
  }
  drag.el.scrollLeft = drag.left - dx;
});
window.addEventListener("pointerup", () => {
  if (!drag) return;
  const { el, moved } = drag;
  drag = undefined;
  if (!moved) return;
  el.style.scrollSnapType = "";
  el.style.scrollBehavior = "";
  // a drag is not a tap on the card it ended on
  const eat = (c: Event) => (c.stopPropagation(), c.preventDefault());
  window.addEventListener("click", eat, { capture: true, once: true });
  setTimeout(() => window.removeEventListener("click", eat, true), 100); // none came: nothing to eat later
});

// The screensaver player of the More pop-up (#screensaver): the media card's layout: screen over
// the whole page – as a kiosk shows a dashboard of its own. Esc, ✕ or back closes it.
let saver: HTMLElement | undefined;
function screensaver(open: boolean) {
  if (!open) {
    saver?.remove();
    saver = undefined;
    root.style.display = "";
    return;
  }
  if (saver) return;
  history.replaceState(null, "", location.pathname + location.search + "#screensaver");
  saver = document.createElement("div");
  saver.style.cssText = "position:fixed;inset:0;z-index:2147483000;background:#000";
  const card = document.createElement("glass-media") as Dash;
  card.setConfig({
    type: "custom:glass-media",
    entity: "media_player.kitchen_speaker",
    entities: ["media_player.office_speaker", "media_player.living_room_speaker", "media_player.bathroom_speaker"],
    layout: "screen",
  });
  const feed = () => (card.hass = demoHass(haBase() as any));
  feed();
  const off = onDemoChange(feed);
  card.style.cssText = "display:block;height:100%";
  const close = document.createElement("button");
  close.textContent = "✕";
  close.setAttribute("aria-label", "Close");
  close.style.cssText =
    "position:absolute;top:max(14px,env(safe-area-inset-top));right:16px;z-index:2;width:40px;height:40px;border:0;border-radius:50%;background:rgba(255,255,255,.16);color:#fff;font-size:18px;cursor:pointer;backdrop-filter:blur(12px)";
  close.onclick = () => go(location.pathname + location.search);
  saver.append(card, close);
  document.body.appendChild(saver);
  // the dashboard away meanwhile: the screen takes the whole page (not up to the dashboard's dock)
  root.style.display = "none";
  const was = saver;
  const gone = new MutationObserver(() => !was.isConnected && (off(), gone.disconnect()));
  gone.observe(document.body, { childList: true });
}
const onHash = () => screensaver(location.hash === "#screensaver");
window.addEventListener("location-changed", onHash);
window.addEventListener("popstate", onHash);
window.addEventListener("keydown", (e) => e.key === "Escape" && saver && go(location.pathname + location.search));

// drawn: the page around it can show it. Its frame's load event may never come – on a phone
// something in the Classic dashboard never stops loading.
setTimeout(() => parent !== window && parent.postMessage({ glassDemo: { from: window.name, ready: true } }, "*"), 300);
