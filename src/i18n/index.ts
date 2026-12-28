/**
 * One dictionary for the cards and the editor. The source language is English: a text's
 * key is its English wording. Other languages are packs keyed by that text (./cs.ts, ./de.ts, ./el.ts, ./es.ts, ./fr.ts, ./ptBR.ts);
 * a text missing in a pack stays English. The language is the HA user's (Profile →
 * Language) – there is no other place to set it.
 *
 * A pack is a file of its own (dist/lang-<code>.js), downloaded only when its language is used:
 * cards and editors wait for it with their first drawing (langReady), a moment at most. A pack
 * must import nothing but types, or its file would load the whole bundle a second time.
 *
 *   tr("Nothing on")                       → "Nic neběží"
 *   tr("{n} lights", { n: 4 })             → "4 světla" (plural forms, Intl.PluralRules)
 *
 * Plural texts are objects by plural category: { one: "{n} light", other: "{n} lights" }.
 */
export type Plural = Partial<Record<Intl.LDMLPluralRule, string>>;
export type Dict = Record<string, string | Plural>;

/** English wording where it differs by count, or where the key is not the wording itself. */
const en: Dict = {
  "{n} lights": { one: "{n} light", other: "{n} lights" },
  "{n} cards": { one: "{n} card", other: "{n} cards" },
  "{n} pop-ups": { one: "{n} pop-up", other: "{n} pop-ups" },
  // keys that are not their own English wording
  "Good late morning": "Good morning",
  "co2.fresh": "Fresh",
  "co2.good": "Good",
  "co2.stale": "Stale – air it",
  "co2.poor": "Poor",
  "co2.verypoor": "Very poor",
  "co2.hazard": "Hazardous",
  "category.lights": "Lights",
  "category.blinds": "Blinds",
  "category.sound": "Sound",
  "category.cleaning": "Cleaning",
  "category.appliances": "Appliances",
  "category.switches": "Switches & sockets",
  "category.locks": "Locks & gates",
  "category.other": "Other",
  "compass.N": "N",
  "compass.E": "E",
  "compass.S": "S",
  "compass.W": "W",
  "compass.NE": "NE",
  "compass.SE": "SE",
  "compass.SW": "SW",
  "compass.NW": "NW",
  // a cover's states (cover.*): a blind's and a gate's alike
  "cover.open": "Open",
  "cover.is_open": "Open",
  "cover.is_closed": "Closed",
  "cover.opening": "Opening",
  "cover.closing": "Closing",
};

const LOADERS: Record<string, () => Promise<Dict>> = {
  cs: () => import("./cs").then((m) => m.cs),
  de: () => import("./de").then((m) => m.de),
  el: () => import("./el").then((m) => m.el),
  es: () => import("./es").then((m) => m.es),
  fr: () => import("./fr").then((m) => m.fr),
  "pt-BR": () => import("./ptBR").then((m) => m.ptBR),
};
/** The languages there is a pack for, by their own name (the editor's language picker). */
export const LANGS: [string, string][] = [
  ["en", "English"],
  ["cs", "Čeština"], // i18n-ok
  ["de", "Deutsch"],
  ["el", "Ελληνικά"], // i18n-ok
  ["es", "Español"], // i18n-ok
  ["fr", "Français"], // i18n-ok
  ["pt-BR", "Português (Brasil)"], // i18n-ok
];
/** The pack a language uses: "de-CH" → "de", "" without one (English). */
const codeOf = (l: string) => (l in LOADERS ? l : l.split("-")[0] in LOADERS ? l.split("-")[0] : "");

const packs: Record<string, Dict> = {};
/** Packs on their way (or failed: those stay English until the page is loaded again). */
const loading: Record<string, Promise<void>> = {};
/** How long the first drawing waits for a pack; later it is drawn anew when the pack comes. */
const WAIT = 1500;
const waits: Record<string, Promise<void> | undefined> = {};

let lang = "en";

/** Downloads a language's pack, once; then everything drawn is drawn anew ("glass-lang"). Never rejects. */
export function loadLang(l: string = lang): Promise<void> {
  const code = codeOf(l);
  if (!code) return Promise.resolve();
  return (loading[code] ??= LOADERS[code]()
    .then((d) => {
      packs[code] = d;
      waits[code] = undefined;
      window.dispatchEvent(new CustomEvent("glass-lang", { detail: l }));
    })
    .catch((e) => {
      waits[code] = undefined;
      console.warn(`glass-cards: the "${code}" texts could not be loaded, staying in English`, e);
    }));
}

/** What a drawing should wait for: the language's pack while it downloads – nothing once it is here, or late. */
export function langReady(l: string = lang): Promise<void> | undefined {
  const code = codeOf(l);
  if (!code || packs[code]) return undefined;
  if (!(code in loading)) {
    const load = loadLang(l);
    waits[code] = Promise.race([load, new Promise<void>((r) => setTimeout(r, WAIT))]).then(() => {
      waits[code] = undefined;
    });
  }
  return waits[code];
}

/** The HA user's language as a locale – for numbers, dates and times. */
export const locale = () => lang;

/** The UI language: the HA user's, "en" without a pack for it. */
export const uiLang = () => (codeOf(lang) ? lang : "en");

/** Follows the HA user's language; cards and editors call it with every new `hass`. */
export function syncLang(hass?: { locale?: { language?: string }; language?: string }) {
  const l = hass?.locale?.language || hass?.language;
  if (!l || l === lang) return;
  lang = l;
  void langReady();
  window.dispatchEvent(new CustomEvent("glass-lang", { detail: l }));
}

/** An English text in the UI language, with {name} filled in. */
export function tr(key: string, vars?: Record<string, string | number>): string {
  return trIn(uiLang(), key, vars);
}

/** The same in a given language (the editor may speak another one than the cards). */
export function trIn(language: string, key: string, vars?: Record<string, string | number>): string {
  const p = packs[codeOf(language)];
  let v: string | Plural = p?.[key] ?? en[key] ?? key;
  if (typeof v === "object") {
    const n = Number(vars?.n ?? 0);
    v = v[new Intl.PluralRules(p ? language : "en").select(n)] ?? v.other ?? key;
  }
  return vars ? v.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? String(vars[k]) : m)) : v;
}

// the language HA used last in this browser: its pack downloads along with Home Assistant's own start
try {
  const last = JSON.parse(localStorage.getItem("selectedLanguage") ?? "null");
  if (typeof last === "string") void langReady(last);
} catch {
  /* no storage */
}
