/* What the grown-ups' page says and saves, worked out from what keep.js holds. Nothing here touches a screen.
   Every sentence is made of true numbers. Where there are too few, it says so, and says what is missing.
   report: keep.report() · data: keep.data */
import { Keep } from "../engine/keep.js";
import { SKILLS, names } from "../engine/levels.js";
import { DONE } from "../games.js";

export const WORDS = ["read", "spell", "sound"]; // The skills whose new items are words and sounds.
export const plural = (n, one, many = one + "s") => `${n} ${n === 1 ? one : many}`;
export const lower = (skill) => SKILLS[skill].name.toLowerCase();
/** A day in words; with its year when that is not this one, because 400 days are kept. */
export const date = (day, how = { day: "numeric", month: "long" }) => {
  const d = new Date(day * 864e5), old = how.month && d.getUTCFullYear() !== new Date().getFullYear();
  return d.toLocaleDateString("en", { ...how, ...(old && { year: "numeric" }), timeZone: "UTC" });
};
export const mins = (m) => (m > 0 && m < 1 ? "under 1" : String(Math.round(m)));
/** A thing as a grown-up reads it: what keep holds is "8-3" for a take-away and "cat hat" for two that belong together. */
export const shown = (skill, item) => (skill === "count" ? item.replace(/[+=]/g, " $& ").replace("-", " − ") : skill === "ear" ? item.replace(/ /g, ", ") : item);
/** [alone, helped, missed] → how many tries. */
export const sum = (v = []) => v.reduce((a, n) => a + n, 0);
const share = (v) => v[0] / sum(v);

/** What the earlier games wrote down (learn-diary: minutes and tries by day), added to what keep holds. For looking only, nothing of it is saved; missing or broken, it is left out. */
export function withDiary(data, raw) {
  let diary;
  try { diary = JSON.parse(raw).days; } catch (_) { return data; }
  if (!diary || typeof diary !== "object") return data;
  const days = { ...data.days }, three = (v) => Array.isArray(v) && v.length === 3 && v.every((n) => Number.isFinite(n) && n >= 0);
  for (const [day, x] of Object.entries(diary)) {
    if (!/^\d+$/.test(day) || !x) continue;
    const was = days[day] || {}, tries = { ...was.try };
    let n = 0;
    for (const s of ["count", "read", "spell", "sound", "letters"]) if (three(x[s]) && sum(x[s])) { tries[s] = x[s].map((k, i) => k + (tries[s]?.[i] || 0)); n += sum(x[s]); }
    days[day] = { ...was, ...((n || was.try) && { try: tries }), games: { ...was.games, earlier: [n, (Number(x.ms) > 0 ? Number(x.ms) : 0) / 60000] } };
  }
  return { ...data, days };
}

/** Every try written down for one skill, over all the days that are kept (400). */
export function totals(data, skill) {
  const out = [0, 0, 0];
  let since = 0;
  for (const [day, x] of Object.entries(data.days)) {
    const v = x.try?.[skill];
    if (!v) continue;
    v.forEach((n, i) => (out[i] += n));
    if (!since || Number(day) < since) since = Number(day);
  }
  return { alone: out[0], helped: out[1], missed: out[2], tries: sum(out), since };
}
/** The things of one list (knows, learning, hard), the one he had last first. */
export const latest = (data, skill, list) => [...list].sort((a, b) => data.items[`${skill}:${b}`].last - data.items[`${skill}:${a}`].last);

const lastPlayed = (data, today) => Math.max(0, ...Object.entries(data.days).filter(([d, x]) => Number(d) <= today && (x.try || Object.values(x.games || {}).some((g) => g[1]))).map(([d]) => Number(d)));
export const anyPlay = (report, data) => Object.keys(data.items).length > 0 || lastPlayed(data, report.day) > 0;

/** Who could use a hand: the skill he did least on his own this week (4 tries or more, under 3 in 5), or else the thing he missed last. */
export function need(report, data) {
  const weak = names.map((s) => [s, report.week.skill[s]]).filter(([, v]) => v && sum(v) >= 4 && share(v) < 0.6).sort((a, b) => share(a[1]) - share(b[1]))[0];
  const hard = (s) => latest(data, s, report.skills[s].hard);
  if (weak) return { skill: weak[0], alone: weak[1][0], tries: sum(weak[1]), items: hard(weak[0]).slice(0, 2) };
  const skill = names.filter((s) => report.skills[s].hard.length).sort((a, b) => data.items[`${b}:${hard(b)[0]}`].last - data.items[`${a}:${hard(a)[0]}`].last)[0];
  return skill ? { skill, items: hard(skill).slice(0, 2) } : null;
}
/** Where he is going well enough for the next level: 5 tries or more this week, 3 in 5 on his own. */
export function ready(report) {
  return names.map((skill) => ({ skill, v: report.week.skill[skill] })).filter(({ skill, v }) => v && sum(v) >= 5 && share(v) >= 0.6 && report.skills[skill].level < report.skills[skill].of)
    .sort((a, b) => share(b.v) - share(a.v) || sum(b.v) - sum(a.v))[0] || null;
}

function doing(report, data) {
  const { week, last } = report;
  if (!anyPlay(report, data)) return "No play has been written down yet. It fills in after his first game.";
  if (!week.played) {
    const when = lastPlayed(data, report.day);
    return `He has not played in the last 7 days${when ? `; the last time was ${date(when)}` : ""}. What he knows is kept.`;
  }
  const fresh = (span, s) => span.fresh.filter((id) => id.startsWith(s + ":")).length;
  const skill = WORDS.find((s) => fresh(week, s));
  if (skill) {
    const n = fresh(week, skill), was = fresh(last, skill), [verb, thing] = { read: ["read", "new word"], spell: ["spelled", "new word"], sound: ["found", "new letter sound"] }[skill];
    const more = !last.played ? "." : n > was ? `, ${n - was} more than the week before.` : n === was ? ", as many as the week before." : `. The week before it was ${was}.`;
    return `He ${verb} ${plural(n, thing)} on his own this week${more}`;
  }
  const days = `He played on ${plural(week.played, "day")} this week`;
  return week.tries ? `${days}: ${plural(week.tries, "try", "tries")}, ${week.alone} on his own.` : `${days}, ${mins(week.minutes)} minutes in all.`;
}
function coming(report, data) {
  const best = ready(report);
  if (best) {
    const s = report.skills[best.skill], next = SKILLS[best.skill].levels[s.level].name;
    return `${SKILLS[best.skill].name}: ${best.v[0]} of ${sum(best.v)} on his own this week. ${s.stay ? `You are holding this level; “${next}” is there when you like.` : `Next comes “${next}”.`}`;
  }
  // Alone on two different days: one more and it counts as known.
  const near = Object.entries(data.items).filter(([id, i]) => i.days === 2 && WORDS.includes(id.split(":")[0])).sort((a, b) => b[1].last - a[1].last)[0];
  if (near) return `One more good day and he knows “${shown(...near[0].split(/:(.*)/s, 2))}” for sure.`;
  if (names.some((s) => sum(report.week.skill[s]) >= 5)) return "Nothing is due to move up yet. He is settling into his levels.";
  return "Not enough play yet to say: it takes 5 tries in one skill in a week.";
}
function hand(report, data) {
  const n = need(report, data), said = (items) => items.map((x) => `“${shown(n.skill, x)}”`).join(" and ");
  if (n?.tries) return `${SKILLS[n.skill].name}: ${n.alone} of ${n.tries} on his own this week${n.items.length ? `. Still hard: ${said(n.items)}` : ""}.`;
  if (n) {
    const many = n.items.length > 1;
    return `${said(n.items)} ${many ? "were" : "was"} missed last time, in ${lower(n.skill)}. ${many ? "They come" : "It comes"} back by itself.`;
  }
  if (names.some((s) => sum(report.week.skill[s]) >= 4)) return "Nothing needs a hand just now.";
  return "Not enough play yet to say: it takes 4 tries in one skill in a week.";
}
/** The three sentences of the first screen. */
export const glance = (report, data) => [doing(report, data), coming(report, data), hand(report, data)];

/** The games that train a skill: the one played least this week first, one that is all about it before one that mixes. */
export const gamesFor = (skill, report) => {
  const played = (id) => report.week.games[id]?.minutes || 0;
  return Object.keys(DONE).filter((id) => DONE[id].skills.includes(skill)).sort((a, b) => played(a) - played(b) || DONE[a].skills.length - DONE[b].skills.length);
};
/** One game to open today, for one reason. A game takes its level from keep, so it opens where he is. */
export function suggestion(report, data) {
  if (!anyPlay(report, data)) return { id: "workshop", why: "A good first one: a bit of reading, spelling and numbers." };
  if (!report.week.played) return { id: "workshop", why: "An easy way back in: a bit of reading, spelling and numbers." };
  const n = need(report, data), tries = (s) => sum(report.week.skill[s]);
  const skill = n?.tries ? n.skill : [...names].sort((a, b) => tries(a) - tries(b))[0];
  const why = n?.tries ? `${SKILLS[skill].name} could use some play.` : tries(skill) ? `${SKILLS[skill].name} has had the fewest tries this week: ${tries(skill)}.` : `He has not done any ${lower(skill)} this week.`;
  return { id: gamesFor(skill, report)[0], skill, why };
}

/* Things to do together with no screen: [skill, from level, to level, what]. Every level has at least two, so there is a new one each day. */
export const IDEAS = [
  ["sound", 1, 5, "Say one sound, not the letter's name: “sss”. Who can find something in the room that starts with it?"],
  ["sound", 1, 4, "Make one big letter on the floor with tape. He drives a toy truck along it while you both say its sound."],
  ["sound", 1, 3, "Put three paper letters on the table. Say a sound and he parks a toy car on that letter."],
  ["sound", 2, 5, "Pick a letter on a cereal box and ask what sound it makes. Then hunt for the same one on another box."],
  ["sound", 4, 5, "Write sh, ch and th on three cups. Say “ship” or “chip” and he drops a brick in the cup he hears."],
  ["read", 1, 4, "Write one short word on a card, like “bus” or “pig”. Say nothing. He reads it, then fetches the toy."],
  ["read", 1, 3, "Lay out three toys and their word cards, mixed up. He moves each card to its toy."],
  ["read", 2, 5, "Write “fan”, then change one letter: “van”, then “man”. He reads each new word as it appears."],
  ["read", 4, 7, "Hide a small toy and leave a card that says where: “in a box”, “on the bed”. He reads it to find it."],
  ["read", 5, 7, "Write two words that go together, like “big rig” or “red van”. He reads them and builds it with blocks."],
  ["read", 6, 7, "Write a silly line, “The pig is in the pot”, and act it out together with toys."],
  ["spell", 1, 3, "Say a short word slowly, sound by sound: j, e, t. He builds it with fridge magnets or paper letters."],
  ["spell", 1, 2, "Lay out “_ig” with paper letters. Which one turns it into “rig”? And into “pig”?"],
  ["spell", 1, 6, "In flour, sand or bath foam, he writes the first sound of a toy's name with one finger."],
  ["spell", 3, 6, "Build a word with magnets, then swap two letters while he looks away. He puts them right."],
  ["spell", 4, 6, "Say “truck” slowly and set down one brick for each sound. Then find a letter for each brick."],
  ["count", 1, 2, "Ask him for 4 spoons. He counts them onto the table one at a time, and stops by himself."],
  ["count", 1, 4, "Build two towers of blocks. Which is taller, and how many more does the short one need?"],
  ["count", 2, 5, "Set the table together: it needs four plates and has one. How many more?"],
  ["count", 3, 5, "Put out up to ten raisins, eat a few together, and count what is left."],
  ["count", 6, 7, "Make piles of ten bricks and keep some loose ones. How many altogether?"],
  ["count", 6, 9, "On a walk, read house and bus numbers together, and say how many tens and how many ones."],
  ["count", 8, 9, "Count out two handfuls of pasta and add them. Then eat-pretend a few and take those away."],
  ["count", 9, 9, "Find a big number on a box or a sign. Read it together: thousands, hundreds, tens, ones."],
  ["ear", 1, 2, "In the car: “I hear something that starts like sun.” Take turns."],
  ["ear", 1, 3, "Say three words where two rhyme: cat, hat, dog. He catches the odd one out."],
  ["ear", 2, 3, "Sing a song he knows and stop just before the rhyming word. He shouts it."],
  ["ear", 3, 4, "Say a word slowly and ask what he hears at the very end: “bu…sss”."],
  ["ear", 4, 4, "Jump once for each sound in a word: sh, i, p. Three jumps!"],
  ["know", 1, 4, "Look for the Moon together before bed. Which planet do we live on? Which one has rings?"],
  ["know", 1, 2, "Play doctor with a teddy: where is its heart, its tummy, its brain? He listens and shows you."],
  ["know", 2, 4, "Run on the spot together, then lay a flat hand on your hearts. What goes faster now?"],
  ["know", 1, 3, "Eat a slice of apple and tell its way: mouth, tummy, gut. He points to each on himself."],
  ["know", 3, 4, "Lean a book on a box and let two toys roll down. First he says which one will win."],
];
/** Today's idea, for the skill that could use a hand, or else the one he plays most. */
export function idea(report, data) {
  const tries = (s) => totals(data, s).tries, most = [...names].sort((a, b) => tries(b) - tries(a))[0];
  const skill = need(report, data)?.skill || (tries(most) ? most : names[report.day % names.length]), at = report.skills[skill].level;
  const fits = IDEAS.filter(([s, from, to]) => s === skill && at >= from && at <= to);
  return { skill, text: fits[report.day % fits.length][3] };
}

/** Why there is no chart of the days yet, or null when there can be one. */
export function chartGap(report) {
  const timed = report.days.filter((d) => d.minutes).length;
  if (timed >= 2) return null;
  const untimed = report.days.filter((d) => d.tries && !d.minutes).length;
  return `Not enough play yet for a chart: it takes minutes on 2 days, and the last 14 have ${timed}.${untimed ? ` ${plural(untimed, "day has", "days have")} tries but no minutes written down.` : ""} Minutes count while he is touching a game.`;
}

/* ---------- a copy of his progress, in the same shape the older progress page reads and writes ---------- */
const OURS = /^(learn|aury|kid|words?|earth|rolling|beepo|body|math|nebula|surv|ramps|space|solar|home|report)-?[a-z-]*$/;
const kept = (k) => OURS.test(k) && k !== "learn-own"; // The voice recordings stay behind, so their names do too.
export function copyOf(store) {
  const data = {};
  for (let i = 0; i < store.length; i++) if (kept(store.key(i))) data[store.key(i)] = store.getItem(store.key(i));
  return JSON.stringify({ app: "aury-progress", data });
}
/** Reads a file without changing anything: { error } or { data, ask }. */
export function readCopy(text, store, today) {
  const no = (why) => ({ error: `${why} Nothing was changed.` });
  let data;
  try {
    const copy = JSON.parse(text);
    if (copy.app !== "aury-progress" || !Object.entries(copy.data).every(([k, v]) => OURS.test(k) && typeof v === "string")) throw 0;
    data = Object.fromEntries(Object.entries(copy.data).filter(([k]) => kept(k)));
    if (data["aury-keep"] !== undefined && JSON.parse(data["aury-keep"]).v !== 1) throw 0;
  } catch (_) {
    return no("That file is not a progress copy.");
  }
  if (data["aury-keep"] === undefined) {
    if (store.getItem("aury-keep") !== null) return no("That file was saved before this new app, so it can not replace what is here.");
    if (!["kid-stars", "learn-know", "learn-week", "learn-spell"].some((k) => k in data)) return no("That file has no progress in it.");
  }
  const tell = (from) => {
    const keep = new Keep(from, today), when = lastPlayed(keep.data, keep.today());
    return `${plural(keep.data.stars, "star")}, ${plural(Object.keys(keep.data.items).length, "thing")} tried${when ? `, last played ${date(when)}` : ""}`;
  };
  return { data, ask: `The file has ${tell({ getItem: (k) => data[k] ?? null })}. This device has ${tell(store)}. Replace what is here with the file?` };
}
/** All of it or none of it. */
export function putCopy(store, data) {
  const was = Object.keys(data).map((k) => [k, store.getItem(k)]);
  try {
    for (const [k, v] of Object.entries(data)) store.setItem(k, v);
    return true;
  } catch (_) {
    for (const [k, v] of was) try { v === null ? store.removeItem(k) : store.setItem(k, v); } catch (_) {}
    return false;
  }
}
