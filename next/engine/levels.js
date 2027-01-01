/* The levels of the whole app, one ladder for each skill, the same in every game. A grown-up sees `name` and `like`, and can move him up or down; he never sees a level.
   Reading and spelling follow docs/reading-path.md, numbers follow what he can already do with things in his hands. A ladder counts only while a finished game trains it (games.js). */
import { DONE } from "../games.js";
export const SKILLS = {
  sound: { name: "Letter sounds", what: "Hears a sound, finds its letter", levels: [
    { name: "s a t p i n", like: "“sss” … s", letters: "s a t p i n" },
    { name: "m d g o c k", like: "“mmm” … m", letters: "m d g o c k" },
    { name: "e u r h b f l", like: "“fff” … f", letters: "e u r h b f l" },
    { name: "j v w x y z", like: "“vvv” … v", letters: "j v w x y z" },
    { name: "Two letters, one sound", like: "“shh” … sh", letters: "sh ch th" },
  ] },
  read: { name: "Reading words", what: "Reads a printed word alone, then sees what it does", levels: [
    { name: "Short words that look different", like: "leg, fan, box", size: 3, near: 0, of: 3 },
    { name: "Words that start the same", like: "bag, bed, bug", size: 3, start: 1, of: 3 },
    { name: "Words that differ in one letter", like: "fan, van, fin", size: 3, near: 1, of: 3 },
    { name: "Four and five sounds", like: "hand, step, truck", size: 4, near: 0, of: 3 },
    { name: "Two letters, one sound", like: "ship, ring, chain", size: 4, pairs: true, near: 0, of: 3 },
    { name: "Two words together", like: "big rig, red van", words: 2, of: 3 },
    { name: "A whole line", like: "The van is in the mud.", words: 6, of: 3 },
  ] },
  spell: { name: "Spelling words", what: "Hears a word, puts in its letters", levels: [
    { name: "The first sound", like: "_ig: r", gaps: 1, extra: 2, size: 3 },
    { name: "Three letters, in order", like: "rig: g r i", gaps: 3, extra: 0, size: 3 },
    { name: "Three letters and one too many", like: "jet: t e j a", gaps: 3, extra: 1, size: 3 },
    { name: "Four and five sounds", like: "truck, crane", gaps: 5, extra: 1, size: 4 },
    { name: "Two letters, one sound", like: "ship: sh i p", gaps: 5, extra: 2, size: 4, pairs: true },
    { name: "Long words", like: "rocket, dragon", gaps: 7, extra: 2, size: 6 },
  ] },
  count: { name: "Numbers and math", what: "Brings as many as the number says, adds and takes away", levels: [
    { name: "Up to 5", like: "Bring 4 wheels", top: 5, do: "bring" },
    { name: "How many more, up to 5", like: "Needs 4, has 1", top: 5, do: "more" },
    { name: "Up to 10", like: "Bring 8 bolts", top: 10, do: "bring" },
    { name: "How many more, up to 10", like: "Needs 9, has 6", top: 10, do: "more" },
    { name: "Take away, up to 10", like: "Has 8, needs 5", top: 10, do: "less" },
    { name: "Ten and some more", like: "14 is ten and 4", top: 20, do: "tens" },
    { name: "Tens and ones", like: "36 is 3 tens and 6", top: 99, do: "tens" },
    { name: "Add and take away, up to 20", like: "8 and 7", top: 20, do: "sums" },
    { name: "Hundreds and thousands", like: "1,230", top: 9999, do: "tens" },
  ] },
  ear: { name: "Listening for sounds", what: "Same first sound, rhymes: the ear before the eye", levels: [
    { name: "Same first sound", like: "sun, sock", do: "first" },
    { name: "Rhymes", like: "cat, hat", do: "rhyme" },
    { name: "Last sound", like: "bus, dress", do: "last" },
    { name: "Rhymes that are hard to tell apart", like: "sun goes with bun, not with bug", do: "rhyme" },
  ] },
  know: { name: "Knowing the world", what: "Planets, the Earth, his body, what rolls: finds what he hears about", levels: [
    { name: "Finds it by its name", like: "Find Mars!", do: "name" },
    { name: "Finds it by what it is like", like: "Which one has rings?", do: "like" },
    { name: "What it does, and what comes next", like: "What pumps the blood?", do: "does" },
    { name: "Says before what will happen", like: "Which ball comes first?", do: "guess" },
  ] },
};
export const names = Object.keys(SKILLS).filter((s) => Object.values(DONE).some((g) => g.skills.includes(s))), top = (skill) => SKILLS[skill].levels.length;
/** What a level asks for, with its number, starting at 1. */
export const rules = (skill, n) => { const l = SKILLS[skill].levels, i = Math.min(l.length, Math.max(1, Math.round(n) || 1)); return { ...l[i - 1], level: i }; };
