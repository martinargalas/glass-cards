/**
 * A card's own width, for its styles: `--card-w` (px) on the host and an attribute for each mark
 * it is as narrow as (e.g. narrow ≤ 190, tiny ≤ 130). Watched with a ResizeObserver, not a CSS
 * container query – containment would shrink a card that a row sizes by its content to nothing.
 */
export function watchWidth(host: HTMLElement, marks: Record<string, number>): () => void {
  const set = () => {
    // layout px: the editor's preview draws the device scaled (CSS zoom), the card is as wide as on it
    const w = host.offsetWidth || host.getBoundingClientRect().width;
    if (!w) return;
    host.style.setProperty("--card-w", `${Math.round(w)}px`);
    for (const [name, max] of Object.entries(marks)) host.toggleAttribute(name, w <= max);
  };
  const ro = new ResizeObserver(set);
  ro.observe(host);
  set();
  return () => ro.disconnect();
}
