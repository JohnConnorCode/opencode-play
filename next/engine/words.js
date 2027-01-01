/* The words of the new build, by how hard they are to read. A word is here only when every sound in it is the usual sound of its letters (docs/reading-path.md).
   THINGS each have a true model in things/<word>.js. ACTS are what a robot can do. LINES are made of words from here.
   ask(rules, { pool, keep }) picks what to read now and what stands beside it. */
const w = (s) => s.split(" ");
export const THINGS = {
  3: w("fan van bag box fin log peg cat dog pig hen bug sun cup pen map top net bus jet sub bed fox web nut can pot hat mop lid cog ant jug tub pan pin leg rat wig yak bat rug mug bun hut ram tin jam pup"),
  4: w("frog drum lamp tent crab flag gift vest nest hand plug belt desk stamp milk plant"), // Two sounds run together: f-r, m-p.
  pairs: w("ship fish duck sock ring chick king shell shop chest truck clock brick bell wing bath moth lock brush dress shed stick bench"), // Two letters, one sound: sh, ck, ng.
};
/** Things for the ear and the first letter only: he hears them and sees them, but some can not be read by their letters yet (key, goat). Each begins with the usual sound of its letter. */
export const BEGINS = [...Object.values(THINGS).flat().filter((x) => !/^[dt]r/.test(x)), // In drum and truck the first letter sounds like another one.
  ...w("igloo apple goat octopus otter key kite egg elephant umbrella rocket watch yoyo zebra zip chair thumb")];
/** What begins with this letter, or with sh, ch, th: begins("g") gives goat, gift. c and k sound the same: never offer both. */
export const begins = (letter) => BEGINS.filter((x) => sounds(x)[0] === letter);
const ONES = w("zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen"), TENS = w("- - twenty thirty forty fifty sixty seventy eighty ninety");
/** A number up to 9999 as the recordings that say it, one after the other: 45 is "fortyfive", 1240 is "one thousand", "two hundred", "forty". sound.say(numbers(1240)) says it. */
export const numbers = (n) => { const t = Math.floor(n / 1000), h = Math.floor(n / 100) % 10, k = n % 100; return [t && ONES[t] + " thousand", h && ONES[h] + " hundred", (k || !n) && (k < 20 ? ONES[k] : TENS[Math.floor(k / 10)] + (k % 10 ? ONES[k % 10] : ""))].filter(Boolean); };
export const WHOLE = ["the", "to", "is", "a", "of", "I", "you"]; // Not said the way they are written: they light as a whole and are said as a word, never letter by letter.
export const ACTS = { 3: w("hop nap dig tip run zip nod"), 4: w("jump spin stop clap"), pairs: w("kick rock") };
// Short words a child has heard: a letter that is offered beside the right one should not make one of these.
export const REAL = new Set(w("bad bag ban bat bed beg bet big bin bit bob bog bop box boy bud bug bun bus but cab can cap car cat cob cog cop cot cow cub cup cut dad dam day den did dig dim dip dog dot dug fan far fat fed fig fin fit fix fog fox fun fur gap gas get got gum gun gut had ham has hat hay hem hen hid him hip his hit hog hop hot hug hum hut jab jam jar jet jig job jog jug kid kit lab lad lag lap leg let lid lip lit log lot mad man map mat men met mix mom mop mud mug nap net nip nod not nut pad pan pat paw pay peg pen pet pig pin pit pop pot pup rag ram ran rap rat red rib rid rig rip rob rod rot row rub rug run sad sag sat saw sip sit six sob sub sum sun tag tan tap tar ten tin tip toe top toy tub tug van vet wag wax web wet wig win yak yam yap yes yet zap zip clip drip flip grip ship skip slip snip stop shop chop crop drop clap flap slap snap trap cramp clock flock block rock lock sock dock kick lick pick sick tick wick"));
const PAIRS = w("sh ch th ck ng ll ss ff zz");
/** The sounds of a word as he puts them together: sh-i-p. */
export function sounds(word) { const out = []; for (let i = 0; i < word.length; i += out.at(-1).length) out.push(PAIRS.includes(word.slice(i, i + 2)) ? word.slice(i, i + 2) : word[i]); return out; }
/** Two words that differ in one sound only. */
export const near = (a, b) => { const x = sounds(a), y = sounds(b); return x.length === y.length && x.filter((c, i) => c !== y[i]).length === 1; };
// Things he may well call by the same name: they never stand side by side when he has to find the one he read.
const ALIKE = ["tub bath", "cup mug", "can tin jam", "hut shed shop", "dog pup", "hen chick", "box chest gift", "pot lid pan", "van truck", "moth bug", "ram yak", "rug map", "lock ring"].map(w), twin = (a, b) => ALIKE.some((l) => l.includes(a) && l.includes(b));
const shares = (a, b) => sounds(a).some((c, i) => sounds(b)[i] === c), mix = (list, r) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
/** Everything a level may ask of a list: its own kind first, easier ones to come back to. */
export const pool = (from, rules) => (rules.pairs ? from.pairs : from[rules.size] || from[3]) || from[3];

/** rules: keep.rules("read"). from: THINGS or ACTS, only: a shorter list. may: only these can be the right one. not: { hat: ["tent"] } what must not stand beside it, because it would be right too. skip: what he just had. Gives { right, all } in no fixed order; right comes from what is due, then what is new, then the rest. */
export function ask(rules, { from = THINGS, only, may, not = {}, skip = [], keep, skill = "read", random = Math.random } = {}) {
  // Where he helps someone (may) few words fit. From level 4 on all lengths come together, for the right one and for the others, so the length says nothing. From level 6 on the others look almost like the right one.
  const every = only || (may && rules.level > 3 ? [...from[3], ...from[4], ...(rules.level > 4 ? from.pairs : [])] : pool(from, rules)), can = may ? every.filter((x) => may.includes(x)) : every, some = can.length ? can : may, list = some.filter((x) => !skip.includes(x)), due = keep ? keep.due(skill).filter((x) => list.includes(x)) : [], fresh = keep ? list.filter((x) => keep.knows(skill, x) === "new") : [];
  const tight = rules.near || rules.start || (may && rules.level > 5), of = rules.of || 3, like = rules.start ? (a, b) => a[0] === b[0] : near, beside = (r) => { const others = every.filter((x) => x !== r && !twin(x, r) && !not[r]?.includes(x)), close = others.filter((x) => like(x, r)), apart = others.filter((x) => !shares(x, r)); return tight ? [...mix(close, random), ...mix(others.filter((x) => !close.includes(x) && shares(x, r)), random)] : [...mix(apart, random), ...mix(others.filter((x) => !apart.includes(x)), random)]; };
  let order = [...due.slice(0, 1), ...mix(fresh, random), ...mix(list, random)];
  if (rules.near || rules.start) order = [...order].sort((a, b) => Math.min(1, beside(b).filter((x) => like(x, b)).length) - Math.min(1, beside(a).filter((x) => like(x, a)).length)); // Words with a true neighbour first; among them what is due, then what is new.
  const right = order[0] || some[0], wrong = [], row = beside(right), same = may && rules.level > 3 && row.find((x) => x.length === right.length); // One of the others is always just as long.
  for (const x of same ? [same, ...row.filter((y) => y !== same)] : row) if (wrong.length < of - 1 && (tight || !wrong.some((y) => near(x, y)))) wrong.push(x);
  return { right, all: mix([right, ...wrong], random) };
}
