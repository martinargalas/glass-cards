/**
 * A sideways strip (a panel with `scroll`) dragged as well as swiped: with a mouse, and with a finger on a
 * card that keeps touches to itself (touch-action: none – a tile with a slider). A drag sideways moves the
 * strip under the pointer, lets go into the card nearest the start (the strip's snap), and the click that
 * ends it is not a tap. Where the browser pans the strip itself (a finger elsewhere) it cancels the pointer
 * and has the strip to itself.
 */
export function dragScroll(el: HTMLElement): () => void {
  let id: number | undefined;
  let x0 = 0;
  let y0 = 0;
  let left0 = 0;
  let dragging = false;
  let moved = false;

  const down = (e: PointerEvent) => {
    if (e.button !== 0 || el.scrollWidth <= el.clientWidth + 1) return;
    id = e.pointerId;
    x0 = e.clientX;
    y0 = e.clientY;
    left0 = el.scrollLeft;
    dragging = false;
    moved = false;
  };
  const move = (e: PointerEvent) => {
    if (e.pointerId !== id) return;
    const dx = e.clientX - x0;
    const dy = e.clientY - y0;
    if (!dragging) {
      if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy)) {
        // up and down first: the page's, not the strip's
        if (Math.abs(dy) > 8) id = undefined;
        return;
      }
      dragging = moved = true;
      el.style.scrollSnapType = "none";
      el.style.scrollBehavior = "auto";
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        /* gone */
      }
    }
    e.preventDefault();
    el.scrollLeft = left0 - dx;
  };
  const up = (e: PointerEvent) => {
    if (e.pointerId !== id) return;
    id = undefined;
    if (!dragging) return;
    dragging = false;
    // into the card nearest the start, as a swipe lets go
    const pad = parseFloat(getComputedStyle(el).scrollPaddingInlineStart) || 0;
    const base = el.getBoundingClientRect().left + pad;
    let best = el.scrollLeft;
    let gap = Infinity;
    for (const c of el.children) {
      const d = (c as HTMLElement).getBoundingClientRect().left - base;
      if (Math.abs(d) < gap) ((gap = Math.abs(d)), (best = el.scrollLeft + d));
    }
    el.scrollTo({ left: Math.max(0, Math.min(best, el.scrollWidth - el.clientWidth)), behavior: "smooth" });
    window.setTimeout(() => {
      el.style.removeProperty("scroll-snap-type");
      el.style.removeProperty("scroll-behavior");
    }, 400);
  };
  const cancel = (e: PointerEvent) => {
    if (e.pointerId === id) ((id = undefined), (dragging = false), el.style.removeProperty("scroll-snap-type"));
  };
  // the click a drag ends with: not a tap on the card under it
  const click = (e: MouseEvent) => {
    if (!moved) return;
    moved = false;
    e.preventDefault();
    e.stopPropagation();
  };
  el.addEventListener("pointerdown", down, true);
  el.addEventListener("pointermove", move, true);
  el.addEventListener("pointerup", up, true);
  el.addEventListener("pointercancel", cancel, true);
  el.addEventListener("click", click, true);
  return () => {
    el.removeEventListener("pointerdown", down, true);
    el.removeEventListener("pointermove", move, true);
    el.removeEventListener("pointerup", up, true);
    el.removeEventListener("pointercancel", cancel, true);
    el.removeEventListener("click", click, true);
  };
}
