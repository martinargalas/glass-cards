import { css, html, LitElement, nothing } from "lit";
import type { BaseCardConfig, HomeAssistant } from "../core/types";
import { registerCard } from "../core/registry";
import { glassSwitch, glassSwitchStyles } from "../core/glass-switch";
import { haptic } from "../core/actions";
import { materials, liqPart, type Material } from "../core/materials";
import { HC_ACTIVE, alertsOf, choiceName, clockOf, homeConnect, optionLabel, partName, programName, stateWord, type HomeConnect } from "../core/home-connect";
import { locale, tr } from "../i18n";

/**
 * A Home Connect appliance's side panel (a dishwasher's, a coffee machine's): what its tile keeps off itself.
 * What wants a hand (Water tank empty), its state in pills, the programs (drinks) to pick from, the program's
 * options – a choice as capsules (a coffee's strength), an amount as − / + (its size), a switch (Extra dry) –,
 * start / pause / stop, and how many it made – in the panel's ink,
 * the dashboard's accent (--glass-accent) for what is picked.
 *
 *   panel:
 *     type: custom:glass-program-panel
 *     home_connect: dishwasher          # the prefix its entities share, or any of them
 *     programs: [eco_50, auto_2, quick_45]   # optional: only these (the select's options, or their ends)
 */
interface ProgramPanelConfig extends BaseCardConfig {
  home_connect: string;
  programs?: string[];
  /** the program chips' material (core/materials); default: a faint well */
  chip_glass?: Material;
  chip_color?: string;
  /** the start / stop buttons' material; default: the accent (start), a faint well (the rest) */
  button_glass?: Material;
  button_color?: string;
  /** the option switches' material; default: the plain track */
  toggle_glass?: Material;
  toggle_color?: string;
}

/** in the side panel the panel is the glass: a part's WebGL glass drawn as the CSS one */
const mat = (m?: Material, color?: string) => {
  if (!m) return { cls: "", style: "" };
  const p = liqPart(m === "liquid-gl" ? "liquid" : m === "dark-liquid-gl" ? "dark-liquid" : m, color);
  return p;
};

/** the side panels' look (an appliance's, an espresso machine's): pills, capsules, wells, − / +, full-width buttons */
export const panelStyles = css`
      :host {
        display: flex;
        flex-direction: column;
        gap: 16px;
        color: inherit;
        --line: var(--glass-accent, var(--accent, #0a84ff));
        --gsw-on: var(--line);
        --well: color-mix(in srgb, currentColor 7%, transparent);
      }
      ha-icon {
        --mdc-icon-size: 16px;
        display: flex;
        opacity: 0.7;
      }
      h4 {
        margin: 0 0 8px 4px;
        font-size: 12px;
        font-weight: 600;
        letter-spacing: 0.04em;
        text-transform: uppercase;
        opacity: 0.55;
      }
      .pills {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      .pill {
        display: inline-flex;
        align-items: baseline;
        gap: 6px;
        padding: 8px 14px;
        border-radius: 999px;
        background: var(--well);
        box-shadow: inset 0 0 0 0.5px color-mix(in srgb, currentColor 10%, transparent);
        white-space: nowrap;
      }
      .pill ha-icon {
        align-self: center;
      }
      .pv {
        font-size: 14px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
      .pn {
        font-size: 12px;
        opacity: 0.6;
      }
      .group {
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding: 12px 16px;
        border-radius: 22px;
        background: var(--well);
      }
      .row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        min-height: 32px;
      }
      .mn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 14px;
        font-weight: 500;
      }
      /* the programs: capsules that wrap, the picked one in the accent */
      .chips {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }
      button {
        font: inherit;
        color: inherit;
        border: 0;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
      }
      button:disabled {
        cursor: default;
      }
      .chip {
        padding: 9px 15px;
        border-radius: 999px;
        background: var(--well);
        box-shadow: inset 0 0 0 0.5px color-mix(in srgb, currentColor 10%, transparent);
        font-size: 13px;
        font-weight: 500;
        transition:
          background 0.2s,
          color 0.2s,
          transform 0.15s;
      }
      .chip:active:not(:disabled) {
        transform: scale(0.96);
      }
      .chip.on {
        background: linear-gradient(180deg, color-mix(in srgb, var(--line) 78%, #fff), var(--line));
        color: #fff;
        box-shadow: 0 4px 14px color-mix(in srgb, var(--line) 35%, transparent);
      }
      .chip:disabled:not(.on) {
        opacity: 0.4;
      }
      /* start, pause, stop: full-width capsules */
      .acts {
        display: flex;
        gap: 10px;
      }
      .acts:empty {
        display: none;
      }
      .act {
        flex: 1;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 8px;
        height: 48px;
        padding: 0 18px;
        border-radius: 999px;
        background: var(--well);
        font-size: 15px;
        font-weight: 600;
        transition:
          background 0.2s,
          transform 0.15s;
      }
      .act ha-icon {
        --mdc-icon-size: 20px;
        opacity: 1;
      }
      .act:active:not(:disabled) {
        transform: scale(0.97);
      }
      .act.main:not(.own) {
        background: linear-gradient(180deg, color-mix(in srgb, var(--line) 78%, #fff), var(--line));
        color: #fff;
        box-shadow: 0 6px 18px color-mix(in srgb, var(--line) 35%, transparent);
      }
      .act:disabled {
        opacity: 0.4;
      }
      .act.stop.sure {
        background: #e5484d;
        color: #fff;
      }
      /* what wants a hand: an amber capsule */
      .pill.warn {
        background: color-mix(in srgb, #f5a524 22%, transparent);
        box-shadow: inset 0 0 0 0.5px color-mix(in srgb, #f5a524 45%, transparent);
      }
      .pill.warn ha-icon {
        color: #f5a524;
        opacity: 1;
      }
      .pill.warn .pv {
        font-weight: 600;
      }
      /* an amount: − the value + */
      .step {
        display: inline-flex;
        align-items: center;
        gap: 10px;
      }
      .step b {
        min-width: 64px;
        text-align: center;
        font-size: 14px;
        font-variant-numeric: tabular-nums;
      }
      .sb {
        display: grid;
        place-items: center;
        width: 32px;
        height: 32px;
        border-radius: 50%;
        background: color-mix(in srgb, currentColor 9%, transparent);
      }
      .sb:disabled {
        opacity: 0.35;
      }
      .sb ha-icon {
        opacity: 0.85;
      }
      /* while a program runs its options are set: greyed, as the programs are */
      .gsw:disabled {
        opacity: 0.45;
      }
      .hint {
        display: flex;
        gap: 8px;
        align-items: flex-start;
        margin: 0;
        font-size: 12px;
        line-height: 1.4;
        opacity: 0.7;
      }
      .hint ha-icon {
        margin-top: 1px;
      }
    `;

class GlassProgramPanel extends LitElement {
  static override properties = { hass: { attribute: false }, _confirm: { state: true } };
  declare hass?: HomeAssistant;
  /** Stop asked once: a second tap within a few seconds stops it */
  declare _confirm: boolean;
  private _c: ProgramPanelConfig = { type: "", home_connect: "" };
  private _timer?: number;

  setConfig(c: ProgramPanelConfig) {
    if (!c.home_connect) throw new Error("home_connect is required");
    this._c = c;
  }

  private _call(domain: string, service: string, data: Record<string, unknown>) {
    haptic("light");
    void this.hass?.callService(domain, service, data);
  }

  private _pill(icon: string, value: string, name: string, cls = "") {
    return html`<div class="pill ${cls}">${icon ? html`<ha-icon .icon=${icon}></ha-icon>` : nothing}<span class="pv">${value}</span>${name ? html`<span class="pn">${name}</span>` : nothing}</div>`;
  }

  /** A row of capsules to pick one from: the programs, a coffee's strength, its temperature. */
  private _chips(items: { value: string; label: string }[], current: string | undefined, disabled: boolean, pick: (v: string) => void) {
    const chip = mat(this._c.chip_glass, this._c.chip_color);
    return html`<div class="chips">
      ${items.map(
        (o) => html`<button
          class="chip ${chip.cls} ${o.value === current ? "on" : ""}"
          style=${chip.style}
          ?disabled=${disabled}
          aria-pressed=${o.value === current ? "true" : "false"}
          @click=${() => o.value !== current && pick(o.value)}
        >
          ${o.label}
        </button>`,
      )}
    </div>`;
  }

  /** An amount (a coffee's size): − the value +, in the number's steps. */
  private _amount(hc: HomeConnect, id: string, disabled: boolean) {
    const st = this.hass!.states[id];
    const v = Number(st.state);
    const min = Number(st.attributes.min ?? 0);
    const max = Number(st.attributes.max ?? 1000);
    const step = Number(st.attributes.step ?? 1);
    const unit = String(st.attributes.unit_of_measurement ?? "");
    const set = (d: number) => {
      const n = Math.min(max, Math.max(min, (Number.isFinite(v) ? v : min) + d * step));
      if (n !== v) this._call("number", "set_value", { entity_id: id, value: n });
    };
    return html`<div class="row">
      <span class="mn">${optionLabel(this.hass, hc, id)}</span>
      <span class="step">
        <button class="sb" aria-label=${tr("Less")} ?disabled=${disabled || v <= min} @click=${() => set(-1)}><ha-icon icon="mdi:minus"></ha-icon></button>
        <b>${Number.isFinite(v) ? `${v.toLocaleString(locale())}${unit ? ` ${unit}` : ""}` : "–"}</b>
        <button class="sb" aria-label=${tr("More")} ?disabled=${disabled || v >= max} @click=${() => set(1)}><ha-icon icon="mdi:plus"></ha-icon></button>
      </span>
    </div>`;
  }

  protected override render() {
    const hass = this.hass;
    if (!hass) return nothing;
    const c = this._c;
    const hc = homeConnect(hass, c.home_connect);
    const coffee = hc.kind === "coffee";
    const S = (id: string) => hass.states[id];
    const live = (id: string) => !!S(id) && S(id).state !== "unavailable";
    const st = S(hc.state);
    const s = st?.state ?? "unavailable";
    const active = HC_ACTIVE.has(s) && s !== "finished";
    const sel = S(hc.selected);
    const act = S(hc.active);
    const options: string[] = (sel?.attributes.options as string[] | undefined) ?? [];
    const shown = c.programs?.length ? options.filter((o) => c.programs!.some((p) => o === p || o.endsWith("_" + p))) : options;
    const current = active && act && !["unknown", "unavailable"].includes(act.state) ? act.state : sel?.state;
    const prog = S(hc.progress);
    const pct = Number(prog?.state);
    const finish = S(hc.finish);
    const at = clockOf(finish, locale());
    const leftMin = finish ? Math.max(0, Math.round((Date.parse(finish.state) - Date.now()) / 60000)) : NaN;
    const left = Number.isFinite(leftMin) ? (leftMin >= 60 ? `${Math.floor(leftMin / 60)} h ${leftMin % 60} min` : `${leftMin} min`) : "";
    const door = S(hc.door);
    const power = S(hc.power);
    const remote = S(hc.remote);
    const canStart = !remote || remote.state === "on";
    const optSw = hc.options.filter(live);
    const choices = hc.choices.filter(live);
    const amounts = hc.amounts.filter(live);
    const counters = hc.counters.filter(live);
    const alerts = alertsOf(hass, hc);
    const btn = mat(c.button_glass, c.button_color);
    const tog = mat(c.toggle_glass, c.toggle_color);
    const stop = () => {
      if (!this._confirm) {
        haptic("light");
        this._confirm = true;
        clearTimeout(this._timer);
        this._timer = window.setTimeout(() => (this._confirm = false), 4000);
        return;
      }
      this._confirm = false;
      clearTimeout(this._timer);
      this._call("button", "press", { entity_id: hc.stop });
    };
    const devIcon = coffee ? "mdi:coffee-maker-outline" : hc.kind === "dishwasher" ? "mdi:dishwasher" : "mdi:information-outline";
    return html`
      ${power
        ? html`<div class="group">
            <div class="row">
              <span class="mn"><ha-icon icon="mdi:power"></ha-icon>${tr("Power")}</span>
              ${glassSwitch({
                on: power.state === "on",
                mat: tog,
                label: tr("Power"),
                disabled: active,
                onClick: () => this._call("switch", power.state === "on" ? "turn_off" : "turn_on", { entity_id: hc.power }),
              })}
            </div>
          </div>`
        : nothing}
      <div class="pills">
        ${alerts.filter((a) => a.urgent).map((a) => this._pill("mdi:alert-circle-outline", a.name, "", "warn"))}
        ${this._pill(s === "run" ? "mdi:play-circle-outline" : s === "pause" ? "mdi:pause-circle-outline" : s === "finished" ? "mdi:check-circle-outline" : devIcon, stateWord(hass, st, hc.kind), tr("State"))}
        ${active && Number.isFinite(pct) ? this._pill("mdi:progress-clock", `${Math.round(pct)} %`, tr("Progress")) : nothing}
        ${active && left ? this._pill("mdi:timer-outline", left, tr("Left")) : nothing}
        ${active && at ? this._pill("mdi:flag-checkered", at, tr("Ends")) : nothing}
        ${door ? this._pill(door.state === "open" ? "mdi:door-open" : "mdi:door-closed", door.state === "open" ? tr("Open") : door.state === "locked" ? tr("Locked") : tr("Closed"), tr("Door")) : nothing}
        ${alerts.filter((a) => !a.urgent).map((a) => this._pill("mdi:information-outline", a.name, ""))}
      </div>
      ${shown.length
        ? html`<section>
            <h4>${coffee ? tr("Drink") : tr("Program")}</h4>
            ${this._chips(
              shown.map((o) => ({ value: o, label: programName(hass, sel, o) })),
              current,
              active,
              (o) => this._call("select", "select_option", { entity_id: hc.selected, option: o }),
            )}
          </section>`
        : nothing}
      ${choices.map((id) => {
        const e = S(id);
        const opts = (e.attributes.options as string[] | undefined) ?? [];
        return html`<section>
          <h4>${optionLabel(hass, hc, id)}</h4>
          ${this._chips(
            opts.map((o) => ({ value: o, label: choiceName(hass, e, o) })),
            e.state,
            active,
            (o) => this._call("select", "select_option", { entity_id: id, option: o }),
          )}
        </section>`;
      })}
      ${amounts.length || optSw.length
        ? html`<section>
            <h4>${tr("Options")}</h4>
            <div class="group">
              ${amounts.map((id) => this._amount(hc, id, active))}
              ${optSw.map((id) => {
                const on = S(id).state === "on";
                const name = partName(hass, hc, id);
                return html`<div class="row">
                  <span class="mn">${name}</span>
                  ${glassSwitch({ on, mat: tog, label: name, disabled: active, onClick: () => this._call("switch", on ? "turn_off" : "turn_on", { entity_id: id }) })}
                </div>`;
              })}
            </div>
          </section>`
        : nothing}
      <div class="acts">
        ${active
          ? html`${s === "pause" && S(hc.resume)
                ? html`<button class="act main ${btn.cls}" style=${btn.style} @click=${() => this._call("button", "press", { entity_id: hc.resume })}>
                    <ha-icon icon="mdi:play"></ha-icon>${tr("Resume")}
                  </button>`
                : s !== "pause" && S(hc.pause)
                  ? html`<button class="act ${btn.cls}" style=${btn.style} @click=${() => this._call("button", "press", { entity_id: hc.pause })}>
                      <ha-icon icon="mdi:pause"></ha-icon>${tr("Pause")}
                    </button>`
                  : nothing}
              ${S(hc.stop)
                ? html`<button class="act stop ${this._confirm ? "sure" : ""} ${btn.cls}" style=${btn.style} @click=${stop}>
                    <ha-icon icon="mdi:stop"></ha-icon>${this._confirm ? tr("Tap again to stop") : tr("Stop")}
                  </button>`
                : nothing}`
          : sel && S(hc.active)
            ? html`<button
                class="act main ${btn.cls}"
                style=${btn.style}
                ?disabled=${!canStart || !sel.state || ["unknown", "unavailable"].includes(sel.state) || door?.state === "open" || alerts.some((a) => a.urgent)}
                @click=${() => this._call("select", "select_option", { entity_id: hc.active, option: sel.state })}
              >
                <ha-icon icon=${coffee ? "mdi:coffee" : "mdi:play"}></ha-icon>${coffee ? tr("Make") : tr("Start")} · ${programName(hass, sel)}
              </button>`
            : nothing}
      </div>
      ${!active && !canStart ? html`<p class="hint"><ha-icon icon="mdi:information-outline"></ha-icon>${tr("Turn on remote start on the appliance to start it from here.")}</p>` : nothing}
      ${!active && canStart && door?.state === "open" ? html`<p class="hint"><ha-icon icon="mdi:door-open"></ha-icon>${tr("Close the door to start.")}</p>` : nothing}
      ${counters.length
        ? html`<section>
            <h4>${tr("Made so far")}</h4>
            <div class="pills">${counters.map((id) => this._pill("", Number(S(id).state).toLocaleString(locale()), partName(hass, hc, id)))}</div>
          </section>`
        : nothing}
    `;
  }

  static override styles = [
    glassSwitchStyles,
    materials,
    panelStyles,
  ];
}

registerCard("glass-program-panel", GlassProgramPanel, {
  name: "Glass – program panel",
  description: "A Home Connect appliance's side panel: its state, programs, options, start / pause / stop.",
});
