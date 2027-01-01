/* Screenless rules, used by ship-rules.js too. round: { word, parts, trays: [block|null], blocks: [{ id, text, fixed }] } */
import { THINGS, ask, sounds } from "../engine/words.js";

export const JOB = 3; // Three words make a star.
const LETTERS = "s a t p i n m d g o c k e u r h b f l j v w".split(" "), PAIRS = "sh ch th ck ng".split(" ");
const ALIKE = ["b d p q g", "m n h r u ng", "i j l t f", "a o e c u i", "v w u y f th", "c k g ck", "p b", "t d th", "s z sh ch"].map((x) => x.split(" "));
export const alike = (a, b) => a === b || ALIKE.some((g) => g.includes(a) && g.includes(b));

const mix = (list, random) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

export function pickWord(rules, { keep, used = [], missing = [], long = [], random = Math.random } = {}) {
  const some = (list) => list.filter((w) => !missing.includes(w));
  let list = some(rules.pairs ? THINGS.pairs : rules.size >= 6 ? (long.length ? long : THINGS[4]) : THINGS[rules.size] || THINGS[3]);
  if (!list.length) list = some(THINGS[3]);
  const fresh = list.filter((w) => !used.includes(w)), only = fresh.length ? fresh : list.filter((w) => w !== used.at(-1));
  return ask(rules, { only: only.length ? only : list, keep, skill: "spell", random }).right;
}

/* What else a child may call each picture. No sound of these names is offered beside the right ones: with an l, the "ram" that looks like a sheep is spelled "lam". */
export const NAMES = {
  fan: "wind", van: "bus car truck", bag: "sack", box: "crate", fin: "shark fish", log: "wood stick", peg: "pin clip", cat: "kitten", dog: "pup", pig: "hog", hen: "chicken bird", bug: "ant beetle", sun: "",
  cup: "mug", pen: "pencil", map: "mat paper", top: "spin toy", net: "web", bus: "van car", jet: "plane", sub: "boat ship", bed: "cot", fox: "dog wolf", web: "net", nut: "bolt", can: "tin jam", pot: "pan",
  hat: "cap", mop: "brush", lid: "top pot pan", cog: "wheel gear", ant: "bug", jug: "cup pot mug", tub: "bath", pan: "pot lid", pin: "peg tack", leg: "foot", rat: "mouse", wig: "hair", yak: "cow ox bull",
  bat: "stick", rug: "mat map", mug: "cup", bun: "roll cake", hut: "house shed home", ram: "sheep lamb goat", tin: "can", jam: "jar pot", pup: "dog",
  frog: "toad", drum: "", lamp: "light", tent: "camp", crab: "bug", flag: "", gift: "box present", vest: "top shirt", nest: "eggs bird", hand: "arm", plug: "", belt: "strap", desk: "table", stamp: "letter", milk: "cup", plant: "pot bush",
  ship: "boat", fish: "fin", duck: "bird", sock: "shoe", ring: "lock", chick: "hen bird", king: "man", shell: "snail", shop: "house hut shed", chest: "box trunk", truck: "van lorry", clock: "watch time",
  brick: "block", bell: "", wing: "bird", bath: "tub", moth: "bug", lock: "ring", brush: "mop", dress: "frock", shed: "hut house", stick: "log twig", bench: "seat chair", dragon: "dino", rocket: "ship",
};

/** One word's blocks. Gaps count from the front; other letters stand in already. */
export function makeRound(word, rules, random = Math.random) {
  const parts = sounds(word), gaps = Math.min(rules.gaps, parts.length), letters = new Set([...word, ...parts]);
  for (const name of (NAMES[word] || "").split(" ")) for (const x of sounds(name)) letters.add(x);
  if (letters.has("c") || letters.has("k")) letters.add("c").add("k").add("ck"); // One sound.
  const free = (list) => mix(list.filter((x) => !letters.has(x)), random), needed = parts.slice(0, gaps), close = (x) => needed.some((n) => alike(x, n));
  const all = free(rules.pairs ? [...LETTERS, ...PAIRS] : LETTERS);
  // Easy levels: nothing that looks or sounds like a needed one. Later: exactly those first.
  let order = rules.level >= 4 ? [...all.filter(close), ...all.filter((x) => !close(x))] : all.filter((x) => !close(x));
  if (rules.pairs) order = [...order.filter((x) => x.length > 1).slice(0, 1), ...order.filter((x) => x.length === 1)];
  const extra = order.slice(0, rules.extra);
  let loose = mix([...needed, ...extra], random);
  for (let i = 0; i < 20 && gaps > 1 && loose.filter((x) => needed.includes(x)).join() === needed.join(); i++) loose = mix(loose, random);
  if (gaps > 1 && loose.filter((x) => needed.includes(x)).join() === needed.join()) loose.reverse();
  const blocks = [...loose, ...parts.slice(gaps)].map((text, id) => ({ id, text, fixed: id >= loose.length }));
  return { word, parts, trays: parts.map((_, i) => (i < gaps ? null : loose.length + i - gaps)), blocks };
}

export const trayOf = (round, id) => round.trays.indexOf(id);
export const fits = (round, i) => round.trays[i] !== null && round.blocks[round.trays[i]].text === round.parts[i];
export const full = (round) => round.trays.every((id) => id !== null);

/** A block let go over a wagon or elsewhere (null). Returns moves: [{ id, to }]. */
export function put(round, id, tray) {
  const from = trayOf(round, id), there = tray === null ? null : round.trays[tray];
  if (round.blocks[id].fixed || (there !== null && round.blocks[there].fixed)) return [{ id, to: from < 0 ? null : from }];
  if (from >= 0) round.trays[from] = null;
  if (tray === null) return [{ id, to: null }];
  round.trays[tray] = id;
  if (there === null || there === id) return [{ id, to: tray }];
  if (from >= 0) round.trays[from] = there;
  return [{ id, to: tray }, { id: there, to: from >= 0 ? from : null }];
}

/** The pull. null: a wagon is empty. Wrong blocks stay. */
export const read = (round) => (full(round) ? { right: round.parts.every((_, i) => fits(round, i)), heard: round.trays.map((id) => round.blocks[id].text) } : null);

export function pull(round) {
  if (!round.trays.some((id) => id !== null && !round.blocks[id].fixed)) return null;
  const lamps = round.parts.map((_, i) => fits(round, i)), heard = round.trays.map((id) => (id === null ? null : round.blocks[id].text));
  const right = lamps.every(Boolean), tipped = [];
  if (!right) lamps.forEach((lit, i) => { if (!lit && round.trays[i] !== null) { tipped.push(round.trays[i]); round.trays[i] = null; } });
  return { right, lamps, heard, tipped };
}

/** Blocks still needed, from the front: [{ tray, id }]. */
export function wanted(round) {
  const taken = new Set();
  return round.parts.flatMap((text, tray) => {
    if (fits(round, tray)) return [];
    const b = round.blocks.find((x) => !x.fixed && x.text === text && !taken.has(x.id) && !(trayOf(round, x.id) >= 0 && fits(round, trayOf(round, x.id))));
    if (!b) return [];
    taken.add(b.id);
    return [{ tray, id: b.id }];
  });
}
