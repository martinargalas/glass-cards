import { svg } from "lit";
import { canMove } from "./motion";

/**
 * A highlight that moves between buttons as a cell divides – the dock's way (cards/dock): a drop of it
 * swells out towards the new button, joined to the old one by a neck that thins as it travels, and the
 * old one shrinks away once they part. A gooey filter blurs the two into one while they are near.
 *
 * The parent of the buttons holds `.goo` (with `.pill` and `.drop` in it) and the filter (GOO_FILTER);
 * the highlight takes the look of the lit button (its colours, made opaque for the filter: the layer
 * takes the see-through-ness instead), which shows its own again when the division is over.
 */
export const GOO_FILTER = svg`<svg class="goo-defs" aria-hidden="true" style="position:absolute;width:0;height:0">
  <filter id="glass-goo" x="-50%" y="-50%" width="200%" height="200%">
    <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="b" />
    <feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" />
  </filter>
</svg>`;

/** The layer's own style (put in the card's styles): `dividing` on the buttons' parent while it runs. */
export const GOO_CSS = `
  .goo { position: absolute; inset: 0; z-index: 0; pointer-events: none; filter: url(#glass-goo); opacity: 0; }
  .goo i { position: absolute; border-radius: 999px; transform-origin: center; }
  .dividing .goo { opacity: var(--goo-a, 1); }
`;

const solid = (css: string) => {
  const n = css.match(/[\d.]+/g)?.map(Number);
  if (!n || n.length < 3) return undefined;
  return { rgb: `rgb(${n[0]}, ${n[1]}, ${n[2]})`, a: n[3] ?? 1 };
};

/**
 * Runs the division from `from` to `to` (two buttons in `box`). The lit button's own background hides
 * while it runs (`box.dividing`); nothing happens with reduced motion or a highlight that can't be seen.
 */
export function divide(box: HTMLElement, from: HTMLElement, to: HTMLElement) {
  const goo = box.querySelector<HTMLElement>(":scope > .goo");
  const pill = goo?.querySelector<HTMLElement>(".pill");
  const drop = goo?.querySelector<HTMLElement>(".drop");
  if (!goo || !pill || !drop || !canMove(goo) || from === to) return;
  const cs = getComputedStyle(to);
  const c = solid(cs.backgroundColor);
  const image = cs.backgroundImage !== "none" ? cs.backgroundImage : "";
  // a gradient over a transparent colour (an accent button): its last stop as the colour under it
  const last = image ? solid(image.match(/rgba?\([^)]*\)(?![\s\S]*rgba?\()/)?.[0] ?? "") : undefined;
  const base = c && c.a > 0 ? c : last;
  if (!base) return;
  goo.style.setProperty("--goo-a", String(image ? 1 : base.a));
  for (const el of [pill, drop]) Object.assign(el.style, { backgroundColor: base.rgb, backgroundImage: image || "none" });
  const place = (b: HTMLElement) => ({ left: `${b.offsetLeft}px`, top: `${b.offsetTop}px`, width: `${b.offsetWidth}px`, height: `${b.offsetHeight}px` });
  const T = 640;
  const dx = to.offsetLeft - from.offsetLeft;
  const dw = to.offsetWidth - from.offsetWidth;
  const mid = (k: number) => `${from.offsetWidth + dw * k}px`;
  Object.assign(drop.style, place(from));
  Object.assign(pill.style, place(from));
  for (const el of [pill, drop]) el.getAnimations().forEach((x) => x.cancel());
  box.classList.add("dividing");
  drop.animate(
    [
      { transform: "translate(0, 0) scale(0.9)", width: mid(0) },
      { transform: `translate(${dx * 0.55}px, 0) scale(0.82)`, width: mid(0.55), offset: 0.4 },
      { transform: `translate(${dx}px, 0) scale(1)`, width: mid(1) },
    ],
    { duration: T, easing: "cubic-bezier(0.45, 0, 0.2, 1.25)", fill: "forwards" },
  );
  const old = pill.animate(
    [
      { transform: "scale(1)", opacity: 1 },
      { transform: "scale(0.94)", opacity: 1, offset: 0.3 },
      { transform: "scale(0.25)", opacity: 0 },
    ],
    { duration: T * 0.85, easing: "cubic-bezier(0.5, 0, 0.75, 0)", fill: "forwards" },
  );
  const run = Symbol();
  (box as unknown as { _goo?: symbol })._goo = run;
  old.finished
    .then(() => new Promise((r) => setTimeout(r, T * 0.15)))
    .then(() => {
      if ((box as unknown as { _goo?: symbol })._goo !== run) return;
      box.classList.remove("dividing");
      for (const el of [pill, drop]) el.getAnimations().forEach((x) => x.cancel());
    })
    .catch(() => {});
}
