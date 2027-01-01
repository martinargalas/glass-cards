import type { PictureSource } from "./weather-pictures";
import type { GlassMode, HomeAssistant } from "./types";

/** What the house drawn behind the cards shows: its weather and garden (core/house); `calm`: nothing moves. */
export interface HouseSky {
  weather: string;
  garden: string;
  calm?: boolean;
  /** where the cameras' pictures of this weather come from (core/weather-pictures); none = their sunny ones */
  cameras?: PictureSource;
}

/**
 * Dashboard-wide defaults. `glass-dashboard` writes them from its config,
 * cards read them as a fallback between their own config and HA's locale.
 */
export interface GlassSettings {
  glass: GlassMode;
  /** Glass tier for cards inside panels (tiles, chips, buttons); undefined = same as the panel. */
  tile_glass?: GlassMode;
  /** Glass tier for buttons, chips and people; undefined = same as the card they sit on. */
  control_glass?: GlassMode;
  /** The look's material for the side column (Apple Home: dark liquid); panels with `role: sidebar` use it. */
  sidebar?: GlassMode;
  /** The look's room bar material (the light looks: a smoky bar without blur); undefined = liquid. */
  bar_glass?: "liquid" | "frosted" | "solid" | "none";
  /** Current layout mode, set by glass-dashboard before it builds its cards. */
  mode: "mobile" | "tablet" | "desktop";
  /** Day / night as glass-dashboard decided it (its `appearance`, e.g. by the sun); undefined = HA's dark mode. */
  dark?: boolean;
  /** The weather and garden of the dashboard's house (`house:`); undefined = no house. */
  sky?: HouseSky;
  /** The dashboard's accent colour (CSS colour), undefined = none. */
  accent?: string;
  /** The theme's two other colours (`palette`): only where a card's setting names them. */
  accent_2?: string;
  accent_3?: string;
  /** The accent wins over the cards' own colours (a thermostat's modes, a tile's colour). */
  accent_first?: boolean;
}

export const settings: GlassSettings = { glass: "auto", mode: "tablet" };

/** The accent colours offered (any CSS colour works too). */
export const ACCENTS: [string, string][] = [
  ["teal", "#0f7f86"],
  ["blue", "#3563ea"],
  ["rust", "#c4501f"],
  ["green", "#2c7a47"],
  ["slate", "#56677f"],
];

/**
 * Colour themes of a dashboard (`palette`): the accent and two colours that go with it. The accent works by itself
 * (docks, switches, bars), the other two only where a card's colour is set to `accent-2` / `accent-3` –
 * so changing the theme recolours what was given its colours, and nothing else.
 */
export const PALETTES: [id: string, name: string, colors: [string, string, string]][] = [
  ["lagoon", "Lagoon", ["#0f7f86", "#5fb3a6", "#7c8cf0"]],
  ["harbour", "Harbour", ["#2b6a8c", "#8cc3cc", "#e0a458"]],
  ["ember", "Ember", ["#b4481f", "#e8b04f", "#7f9073"]],
  ["grove", "Grove", ["#2c7a47", "#b9cf73", "#c98a52"]],
  ["slate", "Slate", ["#56677f", "#e28f6f", "#9db5c4"]],
  ["dune", "Dune", ["#9a6b45", "#dcbc92", "#5f858a"]],
];
/** The glass's tone on a whole dashboard (`glass_tone`): "r, g, b" and alpha by day and by night. None = neutral. */
export const GLASS_TONES: Record<string, { day: [string, number]; night: [string, number] }> = {
  cool: { day: ["150, 195, 255", 0.08], night: ["50, 95, 170", 0.1] },
  warm: { day: ["255, 205, 140", 0.085], night: ["150, 95, 45", 0.09] },
};
/** The names a colour setting takes for the theme's colours. */
export const THEME_COLORS = ["accent", "accent-2", "accent-3"];

/** The second and third colour without a palette: the appliances' own two, so a card set to them never falls to a shade of HA's accent. */
export const PLAIN_COLORS = ["#5fb3a6", "#7c8cf0"] as const;

/**
 * The dashboard's theme: one of the palettes, or `palette: custom` with the user's own three colours in
 * `custom_palette` – kept in the config while another palette is tried, so they are never lost. An `accent` alone
 * (from before the palettes) works on.
 */
export type ThemeConfig = { palette?: string; custom_palette?: (string | null)[]; accent?: string };
export function themeOf(c: ThemeConfig): [string?, string?, string?] {
  const p = c.palette === "custom" ? c.custom_palette : PALETTES.find(([id]) => id === c.palette)?.[2];
  return [accentColor(c.accent) ?? (p?.[0] || undefined), p?.[1] || PLAIN_COLORS[0], p?.[2] || PLAIN_COLORS[1]];
}

/** An accent's name (teal, blue…) or any CSS colour → the colour. */
export const accentColor = (a?: string) => (a ? (ACCENTS.find(([n]) => n === a)?.[1] ?? a) : undefined);

/**
 * A card's colour with the dashboard's accent: the card's own unless the accent comes
 * first (`accent_first`); without one of its own, the accent; else the fallback.
 */
export function withAccent(own: string | undefined, fallback?: string): string | undefined {
  if (settings.accent && settings.accent_first) return settings.accent;
  return own ?? settings.accent ?? fallback;
}

/** Night for the cards: the dashboard's appearance when there is one, else HA's dark mode. */
export function isDark(hass?: HomeAssistant, el?: Element): boolean {
  // the nearest glass-dashboard decides (the editor preview may differ from the real one behind it)
  return fromDashboard(el, "glassNight") ?? settings.dark ?? !!hass?.themes?.darkMode;
}

/** The weather and garden of the house behind the cards (the demo's cameras show the same); undefined = no house. */
export function houseSky(el?: Element): HouseSky | undefined {
  return fromDashboard<HouseSky>(el, "glassSky") ?? settings.sky;
}

/** A house with weather is drawn behind the cards. */
export function houseDrawn(el?: Element): boolean {
  return houseSky(el) !== undefined;
}

/** Editor preview forced to day / night: true / false; undefined = no override. */
export function previewNight(el?: Element): boolean | undefined {
  return fromDashboard(el, "glassPreviewNight");
}

function fromDashboard<T = boolean>(el: Element | undefined, fn: "glassNight" | "glassPreviewNight" | "glassSky"): T | undefined {
  for (let n: Node | null | undefined = el?.parentNode; n; n = n instanceof ShadowRoot ? n.host : n.parentNode) {
    const v = (n as unknown as { [k: string]: (() => T | undefined) | undefined })[fn]?.();
    if (v !== undefined) return v;
    if ((n as Element).tagName === "GLASS-DASHBOARD") return undefined;
  }
  return undefined;
}

/** The HA user's language (Profile → Language) – the only place it is set. */
export function language(hass?: HomeAssistant): string {
  return hass?.locale?.language || hass?.language || navigator.language || "en";
}

/** 12 / 24 h as the HA user's profile says; undefined = as the language writes it. */
export function hour12(hass?: HomeAssistant): boolean | undefined {
  const tf = hass?.locale?.time_format;
  if (tf === "12") return true;
  if (tf === "24") return false;
  if (tf === "system") return new Intl.DateTimeFormat(undefined, { hour: "numeric" }).resolvedOptions().hour12;
  return undefined;
}

let detected: Exclude<GlassMode, "auto"> | undefined;

/**
 * `auto` resolves to liquid only where it is both supported and affordable:
 * Chromium desktop with enough cores. Phones, tablets and Safari get frosted.
 */
export function resolveGlass(mode: GlassMode | undefined): Exclude<GlassMode, "auto"> {
  const m = mode && mode !== "auto" ? mode : settings.glass;
  if (m && m !== "auto") return m;
  if (!detected) {
    const ua = navigator.userAgent;
    const chromium = /Chrome\/\d+/.test(ua) && !/Edg\/|OPR\//.test(ua);
    const mobile = /Android|iPhone|iPad|Mobile/.test(ua);
    const reduced = matchMedia("(prefers-reduced-transparency: reduce)").matches;
    const cores = navigator.hardwareConcurrency || 4;
    // WebGL glass renders only on resize/scroll, so it is affordable on tablets too.
    let gl = false;
    try {
      gl = !!document.createElement("canvas").getContext("webgl");
    } catch {
      gl = false;
    }
    if (reduced) detected = "flat";
    else if (gl || (chromium && !mobile && cores >= 8)) detected = "liquid";
    // no WebGL (old tablets, phones): the light glass – frosted to look at, nothing blurred live
    else detected = "light";
  }
  return detected;
}

/**
 * Layout mode used by dashboards shown as an editor preview (HA's card editor
 * dialog is narrower than the device being designed for). Set from the editor;
 * dashboards in preview listen for `glass-preview-mode` on window.
 */
export const preview: { mode: "mobile" | "tablet" | "desktop"; w?: number; h?: number; all?: boolean } = { mode: "tablet" };

/** The preview shows a phone and what is changed there is for the phone alone (`all`: for every screen). */
export const phoneScope = () => preview.mode === "mobile" && !preview.all;
export function setPhoneScope(all: boolean) {
  preview.all = all;
  window.dispatchEvent(new CustomEvent("glass-phone-scope"));
}

export function setPreviewMode(mode: "mobile" | "tablet" | "desktop", size?: { w: number; h: number }) {
  // another device: a phone starts with changes of its own
  if (mode !== preview.mode) preview.all = false;
  preview.mode = mode;
  preview.w = size?.w;
  preview.h = size?.h;
  window.dispatchEvent(new CustomEvent("glass-preview-mode", { detail: mode }));
}

/** The preview's screen in CSS px: the size picked in the editor, else the mode's default. */
export function previewSize(mode: "mobile" | "tablet" | "desktop"): { w: number; h: number } {
  if (preview.w && preview.h && mode === preview.mode) return { w: preview.w, h: preview.h };
  return mode === "desktop" ? { w: 1600, h: 900 } : mode === "tablet" ? { w: 1280, h: 800 } : { w: 412, h: 915 };
}

/**
 * Looks: one key that sets the three glass levels (and the left column) at once.
 * Explicit glass / tile_glass / control_glass / a panel's own glass still win.
 */
export type Look = "liquid" | "frosted" | "light" | "solid" | "apple-home";
export const LOOKS: Record<
  Look,
  {
    glass: GlassMode;
    tile_glass?: GlassMode;
    control_glass?: GlassMode;
    sidebar?: GlassMode;
    bar_glass?: GlassSettings["bar_glass"];
    /** Areas that get the sidebar material, per device (default: the side column). */
    sidebar_areas?: Partial<Record<"mobile" | "tablet" | "desktop", string[]>>;
  }
> = {
  // panels in glass, room cards and chips in the Apple Home material
  liquid: { glass: "liquid", tile_glass: "home", control_glass: "home" },
  frosted: { glass: "frosted", tile_glass: "home", control_glass: "home" },
  // tiles straight on the wallpaper, the left column as the dark liquid sidebar
  // sidebar: the side column on tablets / computers; phones usually hide that column,
  // so there the header and the top bar carry the dark glass instead
  // no live blur anywhere: the panels show a once-blurred copy of the wallpaper, the room
  // bars are smoky without blur – near frosted, nearly free
  light: { glass: "light", tile_glass: "light", control_glass: "light", bar_glass: "solid" },
  // opaque surfaces only: nothing for the browser to blur, refract or blend
  solid: { glass: "solid", tile_glass: "solid", control_glass: "solid", bar_glass: "solid" },
  "apple-home": {
    glass: "none",
    tile_glass: "home",
    control_glass: "home",
    sidebar: "home",
    sidebar_areas: { mobile: ["header", "top"] },
  },
};
/** No / unknown `look` = liquid. */
export const lookOf = (look?: string) => (look && look in LOOKS ? LOOKS[look as Look] : LOOKS.liquid);
