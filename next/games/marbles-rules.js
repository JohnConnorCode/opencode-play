/* The marble run, without a screen: which thing rolls down, which letters stand on the pipes, and which one is right.
   The recorder reads the words that are only here for the first sound: say("igloo", "apple", "goat", "octopus", "otter", "key", "kite", "egg", "elephant", "umbrella", "rocket", "watch", "yoyo", "zebra", "zip", "chair", "thumb") */
import { SKILLS } from "../engine/levels.js";
import { begins } from "../engine/words.js";

const split = (letters) => letters.split(" ").filter((x) => x !== "x"); // Nothing begins with x.
// Letters that are easily taken for each other: by eye, or by ear.
export const LOOKS = ["bdp", "nmhur", "iljt", "oea", "vwy", "sz", "ft"], NEAR = ["bdp", "mn", "eia", "fv", "gk", "td"];
const together = (groups, a, b) => a.length === 1 && b.length === 1 && groups.some((g) => g.includes(a) && g.includes(b));
export const apart = (a, b) => !together(LOOKS, a, b) && !together(NEAR, a, b);
/** c and k say the same: never both, or two pipes would be right. */
export const clash = (a, b) => a === b || (a + b === "ck") || (a + b === "kc");
export const poolOf = (rules) => (rules.level >= 5 ? [...split(rules.letters), "s", "t", "c"] : split(rules.letters));
const shuffle = (list, r) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const one = (list, r) => list[Math.floor(r() * list.length)];

/** rules: keep.rules("sound"). due: what should come back today. had: letters and words just used.
    Gives { letter, word, letters: what stands on the pipes, peeps: { letter: a thing that begins with it } }. */
export function ask(rules, { due = [], had = [], random = Math.random } = {}) {
  const level = rules.level, pool = poolOf(rules), earlier = level >= 5 ? pool : [...new Set(SKILLS.sound.levels.slice(0, level).flatMap((l) => split(l.letters)))];
  const letters = had.filter((x) => x.length < 3 && pool.includes(x)), fresh = pool.filter((x) => !letters.slice(-2).includes(x)), waiting = due.filter((x) => fresh.includes(x));
  const letter = waiting.length && random() < 0.75 ? waiting[0] : one(fresh.length ? fresh : pool, random);
  const things = begins(letter), rest = things.filter((x) => !had.includes(x)), word = one(rest.length ? rest : things, random);
  const want = level >= 4 ? 4 : 3, others = [], take = (list, ok = () => true) => { for (const x of shuffle(list, random)) if (others.length < want - 1 && !clash(x, letter) && !others.some((y) => clash(x, y)) && ok(x)) others.push(x); };
  if (level === 1) take(pool, (x) => [letter, ...others].every((y) => apart(x, y)));
  else if (level < 5) { take(earlier.filter((x) => together(NEAR, x, letter))); others.splice(1); take(pool, (x) => apart(x, letter)); }
  else if (letter.length === 2) take(["s", "t", "c"].filter((x) => x !== letter[0] || random() < 0.6).concat(pool.filter((x) => x.length === 2))); // The single letter it begins with may stand beside it.
  take(pool); take(earlier);
  return { letter, word, letters: shuffle([letter, ...others], random), peeps: Object.fromEntries(others.map((x) => [x, one(begins(x), random)])) };
}
