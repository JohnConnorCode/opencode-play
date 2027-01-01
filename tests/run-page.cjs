/* Whole races, played through the page itself without a browser (tests/fake-page.cjs). Run: node --test tests/run-page.cjs, or only one road: ROAD=words node --test … */
"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), open = require("./fake-page.cjs"), { race } = open, R = require("../learn-run.js"), Path = require("../learn-path.js");
const met = { met: Path.STEPS.slice(1).flatMap((s) => s.letters) }, at = (road, key) => R.ROADS[road].findIndex(([k]) => k === key);

for (const [road, key] of [["numbers", "count10"], ["numbers", "load5"], ["numbers", "load1000"], ["numbers", "take5"], ["numbers", "to100"], ["numbers", "bigger1000"], ["numbers", "find20"], ["numbers", "share"], ["numbers", "takeones"], ["numbers", "to10000"], ["words", "noise1"], ["words", "riddle1"], ["words", "same1"], ["words", "little2"], ["words", "line2"], ["spell", "little1"], ["words", "hear1"], ["words", "letters2"], ["words", "read2"], ["words", "seek1"], ["words", "rhyme2"], ["spell", "first1"], ["spell", "spell2"], ["spell", "middle3"]]) if (!process.env.ROAD || process.env.ROAD === road) test(`a whole race: ${road} ${key}`, async () => {
  const i = at(road, key), p = open("run", { search: `?road=${road}&run=${i + 1}&all`, kept: { "learn-path": met } }), page = p.box.runPage, early = [];
  // What he should read or find by himself is never said before he has found it.
  const secret = (q) => (q.board.show === "line" ? [q.board.words[1], q.board.words[4]] : ["word", "print"].includes(q.board.show) || q.say.some((s) => s[0] === "!" || s.length > 24) ? [q.key] : road === "numbers" && !["count", "path", "groups", "bigger", "load"].includes(q.help) ? [R.name(q.n).join()] : []);
  p.onsay = (part) => { const { run, ride } = p.box.runPage, q = run?.qs[ride.i]; if (q && ["ask", "hit", "back"].includes(ride.phase) && secret(q).includes(part)) early.push([ride.i, part]); };
  p.document.querySelector(".begin").click();
  const walls = await race(p, { wrong: (n) => n % 3 === 1 });
  assert.deepEqual(early, [], "nothing is given away");
  assert.deepEqual(p.missing, [], "every line has a recording");
  assert.equal(walls, page.run.qs.length);
  assert.equal(p.grades.length, walls);
  assert.equal(p.grades.filter((g) => g[1]).length, page.run.good);
  await p.wait(4, () => !p.$("done").hidden && page.mode === "end");
  await p.wait(2);
  const s = p.get("learn-run");
  assert.ok(s.points >= 40 && s.runs[R.key(road, i)][0] === 1, JSON.stringify(s));
  assert.equal(p.$("points").textContent, s.points.toLocaleString("en-US"));
  assert.equal(p.document.querySelectorAll(".on").length, R.stars(s, R.key(road, i)), "the stars are lit");
  assert.equal(p.awards.length, 1);
  // What it showed about him is kept.
  const know = p.get("learn-know") || {}, asked = new Set(page.run.qs.flatMap((q) => q.know || []));
  assert.deepEqual(new Set(Object.keys(know)), asked);
  // The way on is the next race.
  p.$("done").querySelector(".go").click();
  await p.wait(6, () => page.mode === "run" && page.ride.phase === "go");
  assert.ok(p.$("done").hidden);
});

if (!process.env.ROAD || process.env.ROAD === "words") test("today's race: a star on the map while something waits; played, it is gone", async () => {
  const day = Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5), know = { "l:m": [0, 1, 2, "words:letters2", 0], "n:take5": [0, 1, 2, "numbers:take5", 0], "s:dog": [0, 1, 2, "spell:spell2", 0], "r:cat": [1, 1, 2, "words:read2", 0], "h:cow": [2, 1, 2, "words:noise1", 0], "n:to100": [1, 1, 2, "numbers:to100", 0] };
  const p = open("run", { search: "?map", kept: { "learn-path": met, "learn-know": know } }), page = p.box.runPage, star = () => p.document.querySelector(".star");
  await p.wait(1);
  star().click();
  await p.wait(6, () => page.mode === "run" && page.ride.phase === "go");
  assert.equal(page.run.road, "mix");
  assert.equal(p.document.querySelector("#flags").children.length, 6, "a word to spell is one of six");
  const walls = await race(p, { wrong: (n) => n === 0 });
  assert.equal(walls, 8);
  assert.deepEqual(p.missing, []);
  assert.deepEqual(new Set(p.grades.map((g) => g[0])), new Set(["racen", "racer", "races"]), "each counts where it belongs");
  await p.wait(4, () => !p.$("done").hidden && page.mode === "end");
  await p.wait(2);
  const now = p.get("learn-know");
  assert.equal(Object.values(now).filter((v) => v[1] === day).length, 6, JSON.stringify([day, now]));
  assert.equal(Object.values(now).filter((v) => !v[0]).length, 1, "one wrong wall");
  for (const id in know) assert.equal(now[id][3], know[id][3], "it still knows where he met it");
  assert.deepEqual(p.get("learn-run").runs["mix:today"].slice(0, 1), [1]);
  p.$("done").querySelector(".go").click();
  await p.wait(6, () => page.mode === "run" && page.ride.phase === "go");
  assert.notEqual(page.run.road, "mix", "then the roads go on");
  p.box.runPage.map();
  assert.deepEqual([page.mode, star()], ["map", null]);
});

if (!process.env.ROAD || process.env.ROAD === "words") test("a world he picks: its things are shadows, he races for them, and then they stand in his album", async () => {
  const p = open("run", { search: "?map", kept: { "learn-path": met } }), page = p.box.runPage, map = p.$("map"), Worlds = require("../data/learn-worlds.js");
  await p.wait(1);
  map.querySelectorAll(".road").at(-1).click();
  assert.equal(map.querySelectorAll(".world").length, Worlds.length);
  map.querySelectorAll(".world")[3].click();
  const things = () => map.querySelectorAll(".thing"), shut = () => things().filter((b) => b.names.has("shut")).length, all = Worlds[3].words.length;
  assert.deepEqual([things().length, shut()], [all, all]);
  let said = p.said.length;
  things()[0].click();
  await p.wait(1);
  assert.equal(p.said.length, said, "a shadow does not say what it is");
  for (let n = 1; n <= 2; n++) {
    map.querySelector(".go").click();
    await p.wait(8, () => page.mode === "run" && page.ride.phase === "go");
    assert.equal(p.$("flags").children.length, 6);
    const before = p.get("learn-know") || {}, asked = page.run.qs.flatMap((q) => q.know), walls = await race(p, { wrong: (i) => i === 2 });
    assert.equal(walls, page.run.qs.length);
    await p.wait(4, () => !p.$("done").hidden && page.mode === "end");
    await p.wait(2);
    const run = p.get("learn-run"), fresh = new Set(asked.map((id) => id.slice(2)).filter((w) => !["h:", "r:", "s:"].some((k) => before[k + w])));
    assert.equal(run.runs["world:sea"][0], n);
    assert.ok(run.points >= n * 60, `new things pay in full, also twice a day: ${run.points}`);
    p.$("done").querySelector(".go").click();
    said = p.said.length;
    await p.wait(7);
    assert.deepEqual(p.said.slice(said), [...fresh], "each new one comes to life and says its name");
    assert.equal(shut(), all - new Set(Object.keys(p.get("learn-know")).map((id) => id.slice(2))).size);
  }
  // A touch says the name, a second one something about it.
  const left = shut();
  said = p.said.length;
  const cat = things().find((b) => b.getAttribute("aria-label") === "whale");
  for (let i = 0; i < 2; i++) { cat.click(); await p.wait(1); }
  assert.deepEqual(p.said.slice(said), ["whale", require("../data/learn-facts.js").whale]);
  assert.deepEqual(p.missing, []);
  // The arrow beside the house: to the worlds, to the races; there it ends. The house is always there.
  for (const label of ["All worlds", "All races"]) { assert.equal(p.$("back").getAttribute("aria-label"), label); p.$("back").click(); }
  assert.ok(p.$("back").hidden && p.document.querySelector(".way-home").href === undefined && p.document.querySelector(".way-home").getAttribute("href") === "index.html");
  assert.equal(map.querySelectorAll(".road").length, 4);
  assert.equal(map.querySelectorAll(".road").at(-1).textContent, String(all - left), "so many things found");
});

if (!process.env.ROAD || process.env.ROAD === "words") test("new letters: after a good race they are his, in the lessons too", async () => {
  const two = Path.STEPS[1].letters, i = at("words", "meet3"), p = open("run", { search: `?road=words&run=${i + 1}&all`, kept: { "learn-scale": { v: 1, at: { reading: 3 } }, "learn-path": { met: two, newest: "dock", last: { dock: 1 }, metDay: 1 } } });
  p.document.querySelector(".begin").click();
  let boards = 0;
  await race(p, { wrong: (n) => n === 1, help(q, n) { boards++; assert.equal(p.box.runPage.run.boards[n].group.userData.show.visible, true, "the letter stands there to compare"); } });
  assert.equal(boards, 1);
  await p.wait(4, () => !p.$("done").hidden);
  const l = p.get("learn-path");
  assert.deepEqual([l.newest, l.last], ["dock", { dock: 1 }], "nothing else is touched");
  assert.deepEqual(l.met, [...two, "e", "r", "ss", "gg"]);
  assert.ok(l.metDay > 1000 && !("today" in l));
  assert.deepEqual(p.missing, []);
  p.$("done").querySelector(".go").click();
  await p.wait(6, () => p.box.runPage.mode === "run");
  assert.notEqual(p.box.runPage.run.i, i, "no more new ones today");
});

if (!process.env.ROAD || process.env.ROAD === "numbers") test("who only does what the hand shows, the same pull or a tap at the very place, gets the right wall: wherever it is and wherever the truck stands", async () => {
  const seen = new Set();
  for (const [run, w, h] of [[1, 390, 664], [2, 844, 340], [3, 1100, 700], [6, 390, 664], [8, 320, 568], [10, 1100, 700], [12, 844, 340], [14, 390, 664], [16, 820, 1180], [18, 390, 664]]) {
    const p = open("run", { search: `?road=numbers&run=${run}&all`, w, h }), page = p.box.runPage, field = p.$("scene"), near = (n, most) => p.wait(most, n).catch(() => {});
    p.document.querySelector(".begin").click();
    for (;;) {
      await p.wait(40, () => page.mode === "end" || (page.ride.phase === "ask" && page.ride.t > 0.4 && !p.$("walls").hidden)); if (page.mode === "end") break;
      const { ride } = page, i = ride.i, q = page.run.qs[i], from = ride.x; if (q.faces.length < 2) break; // Numbers are built there: nothing to steer.
      await p.wait(45, () => p.box.Hand.node); const pulls = p.document.body.classList.contains("drag"), xs = []; let y = 0; await near(() => { const a = p.box.Hand.at(); if (a) { xs.push(a[0]); y = a[1]; } return false; }, 2.7);
      const cut = xs.findIndex((x, j) => j && Math.abs(x - xs[j - 1]) > 30), a = cut > 0 ? xs[cut] : xs[0], way = pulls ? (cut > 0 ? xs[cut - 1] : xs.at(-1)) - a : 0, at = (x) => ({ pointerId: 1, clientX: x, clientY: y }); let n = 0;
      assert.ok(Math.min(a, a + way) > 8 && Math.max(a, a + way) < w - 8, `the hand stays in the picture: ${a} to ${a + way} of ${w}`);
      field.fire("pointerdown", at(a)); await p.wait(3, () => { n++; if (pulls) field.fire("pointermove", at(a + (way * Math.min(n, 15)) / 15)); return n >= 16; }); field.fire("pointerup", at(a + way));
      await near(() => ride.phase !== "ask", 4); assert.notEqual(ride.phase, "ask", `${pulls ? "the pull" : "the tap"} counts`); await near(() => ride.i !== i || ride.dead[i].size || page.mode === "end", 9);
      const place = `${q.faces.length} walls, the right one ${q.right + 1}, the truck at ${from.toFixed(1)}`; assert.equal(ride.dead[i].size, 0, place); seen.add(`${q.faces.length}: ${q.right + 1} from ${Math.sign(Math.round(from))}`);
    }
  }
  for (const right of [1, 2, 3]) for (const from of [-1, 0, 1]) assert.ok(seen.has(`3: ${right} from ${from}`), `3 walls, right ${right}, truck ${from}: ${[...seen]}`);
  for (const right of [1, 2]) assert.ok(seen.has(`2: ${right} from 0`) || seen.has(`2: ${right} from 1`), `2 walls, right ${right}: ${[...seen]}`);
});

if (!process.env.ROAD || process.env.ROAD === "numbers") test("a child alone: the robot stands there, voice and hand show what to do; one touch and he folds into the truck; who waits gets help", async () => {
  const p = open("run", {}), page = p.box.runPage, hand = () => p.box.Hand.node;
  await p.wait(2);
  assert.deepEqual([page.mode, page.run.road, R.ROADS.numbers[page.run.i][0], page.toy.m], ["ready", "numbers", "look", 1]);
  assert.deepEqual(p.said, ["tap", "the", "robot"]);
  assert.ok(hand() && !p.$("begin").hidden);
  await p.wait(8);
  assert.equal(p.said.length, 6, "said again while he waits");
  const from = p.said.length;
  p.$("begin").click();
  assert.equal(hand(), null, "he did it, so the hand goes");
  await p.wait(8, () => page.ride.phase === "go");
  assert.equal(page.toy.m, 0, "a truck before he drives");
  assert.deepEqual(p.said.slice(from), ["ready", "go"]);
  // The first wall is demonstrated if he waits. It is supported practice. At the second it waits: the question again, then the right wall.
  const ask = () => p.wait(30, () => page.ride.phase === "ask" && page.ride.t > 0.5), touch = () => [...p.$("walls").children].find((b) => b.wall === page.run.qs[page.ride.i].right).click();
  await ask();
  await p.wait(5, hand);
  touch();
  await p.wait(6, () => page.ride.i === 1);
  assert.equal(page.run.good, 0);
  await ask();
  await p.wait(4);
  assert.equal(hand(), null, "now he tries by himself");
  const said = p.said.length, quiet = await p.wait(6, hand); // With the four seconds above: the walls light up, and the hand is there after about seven quiet ones.
  assert.ok(page.run.qs[1].shown && quiet > 1.5 && quiet < 5.5, `${quiet} s`);
  await p.wait(1.5);
  assert.ok(p.said.length > said, "and it is said again");
  // His touch sends it away at once, and seven quiet seconds bring it back.
  p.listeners.pointerdown.forEach((f) => f({ pointerId: 7, target: p.$("scene") }));
  assert.equal(hand(), null, "gone the moment he touches");
  const back = await p.wait(11, hand);
  assert.ok(back > 6.5 && back < 9.5, `${back} s`);
  touch();
  assert.equal(hand(), null);
  await p.wait(6, () => page.ride.i === 2);
  assert.equal(page.run.good, 0, "a wall he was shown is not one he knew");
  await race(p);
  await p.wait(6, () => !p.$("done").hidden);
  await p.wait(9, hand);
  await p.wait(1);
  assert.deepEqual(p.said.slice(-2), ["lets", "go"], "and the hand shows the way on");
  p.$("done").querySelector(".go").click();
  await p.wait(8, () => page.mode === "run" && page.ride.phase === "go");
  assert.equal(page.run.road, "words", "the roads take turns");
  assert.deepEqual(p.missing, []);
});

if (!process.env.ROAD || process.env.ROAD === "spell") test("on a phone held upright the board is higher, what stands on it is bigger, and it stays inside", () => {
  const p = open("run", { w: 390, h: 844, kept: { "learn-path": met } }), S = p.box.LessonScene, T = p.box.THREE, pic = () => S.road.good("ball", "#ff7a45"), out = [], size = new T.Vector3(); let bigger = 0, all = 0;
  for (const road of ["numbers", "words", "spell"]) for (let i = 0; i < R.ROADS[road].length; i++) {
    const id = R.ROADS[road][i][0]; if (/^meet[3-9]/.test(id)) continue; // The boards of meet2: only who has not met those letters gets these.
    S.road.forget();
    const qs = R.make(road, i, { store: id === "meet2" ? {} : { met: met.met }, can: () => true }), track = S.road.track(qs.slice(0, 2).map((q) => ({ faces: q.faces.map(() => null), board: S.road.board(q.board, { pic, name: R.name, sounds: Path.sounds }).group })));
    for (const yes of [false, true]) {
      track.tall(yes); track.group.updateMatrixWorld(true);
      track.rows.forEach(({ board: b }, n) => {
        const low = new T.Box3().setFromObject(b.frames[+yes].children[0] || b.frames[+yes]), content = b.children.find((c) => !b.frames.includes(c));
        content.userData.load?.(qs[n].n); track.group.updateMatrixWorld(true);
        const c = new T.Box3().setFromObject(content), high = [2.75, 4.4][+yes] / 2, y = b.getWorldPosition(new T.Vector3()).y;
        if (c.isEmpty()) return;
        c.getSize(size); all++; if (yes && b.k > 1.25) bigger++;
        if (size.x > 8.5 || c.max.y > y + high + 0.12 || c.min.y < y - high - 0.12) out.push(`${road} ${R.ROADS[road][i][0]} ${yes ? "upright" : "sideways"}: ${size.x.toFixed(1)} wide, ${(c.max.y - y).toFixed(2)} up, ${(y - c.min.y).toFixed(2)} down`);
        assert.ok(b.frames[+yes].visible && !b.frames[+!yes].visible && low);
      });
    }
  }
  assert.deepEqual([...new Set(out)], []);
  assert.ok(bigger > all / 5, `${bigger} of ${all} are bigger`);
});

if (!process.env.ROAD || process.env.ROAD === "numbers") test("a whole first race with nothing but a finger that drags: the hand shows it, the wall answers, the truck goes by itself after he leaves it there", async () => {
  const p = open("run", {}), page = p.box.runPage, field = p.$("scene"), css = require("node:fs").readFileSync(require("node:path").join(__dirname, "../run.css"), "utf8"), PER = 70;
  assert.match(css, /#walls button \{[^}]*pointer-events: none/, "a drag may begin on a wall: the finger goes through to the picture");
  p.document.querySelector(".begin").click();
  // So many points to the side, a little every picture, from the middle of the picture.
  const drag = async (points, how) => {
    const id = 1, at = (x, y) => ({ pointerId: id, clientX: x, clientY: y });
    let n = 0;
    field.fire("pointerdown", at(550, 500));
    await p.wait(2, () => { n++; field.fire("pointermove", at(550 + (points * Math.min(n, 15)) / 15 + (how === "wobbly" && n < 15 ? (n % 2 ? 3 : -3) : 0), 500)); return n >= 16; });
    field.fire("pointerup", at(550 + points, 500));
  };
  let walls = 0;
  for (;;) {
    await p.wait(40, () => page.mode === "end" || (page.ride.phase === "ask" && page.ride.t > 0.4 && !p.$("walls").hidden));
    if (page.mode === "end") break;
    const { ride, run } = page, i = ride.i, q = run.qs[i], x = () => run && [...p.$("walls").children].find((b) => b.wall === q.right);
    assert.ok(x(), "the right wall stands");
    if (!walls) {
      await p.wait(6, () => p.box.Hand.node);
      assert.ok(p.document.body.classList.contains("drag"), "the hand shows a drag, not a tap");
      assert.ok(p.said.includes("move"), "and the voice says it");
    }
    const k = q.right, wall = (-(q.faces.length - 1) / 2 + k) * 2.75, far = (wall - ride.x) * PER;
    if (Math.abs(far) > 40) await drag(far, walls % 2 ? "wobbly" : "plain");
    else { await drag(far + 160); await drag(-160); }
    assert.equal(p.box.Hand.node, null, "he drags, the hand goes");
    await p.wait(1.5, () => p.$("walls").hidden || [...p.$("walls").children].some((b) => b.classList.contains("near")));
    await p.wait(3, () => ride.phase !== "ask" || ride.i !== i);
    walls++;
    assert.ok(Math.abs(ride.x) <= 3.5);
  }
  assert.equal(walls, page.run.qs.length);
  assert.equal(page.run.good, walls - 1, "all but the demonstration were independent");
  assert.deepEqual(p.missing, []);
});

if (!process.env.ROAD || process.env.ROAD === "numbers") test("a thumb that lay there and lifts is no tap: the truck does not go; a short touch still counts", async () => {
  const p = open("run", {}), page = p.box.runPage, field = p.$("scene");
  p.document.querySelector(".begin").click();
  await p.wait(30, () => page.mode === "run" && page.ride.phase === "ask" && page.ride.t > 0.5 && !p.$("walls").hidden);
  // In the browser the page hears every finger before the picture does.
  const fire = (t, ms) => { const e = { pointerId: 5, clientX: 60, clientY: 700, timeStamp: ms }; (p.listeners[t] || []).forEach((f) => f(e)); field.fire(t, e); };
  fire("pointerdown", 1000); fire("pointerup", 4000);
  await p.wait(1);
  assert.deepEqual([page.ride.phase, p.$("walls").hidden], ["ask", false], "nothing was chosen");
  fire("pointerdown", 5000); fire("pointerup", 5150);
  await p.wait(3, () => page.ride.phase !== "ask");
});

test("the start waits for a tap or drag, even beside a resting thumb", async () => {
  for (const drag of [false, true]) {
    const p = open("run", {}), page = p.box.runPage, field = p.$("scene");
    const fire = (type, pointerId, x, timeStamp, width = 24) => {
      const e = { pointerId, clientX: x, clientY: 400, timeStamp, width, height: width };
      (p.listeners[type] || []).forEach((f) => f(e)); field.fire(type, e);
    };
    fire("pointerdown", 1, 25, 100, 150); fire("pointerup", 1, 25, 200, 150);
    fire("pointerdown", 2, 25, 300); fire("pointermove", 2, 28, 1800); fire("pointerup", 2, 28, 1900);
    fire("pointerdown", 3, 30, 2000); fire("pointerdown", 4, 230, 3400);
    assert.equal(page.mode, "ready");
    if (drag) fire("pointermove", 4, 260, 3500);
    else fire("pointerup", 4, 230, 3500);
    assert.equal(page.mode, "run");
  }
});
