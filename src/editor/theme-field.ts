import { LitElement, css, html, nothing } from "lit";
import { rgbOf } from "../core/colors";
import { PALETTES, themeOf, type ThemeConfig } from "../core/settings";
import { t } from "./i18n";

/**
 * The dashboard's colour theme in its editor: a palette to pick, and its three colours, each
 * replaceable by any other: that makes the theme "Custom", which stays there when another palette is
 * tried. Fires `theme-changed` with the keys to set (undefined = taken away).
 */
type Theme = ThemeConfig & { glass_tone?: string };
const KEYS = ["palette", "custom_palette", "accent", "glass_tone"] as const;
const ROWS: [string, string][] = [
  ["Accent", "Docks, switches, bars and progress by themselves"],
  ["Second colour", "Only where you pick it for a part of a card"],
  ["Third colour", "Only where you pick it for a part of a card"],
];
const TONES: [string | undefined, string, string][] = [
  [undefined, "Neutral", "#f4f4f5"],
  ["cool", "Cool", "#e4eefb"],
  ["warm", "Warm", "#fbf0df"],
];
const hexOf = (c?: string) => {
  const v = c ? rgbOf(c) : undefined;
  return v ? `#${v.map((n) => n.toString(16).padStart(2, "0")).join("")}` : undefined;
};

class GlassThemeField extends LitElement {
  static override properties = { config: { attribute: false }, saved: { attribute: false } };
  declare config?: Theme;
  /** the dashboard as it was when the editor opened: the way back from trying themes */
  declare saved?: Theme;

  /** The user's own colours: the ones kept, else a lone accent from before the palettes. */
  private _own(): (string | null)[] | undefined {
    const c = this.config ?? {};
    return c.custom_palette ?? (c.accent ? themeOf(c).map((x) => hexOf(x) ?? null) : undefined);
  }

  /** One of the three colours set by hand: the theme becomes the user's own. */
  private _setColor(i: number, hex: string | null) {
    const now: (string | null)[] = themeOf(this.config ?? {}).map((x) => hexOf(x) ?? null);
    now[i] = hex;
    this._set({ palette: "custom", custom_palette: now, accent: undefined });
  }

  private _set(patch: Theme) {
    this.dispatchEvent(new CustomEvent("theme-changed", { detail: patch, bubbles: true, composed: true }));
  }

  protected override render() {
    const c = this.config ?? {};
    const now = themeOf(c);
    const mine = this._own();
    const current = c.accent ? "custom" : c.palette;
    const pals: [string, string, (string | null | undefined)[]][] = [...PALETTES, ...(mine ? [["custom", "Custom", themeOf({ palette: "custom", custom_palette: mine })] as [string, string, (string | undefined)[]]] : [])];
    const saved = this.saved;
    const changed = !!saved && KEYS.some((k) => JSON.stringify(saved[k] ?? null) !== JSON.stringify(c[k] ?? null));
    return html`<p class="note">${t("For the new rooms dashboard. On the older one with room cards, the cards keep their own colours.")}</p>
      <div class="chips" role="radiogroup" aria-label=${t("Palette")}>
        ${pals.map(
          ([id, name, colors]) => html`<button
            role="radio"
            aria-checked=${id === current ? "true" : "false"}
            class=${id === current ? "on" : ""}
            @click=${() => id !== current && this._set({ palette: id, accent: undefined, custom_palette: mine })}
          >
            <span class="dots">${colors.filter(Boolean).map((x) => html`<i style="background:${x}"></i>`)}</span>${t(name)}
          </button>`,
        )}
      </div>
      ${ROWS.map(([name, hint], i) => {
        const hex = hexOf(now[i]);
        return html`<div class="row">
          <label class="disc ${hex ? "" : "empty"}" style=${hex ? `background:${hex}` : ""} title=${t(name)}>
            <input type="color" .value=${hex ?? "#808080"} aria-label=${t(name)} @change=${(e: Event) => this._setColor(i, (e.target as HTMLInputElement).value)} />
          </label>
          <span class="txt"><b>${t(name)}</b><small>${t(hint)}</small></span>
          <input
            class="hex"
            aria-label=${`${t(name)} – HEX`}
            placeholder="#RRGGBB"
            .value=${hex ?? ""}
            @change=${(e: Event) => {
              const el = e.target as HTMLInputElement;
              const v = el.value.trim();
              const x = (v.startsWith("#") ? v : `#${v}`).toLowerCase();
              if (!v) this._setColor(i, null);
              else if (!/^#[0-9a-f]{6}$/.test(x)) el.value = hex ?? "";
              else if (x !== hex) this._setColor(i, x);
            }}
          />
        </div>`;
      })}
      ${current || changed
        ? html`<div class="foot">
            ${changed ? html`<button class="link" @click=${() => this._set(Object.fromEntries(KEYS.map((k) => [k, saved![k]])) as Theme)}>${t("Back to the saved theme")}</button>` : nothing}
            ${current ? html`<button class="link" @click=${() => this._set({ palette: undefined, accent: undefined, custom_palette: mine })}>${t("No theme – Home Assistant's accent")}</button>` : nothing}
          </div>`
        : nothing}
      <div class="tone" id="tone"><b>${t("Glass tone")}</b><small>${t("All the dashboard's glass; a card's own glass colour wins")}</small></div>
      <div class="chips" role="radiogroup" aria-labelledby="tone">
        ${TONES.map(
          ([id, name, color]) => html`<button
            role="radio"
            aria-checked=${(c.glass_tone || undefined) === id ? "true" : "false"}
            class=${(c.glass_tone || undefined) === id ? "on" : ""}
            @click=${() => this._set({ glass_tone: id })}
          >
            <span class="dots"><i class="glass" style="background:${color}"></i></span>${t(name)}
          </button>`,
        )}
      </div>`;
  }

  static override styles = css`
    :host {
      display: block;
      margin: 4px 0 14px;
      color: var(--primary-text-color);
      font-size: 14px;
    }
    button {
      font: inherit;
      color: inherit;
      cursor: pointer;
    }
    button:focus-visible,
    input:focus-visible,
    .disc:focus-within {
      outline: 2px solid var(--primary-color);
      outline-offset: 2px;
    }
    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      margin-bottom: 14px;
    }
    .chips button {
      display: flex;
      align-items: center;
      gap: 8px;
      height: 40px;
      padding: 0 14px 0 10px;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.12));
      border-radius: 20px;
      background: none;
    }
    .chips button.on {
      border-color: var(--primary-color);
      box-shadow: inset 0 0 0 1px var(--primary-color);
    }
    .dots {
      display: flex;
    }
    .dots i {
      width: 18px;
      height: 18px;
      border-radius: 50%;
      box-shadow: 0 0 0 1.5px var(--card-background-color, #fff);
    }
    .dots i + i {
      margin-left: -6px;
    }
    .dots i.glass {
      box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.16);
    }
    .note {
      margin: 0 0 12px;
      font-size: 12px;
      line-height: 1.4;
      color: var(--secondary-text-color);
    }
    .tone {
      display: flex;
      flex-direction: column;
      margin: 14px 0 8px;
    }
    .tone b {
      font-weight: 500;
    }
    .tone small {
      font-size: 12px;
      color: var(--secondary-text-color);
    }
    .row {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 8px 0;
    }
    .disc {
      position: relative;
      flex: none;
      width: 36px;
      height: 36px;
      border-radius: 50%;
      box-shadow: inset 0 0 0 1px rgba(0, 0, 0, 0.14);
      cursor: pointer;
    }
    .disc.empty {
      background: linear-gradient(135deg, transparent 47%, var(--error-color, #db4437) 47% 53%, transparent 53%);
      box-shadow: inset 0 0 0 1px var(--divider-color, rgba(0, 0, 0, 0.3));
    }
    .disc input {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      opacity: 0;
      cursor: pointer;
    }
    .txt {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
    }
    .txt b {
      font-weight: 500;
    }
    .txt small {
      font-size: 12px;
      color: var(--secondary-text-color);
    }
    .hex {
      width: 96px;
      box-sizing: border-box;
      padding: 8px 10px;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.15));
      border-radius: 8px;
      background: none;
      color: inherit;
      font: inherit;
    }
    .foot {
      display: flex;
      flex-wrap: wrap;
      gap: 4px 16px;
      margin-top: 6px;
    }
    .link {
      border: 0;
      padding: 6px 0;
      background: none;
      color: var(--primary-color);
    }
  `;
}

if (!customElements.get("glass-theme-field")) customElements.define("glass-theme-field", GlassThemeField);
