/* The tall house, without a screen: which names are on the doors, who waits on the path, how each next house looks.
   What a house looks like comes from its number alone and who moves in from the throw of the dice alone, so no colour, roof or floor ever tells where anybody lives. */
import { THINGS, ask, near, sounds } from "../engine/words.js";
import { NOT, PAIRS } from "./theatre-lines.js";

export const THREE = 3, SCENES = 7;
// Four floors, three who wait: the fourth floor stays shut to the end, so the third guest is still a choice.
export const DOORS = 4;
/** Things whose pictures could be taken for each other never live in the same house. */
export const alike = (a, b) => !!(NOT[a]?.includes(b) || NOT[b]?.includes(a));
/** Level 4 takes the longer words first, level 5 and up those with sh, ch, ck and ng. */
export const poolFor = (level) => (level < 4 ? THINGS[3] : level === 4 ? [...THINGS[4], ...THINGS.pairs] : [...THINGS.pairs, ...THINGS[4]]);
export const mix = (list, random = Math.random) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** Two words that nobody could take for each other: another first letter, and no sound in the same place. */
export const apart = (a, b) => a[0] !== b[0] && !sounds(a).some((c, i) => sounds(b)[i] === c);

/** One house: doors = the names from the bottom floor up, things = the three who wait, as they stand on the path. */
export function house(rules, { keep, skip = [], random = Math.random } = {}) {
  if (rules.level > 5) return two({ keep, skip, random });
  const kind = rules.level, n = DOORS, pool = poolFor(rules.level), due = keep ? keep.due("read").filter((w) => pool.includes(w)) : [];
  const rank = (w) => (due.includes(w) ? 0 : keep?.knows("read", w) === "new" ? 1 : 2);
  const fits = [(w, set) => set.every((x) => apart(w, x)), (w, set) => w[0] === set[0][0], (w, set) => set.some((x) => near(w, x))][kind - 1] || (() => true);
  const failed = [...skip];
  let set = [];
  for (let go = 0; go < 60 && set.length < n; go++) {
    const { right } = ask({ ...rules, of: n }, { only: pool, keep, skip: failed, random });
    set = [right];
    while (set.length < n) {
      // What differs in one letter from most of the others comes first at level 3; what he had a moment ago comes last.
      const score = (w) => (kind === 3 ? -10 * set.filter((x) => near(w, x)).length : 0) + (skip.includes(w) && !due.includes(w) ? 4 : 0) + (kind === 4 && !THINGS[4].includes(w) ? 1 : 0) + (kind === 5 && !THINGS.pairs.includes(w) ? 3 : 0) + rank(w) / 4;
      const can = mix(pool.filter((w) => !set.includes(w) && fits(w, set) && !set.some((x) => alike(w, x))), random).sort((a, b) => score(a) - score(b));
      if (!can.length) break;
      set.push(can[0]);
    }
    failed.push(right);
  }
  const movers = mix(set, random).sort((a, b) => rank(a) - rank(b)).slice(0, THREE);
  return { doors: mix(set, random), things: mix(movers, random) };
}

/* Levels 6 and 7: names of two words. The four doors are four that belong together (big cat, wet cat, big dog, wet dog), so he has to read both words. */
function two({ keep, skip, random }) {
  const due = keep ? keep.due("read") : [], rank = (w) => (due.includes(w) ? 0 : keep?.knows("read", w) === "new" ? 1 : 2);
  const back = PAIRS.filter((p) => due.includes(p.item)), fresh = PAIRS.filter((p) => !skip.includes(p.item)), from = back.length ? back : fresh;
  const { grid } = from[Math.floor(random() * from.length)], doors = PAIRS.filter((p) => p.grid === grid).map((p) => p.item);
  return { doors: mix(doors, random), things: mix(mix(doors, random).sort((a, b) => rank(a) - rank(b)).slice(0, THREE), random) };
}

/** The half-filled house he left, or null if it does not fit. home: [name, room] for each who moved in. */
export function kept(was, level) {
  const { doors, things, home } = was || {}, known = level > 5 ? PAIRS.map((p) => p.item) : poolFor(level);
  const set = (list, n) => Array.isArray(list) && list.length === n && new Set(list).size === n;
  return was?.level === level && set(doors, DOORS) && doors.every((w) => known.includes(w)) && set(things, THREE) && things.every((w) => doors.includes(w)) &&
    home?.length < THREE && set(home.map?.((x) => x?.[0]), home.length) && home.every(([name, room]) => things.includes(name) && room >= 0 && room < SCENES && Number.isInteger(room)) ? was : null;
}

/** The next house is another one: its roof, the colour of its walls, the order of the floors' colours. */
export const visit = (nth) => ({ roof: nth % 5, frame: nth % 4, shift: (nth * 2) % 5 });
