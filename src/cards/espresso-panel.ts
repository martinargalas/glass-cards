import { html, LitElement, nothing } from "lit";
import type { BaseCardConfig, HomeAssistant } from "../core/types";
import { registerCard } from "../core/registry";
import { glassSwitch, glassSwitchStyles } from "../core/glass-switch";
import { haptic } from "../core/actions";
import { materials, liqPart, type Material } from "../core/materials";
import { espresso, espressoStatus } from "../core/espresso";
import { panelStyles } from "./program-panel";
import { locale, tr } from "../i18n";

/**
 * A La Marzocco espresso machine's side panel (Linea Micra, Linea Mini, GS3): what its tile keeps off
 * itself. Its state and when the boilers are hot in pills, the coffee boiler's temperature − / +, the
 * steam boiler and its level, prebrew / preinfusion, a backflush, and how many shots it pulled.
 *
 *   panel:
 *     type: custom:glass-espresso-panel
 *     la_marzocco: linea_micra          # its power switch, or the prefix its entities share
 */
interface EspressoPanelConfig extends BaseCardConfig {
  la_marzocco: string;
  shot_time?: number;
  /** the capsules' material (core/materials); default: a faint well */
  chip_glass?: Material;
  chip_color?: string;
  /** the backflush button's material */
  button_glass?: Material;
  button_color?: string;
  /** the switches' material; default: the plain track */
  toggle_glass?: Material;
  toggle_color?: string;
}

/** in the side panel the panel is the glass: a part's WebGL glass drawn as the CSS one */
const mat = (m?: Material, color?: string) => (m ? liqPart(m === "liquid-gl" ? "liquid" : m === "dark-liquid-gl" ? "dark-liquid" : m, color) : { cls: "", style: "" });

const PREBREW: Record<string, string> = { disabled: "Off", prebrew: "Prebrew", preinfusion: "Preinfusion", "prebrew-infusion": "Prebrew" };

class GlassEspressoPanel extends LitElement {
  static override properties = { hass: { attribute: false }, _confirm: { state: true } };
  declare hass?: HomeAssistant;
  declare _confirm: boolean;
  private _c: EspressoPanelConfig = { type: "", la_marzocco: "" };
  private _timer?: number;
  private _tick?: number;

  setConfig(c: EspressoPanelConfig) {
    if (!c.la_marzocco) throw new Error("la_marzocco is required");
    this._c = c;
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    clearTimeout(this._tick);
  }

  private _call(domain: string, service: string, data: Record<string, unknown>) {
    haptic("light");
    void this.hass?.callService(domain, service, data);
  }

  private _pill(icon: string, value: string, name: string, cls = "") {
    return html`<div class="pill ${cls}">${icon ? html`<ha-icon .icon=${icon}></ha-icon>` : nothing}<span class="pv">${value}</span>${name ? html`<span class="pn">${name}</span>` : nothing}</div>`;
  }

  private _switch(id: string, icon: string, label: string) {
    const st = this.hass!.states[id];
    if (!st) return nothing;
    const on = st.state === "on";
    return html`<div class="row">
      <span class="mn"><ha-icon .icon=${icon}></ha-icon>${label}</span>
      ${glassSwitch({ on, mat: mat(this._c.toggle_glass, this._c.toggle_color), label, disabled: st.state === "unavailable", onClick: () => this._call("switch", on ? "turn_off" : "turn_on", { entity_id: id }) })}
    </div>`;
  }

  private _chips(id: string, title: string, label: (o: string) => string) {
    const st = this.hass!.states[id];
    const opts = (st?.attributes.options as string[] | undefined) ?? [];
    if (!st || !opts.length) return nothing;
    const chip = mat(this._c.chip_glass, this._c.chip_color);
    return html`<section>
      <h4>${title}</h4>
      <div class="chips">
        ${opts.map(
          (o) => html`<button
            class="chip ${chip.cls} ${o === st.state ? "on" : ""}"
            style=${chip.style}
            aria-pressed=${o === st.state ? "true" : "false"}
            @click=${() => o !== st.state && this._call("select", "select_option", { entity_id: id, option: o })}
          >
            ${label(o)}
          </button>`,
        )}
      </div>
    </section>`;
  }

  /** the coffee boiler's temperature: − 93.5 °C +, in half degrees */
  private _temp(id: string) {
    const st = this.hass!.states[id];
    if (!st) return nothing;
    const v = Number(st.state);
    const min = Number(st.attributes.min ?? 85);
    const max = Number(st.attributes.max ?? 104);
    const step = Math.max(0.5, Number(st.attributes.step ?? 0.5));
    const set = (d: number) => {
      const n = Math.round(Math.min(max, Math.max(min, (Number.isFinite(v) ? v : min) + d * step)) * 10) / 10;
      if (n !== v) this._call("number", "set_value", { entity_id: id, value: n });
    };
    return html`<div class="row">
      <span class="mn"><ha-icon icon="mdi:thermometer"></ha-icon>${tr("Coffee temperature")}</span>
      <span class="step">
        <button class="pm" aria-label=${tr("Colder")} ?disabled=${v <= min} @click=${() => set(-1)}><ha-icon icon="mdi:minus"></ha-icon></button>
        <b>${Number.isFinite(v) ? `${v.toLocaleString(locale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ${st.attributes.unit_of_measurement ?? "°C"}` : "–"}</b>
        <button class="pm" aria-label=${tr("Warmer")} ?disabled=${v >= max} @click=${() => set(1)}><ha-icon icon="mdi:plus"></ha-icon></button>
      </span>
    </div>`;
  }

  protected override render() {
    const hass = this.hass;
    if (!hass) return nothing;
    const c = this._c;
    const m = espresso(hass, c.la_marzocco);
    const s = espressoStatus(hass, m, c.shot_time ?? 30);
    const S = (id: string) => hass.states[id];
    // heating or a shot: the minutes and the seconds move with the clock
    clearTimeout(this._tick);
    if (s.phase === "heating" || s.phase === "brewing") this._tick = window.setTimeout(() => this.requestUpdate(), 1000);
    const clock = (id: string) => {
      const at = Date.parse(S(id)?.state ?? "");
      return Number.isFinite(at) && at > Date.now() ? new Date(at).toLocaleTimeString(locale(), { hour: "2-digit", minute: "2-digit" }) : "";
    };
    const coffeeAt = clock(m.coffeeReady);
    const steamAt = S(m.steam)?.state === "on" ? clock(m.steamReady) : "";
    const shot = Number(S(m.shot)?.state);
    const cleaned = Date.parse(S(m.lastClean)?.state ?? "");
    const days = Number.isFinite(cleaned) ? Math.floor((Date.now() - cleaned) / 86400000) : NaN;
    const counters = m.counters.filter((id) => S(id) && S(id).state !== "unavailable");
    const btn = mat(c.button_glass, c.button_color);
    const flush = () => {
      if (!this._confirm) {
        haptic("light");
        this._confirm = true;
        clearTimeout(this._timer);
        this._timer = window.setTimeout(() => (this._confirm = false), 4000);
        return;
      }
      this._confirm = false;
      clearTimeout(this._timer);
      this._call("button", "press", { entity_id: m.flush });
    };
    const icon = { off: "mdi:power-sleep", heating: "mdi:thermometer-chevron-up", ready: "mdi:check-circle-outline", brewing: "mdi:timer-outline", water: "mdi:alert-circle-outline", backflush: "mdi:water-sync", unavailable: "mdi:help-circle-outline" }[s.phase];
    return html`
      <div class="group">${this._switch(m.power, "mdi:power", tr("Power"))} ${this._switch(m.steam, "mdi:kettle-steam-outline", tr("Steam boiler"))}</div>
      <div class="pills">
        ${this._pill(icon, s.phase === "brewing" ? `${s.word} · ${Math.round(s.secs ?? 0)} s` : s.word, tr("State"), s.phase === "water" ? "warn" : "")}
        ${coffeeAt ? this._pill("mdi:coffee", coffeeAt, tr("Coffee ready")) : nothing}
        ${steamAt ? this._pill("mdi:kettle-steam-outline", steamAt, tr("Steam ready")) : nothing}
        ${s.phase !== "brewing" && Number.isFinite(shot) && shot > 0 ? this._pill("mdi:timer-outline", `${Math.round(shot)} s`, tr("Last shot")) : nothing}
        ${Number.isFinite(days) ? this._pill("mdi:water-sync", days <= 0 ? tr("Today") : tr("{n} d ago").replace("{n}", String(days)), tr("Cleaned")) : nothing}
      </div>
      ${S(m.temp) ? html`<div class="group">${this._temp(m.temp)}</div>` : nothing}
      ${S(m.steam)?.state === "on" ? this._chips(m.steamLevel, tr("Steam"), (o) => tr("Level {n}").replace("{n}", o)) : nothing}
      ${this._chips(m.prebrew, tr("Prebrew"), (o) => (PREBREW[o] ? tr(PREBREW[o]) : (hass.formatEntityState?.(S(m.prebrew), o) ?? o)))}
      ${S(m.flush)
        ? html`<div class="acts">
            <button class="act stop ${this._confirm ? "sure" : ""} ${btn.cls}" style=${btn.style} ?disabled=${S(m.power)?.state !== "on" || s.phase === "backflush"} @click=${flush}>
              <ha-icon icon="mdi:water-sync"></ha-icon>${this._confirm ? tr("Tap again to backflush") : tr("Backflush")}
            </button>
          </div>`
        : nothing}
      ${counters.length
        ? html`<section>
            <h4>${tr("Made so far")}</h4>
            <div class="pills">${counters.map((id) => this._pill("", Number(S(id).state).toLocaleString(locale()), id.endsWith("flushes_made") || /flush/.test(id) ? tr("Flushes") : tr("Coffees")))}</div>
          </section>`
        : nothing}
    `;
  }

  static override styles = [glassSwitchStyles, materials, panelStyles];
}

registerCard("glass-espresso-panel", GlassEspressoPanel, {
  name: "Glass – espresso panel",
  description: "A La Marzocco espresso machine's side panel: temperature, steam, prebrew, backflush and its shots.",
});
