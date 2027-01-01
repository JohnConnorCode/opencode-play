/* Around the races: help, the map, a new level, the games of the day, and the garage. Without a browser (tests/fake-page.cjs). */
"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), open = require("./fake-page.cjs"), { race } = open, R = require("../learn-run.js"), Path = require("../learn-path.js");
const met = { met: Path.STEPS.slice(1).flatMap((s) => s.letters) }, at = (road, key) => R.ROADS[road].findIndex(([k]) => k === key);

test("help after a wrong wall: it is counted aloud, letter sounds come one by one, and the word stays his", async () => {
  for (const [road, key, want] of [["numbers", "count5", (q) => Array.from({ length: q.n - 1 }, (_, i) => R.name(i + 1)[0])], ["words", "read1", (q) => Path.sounds(q.key).map((l) => "@" + l)], ["spell", "spell1", (q) => [q.key, q.yes[0]]]]) {
    const p = open("run", { search: `?road=${road}&run=${at(road, key) + 1}&all`, kept: { "learn-path": met } });
    let from = 0, looked = 0;
    p.document.querySelector(".begin").click();
    await race(p, { wrong: (n) => { from = p.said.length; return n < 2; }, help: (q) => { looked++; const heard = p.said.slice(from), line = want(q); assert.ok(line.every((x) => heard.includes(x)), `${key}: ${line} in ${heard}`); if (q.board.show === "word") assert.ok(!heard.includes(q.key)); if (key === "count5") assert.ok(!heard.includes(R.name(q.n)[0]), `the last number stays his: ${heard}`); } });
    assert.equal(looked, 2);
  }
});
test("sounds nobody has recorded yet are tones, and the grown-ups' page says so", async () => {
  const p = open("run", { search: "?road=spell&run=1", sounds: () => false });
  p.document.querySelector(".begin").click();
  await race(p);
  assert.ok(!p.said.some((x) => x[0] === "@"));
  assert.match(require("fs").readFileSync(require("path").join(__dirname, "../next/grownups/index.html"), "utf8"), /Until then every letter makes the same soft knock/);
  assert.ok(p.played.includes("note"));
});
test("he waits: rings name the walls, the hand only ever stands on the right one, and after a wrong wall it comes at once", async () => {
  const p = open("run", { search: `?road=words&run=${at("words", "read1") + 1}&all`, kept: { "learn-path": met, "learn-run": { points: 40, toy: "max", runs: { "numbers:look": [1, 4, 0] } } } }), { run, ride } = p.box.runPage, asks = (i) => () => ride.phase === "ask" && ride.i === i && ride.t > 0.4 && !p.$("walls").hidden;
  p.document.querySelector(".begin").click();
  await p.wait(40, asks(0));
  const rung = new Set();
  for (let n = 0; n < 90 && !p.box.Hand.node; n++) { for (const b of p.$("walls").children) if (b.classList.contains("look")) rung.add(b.wall); await p.wait(0.2); }
  assert.equal(rung.size, run.qs[0].faces.length, "each wall lit up once");
  assert.ok(p.box.Hand.node, "then the hand");
  // The hand shows the drag: it goes across again and again, and ends on the right wall.
  const over = async () => { let there = false; for (let n = 0; n < 27; n++) { await p.wait(0.1); const [x] = p.box.Hand.at(), b = p.$("walls").children.find((w) => w.wall === run.qs[ride.i].right), l = parseFloat(b.style.left); there ||= x > l && x < l + parseFloat(b.style.width); } return there; };
  assert.ok(await over(), "on the right wall");
  p.$("walls").children.find((b) => b.wall === run.qs[0].right).click();
  await p.wait(40, asks(1));
  await p.wait(1.2);
  p.$("walls").children.find((b) => b.wall !== run.qs[1].right).click();
  await p.wait(0.5);
  await p.wait(20, asks(1));
  await p.wait(9, () => p.box.Hand.node);
  assert.ok(p.box.Hand.node && (await over()), "after a wrong wall the hand shows the right one");
  // The road before a wall belongs to it, right beside the truck too; the truck itself does a trick.
  const field = p.$("scene"), box = (b) => ["left", "top", "width", "height"].map((k) => parseFloat(b.style[k])), side = p.$("walls").children.map((b) => ({ b, at: box(b) })).find(({ at: [l, , w] }) => Math.abs(l + w / 2 - p.box.innerWidth / 2) > w / 2);
  if (side) {
    const [l, t, w, h] = side.at, i = ride.i;
    const tap = (x, y) => { field.fire("pointerdown", { clientX: x, clientY: y }); field.fire("pointerup", { clientX: x, clientY: y }); }; // A tap counts when he lets go: before that it may become a drag.
    tap(...p.box.runPage.him()); // Where his truck stands now.
    assert.equal(ride.phase, "ask", "on the truck: a trick, no answer");
    tap(l + w / 2, t + h * 1.5);
    assert.ok(ride.phase !== "ask" && ride.i === i && ride.k === side.b.wall, "on the road before a wall: that wall");
  }
  assert.ok(side, "a wall beside the middle stands");
});
test("the map: three roads, he taps one and it starts; all races by name behind the small button", async () => {
  const p = open("run", {}), page = p.box.runPage;
  await p.wait(1);
  p.$("more").click();
  assert.equal(page.mode, "map");
  assert.ok(!p.box.Hand.node && p.$("begin").hidden);
  const cards = p.document.querySelectorAll(".road");
  assert.equal(cards.length, 4, "and the worlds");
  assert.deepEqual(cards.map((c) => c.querySelectorAll("i").length), [5, 5, 5, 0], "the next steps");
  assert.ok(cards.slice(0, 3).every((c) => c.querySelector(".now")), "one of them is his");
  p.$("map").querySelectorAll(".pill").at(-1).click();
  const list = p.document.querySelector("dialog");
  assert.equal(list.querySelectorAll("button").length, 1 + Object.values(R.ROADS).flat().length);
  const free = () => list.querySelectorAll("button").filter((b) => b.getAttribute("aria-disabled") === "false").length;
  const were = free();
  assert.equal(were, 11 + 19 + 3, "the road is open up to his place");
  // A short touch opens nothing; held, the road up to there is open, and he goes on from it.
  const far = () => list.querySelectorAll("button").filter((b) => !b.disabled)[21];
  far().fire("pointerdown"); await p.wait(0.5); far().fire("pointerup"); await p.wait(2);
  assert.equal(free(), were);
  far().fire("pointerdown"); await p.wait(1.7);
  far().fire("pointerup");
  assert.equal(free(), were + 10);
  assert.deepEqual([p.get("learn-run").ahead, p.get("learn-run").at], [{ numbers: 20 }, { numbers: 20, words: 19, spell: 2 }]); assert.equal(p.get("learn-scale").at.numbers, 6, "in the other games too");
  // Too hard after all: held, an easier one is his place.
  list.querySelectorAll("button")[1 + 6].fire("pointerdown"); await p.wait(1.7);
  assert.equal(p.get("learn-run").at.numbers, 6);
  far().fire("pointerdown"); await p.wait(1.7);
  list.querySelector(".shutit").click();
  assert.equal(p.document.querySelector("dialog"), null);
  assert.match(p.document.querySelectorAll(".road")[0].getAttribute("aria-label"), /race 21 of/);
  p.document.querySelectorAll(".road")[1].click();
  await p.wait(6, () => page.mode === "run" && page.ride.phase === "go");
  assert.equal(page.run.road, "words");
  assert.ok(p.$("map").hidden);
});
test("a new level brings the dragon to the finish line; the next one a new colour", async () => {
  for (const [points, toy, paint] of [[55, "dragon", undefined], [175, "max", "#e23b2e"]]) {
    const p = open("run", { search: "?road=numbers", kept: { "learn-run": { points, toy: "max", runs: {} } } });
    p.document.querySelector(".begin").click();
    await race(p);
    await p.wait(8, () => p.get("learn-run").toy === toy && (paint ? p.get("learn-run").paint.max === paint : p.box.runPage.toy.name === "Fizz"));
    await p.wait(5);
    p.$("done").querySelector(".pill").click();
    await p.wait(1);
    assert.equal(p.box.runPage.mode, "map");
    assert.equal(p.document.querySelectorAll(".toy").filter((b) => !b.disabled).length, points === 55 ? 2 : 2);
  }
});
test("in the games of the day the way on leads to the next one", async () => {
  const p = open("run", { search: "?flow=racen&did=feed", kept: { "learn-flow": null } }), page = p.box.runPage;
  await p.wait(1);
  p.$("begin").click();
  await p.wait(6, () => page.mode === "run");
  assert.equal(page.run.road, "numbers");
  await race(p);
  await p.wait(4, () => !p.$("done").hidden);
  p.$("done").querySelector(".go").click();
  assert.match(p.gone, /^\w+\.html\?flow=\w+&did=/);
});
test("the garage alone: the hand shows the pull, a star, the lever and him, one after the other, and leaves when he touches", async () => {
  const p = open("garage", {}), page = p.box.garagePage, hand = () => p.box.Hand.node;
  await p.wait(6, hand);
  await p.wait(2);
  assert.deepEqual(p.said, ["pull", "this", "way"]);
  p.listeners.pointerdown.forEach((f) => f({}));
  p.$("change").click();
  assert.equal(hand(), null);
  await p.wait(4, () => page.toy.m === 1);
  await p.wait(12, hand);
  await p.wait(2);
  assert.ok(["get", "turn"].includes(p.said[3]), p.said.join(" "));
  await p.wait(30, () => page.shows === 4);
  await p.wait(2);
  assert.deepEqual(p.said.slice(-3), ["tap", "the", "robot"]);
  assert.deepEqual(p.missing, []);
});
test("the garage: he drives the way the finger pulls, stars are counted, a button changes the shape, places and toys change", async () => {
  const p = open("garage", { kept: { "learn-run": { points: 5000, toy: "max", runs: {} } } }), page = p.box.garagePage, field = p.$("scene");
  await p.wait(3, () => page.yard && p.$("veil").classList.contains("off"));
  await p.wait(1);
  const first = page.yard.z;
  field.fire("pointerdown", { clientX: 300, clientY: 500 });
  field.fire("pointermove", { clientX: 300, clientY: 420 });
  await p.wait(2.6);
  assert.ok(page.yard.z < first - 3, "he drove away from us");
  field.fire("pointerup");
  // From star to star, as his finger would send him.
  for (const s of page.yard.stars.filter((q) => q.y < 2).slice(0, 4)) { page.yard.to(s.x, s.z); await p.wait(14, () => s.gone); }
  assert.ok(page.stars >= 4);
  assert.deepEqual(p.said.filter((x) => R.name(1).concat(R.name(2), R.name(3), R.name(4)).includes(x)).slice(0, 4), ["one", "two", "three", "four"]);
  assert.equal(p.$("count").querySelector("b").textContent, String(page.stars));
  page.yard.stop();
  await p.wait(4, () => !page.yard.air && Math.abs(page.yard.v) < 0.1);
  p.$("change").click();
  await p.wait(4, () => page.toy.m === 1);
  await p.wait(3, () => !page.toy.trick);
  p.$("trick").click();
  assert.ok(page.toy.trick, "a trick");
  const others = p.document.querySelectorAll(".toy").filter((b) => !b.disabled);
  assert.ok(others.length >= 2);
  others[1].click();
  assert.notEqual(page.toy.name, "Max");
  assert.equal(p.get("learn-run").points, 5000, "playing costs nothing and brings no points");
  // The lever: as far as his finger goes, forwards and back; let go, it runs to the nearer end. A short touch does all of it.
  const knob = p.$("change"), toy = page.toy, from = toy.m, up = from ? -1 : 1;
  knob.fire("pointerdown", { clientY: 500 }); knob.fire("pointermove", { clientY: 500 - up * 30 });
  await p.wait(1.5);
  assert.ok(Math.abs(toy.m - from) > 0.2 && Math.abs(toy.m - from) < 0.8, `stays where he holds it: ${toy.m}`);
  knob.fire("pointermove", { clientY: 500 - up * 90 }); await p.wait(1);
  assert.equal(toy.m, 1 - from);
  knob.fire("pointermove", { clientY: 500 - up * 12 }); await p.wait(1);
  knob.fire("pointerup"); knob.click(); await p.wait(3);
  assert.equal(toy.m, from, "back to the nearer end, and the touch at the end of a pull changes nothing");
  knob.click(); await p.wait(3);
  assert.equal(toy.m, 1 - from);
  const paint = p.$("paints").children[0];
  paint.click();
  assert.equal(Object.values(p.get("learn-run").paint).length, 1);
  const was = page.yard;
  p.$("place").click();
  await p.wait(3, () => page.yard !== was);
  await p.wait(1);
  assert.deepEqual(p.missing, []);
});
test("the garage: a thumb that lay there and lifts is no tap, a short touch still sends him there", async () => {
  const p = open("garage", {}), page = p.box.garagePage, field = p.$("scene");
  await p.wait(3, () => page.yard && p.$("veil").classList.contains("off"));
  await p.wait(1);
  // In the browser the page hears every finger before the picture does.
  const fire = (t, ms) => { const e = { pointerId: 5, clientX: 60, clientY: 500, timeStamp: ms }; (p.listeners[t] || []).forEach((f) => f(e)); field.fire(t, e); };
  fire("pointerdown", 1000); fire("pointerup", 4000);
  assert.equal(page.yard.goal, null, "he stays");
  fire("pointerdown", 5000); fire("pointerup", 5150);
  assert.ok(page.yard.goal, "he goes there");
});
