/* Act it out, the reading game. Run: node --test tests/act-play.cjs */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const A = require("../act-play.js"), L = require("../learn-logic.js");
const root = path.join(__dirname, ".."), DT = 1 / 60;

// ---------- the finger ----------
// A path from (0,0) to (x,y) in n steps, with a shaky hand and a bend.
const line = (x, y, { n = 12, shake = 0, bend = 0 } = {}) => Array.from({ length: n + 1 }, (_, i) => {
  const t = i / n, far = Math.hypot(x, y) || 1, b = Math.sin(Math.PI * t) * bend, s = i % n ? Math.sin(i * 7.3) * shake : 0;
  return { x: x * t - (y / far) * b + s, y: y * t + (x / far) * b + s };
});
const lifted = (points, want, t = 0.2) => A.gesture(points, t, true, want);
// The same path as it grows: what is decided first, before or when he lifts.
function live(points, want, t = 0.25) {
  for (let i = 1; i <= points.length; i++) {
    const did = A.gesture(points.slice(0, i), (t * i) / points.length, i === points.length, want);
    if (did) return did;
  }
}
const WAY = { jump: [0, -1], hide: [0, 1], spin: [1, 0] };

test("short, long, shaky, bent and slanted strokes are what they look like", () => {
  for (const [want, [x, y]] of Object.entries(WAY)) for (const long of [20, 45, 90, 300]) for (const shake of [0, 3]) for (const bend of [0, long * 0.2]) for (const way of want === "spin" ? [1, -1] : [1]) {
    const p = line(x * long * way, y * long, { shake, bend });
    assert.equal(lifted(p, want), want, `${want} ${long} ${shake} ${bend}`);
    assert.equal(live(p, want), want, `growing ${want} ${long} ${shake} ${bend}`);
  }
  for (const [did, [x, y]] of Object.entries(WAY)) for (const want of A.WORDS) assert.equal(live(line(x * 150, y * 150), want), did, `a clear ${did} stays ${did} when ${want} is asked`);
});
test("on a slant the asked movement wins", () => {
  for (const [x, y] of [[100, -100], [-100, -100], [120, -100]]) assert.equal(live(line(x, y), "jump"), "jump");
  for (const [x, y] of [[100, 100], [-110, 100]]) assert.equal(live(line(x, y), "hide"), "hide");
  for (const [x, y] of [[100, -100], [80, 110], [-80, -110]]) assert.equal(live(line(x, y), "spin"), "spin");
});
test("a circle spins, and up and back down is still up", () => {
  for (const from of [0, 1, 2, 3]) for (const r of [35, 60]) {
    const p = Array.from({ length: 25 }, (_, i) => ({ x: Math.cos((from * Math.PI) / 2 + i / 4) * r, y: Math.sin((from * Math.PI) / 2 + i / 4) * r }));
    assert.equal(live(p, "spin"), "spin", `${from} ${r}`);
  }
  assert.equal(lifted([...line(0, -80), ...line(0, -80).reverse()], "jump"), "jump");
});
test("a shaky hold sleeps, a touch is a tap, and nothing stays undecided", () => {
  assert.equal(A.gesture(line(9, 9, { shake: 9 }), 0.61, false, "sleep"), "sleep");
  assert.equal(A.gesture(line(24, 24), 0.61, false, "sleep"), "sleep");
  assert.equal(A.gesture(line(3, 3), 0.4, true, "sleep"), "sleep");
  assert.equal(A.gesture(line(3, 3), 0.61, false, "jump"), ""); // He may think before he flicks.
  assert.equal(A.gesture(line(3, 3), 0.95, false, "jump"), "sleep");
  for (const want of A.WORDS) {
    assert.equal(A.gesture([{ x: 0, y: 0 }], 0.1, true, want), "tap");
    for (const [x, y] of [[0, 0], [30, 0], [0, 50], [-60, 60], [70, -70]]) {
      assert.ok(A.gesture(line(x, y), 1.41, false, want));
      assert.ok(A.gesture(line(x, y), 0.1, true, want));
    }
  }
});

// ---------- the rules ----------
test("levels: a pair of words, then all, then toys to tell apart", () => {
  const seen = {};
  for (let level = 1; level <= 4; level++) for (let run = 0; run < 6; run++) {
    const before = [];
    for (let i = 0; i < 200; i++) {
      const t = A.turn(level, run, before);
      assert.notEqual(t.want, before.at(-1));
      if (level > 1) assert.notEqual(t.want, before.at(-2));
      before.push(t.want);
      assert.equal(t.names.length, [1, 1, 2, 3][level - 1]);
      assert.equal(new Set(t.names).size, t.names.length);
      assert.ok(t.names.includes(t.who));
      if (level === 3) assert.equal(new Set(t.names.map((w) => w[0])).size, 2);
      (seen[`${level}${level > 1 ? "" : run < 3 ? "a" : "b"}`] ||= new Set()).add(t.want);
    }
  }
  assert.deepEqual(Object.values(seen).map((s) => s.size).sort(), [2, 2, 4, 4, 4]);
  assert.equal(A.turn(4, 0, [], Math.random, 2).names.length, 2);
});
test("six good turns lead to level 2; needing the hand never costs a level", () => {
  let s = {};
  for (let i = 0; i < 6; i++) {
    assert.equal(s.level || 1, 1);
    s = L.adapt(s, true, A.top(s.level || 1, s.run));
  }
  assert.equal(s.level, 2);
  assert.equal(A.judge({ level: 1, others: 9 }), true);
  assert.equal(A.judge({ level: 2, others: 1 }), true);
  assert.equal(A.judge({ level: 2, others: 2 }), false);
  assert.equal(A.judge({ level: 3, others: 0, waited: true }), null);
  assert.equal(A.judge({ level: 1, others: 0, tapped: true }), null);
});
test("every word he hears was recorded, every picture exists, and the page loads the game first", () => {
  const window = {};
  new Function("window", fs.readFileSync(path.join(root, "data/learn-voice-manifest.js"), "utf8"))(window);
  for (const w of [...A.WORDS, ...A.PALS, "make", "the", "that", "is", "find"]) assert.ok(window.LearnVoice.clips[w], `"${w}" has no recording`);
  for (const w of [...A.PALS, "box"]) assert.ok(fs.existsSync(path.join(root, `learn-art/${w}.webp`)), w);
  const html = fs.readFileSync(path.join(root, "read.html"), "utf8");
  assert.ok(html.indexOf("act-play.js") > 0 && html.indexOf("act-play.js") < html.indexOf('"read.js"'));
});

// ---------- whole games, on a pretend stage with a pretend clock ----------
const SCREENS = [[390, 844, 640], [844, 390, 320], [320, 640, 450], [1280, 800, 640]]; // Wide, high, where the ground ends.
function table({ level = 1, run = 0, size = SCREENS[0], calm = false, silent = false, view = null } = {}) {
  const [W, H, floor] = size, open = floor - 68, U = Math.max(46, Math.min(165, W / (W < 600 ? 4.9 : 7.2), open / 4.6)), horizon = 68 + open * 0.56;
  const heard = [], wins = [], text = [];
  let id = 0;
  const stage = {
    W, H, U, floor, horizon, view, time: 0, items: [],
    add(w, o) { const it = { id: ++id, w, name: w, size: 1, rot: 0, sqv: 0, vy: 0, face: 1, grow: 1, label: "", ...o }; stage.items.push(it); return it; },
    vanish(it) { assert.ok(stage.items.includes(it), "vanished twice"); stage.items = stage.items.filter((x) => x !== it); },
    burst() {},
    place: (it) => ({ x: it.x * W, y: horizon + (0.1 + 0.82 * it.z) * (floor - horizon) - it.y * U, s: U * it.size * (0.66 + 0.42 * it.z) }),
  };
  const el = (_, o, w) => { const on = new Set(); return { w, on, click: o.onclick, classList: { add: (c) => on.add(c), toggle: (c, yes) => (yes ? on.add(c) : on.delete(c)) } }; };
  const ink = new Proxy({}, { get: (_, k) => (k === "drawn" ? drawn : () => drawn++), set: () => true });
  let drawn = 0;
  const g = A.game({ stage, el, $: () => ({ replaceChildren: (...n) => text.splice(0, 9, ...n) }), sfx() {}, calm: () => calm,
    say: async (w) => { heard.push(w); return silent ? "failed" : "ended"; }, ask: () => g.ask(), won: (alone, clean) => wins.push({ alone, clean }) });
  const t = {
    g, stage, heard, wins, text,
    toys: () => stage.items.filter((i) => i.w !== "box"),
    want: () => text.at(-1).w,
    who: () => (text.length > 1 ? text[0].w : t.toys()[0].w),
    toy: (w = t.who()) => t.toys().find((i) => i.w === w),
    drawn: () => drawn,
    async wait(seconds, check) {
      for (let i = 0; i < seconds / DT; i++) {
        stage.time += DT;
        for (const it of [...stage.items]) {
          it.vy -= 13 * DT; // As the real stage does it.
          it.y += it.vy * DT;
          if (it.y <= 0) Object.assign(it, { y: 0, vy: 0 });
          it.act?.(DT);
        }
        g.frame(ink, DT);
        check?.();
        await null;
      }
      await new Promise(setImmediate);
    },
    at(it) { const o = stage.place({ ...it, x: it.home, y: 0 }); return [o.x, o.y - o.s / 2]; },
    async do(w, it = t.toy(), finger = 1) {
      const [x, y] = t.at(it), [dx, dy] = WAY[w] || [0, 0];
      g.down(finger, x, y);
      if (w === "sleep") await t.wait(1);
      else if (w !== "tap") for (let i = 1; i <= 8; i++) g.move(finger, x + dx * i * 9, y + dy * i * 9);
      g.lift(finger);
      await new Promise(setImmediate);
    },
    other: () => A.WORDS.find((w) => w !== t.want() && w !== "sleep"),
  };
  g.begin(level, run);
  return t;
}

test("every movement is done, seen and read, at every level", async () => {
  for (let level = 1; level <= 4; level++) for (let i = 0; i < 12; i++) {
    const t = table({ level, run: i % 2 ? 4 : 0, view: i % 3 ? null : { S: 5 } });
    await t.wait(1);
    const want = t.want(), it = t.toy();
    await t.do(want);
    assert.equal(it.label, want);
    assert.ok(t.text.every((n) => n.on.has("won")));
    assert.equal(t.heard.at(-1), want);
    assert.deepEqual(t.g.spots(), []);
    let moved = 0;
    await t.wait(A.LAST[want] + 0.4, () => (moved = Math.max(moved, { jump: it.y, sleep: Math.abs(it.rot), spin: Math.abs(it.whirl || 0), hide: 1 - it.grow }[want])));
    assert.ok(moved > 0.2, `${want} moved ${moved}`);
    assert.deepEqual(t.wins, [{ alone: true, clean: true }]);
    assert.ok(!t.stage.items.some((x) => x.w === "box"));
    assert.equal(it.label, "");
  }
});
test("another movement is really made and named, and ends nothing", async () => {
  const t = table({ level: 2 });
  await t.wait(1);
  const other = t.other(), it = t.toy();
  await t.do(other);
  assert.equal(it.label, other);
  assert.deepEqual(t.heard.slice(-2), [other, t.want()]);
  const before = t.drawn();
  await t.wait(2.5);
  assert.ok(t.drawn() > before, "the hand helps at once");
  await t.do(other);
  await t.wait(2.5);
  assert.equal(t.wins.length, 0);
  await t.do(t.want());
  await t.wait(3);
  assert.deepEqual(t.wins, [{ alone: false, clean: false }]);
});
test("at level 1 he hears a whole sentence once, then only the word", async () => {
  const t = table({ level: 1 });
  await t.wait(1);
  assert.deepEqual(t.heard, ["make", "the", t.who(), t.want()]);
  await t.wait(8);
  assert.deepEqual(t.heard.slice(4), [t.want()]);
  const quiet = table({ level: 1, silent: true }); // Not heard: the sentence comes again after the first touch.
  await quiet.wait(1);
  await quiet.g.ask();
  assert.equal(quiet.heard.length, 8);
});
test("at the end every word moves all the toys, as often as he likes, and nothing is won", async () => {
  for (const size of SCREENS) {
    const t = table({ size });
    t.g.stop();
    t.stage.items = [];
    const lit = [], nodes = A.WORDS.map((w) => ({ classList: { toggle: (_, on) => on && lit.push(w) } }));
    t.g.party(nodes);
    for (const [i, w] of [...A.WORDS, ...A.WORDS].entries()) {
      t.g.all(i % 4);
      assert.ok(t.toys().length >= 2 && t.toys().every((it) => it.label === w));
      await t.wait(i < 4 ? A.LAST[w] + 0.3 : 0.2); // The second time he does not wait for the end.
      assert.equal(lit.at(-1), w);
    }
    await t.wait(4);
    assert.equal(t.stage.items.length, t.toys().length, "no box stays behind");
    const [x, y] = t.at(t.toys()[0]);
    t.g.down(1, x, y);
    assert.equal(t.heard.at(-1), t.toys()[0].w);
    assert.equal(t.wins.length, 0);
    t.g.stop();
    const n = t.heard.length;
    t.g.all(0);
    t.g.down(1, x, y);
    assert.equal(t.heard.length, n);
  }
});
test("with more toys he needs both words", async () => {
  const t = table({ level: 3 });
  await t.wait(1);
  assert.deepEqual(t.heard, [t.who(), t.want()]);
  const wrong = t.toys().find((i) => i.w !== t.who());
  await t.do(t.want(), wrong);
  assert.equal(wrong.label, t.want());
  assert.deepEqual(t.heard.slice(2), [wrong.w, t.want(), t.who(), t.want()]);
  await t.wait(3);
  assert.equal(t.wins.length, 0);
  await t.do(t.want());
  await t.wait(3);
  assert.deepEqual(t.wins, [{ alone: true, clean: true }]);
});
test("level 4 is silent for eight seconds, also when he tries another movement; then it is said", async () => {
  const t = table({ level: 4 });
  await t.wait(4);
  assert.deepEqual(t.heard, []);
  await t.do(t.other());
  assert.equal(t.heard.length, 2);
  await t.wait(3.5);
  assert.equal(t.heard.length, 2);
  await t.wait(1);
  assert.deepEqual(t.heard.slice(2), [t.who(), t.want()]);
  await t.do(t.want());
  await t.wait(3);
  assert.deepEqual(t.wins, [{ alone: false, clean: null }]); // Heard first, so not read.
});
test("if he waits the hand comes, then the word again, and then it is quiet", async () => {
  const t = table({ level: 2 });
  await t.wait(6);
  assert.equal(t.drawn(), 0);
  await t.wait(1.5);
  assert.ok(t.drawn() > 0);
  assert.equal(t.heard.length, 1);
  await t.wait(7);
  assert.equal(t.heard.length, 2);
  await t.wait(90);
  assert.equal(t.heard.length, 4);
  await t.do(t.want());
  await t.wait(3);
  assert.equal(t.wins[0].clean, null);
  const first = table({ level: 1, calm: true });
  await first.wait(0.1);
  assert.ok(first.drawn() > 0, "at level 1 it is there at once, also without motion");
});
test("if his hand can not do it, tapping is enough", async () => {
  for (const level of [1, 2, 3, 4]) {
    const t = table({ level });
    await t.wait(1);
    for (let i = 0; i < 4; i++) { await t.do("tap"); await t.wait(0.3); assert.equal(t.wins.length, 0); }
    await t.do("tap");
    await t.wait(3);
    assert.deepEqual(t.wins, [{ alone: false, clean: null }]);
  }
});
test("hasty hands: one turn is won once, whatever comes after", async () => {
  for (const want of ["jump", "sleep"]) {
    let t;
    do t = table({ level: 1 }); while (t.want() !== want);
    for (let i = 0; i < 6; i++) await t.do(i % 2 ? "spin" : "hide"); // Each cuts the last one short.
    assert.ok(t.stage.items.filter((x) => x.w === "box").length <= 1);
    await t.do(want);
    for (let i = 0; i < 6; i++) { await t.do("spin"); await t.do(want); t.g.press(t.toy()); }
    await t.wait(6);
    assert.equal(t.wins.length, 1);
    assert.ok(!t.stage.items.some((x) => x.w === "box"));
  }
});
test("only on the animal and 10 points around it, and it goes where his finger goes", async () => {
  const t = table({ level: 2 });
  await t.wait(1);
  const it = t.toy(), o = t.stage.place({ ...it, x: it.home, y: 0 }), [x, y] = t.at(it);
  t.g.down(1, x + o.s / 2 + 14, y);
  t.g.move(1, x + o.s / 2 + 14, y - 100);
  t.g.lift(1);
  assert.equal(it.label, "", "14 points beside it is empty ground");
  t.g.down(1, x + o.s / 2 + 8, y);
  t.g.move(1, x + o.s / 2 + 28, y);
  assert.ok(Math.abs((it.x - it.home) * t.stage.W - 20) < 0.01, "20 across");
  await t.wait(0.1);
  assert.ok(Math.abs((it.x - it.home) * t.stage.W - 20) < 0.01, "and it stays with the finger");
  t.g.cancel(1);
  await t.wait(0.5);
  assert.ok(Math.abs(it.x - it.home) < 1e-9, "let go: back to its place");
  t.g.down(2, x, y);
  t.g.move(2, x, y - 18);
  assert.ok(Math.abs(it.y * t.stage.U - 18) < 0.01, "lifted");
  t.g.cancel(2);
  t.g.down(3, x, y);
  t.g.move(3, x, y + 18);
  assert.ok((t.stage.place(it).y - o.y) > 8, "pulled down towards him");
  t.g.cancel(3);
});
test("a second finger, a cancelled touch and a lost one do no harm", async () => {
  const t = table({ level: 2 });
  await t.wait(1);
  const [x, y] = t.at(t.toy());
  t.g.down(1, x, y);
  t.g.down(2, x, y);
  t.g.move(2, x, y - 200);
  t.g.lift(2);
  assert.equal(t.toy().label, "");
  t.g.move(1, x + 15, y);
  t.g.cancel(1);
  t.g.move(1, x, y - 200);
  t.g.lift(1);
  assert.equal(t.toy().label, "");
  t.g.down(3, 1, 80); // A thumb on the edge of the glass is not a finger on the toy.
  await t.do(t.other(), t.toy(), 4);
  assert.equal(t.toy().label, t.other());
  await t.wait(3);
  t.g.down(5, x, y); // Never lifted: it counts as a hold, and the next finger works.
  await t.wait(5);
  await t.do(t.want(), t.toy(), 6);
  await t.wait(3);
  assert.equal(t.wins.length, 1);
});
test("leaving halfway stops everything", async () => {
  for (const when of [0.3, 1, 1.6]) for (const w of ["right", "other"]) {
    const t = table({ level: 2 });
    await t.wait(when);
    const [x, y] = t.at(t.toy());
    await t.do(w === "right" ? t.want() : t.other());
    t.g.down(1, x, y);
    t.g.stop();
    const n = t.heard.length, boxes = t.stage.items.length;
    t.g.move(1, x, y - 200);
    t.g.lift(1);
    t.g.press(t.toy());
    t.text[0].click();
    assert.equal(await t.g.ask(), "ended");
    await t.wait(20);
    assert.deepEqual([t.heard.length, t.wins.length, t.stage.items.length], [n, 0, boxes]);
    t.stage.items = [];
    t.g.begin(1, 0); // And he can come back.
    await t.do(t.want());
    await t.wait(3);
    assert.equal(t.wins.length, 1);
  }
});
test("Enter does what the word says, and with more toys he chooses which", async () => {
  const t = table({ level: 3 });
  await t.wait(1);
  const spots = t.g.spots(), no = spots.find((s) => s.label !== t.who());
  t.g.press(no.it.press);
  assert.equal(no.it.press.label, t.want());
  await t.wait(3);
  assert.equal(t.wins.length, 0);
  t.g.press(spots.find((s) => s.label === t.who()).it.press);
  await t.wait(3);
  assert.equal(t.wins.length, 1);
});
test("nothing heard is reported, so that the page can say it after the first touch", async () => {
  assert.equal(await table({ silent: true }).g.ask(), "failed");
  assert.equal(await table().g.ask(), "ended");
});
test("toys are big enough and stay on the screen while they jump, sleep and hide", async () => {
  for (const size of SCREENS) for (let level = 1; level <= 4; level++) for (const w of A.WORDS) {
    const t = table({ level, size });
    await t.wait(1.2);
    for (const it of t.toys()) {
      assert.ok(t.stage.place(it).s >= 96, `${size} level ${level}: ${t.stage.place(it).s}`);
      await t.do(w, it);
      await t.wait(A.LAST[w], () => {
        const o = t.stage.place(it), lean = Math.sin(it.rot) * o.s;
        assert.ok(o.y - o.s * Math.max(0.5, Math.cos(it.rot)) > 68, `${size} ${w} behind the top bar`);
        assert.ok(Math.min(o.x, o.x + lean) > -8 && Math.max(o.x, o.x + lean) < size[0] + 8, `${size} ${w} off the side`);
      });
      if (t.wins.length) break;
    }
  }
});
