/* The grown-ups' page without a browser: what it says, what it draws, what it writes. node --test tests/next-grownups.mjs */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { Keep } from "../next/engine/keep.js";
import { SKILLS, names, top } from "../next/engine/levels.js";
import { DONE } from "../next/games.js";
import { MOONS } from "../next/home/moons.js";
import { IDEAS, glance, suggestion, gamesFor, idea, need, ready, shown, totals, chartGap, copyOf, readCopy, putCopy } from "../next/grownups/advice.js";
import { levelPart, cheerPart, glancePart, nextPart, skillsPart, timePart, gamesPart, creditsPart, start } from "../next/grownups/page.js";

const file = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const box = (first = {}) => {
  const m = new Map(Object.entries(first)), s = { m, writes: 0, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => (s.writes++, m.set(k, String(v))), removeItem: (k) => (s.writes++, m.delete(k)), key: (i) => [...m.keys()][i] };
  return Object.defineProperty(s, "length", { get: () => m.size });
};
const TODAY = 20810;
/** A store played by a list of [days ago, skill, item, right, helped], then looked at today. */
function play(rows = [], after, first) {
  const s = box(first);
  let day = TODAY;
  const k = new Keep(s, () => day);
  for (const [ago, skill, item, right, helped] of [...rows].sort((a, b) => b[0] - a[0])) {
    day = TODAY - ago;
    k.tried({ game: "way", skill, item, right, helped });
    k.minutes("way", 60);
  }
  day = TODAY;
  after?.(k);
  const keep = new Keep(s, () => TODAY);
  return { s, keep, report: keep.report(), data: keep.data };
}
const all = ({ report, data }) => [glancePart(report, data, ""), nextPart(report, data), skillsPart(report, data), timePart(report, data), gamesPart(report, data)].join("");
const sane = (html) => assert.doesNotMatch(html, /undefined|NaN|Infinity|\[object|null/);
const many = (ago, skill, items, right = true, helped = false) => items.map((x) => [ago, skill, x, right, helped]);

test("no data at all: it says so everywhere and draws no chart", () => {
  const v = play(), said = glance(v.report, v.data), html = all(v);
  assert.match(said[0], /No play has been written down yet/);
  assert.match(said[1], /Not enough play yet/);
  assert.match(said[2], /Not enough play yet/);
  assert.equal(suggestion(v.report, v.data).id, "workshop");
  assert.equal((html.match(/no tries in [a-z ]+ are written down/g) || []).length, names.length);
  assert.match(html, /Not enough play yet: nothing is written down/);
  assert.match(html, /No stars yet/);
  assert.doesNotMatch(html, /class="days"|class="bar"|<table/);
  assert.equal(v.s.writes, 0);
  sane(html);
});
test("only what the old app kept: its stars and what he knew are shown, and nothing is written", () => {
  const v = play([], null, { "kid-stars": "42", "learn-know": '{"r:cat":[3,20800,20804],"s:dog":[1,20808,20809],"l:s":[0,20808,20809]}', "learn-week": '{"20809":{"spell":[14,11,1],"bridge":[4,4]}}', "learn-spell": '{"pig":{"n":2,"gap":2,"due":20811}}' }), html = all(v);
  assert.match(html, /<strong class="big">42<\/strong> stars/);
  assert.match(html, /<\/strong> stars\.<\/p>/);
  assert.match(html, /<li>cat<\/li>/);
  assert.match(html, /11 alone/);
  assert.equal(v.s.writes, 0);
  sane(html);
});
test("one day: true numbers, no chart of one bar, no comparing with nothing", () => {
  const v = play(many(0, "read", ["leg", "fan", "box"])), said = glance(v.report, v.data), html = all(v);
  assert.equal(said[0], "He read 3 new words on his own this week.");
  assert.match(chartGap(v.report), /the last 14 have 1\./);
  assert.match(html, /Not enough play yet for a chart/);
  assert.match(html, /nothing is written down the week before/);
  assert.doesNotMatch(html, /class="days"|>Before</);
  sane(html);
});
test("a good week: more than the week before, the next level by name, a gentle pick", () => {
  const v = play([...many(8, "read", ["leg", "fan"]), ...many(1, "read", ["box", "log", "peg", "cat", "dog", "pig"]), ...many(0, "read", ["hen"], false)]);
  const said = glance(v.report, v.data), s = suggestion(v.report, v.data), html = all(v);
  assert.equal(said[0], "He read 6 new words on his own this week, 4 more than the week before.");
  assert.equal(ready(v.report).skill, "read");
  assert.match(said[1], /^Reading words: 6 of 7 on his own this week\. Next comes “/);
  assert.equal(said[2], "“hen” was missed last time, in reading words. It comes back by itself.");
  assert.equal(s.skill, "sound", "nothing of it played yet, and reading is going well");
  assert.ok(DONE[s.id].skills.includes("sound"));
  assert.match(html, /class="days"/);
  assert.match(html, /<li>hen<\/li>/);
  assert.match(html, /<th scope="row">On his own<\/th><td>6<\/td><td>2<\/td>/);
  sane(html);
});
test("a bad week: the skill that needs a hand, its real words, a game for it, and no word of blame", () => {
  const v = play([...many(9, "read", ["leg", "fan", "box", "log"]), ...many(2, "read", ["van", "fin"], false), ...many(1, "read", ["van", "fin", "bag"], false), ...many(1, "read", ["cat"])]);
  const said = glance(v.report, v.data);
  assert.equal(said[0], "He read 1 new word on his own this week. The week before it was 4.");
  assert.equal(need(v.report, v.data).skill, "read");
  assert.match(said[2], /^Reading words: 1 of 6 on his own this week\. Still hard: “\w+” and “\w+”\.$/);
  assert.ok(DONE[suggestion(v.report, v.data).id].skills.includes("read"));
  assert.equal(idea(v.report, v.data).skill, "read");
  assert.doesNotMatch(all(v) + said.join(), /fail|wrong|\bbad\b|poor|score|grade/i);
});
test("a week off: what he knows is kept, and it says when he last played", () => {
  const v = play(many(20, "count", ["4", "5"]));
  assert.match(glance(v.report, v.data)[0], /^He has not played in the last 7 days; the last time was /);
  assert.equal(suggestion(v.report, v.data).id, "workshop");
  sane(all(v));
});
test("every skill has a game, the one played least comes first, and a skill never played is offered", () => {
  const v = play([...many(1, "read", ["leg", "fan"]), ...many(1, "count", ["3"])]);
  for (const s of names) assert.ok(gamesFor(s, v.report).length, s);
  assert.notEqual(gamesFor("read", v.report)[0], "way", "the road was just played");
  assert.equal(suggestion(v.report, v.data).why, "He has not done any letter sounds this week.");
  assert.match(skillsPart(v.report, v.data), /no tries in spelling words are written down\. They show after he plays the letter train or /);
});
test("numbers and pairs read as a grown-up writes them", () => {
  assert.deepEqual(["4", "1+?=4", "8-3", "10+4", "8+7"].map((x) => shown("count", x)), ["4", "1 + ? = 4", "8 − 3", "10 + 4", "8 + 7"]);
  assert.equal(shown("ear", "cat hat"), "cat, hat");
  assert.equal(shown("read", "big rig"), "big rig");
});
test("each card: its level by name and example; all levels to look up", () => {
  const v = play([], (k) => k.setLevel("ear", 99, true)), html = skillsPart(v.report, v.data);
  for (const s of names) { const k = v.report.skills[s]; assert.ok(html.includes(`<strong>${k.name}</strong>`) && html.includes(`Level ${k.level} of ${k.of}`), s); for (const l of SKILLS[s].levels) assert.ok(html.includes(`<b>${l.name}</b>`), l.name); }
  assert.match(glance(play(many(1, "count", ["1", "2", "3", "4", "5"]), (k) => k.setLevel("count", 3, true)).report, {items:{},days:{}})[1], /You are holding this level/);
});
test("one setting for all games: how far he is with numbers, reading and spelling; minus, plus, stay; the ends cannot be passed", () => {
  play([], (k) => { k.setLevel("ear", 99, true); }); const G = globalThis.Grow; G.put("numbers", 1); G.put("spelling", G.top("spelling"), true); const html = levelPart(G.view()), [all, n, r, sp] = html.split("<section").slice(1);
  assert.match(all, /data-act="all" data-n="-1"/); assert.match(all, /data-act="all" data-n="1"/); assert.match(all, /Counts to 5/);
  assert.equal(html.match(/<h3>/g).length, 3); assert.match(n, /Counts to 5/); assert.match(n, /data-kind="numbers" data-n="0"[^>]* disabled/); assert.match(n, /data-kind="numbers" data-n="2" data-key="numbers-harder"/); assert.match(n, /Next: counts to 10|Still finding his level/);
  assert.match(sp, new RegExp(`data-n="${G.top("spelling") + 1}"[^>]* disabled`)); assert.match(sp, /aria-checked="true" class="switch" data-act="hold" data-kind="spelling"/); assert.match(sp, /He stays here/); assert.match(r, /Reading/);
  for (const kind of G.KINDS) for (let i = 1; i <= G.top(kind); i++) { G.put(kind, i); const h = levelPart(G.view()); assert.ok(h.includes(G.SCALE[kind][i - 1][0].replace(/&/g, "&#38;")), `${kind} ${i}`); assert.doesNotMatch(h, /undefined|NaN|null/); }
});
test("a full list shows eight and then the rest behind a press", () => {
  const v = play(many(0, "read", Array.from({ length: 31 }, (_, i) => "w" + i))), html = skillsPart(v.report, v.data);
  assert.match(html, /<summary>and 23 more<\/summary>/);
});
test("the page that stood in a game's place before stays open to his grown-ups", () => {
  const v = play(many(0, "read", ["leg"])), rows = gamesPart(v.report, v.data).split("<li>").slice(1), had = MOONS.filter((m) => m.old);
  assert.ok(had.length >= 3);
  Object.keys(DONE).forEach((id, i) => { const mine = had.filter((m) => m.to === id); assert.equal((rows[i].match(/class="was"/g) || []).length, mine.length, id); for (const m of mine) { assert.ok(rows[i].includes(`<a href="${m.page}">${m.old}</a>`), id); assert.ok(file(m.page + ".html").length > 500, m.page); } });
});
test("all games, each with what he does there, minutes, stars, level and a way in", () => {
  const v = play(many(0, "read", ["leg"]), (k) => { k.star("gus", "fetch"); k.star("gus", "train"); k.star("rex", "read"); // Any robot may do the workshop's jobs.
  }), html = gamesPart(v.report, v.data);
  const rows = html.split("<li>").slice(1);
  assert.equal(rows.length, Object.keys(DONE).length);
  Object.entries(DONE).forEach(([id, g], i) => assert.ok(rows[i].includes(g.name) && rows[i].includes(g.what) && rows[i].includes(`#${id}"`), id));
  assert.deepEqual(Object.keys(DONE).filter((_, i) => /\d stars?\b/.test(rows[i])), ["workshop", "drive", "train"]);
  assert.match(rows[Object.keys(DONE).indexOf("way")], /1 min this week/);
  // The level of each game, to be changed right there.
  Object.entries(DONE).forEach(([id, g], i) => g.skills.forEach((s) => assert.ok(rows[i].includes(` ${v.report.skills[s].level}</b>`), `${id} ${s}`)));
});
test("400 days of play: still true, still short", () => {
  const rows = [];
  for (let ago = 399; ago >= 0; ago--) for (let i = 0; i < 4; i++) rows.push([ago, names[ago % 5], "w" + ((ago * 4 + i) % 300), i > 0, i === 1]);
  const v = play(rows, (k) => k.star("gus", "way")), html = all(v);
  assert.equal(names.reduce((n, s) => n + totals(v.data, s).tries, 0), 1600);
  assert.match(html, /and \d+ more/);
  assert.equal(v.report.days.length, 14);
  assert.ok(html.length < 100_000, String(html.length));
  sane(html);
});
test("whatever is in the store is shown as text, never as markup", () => {
  const v = play(many(0, "read", ['<img src=x onerror="a">']));
  assert.doesNotMatch(all(v) + glancePart(v.report, v.data, "<b>x"), /<img|<b>x/);
});
test("headings go in order", () => {
  const v = play(many(0, "read", ["leg"])), page = file("next/grownups/index.html");
  let last = 0;
  for (const [, n] of (all(v) + page.slice(page.indexOf("<details"))).matchAll(/<h(\d)/g)) { assert.ok(Number(n) <= last + 1, `h${n} after h${last}`); last = Number(n); }
});
test("an idea for every skill at every level, and a new one the next day", () => {
  for (const s of names) for (let n = 1; n <= top(s); n++) assert.ok(IDEAS.filter(([k, a, b]) => k === s && n >= a && n <= b).length >= 2, s + n);
  const v = play(many(0, "spell", ["rig"], false));
  assert.notEqual(idea(v.report, v.data).text, idea({ ...v.report, day: TODAY + 1 }, v.data).text);
});
test("the page scrolls by itself, loads no 3D engine and nothing from outside", () => {
  const css = file("next/grownups/page.css"), js = file("next/grownups/page.js"), html = file("next/grownups/index.html");
  // Only the hidden words for screen readers are clipped; nothing that holds the page is.
  assert.doesNotMatch(css.replace(/^\.sr \{.*$/m, ""), /overflow(-[xy])?:\s*(hidden|clip|scroll|auto)|overscroll|touch-action:\s*none|position:\s*fixed|100[dsl]?vh/);
  assert.doesNotMatch(js + html, /wheel|touchstart|touchmove|preventDefault|user-scalable|maximum-scale/);
  const seen = new Set(), look = (f) => { if (seen.has(f)) return; seen.add(f); for (const [, to] of readFileSync(f, "utf8").matchAll(/^(?:import|export)\b[^;]*?from "(\.[^"]+)";/gm)) look(path.resolve(path.dirname(f), to)); };
  look(path.resolve(import.meta.dirname, "../next/grownups/page.js"));
  const used = [...seen].map((f) => path.basename(f)).sort();
  assert.deepEqual(used, ["advice.js", "games.js", "keep.js", "levels.js", "moons.js", "page.js"]);
  assert.doesNotMatch(html + css, /(src|href)="https?:|url\(["']?https?:/);
});
test("colours can be read, by day and at night", () => {
  const css = file("next/grownups/page.css"), lum = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((n, c, i) => n + c * [0.2126, 0.7152, 0.0722][i], 0);
  const ratio = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  for (const [, block] of css.matchAll(/:root \{([^}]*--paper[^}]*)\}/g)) {
    const c = Object.fromEntries([...block.matchAll(/--([\w-]+): (#\w{6})/g)].map((m) => [m[1], m[2]]));
    for (const [text, on] of [["ink", "paper"], ["ink", "card"], ["ink", "tint"], ["soft", "paper"], ["soft", "card"], ["accent", "paper"], ["accent", "card"], ["on-accent", "accent"]]) assert.ok(ratio(c[text], c[on]) >= 4.5, `${text} on ${on}: ${ratio(c[text], c[on]).toFixed(2)}`);
  }
});
test("credits of the sounds, from the app's own list", () => {
  const list = JSON.parse(file("next/sounds/credits.json")), html = creditsPart(list);
  assert.equal((html.match(/<li>/g) || []).length, Object.keys(list).length);
  assert.doesNotMatch(creditsPart({ "<x>": { by: "a", licence: "b", url: "javascript:1" } }), /href|<x>/);
  sane(html);
});
test("a copy goes out and comes back, after a question, and a wrong file changes nothing", () => {
  const a = play(many(0, "read", ["leg"]), (k) => k.star("gus", "way")), saved = copyOf(a.s);
  const b = box({ "kid-stars": "7", "learn-settings": '{"voice":false}', other: "1" });
  new Keep(b, () => TODAY).setLevel("read", 2);
  const before = b.writes, got = readCopy(saved, b, () => TODAY);
  assert.match(got.ask, /The file has 1 star, 1 thing tried.*This device has 7 stars, 0 things tried\. Replace/);
  assert.equal(b.writes, before, "asking writes nothing");
  assert.equal(putCopy(b, got.data), true);
  assert.equal(new Keep(b, () => TODAY).data.stars, 1);
  assert.equal(b.getItem("other"), "1");
  assert.ok(!JSON.parse(saved).data.other);
  for (const bad of ["{", "null", '{"app":"x","data":{}}', '{"app":"aury-progress","data":{"evil":"1"}}', '{"app":"aury-progress","data":{"aury-keep":"{}"}}', '{"app":"aury-progress","data":{"kid-stars":"1"}}']) assert.match(readCopy(bad, b).error, /Nothing was changed/, bad);
  const full = box({ "kid-stars": "7" });
  full.setItem = (k, v) => { if (k === "learn-week") throw new Error("full"); full.m.set(k, v); };
  assert.equal(putCopy(full, { "kid-stars": "1", "learn-week": "{}" }), false);
  assert.deepEqual([...full.m], [["kid-stars", "7"]]);
});

/** Just enough of a page to press its buttons. */
function page(s) {
  const nodes = {}, node = (id) => (nodes[id] ||= { id, innerHTML: "", textContent: "", hidden: false, open: false, attrs: {}, on: {}, files: [], addEventListener(e, f) { this.on[e] = f; }, setAttribute(k, v) { this.attrs[k] = v; }, focus() {} });
  const focused = [], found = (q) => { const key = q.match(/^\[data-key="(cheer-\d+)"\]$/)?.[1]; return key ? { focus: () => focused.push(key) } : null; };
  const doc = { getElementById: node, addEventListener() {}, querySelector: found, querySelectorAll: () => [] };
  start(doc, s, () => TODAY);
  const press = (dataset, id) => node("page").on.click({ target: { closest: () => ({ dataset, id }) } });
  return { node, press, focused };
}
test("opening changes nothing, new or old; minus, plus and the switches take effect at once", async () => {
  for (const first of [{}, { "kid-stars": "4", "learn-know": '{"r:cat":[3,20800,20804]}' }, { "learn-settings": '{"capitals":true,"voice":false}' }]) {
    const s = box(first);
    page(s);
    assert.equal(s.writes, 0);
    assert.deepEqual([...s.m], Object.entries(first));
  }
  const s = box({ "learn-settings": '{"capitals":true,"voice":false}' }), p = page(s), at = () => (new Keep(s), globalThis.Grow.view().find((v) => v.kind === "reading"));
  assert.deepEqual([p.node("voice").attrs["aria-checked"], p.node("sound").attrs["aria-checked"]], ["false", "true"]);
  await p.press({ act: "scale", kind: "reading", n: "5", key: "reading-harder" });
  assert.equal(at().step, 5); assert.match(p.node("level").innerHTML, /More letters/);
  assert.match(p.node("said").textContent, /^Reading: More letters\./);
  await p.press({ act: "hold", kind: "reading", n: "5", key: "reading-stay" });
  assert.deepEqual([at().stay, at().step], [true, 5]);
  await p.press({ act: "scale", kind: "reading", n: "4", key: "reading-easier" });
  assert.deepEqual([at().stay, at().step], [true, 4], "moved by hand, it still stays");
  await p.press({ act: "hold", kind: "reading", n: "4", key: "reading-stay" });
  assert.equal(at().stay, false); assert.equal(JSON.parse(s.getItem("learn-scale")).at.reading, 4, "the earlier games read it here");
  await p.press({ act: "switch" }, "sound");
  await p.press({ act: "switch" }, "voice");
  assert.deepEqual(JSON.parse(s.getItem("learn-settings")), { capitals: true, voice: true, sound: false });
  assert.equal(p.node("sound").attrs["aria-checked"], "false");
});

test("celebrations: right after his level, 7 for everybody who has chosen nothing, 10 after a press, said aloud, and every other switch stays", async () => {
  assert.match(file("next/grownups/index.html"), /<section id="level"><\/section>\s*<section id="cheer"><\/section>/);
  assert.match(file("next/grownups/index.html"), /id="said"[^>]*role="status"/);
  const kept = { "learn-settings": '{"voice":false,"sound":false,"moves":false,"capitals":true,"ambience":false}', "kid-stars": "12" };
  for (const first of [{}, kept, { "learn-settings": "{" }]) {
    const s = box(first), p = page(s), pressed = () => [...p.node("cheer").innerHTML.matchAll(/data-n="(\d+)"[^>]*aria-pressed="(\w+)"/g)].map((m) => `${m[1]} ${m[2]}`);
    assert.deepEqual(pressed(), ["7 true", "10 false"]);
    assert.equal(s.writes, 0);
    for (const [n, want] of [[10, ["7 false", "10 true"]], [7, ["7 true", "10 false"]]]) {
      await p.press({ act: "cheer", n: String(n), key: "cheer-" + n });
      assert.deepEqual(pressed(), want);
      assert.equal(p.node("said").textContent, `Celebrations: ${n}.`);
      assert.equal(JSON.parse(s.getItem("learn-settings")).cheer, n);
      assert.equal(globalThis.Cheer.level(), n);
    }
    assert.deepEqual(p.focused, ["cheer-10", "cheer-7"], "the keyboard stays on the pressed button");
  }
  // The switches keep it.
  const s = box(kept), p = page(s);
  await p.press({ act: "cheer", n: "10", key: "cheer-10" });
  for (const id of ["voice", "sound", "moves"]) await p.press({ act: "switch" }, id);
  assert.deepEqual(JSON.parse(s.getItem("learn-settings")), { voice: true, sound: true, moves: true, capitals: true, ambience: false, cheer: 10 });
  assert.equal(page(s).node("cheer").innerHTML, cheerPart(10), "opened again, it is still 10");
  const full = box();
  full.setItem = () => { throw new Error("full"); };
  const q = page(full);
  await q.press({ act: "cheer", n: "10", key: "cheer-10" });
  assert.equal(q.node("said").textContent, "This browser would not save that.");
});
test("celebrations: two real buttons, big enough for a thumb on a phone, reached by keyboard", () => {
  const html = cheerPart(7), css = file("next/grownups/page.css"), px = (rule, what) => Number(css.match(new RegExp(`^${rule} \\{[^}]*?[ ;{]${what}: (\\d+)px`, "m"))[1]);
  assert.equal(html.match(/<button type="button"/g).length, 2);
  assert.doesNotMatch(html, /tabindex|disabled/);
  assert.match(html, /<h2>Celebrations<\/h2>/);
  assert.ok(px("\\.much", "min-height") >= 48);
  assert.match(css, /^\.muches \{ display: grid; grid-template-columns: 1fr 1fr; gap: 10px; \}/m);
  const wide = (390 - 2 * 14 - 2 * px("\\.card", "padding") - 2 - 10) / 2; // Phone, the page's edge, the card's inner edge and line, the gap.
  assert.ok(wide >= 72, String(wide));
  assert.doesNotMatch(css, /\.much[^{]*\{[^}]*outline: none/);
});
