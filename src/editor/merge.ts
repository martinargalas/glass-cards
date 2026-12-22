/*
 * Two people changed the same dashboard: their versions put together against the one both
 * started from. What only one side touched is taken from it; where both changed the same
 * place differently it is a conflict – `mine` is kept there and the place is reported, so
 * the caller asks before saving. When in doubt (cards moved and edited at once) it is a
 * conflict too: a wrong guess would lose someone's work without a word.
 */

type Obj = Record<string, any>;

const isObj = (v: unknown): v is Obj => !!v && typeof v === "object" && !Array.isArray(v);

/** The same JSON whatever order its keys come in. */
const key = (v: unknown): string =>
  JSON.stringify(v, (_k, x) => (isObj(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x)) ?? "";

export const same = (a: unknown, b: unknown) => a === b || key(a) === key(b);

export interface Merged<T> {
  value: T;
  /** the nearest card (or view) around each place both sides changed */
  conflicts: Obj[];
}

/** What tells a card, view or row from the others in its list: its address if it has one, else what it shows. */
const identity = (o: Obj) => {
  const address = ["hash", "path", "id"].filter((k) => typeof o[k] === "string" && o[k]);
  return ["type", ...(address.length ? address : ["entity", "name", "title"])].map((k) => `${k}=${key(o[k])}`).join();
};

/** Pairs of the longest common run of equal items: index in `a` → index in `b`. */
function matches(a: string[], b: string[]): Map<number, number> {
  const len = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) len[i][j] = a[i] === b[j] ? len[i + 1][j + 1] + 1 : Math.max(len[i + 1][j], len[i][j + 1]);
  const out = new Map<number, number>();
  for (let i = 0, j = 0; i < a.length && j < b.length; )
    if (a[i] === b[j]) out.set(i++, j++);
    else if (len[i + 1][j] >= len[i][j + 1]) i++;
    else j++;
  return out;
}

export function merge<T>(base: T, mine: T, theirs: T): Merged<T> {
  const conflicts: Obj[] = [];

  const clash = (at: Obj, v: unknown) => {
    if (!conflicts.includes(at)) conflicts.push(at);
    return v;
  };

  const value = (b: any, m: any, t: any, at: Obj): any => {
    if (same(m, t) || same(t, b)) return m;
    if (same(m, b)) return t;
    if (isObj(b) && isObj(m) && isObj(t)) {
      // another kind of card in its place: its settings don't mix with the old one's
      if (b.type !== m.type || b.type !== t.type) return clash(at, m);
      const here = typeof m.type === "string" || Array.isArray(m.cards) ? m : at;
      const out: Obj = {};
      for (const k of new Set([...Object.keys(m), ...Object.keys(t)])) {
        const v = value(b[k], m[k], t[k], here);
        if (v !== undefined) out[k] = v;
      }
      return out;
    }
    if (Array.isArray(b) && Array.isArray(m) && Array.isArray(t) && [...b, ...m, ...t].every(isObj)) return list(b, m, t, at);
    return clash(at, m);
  };

  /** Split at the items neither side touched; what lies between is settled piece by piece. */
  const list = (b: Obj[], m: Obj[], t: Obj[], at: Obj): Obj[] => {
    const kb = b.map(key);
    const inM = matches(kb, m.map(key));
    const inT = matches(kb, t.map(key));
    const out: Obj[] = [];
    let [bi, mi, ti] = [0, 0, 0];
    for (let i = 0; i <= b.length; i++) {
      const end = i === b.length;
      if (!end && !(inM.has(i) && inT.has(i))) continue;
      const mj = end ? m.length : inM.get(i)!;
      const tj = end ? t.length : inT.get(i)!;
      out.push(...piece(b.slice(bi, i), m.slice(mi, mj), t.slice(ti, tj), at));
      if (!end) out.push(m[mj]);
      [bi, mi, ti] = [i + 1, mj + 1, tj + 1];
    }
    return out;
  };

  const piece = (b: Obj[], m: Obj[], t: Obj[], at: Obj): Obj[] => {
    if (same(m, t) || same(t, b)) return m;
    if (same(m, b)) return t;
    const [ib, im, it] = [b, m, t].map((l) => l.map(identity));
    // both only added: theirs first, then mine
    if (!b.length && !im.some((x) => it.includes(x))) return [...t, ...m];
    const unique = [ib, im, it].every((l) => new Set(l).size === l.length);
    // one side added, removed or moved items, the other at most edited them
    const order = same(im, ib) ? { ids: it, from: t } : same(it, ib) || same(im, it) ? { ids: im, from: m } : undefined;
    if (unique && order) {
      const other = order.from === m ? { ids: it, l: t } : { ids: im, l: m };
      const lost = ib.some((x, i) => !order.ids.includes(x) && !same(other.l[other.ids.indexOf(x)], b[i]));
      if (lost) return clash(at, m) as Obj[];
      return order.ids.map((x, i) => {
        const [bi, mi, ti] = [ib, im, it].map((l) => l.indexOf(x));
        return bi < 0 ? order.from[i] : value(b[bi], m[mi], t[ti], at);
      });
    }
    // the same number of items, none of them moved: one by one (a renamed card)
    const moved = (l: Obj[]) => l.some((x, i) => b.some((y, j) => i !== j && same(x, y)));
    if (b.length === m.length && b.length === t.length && !moved(m) && !moved(t) && b.every((x, i) => same(m[i], x) || same(t[i], x) || (ib[i] === im[i] && ib[i] === it[i])))
      return b.map((x, i) => value(x, m[i], t[i], at));
    return clash(at, m) as Obj[];
  };

  const plain = (v: T): T => JSON.parse(JSON.stringify(v));
  const [b, m, t] = [plain(base), plain(mine), plain(theirs)];
  return { value: value(b, m, t, isObj(m) ? m : {}), conflicts };
}
