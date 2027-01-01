/* What belongs together for the ear, before any letter: the same first sound (sun, sock), a rhyme (cat, hat), the same last sound (bus, dress). Only words that have a true thing, because he hears and sees them, he does not read them.
   askEar(rules, { keep, skip, of })  gives { do, with: "cat", right: "hat", all: ["hat", "dog", "pen"] }: exactly one of all goes with it, and the others are far from it at first, nearer when he knows more.
   For each level only its own rule leads him: for the first sound no wrong one rhymes with the passenger; for the last sound the right one does not rhyme and no wrong one ends alike.
   OPENING.lines[do]   how the question begins, said before the passenger's name.
   fits(do, a, b)   do these two belong together?   groups(do)   every sound that has at least two things: { at: ["cat", "hat"], … } */
import { THINGS, sounds } from "./words.js";

const VOWEL = /[aeiou]/, SAME = { k: "c", ck: "c", ll: "l", ss: "s", ff: "f", zz: "z" }, one = (s) => SAME[s] || s;
export const EAR = [...new Set([...THINGS[3], ...THINGS[4], ...THINGS.pairs])];
export const part = {
  first: (w) => w.match(/^[dt]r/)?.[0] || one(sounds(w)[0]), // drum goes with dress, not with dog.
  last: (w) => one(sounds(w).at(-1)),
  rhyme: (w) => { const s = sounds(w), i = s.findIndex((x) => VOWEL.test(x)); return s.slice(i).map(one).join(""); },
};
export const OPENING = { lines: { first: "Which one starts like", rhyme: "Which one rhymes with", last: "Which one ends like" } };
const kind = (d) => (part[d] ? d : "rhyme"), tail = (w) => (part.last(w) === "x" ? "s" : part.last(w)); // "box" ends in a hiss too.
export const fits = (d, a, b) => a !== b && part[kind(d)](a) === part[kind(d)](b);
export function groups(d) { const out = {}; for (const w of EAR) (out[part[kind(d)](w)] ||= []).push(w); return Object.fromEntries(Object.entries(out).filter(([, l]) => l.length > 1)); }
const mix = (list, r) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// How alike two things sound: at first what stands beside the right one shares nothing with it.
const alike = (a, b) => ["first", "last", "rhyme"].filter((d) => part[d](a) === part[d](b)).length + (sounds(a).find((x) => VOWEL.test(x)) === sounds(b).find((x) => VOWEL.test(x)) ? 0.5 : 0);
export function askEar(rules, { keep, skip = [], of = 3, random = Math.random } = {}) {
  const d = kind(rules.do), all = groups(d), pairs = Object.values(all).flatMap((l) => l.flatMap((a) => l.filter((b) => b !== a && !(d === "last" && fits("rhyme", a, b))).map((b) => [a, b]))), free = pairs.filter(([a, b]) => !skip.includes(a) && !skip.includes(b)), list = mix(free.length ? free : pairs, random);
  const due = keep ? keep.due("ear") : [], [a, b] = list.find(([a, b]) => due.includes(d + " " + a + " " + b)) || list.find(([a, b]) => !keep || keep.knows("ear", d + " " + a + " " + b) === "new") || list[0];
  const others = mix(EAR.filter((w) => w !== a && w !== b && !fits(d, w, a) && !(d === "first" && fits("rhyme", w, a)) && !(d === "last" && tail(w) === tail(a))), random), far = rules.level > 2 || (keep?.data.run?.ear || 0) > 1 ? -1 : 1; // After two in a row: things that sound more like it.
  others.sort((x, y) => far * (Math.max(alike(x, a), alike(x, b)) - Math.max(alike(y, a), alike(y, b))));
  const wrong = []; for (const w of others) if (wrong.length < of - 1 && !wrong.some((x) => alike(x, w) > 1)) wrong.push(w);
  return { do: d, with: a, right: b, all: mix([b, ...wrong], random), item: d + " " + a + " " + b };
}
