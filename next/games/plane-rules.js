/* The cargo plane without a screen: what is asked, what has to be in the belly, where each thing stands, what is said.
   Kinds: "one" a crate, "two" a crate of the second colour (in a sum), "ten" a pallet, "hundred" a steel container, "thousand" a sea container. */
import { ask as askBridge } from "./bridge-rules.js";
import { numbers as words } from "../engine/words.js";

export const VALUE = { thousand: 1000, hundred: 100, ten: 10, one: 1, two: 1 }, KINDS = Object.keys(VALUE);
const BIGGER = { one: "ten", ten: "hundred", hundred: "thousand" };
// A number as the recordings that say it, one after the other: said in one way in the whole app (engine/words.js).
export { words };

// No figure above this: four columns of big things then still fit the hold of a phone.
const MOST = 3;
/* The last level: thousands, hundreds, tens and ones. First only two kinds (240, 1200), then three, then all four. done: how many of these he has flown. */
const BIG = [[["hundred", "ten"], ["thousand", "hundred"], ["hundred", "one"]], [["thousand", "hundred", "ten"], ["hundred", "ten", "one"]], [["thousand", "hundred", "ten", "one"]]];
export function askBig({ random = Math.random, last = 0, due = [], done = 0 } = {}) {
  const int = (a, b) => a + Math.floor(random() * (b - a + 1)), q = (n) => ({ do: "big", n, item: `${n}`, signs: [n] });
  if (random() < 0.4) for (const item of due) { const n = +item; if (/^\d{3,4}$/.test(item) && n !== last && [...item].every((d) => +d <= MOST)) return q(n); }
  const list = BIG[Math.min(2, Math.floor(done / 3))];
  for (let i = 0; ; i++) { const n = list[int(0, list.length - 1)].reduce((s, k) => s + VALUE[k] * int(1, done < 3 ? 2 : MOST), 0); if (n !== last || i > 20) return q(n); }
}
/** The next flight. */
export const question = (rules, how) => (rules.top > 99 ? askBig(how) : askBridge(rules, { ...how, widest: 99 }));

/** How many of each kind have to be in the belly. A kind with 0 stands on the ground too. */
export function need(q) {
  if (q.do === "sums") return { one: q.parts[0], two: q.parts[1] };
  if (q.do === "tens") return { ten: Math.floor(q.n / 10), one: q.n % 10 };
  if (q.do !== "big") return { one: q.n };
  // Every pile from the highest place down to the ones: a nought means that he leaves that one alone.
  return Object.fromEntries(KINDS.filter((k) => k !== "two" && VALUE[k] <= q.n).map((k) => [k, Math.floor(q.n / VALUE[k]) % 10]));
}
export const total = (have) => KINDS.reduce((s, k) => s + (have[k] || 0) * VALUE[k], 0);
/** Kind by kind: what is too much and what is missing. */
export function judge(have, want) {
  const extra = {}, missing = {};
  for (const k in want) { const d = (have[k] || 0) - want[k]; if (d > 0) extra[k] = d; if (d < 0) missing[k] = -d; }
  return { extra, missing, outcome: Object.keys(extra).length ? "long" : Object.keys(missing).length ? "short" : "exact" };
}
/** Ten of a kind become one of the next bigger, where that one stands there too. */
export const bigger = (kind, want) => (want[BIGGER[kind]] === undefined ? null : BIGGER[kind]);

/* The places in the belly. HOLD is 7 wide, and high for a number with columns or low for single crates; x from the middle of the hold,
   y from its floor, w: how wide a thing is there. There is always at least one place more than is needed, so that a full hold or column never
   means done: only the sign tells him.
   Sizes tell the truth: a thing is REL times as wide as one crate and TALL times its own width high, in the hold and on the apron alike,
   so that a ten is always clearly bigger than a one, a hundred than a ten and a thousand than a hundred. */
export const HOLD = { wide: 7.4, high: 7.4, low: 5 }, REL = { one: 1, two: 1, ten: 1.8, hundred: 1.65, thousand: 2.35 }, TALL = { one: 1, two: 1, ten: 0.54, hundred: 0.96, thousand: 0.75 };
// A crate is never wider than this; between two columns this much is free.
const BIGGEST = 1.22, GAP = 0.12, SPACE = 1.04;
export const high = (q) => (q.do === "tens" || q.do === "big" ? HOLD.high : HOLD.low);
const rows = (places, across) => Math.ceil(places / across);

/** The columns of such a number, the biggest first and a nought too: [{ kind, digit, x, wide, places, across, a }], a: how wide one crate is there. */
export function columns(q) {
  if (q.do !== "tens" && q.do !== "big") return null;
  const text = [...`${q.n}`], kinds = text.map((d, i) => KINDS[4 - text.length + i]), places = text.map((d) => (d === "0" ? 2 : d <= 3 ? 4 : Math.min(10, 2 * Math.floor(d / 2) + 2)));
  // One or two side by side in each column, whichever lets everything be biggest.
  let best = { a: 0 };
  for (let pick = 0; pick < 1 << text.length; pick++) {
    const across = kinds.map((k, i) => (pick >> i & 1 ? 2 : 1));
    const a = Math.min(BIGGEST, (HOLD.wide - GAP * (text.length - 1)) / kinds.reduce((s, k, i) => s + across[i] * REL[k] * SPACE, 0), ...kinds.map((k, i) => (HOLD.high / rows(places[i], across[i]) - 0.09) / (TALL[k] * REL[k])));
    const many = across.reduce((s, n) => s + n, 0);
    if (a > best.a + 1e-9 || (a > best.a - 1e-9 && many > best.many)) best = { a, across, many };
  }
  const own = kinds.map((k, i) => best.across[i] * REL[k] * SPACE * best.a), spare = (HOLD.wide - GAP * (text.length - 1) - own.reduce((s, w) => s + w, 0)) / text.length;
  let left = -HOLD.wide / 2;
  return text.map((d, i) => { const wide = own[i] + spare, x = left + wide / 2; left += wide + GAP; return { kind: kinds[i], digit: +d, x, wide, places: places[i], across: best.across[i], a: best.a }; });
}
function column({ kind, x, places, across, a }) {
  const w = REL[kind] * a, h = w * TALL[kind];
  return { w, h, at: [...Array(places)].map((_, i) => [x + ((i % across) - (across - 1) / 2) * w * SPACE, Math.floor(i / across) * (h + 0.09)]) };
}

export function places(q) {
  const cols = columns(q), out = {};
  if (cols) { for (const c of cols) out[c.kind] = column(c); return out; }
  const most = Math.max(q.n, q.has || 0);
  // A frame: so many across and up, filled along its rows.
  const frame = (kind, across, up, w) => ({ kind, w, up, h: w * TALL[kind], at: [...Array(across * up)].map((_, i) => [((i % across) - (across - 1) / 2) * w * 1.07, Math.floor(i / across) * (w * TALL[kind] + 0.09)]) });
  // Rows of frames, the lowest first: the two numbers of a sum above each other.
  const rows = q.do === "sums" ? [frame("one", 5, 2, 1.12), frame("two", 5, 2, 1.12)] : q.n <= 4 && most <= 5 ? [frame("one", 5, 1, BIGGEST)] : q.n <= 9 && most <= 10 ? [frame("one", 5, 2, BIGGEST)] : [frame("one", 5, 2, 1.12), frame("one", 5, 2, 1.12)];
  let floor = 0;
  for (const f of rows) {
    out[f.kind] ||= { w: f.w, h: f.h, at: [] };
    out[f.kind].at.push(...f.at.map(([x, y]) => [x, y + floor]));
    floor += f.up * (f.h + 0.09) + 0.08;
  }
  return out;
}

/** Counted, the biggest first: one step each, with what is heard. Above a hundred a whole kind at once: "two hundred".
    want: after what is there it counts on into what is missing, one place after the other (missing: which place). */
export function count(have, big, want = {}) {
  const out = [];
  let sum = 0;
  for (const kind of KINDS) {
    const n = have[kind];
    if (!n) continue;
    if (big) out.push({ kind, list: [...Array(n).keys()], say: words(n * VALUE[kind]) });
    else for (let i = 0; i < n; i++) out.push({ kind, list: [i], say: words((sum += VALUE[kind])) });
  }
  // Each column counts on by itself for a big number, the others go on with the whole sum.
  for (const kind of KINDS) for (let i = have[kind] || 0; i < (want[kind] || 0); i++) out.push({ kind, list: [], missing: i, say: words(big ? (i + 1) * VALUE[kind] : (sum += VALUE[kind])) });
  return out;
}
