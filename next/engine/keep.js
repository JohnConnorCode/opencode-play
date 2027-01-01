/* What he has done, kept on this device and nowhere else. Every game writes the same six things: skill, which word or number, right or not, alone or with help, minutes, day.
   The grown-ups' page reads only this. What the app before this one kept (stars, words, sounds, minutes) comes along once and is never changed or taken away.

   tried({ game, skill, item, right, helped })  one try of his. Say it for every try, also the wrong ones.
   star(who) · gift(who, what) · own(who)       what he keeps, for good
   level(skill) · setLevel(skill, n, stay)      one level for each skill, the same in every game. It comes from the one scale of how far he is, which the earlier games share (grow.js): there stands how it moves
   minutes(game, seconds)                       called by the app itself while he really plays
   report(day)                                  everything the grown-ups' page shows */
import "./grow.js";
import { SKILLS, names, rules, top } from "./levels.js";

/* The scale, and how the ladders of this app are called there. A skill that is not on it (know) moves by itself, as below. */
const { Grow } = globalThis, ON = { count: "count", read: "read", sound: "sound", ear: "ear", spell: "write" };

/* The games of the app before this one, by the ladder they belong to. "123466": who stood on its level 4 can surely do our level 4, for he had passed its level 3. */
const BEFORE = {
  sound: { letter: "1", sound: "1" },
  read: { read: "1123", match: "1123", act: "1123", tell: "1123", hide: "1123", todo: "1", drive: "112", book: "12", lesson: "11234", gift: "112", racer: "1" },
  spell: { spell: "1234", build: "12", catch: "1233", switch: "122", races: "1" },
  count: { bridge: "123466", jump: "123444", share: "12233", pop: "1113", feed: "1112", ride: "1123", snow: "1124", same: "1123", tower: "1122", racen: "1", board: "1", seesaw: "1" },
  ear: { start: "1122", rhyme: "1123", beats: "1" },
};
const KEY = "aury-keep", GAPS = [1, 1, 2, 4, 8, 16, 32], SURE = 3, UP = 3, DOWN = 2, DAYS = 400, MOST = 3000;
export const dayOf = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5);
const isObject = (x) => !!x && typeof x === "object" && !Array.isArray(x), whole = (x) => Math.max(0, Math.floor(Number(x)) || 0);

export class Keep {
  constructor(store = globalThis.localStorage, today = dayOf) {
    this.store = store; Grow.use(store);
    this.today = today;
    this.data = this.load();
    // The grown-ups' page in another window, or a page that comes back out of the browser's memory: what is written there counts, not what this one remembers.
    globalThis.addEventListener?.("storage", (e) => { if (e.key === KEY || e.key === null) this.data = this.load(); });
    globalThis.addEventListener?.("pageshow", (e) => { if (e.persisted) this.data = this.load(); });
  }
  read(key, or) { try { const v = JSON.parse(this.store.getItem(key)); return v ?? or; } catch (_) { return or; } }
  load() {
    const d = this.read(KEY, null);
    if (!isObject(d) || d.v !== 1) return this.before({ v: 1, stars: 0, items: {}, days: {}, level: {}, run: {}, stay: {}, found: {}, own: {}, seen: {} });
    // Stars from days on which the version before this one was back count as well.
    const o = { items: {}, days: {}, level: {}, run: {}, stay: {}, own: {}, seen: {}, stars: 0, found: Object.fromEntries(Object.keys(d.level || {}).map((s) => [s, 1])), ...d }, more = whole(this.read("kid-stars", 0)) - o.stars; if (more > 0) { o.stars += more; o.old = whole(o.old) + more; }
    return o;
  }
  save() { try { this.store.setItem(KEY, JSON.stringify(this.data)); } catch (_) {} } // Private windows still play.

  /* What was there before. learn-know: { "r:cat": [days alone in a row, last day, …] }; the older spelling lists; stars; the week by game. */
  before(d) {
    d.stars = d.old = whole(this.read("kid-stars", 0));
    const know = this.read("learn-know", {}), kind = { r: "read", s: "spell", l: "sound", h: "ear", n: "count" };
    for (const [id, v] of Object.entries(isObject(know) ? know : {})) if (kind[id[0]] && id[1] === ":" && Array.isArray(v)) { const n = whole(v[0]), last = whole(v[1]); d.items[kind[id[0]] + ":" + id.slice(2)] = { n: Math.max(1, n), a: n, h: 0, m: n ? 0 : 1, days: n, last, due: last + GAPS[Math.min(n, GAPS.length - 1)], since: n >= SURE ? last : 0 }; }
    const spelled = this.read("learn-spell", {});
    for (const [w, v] of Object.entries(isObject(spelled) ? spelled : {})) if (/^[a-z ]+$/.test(w) && !d.items["spell:" + w] && isObject(v)) d.items["spell:" + w] = { n: whole(v.n) || 1, a: whole(v.n), h: 0, m: v.n ? 0 : 1, days: Math.min(whole(v.n), SURE), last: 0, due: whole(v.due), since: 0 };
    const was = Object.fromEntries(Object.entries(BEFORE).flatMap(([s, games]) => Object.keys(games).map((g) => [g, s]))), week = this.read("learn-week", {}), levels = this.read("learn-levels", {});
    // He starts where he stood, on what he could do there without help. His place is still looked for, so the first tries move him quickly.
    for (const [s, games] of Object.entries(BEFORE)) { const at = Math.max(1, ...Object.entries(games).map(([g, to]) => +(to[Math.min(to.length, whole(levels?.[g]?.level)) - 1] || 1))); if (at > 1) d.level[s] = at; }
    for (const [day, games] of Object.entries(isObject(week) ? week : {})) if (/^\d{5}$/.test(day)) for (const [g, v] of Object.entries(isObject(games) ? games : {})) if (was[g] && Array.isArray(v)) { const [n, ok, help] = v.map(whole), t = (((d.days[day] ||= {}).try ||= {})[was[g]] ||= [0, 0, 0]); t[0] += ok; t[1] += help || 0; t[2] += Math.max(0, n - ok - (help || 0)); }
    return d;
  }
  day(n = this.today()) { return (this.data.days[n] ||= {}); }

  tried({ game = "", skill, item = "", right, helped = false }) {
    if (!SKILLS[skill]) throw new Error("no such skill: " + skill);
    const d = this.data, today = this.today(), day = this.day(), t = ((day.try ||= {})[skill] ||= [0, 0, 0]), alone = right && !helped, out = { up: false, down: false, first: false, sure: false };
    t[alone ? 0 : right ? 1 : 2]++;
    if (game) ((day.games ||= {})[game] ||= [0, 0])[0]++;
    if (item) {
      const id = skill + ":" + item, i = (d.items[id] ||= { n: 0, a: 0, h: 0, m: 0, days: 0, last: 0, due: 0, since: 0 });
      i.n++; i[alone ? "a" : right ? "h" : "m"]++;
      // Alone on a new day: one day more. Missed: it starts over and comes back tomorrow. With help: it stays where it is.
      if (alone && i.on !== today) { i.days++; i.on = today; if (i.a === 1) { out.first = true; (day.new ||= []).push(id); } if (i.days === SURE) { i.since = today; out.sure = true; } }
      if (!right) { i.days = 0; i.on = 0; i.since = 0; }
      i.last = today; i.due = today + GAPS[Math.min(i.days, GAPS.length - 1)];
      const ids = Object.keys(d.items);
      if (ids.length > MOST) delete d.items[ids.reduce((a, b) => (d.items[a].last < d.items[b].last ? a : b))];
    }
    if (ON[skill]) { const by = Grow.saw(ON[skill], this.level(skill), alone ? "alone" : right ? "helped" : "missed"); out.up = by > 0; out.down = by < 0; }
    else {
      // Up after three alone in a row, down after two misses in a row; one of each is enough while his level is still being looked for. A grown-up can say: stay.
      const run = d.run[skill] || 0, now = alone ? Math.max(0, run) + 1 : right ? 0 : Math.min(0, run) - 1, at = this.level(skill), quick = !d.found[skill];
      d.run[skill] = now; if (!alone) d.found[skill] = today;
      const to = d.stay[skill] ? at : now >= (quick ? 1 : UP) ? Math.min(top(skill), at + 1) : now <= -(quick ? 1 : DOWN) ? Math.max(1, at - 1) : at;
      if (to !== at) { d.level[skill] = to; d.run[skill] = 0; out[to > at ? "up" : "down"] = true; }
    }
    for (const k of Object.keys(d.days)) if (k < today - DAYS) delete d.days[k];
    this.save();
    return out;
  }
  level(skill) { return ON[skill] ? Grow.level(ON[skill]) : Math.min(top(skill), Math.max(1, whole(this.data.level[skill]) || 1)); }
  stays(skill) { return ON[skill] ? Grow.view().find((v) => v.kind === Grow.kindOf(ON[skill])).stay : !!this.data.stay[skill]; }
  rules(skill) { return rules(skill, this.level(skill)); }
  setLevel(skill, n, stay = this.stays(skill)) { if (ON[skill]) { Grow.set(ON[skill], n, stay); return this.level(skill); } const d = this.data; d.level[skill] = Math.min(top(skill), Math.max(1, Math.round(n))); d.run[skill] = 0; d.stay[skill] = !!stay; d.found[skill] = this.today(); this.save(); return this.level(skill); }

  /** How he stands with one thing: new, hard, learning or knows. */
  knows(skill, item) { const i = this.data.items[skill + ":" + item]; return !i ? "new" : i.days >= SURE ? "knows" : i.days || i.h ? "learning" : "hard"; }
  /** What should come back today, longest waiting first. */
  due(skill) { const t = this.today(); return Object.entries(this.data.items).filter(([id, i]) => id.startsWith(skill + ":") && i.due <= t).sort((a, b) => a[1].due - b[1].due).map(([id]) => id.slice(skill.length + 1)); }

  own(who) { return (this.data.own[who] ||= { stars: [], gifts: [] }); }
  /** A star, for good. The first one of each job goes by its name; every one after that counts as well. True the first time. */
  star(who, job) { const o = this.own(who), first = !o.stars.includes(job); if (first) o.stars.push(job); else o.more = (o.more || 0) + 1; (o.count ||= {})[job] = (o.count[job] || (first ? 0 : 1)) + 1; this.data.stars++; const d = this.day(); d.stars = (d.stars || 0) + 1; this.save(); try { this.store.setItem("kid-stars", JSON.stringify(this.data.stars)); } catch (_) {} return first; }
  /** How many stars one of his robots has; with a job: how many of them for that. */
  stars(who, job) { const o = this.own(who); return job ? o.count?.[job] || +o.stars.includes(job) : o.stars.length + (o.more || 0); }
  gift(who, what) { const o = this.own(who); if (o.gifts.includes(what)) return false; o.gifts.push(what); this.save(); return true; }
  put(who, key, value) { this.own(who)[key] = value; this.save(); }
  /** Was he shown this example already? once("gus:pull") is true the first time only. */
  once(name) { if (this.data.seen[name]) return false; this.data.seen[name] = this.today(); this.save(); return true; }
  minutes(game, seconds) { const g = ((this.day().games ||= {})[game] ||= [0, 0]); g[1] = Math.round((g[1] + seconds / 60) * 100) / 100; this.save(); }

  report(day = this.today()) {
    const d = this.data, span = (from, to) => { const out = { minutes: 0, tries: 0, alone: 0, helped: 0, missed: 0, stars: 0, played: 0, fresh: [], skill: {}, games: {} }; for (let n = from; n <= to; n++) { const x = d.days[n]; if (!x) continue; const m = Object.values(x.games || {}).reduce((s, g) => s + (g[1] || 0), 0); out.minutes += m; if (m || x.try) out.played++; out.stars += x.stars || 0; out.fresh.push(...(x.new || [])); for (const [g, v] of Object.entries(x.games || {})) { const o = (out.games[g] ||= { tries: 0, minutes: 0 }); o.tries += v[0]; o.minutes += v[1]; } for (const [s, v] of Object.entries(x.try || {})) { const o = (out.skill[s] ||= [0, 0, 0]); v.forEach((k, i) => (o[i] += k)); out.alone += v[0]; out.helped += v[1]; out.missed += v[2]; } } out.tries = out.alone + out.helped + out.missed; return out; };
    const skills = Object.fromEntries(names.map((s) => {
      const list = { knows: [], learning: [], hard: [] };
      for (const id of Object.keys(d.items)) if (id.startsWith(s + ":")) { const item = id.slice(s.length + 1), k = this.knows(s, item); list[k]?.push(item); }
      const items = Object.entries(d.items).filter(([id]) => id.startsWith(s + ":")).map(([, i]) => i), sum = (k) => items.reduce((a, i) => a + i[k], 0);
      return [s, { ...rules(s, this.level(s)), title: SKILLS[s].name, what: SKILLS[s].what, of: top(s), stay: this.stays(s), found: ON[s] ? !Grow.view().find((v) => v.kind === Grow.kindOf(ON[s])).looking : !!d.found[s], ...list, tries: sum("n"), alone: sum("a"), helped: sum("h"), missed: sum("m") }];
    }));
    const days = [...Array(14)].map((_, i) => { const n = day - 13 + i, x = span(n, n); return { day: n, minutes: x.minutes, tries: x.tries }; });
    return { day, stars: d.stars, skills, days, week: span(day - 6, day), last: span(day - 13, day - 7), own: d.own };
  }
}
