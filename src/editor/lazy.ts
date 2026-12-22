/*
 * The way from the cards to their editor. The cards' editors, Dashboard Studio and the demo
 * dashboards are a file of their own (dist/glass-editor.js), downloaded when someone edits – a
 * phone or a wall tablet that only shows a dashboard never gets it. Nothing in src/cards or
 * src/core may import the rest of src/editor except as types; this file is the only door.
 */
import { tr } from "../i18n";
import type { HomeAssistant } from "../core/types";

type Editor = typeof import("./index");
type SpecName = { [K in keyof Editor["specs"]]: K extends `${string}Spec` ? K : never }[keyof Editor["specs"]];

let editor: Editor | undefined;
let loading: Promise<Editor> | undefined;

const haRoot = () => document.querySelector("home-assistant") as (HTMLElement & { hass?: HomeAssistant }) | null;

/** The editor's file, downloaded once. Rejects (and says so in HA) when it can't be had; the next call tries again. */
export function loadEditor(): Promise<Editor> {
  return (loading ??= import("./index").then(
    (m) => {
      // the cards were updated under an open page: the new editor came with new cards of its own
      if (m.loadEditor !== loadEditor) throw failed();
      return (editor = m);
    },
    (e) => {
      console.warn("glass-cards: the editor could not be loaded", e);
      throw failed();
    },
  ));
}

function failed(): Error {
  loading = undefined;
  const message = tr("The editor could not be loaded. Reload the page and try again.");
  haRoot()?.dispatchEvent(new CustomEvent("hass-notification", { detail: { message }, bubbles: true, composed: true }));
  return new Error(message);
}

/**
 * A card's visual editor (`getConfigElement`) by its spec's name in ./specs. HA waits for a
 * promise; once the editor is here the element comes at once – the editor and Dashboard Studio
 * themselves count on that.
 */
export function cardEditor(spec: SpecName): HTMLElement | Promise<HTMLElement> {
  return editor ? editor.makeEditor(editor.specs[spec]) : loadEditor().then((m) => m.makeEditor(m.specs[spec]));
}

/** Dashboard Studio over any page with HA's frontend: `glassStudio()` in the console. */
(window as any).glassStudio = (url?: string | null) => loadEditor().then((m) => m.openStandaloneStudio(url));

/** `?glass-studio` in the address (`?glass-studio=<dashboard>` for a given one) opens the studio. */
function studioFromUrl() {
  const q = new URLSearchParams(location.search);
  if (!q.has("glass-studio")) return;
  const v = q.get("glass-studio");
  q.delete("glass-studio");
  history.replaceState(history.state, "", `${location.pathname}${q.toString() ? `?${q}` : ""}${location.hash}`);
  const studio = loadEditor();
  studio.catch(() => undefined);
  // HA's frontend may still be starting: wait for it (up to ~20 s)
  let tries = 0;
  const go = () => {
    if (haRoot()?.hass) void studio.then((m) => m.openStandaloneStudio(v ? v : undefined)).catch(() => undefined);
    else if (++tries < 40) setTimeout(go, 500);
  };
  go();
}
studioFromUrl();
window.addEventListener("location-changed", () => setTimeout(studioFromUrl, 0));
