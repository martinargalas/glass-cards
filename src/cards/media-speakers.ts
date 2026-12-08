import { LitElement, css, html, nothing } from "lit";
import { tr } from "../i18n";
import { haptic } from "../core/actions";
import { materials } from "../core/materials";
import type { HomeAssistant } from "../core/types";

/** What the speakers' sidebar shows: the players to pick from, or the speakers to play along with the shown one. */
export type SpeakerMode = "play" | "group";

/** One speaker in the sidebar – its picture (no background, see `speaker_images`), what it plays. */
export interface SpeakerRow {
  id: string;
  name: string;
  /** its photo without a background (a PNG / WebP with transparency) */
  image?: string;
  /** without a photo: its icon */
  icon: string;
  /** what it plays ("Song · Artist"), or what it is doing ("Nothing playing", "Off") */
  what: string;
  /** the cover of what it plays */
  art?: string;
  playing: boolean;
  /** play: the one shown; group: plays with the shown one */
  on: boolean;
  /** the shown player itself (group: it can't leave its own group) */
  main: boolean;
  /** 0–1, with a volume it can set */
  vol?: number;
  unavailable?: boolean;
}

/** The card the sidebar belongs to (glass-media): its speakers and what a tap does. */
export interface SpeakerOwner {
  speakerModes(): SpeakerMode[];
  speakerRows(mode: SpeakerMode): SpeakerRow[];
  /** grouping with nothing to group: why */
  speakerGroupNote(): string | undefined;
  pickSpeaker(id: string): void;
  groupSpeaker(id: string): void;
  speakerVolume(id: string): { down: (e: PointerEvent) => void; move: (e: PointerEvent) => void; up: (e: PointerEvent) => void; cancel: (e: PointerEvent) => void };
  /** the tiles' material (`speakers_glass`, `speakers_color`) */
  speakerTile(): { cls: string; style: string };
}

/**
 * The speakers in a glass-media card's sidebar: each a tile with its photo and what it plays. Two views –
 * the players to pick from (a tap shows that one in the card) and the speakers to play along with the
 * shown one (a tap adds it to its group or takes it out, each with its volume).
 */
export class GlassMediaSpeakers extends LitElement {
  static override properties = { hass: { attribute: false }, mode: {} };
  declare hass?: HomeAssistant;
  declare mode: SpeakerMode;
  owner?: SpeakerOwner;

  constructor() {
    super();
    this.mode = "play";
  }

  private _tab(m: SpeakerMode) {
    if (m === this.mode) return;
    haptic("selection");
    this.mode = m;
  }

  protected override render() {
    const o = this.owner;
    if (!o || !this.hass) return nothing;
    const modes = o.speakerModes();
    const mode = modes.includes(this.mode) ? this.mode : modes[0];
    if (!mode) return nothing;
    const rows = o.speakerRows(mode);
    const t = o.speakerTile();
    const main = rows.find((r) => r.main);
    return html`
      ${modes.length > 1
        ? html`<div class="seg ${t.cls}" style=${t.style} role="tablist">
            <i class="thumb" style="--i:${modes.indexOf(mode)}"></i>
            ${modes.map(
              (m) =>
                html`<button role="tab" aria-selected=${m === mode ? "true" : "false"} class=${m === mode ? "on" : ""} @click=${() => this._tab(m)}>
                  ${m === "play" ? tr("Speakers") : tr("Play together")}
                </button>`,
            )}
          </div>`
        : nothing}
      ${mode === "group" && o.speakerGroupNote()
        ? html`<div class="empty ${t.cls}" style=${t.style}><ha-icon .icon=${"mdi:speaker-off"}></ha-icon><span>${o.speakerGroupNote()}</span></div>`
        : mode === "group" && main
        ? html`<p class="hint">${main.playing ? tr("Tap a speaker to play {name} on it too", { name: main.name }) : tr("Tap the speakers that play together with {name}", { name: main.name })}</p>`
        : nothing}
      ${mode === "group" && o.speakerGroupNote() ? nothing : html`<div class="grid ${mode}">${rows.map((r) => this._tile(r, mode, t))}</div>`}
    `;
  }

  private _tile(r: SpeakerRow, mode: SpeakerMode, t: { cls: string; style: string }) {
    const o = this.owner!;
    const tap = () => {
      if (r.unavailable || (mode === "group" && r.main)) return;
      haptic(mode === "group" ? "light" : "selection");
      mode === "play" ? o.pickSpeaker(r.id) : o.groupSpeaker(r.id);
    };
    const ev = mode === "group" && r.vol !== undefined && r.on ? o.speakerVolume(r.id) : undefined;
    const state = mode === "play" ? (r.on ? tr("Shown") : "") : r.main ? tr("This speaker") : "";
    return html`<div class="tile ${t.cls} ${r.on ? "on" : ""} ${r.unavailable ? "na" : ""} ${r.main ? "main" : ""}" style=${t.style}>
      <button
        class="hit"
        role=${mode === "play" ? "option" : "checkbox"}
        aria-selected=${mode === "play" ? (r.on ? "true" : "false") : nothing}
        aria-checked=${mode === "group" ? (r.on ? "true" : "false") : nothing}
        aria-label=${r.name}
        ?disabled=${r.unavailable || (mode === "group" && r.main)}
        @click=${tap}
      >
        <span class="pic ${r.image ? "" : "noimg"}">
          ${r.image
            ? html`<img
                src=${r.image}
                alt=""
                draggable="false"
                loading="lazy"
                @load=${(e: Event) => {
                  const img = e.currentTarget as HTMLElement;
                  img.hidden = false;
                  img.parentElement?.classList.remove("noimg");
                }}
                @error=${(e: Event) => {
                  const img = e.currentTarget as HTMLElement;
                  img.hidden = true;
                  img.parentElement?.classList.add("noimg");
                }}
              />`
            : nothing}
          <ha-icon class="fb" .icon=${r.icon}></ha-icon>
        </span>
        <span class="txt">
          <span class="name">${r.name}</span>
          <span class="what">
            ${r.art ? html`<i class="art" style=${`background-image:url("${r.art.replace(/"/g, "%22")}")`}></i>` : nothing}
            <span class="wt">${r.what}</span>
            ${r.playing ? html`<i class="eq" aria-hidden="true"><b></b><b></b><b></b></i>` : nothing}
          </span>
          ${state ? html`<span class="state">${state}</span>` : nothing}
        </span>
        ${mode === "group" && !r.main
          ? html`<ha-icon class="mark" .icon=${r.on ? "mdi:check-circle" : "mdi:plus-circle-outline"}></ha-icon>`
          : mode === "play" && r.on
            ? html`<ha-icon class="mark" .icon=${"mdi:check-circle"}></ha-icon>`
            : nothing}
      </button>
      ${ev
        ? html`<div
            class="vol"
            role="slider"
            aria-label=${tr("Volume")}
            aria-valuemin="0"
            aria-valuemax="100"
            aria-valuenow=${Math.round((r.vol ?? 0) * 100)}
            style="--pct:${Math.round((r.vol ?? 0) * 100)}"
            @pointerdown=${ev.down}
            @pointermove=${ev.move}
            @pointerup=${ev.up}
            @pointercancel=${ev.cancel}
          >
            <i class="fill"></i><ha-icon .icon=${"mdi:volume-high"}></ha-icon><span>${Math.round((r.vol ?? 0) * 100)}</span>
          </div>`
        : nothing}
    </div>`;
  }

  static override styles = [
    materials,
    css`
      :host {
        display: flex;
        flex-direction: column;
        gap: 14px;
        --acc: var(--glass-accent, #7c8cf0);
        --tile-bg: color-mix(in srgb, currentColor 8%, transparent);
      }
      .seg {
        position: relative;
        display: grid;
        grid-auto-flow: column;
        grid-auto-columns: 1fr;
        padding: 4px;
        border-radius: 999px;
        background: var(--tile-bg);
      }
      .seg .thumb {
        position: absolute;
        top: 4px;
        bottom: 4px;
        left: 4px;
        width: calc(50% - 4px);
        border-radius: 999px;
        background: color-mix(in srgb, currentColor 16%, transparent);
        transform: translateX(calc(var(--i) * 100%));
        transition: transform 0.32s cubic-bezier(0.3, 1.3, 0.5, 1);
      }
      .seg button {
        position: relative;
        border: 0;
        background: none;
        color: inherit;
        font: inherit;
        font-size: 14px;
        font-weight: 600;
        padding: 9px 10px;
        border-radius: 999px;
        cursor: pointer;
        opacity: 0.7;
        transition: opacity 0.2s;
      }
      .seg button.on {
        opacity: 1;
      }
      .empty {
        display: flex;
        align-items: center;
        gap: 14px;
        padding: 18px 18px;
        border-radius: 22px;
        background: var(--tile-bg);
        font-size: 14px;
        line-height: 1.4;
      }
      .empty ha-icon {
        flex: none;
        --mdc-icon-size: 30px;
        opacity: 0.55;
      }
      .hint {
        margin: -2px 4px 0;
        font-size: 13px;
        line-height: 1.35;
        opacity: 0.7;
      }
      .grid {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .tile {
        position: relative;
        display: flex;
        flex-direction: column;
        border-radius: 22px;
        background: var(--tile-bg);
        box-shadow: inset 0 0 0 0 var(--acc);
        transition:
          box-shadow 0.25s,
          background 0.25s,
          opacity 0.25s;
      }
      .tile.mat {
        border-radius: 22px;
      }
      /* the shown one, a speaker in the group: an accent ring and the accent's light over the tile */
      .tile.on {
        box-shadow: inset 0 0 0 2px var(--acc);
        background-image: linear-gradient(110deg, color-mix(in srgb, var(--acc) 22%, transparent), color-mix(in srgb, var(--acc) 5%, transparent));
      }
      .tile.na {
        opacity: 0.45;
      }
      .hit {
        display: flex;
        align-items: center;
        gap: 14px;
        min-height: 92px;
        padding: 10px 16px 10px 12px;
        border: 0;
        background: none;
        color: inherit;
        font: inherit;
        text-align: left;
        cursor: pointer;
        -webkit-tap-highlight-color: transparent;
        transition: transform 0.15s;
      }
      .hit:active:not(:disabled) {
        transform: scale(0.98);
      }
      .hit:disabled {
        cursor: default;
      }
      .pic {
        flex: none;
        width: 72px;
        height: 72px;
        display: grid;
        place-items: center;
      }
      .pic img {
        width: 100%;
        height: 100%;
        min-width: 0;
        min-height: 0;
        object-fit: contain;
        /* a photo without its background stands on the tile: its own soft shadow under it */
        filter: drop-shadow(0 6px 8px rgba(0, 0, 0, 0.25));
        user-select: none;
      }
      .pic:not(.noimg) .fb {
        display: none;
      }
      .pic.noimg .fb {
        --mdc-icon-size: 40px;
        opacity: 0.55;
      }
      .txt {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 3px;
      }
      .mark {
        flex: none;
        --mdc-icon-size: 26px;
        opacity: 0.5;
        transition:
          opacity 0.2s,
          color 0.2s;
      }
      .tile.on .mark {
        color: var(--acc);
        opacity: 1;
      }
      .name {
        font-size: 15px;
        font-weight: 650;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .what {
        display: flex;
        align-items: center;
        gap: 6px;
        min-width: 0;
        font-size: 12.5px;
        opacity: 0.72;
      }
      .wt {
        flex: 1;
        min-width: 0;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .art {
        flex: none;
        width: 20px;
        height: 20px;
        border-radius: 5px;
        background: center / cover no-repeat;
      }
      .state {
        font-size: 11.5px;
        font-weight: 600;
        /* the accent toward the text's colour: darker by day, lighter by night – readable on either tile */
        color: color-mix(in srgb, var(--acc) 70%, currentColor);
        margin-top: 2px;
      }
      .eq {
        flex: none;
        display: inline-flex;
        align-items: flex-end;
        gap: 2px;
        height: 11px;
      }
      .eq b {
        width: 3px;
        border-radius: 2px;
        background: var(--acc);
        animation: eq 0.9s ease-in-out infinite alternate;
      }
      .eq b:nth-child(1) {
        height: 60%;
      }
      .eq b:nth-child(2) {
        height: 100%;
        animation-delay: -0.3s;
      }
      .eq b:nth-child(3) {
        height: 40%;
        animation-delay: -0.6s;
      }
      @keyframes eq {
        from {
          transform: scaleY(0.35);
        }
        to {
          transform: scaleY(1);
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .eq b {
          animation: none;
        }
      }
      .vol {
        position: relative;
        margin: -4px 16px 12px 98px;
        height: 34px;
        border-radius: 999px;
        overflow: hidden;
        display: flex;
        align-items: center;
        gap: 6px;
        padding: 0 12px;
        font-size: 12.5px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
        background: color-mix(in srgb, currentColor 10%, transparent);
        touch-action: none;
        cursor: ew-resize;
      }
      .vol .fill {
        position: absolute;
        inset: 0;
        width: calc(var(--pct) * 1%);
        background: color-mix(in srgb, var(--acc) 55%, transparent);
        border-radius: inherit;
        transition: width 0.12s;
      }
      .vol ha-icon,
      .vol span {
        position: relative;
        --mdc-icon-size: 16px;
      }
      .vol span {
        margin-left: auto;
      }
    `,
  ];
}
if (!customElements.get("glass-media-speakers")) customElements.define("glass-media-speakers", GlassMediaSpeakers);
