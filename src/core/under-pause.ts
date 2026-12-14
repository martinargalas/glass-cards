/**
 * The page under an open pop-up stands still: the cards' endless animations (a fan turning, a camera's
 * REC, the weather's clouds) are paused while a pop-up covers them, and go on when the last one closes.
 * Under the pop-up's blur they are hardly seen, yet each frame they move the blur is drawn anew – with
 * them running a pop-up full of tiles kept to some 35 frames a second, without them 60.
 * (Only endless ones: a number counting up, a switch turning – once – stay as they are; and nothing
 * inside a pop-up or a sidebar – a sheet – is touched.)
 */
let covered = false;
let timer = 0;
const paused = new Set<Animation>();

/** every shadow root on the page, the document first */
function roots(): (Document | ShadowRoot)[] {
  const out: (Document | ShadowRoot)[] = [document];
  for (let i = 0; i < out.length; i++)
    for (const el of out[i].querySelectorAll("*")) if (el.shadowRoot) out.push(el.shadowRoot);
  return out;
}

/** inside a sheet (a pop-up, a sidebar): seen – left running */
function inSheet(el: Element | null): boolean {
  let n: Node | null = el;
  for (let i = 0; n && i < 80; i++) {
    if (n instanceof HTMLElement && n.localName === "glass-sheet") return true;
    n = n instanceof ShadowRoot ? n.host : n.parentNode;
  }
  return false;
}

function sweep() {
  if (!covered) return;
  for (const r of roots())
    for (const a of r.getAnimations()) {
      if (paused.has(a) || a.playState !== "running") continue;
      if (a.effect?.getComputedTiming().iterations !== Infinity) continue;
      const t = (a.effect as KeyframeEffect | null)?.target ?? null;
      if (!t || inSheet(t)) continue;
      a.pause();
      paused.add(a);
    }
}

/** A pop-up open (`on`) or the last one closed. */
export function coverPage(on: boolean) {
  if (on === covered) return;
  covered = on;
  clearInterval(timer);
  if (on) {
    // once the pop-up is in (not in its opening frames); then now and then – a card re-drawn under it starts its animation anew
    setTimeout(sweep, 450);
    timer = window.setInterval(sweep, 4000);
    return;
  }
  for (const a of paused) {
    const t = (a.effect as KeyframeEffect | null)?.target;
    // (one its card has paused by itself meanwhile stays so)
    if (t?.isConnected && !getComputedStyle(t).animationPlayState.includes("paused")) a.play();
  }
  paused.clear();
}
