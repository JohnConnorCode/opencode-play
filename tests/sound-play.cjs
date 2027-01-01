/* The listening games. Run: node --test tests/sound-play.cjs */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const P = require("../sound-play.js"), { by } = require("../data/learn-words.js");
const root = path.join(__dirname, ".."), DT = 1 / 60;
const window = {};
new Function("window", fs.readFileSync(path.join(root, "data/learn-voice-manifest.js"), "utf8"))(window);
const { clips, slow } = window.LearnVoice, soundOf = (w) => Object.keys(P.START).find((s) => P.START[s].includes(w));
const familyOf = (s) => P.FAMILY.findIndex((f) => f.includes(s));

// ---------- the rules ----------
test("every word is a toy, has its recordings, and stands in one list only", () => {
  const all = Object.values(P.START).flat();
  assert.equal(new Set(all).size, all.length);
  for (const w of [...all, ...P.BEATS.flat(), ...Object.values(P.RHYME).flat(), "drum"]) assert.ok(by[w] && clips[w] && slow[w] && fs.existsSync(path.join(root, "learn-art", w + ".webp")), w);
  for (const w of Object.values(P.ASK).flat()) assert.ok(clips[w], w);
  for (const c of "ABCDEFGHIJKLMNOPQRSTUVWXYZ") assert.ok(clips["@letter:" + c], c);
  assert.ok(by.parrot);
  assert.deepEqual(P.FAMILY.flat().sort(), Object.keys(P.START).sort());
});
test("same start: one answer only, far apart at first, close at the end", () => {
  for (let level = 1; level <= 4; level++) {
    const before = [];
    for (let i = 0; i < 400; i++) {
      const q = P.start(level, before);
      assert.equal(q.names.length, [2, 3, 3, 4][level - 1]);
      assert.equal(new Set([q.lead, ...q.names]).size, q.names.length + 1);
      assert.deepEqual(q.names.filter((w) => soundOf(w) === soundOf(q.lead)), [q.want]);
      assert.equal(new Set(q.names.map(soundOf)).size, q.names.length);
      assert.equal(q.names.filter((w) => w !== q.want && familyOf(soundOf(w)) === familyOf(q.sound)).length, [0, 0, 1, 3][level - 1]);
      assert.ok(!before.slice(-3).some((b) => b.sound === q.sound));
      if (level === 4) assert.ok(!q.names.some((w) => P.VAGUE.includes(w)));
      before.push(q);
    }
  }
});
test("rhyme time: one answer only, and nothing else shares its vowel or its end", () => {
  const of = (w) => Object.keys(P.RHYME).filter((k) => P.RHYME[k].includes(w)), seen = new Set();
  for (const w of Object.values(P.RHYME).flat()) assert.equal(of(w).length, 1, w);
  for (let level = 1; level <= 4; level++) {
    const before = [];
    let near = 0;
    for (let i = 0; i < 600; i++) {
      const q = P.rhyme(level, before);
      assert.equal(q.names.length, [2, 3, 3, 4][level - 1]);
      assert.ok(q.names.every(Boolean) && new Set([q.lead, ...q.names]).size === q.names.length + 1);
      assert.deepEqual(q.names.filter((w) => of(w)[0] === of(q.lead)[0]), [q.want]);
      for (const w of q.names) if (w !== q.want) of(w)[0].split(" ").forEach((part, k) => assert.notEqual(part, q.sound.split(" ")[k], `${q.lead} and ${w}`));
      for (const [a, b] of [["rat", "mouse"], ["house", "hut"]]) assert.ok(![q.lead, ...q.names].includes(a) || ![q.lead, ...q.names].includes(b));
      assert.ok(!before.slice(-3).some((b) => b.sound === q.sound));
      if (level === 4) assert.ok(!q.names.some((w) => P.VAGUE.includes(w)));
      near += q.names.some((w) => w !== q.want && soundOf(w) && soundOf(w) === soundOf(q.lead));
      seen.add(q.sound);
      before.push(q);
    }
    if (level > 2) assert.equal(near, 600, "on every turn one only begins the same");
    assert.ok(new Set(before.map((q) => q.sound)).size >= 9, "enough families at every level");
  }
  assert.equal(seen.size, Object.keys(P.RHYME).length);
});
test("rhyme time: which one sounds like cat? Then the names, and the two that rhyme at the end", async () => {
  for (const level of [1, 2, 3, 4]) {
    const t = table("rhyme", level, { first: level % 2 > 0 }); // The question comes on every turn.
    await t.wait(8);
    assert.deepEqual(t.heard, [...P.ASK.rhyme, t.q.lead, ...(level < 4 ? t.q.names : [])]);
    const { lead, want } = t.q;
    t.tap(want);
    await t.wait(4);
    assert.deepEqual(t.heard.slice(-2), [lead, want]);
    assert.deepEqual(t.wins, [{ alone: true, clean: true }]);
  }
});
test("word drum: the right counts, never three times the same, words change", () => {
  for (let level = 1; level <= 4; level++) {
    const before = [], seen = new Set();
    for (let i = 0; i < 400; i++) {
      const q = P.beats(level, before);
      assert.ok(P.BEATS[q.n].includes(q.lead));
      assert.ok(!(before.at(-1)?.n === q.n && before.at(-2)?.n === q.n));
      if (q.n < 4) assert.ok(!before.slice(-3).some((b) => b.lead === q.lead));
      seen.add(q.n);
      before.push(q);
    }
    assert.deepEqual([...seen].sort(), [[1, 2], [1, 2, 3], [1, 2, 3], [2, 3, 4]][level - 1]);
  }
});

test("find the letter: alike only when it should be, every letter comes, a missed one comes back", () => {
  for (const big of [false, true]) for (let level = 1; level <= 4; level++) {
    const before = [], seen = new Set();
    for (let i = 0; i < 600; i++) {
      const q = P.letter(level, before, Math.random, big), others = q.names.filter((w) => w !== q.want).map((w) => w[1]);
      assert.equal(new Set(q.names).size, [2, 3, 3, 4][level - 1]);
      assert.equal(others.length, q.names.length - 1);
      const near = others.filter((c) => P.alike(c, q.sound, big)).length;
      if (level < 3) assert.equal(near, 0); else if (level === 3) assert.equal(near, 1); else assert.ok(near >= 2, q.names.join());
      if (!before.at(-2)?.miss) assert.ok(!before.slice(-6).some((b) => b.sound === q.sound)); else assert.equal(q.sound, before.at(-2).sound);
      seen.add(q.sound);
      before.push(i % 9 ? q : { ...q, miss: 1 });
    }
    assert.equal(seen.size, 26);
  }
});

// ---------- whole games, with a pretend stage, voice and clock ----------
function table(kind, level, { W = 390, H = 844, tray = 150, voice = "ended", first = true, pace = 0.5, guide, letters, sounds } = {}) {
  const heard = [], wins = [], waiting = [], shown = [];
  let clock = 0, arcs = 0;
  const c = new Proxy({}, { get: (_, k) => (k === "arc" ? () => arcs++ : () => {}), set: () => true });
  const stage = {
    W, H, floor: H - tray, U: Math.min(W / 4, (H - tray) / 4), view: null, items: [],
    place(o) { const y = this.floor * (0.55 + 0.42 * o.z); return { x: o.x * W, y: y - (o.y || 0) * this.U, s: o.size * this.U * (0.8 + 0.4 * o.z) }; },
    add(w, more) { const it = { w, id: this.items.length, size: 1, ...more }; this.items.push(it); return it; },
  };
  const say = (w, o = {}) => {
    waiting.splice(0).forEach((x) => x.done("canceled"));
    heard.push(o.letter ? "@" + o.letter : o.slow ? w + "~" : w);
    if (voice === "failed" || voice === "disabled") return Promise.resolve(voice);
    return new Promise((done) => voice === "hangs" || waiting.push({ at: clock + (o.slow ? 1 : pace), done: (end = "ended") => done(end) }));
  };
  const g = P.game({ letters: letters && (() => letters), sounds: sounds && (() => sounds), guide: guide && (async (steps) => { steps.forEach((x) => (shown.push([x.say?.join(" ") || "", x.at?.()]), x.tap?.())); return true; }), stage, say, sfx() {}, ask: () => g.ask(), won: (alone, clean) => wins.push({ alone, clean }) });
  const t = {
    g, heard, shown, wins, stage, get q() { return g.state; }, arcs: () => arcs,
    async wait(s) {
      for (let i = 0; i < s / DT; i++) {
        clock += DT;
        arcs = 0;
        for (const x of waiting.splice(0)) x.at <= clock ? x.done() : waiting.push(x);
        g.frame(c, DT);
        await null; await null; await null;
      }
    },
    tap(w) { const b = g.spots().find((s) => s.it.press.w === w); assert.ok(b, w); g.down(1, b.x + b.w / 2, b.y + b.h / 2); },
    async drum(n, gap = 0.4) { for (let i = 0; i < n; i++) { t.tap("drum"); await t.wait(gap); } },
  };
  g.begin(kind, level, first);
  return t;
}
const wrongOf = (q) => q.names.find((w) => w !== q.want);

test("same start: he hears the word, the question, and every name; the right one wins once", async () => {
  for (const level of [1, 2, 3, 4]) {
    const t = table("start", level);
    await t.wait(8);
    assert.deepEqual(t.heard, [t.q.lead, ...P.ASK.start, ...(level < 4 ? t.q.names : [])]);
    const { lead, want } = t.q;
    t.tap(want);
    assert.equal(t.g.spots().length, 0);
    await t.wait(4);
    assert.deepEqual(t.heard.slice(-2), [lead, want]);
    assert.deepEqual(t.wins, [{ alone: true, clean: true }]);
  }
});
test("same start: a wrong one says its name, twice wrong shows the answer, and he still wins", async () => {
  const t = table("start", 2, { first: false });
  await t.wait(5);
  const { lead, want } = t.q, wrong = wrongOf(t.q);
  t.heard.length = 0;
  t.tap(wrong);
  await t.wait(2);
  assert.deepEqual(t.heard, [wrong, lead]);
  t.tap(wrong);
  await t.wait(2);
  assert.deepEqual(t.heard.slice(2), [wrong, lead, want]);
  t.tap(want);
  await t.wait(3);
  assert.deepEqual(t.wins, [{ alone: false, clean: false }]);
});
test("same start: when he waits he is asked again, never shown, then left in peace", async () => {
  const t = table("start", 1);
  await t.wait(70);
  assert.equal(t.heard.filter((w) => w === "which").length, 4);
  assert.ok(t.q.toys.every((x) => !x.up), "the right one does not hop");
  t.tap(t.q.want);
  await t.wait(3);
  assert.deepEqual(t.wins, [{ alone: true, clean: true }]);
});
test("word drum: at no level the beats are shown before he has tried", async () => {
  for (let i = 0; i < 12; i++) {
    const t = table("beats", (i % 4) + 1);
    let hops = 0;
    for (let s = 0; s < 6; s += 0.1) { await t.wait(0.1); hops += t.q.toys[0].up > 0; }
    assert.deepEqual([t.arcs(), hops], [0, 0]);
    const { n, lead } = t.q;
    await t.drum(n);
    await t.wait(4);
    assert.equal(t.heard.at(-1), lead);
    assert.deepEqual(t.wins, [{ alone: true, clean: true }]);
  }
});
test("word drum: he stops by himself; too few or too many is asked again, then the rings help", async () => {
  for (const off of [-1, 1]) {
    let t;
    do { t = table("beats", 3); } while (t.q.n + off < 1);
    const { n, lead } = t.q;
    await t.wait(4);
    assert.deepEqual(t.heard, [...P.ASK.beats, lead + "~"]);
    assert.equal(t.arcs(), 0, "no beats are shown before he tries");
    for (let i = 0; i < 2; i++) {
      await t.drum(n + off);
      await t.wait(4);
      assert.equal(t.wins.length, 0);
    }
    assert.ok(t.q.rings);
    await t.drum(n);
    await t.wait(3);
    assert.deepEqual(t.wins, [{ alone: false, clean: false }]);
  }
  const t = table("beats", 4);
  await t.wait(4);
  assert.equal(t.heard.at(-1), t.q.lead, "full speed at level 4");
  await t.drum(t.q.n, 0.3);
  await t.wait(4);
  assert.deepEqual(t.wins, [{ alone: true, clean: true }]);
});
test("word drum: drumming before or into the word is only fun, and never a mistake", async () => {
  for (const level of [1, 2, 3, 4]) {
    const t = table("beats", level);
    await t.wait(1.2); // In the middle of "tap the drum".
    await t.drum(3, 0.2);
    assert.equal(t.q.count, 0);
    await t.wait(6);
    assert.deepEqual([t.q.miss, t.heard.length], [0, 4], "the word was not cut off");
    await t.drum(t.q.n);
    await t.wait(4);
    assert.deepEqual(t.wins, [{ alone: true, clean: true }]);
  }
  let t;
  do { t = table("beats", 2); } while (t.q.n !== 3);
  await t.wait(2.4); // One tap into the word, then right.
  t.tap("drum");
  await t.wait(5);
  assert.deepEqual([t.q.miss, t.q.count], [0, 0]);
  t.tap("drum");
  await t.wait(0.3);
  t.tap(t.q.lead); // He asks for the word again: his count starts again.
  assert.equal(t.q.count, 0);
});
test("word drum: banging on and on ends the try, and never fills the screen with dots", async () => {
  for (const level of [2, 3, 4]) {
    const t = table("beats", level);
    await t.wait(5);
    let most = 0;
    for (let i = 0; i < 40 && !t.q.over; i++) { t.tap("drum"); await t.wait(0.25); most = Math.max(most, t.arcs()); }
    assert.ok(most <= t.q.n + 3, `${most} dots`);
    assert.ok(t.q.miss > 0);
  }
});
test("same start: a slow voice is never cut off by the game itself", async () => {
  const t = table("start", 3, { pace: 1.2 });
  await t.wait(12);
  assert.deepEqual(t.heard, [t.q.lead, ...P.ASK.start, ...t.q.names]);
});
test("find the letter: only letters with a recorded sound, however few, and never two of one sound", () => {
  for (const abc of [["s", "a", "t"], ["c", "k", "q", "s"], [..."satpin"], [..."abcdefghijklmnopqrstuvwxyz"]]) for (const level of [1, 2, 3, 4]) {
    const before = [];
    for (let i = 0; i < 300; i++) {
      const q = P.letter(level, before, Math.random, false, abc), l = q.names.map((n) => n[1]);
      assert.ok(l.every((c) => abc.includes(c)) && l.includes(q.sound) && l.length > 1, l.join());
      assert.ok(l.filter((c) => "ckq".includes(c)).length < 2, l.join());
      before.push(i % 5 ? q : { ...q, miss: 1 });
    }
  }
});
test("same start: the first sound itself is said too, once a parent has recorded it", async () => {
  let t;
  do { t = table("start", 4, { sounds: Object.keys(P.START).filter((k) => k.length < 2) }); } while (t.q.sound.length > 1);
  await t.wait(12);
  assert.deepEqual(t.heard.slice(0, 2), [t.q.lead, "@" + t.q.sound]);
});
test("find the letter: the parrot says it, a wrong one says its own name, the parrot says it again when touched", async () => {
  const t = table("letter", 2);
  await t.wait(4);
  const { want } = t.q, wrong = wrongOf(t.q);
  assert.deepEqual(t.heard, ["find", want]);
  t.tap("parrot");
  await t.wait(1);
  t.tap(wrong);
  await t.wait(2);
  assert.deepEqual(t.heard.slice(2), [want, wrong, want]);
  t.tap(want);
  await t.wait(3);
  assert.equal(t.heard.at(-1), want);
  assert.deepEqual(t.wins, [{ alone: false, clean: false }]);
  t.g.begin("letter", 2, false);
  t.g.begin("letter", 2, false);
  assert.equal(t.q.want, want, "the missed letter came back");
});
test("two hands at once are one beat", async () => {
  let t;
  do { t = table("beats", 3); } while (t.q.n !== 2);
  await t.wait(4);
  for (let i = 0; i < 2; i++) { t.tap("drum"); await t.wait(0.05); t.tap("drum"); await t.wait(0.4); }
  assert.equal(t.q.count, 2);
  await t.wait(4);
  assert.equal(t.wins.length, 1);
});
test("without a voice, or with one that hangs, both games can be won", async () => {
  for (const voice of ["failed", "disabled", "hangs"]) for (const kind of ["rhyme", "start", "beats", "letter"]) for (const level of [1, 2, 3, 4]) {
    const t = table(kind, level, { voice });
    await t.wait(5);
    if (kind !== "beats") t.tap(t.q.want); else await t.drum(t.q.n);
    await t.wait(9);
    assert.equal(t.wins.length, 1, `${voice} ${kind} ${level}`);
  }
});
test("nothing goes on once he has left", async () => {
  for (const kind of ["start", "beats"]) {
    const t = table(kind, 2);
    await t.wait(2);
    if (kind === "start") t.tap(t.q.want); else t.tap("drum");
    const said = t.heard.length;
    t.g.stop();
    await t.wait(10);
    t.g.down(1, 195, 400);
    assert.deepEqual([t.heard.length, t.wins.length, t.g.spots().length], [said, 0, 0]);
  }
});
test("the keyboard reaches the toys, and all stand on the screen, large and clear of the top bar", async () => {
  for (const [W, H, tray] of [[390, 844, 150], [844, 390, 100], [320, 640, 150], [1280, 800, 150], [768, 1024, 150]]) for (const kind of ["rhyme", "start", "beats", "letter"]) for (const level of [1, 4]) {
    const t = table(kind, level, { W, H, tray });
    await t.wait(0.1);
    const s = t.g.spots(), what = `${kind} ${level} at ${W}x${H}`;
    assert.equal(s.length, t.q.names.length + 1);
    for (const b of s) assert.ok(b.x > -2 && b.x + b.w < W + 2 && b.y > (kind === "beats" ? 130 : 72) && b.y + b.h <= H - tray + 2 && b.w >= 60, `${what} ${b.label} ${[b.x, b.y, b.w].map(Math.round)}`);
    await t.wait(6);
    t.g.press(kind !== "beats" ? s.find((b) => b.it.press.w === t.q.want).it.press : s[0].it.press);
    assert.ok(t.q.over || t.q.count === 1);
  }
});
test("wrong twice: a hand shows the pair, slowly, and then it is his turn", async () => {
  for (const kind of ["rhyme", "start", "letter"]) {
    const t = table(kind, 2, { first: false, guide: true });
    await t.wait(7);
    const { lead, want } = t.q, wrong = wrongOf(t.q);
    for (let i = 0; i < 2; i++) { t.tap(wrong); await t.wait(4); }
    assert.deepEqual(t.shown.map((x) => x[0]), kind === "letter" ? [wrong, want] : [wrong, lead, want]);
    assert.equal(t.wins.length, 0);
    assert.equal(t.q.busy, false);
    t.tap(want);
    await t.wait(4);
    assert.deepEqual(t.wins, [{ alone: false, clean: false }]);
  }
});
test("a double tap is one mistake, and a wrong tap before the question is only play", async () => {
  const t = table("rhyme", 2, { guide: true });
  await t.wait(0.3);
  const wrong = wrongOf(t.q);
  t.tap(wrong); await t.wait(0.2); t.tap(wrong);
  assert.deepEqual([t.q.miss, t.shown.length], [0, 0]);
  await t.wait(9);
  t.tap(wrong); await t.wait(0.2); t.tap(wrong);
  assert.deepEqual([t.q.miss, t.shown.length], [1, 0]);
  await t.wait(2);
  t.tap(wrong);
  assert.equal(t.q.miss, 2);
  assert.ok(t.shown.length);
});
