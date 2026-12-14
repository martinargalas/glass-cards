import { css, html, nothing } from "lit";
import { haptic } from "./actions";

/**
 * A row of filter chips – the alerts' filters (All, Unread, a category…): each a pill in the control glass,
 * the one picked in the dashboard's accent with its light gradient. glass-devices filters with them, and
 * glass-tabs draws its tabs as them (`style: chips`).
 */
export interface Chip {
  id: string;
  name?: string;
  icon?: string;
  /** a quiet number after the name (how many there are) */
  count?: number;
}

/** The chips; `look` is the class and style of an unpicked one (the control glass, or a material of its own). */
export function chipRow(chips: Chip[], current: string | undefined, pick: (id: string) => void, look: { cls: string; style: string } = { cls: "control glass", style: "" }, label?: string) {
  return html`<div class="chips" role="tablist" aria-label=${label ?? nothing}>
    ${chips.map((c) => {
      const on = c.id === current;
      return html`<button
        class="chip ${on ? "on" : look.cls}"
        style=${on ? "" : look.style}
        role="tab"
        aria-selected=${on ? "true" : "false"}
        @click=${() => {
          if (on) return;
          haptic("selection");
          pick(c.id);
        }}
      >
        ${c.icon ? html`<ha-icon .icon=${c.icon}></ha-icon>` : nothing}${c.name ? html`<span>${c.name}</span>` : nothing}${c.count !== undefined
          ? html`<span class="n">${c.count}</span>`
          : nothing}
      </button>`;
    })}
  </div>`;
}

/** The picked chip scrolled into sight in its row (only sideways: the page stays where it is). */
export function revealPicked(root: ParentNode) {
  root.querySelectorAll<HTMLElement>(".chips").forEach((row) => {
    const on = row.querySelector<HTMLElement>(".chip.on");
    if (!on || row.scrollWidth <= row.clientWidth) return;
    // where it is in the row's content (its scroll counted in)
    const box = row.getBoundingClientRect();
    const b = on.getBoundingClientRect();
    const l = b.left - box.left + row.scrollLeft;
    const r = b.right - box.left + row.scrollLeft;
    if (l < row.scrollLeft) row.scrollTo({ left: Math.max(0, l - 12), behavior: "smooth" });
    else if (r > row.scrollLeft + row.clientWidth - 40) row.scrollTo({ left: r - row.clientWidth + 44, behavior: "smooth" });
  });
}

export const chipStyles = css`
  /* one row: what doesn't fit scrolls sideways (a phone, a pop-up's header) */
  .chips {
    display: flex;
    gap: 8px;
    overflow-x: auto;
    scrollbar-width: none;
    overscroll-behavior-x: contain;
    /* the end fades out where more chips wait – scrolled to it, the room left after the last chip is what fades */
    padding-right: 28px;
    -webkit-mask-image: linear-gradient(90deg, #000 calc(100% - 28px), transparent);
    mask-image: linear-gradient(90deg, #000 calc(100% - 28px), transparent);
  }
  .chips::-webkit-scrollbar {
    display: none;
  }
  .chip {
    flex: none;
  }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 34px;
    padding: 0 14px;
    border-radius: 999px;
    border: none;
    font: inherit;
    font-size: var(--gt-chip-size, 13px);
    font-weight: var(--gt-chip-weight, 500);
    color: var(--gt-chip-color, var(--g-text));
    white-space: nowrap;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    transition:
      background 0.2s,
      color 0.2s;
  }
  .chip ha-icon {
    --mdc-icon-size: var(--gi-chip-size, 16px);
    display: flex;
    color: var(--gi-chip-color, inherit);
  }
  .chip .n {
    font-variant-numeric: tabular-nums;
    opacity: 0.55;
    font-weight: 500;
  }
  /* the one picked: the dashboard's accent, with its light gradient */
  .chip.on {
    --line: var(--glass-accent, var(--accent, #0a84ff));
    background: linear-gradient(180deg, color-mix(in srgb, var(--line) 78%, #fff), var(--line));
    box-shadow: 0 4px 14px color-mix(in srgb, var(--line) 30%, transparent);
    color: var(--gt-chip_on-color, #fff);
    font-weight: var(--gt-chip_on-weight, 600);
  }
  .chip.on .n {
    opacity: 0.75;
  }
`;
