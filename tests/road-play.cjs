/* Letter road. Run: node --test tests/road-play.cjs */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const P = require("../road-play.js"), paths = P.roads, root = path.join(__dirname, "..");
const DT = 1 / 30;
function table(level, mine, { voice = "ended", W = 390, H = 844, guide } = {}) {
  const heard = [], wrote = [], done = [], waiting = [], shown = [];
  let clock = 0;
  const c = new Proxy({}, { get: () => () => {}, set: () => true });
  const stage = { W, H, floor: H - 130, U: W / 4, horizon: 300, burst() {}, joy() {}, cheer() {}, clear() {}, load: () => ({ width: 10, height: 10 }), add: (w, m) => ({ w, ...m }) };
  const say = (w, o = {}) => {
    waiting.splice(0).forEach((x) => x.done("canceled"));
    heard.push(o.letter ? "@" + o.letter : w);
    if (voice === "failed") return Promise.resolve("failed");
    return new Promise((ok) => voice === "hangs" || waiting.push({ at: clock + 0.4, done: (end = "ended") => ok(end) }));
  };
  const g = P.game({ guide: guide && (async (steps) => { steps.forEach((x) => (shown.push([x.say?.join(" ") || "", x.at?.()]), x.tap?.())); return true; }), stage, say, sfx() {}, prompt() {}, pips() {}, tell: (f) => f(), wrote: (...a) => wrote.push(a), done: (...a) => done.push(a) });
  const t = {
    g, heard, wrote, done, shown, floor: stage.floor, get q() { return g.state; },
    async wait(s) {
      for (let i = 0; i < s / DT; i++) {
        clock += DT;
        for (const x of waiting.splice(0)) x.at <= clock ? x.done() : waiting.push(x);
        g.frame(c, DT);
        for (let k = 0; k < 8; k++) await null;
      }
    },
    // Drives one letter by drags only, a finger that wobbles. off: how far from the car it starts, in points. It may lie anywhere.
    async drive(jump = 5, wobble = 3, { off = [0, 0], frames = 1 } = {}) {
      const { roads, c: letter } = t.q;
      for (const road of roads) {
        await t.wait(0.5);
        const at = (p, n = 0) => { const [x, y] = g.out(p); return [x + off[0] + Math.sin(n) * wobble, y + off[1] + Math.cos(n) * wobble]; };
        g.down(1, ...at(road[0]));
        for (let j = 0; j < road.length; j += jump) { g.move(1, ...at(road[j], j)); await t.wait(DT * frames); }
        // The last bit: on a little further the way the road ends.
        const a = road.at(-6) || road[0], b = road.at(-1), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
        for (let k = 0; k <= 4; k++) { g.move(1, ...at([0, 1].map((n) => b[n] + ((b[n] - a[n]) / L) * k * 2))); await t.wait(DT * 3); }
        g.lift(1);
        await t.wait(0.5);
      }
      return letter;
    },
  };
  g.start(level, mine);
  return t;
}

test("three different letters, none from the last round, each with a toy that begins with it", () => {
  for (let level = 1; level <= P.LEVELS; level++) {
    const before = [];
    for (let i = 0; i < 100; i++) {
      const l = P.letters(level, before);
      assert.equal(new Set(l).size, 3);
      assert.ok(l.every((c) => c && !before.slice(-3).includes(c)));
      before.push(...l);
    }
  }
  const window = {};
  new Function("window", fs.readFileSync(path.join(root, "data/learn-voice-manifest.js"), "utf8"))(window);
  for (const c of [...new Set(P.POOL.join(""))]) if (c !== "i") assert.equal(P.TOY[c]?.[0], c, c); // No picture begins with the short i.
  for (let i = 0; i < 50; i++) for (const level of [1, 2, 3]) assert.ok(P.letters(level, ["s", "a", "t"], Math.random, [..."satpin"]).every((c) => "satpin".includes(c)), "only letters he has met");
  for (const w of [...Object.values(P.TOY).filter(Boolean), "follow", "the"]) assert.ok(window.LearnVoice.clips[w], w);
  for (const w of [...Object.values(P.TOY).filter(Boolean), "car", "star"]) assert.ok(fs.existsSync(path.join(root, `learn-art/${w}.webp`)), w);
});
test("every letter can be driven by drags, slow or fast, wobbling, with the finger anywhere", async () => {
  for (const letter of Object.keys(paths)) for (const [jump, off, frames] of [[2, [0, 0], 1], [5, [60, 200], 1], [2, [-90, -150], 4]]) {
    const t = table(1, true);
    Object.assign(t.q, { c: letter.toLowerCase(), roads: paths[letter] });
    await t.drive(jump, 3, { off, frames });
    assert.deepEqual(t.wrote, [[letter.toLowerCase(), true, true]], `${letter} in steps of ${jump} from ${off}`);
  }
});
test("short drags add up, and no single straight pull drives a round letter", async () => {
  let t = table(1, true);
  Object.assign(t.q, { c: "l", roads: paths.L });
  for (let k = 0; k < 40 && t.q.s === 0; k++) {
    t.g.down(1, 200, 300);
    for (let j = 1; j <= 3; j++) { t.g.move(1, 200, 300 + j * 12); await t.wait(DT * 2); }
    t.g.lift(1);
    await t.wait(0.3);
  }
  assert.equal(t.q.s, 1, "the first stroke, a little at a time");
  for (const letter of ["O", "C", "U", "S"]) for (const way of [[0, 1], [1, 0], [-1, 0], [0, -1], [1, 1], [-1, -1]]) {
    t = table(1, true);
    Object.assign(t.q, { c: letter.toLowerCase(), roads: paths[letter] });
    t.g.down(1, 200, 300);
    for (let k = 1; k <= 60; k++) { t.g.move(1, 200 + way[0] * k * 10, 300 + way[1] * k * 10); await t.wait(DT); }
    assert.equal(t.wrote.length, 0, `${letter} pulled ${way}`);
  }
});
test("lifting the finger never makes the car jump, and a palm does nothing", async () => {
  const t = table(1, true);
  Object.assign(t.q, { c: "l", roads: paths.L });
  t.g.down(9, 100, 300, 150);
  for (let k = 1; k <= 10; k++) { t.g.move(9, 100, 300 + k * 20); await t.wait(DT); }
  assert.equal(t.q.i, 0, "a palm");
  t.g.down(1, 200, 300);
  for (let k = 1; k <= 8; k++) { t.g.move(1, 200, 300 + k * 10); await t.wait(DT); }
  await t.wait(0.5);
  const i = t.q.i;
  assert.ok(i > 0);
  t.g.lift(1);
  await t.wait(1);
  assert.equal(t.q.i, i);
});
test("his name first, then its letters are done and he is told so", async () => {
  const t = table(3, true);
  for (const c of "aury") {
    await t.wait(2);
    assert.ok(t.heard.includes("@" + c));
    assert.equal(await t.drive(), c);
    await t.wait(6);
  }
  assert.deepEqual(t.done, [[["aury"], true]]);
  assert.ok(t.heard.includes("apple"));
});
test("a tap drives a little way, so tapping alone reaches the end too", async () => {
  const t = table(1, true);
  for (let i = 0; i < 60 && !t.wrote.length; i++) {
    const [spot] = t.g.spots();
    t.g.down(1, spot.x + 32 + (i % 2) * 90, spot.y + 32);
    t.g.lift(1);
    await t.wait(0.45);
  }
  assert.deepEqual(t.wrote, [["a", null, true]], "which says nothing about his level");
});
test("the whole width of the road is free of the bar and of the dots, on every screen", () => {
  for (const [W, H] of [[320, 640], [390, 844], [844, 390], [1280, 800]]) {
    const t = table(1, true, { W, H });
    for (const [c, road] of Object.entries(paths)) for (const p of road.flat()) {
      if (c === "Q") continue; // Never asked for.
      const [x, y] = t.g.out(p), half = (t.g.out([60, 50])[0] - t.g.out([50, 50])[0]) * 1.02;
      assert.ok(x - half > -1 && x + half < W + 1 && y - half > 76 && y + half < t.floor - 38, `${c} at ${W}x${H}: ${x} ${y}`);
    }
  }
});
test("pulled another way the car waits, a second finger changes nothing, and nothing is ever wrong", async () => {
  const t = table(1, true);
  Object.assign(t.q, { c: "l", roads: paths.L }); // Down, then to the right.
  t.g.down(1, 200, 300);
  for (let k = 1; k <= 12; k++) { t.g.move(1, 200, 300 + k * 5); await t.wait(DT); }
  await t.wait(0.3);
  const i = t.q.i;
  assert.ok(i > 3);
  t.g.down(2, 60, 500);
  for (let k = 1; k <= 12; k++) { t.g.move(2, 60, 500 + k * 10); await t.wait(DT); }
  for (let k = 1; k <= 12; k++) { t.g.move(1, 200 - k * 8, 360); await t.wait(DT); }
  assert.ok(t.q.i <= i + 3 && !t.q.over, `${t.q.i} after ${i}`);
  assert.equal(t.wrote.length, 0);
});
test("no voice, or one that hangs: the next letter still comes; leaving stops everything", async () => {
  for (const voice of ["failed", "hangs"]) {
    const t = table(1, false, { voice }), first = t.q.c;
    await t.drive();
    await t.wait(11);
    assert.notEqual(t.q.c, first, voice);
  }
  const t = table(1, false);
  await t.drive();
  await t.wait(0.5);
  t.g.stop();
  const n = t.heard.length;
  await t.wait(6);
  assert.equal(t.heard.length, n);
  assert.equal(t.done.length, 0);
});
test("two long pulls that go nowhere: a hand drives the rest of the stroke, and then it is his turn", async () => {
  const t = table(1, false, { guide: true }), road = paths.L[0];
  await t.wait(1);
  Object.assign(t.q, { roads: paths.L, c: "l" });
  for (let k = 0; k < 2; k++) {
    t.g.down(1, 200, 300);
    for (let j = 1; j <= 15; j++) { t.g.move(1, 200, 300 - j * 10); await t.wait(DT); }
    await t.wait(0.3);
    t.g.lift(1);
  }
  assert.ok(t.shown.length > 2);
  assert.equal(t.shown[0][0], `follow the @${t.q.c}`);
  const end = t.g.out(road.at(-1)), at = t.shown.at(-1)[1];
  assert.ok(Math.hypot(end[0] - at.x, end[1] - at.y) < 3, "to the end of the stroke");
  assert.equal(t.wrote.length, 0);
  await t.drive();
  assert.equal(t.wrote.length, 1);
});
