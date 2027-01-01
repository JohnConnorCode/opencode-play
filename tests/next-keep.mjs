import test from "node:test";
import assert from "node:assert/strict";
import { Keep } from "../next/engine/keep.js";
import { SKILLS, names, rules, top } from "../next/engine/levels.js";

const box = (start = {}) => { const m = new Map(Object.entries(start)); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), m }; };

test("his stars and what he knew come along, and the old notes stay as they were", () => {
  const old = { "kid-stars": "42", "learn-know": '{"r:cat":[3,20800,20804],"s:dog":[1,20808,20809],"l:s":[0,20808,20809]}', "learn-week": '{"20809":{"spell":[14,11,1],"bridge":[4,4]}}', "learn-spell": '{"pig":{"n":2,"gap":2,"due":20811}}' };
  const s = box(old), k = new Keep(s, () => 20810);
  assert.equal(k.data.stars, 42);
  assert.deepEqual([k.knows("read", "cat"), k.knows("spell", "dog"), k.knows("sound", "s"), k.knows("spell", "pig"), k.knows("read", "leg")], ["knows", "learning", "hard", "learning", "new"]);
  assert.deepEqual(k.report().week.skill, { spell: [11, 1, 2], count: [4, 0, 0] });
  k.star("gus", "read");
  assert.equal(s.getItem("kid-stars"), "43");
  for (const x of ["learn-know", "learn-week", "learn-spell"]) assert.equal(s.getItem(x), old[x]);
  assert.equal(new Keep(s, () => 20811).data.stars, 43, "the second visit reads the new notes, not the old ones again");
});
test("he starts with small numbers, and what the earlier games knew of him takes him further", () => {
  const start = (levels) => { const k = new Keep(box({ "learn-levels": JSON.stringify(levels) }), () => 100); return names.map((s) => k.level(s)).join(" "); };
  assert.equal(names.join(" "), "sound read spell count ear know"); assert.equal(start({}), "1 1 1 1 1 1");
  assert.equal(start({ spell: { level: 4, run: 2 }, bridge: { level: 4, run: 1 }, pop: { level: 1 }, match: { level: 2 } }), "4 3 6 7 3 1");
  assert.equal(start({ bridge: { level: 99 }, spell: 7, match: null, rhyme: { level: "x" } }), "1 1 6 9 1 1", "broken notes do no harm");
  for (const bad of ["null", "[]", "3", "{"]) assert.equal(new Keep(box({ "learn-levels": bad }), () => 1).level("count"), 1);
  assert.equal(new Keep(box({ "aury-keep": '{"v":1,"level":{"read":5,"spell":3},"stars":2}' }), () => 100).level("read"), 5, "what this app had written down counts as well");
  const s = box({ "learn-levels": '{"bridge":{"level":4,"run":0}}' }), k = new Keep(s, () => 100); k.tried({ skill: "count", item: "9", right: true }); assert.equal(s.getItem("learn-levels"), '{"bridge":{"level":4,"run":0}}');
  assert.equal(new Keep(s, () => 101).level("count"), k.level("count")); assert.equal(JSON.parse(s.getItem("learn-scale")).at.numbers, 6, "one scale for the earlier games and these");
});
test("the week of the app before counts for the right skill", () => {
  const k = new Keep(box({ "learn-week": '{"20809":{"gift":[5,4],"rhyme":[3,2,1],"ride":[2,2],"road":[9,9],"races":[4,3]}}' }), () => 20810);
  assert.deepEqual(k.report().week.skill, { read: [4, 0, 1], spell: [3, 0, 1], count: [2, 0, 0], ear: [2, 1, 0] });
});
test("every try is written down: alone, with help, missed", () => {
  const k = new Keep(box(), () => 100);
  k.tried({ game: "gus", skill: "read", item: "leg", right: false });
  k.tried({ game: "gus", skill: "read", item: "leg", right: true, helped: true });
  k.tried({ game: "gus", skill: "read", item: "leg", right: true });
  const r = k.report();
  assert.deepEqual(r.week.skill.read, [1, 1, 1]);
  assert.deepEqual([r.skills.read.tries, r.skills.read.alone, r.skills.read.helped, r.skills.read.missed], [3, 1, 1, 1]);
  assert.deepEqual(r.week.fresh, ["read:leg"]);
  assert.equal(r.week.games.gus.tries, 3);
  assert.throws(() => k.tried({ skill: "reading", right: true }), /no such skill/);
});
test("up while he does it alone, down when he misses, help changes nothing, and a grown-up can hold it", () => {
  const k = new Keep(box(), () => 100), go = (right, helped) => k.tried({ skill: "count", item: "4", right, helped }), at = () => k.level("count"); k.setLevel("count", 1);
  assert.equal(at(), 1); for (let i=0;i<5;i++) assert.equal(go(true).up, false); assert.equal(go(true).up, true); const up = at(); assert.ok(up > 1); for (let i = 0; i < 5; i++) go(true, true); assert.equal(at(), up, "with help: this is his level");
  assert.equal(go(false).down, true); assert.ok(at() < up); for (let i = 0; i < 9; i++) go(false); assert.equal(at(), 1, "never under the first");
  k.setLevel("count", 5, true); for (let i = 0; i < 9; i++) go(i % 3 > 0); assert.equal(at(), 5); assert.equal(k.report().skills.count.stay, true); k.setLevel("count", 99, false); assert.equal(at(), top("count")); assert.equal(k.report().skills.count.stay, false);
  for (let n = 1; n <= top("count"); n++) assert.equal(k.setLevel("count", n), n, "every level can be set");
});
test("until his level is found the steps are long, after a miss they are short; skills of one scale move together, others do not", () => {
  const k = new Keep(box(), () => 100), go = (skill, right) => k.tried({ skill, item: "x", right });
  const was = names.map((s) => k.level(s)); for (let i=0;i<3;i++) go("count", true); assert.equal(k.report().skills.count.found, false); assert.ok(k.level("count") > was[3]); go("count", false); go("count", false); assert.equal(k.report().skills.count.found, true);
  assert.deepEqual([k.level("read"), k.level("spell")], [was[1], was[2]], "numbers say nothing about reading"); for (let i=0;i<6;i++) go("read", true); assert.ok(k.level("sound") > was[0], "who reads harder words knows more letters"); for (let i = 0; i < 40; i++) go("spell", true); assert.equal(k.level("spell"), top("spell"));
  const at = k.level("count"); let n = 0; while (k.level("count") === at && n < 20) { go("count", true); n++; } assert.ok(n >= 3 && n <= 12, "from here on it takes a few in a row: " + n);
});
test("stars of each game, and stars from days on which the version before was back", () => {
  const s = box(), k = new Keep(s, () => 100); k.star("gus", "read"); k.star("gus", "read"); k.star("gus", "ship"); assert.deepEqual([k.stars("gus"), k.stars("gus", "read"), k.stars("gus", "ship"), k.stars("gus", "way")], [3, 2, 1, 0]);
  s.setItem("kid-stars", "7"); const again = new Keep(s, () => 101); assert.equal(again.data.stars, 7); assert.equal(again.data.old, 4); again.star("gus", "way"); assert.equal(s.getItem("kid-stars"), "8"); assert.equal(new Keep(s, () => 102).data.stars, 8);
});
test("known is: alone on three different days; a miss starts over; twice on one day is once", () => {
  let day = 100; const k = new Keep(box(), () => day), go = (right) => k.tried({ skill: "read", item: "fan", right });
  go(true); go(true); assert.equal(k.knows("read", "fan"), "learning");
  day++; go(true); day++; assert.equal(go(true).sure, true); assert.equal(k.knows("read", "fan"), "knows");
  assert.deepEqual(k.due("read"), []); day += 4; assert.deepEqual(k.due("read"), ["fan"]);
  go(false); assert.notEqual(k.knows("read", "fan"), "knows"); day++; assert.deepEqual(k.due("read"), ["fan"]);
});
test("one job, one star, for good; gifts too; examples are shown once", () => {
  const s = box(), k = new Keep(s, () => 100);
  assert.deepEqual([k.star("gus", "read"), k.star("gus", "read"), k.star("gus", "count")], [true, false, true]);
  assert.deepEqual([k.gift("gus", "horn"), k.gift("gus", "horn")], [true, false]);
  assert.deepEqual([k.once("gus:pull"), k.once("gus:pull")], [true, false]);
  const again = new Keep(s, () => 101);
  assert.deepEqual([again.own("gus").stars, again.own("gus").gifts, again.data.stars], [["read", "count"], ["horn"], 3]);
  assert.equal(again.stars("gus"), 3, "the second one of the same job counts");
});
test("minutes and weeks: this week against the last, day by day", () => {
  let day = 100; const k = new Keep(box(), () => day);
  k.minutes("gus", 300); day = 108; k.minutes("gus", 90); k.minutes("gus", 90); k.tried({ skill: "ear", right: true });
  const r = k.report();
  assert.deepEqual([r.week.minutes, r.last.minutes, r.week.played, r.days.length, r.days.at(-1).minutes], [3, 5, 1, 14, 3]);
});
test("broken notes never stop a game", () => {
  for (const bad of ["", "null", "[]", "{", '{"v":9}', '"x"']) assert.equal(new Keep(box({ "aury-keep": bad, "learn-know": bad, "kid-stars": bad }), () => 1).level("read"), 1);
  const shut = { getItem() { throw new Error("no"); }, setItem() { throw new Error("no"); } }; const k = new Keep(shut, () => 1);
  assert.equal(k.tried({ skill: "read", item: "leg", right: true }).first, true);
});
test("every level has a name and an example a grown-up can read", () => {
  for (const s of names) { assert.ok(top(s) >= 4); SKILLS[s].levels.forEach((l, i) => { assert.ok(l.name && l.like, s + i); assert.equal(rules(s, i + 1).level, i + 1); }); }
});
