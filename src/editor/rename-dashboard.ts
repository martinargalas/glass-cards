import { LitElement, css, html, nothing } from "lit";
import { t } from "./i18n";

/** What a name does to the dashboard: nothing more; a demo the cards keep up to date becomes the user's; the newest demo is copied. */
export type RenameKind = "plain" | "demo" | "newest";

const HINT: Record<RenameKind, string | undefined> = {
  plain: undefined,
  demo: "The cards keep this demo up to date and write over it. With a name of yours it becomes your own dashboard: new versions of the cards leave it alone and offer the newest demo beside it.",
  newest: "This demo belongs to the cards: the next version writes over it, so its name stays. Keep a copy under your own name – that one is never written over.",
};

/** A dashboard's name: a small window over the studio. `ready` only with a new name. */
export class GlassRenameDashboard extends LitElement {
  static override properties = { _name: { state: true } };
  now = "";
  kind: RenameKind = "plain";
  ready?: (name: string) => void;
  declare _name: string;

  override connectedCallback() {
    super.connectedCallback();
    this._name = this.kind === "newest" ? "" : this.now;
  }
  override firstUpdated() {
    this.renderRoot.querySelector("dialog")!.showModal();
    this.renderRoot.querySelector("input")!.select();
  }
  private _ok(e: Event) {
    e.preventDefault();
    const name = this._name.trim();
    if (!name) return;
    this.remove();
    if (name !== this.now) this.ready?.(name);
  }

  override render() {
    const hint = HINT[this.kind];
    const copy = this.kind === "newest";
    return html`<dialog
      aria-labelledby="h"
      @cancel=${(e: Event) => (e.preventDefault(), this.remove())}
      @keydown=${(e: KeyboardEvent) => e.stopPropagation()}
    >
      <form @submit=${this._ok}>
        <h2 id="h">${t(copy ? "Keep a copy as my own" : "Rename the dashboard")}</h2>
        ${hint ? html`<p>${t(hint)}</p>` : nothing}
        <label>${t("Name in the sidebar")}<input maxlength="60" autocomplete="off" .value=${this._name} @input=${(e: Event) => (this._name = (e.target as HTMLInputElement).value)} /></label>
        <div class="row">
          <button type="button" @click=${() => this.remove()}>${t("Cancel")}</button>
          <button type="submit" class="ok" ?disabled=${!this._name.trim() || (!copy && this._name.trim() === this.now)}>${t(copy ? "Keep a copy" : "Rename")}</button>
        </div>
      </form>
    </dialog>`;
  }

  static override styles = css`
    dialog {
      width: min(420px, calc(100vw - 32px));
      box-sizing: border-box;
      padding: 20px;
      border: 0;
      border-radius: 20px;
      background: var(--card-background-color, #fff);
      color: var(--primary-text-color, #1c1c1e);
      font: 400 14px/1.45 var(--ha-font-family-body, system-ui, sans-serif);
      box-shadow: 0 24px 70px rgba(0, 0, 0, 0.35);
    }
    dialog::backdrop {
      background: rgba(0, 0, 0, 0.45);
    }
    h2 {
      margin: 0 0 12px;
      font-size: 20px;
      font-weight: 600;
    }
    p {
      margin: 0 0 14px;
    }
    label {
      display: grid;
      gap: 6px;
      font-size: 13px;
      color: var(--secondary-text-color);
    }
    input {
      box-sizing: border-box;
      width: 100%;
      padding: 10px 12px;
      border: 1px solid var(--divider-color, rgba(0, 0, 0, 0.15));
      border-radius: 10px;
      background: none;
      color: var(--primary-text-color);
      font: inherit;
      font-size: 16px;
    }
    input:focus-visible,
    button:focus-visible {
      outline: 2px solid var(--primary-color);
      outline-offset: 1px;
    }
    .row {
      display: flex;
      justify-content: flex-end;
      gap: 6px;
      margin-top: 18px;
    }
    button {
      padding: 10px 16px;
      border: 0;
      border-radius: 999px;
      background: none;
      color: var(--primary-text-color);
      font: inherit;
      font-weight: 600;
      cursor: pointer;
    }
    .ok {
      background: var(--primary-color);
      color: var(--text-primary-color, #fff);
    }
    .ok:disabled {
      background: var(--secondary-background-color);
      color: var(--secondary-text-color);
      cursor: default;
    }
  `;
}
if (!customElements.get("glass-rename-dashboard")) customElements.define("glass-rename-dashboard", GlassRenameDashboard);

export function askName(o: Pick<GlassRenameDashboard, "now" | "kind" | "ready">) {
  document.body.append(Object.assign(document.createElement("glass-rename-dashboard") as GlassRenameDashboard, o));
}
