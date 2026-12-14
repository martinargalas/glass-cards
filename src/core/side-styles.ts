import { css } from "lit";

/**
 * The sidebars' one look – a device's (Mac, PC, a purifier, an air conditioner), an appliance's (a dishwasher, an
 * espresso machine), a light's: what each of them draws the same way, so they read as one family.
 *
 *   --well   a part's panel: a shade of the ink (dark by day, light by night)
 *   --line   the dashboard's accent (the dock's): what is picked, the graphs' lines, the fills
 *
 *   .pills / .pill (.pv value, .pn name)   the state at a glance: capsules that wrap
 *   .group                                 a panel of rows
 *   .row / .mn                             a name on the left, its control on the right
 *   .chips / .chip (.on)                   one to pick: capsules, the picked one in the accent
 *   .step / .pm                            an amount: − the value +
 *
 * A card adds its own parts after these (its styles' order), and its materials last.
 */
export const sideStyles = css`
  :host {
    display: flex;
    flex-direction: column;
    gap: 14px;
    color: inherit;
    --line: var(--glass-accent, var(--accent, #0a84ff));
    --gsw-on: var(--line);
    --well: color-mix(in srgb, currentColor 7%, transparent);
    --chip: color-mix(in srgb, currentColor 8%, transparent);
  }
  ha-icon {
    --mdc-icon-size: 16px;
    display: flex;
    opacity: 0.7;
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
  /* the state at a glance: capsules that wrap */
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
  /* a panel of rows */
  .group {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 14px 16px;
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
    font-size: 13px;
    font-weight: 600;
  }
  /* one to pick: capsules that wrap, the picked one in the accent */
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }
  .chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 32px;
    padding: 0 13px;
    box-sizing: border-box;
    border-radius: 999px;
    background: var(--chip);
    font-size: 13px;
    font-weight: 600;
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
    box-shadow: 0 4px 14px color-mix(in srgb, var(--line) 30%, transparent);
  }
  .chip:disabled:not(.on) {
    opacity: 0.4;
  }
  /* an amount: − the value + */
  .step {
    display: inline-flex;
    align-items: center;
    gap: 10px;
  }
  .step b {
    min-width: 56px;
    text-align: center;
    font-size: 14px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }
  .pm {
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    padding: 0;
    border-radius: 50%;
    background: var(--chip);
  }
  .pm:active:not(:disabled) {
    transform: scale(0.94);
  }
  .pm:disabled {
    opacity: 0.35;
  }
  .pm ha-icon {
    opacity: 0.85;
  }
`;
