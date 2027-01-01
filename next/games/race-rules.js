/* The races without a screen: what each wall asks, the three answers, where the road winds, where the nuts lie, which country comes next. */
export const COUNTRIES = ["hills", "canyon", "snow", "town", "dragon"];
export const LONG = 30, WALLS = 5, LANE = 2.3, STAND = 5.6, FINISH = (WALLS + 1) * LONG, GROUP = 10;

/** How far the road has wound to the side at s. Straight around every wall (the whole multiples of LONG) and where he stops; to the other side in every other stretch. */
export function bend(s) {
  const k = Math.floor(s / LONG), m = s - k * LONG, t = Math.min(1, Math.max(0, (m - 6) / (LONG - 18)));
  return (k % 2 ? -1.6 : 1.6) * Math.sin(Math.PI * t) ** 2;
}

// What the five walls of a run ask on each level of the ladder "count". count: things, he finds the numeral. show: a numeral, he finds the amount. join and less: two amounts
// put together, or some gone. more: which is the most. row: the number that is missing. tens and rods: rods and cubes. big and pile: plates and big cubes.
const PLANS = [
  ["count", "show", "count", "show", "count"], ["count", "row", "more", "show", "row"], ["count", "show", "row", "count", "more"],
  ["row", "more", "join", "show", "count"], ["less", "join", "row", "less", "more"], ["tens", "rods", "join", "row", "tens"],
  ["tens", "rods", "row", "tens", "more"], ["join", "less", "row", "join", "less"], ["big", "pile", "big", "row", "big"],
];
export const plan = (level) => PLANS[Math.min(PLANS.length, Math.max(1, level)) - 1];

const int = (random, a, b) => a + Math.floor(random() * (b - a + 1));
function shuffle(random, list) { for (let i = list.length - 1; i > 0; i--) { const j = int(random, 0, i); [list[i], list[j]] = [list[j], list[i]]; } return list; }
/** Places of a big number, none above three: then every pile can be seen at one look. */
export const places = (n) => [1000, 100, 10, 1].map((v) => Math.floor(n / v) % 10);
function bigNumber(random, round) {
  const kinds = [[100, 10], [1000, 100], [100, 1], [1000, 100, 10], [100, 10, 1], [1000, 100, 10, 1]], list = kinds.slice(0, 3 + Math.min(3, round * 2));
  return list[int(random, 0, list.length - 1)].reduce((s, v) => s + v * int(random, 1, round ? 3 : 2), 0);
}

/** Two wrong numbers near n, within lo … hi, the nearest first more often than not. */
function near(random, n, lo, hi, more = []) {
  const all = [...new Set([...more, n - 1, n + 1, n - 2, n + 2, n + 3, n - 3])].filter((x) => x !== n && x >= lo && x <= hi), out = [];
  while (out.length < 2 && all.length) out.push(all.splice(Math.floor(random() ** 1.7 * all.length), 1)[0]);
  return out;
}

// One question, not yet laid into lanes: { form, n, shown, values: [right, wrong, wrong], item } or null when the dice gave nothing good.
function draw(form, { top }, random, round) {
  if (form === "count" || form === "show") { const n = int(random, form === "show" && top > 5 ? 2 : 1, top); return { form, n, shown: n, values: [n, ...near(random, n, 1, top)], item: `${n}` }; }
  if (form === "join") { const n = int(random, 2, Math.min(top, 20)), a = int(random, 1, n - 1); return { form, n, shown: [a, n - a], values: [n, ...near(random, n, 1, Math.min(top, 20), [a, n - a])], item: `${a}+${n - a}` }; }
  if (form === "less") { const all = int(random, 3, Math.min(top, 20)), gone = int(random, 1, all - 1), n = all - gone; return { form, n, shown: [all, gone], values: [n, ...near(random, n, 1, Math.min(top, 20), [all])], item: `${all}-${gone}` }; }
  if (form === "more") {
    const hi = Math.min(top, 40), n = int(random, 3, hi), a = int(random, 1, n - 1); let b = int(random, 1, n - 2); if (b >= a) b++;
    return { form, n, shown: null, values: [n, a, b], item: `more:${n}` };
  }
  if (form === "row") {
    const hi = Math.max(5, top), step = top > 99 ? 100 : top > 20 && random() < 0.4 ? 10 : 1, down = round > 0 && random() < 0.35 ? -1 : 1, at = int(random, 1, 3);
    const first = step * (down > 0 ? int(random, 1, Math.floor(Math.min(hi, step === 100 ? 900 : hi) / step) - 3) : int(random, 4, Math.floor(Math.min(hi, step === 100 ? 900 : hi) / step)));
    const row = [0, 1, 2, 3].map((i) => first + i * step * down), n = row[at];
    return { form, n, shown: row.map((x, i) => (i === at ? null : x)), values: [n, ...near(random, n, 1, hi + step, [n - step, n + step])], item: `row:${n}` };
  }
  if (form === "tens" || form === "rods") {
    const n = int(random, 11, Math.max(19, Math.min(top, 99))), flip = (n % 10) * 10 + Math.floor(n / 10);
    return { form, n, shown: n, values: [n, ...near(random, n, 10, Math.max(20, Math.min(top, 99)), [n - 10, n + 10, flip])], item: `${Math.floor(n / 10) * 10}+${n % 10}` };
  }
  // big and pile: one place more, one less, or two places swapped.
  const n = bigNumber(random, round), p = places(n), join = (q) => q.reduce((s, d, i) => s + d * [1000, 100, 10, 1][i], 0), other = [];
  for (let i = 0; i < 4; i++) for (const d of [-1, 1]) if (p[i] && p[i] + d >= 0 && p[i] + d <= 3) other.push(join(p.map((x, j) => (j === i ? x + d : x))));
  for (let i = 0; i < 3; i++) if (p[i] !== p[i + 1]) other.push(join(p.map((x, j) => (j === i ? p[i + 1] : j === i + 1 ? p[i] : x))));
  const wrong = shuffle(random, [...new Set(other)].filter((x) => x !== n && x > 0)).slice(0, 2);
  return { form, n, shown: n, values: [n, ...wrong], item: `${n}` };
}

/** The five walls of a run: { form, n, shown, answers: [left, middle, right], right: which lane, item }. No number comes twice, and the right lane is never the same twice in a row. */
export function run(rules, how = {}) {
  for (let go = 0; go < 99; go++) { const out = walls(rules, how); if (out) return out; } // Up to five, the last number left may not suit the last wall: then all again.
  throw new Error("no five walls for level " + rules.level);
}
function walls(rules, { random = Math.random, round = 0, due = [] }) {
  const out = [], used = new Set();
  let lane = -1;
  for (const form of plan(rules.level)) {
    let q = null;
    // What should come back today, now and then: a number of his own.
    if ((form === "count" || form === "show") && due.length && random() < 0.4) { const n = due.map(Number).find((x) => Number.isInteger(x) && x >= 2 && x <= rules.top && !used.has(x)); if (n) q = { form, n, shown: n, values: [n, ...near(random, n, 1, rules.top)], item: `${n}` }; }
    for (let i = 0; !q || used.has(q.n) || q.values.length < 3 || q.values.some((x) => x === undefined); i++) { q = draw(form, rules, random, round); if (i > 60) return null; }
    used.add(q.n);
    lane = lane < 0 ? int(random, 0, 2) : (lane + int(random, 1, 2)) % 3;
    const wrong = shuffle(random, q.values.slice(1)), answers = [0, 1, 2].map((i) => (i === lane ? q.values[0] : wrong.pop()));
    out.push({ form: q.form, n: q.n, shown: q.shown, answers, right: lane, item: q.item });
  }
  return out;
}
/** Whether the towers carry amounts (else numerals). */
export const amounts = (form) => form === "show" || form === "more" || form === "rods" || form === "pile";

/** The golden nuts of a run: six groups of ten, each in a line or a curve from one lane to another. s along the road, x beside its middle. */
export function nuts({ random = Math.random } = {}) {
  const out = [];
  let lane = 1;
  for (let k = 0; k <= WALLS; k++) {
    const to = int(random, 0, 2), from = k ? lane : 1, wave = from === to && random() < 0.6 ? (from === 2 ? -1 : from === 0 ? 1 : random() < 0.5 ? 1 : -1) : 0;
    for (let i = 0; i < GROUP; i++) {
      const t = i / (GROUP - 1), e = t * t * (3 - 2 * t);
      out.push({ s: k * LONG + 12.4 + i * 1.1, x: (from + (to - from) * e - 1) * LANE + wave * LANE * 0.8 * Math.sin(Math.PI * t), group: k });
    }
    lane = to;
  }
  return out;
}

/** What he has of the races: { run: runs finished, flags: five, round }. */
export const fresh = (had) => ({ run: had?.run || 0, flags: COUNTRIES.map((_, i) => !!had?.flags?.[i]), round: had?.round || 0 });
export const country = (had) => Math.max(0, fresh(had).flags.indexOf(false));
/** A run through `at` is done: its flag gets his face. All five: a trophy, and a harder round begins. */
export function finish(had, at) {
  const r = fresh(had), was = r.flags[at];
  r.run++; r.flags[at] = true;
  const trophy = !was && r.flags.every(Boolean);
  if (trophy) { r.round++; r.flags = COUNTRIES.map(() => false); }
  return { had: r, trophy };
}
