/**
 * A page of the dashboard that lies on milky glass, as its pop-ups do (a panel with `scrim: frosted`): while it is
 * shown, the dashboard clouds the wallpaper behind it.
 */
const pages = new Set<Element>();
const listeners = new Set<() => void>();

export function pageScrim(by: Element, on: boolean) {
  if (pages.has(by) === on) return;
  if (on) pages.add(by);
  else pages.delete(by);
  listeners.forEach((cb) => cb());
}

/** Whether a page shown within this dashboard asks for it. */
export function scrimIn(dash: Element): boolean {
  return [...pages].some((p) => {
    for (let n: Node | null = p; n; n = n.parentNode ?? (n as ShadowRoot).host ?? null) if (n === dash) return true;
    return false;
  });
}

export function onPageScrim(cb: () => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}
