// The planets: one right answer to every question, never the same twice running, the right one not always in one place. Rules, and the game played as a child plays it, without a browser (scripts/play.mjs; what is looked for stands in tests/plays/planets-kit.mjs).
//   node --test tests/next-planets.mjs     node scripts/check.mjs planets
import test, { describe } from "node:test";
import assert from "node:assert/strict";
import { checks } from "./plays/planets-kit.mjs";
import { GIFTS, PLANETS, earths, nameOf, question } from "../next/games/planets-rules.js";

const ORDER = PLANETS.map((p) => p.id), D = Object.fromEntries(PLANETS.map((p) => [p.id, p.d]));
// What is true in the sky, written down apart from the game's own lists.
const TRUE = {
  rings: (x) => ["jupiter", "saturn", "uranus", "neptune"].includes(x), red: (x) => x === "mars" || x === "jupiter", stripes: (x) => x === "jupiter" || x === "saturn",
  blue: (x) => ["earth", "uranus", "neptune"].includes(x), hottest: (x) => x === "sun" || x === "venus", home: (x) => x === "earth",
  biggest: (x, all) => all.every((o) => D[x] >= D[o]), smallest: (x, all) => all.every((o) => D[x] <= D[o]),
};
function fits(q) {
  if (q.kind === "name") return (x) => x === q.item;
  if (q.kind === "like") return (x) => TRUE[q.item](x, q.choices);
  if (q.kind === "moons") return (x) => ({ earth: 1, mars: 2, mercury: 0, venus: 0 })[x] === q.n;
  if (q.kind === "after") return (x) => ORDER.indexOf(x) > ORDER.indexOf(q.x); // Whatever comes later could be argued for: only one may.
  if (q.kind === "race") return (x) => q.choices.every((o) => ORDER.indexOf(x) <= ORDER.indexOf(o));
  if (q.item === "jump-high") return (x) => x === "moon";
  return (x) => x === "earth";
}
for (const level of [1, 2, 3, 4]) test(`level ${level}: 3000 questions`, () => {
  let seed = level * 977; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647, places = [0, 0, 0], items = new Set(); let last = "", same = 0;
  for (let i = 0; i < 3000; i++) {
    const q = question(level, rnd, last);
    assert.equal(q.level, level); assert.equal(q.choices.length, 3); assert.equal(new Set(q.choices).size, 3);
    assert.deepEqual(q.choices.filter(fits(q)), [q.right], JSON.stringify(q));
    if (q.x) assert.ok(!q.choices.includes(q.x));
    assert.ok(q.line.split(" ").length <= 8, q.line);
    places[q.choices.indexOf(q.right)]++; items.add(q.item); if (q.item === last) same++; last = q.item;
  }
  for (const n of places) assert.ok(n > 800 && n < 1200, `the right one stands ${places}`);
  assert.ok(items.size >= 4 && !same, `${items.size} different, ${same} twice running`);
});
test("twelve gifts, each once; the great ones are as many Earths wide as said", () => {
  assert.equal(GIFTS.length, 12); assert.equal(new Set(GIFTS.map((g) => g.id)).size, 12);
  assert.deepEqual(["jupiter", "saturn", "uranus", "neptune"].map(earths), [11, 9, 4, 4]);
});

// Played: next/games/planets.js, through scripts/play.mjs.
const said = new Set([...PLANETS.map((p) => p.name), nameOf("sun"), nameOf("moon")]);
for (const level of [1, 2, 3, 4]) { let seed = level * 31; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647; for (let i = 0; i < 2000; i++) said.add(question(level, rnd).line); }
checks({ test, describe, assert, id: "planets", child: (size, play) => test(`a child alone, who does only what voice and hand show, wins a star, nothing stuck (${size})`, play), lines: said });

test("his finger: anywhere drives the rover and Mars turns under it, the rocket flies where it is let go, and a hand shows how to pull a planet", async () => {
  const { execFileSync } = await import("node:child_process"), { mkdtempSync, rmSync } = await import("node:fs"), { tmpdir } = await import("node:os"), path = await import("node:path");
  const out = mkdtempSync(path.join(tmpdir(), "planets-finger-"));
  try {
    for (const size of [["390", "664"], ["844", "340"]]) {
      let text; try { text = execFileSync(process.execPath, ["scripts/play.mjs", "next/games/planets.js", "tests/plays/planets-finger.mjs", out, ...size], { cwd: path.resolve(import.meta.dirname, ".."), env: { ...process.env, PLAIN: "1", SEED: "4" }, encoding: "utf8", maxBuffer: 1 << 27 }); } catch (e) { text = e.stdout || String(e); }
      assert.doesNotMatch(text, /FAILED/, size.join(" × ") + " " + text.slice(text.indexOf("FAILED"), text.indexOf("FAILED") + 600));
    }
  } finally { rmSync(out, { recursive: true, force: true }); }
});
