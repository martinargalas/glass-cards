/**
 * Room down to the dock: how tall a card can be from its top to the navigation dock at the screen's
 * bottom (a glass-dock, or Bubble Card's horizontal buttons stack) – or to the screen's bottom.
 */

/** The docks on screen (through shadow roots). */
export function findDocks(root: Document | ShadowRoot = document, depth = 0, out: Element[] = []): Element[] {
  for (const el of root.querySelectorAll("*")) {
    if ((el.localName === "glass-dock" || el.classList.contains("horizontal-buttons-stack-card")) && el.getBoundingClientRect().height > 0) out.push(el);
    if (el.shadowRoot && depth < 12) findDocks(el.shadowRoot, depth + 1, out);
  }
  return out;
}

/** The dock on screen, if any. */
export function findDock(): Element | undefined {
  return findDocks()[0];
}

/** The nearest box around the element that scrolls (a pop-up, Glass Studio's phone), if any. */
function clipBox(el: Element): Element | undefined {
  let n: Node | null = el;
  while (n) {
    const p: Node | null = (n as Element).assignedSlot ?? n.parentNode ?? ((n as ShadowRoot).host as Node | undefined) ?? null;
    if (p instanceof Element && p !== document.documentElement && p !== document.body) {
      const o = getComputedStyle(p).overflowY;
      // a box that scrolls (a pop-up, Studio's phone screen) – not one sized by what's in it
      if (o === "auto" || o === "scroll") return p;
    }
    n = p;
  }
  return undefined;
}

/**
 * From the element's top down to the dock (16 px above it), else the bottom of what it's in (a pop-up,
 * Glass Studio's phone) or the screen's – in CSS px, also in a preview drawn smaller.
 */
export function roomToDock(el: Element, min = 320, gap = 16): number {
  const rect = el.getBoundingClientRect();
  const h = (el as HTMLElement).offsetHeight;
  const scale = h > 0 && rect.height > 0 ? rect.height / h : 1;
  const top = rect.top;
  let bottom = window.innerHeight;
  const box = clipBox(el);
  if (box) {
    const r = box.getBoundingClientRect();
    const pad = parseFloat(getComputedStyle(box).paddingBottom) || 0;
    if (r.height) bottom = Math.min(bottom, r.bottom - pad * scale);
  }
  bottom -= gap * scale;
  // a dock under the card (below its top, across its width, on the same screen – Studio may show
  // another dashboard's dock elsewhere)
  for (const d of findDocks()) {
    const r = d.getBoundingClientRect();
    if (r.top > top + 100 && r.top < bottom + gap * scale && r.left < rect.right && r.right > rect.left) bottom = Math.min(bottom, r.top - gap * scale);
  }
  return Math.max(min, Math.round((bottom - top) / scale));
}

/** The docks at the screen's left / right edge (glass-dock side: left | right) under an element, through shadow roots. */
export function findSideDocks(root: Element | ShadowRoot | undefined, depth = 4, out: Element[] = []): Element[] {
  if (!root) return out;
  for (const el of root.querySelectorAll("glass-dock[side]")) out.push(el);
  if (depth)
    for (const el of root.querySelectorAll("*")) if (el.shadowRoot) findSideDocks(el.shadowRoot, depth - 1, out);
  return out;
}

/** A dock's own `size` in px (a row's height, a column's width), as it is drawn: within 36–160; undefined: its usual one. */
export function dockSize(c: { size?: unknown } | undefined): number | undefined {
  const n = Number(c?.size);
  return n > 0 ? Math.min(160, Math.max(36, n)) : undefined;
}

/**
 * The room a floating glass-dock will take at its edge, before it is there to measure: its button and padding (compact, its
 * own size, the theme's), its distance from the edge. In px, less the screen's safe area (a phone's notch).
 */
export function dockReserve(host: Element, c: { size?: unknown; compact?: unknown; labels?: unknown; offset?: unknown; styles?: Record<string, unknown> }, at: "top" | "bottom" | "side", gap: number): number {
  const cs = getComputedStyle(host);
  const px = (name: string, usual: number) => {
    // the dock's own `styles` before the theme's
    const m = /^([\d.]+)px$/.exec(String(c.styles?.[name] ?? cs.getPropertyValue(name)).trim());
    return m ? Number(m[1]) : usual;
  };
  const size =
    dockSize(c) ??
    (c.compact
      ? px("--glass-dock-compact-button", c.labels && at !== "side" ? 50 : 44) + 2 * px("--glass-dock-compact-padding", 5)
      : px("--glass-dock-button", 52) + 2 * px("--glass-dock-padding", 7));
  const off = Number.isFinite(c.offset) ? (c.offset as number) : px(`--glass-dock-${at}`, { top: 8, bottom: 6, side: 10 }[at]);
  return size + off + gap;
}
