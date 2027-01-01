/* The one scale all games go by: next/engine/grow.js. node --test tests/grow.cjs */
const { test } = require("node:test"), assert = require("node:assert/strict");
const kept = {}; globalThis.localStorage = { getItem: (k) => kept[k] ?? null, setItem: (k, v) => (kept[k] = v) };
require("../next/engine/grow.js"); const G = globalThis.Grow, { rules: R, STEPS, SCALE } = G, Run = require("../learn-run.js");
const dice = (n) => () => ((n = (n * 16807) % 2147483647) - 1) / 2147483646, median = (l) => l.sort((a, b) => a - b)[l.length >> 1];

test("every level of every game stands on a step; the steps never go down, and there is a game for every step", () => {
  for (const kind of G.KINDS) {
    for (const [g, l] of Object.entries(STEPS[kind])) { assert.ok(l.every((s, i) => Number.isInteger(s) && s >= (l[i - 1] || 1) && s <= SCALE[kind].length), g); }
    SCALE[kind].forEach(([name, like], i) => assert.ok(name && like && Object.values(STEPS[kind]).some((l) => l.includes(i + 1)), `${kind} ${i + 1}: no game`));
  }
  for (const road of ["numbers", "words", "spell"]) assert.equal(STEPS[G.kindOf("road:" + road)]["road:" + road].length, Run.ROADS[road].length, road);
  assert.equal(new Set(G.KINDS.flatMap((k) => Object.keys(STEPS[k]))).size, G.KINDS.flatMap((k) => Object.keys(STEPS[k])).length, "a game stands on two scales");
});

test("start with small groups, listening and the first sound", () => {
  const s = R.clean(null); assert.deepEqual(s.at, { numbers: 1, reading: 1, spelling: 1 }); assert.equal(R.letters(s), 1);
  assert.deepEqual(["pop", "bridge", "count", "read", "write"].map((g) => R.level(s, g)), [1, 1, 1, 1, 1]); for (const kind of G.KINDS) for (const [g, l] of Object.entries(STEPS[kind])) if (!g.startsWith("road:")) assert.equal(new Set(Array.from({ length: 4 * G.top(kind) }, (_, i) => R.level(R.put(s, kind, 1 + i / 4), g))).size, l.length, "a level of " + g + " that he never meets");
});

test("three independent answers build evidence, a hint breaks the run, and a miss makes it easier", () => {
  let s = R.clean(null);
  const answer = (how = "alone") => { s = R.saw(s, "count", R.level(s, "count"), how); };
  answer(); answer(); assert.equal(s.at.numbers, 1);
  answer("helped"); answer(); answer(); assert.equal(s.at.numbers, 1);
  answer(); assert.equal(s.at.numbers, 2);
  assert.equal(R.level(s, "feed"), 4); assert.equal(s.at.reading, 1);
  answer("missed"); assert.equal(s.at.numbers, 1); assert.equal(s.leap.numbers, 0.5);
  assert.equal(R.saw(s, "bridge", 6, "missed"), s);
});

test("a grown-up puts him somewhere: at once in every game, and with stay nothing moves him", () => {
  let s = R.put(R.saw(R.clean(null), "bridge", 2, "alone"), "numbers", 8); assert.equal(s.at.numbers, 8); assert.equal(R.level(s, "jump"), 4); assert.equal(R.level(s, "bridge"), 5);
  assert.notEqual(R.saw(s, "jump", 4, "alone"), s); s = R.put(s, "numbers", 5, true); for (const how of ["alone", "missed"]) assert.equal(R.saw(s, "jump", 2, how), s); assert.equal(R.raced(s, "numbers", 9, true, false), s); assert.equal(Math.floor(R.put(s, "numbers", 99).at.numbers), 11); assert.equal(R.put(s, "numbers", 5).stay.numbers, 0);
});

// A game whose first level is above him is not what he plays yet. A made-up child: how likely he does a puzzle of this step alone, when he can do steps up to `can`. Nobody is right always, nor wrong always.
const chance = (can, step) => 0.04 + 0.93 / (1 + Math.exp((step - can - 0.9) * 2.2));
test("made-up children of every level: within thirty three-question rounds all games stand where he stands, he does most of them alone, and a hard game does not spoil the others", () => {
  const most = (kind) => Math.max(...SCALE[kind].map((_, i) => i + 1).filter((x) => Object.entries(STEPS[kind]).filter(([g, l]) => !g.startsWith("road:") && l.at(-1) >= x).length > 1)); // As far as two games go.
  for (const kind of G.KINDS) for (let can = 1; can <= most(kind); can++) {
    const games = Object.keys(STEPS[kind]).filter((g) => !g.startsWith("road:")), ends = [], alone = [];
    for (let child = 1; child <= 40; child++) {
      const r = dice(child * 7919 + can), hard = games[child % games.length]; let s = R.clean(null), ok = 0;
      for (let i = 0; i < 150; i++) {
        const open = games.filter((x) => STEPS[kind][x][0] <= s.at[kind]), g = open[Math.floor(i / 5 + r()) % open.length], l = R.level(s, g), step = STEPS[kind][g][l - 1], good = r() < chance(can - (g === hard ? 2 : 0), step);
        s = R.saw(s, g, l, good ? "alone" : "missed"); if (i >= 90) ok += good; if (i === 89) ends.push(Math.floor(s.at[kind]));
      }
      alone.push(ok / 60);
    }
    const m = median(ends), a = median(alone); assert.ok(Math.abs(m - can) <= 1.5, `${kind}: a child of step ${can} stands on ${m}`); assert.ok(a >= 0.55 && (a <= 0.93 || can > most(kind) - 3), `${kind}: a child of step ${can} does ${Math.round(a * 100)} % alone`);
  }
});

test("the races and the scale go together: a race takes the scale along, the scale takes the next race along", () => {
  let s = R.clean(null); s = R.raced(s, "numbers", 7, true, false); assert.equal(R.place(s, "road:numbers"), 7); assert.ok(R.level(s, "jump") >= 3, "the other games did not notice");
  s = R.raced(s, "numbers", 4, false, true); assert.equal(R.place(s, "road:numbers"), 4); assert.ok(s.at.numbers < 6);
});

test("it is kept on the device, survives nonsense, and starts from what the games before it knew", () => {
  assert.equal(G.level("bridge"), 1); for (let i=0;i<8;i++) assert.equal(typeof G.saw("bridge", G.level("bridge"), "alone"), "number"); assert.equal(JSON.parse(kept["learn-scale"]).at.numbers, 4); assert.equal(G.view().find((v) => v.kind === "numbers").step, 4);
  for (const x of ["{", "7", '{"v":1,"at":{"numbers":"x","reading":99},"off":{"nobody":3,"pop":-77}}']) { kept["learn-scale"] = x; const v = G.view(); assert.ok(v.every((k) => k.step >= 1 && k.step <= k.of && k.name && k.like), x); }
  const { execFileSync } = require("node:child_process"), old = { "learn-levels": { spell: { level: 3, run: 1 }, jump: { level: 4 } }, "learn-run": { at: { words: 28 } } };
  const out = execFileSync(process.execPath, ["-e", `const k=${JSON.stringify(Object.fromEntries(Object.entries(old).map(([a, b]) => [a, JSON.stringify(b)])))};globalThis.localStorage={getItem:(x)=>k[x]??null,setItem(){}};require("./next/engine/grow.js");console.log(JSON.stringify(Grow.view().map((v)=>v.step)))`], { cwd: require("node:path").join(__dirname, ".."), encoding: "utf8" });
  assert.deepEqual(JSON.parse(out), [8, 5, 5]);
});
test("the grown-ups' page has one line for every level of every earlier game, so it never says less than he can do", () => {
  const code = require("node:fs").readFileSync(require.resolve("../report.js"), "utf8"), from = code.indexOf("const SKILLS = [") + 15, SKILLS = require("node:vm").runInNewContext(`const runs = () => null; (${code.slice(from, code.indexOf("\n  ];", from))}\n])`);
  const lines = Object.fromEntries(SKILLS.flatMap(([, , , games]) => games.map(([key, , levels]) => [key, levels?.length])));
  const NEW = ["count", "read", "sound", "ear", "write"], NUMBERS = ["blocks"]; // The new app's own ladders stand on its own page (next/grownups); how far he counts blocks is said there as sums to try again.
  for (const kind of G.KINDS) for (const [game, steps] of Object.entries(STEPS[kind])) if (!game.startsWith("road:") && ![...NEW, ...NUMBERS].includes(game)) assert.equal(lines[game], steps.length, `${game}: ${lines[game]} lines for ${steps.length} levels`);
});
