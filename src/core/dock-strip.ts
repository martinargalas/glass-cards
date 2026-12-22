/**
 * A dock's strip of buttons inside its glass capsule (cards/dock): the glass stays put, the strip scrolls in it
 * when the buttons don't fit – swiped, by the wheel, or dragged with a mouse. The highlight can be taken along:
 * held (or, with a mouse, dragged off the lit button) it follows the pointer, the strip scrolling on by itself
 * near an end that has more, and lets go on the button under it.
 */
export interface StripHooks {
  /** no gestures now (shrunk, an editor's) */
  off(): boolean;
  /** the highlight is taken */
  grab(): void;
  /** let go over this button (undefined: called off); `moved`: false = held in place only, its click still comes */
  drop(to: HTMLElement | undefined, moved: boolean): void;
}

/** Held this long, a press takes the highlight. */
const HOLD = 300;
/** This near an end (px) the strip scrolls on. */
const EDGE = 48;

const buttons = (strip: HTMLElement) => [...strip.querySelectorAll<HTMLElement>(".btn")].filter((b) => b.offsetWidth);
const runsOver = (strip: HTMLElement) => strip.classList.contains("over");

/** Whether the buttons run past the strip's ends, and how far each end's fade reaches (none where nothing more is). */
export function measureStrip(strip: HTMLElement) {
  const last = buttons(strip).pop();
  if (!last || !strip.clientWidth) return;
  // from the buttons, not scrollWidth: the highlight's layer is as wide as this says
  const w = last.offsetLeft + last.offsetWidth + (parseFloat(getComputedStyle(strip).paddingRight) || 0);
  const over = w > strip.clientWidth + 1;
  strip.classList.toggle("over", over);
  if (over) strip.style.setProperty("--strip-w", `${w}px`);
  else strip.style.removeProperty("--strip-w");
  fadeStrip(strip);
}

function fadeStrip(strip: HTMLElement) {
  const left = strip.scrollLeft;
  const right = strip.scrollWidth - strip.clientWidth - left;
  strip.style.setProperty("--fade-l", `${Math.max(0, Math.min(36, left))}px`);
  strip.style.setProperty("--fade-r", `${Math.max(0, Math.min(36, right))}px`);
}

/** A dock's strip that scrolls, among an event's targets: the Studio lets its wheel and drags through to it. */
export function scrollingStrip(path: EventTarget[]): HTMLElement | undefined {
  return path.find((n): n is HTMLElement => n instanceof HTMLElement && n.classList.contains("strip") && runsOver(n) && !!n.closest("nav.dock"));
}

/** The button brought to the strip's middle. */
export function showInStrip(strip: HTMLElement, b: HTMLElement, smooth: boolean) {
  if (runsOver(strip)) strip.scrollTo({ left: b.offsetLeft + b.offsetWidth / 2 - strip.clientWidth / 2, behavior: smooth ? "smooth" : "auto" });
}

export function stripGestures(strip: HTMLElement, hooks: StripHooks): () => void {
  let id: number | undefined;
  let mode: "press" | "scroll" | "grab" = "press";
  let mouse = false;
  let onLit = false;
  let x0 = 0;
  let y0 = 0;
  let x = 0;
  let left0 = 0;
  let moved = false;
  let swallow = false;
  let hold: number | undefined;
  let raf = 0;
  let target: HTMLElement | undefined;

  const scale = () => strip.getBoundingClientRect().width / strip.offsetWidth || 1;

  /** the highlight under the pointer, the button nearest to it lit */
  const follow = () => {
    const pill = strip.querySelector<HTMLElement>(".pill");
    const all = buttons(strip);
    if (!pill || !all.length) return;
    const at = (x - strip.getBoundingClientRect().left) / scale() + strip.scrollLeft;
    const mid = (b: HTMLElement) => b.offsetLeft + b.offsetWidth / 2;
    target = all.reduce((a, b) => (Math.abs(mid(b) - at) < Math.abs(mid(a) - at) ? b : a));
    const w = target.offsetWidth;
    const last = all[all.length - 1];
    const left = Math.max(all[0].offsetLeft, Math.min(at - w / 2, last.offsetLeft + last.offsetWidth - w));
    Object.assign(pill.style, { left: `${left}px`, top: `${target.offsetTop}px`, width: `${w}px`, height: `${target.offsetHeight}px` });
    pill.classList.add("show");
    for (const b of all) b.classList.toggle("on", b === target);
  };

  const run = () => {
    if (mode !== "grab" || id === undefined) return;
    if (moved && runsOver(strip)) {
      const r = strip.getBoundingClientRect();
      const edge = EDGE * scale();
      const l = Math.min(1, Math.max(0, (r.left + edge - x) / edge));
      const e = Math.min(1, Math.max(0, (x - (r.right - edge)) / edge));
      const before = strip.scrollLeft;
      if (l || e) strip.scrollLeft += (e - l) * 9;
      if (strip.scrollLeft !== before) follow();
    }
    raf = requestAnimationFrame(run);
  };

  const capture = () => {
    try {
      strip.setPointerCapture(id!);
    } catch {
      /* gone */
    }
  };

  const grab = () => {
    clearTimeout(hold);
    if (id === undefined || !strip.isConnected) return;
    mode = "grab";
    // a smooth scroll still under way stops here
    strip.scrollTo({ left: strip.scrollLeft, behavior: "auto" });
    hooks.grab();
    raf = requestAnimationFrame(run);
  };

  const end = () => {
    clearTimeout(hold);
    cancelAnimationFrame(raf);
    id = undefined;
  };

  const down = (e: PointerEvent) => {
    swallow = false;
    if (id !== undefined || e.button !== 0 || !e.isPrimary || hooks.off()) return;
    const b = (e.target as Element).closest?.(".btn");
    id = e.pointerId;
    mode = "press";
    mouse = e.pointerType === "mouse";
    onLit = !!b?.classList.contains("on");
    x = x0 = e.clientX;
    y0 = e.clientY;
    left0 = strip.scrollLeft;
    moved = false;
    target = undefined;
    if (b) hold = window.setTimeout(grab, HOLD);
  };

  const move = (e: PointerEvent) => {
    if (e.pointerId !== id) return;
    x = e.clientX;
    const dx = x - x0;
    if (mode === "press") {
      if (Math.hypot(dx, e.clientY - y0) < 6) return;
      clearTimeout(hold);
      // a finger moving at once swipes: the browser's own scrolling
      if (!mouse) return end();
      if (onLit) grab();
      else if (runsOver(strip)) mode = "scroll";
      else return end();
    }
    if (!moved) {
      if (Math.abs(dx) < 6) return;
      moved = true;
      capture();
    }
    if (mode === "grab") follow();
    else strip.scrollLeft = left0 - dx / scale();
  };

  const up = (e: PointerEvent) => {
    if (e.pointerId !== id) return;
    const grabbed = mode === "grab";
    end();
    if (grabbed) hooks.drop(target, moved);
    if (moved) {
      // the click a drag ends with is no tap (and may never come)
      swallow = true;
      strip.toggleAttribute("data-dragged", true);
      setTimeout(() => ((swallow = false), strip.removeAttribute("data-dragged")), 80);
    }
  };

  const cancel = (e: PointerEvent) => {
    if (e.pointerId !== id) return;
    const grabbed = mode === "grab";
    end();
    if (grabbed) hooks.drop(undefined, moved);
  };

  const click = (e: MouseEvent) => {
    if (!swallow) return;
    swallow = false;
    e.preventDefault();
    e.stopPropagation();
  };
  // taken by a finger: the browser must not start scrolling, nor open its menu
  const touch = (e: TouchEvent) => {
    if (mode === "grab" && id !== undefined && e.cancelable) e.preventDefault();
  };
  const menu = (e: Event) => {
    if (id !== undefined && !mouse) e.preventDefault();
  };
  const wheel = (e: WheelEvent) => {
    if (e.ctrlKey || !runsOver(strip) || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return;
    e.preventDefault();
    strip.scrollLeft += e.deltaY * (e.deltaMode ? 16 : 1);
  };
  const scroll = () => fadeStrip(strip);

  const off = new AbortController();
  const o = { signal: off.signal };
  strip.addEventListener("pointerdown", down, o);
  strip.addEventListener("pointermove", move, o);
  strip.addEventListener("pointerup", up, o);
  strip.addEventListener("pointercancel", cancel, o);
  strip.addEventListener("click", click, { ...o, capture: true });
  strip.addEventListener("touchmove", touch, { ...o, passive: false });
  strip.addEventListener("contextmenu", menu, o);
  strip.addEventListener("wheel", wheel, { ...o, passive: false });
  strip.addEventListener("scroll", scroll, { ...o, passive: true });
  return () => {
    const grabbed = id !== undefined && mode === "grab";
    end();
    off.abort();
    if (grabbed) hooks.drop(undefined, moved);
  };
}
