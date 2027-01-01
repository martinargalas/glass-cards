/*
 * The way from the editor to a guide on the website: a quiet "?" at the few sections where a fill-in is not enough
 * (several steps, or something to set up outside the Studio) – never at a single field, that has its helper.
 * Every address is here and scripts/check-guides.mjs (the build) looks for its heading in docs/.
 */
import { css, html, type TemplateResult } from "lit";
import { t } from "./i18n";

const DOCS = "https://glass.argalas.org/docs/";

export const GUIDES = {
  sometimes: ["recipes-intermediate#show-a-card-only-sometimes", "Show a card only sometimes"],
  dock: ["recipes-easy#a-dock-button-pop-up-or-page", "A dock button: pop-up or page"],
  phone: ["recipes-intermediate#a-different-design-for-phone-and-tablet", "A different design for phone and tablet"],
  weather: ["live-weather", "A house that follows the weather"],
  ownHouse: ["live-weather#your-own-house", "Your own house"],
  fold: ["recipes-intermediate#see-more-of-the-picture", "See more of the picture"],
  filters: ["recipes-intermediate#filters-in-a-pop-ups-header", "Filters in a pop-up's header"],
  frigate: ["recipes-advanced#cameras-with-frigate", "Cameras with Frigate"],
  calendar: ["recipes-easy#connect-a-calendar", "Connect a calendar"],
} as const;
export type Guide = keyof typeof GUIDES;

/** The "?" of a guide, or – `text` – a line of text where there is nothing yet. In a new tab: what is being edited stays. */
export function guideLink(g: Guide, slot = "", text: boolean | string = false): TemplateResult {
  const [path, title] = GUIDES[g];
  const name = `${t("Guide")}: ${t(title)}`;
  // in a section's header: a click must not fold the section
  const stop = (e: Event) => e.stopPropagation();
  return html`<a class="guide ${text ? "text" : ""}" slot=${slot} href=${DOCS + path} target="_blank" rel="noopener" title=${name} aria-label=${name} @click=${stop} @keydown=${stop}
    >${text ? t(text === true ? "How to do it" : text) : html`<ha-icon .icon=${"mdi:help-circle-outline"}></ha-icon>`}</a
  >`;
}

export const guideStyles = css`
  .guide {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: none;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    color: var(--secondary-text-color);
    text-decoration: none;
    --mdc-icon-size: 18px;
  }
  .guide:hover,
  .guide:focus-visible {
    color: var(--primary-text-color);
  }
  .guide:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: -2px;
  }
  /* in a section's header: before its arrow, which stays in line with the other sections' (over a long second line) */
  ha-expansion-panel:has(> .guide) {
    position: relative;
  }
  .guide[slot="icons"] {
    position: absolute;
    top: 8px;
    right: 40px;
    background: var(--ha-card-background, var(--card-background-color, #fff));
  }
  /* after a title in a line of text: the line stays as low as it was */
  .guided {
    display: flex;
    align-items: center;
    gap: 2px;
  }
  .guided .guide {
    margin: -7px 0;
  }
  .guide.text {
    display: inline-block;
    width: auto;
    height: auto;
    border-radius: 4px;
    margin: 6px 0 2px;
    color: var(--primary-color);
    font-size: 13px;
  }
`;
