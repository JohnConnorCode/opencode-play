/* Hide and seek. Run: node --test tests/hide-play.cjs */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const P = require("../hide-play.js"), root = path.join(__dirname, "..");
const DT = 1 / 30;
function table(level, { voice = "ended", W = 390, H = 844, guide } = {}) {
  const heard = [], wins = [], waiting = [], shown = [];
  let clock = 0;
  const c = new Proxy({}, { get: (_, k) => (k === "measureText" ? (t) => ({ width: t.length * 14 }) : () => {}), set: () => true });
  const stage = {
    W, H, floor: H - 150, U: W / 4, items: [], burst() {},
    place(o) { return { x: o.x * W, y: this.floor * (0.55 + 0.42 * o.z) - (o.y || 0) * this.U, s: o.size * this.U * (0.8 + 0.4 * o.z) }; },
    add(w, more) { const it = { w, id: this.items.length, size: 1, ...more }; this.items.push(it); return it; },
  };
  const say = (w) => {
    waiting.splice(0).forEach((x) => x.done("canceled"));
    heard.push(w);
    if (voice === "failed") return Promise.resolve("failed");
    return new Promise((done) => voice === "hangs" || waiting.push({ at: clock + 0.4, done: (end = "ended") => done(end) }));
  };
  const g = P.game({ guide: guide && (async (steps) => { steps.forEach((x) => (shown.push([x.say?.join(" ") || "", x.at?.()]), x.tap?.())); return true; }), stage, say, sfx() {}, ask: () => g.ask(), won: (alone, clean) => wins.push({ alone, clean }) });
  const t = {
    g, heard, wins, shown, stage, get q() { return g.state; },
    async wait(s) {
      for (let i = 0; i < s / DT; i++) {
        clock += DT;
        for (const x of waiting.splice(0)) x.at <= clock ? x.done() : waiting.push(x);
        g.frame(c, DT);
        for (let k = 0; k < 8; k++) await null;
      }
    },
    tap(w) { const b = g.spots().find((s) => s.it.press.w === w); assert.ok(b, w); g.down(1, b.x + b.w / 2, b.y + b.h / 2); },
  };
  g.begin(level);
  return t;
}
const question = (q) => [...P.ASK, q.want];

test("the names: different beginnings at first, two alike at the end, and nobody twice in a row", () => {
  for (let level = 1; level <= 4; level++) {
    const before = [], places = new Set();
    for (let i = 0; i < 500; i++) {
      const q = P.hide(level, before), firsts = new Set(q.names.map((w) => w[0]));
      assert.equal(new Set(q.names).size, level === 1 ? 2 : 3);
      assert.equal(firsts.size, level === 1 || level === 4 ? 2 : 3);
      if (level === 4) assert.equal(q.names.filter((w) => w[0] === q.want[0]).length, 2);
      assert.ok(!before.slice(-3).some((b) => b.want === q.want));
      places.add(q.names.indexOf(q.want));
      const at = [0, 1, 2];
      for (const [a, b] of q.swaps) [at[a], at[b]] = [at[b], at[a]];
      assert.equal(q.swaps.length, level === 3 ? 2 : 0);
      if (level === 3) assert.notEqual(at.indexOf(q.names.indexOf(q.want)), q.names.indexOf(q.want), "his place alone does not tell");
      before.push(q);
    }
    assert.ok(places.size > 1);
  }
});
test("everything is drawn and recorded", () => {
  const window = {};
  new Function("window", fs.readFileSync(path.join(root, "data/learn-voice-manifest.js"), "utf8"))(window);
  for (const w of [...P.ANIMALS, ...P.ASK]) assert.ok(window.LearnVoice.clips[w], w);
  for (const w of [...P.ANIMALS, "gift"]) assert.ok(fs.existsSync(path.join(root, `learn-art/${w}.webp`)), w);
});
test("they show themselves, hide, and the right one comes out; at level 4 he has only the names", async () => {
  for (const level of [1, 2, 3, 4]) {
    const t = table(level);
    await t.wait(11 - 7 * (level === 4));
    assert.deepEqual(t.heard.slice(0, (level < 4 ? t.q.names.length : 0) + 4), [...(level < 4 ? t.q.names : []), ...question(t.q)]);
    assert.ok(t.q.all.every((b) => b.up === 0), "all hidden");
    assert.deepEqual(t.q.all.map((b) => b.slot).sort(), t.q.all.map((_, i) => i));
    const { want } = t.q;
    t.tap(want);
    assert.equal(t.g.spots().length, 0);
    await t.wait(4);
    assert.equal(t.heard.at(-1), want);
    assert.deepEqual(t.wins, [{ alone: true, clean: true }]);
  }
});
test("a wrong one says who he is and hides again; then he is asked once more, and it is no clean win", async () => {
  const t = table(2);
  await t.wait(7);
  const { want, names } = t.q, wrong = names.find((w) => w !== want), from = t.heard.length;
  t.tap(wrong);
  t.tap(want); // Too hasty: first the other one has his say.
  await t.wait(4);
  assert.deepEqual(t.heard.slice(from), [wrong, ...question(t.q)]);
  assert.equal(t.q.all.find((b) => b.w === wrong).up, 0);
  t.tap(want);
  await t.wait(4);
  assert.deepEqual(t.wins, [{ alone: false, clean: false }]);
});
test("taps while they are still hiding spoil nothing", async () => {
  const t = table(3);
  for (let i = 0; i < 12; i++) { await t.wait(0.4); t.g.press(t.q.all[i % 3]); if (!t.q.busy) break; }
  assert.equal(t.q.miss, 0);
  assert.equal(t.wins.length, 0);
});
test("a tap before he has heard whom to look for is only play", async () => {
  const t = table(4);
  await t.wait(1.2);
  assert.ok(!t.heard.includes(t.q.want));
  t.g.press(t.q.all.find((b) => b.w !== t.q.want));
  await t.wait(4);
  assert.equal(t.q.miss, 0);
  assert.deepEqual(t.heard, question(t.q));
});
test("he waits: he is asked again, three times at most, and nothing is given away; then it is still his own", async () => {
  const t = table(1);
  await t.wait(11);
  let hops = 0;
  for (let s = 0; s < 50; s += 0.1) { await t.wait(0.1); hops += t.q.all.some((b) => b.hop > 0); }
  assert.equal(hops, 0, "the right present does not hop");
  assert.equal(t.heard.filter((w) => w === "where").length, 4);
  t.tap(t.q.want);
  await t.wait(4);
  assert.deepEqual(t.wins, [{ alone: true, clean: true }]);
});
test("no voice, or one that hangs: the game goes on", async () => {
  for (const voice of ["failed", "hangs"]) {
    const t = table(1, { voice });
    await t.wait(voice === "hangs" ? 34 : 5);
    t.tap(t.q.want);
    await t.wait(8);
    assert.equal(t.wins.length, 1, voice);
  }
});
test("leaving at any moment: nothing goes on", async () => {
  for (const s of [0.3, 1.2, 3.5, 6, 9]) {
    const t = table(3);
    await t.wait(s);
    const n = t.heard.length;
    t.g.stop();
    await t.wait(6);
    assert.equal(t.heard.length, n);
    assert.equal(t.wins.length, 0);
  }
});
test("wrong twice: he is shown who sits where, and then he opens it himself", async () => {
  const t = table(2, { guide: true });
  await t.wait(9);
  const { want, names } = t.q, wrong = names.find((w) => w !== want);
  t.tap(wrong);
  await t.wait(6);
  assert.equal(t.shown.length, 0, "the first time only a hint");
  t.tap(wrong);
  await t.wait(6);
  assert.equal(t.shown.length, 1);
  const [said, at] = t.shown[0], b = t.g.spots().find((s) => s.it.press.w === want);
  assert.equal(said, "here is the " + want);
  assert.ok(at.x > b.x && at.x < b.x + b.w && at.y > b.y && at.y < b.y + b.h, "the hand is on the right present");
  assert.equal(t.wins.length, 0, "nothing is done for him");
  t.tap(want);
  await t.wait(4);
  assert.deepEqual(t.wins, [{ alone: false, clean: false }]);
});
