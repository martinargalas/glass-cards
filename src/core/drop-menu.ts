import { css } from "lit";

/** The list a drop-down opens: tabs in a pop-up's header, the alarm's modes. */
export const dropMenu = css`
  /* the list: the status bar's drop-down, in the top layer under its chip */
  .menu {
    position: fixed;
    inset: auto;
    margin: 0;
    min-width: 200px;
    max-height: min(60vh, 440px);
    overflow-y: auto;
    padding: 6px;
    border-radius: 22px;
    display: flex;
    flex-direction: column;
    gap: 2px;
    color: var(--glass-home-text, #1c1c1e);
    background: var(--glass-home-fill, linear-gradient(var(--glass-home-surface, rgba(246, 246, 248, 0.86)), var(--glass-home-surface, rgba(246, 246, 248, 0.86))));
    border: 0.5px solid var(--glass-home-border, rgba(255, 255, 255, 0.35));
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.18);
    -webkit-backdrop-filter: blur(calc(24px * var(--glass-blur-scale, 1))) saturate(160%);
    backdrop-filter: blur(calc(24px * var(--glass-blur-scale, 1))) saturate(160%);
    z-index: 1000;
    animation: tb-in 0.18s ease-out;
    transform-origin: top right;
  }
  @keyframes tb-in {
    from {
      opacity: 0;
      transform: scale(0.94) translateY(-4px);
    }
  }
  .menu button {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    min-height: 40px;
    padding: 0 14px;
    border: 0;
    border-radius: 16px;
    background: none;
    color: inherit;
    font: inherit;
    font-size: 14px;
    font-weight: 500;
    text-align: left;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  .menu button:hover {
    background: var(--glass-home-control, rgba(118, 118, 128, 0.12));
  }
  .menu button.cur {
    font-weight: 600;
    color: var(--glass-tabs-menu-on, var(--glass-color-blue, #0a84ff));
  }
  .menu ha-icon {
    --mdc-icon-size: 18px;
  }
`;
