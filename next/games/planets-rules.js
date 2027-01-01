/* The planets: what there is, and which question comes. Rules only.
   Ladder "know": 1 finds it by its name, 2 by what it is like, 3 who comes next and how many moons, 4 says before what will happen.
   Every question has one right answer among its choices: whatever could also be argued for never lies beside it. */

/** In their order from the Sun. d: how wide, in Earths. moons: how many are drawn here (Jupiter and Saturn have many more). */
export const PLANETS = [
  { id: "mercury", name: "Mercury", d: 0.38, moons: 0 },
  { id: "venus", name: "Venus", d: 0.95, moons: 0 },
  { id: "earth", name: "Earth", d: 1, moons: 1 },
  { id: "mars", name: "Mars", d: 0.53, moons: 2 },
  { id: "jupiter", name: "Jupiter", d: 11.2, moons: 4 },
  { id: "saturn", name: "Saturn", d: 9.45, moons: 1 },
  { id: "uranus", name: "Uranus", d: 4, moons: 0 },
  { id: "neptune", name: "Neptune", d: 3.9, moons: 0 },
];
const IDS = PLANETS.map((p) => p.id), NAME = Object.fromEntries(PLANETS.map((p) => [p.id, p.name]));
export const nameOf = (id) => (id === "sun" ? "Sun" : id === "moon" ? "Moon" : NAME[id]);
/** How many little Earths stand in a row as wide as this one. */
export const earths = (id) => Math.round(PLANETS[IDS.indexOf(id)].d);

/* What it is like: the right one, and those that cannot be meant by it. (All four great ones have rings in truth, so only rocky ones lie beside Saturn.) */
const LIKE = {
  rings: ["saturn", "mercury venus earth mars", "Which one has rings?"],
  red: ["mars", "mercury venus earth uranus neptune", "Which one is red?"],
  biggest: ["jupiter", "mercury venus earth mars saturn uranus neptune", "Which one is biggest?"],
  stripes: ["jupiter", "mercury earth mars neptune", "Which one has stripes?"],
  blue: ["neptune", "mercury venus mars jupiter saturn", "Which one is blue?"],
  hottest: ["sun", "earth mars jupiter saturn uranus neptune", "Which one is hottest?"],
  home: ["earth", "mercury venus mars jupiter saturn uranus neptune", "Where do we live?"],
  smallest: ["mercury", "venus earth jupiter saturn uranus neptune", "Which one is smallest?"],
};
const MOONS = { 1: ["earth", "mercury venus mars"], 2: ["mars", "mercury venus earth"] };
const JUMPS = { high: ["moon", "Where does he jump highest?"], low: ["earth", "Where does he jump lowest?"] };

const shuffled = (list, rnd) => { const out = [...list]; for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } return out; };
const some = (list, n, rnd) => shuffled(list, rnd).slice(0, n);
const one = (list, rnd) => list[Math.floor(rnd() * list.length)];

/* kind: name, like, after, moons, race, jump. item: what is written down. line: what is said. right: the answer. choices: three, the right one among them. */
const MAKE = {
  1: (rnd) => { const right = one(IDS, rnd); return { kind: "name", item: right, line: `Find ${NAME[right]}!`, right, others: some(IDS.filter((x) => x !== right), 2, rnd) }; },
  2: (rnd) => { const item = one(Object.keys(LIKE), rnd), [right, others, line] = LIKE[item]; return { kind: "like", item, line, right, others: some(others.split(" "), 2, rnd) }; },
  3: (rnd) => {
    if (rnd() < 0.25) { const n = one([1, 2], rnd), [right, others] = MOONS[n]; return { kind: "moons", item: "moons-" + n, line: n === 1 ? "Which one has one moon?" : "Which one has two moons?", n, right, others: some(others.split(" "), 2, rnd) }; }
    // Beside the next one lie only planets that are nearer the Sun than the one asked about: so only one comes after it.
    const i = 2 + Math.floor(rnd() * (IDS.length - 3)), x = IDS[i];
    return { kind: "after", item: "after-" + x, line: `Who comes after ${NAME[x]}?`, x, right: IDS[i + 1], others: some(IDS.slice(0, i), 2, rnd) };
  },
  4: (rnd) => {
    if (rnd() < 0.35) { const way = one(["high", "low"], rnd), [right, line] = JUMPS[way]; return { kind: "jump", item: "jump-" + way, line, right, others: ["earth", "moon", "mars"].filter((x) => x !== right) }; }
    const three = some(IDS, 3, rnd).sort((a, b) => IDS.indexOf(a) - IDS.indexOf(b)); // The nearest to the Sun is round it first.
    return { kind: "race", item: "race-" + three[0], line: "Who goes round first?", right: three[0], others: three.slice(1) };
  },
};
/** The next question of this level; not the one just asked. */
export function question(level, rnd = Math.random, last = "") {
  const make = MAKE[Math.min(4, Math.max(1, level))];
  let q = make(rnd); for (let i = 0; i < 6 && q.item === last; i++) q = make(rnd);
  const { others, ...out } = q;
  return { ...out, level, choices: shuffled([q.right, ...others], rnd) };
}

/** What each star leaves for good, one after the other. on: where it is seen; what: flag, satellite or footprints. */
export const GIFTS = [
  ["moon", "flag"], ["earth", "satellite"], ["moon", "steps"], ["mars", "flag"], ["mars", "satellite"], ["mars", "steps"],
  ["saturn", "satellite"], ["jupiter", "satellite"], ["venus", "satellite"], ["mercury", "satellite"], ["uranus", "satellite"], ["neptune", "satellite"],
].map(([on, what]) => ({ on, what, id: what + "-" + on }));
