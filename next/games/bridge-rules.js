/* The bridge game without a screen: what is asked, what fits, what happens.
   Everything is measured in units along the gap: 0 is the left bank's edge, n the far one. */
import { numbers } from "../engine/words.js";
export const HIGH = 0.65, WIDEST = 29, BRIDGES = 5;

/** What lies in the rack. A single cube is always there, so every number can be built. */
export const rack = (rules) => (rules.do === "tens" ? [10, 1] : rules.do === "sums" ? [5, 2, 1] : rules.top <= 5 ? [3, 2, 1] : [5, 4, 3, 2, 1]);

/** Beams that make exactly this number, from these lengths. */
export function make(total, lengths, random = Math.random) {
  const out = [];
  for (let left = total; left > 0; left -= out.at(-1)) {
    const fit = lengths.filter((l) => l <= left), big = fit.filter((l) => l > 1);
    out.push((big.length && random() < 0.75 ? big : fit)[Math.floor(random() * (big.length && random() < 0.75 ? big : fit).length)] || 1);
  }
  return out;
}

// What keep.tried() calls each kind of question, and how to read one back when it is due again.
const ITEMS = {
  bring: [/^(\d+)$/, (q) => `${q.n}`, ([n], top) => n >= 2 && n <= top && { n }],
  more: [/^(\d+)\+\?=(\d+)$/, (q) => `${q.has}+?=${q.n}`, ([has, n], top) => has >= 1 && has < n && n <= top && { has, n }],
  less: [/^(\d+)-(\d+)$/, (q) => `${q.has}-${q.has - q.n}`, ([has, x], top) => x >= 1 && has - x >= 2 && has <= top && { has, n: has - x }],
  tens: [/^(\d+)\+(\d+)$/, (q) => `${q.n - (q.n % 10 || 10)}+${q.n % 10 || 10}`, ([a, b], top) => (top <= 20 ? a + b >= 11 && a + b < 20 : a + b > 20 && a + b <= top) && { n: a + b }],
  sums: [/^(\d+)\+(\d+)$/, (q) => `${q.parts[0]}+${q.parts[1]}`, ([a, b], top) => a >= 2 && b >= 2 && a + b <= top && { parts: [a, b], n: a + b }],
};

/** The next bridge: { do, n, has, parts, given: beams that lie already, signs: numbers on the bank, item }. */
export function ask(rules, { random = Math.random, last = 0, due = [], widest = WIDEST } = {}) {
  const int = (a, b) => a + Math.floor(random() * (b - a + 1)), kind = rules.do, top = Math.min(rules.top, widest), low = top <= 5 ? 2 : 4;
  const [form, name, read] = ITEMS[kind];
  let q = null;
  // Something that should come back today, now and then.
  if (random() < 0.4) for (const item of due) { const m = item.match(form), back = m && read(m.slice(1).map(Number), top); if (back && back.n !== last) { q = back; break; } }
  for (let i = 0; !q && i < 40; i++) {
    if (kind === "bring") q = { n: int(low, top) };
    else if (kind === "more") { const n = int(low, top); q = { n, has: int(1, n - 1) }; }
    else if (kind === "less") { const n = int(2, top - 1); q = { n, has: int(n + 1, Math.min(top, n + 5)) }; }
    else if (kind === "tens") q = { n: rules.top <= 20 ? int(11, 19) : int(21, top) };
    else { const a = int(2, 9), b = int(2, 9); q = a + b <= top ? { n: a + b, parts: [a, b] } : null; }
    if (q && q.n === last && i < 30) q = null;
  }
  const lengths = rack(rules);
  q.do = kind;
  q.given = kind === "more" ? make(q.has, lengths, random) : [];
  if (kind === "less") {
    // What is needed and what is too much are each built by themselves, so taking away is always possible.
    q.given = [...make(q.n, lengths, random), ...make(q.has - q.n, lengths, random)];
    // Mixed, and again if a long beam would stand up so steeply that it reaches the star over the far bank.
    for (let go = 0; go < 9 && (!go || layout(q.given, q.n).some((p) => p.a > 0.42)); go++)
      for (let i = q.given.length - 1; i > 0; i--) { const j = int(0, i); [q.given[i], q.given[j]] = [q.given[j], q.given[i]]; }
  }
  q.signs = rules.level < 3 ? [] : q.parts || [q.n];
  q.item = name(q);
  return q;
}

export const total = (lengths) => lengths.reduce((a, b) => a + b, 0);
export const outcome = (lengths, n) => (total(lengths) < n ? "short" : total(lengths) > n ? "long" : "exact");
/** May another beam be laid? While the bridge does not reach across yet: so at most one beam sticks out, and it stays in the picture. */
export const fits = (lengths, length, n) => total(lengths) < n;
/** Where a sign shows the number (the tens job apart) the one cube must not solve everything: once he has laid it, its place in the rack stays empty until he lays or takes off another. */
export const oneCube = (q) => q.signs.length > 0 && q.do !== "tens";

/* A beam that reaches past the far edge rests with its lower left corner on the ledge and its underside on the far corner:
   it stands up like a ramp. The corner moves right by HIGH·sin, so that its upper left corner only touches the beam before. */
export function ramp(x, n) {
  let a = 0;
  for (let i = 0; i < 60; i++) a = (a + Math.atan2(HIGH, n - x - HIGH * Math.sin(a))) / 2;
  return { a, x: x + HIGH * Math.sin(a) };
}

/** Where each beam lies: { kind: "gap" | "ramp" | "road", at: first unit it covers, x, y: its middle, a: how it leans }. */
export function layout(lengths, n) {
  const out = [];
  let at = 0, end = 0; // end: how far the bridge reaches in the world.
  for (const l of lengths) {
    if (at + l <= n) { out.push({ kind: "gap", at, x: at + l / 2, y: -HIGH / 2, a: 0 }); end = at + l; }
    else if (at < n) {
      const r = ramp(at, n), c = Math.cos(r.a), s = Math.sin(r.a);
      out.push({ kind: "ramp", at, x: r.x + (c * l) / 2 - (s * HIGH) / 2, y: -HIGH + (s * l) / 2 + (c * HIGH) / 2, a: r.a });
      end = r.x + c * l;
    } else { const from = end > n ? end + 0.04 : n; out.push({ kind: "road", at, x: from + l / 2, y: HIGH / 2, a: 0 }); end = from + l; }
    at += l;
  }
  return out;
}

/** Help after two misses: what to light and say, one after the other. The empty places, or the cubes that are too many; tens go ten at once. */
export function count(lengths, n) {
  const have = total(lengths), from = Math.min(have, n), many = Math.abs(n - have), out = [];
  for (let k = 0; k < many; ) {
    const step = many - k >= 10 ? 10 : 1;
    out.push({ units: [...Array(step)].map((_, i) => from + k + i), word: numbers((k += step)) });
  }
  return out;
}
