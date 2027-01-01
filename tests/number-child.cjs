/* A child alone in Math: a voice and a hand, the first time and after a quiet. Run: node --test tests/number-child.cjs */
"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
const open = require("./fake-page.cjs");

// The screen itself is not needed: toys have a place, and every picture is drawn into nothing.
const nothing = () => {};
const brush = new Proxy({}, { get: () => () => ({ addColorStop: nothing }), set: () => true });
const stubs = {
  "vendor/three-r128.min.js": nothing, "learn-light.js": nothing, "learn-3d.js": nothing, "offline.js": nothing,
  "learn-core.js"(box) {
    const L = box.Learn;
    Object.assign(L, {
      unguide: nothing, guide: () => Promise.resolve(true), cry: nothing, ambience: nothing, meet: nothing, shake: nothing, shout: nothing, hasty: () => false,
      picture: (w) => L.el("img", { src: `learn-art/${w}.webp` }), shell: () => L.el("header"), fit: () => nothing,
      level: (k, max) => Math.min(max, L.get("learn-levels", {})[k]?.level || 1), standing: (k) => L.get("learn-levels", {})[k],
      trip: { asked: false },
      async saySeq(parts) {
        for (const p of parts) if ((await L.say(String(p))) === "canceled") return "canceled";
        return "ended";
      },
    });
  },
  "learn-stage.js"(box) {
    let id = 0;
    box.LearnStage = { create(_, o) {
      box.screen = o; // A test touches the toys as a finger would.
      const s = { W: 390, H: 844, U: 60, horizon: 300, floor: 600, time: 0, view: null, items: [],
        add(w, more) { const it = { w, id: ++id, x: 0.5, y: 0, z: 0.5, size: 1, box: { x: 0, y: 0, w: 60, h: 60 }, ...more }; s.items.push(it); return it; },
        vanish(it) { s.items = s.items.filter((x) => x !== it); }, clear() { s.items = []; },
        place: (it) => ({ x: (it.x ?? 0.5) * 390, y: 500, s: 60 }), groundY: () => 500, load: () => ({ ok: false }) };
      for (const k of ["setWorld", "burst", "joy", "cheer", "fireworks", "eat", "focus", "setInsets"]) s[k] = nothing;
      const frame = () => { s.time += 0.033; o.paint(brush, null, 0.033); box.requestAnimationFrame(frame); };
      box.requestAnimationFrame(frame);
      return s;
    } };
  },
};

const GAMES = ["pop", "feed", "ride", "snow", "same", "tower", "bridge", "jump", "share"];
const page = (kept = {}, w = 390, search = "?menu") => open("numbers", { stubs, kept, w, h: 844, search });
const Play = require("../number-play.js"), Logic = require("../learn-logic.js");
const MOST = { ...Play.MOST, bridge: Logic.BRIDGE_LEVELS, jump: Logic.JUMP_LEVELS, share: Logic.SHARE_LEVELS };
const hand = (p) => p.document.querySelector(".pointing");
const touch = (p) => (p.listeners.pointerdown || []).forEach((f) => f({}));
const cards = (p) => p.$("cards").children;
const heard = (p, from) => p.said.slice(from).join(" ");

test("Math opens in a game, not in a menu: the first thing he meets is said and shown", async () => {
  const p = page({}, 390, "");
  await p.wait(10, () => p.said.includes("look") && hand(p));
  assert.equal(p.$("menu").hidden, true);
  assert.equal(p.$("tray").hidden, false);
  assert.ok(p.said.length > 2 && hand(p), p.said.join(" "));
  assert.deepEqual(p.missing, []);
});
test("the menu names a game by itself, a hand shows its picture, and one tap is in", async () => {
  const p = page();
  await p.wait(10, () => hand(p));
  assert.ok(p.said.length, "a voice");
  assert.equal(p.$("menu").querySelector("h1").hidden, true);
  assert.equal(cards(p).length, GAMES.length);
  assert.ok(cards(p).every((c) => !c.querySelector("small")), "nothing written that is never said");
  touch(p);
  assert.equal(hand(p), null, "his touch takes the hand away");
  const from = p.said.length;
  cards(p)[1].click();
  await p.wait(3);
  assert.match(heard(p, from), /^feed the dragon feed the dragon /, "which game, then what to do");
  assert.deepEqual(p.missing, []);
});

for (const [i, kind] of GAMES.entries())
  test(`${kind}: shown once, and again voice and hand after a quiet`, async () => {
    const p = page();
    touch(p);
    cards(p)[i].click();
    await p.wait(30, () => p.said.includes("look"));
    await p.wait(30, () => p.said.includes("your") && !hand(p));
    assert.deepEqual(p.get("learn-hand"), [kind]);
    assert.ok(p.$("prompt").hidden || p.$("prompt").classList.contains("sr"), "nothing written in front of him");
    let from = p.said.length;
    await p.wait(20, () => hand(p));
    await p.wait(1);
    assert.ok(p.said.length > from, "the sentence again");
    assert.ok(!heard(p, from).includes("look"), "shown only once");
    touch(p);
    assert.equal(hand(p), null);
    await p.wait(60); // Left alone for a minute: nothing breaks, nothing without a recording.
    assert.deepEqual(p.missing, []);
  });

test("shown before: no second showing, and a touch during the first one ends it", async () => {
  let p = page({ "learn-hand": GAMES });
  touch(p);
  cards(p)[0].click();
  await p.wait(6);
  assert.ok(!p.said.includes("look"));
  p = page();
  touch(p);
  cards(p)[3].click();
  await p.wait(30, () => hand(p));
  touch(p);
  const from = p.said.length;
  await p.wait(5);
  assert.equal(hand(p), null);
  assert.ok(!heard(p, from).includes("your"));
});

test("the higher levels: a hand and a voice there too", async () => {
  for (const [i, kind] of GAMES.entries())
    for (let level = 3; level <= MOST[kind]; level++) {
      const p = page({ "learn-levels": { [kind]: { level, run: 0 } } });
      touch(p);
      cards(p)[i].click();
      await p.wait(30, () => p.said.includes("your") && !hand(p));
      await p.wait(20, () => hand(p));
      await p.wait(5);
      assert.deepEqual(p.missing, [], `${kind} ${level}`);
    }
});

// What a child who knows the answer does next, from what stands on the screen.
function move(p, kind) {
  const sum = p.$("sum").children, cells = p.$("sum").querySelectorAll("b"), num = (n) => parseInt(n.textContent, 10), goal = () => num(p.$("sum").querySelector(".goal"));
  const spots = p.box.screen.spots() || [], rods = p.$("rods").children, open_ = p.$("rods").style.visibility !== "hidden";
  const tap = (s) => s && p.box.screen.ondown({ x: s.x + s.w / 2, y: s.y + s.h / 2 }, s.it);
  const press = (n) => rods.find((b) => (b.getAttribute("aria-label") || b.textContent) === String(n))?.click();
  const spot = (re) => spots.find((s) => re.test(s.label));
  if (kind === "pop") {
    const want = cells[0]?.ariaLabel ? Number(cells[0].ariaLabel.match(/\d+/)[0]) : Math.min(...spots.map((s) => Number(s.label.split(" ")[1])));
    return tap(spot(new RegExp(`^balloon ${want}$`)));
  }
  if (kind === "feed") {
    for (const o of p.$("sum").querySelectorAll(".order")) {
      const food = o.getAttribute("data-food"), [want, had] = o.querySelectorAll("b").map(num);
      if (had < want) return tap((want - had >= 10 && spot(new RegExp(`^ten ${food} `))) || spot(new RegExp(`^${food} `)));
    }
    return rods[0]?.click();
  }
  if (kind === "ride") return open_ && rods.length ? press(num(cells[0]) + num(cells[1])) : tap(spots[0]);
  if (kind === "snow") {
    if (open_ && rods.length) return press(num(cells[0]) - num(cells[1]));
    return tap(spot(/^ball/) || spots[0]);
  }
  if (kind === "same") {
    const [a, b] = cells.map(num);
    if (rods.length) return press(Math.abs(a - b));
    return tap(spots[a < b ? 0 : 1]);
  }
  if (kind === "tower") return rods.length ? press(Number(spots[0]?.label.match(/(\d+) blocks/)?.[1])) : tap(spot(/box of blocks/));
  if (kind === "bridge") {
    if (!rods.length) return;
    const to = goal();
    if (!rods[0].getAttribute("aria-label")) return press(to / num(cells.find((c) => !c.names.size)));
    const size = (b) => Number(b.getAttribute("aria-label").match(/\d+/)[0]), laid = cells.filter((c) => !c.names.size).reduce((n, c) => n + num(c), 0);
    if (p.$("rods").names.has("steps")) return rods.find((b) => !b.style.opacity)?.click();
    const free = rods.filter((b) => !b.style.opacity), find = (i, left) => (left === 0 ? [] : i >= free.length || left < 0 ? null : find(i + 1, left - size(free[i]))?.concat(free[i]) || find(i + 1, left));
    return find(0, to - laid)?.at(-1)?.click();
  }
  const signs = p.$("sum").words; // The + − × ÷ → between the numbers: this page keeps loose words apart from the cells.
  if (kind === "jump") {
    if (spot(/^Truck$/)) return tap(spots[0]);
    if (signs === "→") return rods.length ? press(Math.abs(num(cells[1]) - num(cells[0]))) : null;
    const end = num(cells[0]) + (signs[0] === "+" ? 1 : -1) * num(cells[1]) * (signs[1] === "×" ? num(cells[2]) : 1);
    return rods.length ? press(end) : tap(spot(new RegExp(`^Lily pad ${end}$`)));
  }
  if (rods.length && !rods[0].getAttribute("aria-label")) return press(signs[0] === "÷" ? num(cells[0]) / num(cells[1]) : num(cells[0]) * num(cells[1]));
  const plates = spots.map((s) => ({ s, n: Number(s.label.match(/(\d+) on it/)?.[1]) }));
  if (cells[0] && num(cells[0]) === 0) return rods[0]?.click();
  return tap(plates.sort((a, b) => a.n - b.n)[0]?.s);
}
const done = (p) => !p.$("party").hidden || p.$("pips").children.some((i) => i.names.has("on"));

for (const [i, kind] of GAMES.entries())
  test(`${kind}: a puzzle of every level can be done by hand on a small phone, and every word has a voice`, async () => {
    for (let level = 1; level <= MOST[kind]; level++) {
      const p = page({ "learn-levels": { [kind]: { level, run: 9 } }, "learn-hand": GAMES }, 320);
      touch(p);
      cards(p)[i].click();
      let most = 0;
      for (let n = 0; n < 80 && !done(p); n++) {
        await p.wait(1.5);
        if (done(p)) break;
        most = Math.max(most, (p.box.screen.spots() || []).length + p.$("rods").children.length);
        move(p, kind);
        await p.wait(1.5);
      }
      assert.ok(done(p), `${kind} ${level}: ${p.$("sum").textContent} | ${p.$("prompt").textContent}`);
      assert.deepEqual(p.missing, [], `${kind} ${level}`);
      if (["pop", "feed", "ride", "snow", "bridge", "share"].includes(kind)) assert.ok(most <= 14, `${kind} ${level}: ${most} things to touch`);
      assert.ok(p.grades.length && p.grades[0][1], `${kind} ${level}: right the first time`);
    }
  });

// The target is the drawn thing and 10 points around it (the stub's screen: 390 wide, ground from 300 to 600).
for (const [kind, i, hit] of [["pop", 0], ["feed", 1], ["ride", 2], ["snow", 3], ["same", 4], ["tower", 5], ["bridge", 6, { x: 195, y: 400 }], ["jump", 7], ["share", 8]])
  test(`${kind}: empty ground does nothing and counts for nothing; the thing itself answers`, async () => {
    const p = page({ "learn-hand": GAMES });
    touch(p);
    cards(p)[i].click();
    await p.wait(12);
    const picture = () => [p.$("sum").textContent, p.$("rods").children.map((b) => b.style.opacity || "").join(), p.box.screen.spots()?.length].join("|");
    const tap = (at, it) => (touch(p), p.box.screen.ondown(at, it)), before = picture(), graded = p.grades.length;
    // Far from everything, but where a whole side, column or the whole water used to answer.
    for (const at of [{ x: 8, y: 320 }, { x: 382, y: 590 }, { x: 60, y: 200 }]) assert.equal(tap(at), false, `${kind}: ${JSON.stringify(at)}`);
    await p.wait(3);
    assert.equal(picture(), before, kind);
    assert.equal(p.grades.length, graded);
    const spot = p.box.screen.spots()?.[0];
    if (hit) tap(hit);
    else if (kind === "tower") tap({ x: 0, y: 0 }, p.box.screen.spots().find((s) => /box/.test(s.label)).it);
    else if (kind === "pop") { const n = Number(p.$("sum").querySelector("b").ariaLabel?.match(/\d+/)[0]); const b = p.box.screen.spots().find((s) => s.label === `balloon ${n}`) || spot; tap({ x: b.x, y: b.y }, b.it); }
    else tap({ x: spot.x + spot.w / 2, y: spot.y + spot.h / 2 }, spot.it);
    await p.wait(4);
    assert.notEqual(picture(), before, `${kind}: its own thing`);
  });
