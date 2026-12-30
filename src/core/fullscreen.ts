/**
 * A dashboard over the whole screen: Home Assistant's sidebar (by its own kiosk mode) and header hidden. The dashboard's
 * `fullscreen: true` says so for every device, `?fullscreen=on` / `?fullscreen=off` in the page's address for this one –
 * the address wins (a wall tablet alone, or the way back to the bars). A dock moving to another view drops it from the
 * address: it is put back there, so a reload keeps it. In HA's edit mode the bars are there.
 */
type Root = HTMLElement & { lovelace?: { editMode?: boolean } };
type App = HTMLElement & { hass?: { kioskMode?: boolean } };

const HIDE = `
  .header { display: none !important; }
  hui-view-container { --header-height: 0px; padding-top: var(--safe-area-inset-top, 0px) !important; }
`;

/** what the address asked for since the page was loaded (undefined: nothing – the dashboard's setting decides) */
let asked: boolean | undefined;
let owner: HTMLElement | undefined;
let root: Root | undefined;
let style: HTMLStyleElement | undefined;
/** HA's kiosk mode turned on here (not by its app or another card): only then is it turned off again */
let ours = false;
let release: number | undefined;

function readAddress() {
  const q = new URLSearchParams(location.search).get("fullscreen");
  if (q === "on" || q === "off") asked = q === "on";
}
readAddress();

/** Moved within the page without it (a choice of the address only, never the dashboard's setting): back into the address (as text – URLSearchParams would rewrite the other ones) */
function keepAddress() {
  if (asked === undefined || new URLSearchParams(location.search).has("fullscreen")) return;
  history.replaceState(history.state, "", `${location.pathname}${location.search ? `${location.search}&` : "?"}fullscreen=${asked ? "on" : "off"}${location.hash}`);
}

const kiosk = (enable: boolean) => window.dispatchEvent(new CustomEvent("hass-kiosk-mode", { detail: { enable } }));

function rootOf(el: Node): Root | undefined {
  for (let n: Node | null = el; n; n = n.parentNode ?? (n as ShadowRoot).host ?? null) if ((n as Element).localName === "hui-root") return n as Root;
  return undefined;
}

/** By the dashboard shown, every second: cheap when nothing changed. `setting`: its own `fullscreen`. */
export function syncFullscreen(el: HTMLElement, setting = false) {
  readAddress();
  const on = asked ?? setting;
  if (!on && !root && asked === undefined) return;
  const r = rootOf(el);
  if (!r) return;
  clearTimeout(release);
  owner = el;
  if (!r.lovelace?.editMode) keepAddress();
  if (on && !r.lovelace?.editMode) show(r);
  else hide();
}

/** The dashboard went away: another one may take over at once (a change of view), else HA's bars come back. */
export function leaveFullscreen(el: HTMLElement) {
  if (owner !== el) return;
  clearTimeout(release);
  release = window.setTimeout(() => {
    owner = undefined;
    hide();
  }, 300);
}

function show(r: Root) {
  if (root === r && style?.isConnected) return;
  if (!root && !(document.querySelector("home-assistant") as App | null)?.hass?.kioskMode) {
    ours = true;
    kiosk(true);
  }
  root = r;
  style ??= Object.assign(document.createElement("style"), { textContent: HIDE });
  r.shadowRoot?.append(style);
}

function hide() {
  if (!root) return;
  root = undefined;
  style?.remove();
  if (ours) kiosk(false);
  ours = false;
}
