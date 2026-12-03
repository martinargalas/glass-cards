/**
 * The cards' switch – one look everywhere (a tile, the thermostat, the alarms): a track, a white
 * knob, I / O on it. Its material (core/materials) as the card gives it: liquid glass (`liq`, a
 * LiquidController of the card bends what lies under it), any other material (`own`), or the
 * plain track.
 *
 * On, it shows its colour – `--gsw-on`, set by the card (default the dashboard's accent, the
 * dock's active colour): the plain track filled with it, an own material tinted by it, liquid
 * glass with it shining through (the WebGL glass takes `--mat-tint` as its tint) – or, `clear`,
 * clear glass on too.
 *
 *   ${glassSwitch({ on, mat: liqPart(c.toggle_glass, c.toggle_color), label: name, onClick: () => this._toggle(), onSettled: () => this._glass.refresh() })}
 *   static styles = [..., glassSwitchStyles, css`.frame { --gsw-on: var(--mode); }`]
 */
import { css, html } from "lit";

export interface GlassSwitchOptions {
  on: boolean;
  /** its material: { cls: "liq" | "own mat-…" | "", style } (liqPart / a card's own) */
  mat: { cls: string; style: string };
  label: string;
  disabled?: boolean;
  /** liquid glass stays clear on too – the knob and I / O say which (a tile: it greys while off, its colour says the rest) */
  clear?: boolean;
  /** more classes (the card's own name for it, kept for its layout and parts) */
  extra?: string;
  onClick: (e: Event) => void;
  /** the knob has stopped: the liquid glass draws again (its tint changed) */
  onSettled?: () => void;
}

export function glassSwitch(o: GlassSwitchOptions) {
  return html`<button
    class="gsw ${o.extra ?? ""} ${o.mat.cls} ${o.on ? "on" : ""} ${o.clear ? "clear" : ""}"
    style=${o.mat.style}
    role="switch"
    aria-checked=${o.on ? "true" : "false"}
    aria-label=${o.label}
    ?disabled=${!!o.disabled}
    @pointerdown=${(e: Event) => e.stopPropagation()}
    @pointerup=${(e: Event) => e.stopPropagation()}
    @click=${(e: Event) => (e.stopPropagation(), o.onClick(e))}
    @transitionend=${(e: TransitionEvent) => e.target !== e.currentTarget && o.onSettled?.()}
  >
    <span class="io" aria-hidden="true">${o.on ? "I" : "O"}</span><i></i>
  </button>`;
}

export const glassSwitchStyles = css`
  .gsw {
    --gsw-c: var(--gsw-on, var(--glass-accent, #34c759));
    position: relative;
    flex: none;
    width: 50px;
    height: 30px;
    padding: 0;
    border: 0;
    border-radius: 999px;
    cursor: pointer;
    transition: background 0.3s ease;
    -webkit-tap-highlight-color: transparent;
  }
  .gsw:disabled {
    cursor: default;
  }
  /* the plain track: faint off, its colour on */
  .gsw:not(.own):not(.liq) {
    background: color-mix(in srgb, var(--g-text) 18%, transparent);
    box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.15);
  }
  .gsw.on:not(.own):not(.liq) {
    background: var(--gsw-c);
  }
  /* a material of its own: on, its colour through it */
  .gsw.own.on {
    --mat-tint: color-mix(in srgb, var(--gsw-c) 70%, transparent);
    --mat-tinted: 1;
  }
  /* liquid glass: clear off; on, its colour shining through the glass (the WebGL glass's tint) */
  .gsw.liq {
    isolation: isolate;
    overflow: hidden;
    background: color-mix(in srgb, #fff 22%, transparent);
    -webkit-backdrop-filter: blur(12px) saturate(160%);
    backdrop-filter: blur(12px) saturate(160%);
    box-shadow:
      inset 0 0 0 1px rgba(255, 255, 255, 0.35),
      inset 0 1px 0 rgba(255, 255, 255, 0.5),
      0 1px 3px rgba(0, 0, 0, 0.08);
  }
  .gsw.liq.on {
    --mat-tint: color-mix(in srgb, var(--gsw-c) 68%, transparent);
    --mat-tinted: 1;
    background: color-mix(in srgb, var(--gsw-c) 72%, transparent);
  }
  /* clear: no colour through the glass, on or off – the I in the card's text colour */
  .gsw.liq.clear.on {
    --mat-tinted: 0;
  }
  /* clear without the WebGL glass (off, or not drawn yet): the same clear frosting as off – not its colour */
  .gsw.liq.clear.on:not(.lg-on) {
    background: color-mix(in srgb, #fff 22%, transparent);
  }
  .gsw.liq.clear.on .io {
    color: color-mix(in srgb, var(--g-text) 92%, transparent);
  }
  /* drawn by WebGL: no colour of its own under the glass (it would show at the anti-aliased rim) */
  .gsw.liq.lg-on {
    background: transparent;
    -webkit-backdrop-filter: none !important;
    backdrop-filter: none !important;
  }
  .gsw canvas.lg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    border-radius: inherit;
    z-index: -2;
    pointer-events: none;
  }
  .gsw i {
    position: absolute;
    top: 3px;
    left: 3px;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background: #fff;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.3);
    transition: transform 0.3s cubic-bezier(0.34, 1.4, 0.64, 1);
  }
  .gsw.on i {
    transform: translateX(20px);
  }
  :host([dark]) .gsw i {
    background: var(--glass-toggle-knob-night, #d4d4d8);
  }
  /* I on the left while on (white on its colour), O on the right while off */
  .gsw .io {
    position: absolute;
    top: 50%;
    transform: translateY(-50%);
    font-size: 11px;
    font-weight: 700;
    line-height: 1;
    text-shadow: none;
    pointer-events: none;
  }
  .gsw.on .io {
    left: 10px;
    color: var(--gsw-ink, rgba(255, 255, 255, 0.95));
  }
  .gsw:not(.on) .io {
    right: 9px;
    color: color-mix(in srgb, var(--g-text) 55%, transparent);
  }
  /* by night the liquid track is dark smoky glass whatever lies under it: its I / O light on it */
  :host([dark]) .gsw.liq:not(.on) .io {
    color: rgba(255, 255, 255, 0.78);
  }
  :host([dark]) .gsw.liq.clear.on .io {
    color: rgba(255, 255, 255, 0.95);
  }
`;
