/* What the little theatre's cards say, and who stands ready for each. Rules only, nothing of the screen.
   Levels 1 to 5: one word. Level 6: two words. Level 7: a whole line, an actor and a place.
   Guessing and looking give nothing away: at every level each thing that stands there is the right one equally often. */
import { ask } from "../engine/words.js";

// Things that would be right too, or look like it: a spider and an ant are bugs, a pot has a lid.
export const NOT = { bug: ["web", "ant", "net"], ant: ["bug", "web"], web: ["bug", "ant", "net"], net: ["bug", "web"], lid: ["pot", "pan", "can"], pot: ["lid", "pan", "cup"], pan: ["pot", "lid"], can: ["lid", "cup"], cup: ["jug", "can", "pot"], jug: ["cup"], fin: ["fish"], fish: ["fin"], box: ["chest", "gift"], chest: ["box", "gift"], gift: ["box", "chest"] };

// Four cards belong together: two describing words and two things, every pairing. Three of the four stand ready.
export const PAIRS = [
  { line: "Big cat!" }, { line: "Wet cat!" }, { line: "Big dog!" }, { line: "Wet dog!" },
  { line: "Big pan!" }, { line: "Hot pan!" }, { line: "Big pot!" }, { line: "Hot pot!" },
  { line: "Red bus!" }, { line: "Big bus!" }, { line: "Red van!" }, { line: "Big van!" },
  { line: "Sad pig!" }, { line: "Fat pig!" }, { line: "Sad hen!" }, { line: "Fat hen!" },
  { line: "Mad bug!" }, { line: "Big bug!" }, { line: "Mad ant!" }, { line: "Big ant!" },
  { line: "Wet fox!" }, { line: "Big fox!" }, { line: "Wet duck!" }, { line: "Big duck!" },
  { line: "Red hat!" }, { line: "Wet hat!" }, { line: "Red jet!" }, { line: "Wet jet!" },
  { line: "Big sun!" }, { line: "Hot sun!" }, { line: "Big cup!" }, { line: "Hot cup!" },
  { line: "Six pins!" }, { line: "Ten pins!" }, { line: "Six pens!" }, { line: "Ten pens!" },
  { line: "Big box!" }, { line: "Wet box!" }, { line: "Big bag!" }, { line: "Wet bag!" },
].map((p, i) => { const [adj, word] = p.line.toLowerCase().slice(0, -1).split(" "); return { ...p, adj, word, grid: i >> 2, item: adj + " " + word }; });

// Every actor in three lines, every place in three lines.
export const LINES = [
  { line: "The cat is in the box." }, { line: "A cat sat on the bed." }, { line: "The cat got in the tub." },
  { line: "The dog is on the bed." }, { line: "A dog got in the van." }, { line: "The dog sat on the bus." },
  { line: "The pig is in the van." }, { line: "A pig sat in the tub." }, { line: "The pig got in the net." },
  { line: "The hen is in the tub." }, { line: "A hen got on the bus." }, { line: "The hen sat in the pan." },
  { line: "The bug is on the bus." }, { line: "A bug got in the net." }, { line: "The bug sat on the web." },
  { line: "The fox is in the net." }, { line: "A fox sat in the pan." }, { line: "The fox got in the box." },
  { line: "The duck is in the pan." }, { line: "A duck sat on the web." }, { line: "The duck got on the bed." },
  { line: "The ant is on the web." }, { line: "The ant sat in the box." }, { line: "The ant got in the van." },
].map((l) => { const w = l.line.slice(0, -1).toLowerCase().split(" "), who = w[1], at = w.at(-1); return { ...l, who, at, item: who + " " + at }; });
const ACTORS = [...new Set(LINES.map((l) => l.who))], PLACES = [...new Set(LINES.map((l) => l.at))];

export const mix = (list, random = Math.random) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// The line in two rows of about the same length.
const rows = (line) => { const w = line.split(" "), k = w.map((_, i) => i).slice(1).reduce((a, b) => { const long = (i) => Math.max(w.slice(0, i).join(" ").length, w.slice(i).join(" ").length); return long(b) < long(a) ? b : a; }, 1); return [w.slice(0, k).join(" "), w.slice(k).join(" ")]; };

/** rules: keep.rules("read"). skip: what he just had. Gives { kind 1 | 2 | 3, item, line, rows, things: [{ word, adj, name }], right, places: [word], at }. name: what a thing is called aloud. */
export function question(rules, { keep, skip = [], random = Math.random } = {}) {
  const any = (l) => l[Math.floor(random() * l.length)];
  const next = (list) => { const left = list.filter((x) => !skip.includes(x.item)), due = keep?.due("read") || [], back = left.filter((x) => due.includes(x.item)); return any(back.length && random() < 0.6 ? back : left.length ? left : list); };
  if (rules.level < 6) {
    const q = ask(rules, { not: NOT, skip, keep, random }), all = mix(q.all, random);
    return { kind: 1, item: q.right, line: q.right, rows: [q.right], things: all.map((word) => ({ word, name: word })), right: all.indexOf(q.right) };
  }
  if (rules.level === 6) {
    const r = next(PAIRS), others = mix(PAIRS.filter((p) => p.grid === r.grid && p !== r), random).slice(0, 2), all = mix([r, ...others], random);
    return { kind: 2, item: r.item, line: r.line, rows: [r.item], things: all.map((p) => ({ word: p.word, adj: p.adj, name: p.line })), right: all.indexOf(r) };
  }
  const r = next(LINES), all = mix([r.who, ...mix(ACTORS.filter((a) => a !== r.who), random).slice(0, 2)], random), places = mix([r.at, any(PLACES.filter((p) => p !== r.at))], random);
  return { kind: 3, item: r.item, line: r.line, rows: rows(r.line), things: all.map((word) => ({ word, name: word })), right: all.indexOf(r.who), places, at: places.indexOf(r.at) };
}
