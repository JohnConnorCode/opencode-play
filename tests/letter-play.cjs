/* Letter catch in Spell: its rules, and whole games on a pretend stage with a pretend clock. Run: node --test tests/letter-play.cjs */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const P = require("../letter-play.js"), { list, by } = require("../data/learn-words.js"), Lines = require("../data/learn-lines.js");
const root = path.join(__dirname, ".."), read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const window = {};
new Function("window", read("data/learn-voice-manifest.js"))(window);
const clips = window.LearnVoice.clips, normal = (t) => t.toLowerCase().replace(/[.,!?]/g, "").trim();
const POOL = [1, 2, 3, 4].map((level) => list.map((x) => x.w).filter((w) => w.length === (level > 3 ? 4 : 3)));

// ---------- a pretend page: the camera sums of learn-3d.js, or the painted ground of learn-stage.js ----------
const SCREENS = { "390x844": 90, "320x640": 116, "844x390": 74, "1280x800": 90, "768x1024": 90 }; // And how high the tray is.
function page({ size = "390x844", flat = false, voice = "ended", named = 3, guide } = {}) {
  let items = [], id = 0, talk = null, view = null;
  const shown = [], log = { shown, said: [], caught: [], taps: [], done: null, hears: [] };
  const stage = {
    turn(size) {
      const [W, H] = size.split("x").map(Number), top = 68, floor = H - SCREENS[size] + 18, open = floor - top;
      const U = Math.max(46, Math.min(165, W / (W < 600 ? 4.9 : 7.2), open / 4.6)), half = open / 2 / U;
      const D = Math.max(3.4, Math.min(7.2, half * 1.9)), S = (W / U) * 0.9, pitch = half > 3 ? 0.5 : 0.42, f = H / 2 / Math.tan(Math.PI / 12), d = f / U;
      const sp = Math.sin(pitch), cp = Math.cos(pitch), ty = Math.max(0.35, (half - 0.45 - (D / 2) * sp) / cp);
      const project = (x, y, z) => {
        const b = y - ty - sp * d, c = z - cp * d, k = f / (-b * sp - c * cp);
        return { x: W / 2 + x * k, y: (top + floor) / 2 - (b * cp - c * sp) * k, k };
      };
      view = flat ? null : { S, D, project };
      Object.assign(stage, { W, H, U, floor, top, view, horizon: flat ? top + open * 0.56 : project(0, 0, -D / 2).y });
    },
    groundY: (z) => (view ? view.project(0, 0, (z - 0.5) * view.D).y : stage.horizon + (0.1 + 0.82 * z) * (stage.floor - stage.horizon)),
    place(it) {
      if (!view) return { x: it.x * stage.W, y: stage.groundY(it.z) - it.y * stage.U, s: stage.U * it.size * (0.66 + 0.42 * it.z) };
      const p = view.project((it.x - 0.5) * view.S, it.y, (it.z - 0.5) * view.D);
      return { x: p.x, y: p.y, s: p.k * it.size };
    },
    add(w, o) { const it = { id: ++id, w, x: 0.5, y: 0, z: 0.5, size: 1, ...o }; items.push(it); return it; },
    clear() { items = []; }, burst() {}, joy() {}, cheer() {}, load: () => ({ width: 100, height: 120 }),
    get items() { return items; },
  };
  stage.turn(size);
  // One voice: the next words cut off the last. Each clip takes 0.6 seconds.
  const say = (text, o = {}) => new Promise((done) => {
    talk?.done("canceled");
    talk = null;
    const key = o.letter ? "@letter:" + o.letter.toUpperCase() : normal(text);
    assert.ok(clips[key], `"${key}" has no recording`);
    log.said.push(o.letter ? "@" + o.letter : text);
    if (voice === "ended" || voice === "hangs") talk = { left: voice === "hangs" ? Infinity : 0.6, done };
    else done(voice);
  });
  const game = P.game({ guide: guide && (async (steps) => { steps.forEach((x) => (shown.push([x.say?.join(" ") || "", x.at?.()]), x.tap?.())); return true; }), named: () => named, stage, say, sfx() {}, cry() {}, prompt: (t) => (log.prompt = t), pips: (at) => (log.at = at), tell: (fn) => fn().then((end) => log.hears.push(end)),
    tapped: (ok) => log.taps.push(ok), caught: (...a) => log.caught.push(a), done: (w) => (log.done = w) });
  const run = async (seconds, each) => {
    for (let i = 0; i < Math.round(seconds * 30); i++) {
      if (talk && (talk.left -= 1 / 30) <= 0) { const t = talk; talk = null; t.done("ended"); }
      game.tick(1 / 30);
      await new Promise(setImmediate);
      each?.();
    }
  };
  const find = (c) => game.state?.letters.find((l) => l.c === c && l.to < 0);
  // A finger on the picture, or anywhere close to it.
  const tap = (l, off = 0) => { const o = stage.place(l.it); game.touch({ x: o.x + off, y: o.y - o.s * 0.45, it: off ? null : l.it }); };
  const leave = () => { talk?.done("canceled"); talk = null; game.stop(); };
  return { stage, game, log, run, find, tap, leave, voice: (v) => (voice = v) };
}

test("every word can be built, with either copy of a letter", () => {
  POOL.forEach((words, at) => words.forEach((w) => {
    const level = at + 1, q = P.round(w, level), left = [...q.letters];
    for (const c of w) left.splice(left.indexOf(c), 1);
    assert.deepEqual([...left].sort(), [...q.extra].sort());
    assert.equal(q.extra.length, [0, 1, 1, 2][at], w);
    assert.ok(!(w.includes("c") && q.extra.includes("k")) && !(w.includes("k") && q.extra.includes("c")), "c and k are one sound");
    assert.ok(q.extra.every((c) => !w.includes(c)) && new Set(q.extra).size === q.extra.length);
    assert.ok(P.round("cat", level, Math.random, "satpincd").letters.every((c) => "satpincd".includes(c)), "only letters he has met");
    assert.ok(!q.letters.join("").startsWith(w));
    const full = [...w].map(() => false); // One sound after the other.
    [...w].forEach((c, at) => { if (w[at + 1] && w[at + 1] !== c) assert.equal(P.fits(w, full, w[at + 1]), -1); assert.equal(P.fits(w, full, c), at); full[at] = true; });
    assert.equal(P.fits(w, full, w[0]), -1, "no letter goes in twice");
  }));
  assert.equal(P.fits("egg", [true, false, false], "g"), 1);
  assert.equal(P.fits("egg", [true, true, false], "g"), 2);
  assert.equal(P.fits("cat", [false, false, false], "a"), -1);
});
test("three different words of the right length, new ones first", () => {
  for (let level = 1; level <= P.LEVELS; level++) for (let i = 0; i < 100; i++) {
    const w = P.words(list.filter((x) => ["cat", "ant", "pan", "pig", "map"].includes(x.w)), { cat: { n: 9, gap: 64, due: 1e6 } }, level);
    assert.equal(new Set(w).size, 3);
    assert.ok(!w.includes("cat"));
  }
});
test("every word, letter name and line was recorded, and every picture exists", () => {
  for (const w of new Set(POOL.flat())) assert.ok(clips[w] && fs.existsSync(path.join(root, `learn-art/${w}.webp`)), w);
  for (const c of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") assert.ok(clips["@letter:" + c], c);
  const spoken = [...read("letter-play.js").matchAll(/speak\(([^;]*)\)/g)].flatMap((m) => [...m[1].matchAll(/"([a-z]+)"/g)].map((w) => w[1]));
  assert.ok(spoken.includes("find"), "the words it says are found in the file");
  for (const w of [...spoken, normal(Lines.spell)]) assert.ok(clips[w], w);
  for (const [, src] of read("spell.html").matchAll(/src="([^"]+)"/g)) assert.ok(fs.existsSync(path.join(root, src)), src);
});

test("whole games are won at every level, solid and flat, by picture or just beside it", async () => {
  for (const flat of [false, true]) for (let level = 1; level <= 4; level++) {
    const g = page({ flat }), words = level > 3 ? ["frog", "moon", "bell"] : ["cat", "egg", "bee"];
    g.game.start(words, level);
    for (const w of words) {
      await g.run(1);
      assert.equal(g.game.state.word, w);
      for (const c of w) { g.tap(g.find(c), level % 2 ? 0 : 20); await g.run(0.7); }
      assert.equal(g.log.caught.at(-1)[0], w);
      await g.run(9);
    }
    assert.deepEqual(g.log.done, words);
    assert.deepEqual(g.log.caught.map((c) => c[1]), [0, 0, 0]);
    for (const w of words) assert.ok(g.log.said.includes(w) && [...w].every((c) => g.log.said.includes("@" + c)), w);
    assert.equal(g.stage.items.length, 0);
  }
});
test("he hears the word and nothing else; when he waits, the word and its next sound, and never a letter to see", async () => {
  for (const level of [1, 3]) {
    const g = page();
    g.game.start(["cat", "dog"], level);
    await g.run(4.5);
    assert.deepEqual(g.log.said, [Lines.spell, "cat"]);
    assert.equal(g.game.state.show, -1);
    await g.run(5);
    assert.deepEqual(g.log.said, [Lines.spell, "cat", "cat", "@c"]);
    await g.run(40);
    assert.equal(g.game.state.show, -1, "a sound, and still no print");
    assert.equal(g.log.said.filter((w) => w === "cat").length, 4, "three times, then it waits quietly");
  }
});
test("a wrong letter: first he hears what he took and what he needs, then he is shown", async () => {
  const g = page();
  g.game.start(["cat"], 3);
  await g.run(3);
  g.tap(g.find("t"));
  assert.ok(g.game.state.cars[0].up > 0, "the car in turn hops");
  assert.equal(g.game.state.show, -1);
  await g.run(2);
  assert.deepEqual(g.log.said.slice(-3), ["@t", "find", "@c"]);
  g.tap(g.find("t"));
  assert.equal(g.game.state.show, 0);
  await g.run(2);
  assert.deepEqual(g.log.said.slice(-3), ["@t", "find", "@c"]);
});
test("a wrong letter comes back, and the right one is named and shown", async () => {
  const g = page();
  g.game.start(["cat"], 2);
  await g.run(5);
  const [x] = g.game.state.extra, l = g.find(x);
  g.tap(l);
  g.tap(l); // A hasty second tap is the same mistake, not another.
  assert.equal(g.game.state.miss, 1);
  assert.ok(!g.find("c").up, "the first time he only listens");
  await g.run(0.3);
  assert.ok(l.go > 0.2);
  await g.run(0.6);
  assert.deepEqual([l.go, l.to], [0, -1]);
  await g.run(2.5);
  assert.deepEqual(g.log.said.slice(-3), ["@" + x, "find", "@c"]);
  g.tap(l);
  assert.ok(g.find("c").up > 0, "then the right one waves");
  await g.run(2.5);
  assert.deepEqual(g.log.said.slice(-3), ["@" + x, "find", "@c"]);
  for (const c of "cat") g.tap(g.find(c)); // All at once.
  assert.equal(g.find("c"), undefined);
  await g.run(1);
  assert.deepEqual(g.log.caught, [["cat", 2]]);
});
test("when he waits, the car hops after about five seconds, and he may take all day", async () => {
  const g = page();
  g.game.start(["cat"], 1);
  await g.run(4.5);
  g.tap(g.find("c"));
  await g.run(1.5);
  let first = 0, t = 1.5;
  await g.run(9, () => { t += 1 / 30; if (!first && g.game.state.cars[1].up > 0) first = t; });
  assert.ok(first > 4.5 && first < 5.5, String(first));
  await g.run(60);
  for (const c of "at") { g.tap(g.find(c)); await g.run(0.8); }
  assert.equal(g.log.caught.length, 1);
});
test("leaving at any moment ends it for good", async () => {
  for (const level of [1, 4]) for (let at = 0; at < 9; at += 0.45) {
    const g = page(), word = level > 3 ? "frog" : "bee";
    g.game.start([word, word === "bee" ? "cat" : "moon"], level);
    let n = 0;
    await g.run(at, () => { if (n++ % 12 === 6 && g.log.at === 0) { const s = g.game.state, l = s && g.find(s.word[s.full.indexOf(false)]); if (l) g.tap(l); } });
    g.leave();
    const said = g.log.said.length, kept = g.log.caught.length;
    g.game.touch({ x: 200, y: 500 });
    g.game.key("b");
    await g.run(12);
    assert.equal(g.game.state, null);
    assert.deepEqual([g.log.said.length, g.log.caught.length, g.log.done], [said, kept, null], `left after ${at}`);
    assert.ok(kept <= 1);
    g.game.start(["cat"], 1); // And it starts again as if nothing happened.
    for (const c of "cat") g.tap(g.find(c));
    await g.run(8);
    assert.deepEqual(g.log.done, ["cat"]);
  }
});
test("wild tapping everywhere can not break or skip anything", async () => {
  for (let round = 0; round < 12; round++) {
    const g = page({ flat: round % 2 > 0 }), level = (round % 4) + 1, words = level > 3 ? ["bell", "door", "shoe"] : ["egg", "bee", "sun"];
    g.game.start(words, level);
    let t = 0;
    while (!g.log.done && (t += 1) < 400) await g.run(1, () => {
      const p = { x: Math.random() * g.stage.W, y: Math.random() * g.stage.H };
      if (Math.random() < 0.4) p.it = g.stage.items[Math.floor(Math.random() * g.stage.items.length)];
      g.game.touch(p);
    });
    assert.deepEqual(g.log.done, words, `level ${level}`);
    assert.deepEqual(g.log.caught.map((c) => c[0]), words);
  }
});
test("no voice, a lost voice or one that hangs never stops him", async () => {
  for (const voice of ["disabled", "failed", "hangs"]) {
    const g = page({ voice });
    g.game.start(["cat", "bee"], 3);
    await g.run(6);
    for (const w of ["cat", "bee"]) { for (const c of w) { g.tap(g.find(c)); await g.run(0.7); } await g.run(12); }
    assert.deepEqual(g.log.done, ["cat", "bee"], voice);
  }
});
test("a silent page: the first touch only wakes the voice, then he hears it all", async () => {
  const g = page({ voice: "failed" });
  g.game.start(["cat"], 3);
  await g.run(9);
  assert.equal(g.log.hears[0], "failed");
  const l = g.find("c");
  g.game.touch({ it: l.it }, true);
  assert.deepEqual([l.to, g.log.taps.length], [-1, 0]);
  g.voice("ended");
  g.log.said.length = 0;
  g.game.hear();
  await g.run(3);
  assert.deepEqual(g.log.said, [Lines.spell, "cat"]);
});
test("the keyboard reaches each loose letter and the toy", async () => {
  const g = page();
  g.game.start(["bee"], 1);
  await g.run(1);
  assert.deepEqual(g.game.spots().map((s) => s.label).sort(), ["Letter b", "Letter e", "Letter e", "bee"]);
  for (let i = 3; i; i--) {
    assert.equal(g.game.spots().length, i + 1);
    const s = g.game.spots().find((x) => x.label === "Letter " + "bee"[3 - i]);
    g.game.touch({ x: s.x + s.w / 2, y: s.y + s.h / 2, it: s.it });
    await g.run(0.3);
  }
  await g.run(0.4);
  assert.deepEqual(g.game.spots(), []);
  g.game.start(["bee"], 1);
  for (const c of "bee") g.game.key(c);
  await g.run(1);
  assert.equal(g.log.caught.length, 2);
});
test("the train is drawn, solid and flat, with faint letters only where they belong", async () => {
  const T = require("../vendor/three-r128.min.js"), drawn = [];
  const ctx = new Proxy({}, { get: (o, k) => (k in o ? o[k] : (...a) => { if (k === "drawImage") drawn.push(a); assert.ok(a.flat().every((n) => typeof n !== "number" || Number.isFinite(n)), String(k)); }) });
  for (const size of ["390x844", "1280x800"]) for (const flat of [false, true]) {
    const g = page({ size, flat }), v = { T, col: (c) => new T.Color(c), props: new T.Group(), X: (x) => x, Z: (z) => z, ...g.stage.view };
    g.game.start(["bell"], 4);
    await g.run(0.5);
    for (const [seconds, faint] of [[0, 0], [14, 0], [0, 1]]) {
      await g.run(seconds);
      if (faint) for (let i = 0; i < 2; i++) { g.tap(g.find(g.game.state.extra[0])); await g.run(1.2); } // Twice a wrong one.
      drawn.length = 0;
      flat ? g.game.flat(ctx) : g.game.solid(v);
      g.game.over(ctx);
      assert.equal(drawn.length, faint);
    }
    if (!flat) assert.equal(v.props.children.length, 5); // The rope and four cars, built once.
  }
});
test("on every screen all of it is in sight, big enough, and nothing covers a loose letter", async () => {
  const rows = [];
  for (const size of Object.keys(SCREENS)) for (const flat of [false, true]) for (let level = 1; level <= 4; level++) {
    const g = page({ size: "768x1024", flat }), what = `${size} ${flat ? "flat" : "solid"} ${level}`;
    g.game.start([level > 3 ? "frog" : "cat"], level);
    g.stage.turn(size); // Turned after the start: everything finds its new place.
    let small = 1e9, t = 0;
    await g.run(12, () => {
      const box = (it) => { const o = g.stage.place(it); return { l: o.x - o.s / 2, r: o.x + o.s / 2, t: o.y - o.s, b: o.y, s: o.s }; };
      const letters = g.game.state.letters.map((l) => box(l.it)), cars = g.game.state.cars.map((_, i) => box(g.game.seat(i))), still = (t += 1 / 30) < 7; // Later they wave.
      // The stage ends 18 px inside the tray (learn-core.js), and the dots of the round stand out 23 px above it.
      for (const b of [...letters, ...cars, box(g.game.state.toy.it)]) assert.ok(b.l > -2 && b.r < g.stage.W + 2 && b.t > g.stage.top && b.b < g.stage.floor - 18, `${what}: off screen ${JSON.stringify(b)}`);
      letters.forEach((a, i) => {
        small = Math.min(small, a.s);
        for (const b of still ? [...letters.slice(i + 1), ...cars] : []) assert.ok(Math.min(a.r, b.r) - Math.max(a.l, b.l) < a.s * 0.15 || Math.min(a.b, b.b) - Math.max(a.t, b.t) < a.s * 0.15, `${what}: covered`);
      });
    });
    rows.push(`${what}: letters ${Math.round(small)} px`);
    if (size === "390x844" && level === 1) assert.ok(small >= 64, `${what}: ${small}`);
    assert.ok(small >= 40, `${what}: ${small}`);
  }
});

test("his own name: a rocket, a capital first, and never written there for him", async () => {
  for (const named of [0, 2]) for (const level of [1, 3]) {
    const g = page({ named });
    g.game.start([P.NAME, "cat"], level);
    await g.run(0.2);
    assert.deepEqual(g.stage.items.filter((i) => i.w[0] === "@").map((i) => i.w).sort(), ["@A", "@r", "@u", "@y"]);
    assert.ok(g.stage.items.some((i) => i.w === "rocket") && !g.stage.items.some((i) => i.w === P.NAME));
    await g.run(9);
    assert.equal(g.game.state.show, -1);
    assert.equal(g.log.said[0], Lines.spell);
    if (!named) { // A wrong one: his name has no sounds to go by, so he sees the letter.
      g.tap(g.find("y"));
      assert.equal(g.game.state.show, 0);
      await g.run(2);
    }
    for (const c of P.NAME) { g.tap(g.find(c)); await g.run(0.7); }
    await g.run(4);
    assert.ok(g.log.said.join(" ").includes("hello aury"));
    await g.run(5);
    assert.equal(g.game.state.word, "cat");
    // What to do is said again only when it is something else.
    assert.ok(!g.log.said.slice(0, g.log.said.indexOf("cat")).some((w) => w[0] === "@"), "his name is not said the way its letters sound, so they stay silent");
  }
});
test("wrong twice: a hand shows the letter and its car, and then he does it", async () => {
  const g = page({ guide: true });
  g.game.start(["cat"], 2);
  await g.run(5);
  const [x] = g.game.state.extra, l = g.find(x);
  for (let i = 0; i < 2; i++) { g.tap(l); await g.run(3); }
  assert.deepEqual(g.log.shown.map((s) => s[0]), ["@" + x, "find @c", ""]);
  assert.ok(g.log.shown.slice(1).every(([, at]) => at.x > 0 && at.x < 390 && at.y > 60 && at.y < 844));
  assert.ok(g.game.state.full.every((f) => !f), "nothing is done for him");
  for (const c of "cat") { g.tap(g.find(c)); await g.run(0.7); }
  assert.equal(g.log.caught.at(-1)[0], "cat");
});

test("a tap just beside a letter takes it, within 10 points; farther off takes nothing", async () => {
  const g = page();
  g.game.start(["cat"], 1);
  await g.run(1);
  const l = g.find("c"), o = () => g.stage.place(l.it), at = (off) => g.game.touch({ x: o().x, y: o().y - o().s * 0.45 - off, it: null });
  at(Math.max(36, o().s / 2 + 10) + 4);
  assert.deepEqual(g.log.taps, []);
  at(Math.max(36, o().s / 2 + 10) - 2);
  assert.deepEqual(g.log.taps, [true]);
});
