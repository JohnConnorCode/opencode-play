/* The road, rules only: what stands in the way, which word helps, and which three plates lie there.
   Levels 1 to 5: one word. Level 6: two words, and both count ("six hops", "red van"). Level 7: a whole line ("Hop on the log.").
   Every time there are three plates, and each of them is the right one equally often. */
import { ACTS, ask, pool } from "../engine/words.js";

export const LAND = ["village", "wood", "river", "mountains", "night"];
/** The countries in the order of this level: every level sets out from somewhere else, with other things in the road. */
export const order = (level = 1) => { const k = [0, 1, 2, 3, 4, 0, 1][level - 1] || 0; return [...LAND.slice(k), ...LAND.slice(0, k)]; };
/* For each word: what stands in the road and in which countries. */
const way = (thing, lands) => ({ thing, lands: lands.split(" ") });
export const WAY = {
  hop: way("log", "wood village"), dig: way("mud", "mountains wood"), nap: way("branch", "night wood"), tip: way("barrow", "village night"),
  run: way("gate", "mountains village"), zip: way("river", "river"), jump: way("gap", "river mountains"), spin: way("turnstile", "wood night"),
  stop: way("ducks", "village night"), clap: way("bear", "wood night"), kick: way("ball", "village mountains"), rock: way("cradle", "village wood night"),
};

/* Why a wrong plate is wrong: what each word needs, and at each place the words the picture clearly rules out. Only those ever lie beside the right one.
   Whatever one could argue for is in neither: to kick a log out of the way, to run past a bear, to nap in the cradle. */
export const NEEDS = {
  hop: "something lying low to get over", dig: "a heap to dig in", nap: "him yawning and ready to sleep", tip: "a full load to tip out", run: "something that leaves or shuts",
  zip: "a rope to hang from", jump: "a hole to get over", spin: "a turnstile", stop: "somebody crossing", clap: "somebody to clap for", kick: "a ball or a can", rock: "a cradle", nod: "somebody asking him",
};
const out = (words) => words.split(" ");
export const OUT = {
  log: out("dig nap zip spin rock stop tip nod"), mud: out("nap zip spin rock stop clap nod"), branch: out("dig zip spin tip clap stop run nod"),
  barrow: out("nap zip spin stop clap run nod"), gate: out("nap dig zip rock tip clap spin nod"), river: out("dig nap spin clap stop tip rock kick nod"),
  gap: out("nap spin clap rock tip kick nod"), turnstile: out("dig nap zip stop clap nod"), ducks: out("dig nap spin rock tip nod"),
  bear: out("dig spin zip rock nap nod"), ball: out("dig nap zip clap rock nod"), cradle: out("dig zip spin clap stop nod"),
  bed: out("dig hop run"), can: out("nap"), bus: out("nap dig"),
};

// Level 6: one huge one or six small ones (how big his word is, and how often), and every other time somebody's wish.
const COUNT = ["hop", "dig", "kick"];
export const PAIRS = {
  "big hop": { line: "Big hop!" }, "six hops": { line: "Six hops!" },
  "big dig": { line: "Big dig!" }, "six digs": { line: "Six digs!" },
  "big kick": { line: "Big kick!" }, "six kicks": { line: "Six kicks!" },
  "big nap": { line: "Big nap!" }, "six naps": { line: "Six naps!" },
  "red van": { line: "Red van!" }, "wet van": { line: "Wet van!" },
  "red bus": { line: "Red bus!" }, "wet bus": { line: "Wet bus!" },
  "red cup": { line: "Red cup!" }, "wet cup": { line: "Wet cup!" },
  "red bag": { line: "Red bag!" }, "wet bag": { line: "Wet bag!" },
};
export const WISH = { adj: ["red", "wet"], noun: ["van", "bus", "cup", "bag"] };
// Level 7: what the picture asks for, and two lines beside it: each names a thing that is not there, or does what the picture rules out.
export const LINES = {
  log: { line: "Hop on the log.", act: "hop", near: [{ line: "Nap on the log." }, { line: "Hop on the bed." }], lands: ["wood", "village"] },
  mud: { line: "Dig in the mud.", act: "dig", near: [{ line: "Nap in the mud." }, { line: "Dig in the bed." }], lands: ["mountains", "wood"] },
  bed: { line: "Nap on the bed.", act: "nap", near: [{ line: "Nap on the bus." }, { line: "Dig in the bed." }], lands: ["night", "wood"] },
  can: { line: "Kick the can.", act: "kick", near: [{ line: "Kick the bus." }, { line: "Nap on the can." }], lands: ["village", "mountains"] },
  bus: { line: "Run to the bus.", act: "run", near: [{ line: "Nap on the bus." }, { line: "Run to the bed." }], lands: ["village", "river", "mountains", "night"] },
};
// The words of those lines that are said one by one (for the recorder; the others are in engine/words.js).
export const SMALL = [{ line: "on" }, { line: "in" }, { line: "to" }, { line: "the" }, { line: "mud" }];
/** What is said once he has done it: the whole word, or the whole two words or line. */
export const phrase = (word) => PAIRS[word]?.line || word;

const any = (list, random) => list[Math.floor(random() * list.length)];
export const mix = (list, random = Math.random) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// What he had a moment ago does not come again at once; what he once missed comes back.
function pick(list, key, { keep, had = [], random }) {
  const fresh = list.filter((x) => !had.slice(-3).includes(key(x))), from = fresh.length ? fresh : list, due = keep?.due("read") || [], back = from.filter((x) => due.includes(key(x)));
  return any(back.length && random() < 0.6 ? back : from, random);
}

/** The act words of this level, the easier ones too, for one country. */
const acts = (rules) => (rules.pairs ? [...ACTS.pairs, ...ACTS[4], ...ACTS[3]] : rules.size === 4 ? [...ACTS[4], ...ACTS[3]] : ACTS[3]);
const many = (adj, act) => adj + " " + (adj === "six" ? act + "s" : act);

/** What comes next, in this country. rules: keep.rules("read"). n: how many stops there have been.
    Gives { kind: "act" | "big" | "six" | "thing" | "line", word (what he has to find), act (what the robot does), thing, plates: three, land }. */
export function deal(rules, { land, n = 0, keep, had = [], random = Math.random } = {}) {
  if (rules.level >= 7) {
    const here = Object.keys(LINES).filter((k) => LINES[k].lands.includes(land)), name = pick(here, (k) => LINES[k].line, { keep, had, random }), l = LINES[name];
    return { kind: "line", word: l.line, act: l.act, thing: name, land, plates: mix([l.line, ...l.near.map((x) => x.line)], random) };
  }
  if (rules.level === 6) {
    const here = COUNT.filter((a) => WAY[a].lands.includes(land));
    if (here.length && n % 2 === 0) {
      // One wrong plate shares the first word (something else that the picture rules out), one the second (six of them, or one huge one, is not what is there).
      const word = pick(here.flatMap((a) => [many("big", a), many("six", a)]), (x) => x, { keep, had, random }), [adj, second] = word.split(" "), act = adj === "six" ? second.slice(0, -1) : second;
      const plates = mix([word, many(adj, any(["hop", "dig", "kick", "nap"].filter((a) => a !== act && OUT[WAY[act].thing].includes(a)), random)), many(adj === "big" ? "six" : "big", act)], random);
      return { kind: adj, word, act, thing: WAY[act].thing, land, plates };
    }
    const nouns = mix(WISH.noun, random).slice(0, 2), all = nouns.flatMap((noun) => WISH.adj.map((adj) => adj + " " + noun)), word = pick(all, (x) => x, { keep, had, random });
    const [adj, noun] = word.split(" "), plates = mix([word, (adj === "red" ? "wet " : "red ") + noun, adj + " " + nouns.find((x) => x !== noun)], random);
    return { kind: "thing", word, act: "wave", thing: "wish", land, plates };
  }
  const can = acts(rules), here = can.filter((w) => w !== "nod" && WAY[w]?.lands.includes(land)), own = here.filter((w) => pool(ACTS, rules).includes(w));
  // Mostly a word of his own level; an easier one comes back now and then. Never the same twice running.
  const other = (l) => l.filter((w) => w !== had.at(-1)), mine = other(own), list = mine.length && random() < 0.75 ? mine : other(here).length ? other(here) : here;
  const right = pick(list, (w) => w, { keep, had, random }), fine = can.filter((w) => w !== right && OUT[WAY[right].thing].includes(w));
  const three = ask(rules, { only: [right, ...fine], may: [right], keep: null, random }).all;
  while (three.length < 3) three.splice(Math.floor(random() * 3), 0, any(fine.filter((w) => !three.includes(w)), random)); // Few words start the same: any other one stands there then.
  return { kind: "act", word: right, act: right, thing: WAY[right].thing, land, plates: three };
}

const stem = (w) => w.replace(/s$/, "");
/** Why this plate is not the answer to q: a sentence, or nothing if it could be. */
export function why(q, card) {
  if (card === q.word) return null;
  const words = card.replace(".", "").split(" "), mine = q.word.replace(".", "").split(" "), ruled = (act) => (OUT[q.thing].includes(act) ? `"${act}" needs ${NEEDS[act]}: here is only the ${q.thing}` : null);
  if (q.kind === "act") return ruled(card);
  if (q.kind === "line") return words.at(-1) !== mine.at(-1) ? `there is no ${words.at(-1)} here` : ruled(words[0].toLowerCase());
  if (q.kind === "thing") return words[0] !== mine[0] ? `the one it thinks of is ${mine[0]}, not ${words[0]}` : words[1] !== mine[1] ? `it thinks of a ${mine[1]}, not a ${words[1]}` : null;
  if (words[0] !== q.kind) return q.kind === "six" ? "there are six small ones in a row, not one huge one" : "there is one huge one, not six";
  return ruled(stem(words[1]));
}
