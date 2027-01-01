/**
 * How a dashboard's cards come and go: on the dashboard's first showing they rise into
 * place one after another (reading order: top to bottom, left to right), and when a page
 * changes (a dock or tabs picking another one) the page's cards first sink away together
 * and the new ones rise in. Small tiles land with a little tilt and spring; big cards
 * just ease up. Web Animations only, transform and opacity – the layout never moves.
 *
 * Off with the system's reduced motion, in Dashboard Studio, and with the dashboard's
 * `motion: false`.
 */

/** Dashboard Studio's "Animations" switched off: everything holds still, as with reduced motion. */
let still = false;

/** The system asks for reduced motion, or Studio switched animations off. */
export function reducedMotion(): boolean {
  if (still) return true;
  try {
    return matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}
const reduced = reducedMotion;

/**
 * Whether an element may move: not with reduced motion or Studio's switch off, and not inside a card
 * whose `animations: false` holds it still (its host carries `still`, through shadow roots and containers).
 */
export function canMove(el?: Element | null): boolean {
  if (reducedMotion()) return false;
  for (let n: Node | null | undefined = el; n; n = n instanceof ShadowRoot ? n.host : n.parentNode) {
    if ((n as Element).hasAttribute?.("still")) return false;
  }
  return true;
}

let stillSheet: CSSStyleSheet | undefined;
/** Studio's "Animations" switch. Off: no motion in code, and `stillTree` stops CSS ones. */
export function setStill(on: boolean) {
  still = on;
}

/**
 * Stops CSS animations and transitions in a tree, shadow roots included (a shared sheet
 * adopted by each); `false` takes it out again. Shadow roots born later need another call.
 */
export function stillTree(root: Element | ShadowRoot, on: boolean) {
  if (!stillSheet) {
    stillSheet = new CSSStyleSheet();
    stillSheet.replaceSync("*, *::before, *::after { animation: none !important; transition: none !important; }");
  }
  const sheet = stillSheet;
  const visit = (r: ShadowRoot) => {
    const has = r.adoptedStyleSheets.includes(sheet);
    if (on && !has) r.adoptedStyleSheets = [...r.adoptedStyleSheets, sheet];
    else if (!on && has) r.adoptedStyleSheets = r.adoptedStyleSheets.filter((x) => x !== sheet);
  };
  const walk = (n: Element | ShadowRoot) => {
    if (n instanceof ShadowRoot) visit(n);
    for (const el of Array.from(n.querySelectorAll("*"))) {
      if (on)
        for (const a of el.getAnimations()) {
          try {
            a.finish();
          } catch {
            a.cancel(); // endless
          }
        }
      if (el.shadowRoot) walk(el.shadowRoot);
    }
  };
  if (root instanceof Element) {
    if (root.shadowRoot) walk(root.shadowRoot);
    walk(root);
  } else walk(root);
}

let clearSheet: CSSStyleSheet | undefined;
/**
 * Studio's "Glass" switch off: nothing in the tree reads what lies behind it, shadow roots included – the fixed
 * blurs of switches and pills too, and a blur of 0 with a saturation, which costs as much as a real one. The
 * see-through colours stay. Shadow roots born later need another call.
 */
export function unblurTree(root: Element, on: boolean) {
  if (!clearSheet) {
    clearSheet = new CSSStyleSheet();
    // (:not(#_) – above the cards' own !important rules)
    const all = "*:not(#_):not(#_)";
    clearSheet.replaceSync(`${all}, ${all}::before, ${all}::after { -webkit-backdrop-filter: none !important; backdrop-filter: none !important; }`);
  }
  const sheet = clearSheet;
  const walk = (n: Element | ShadowRoot) => {
    if (n instanceof ShadowRoot) {
      const has = n.adoptedStyleSheets.includes(sheet);
      if (on && !has) n.adoptedStyleSheets = [...n.adoptedStyleSheets, sheet];
      else if (!on && has) n.adoptedStyleSheets = n.adoptedStyleSheets.filter((x) => x !== sheet);
    }
    for (const el of n.querySelectorAll("*")) if (el.shadowRoot) walk(el.shadowRoot);
  };
  if (root.shadowRoot) walk(root.shadowRoot);
  walk(root);
}

/** The dashboard's `animations: false`: the whole page holds still – every card, pop-up and sidebar,
 *  shown now or later. New shadow roots get the stopping sheet every 1.5 s; whatever runs is finished. */
let holdTimer: number | undefined;
export function holdStill(on: boolean) {
  if (on === (holdTimer !== undefined)) return;
  setStill(on);
  if (!stillSheet) {
    stillSheet = new CSSStyleSheet();
    stillSheet.replaceSync("*, *::before, *::after { animation: none !important; transition: none !important; }");
  }
  const sheet = stillSheet;
  const roots = (): (Document | ShadowRoot)[] => {
    const out: (Document | ShadowRoot)[] = [document];
    const walk = (r: Document | ShadowRoot) => {
      for (const el of Array.from(r.querySelectorAll("*")))
        if (el.shadowRoot) {
          out.push(el.shadowRoot);
          walk(el.shadowRoot);
        }
    };
    walk(document);
    return out;
  };
  const apply = () => {
    for (const r of roots()) if (!r.adoptedStyleSheets.includes(sheet)) r.adoptedStyleSheets = [...r.adoptedStyleSheets, sheet];
    for (const an of document.getAnimations()) {
      try {
        an.finish();
      } catch {
        an.cancel(); // endless
      }
    }
  };
  if (on) {
    apply();
    holdTimer = window.setInterval(apply, 1500);
  } else {
    clearInterval(holdTimer);
    holdTimer = undefined;
    for (const r of roots()) if (r.adoptedStyleSheets.includes(sheet)) r.adoptedStyleSheets = r.adoptedStyleSheets.filter((x) => x !== sheet);
  }
}

/** A panel, as far as motion goes: whether its cards move instead of it. */
export interface MovingPanel {
  /** its cards rise in one by one (a transparent panel, glass holding tiles) – undefined: it moves whole */
  inner?: () => HTMLElement[];
}

/** What rises in for these cards: the cards themselves, a panel's own cards where the panel stands still. */
export function movers(els: Iterable<Element>): HTMLElement[] {
  return [...els].flatMap((el) => {
    const inside = (el as Element & MovingPanel).inner?.();
    return inside ?? [el as HTMLElement];
  });
}

/** The dashboard's `motion` (default on). */
let enabled = true;
/** When the dashboard first showed: cards that render soon after join its entrance. */
let introAt = 0;
const INTRO_WINDOW = 2500;

export function setMotion(on: boolean) {
  enabled = on;
}

/** The dashboard is showing for the first time now. */
export function startIntro() {
  introAt = performance.now();
}

export function motionOn(): boolean {
  return enabled && !reduced();
}

/** A dock's page pop-up left for the page still picked under it: that page's cards rise in as on any page change. */
const backs = new Set<() => void>();
export function onPageBack(cb: () => void): () => void {
  backs.add(cb);
  return () => backs.delete(cb);
}
export function pageBack() {
  if (motionOn()) backs.forEach((cb) => cb());
}

/** Within the dashboard's entrance: a card rendered now rises in with it. */
export function inIntro(): boolean {
  return motionOn() && introAt > 0 && performance.now() - introAt < INTRO_WINDOW;
}

/** Inside Dashboard Studio (its preview re-renders on every edit – nothing moves there). */
export function inStudio(el: Element): boolean {
  for (let n: Node | null = el; n; n = n instanceof ShadowRoot ? n.host : n.parentNode) if ((n as Element).localName === "glass-studio") return true;
  return false;
}

const EXPO_OUT = "cubic-bezier(0.16, 1, 0.3, 1)";
const SPRING = "cubic-bezier(0.34, 1.35, 0.64, 1)";

/** A small tile (a switch, a short row) rather than a big card. */
const isTile = (el: HTMLElement) => el.offsetHeight > 0 && el.offsetHeight < 150;

const blurs = (cs: CSSStyleDeclaration) => !!cs.backdropFilter && cs.backdropFilter !== "none";
const clear = (c: string) => c === "transparent" || /,\s*0\)$|\/\s*0\)$/.test(c);

/**
 * What fades when a card does. A see-through element (or one whose opacity is animated, up to its last frame) cuts the
 * glass inside it off from the page: a blur in it has nothing to blur and jumps in only once the fade is over. So a card
 * with glass in it fades by its parts – the glass itself (its own opacity does it no harm) and what lies beside it.
 */
export function faders(el: Element): Element[] {
  /** its parts, when there is glass somewhere in them */
  const split = (e: Element, depth: number): Element[] | undefined => {
    const cs = getComputedStyle(e);
    if (cs.display === "none") return undefined;
    if (blurs(cs)) return [e];
    // a surface of its own (a photo, a colour): the glass on it blurs that, not the page
    if (depth > 12 || (cs.display !== "contents" && (cs.backgroundImage !== "none" || !clear(cs.backgroundColor)))) return undefined;
    const root = e.shadowRoot;
    const slotted = e.localName === "slot" ? (e as HTMLSlotElement).assignedElements() : [];
    const kids = (slotted.length ? slotted : [...(root ?? e).children]).filter((k) => !["style", "script", "link", "template"].includes(k.localName));
    const parts = kids.map((k) => split(k, depth + 1));
    return parts.some(Boolean) ? kids.flatMap((k, i) => parts[i] ?? [k]) : undefined;
  };
  return split(el, 0) ?? [el];
}

let queue: { el: HTMLElement; delay: number }[] = [];

/** Cards whose numbers count up when they rise in (the entrance, a new page). */
const watchers = new Map<HTMLElement, (delay: number) => void>();

/**
 * Calls `cb` (with the delay before the card starts rising, ms) whenever `card` comes in
 * with the cards around it – the dashboard's entrance or a page change. Returns the undo.
 */
export function onEnter(card: HTMLElement, cb: (delay: number) => void): () => void {
  watchers.set(card, cb);
  return () => watchers.delete(card);
}

/** `node` is `el` or lies inside it (across shadow roots). */
function within(node: Node, el: Element): boolean {
  for (let n: Node | null = node; n; n = n instanceof ShadowRoot ? n.host : n.parentNode) if (n === el) return true;
  return false;
}
let flushing = false;

/**
 * Cards to rise in: gathered for a frame from every panel, then ordered as read and
 * staggered as one sequence (a page's cards sit in several panels).
 */
export function enter(els: HTMLElement[], delay = 0) {
  if (!motionOn() || !els.length) return;
  for (const el of els) {
    // hidden until its turn (no flash of the card in place before it rises)
    el.style.opacity = "0";
    queue.push({ el, delay });
  }
  if (flushing) return;
  flushing = true;
  requestAnimationFrame(() => {
    flushing = false;
    const items = queue.filter((q) => q.el.isConnected);
    // gone before its turn: shown as it is when it comes back
    for (const q of queue) if (!q.el.isConnected) q.el.style.removeProperty("opacity");
    queue = [];
    const pos = new Map(items.map((q) => [q.el, q.el.getBoundingClientRect()]));
    // reading order; a row is anything starting within 24 px of the same height
    items.sort((a, b) => {
      const ra = pos.get(a.el)!;
      const rb = pos.get(b.el)!;
      return Math.abs(ra.top - rb.top) > 24 ? ra.top - rb.top : ra.left - rb.left;
    });
    // (all read before any animation starts: one style pass for the page)
    const parts = new Map(items.map((q) => [q.el, faders(q.el)]));
    const base = items.reduce((m, q) => Math.max(m, q.delay), 0);
    let big = 0;
    let small = 0;
    // a page of many cards comes in as quickly as one of a few: the last starts within 0.2 s
    const tiles = items.filter((q) => isTile(q.el)).length;
    const step = (n: number, each: number, all: number) => Math.min(each, all / Math.max(1, n - 1));
    const bigStep = step(items.length - tiles, 50, 200);
    const tileStep = step(tiles, 50, 240);
    for (const { el } of items) {
      const tile = isTile(el);
      const i = tile ? small++ : big++;
      // tiles follow the big cards a moment later, as their own sequence
      const start = base + (tile ? 60 + i * tileStep : i * bigStep);
      const frames = tile
        ? [
            { transform: `translateY(30px) rotate(${i % 2 ? 1.6 : -1.6}deg) scale(0.96)` },
            { transform: "none" },
          ]
        : [
            { transform: "translateY(26px) scale(0.988)" },
            { transform: "none" },
          ];
      el.style.removeProperty("opacity");
      const time = { duration: tile ? 800 : 700, delay: start, easing: tile ? SPRING : EXPO_OUT, fill: "backwards" as const };
      el.animate(frames, time);
      // seen early, still on its way – to the opacity it has by itself
      for (const part of parts.get(el)!) part.animate([{ offset: 0, opacity: 0 }], { duration: tile ? 200 : 160, delay: start, easing: "ease-out", fill: "backwards" });
      // its numbers count up again as it comes
      for (const [card, cb] of watchers) if (within(card, el)) cb(start);
    }
  });
}

/**
 * Cards leaving with their page: they sink away together, a hair apart. Resolves once gone,
 * with a clean-up to call after the page re-rendered without them (they stay faded till then;
 * cleared, a card coming back with its page is not still faded out).
 */
export function leave(els: HTMLElement[]): Promise<() => void> {
  if (!motionOn() || !els.length) return Promise.resolve(() => {});
  const step = Math.min(8, 30 / Math.max(1, els.length - 1));
  const parts = els.map(faders);
  const anims = els.flatMap((el, i) => {
    const time = { duration: 130, delay: i * step, easing: "cubic-bezier(0.55, 0, 1, 0.45)", fill: "forwards" as const };
    return [
      el.animate([{ transform: "none" }, { transform: "translateY(8px) scale(0.985)" }], time),
      ...parts[i].map((part) => part.animate([{ offset: 1, opacity: 0 }], time)),
    ];
  });
  return Promise.all(anims.map((a) => a.finished.catch(() => undefined))).then(() => () => anims.forEach((a) => a.cancel()));
}
