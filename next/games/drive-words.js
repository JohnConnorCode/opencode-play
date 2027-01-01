/* What the board asks for while he drives, by his level. Rules only, nothing of the screen.
   1 to 4: one word. 5: words of four and five sounds, and with sh, ch, th, ck, ng. 6 and 7: two words, "big cat", and the two wrong things share one word with it
   each (a wet cat, a big dog), so both words have to be read. Never a word on a stand that already rides on the truck. */
import { THINGS, ask, pool } from "../engine/words.js";
import { PAIRS, mix } from "./theatre-lines.js";

/** What stands about in that place anyway, and so is never asked for there. */
export const NOT_HERE = { beach: ["crab", "sun", "sub", "shell", "hut", "ship", "fish"], ice: ["sun", "fish", "sub", "chick"], jungle: ["drum", "log", "sun", "sub", "nest", "plant", "stick"], moon: ["sun", "tent", "flag", "rocket"] };

/** rules: keep.rules("read"). had: what he was asked lately. on: the words of what rides on the truck. Gives { right, all, things: { item: { item, word, adj, line } } }. */
export function question(rules, { place, had = [], on = [], keep, random = Math.random } = {}) {
  const free = (w) => !NOT_HERE[place]?.includes(w) && !on.includes(w);
  if (rules.level < 6) {
    const only = (rules.level === 5 ? [...THINGS[4], ...THINGS.pairs] : pool(THINGS, rules)).filter(free), q = ask(rules, { only, skip: had, keep, random });
    return { right: q.right, all: q.all, things: Object.fromEntries(q.all.map((w) => [w, { item: w, word: w, line: w }])) };
  }
  const list = PAIRS.filter((p) => free(p.word)), same = (r) => list.filter((p) => p.word === r.word && p.adj !== r.adj), kind = (r) => list.filter((p) => p.adj === r.adj && p.word !== r.word), can = list.filter((p) => same(p).length && kind(p).length);
  const fresh = can.filter((p) => !had.includes(p.item)), from = fresh.length ? fresh : can, due = keep ? from.filter((p) => keep.due("read").includes(p.item)) : [], r = mix(due.length ? due : from, random)[0];
  const all = mix([r, mix(same(r), random)[0], mix(kind(r), random)[0]], random);
  return { right: r.item, all: all.map((p) => p.item), things: Object.fromEntries(all.map((p) => [p.item, { item: p.item, word: p.word, adj: p.adj, line: p.line }])) };
}
