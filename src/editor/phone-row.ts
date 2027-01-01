import { css, html, nothing } from "lit";
import { phoneCount, withoutPhone } from "../core/phone";
import { preview, setPhoneScope } from "../core/settings";
import { guideLink } from "./guides";
import { t } from "./i18n";

/** Above a card's settings while the preview shows a phone: is what changes here for the phone alone, or for every screen.
 *  `inner`: of a card opened in a list, below the same row of the panel around it – without the guide's "?". */
export function phoneRow(raw: Record<string, any>, set: (next: Record<string, any>) => void, dashboard = false, inner = false) {
  if (preview.mode !== "mobile") return nothing;
  const all = !!preview.all;
  const n = phoneCount(raw, dashboard);
  return html`<div class="phone-row">
    <div class="phone-pick" role="group" aria-label=${t("Changes apply to")}>
      <span>${t("Changes apply to")}</span>
      <button class=${all ? "" : "on"} aria-pressed=${all ? "false" : "true"} @click=${() => setPhoneScope(false)}><ha-icon .icon=${"mdi:cellphone"}></ha-icon>${t("Phone only")}</button>
      <button class=${all ? "on" : ""} aria-pressed=${all ? "true" : "false"} @click=${() => setPhoneScope(true)}><ha-icon .icon=${"mdi:monitor-cellphone"}></ha-icon>${t("All screens")}</button>
      ${inner ? nothing : guideLink("phone")}
    </div>
    <div class="phone-hint">
      ${t(all ? "What you change here is used on every screen – except where the phone has a setting of its own." : "What you change here is used only on the phone; the rest stays as on the tablet.")}
      ${n ? html`${t("Different on the phone:")} ${n}. <button class="phone-clear" @click=${() => set(withoutPhone(raw, dashboard))}>${t("Remove the phone's settings")}</button>` : nothing}
    </div>
  </div>`;
}

/** In its place where the phone has no settings of its own (a sidebar, a card inside another card's). */
export const phoneSame = () => (preview.mode === "mobile" ? html`<div class="phone-row"><div class="phone-hint">${t("This part is the same on all screens.")}</div></div>` : nothing);

export const phoneRowStyles = css`
  .phone-row {
    margin-bottom: 14px;
  }
  .phone-pick {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    font-size: 13px;
  }
  .phone-pick span {
    margin-right: 4px;
  }
  .phone-pick button {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 5px 12px;
    border-radius: 16px;
    border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.2));
    background: none;
    color: var(--primary-text-color);
    font: inherit;
    cursor: pointer;
    --mdc-icon-size: 16px;
  }
  .phone-pick button.on {
    background: var(--primary-color);
    border-color: var(--primary-color);
    color: var(--text-primary-color, #fff);
  }
  .phone-hint {
    margin-top: 6px;
    font-size: 12.5px;
    line-height: 1.4;
    color: var(--secondary-text-color);
  }
  .phone-clear {
    padding: 0;
    border: 0;
    background: none;
    color: var(--primary-color);
    font: inherit;
    font-weight: 500;
    cursor: pointer;
  }
`;
