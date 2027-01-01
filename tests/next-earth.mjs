/* The Earth: the land lies on the ball without holes or triangles standing out, everyone stands where it says, and no question has two right answers. */
import test from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { takes } from "../next/engine/sound.js";
import { LANDS, R, RAD, SEAS, continentOf } from "../next/games/earth-geo.js";
import { ANIMALS, FLAGS, MOUNTAINS, PRESENTS, THINGS, TOWNS, TREES, crowd, daylight, inSight, question, turned } from "../next/games/earth-rules.js";
import { plate } from "../next/games/earth-world.js";

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

for (const L of LANDS) test(`${L.name}: a raised piece with fine triangles, none facing in, no hole`, () => {
  const m = plate(L.id), at = (i) => m.pos.slice(i * 3, i * 3 + 3), name = (p) => p.map((v) => v.toFixed(5)).join(",");
  const edges = new Map();
  assert.ok(m.idx.length / 3 > 200, "it is there");
  for (let i = 0; i < m.idx.length; i += 3) {
    const t = [0, 1, 2].map((k) => at(m.idx[i + k]));
    for (const p of t) assert.ok(Math.hypot(...p) >= R, "under the sea");
    assert.ok(dot(cross(sub(t[1], t[0]), sub(t[2], t[0])), t[0]) > 0, "a triangle faces inwards");
    for (let k = 0; k < 3; k++) {
      const a = t[k], b = t[(k + 1) % 3], angle = Math.acos(Math.min(1, dot(a, b) / Math.hypot(...a) / Math.hypot(...b))) / RAD;
      assert.ok(angle < 7, "an edge of " + angle.toFixed(1) + " degrees");
      const back = name(b) + " " + name(a);
      if (edges.has(back)) edges.delete(back); else edges.set(name(a) + " " + name(b), [a, b]);
    }
  }
  // What is open may only be the foot of the rim, down at the sea.
  for (const [a, b] of edges.values()) assert.ok(Math.hypot(...a) < R + 0.002 && Math.hypot(...b) < R + 0.002, "a slit above the sea");
});

test("everyone stands on its own continent, with room beside it", () => {
  for (const a of [...ANIMALS, ...THINGS]) assert.equal(continentOf(...a.at), a.land, a.id);
  for (const [land, at] of Object.entries(FLAGS)) assert.equal(continentOf(...at), land, "flag " + land);
  for (const [list, what] of [[MOUNTAINS, "mountain"], [TREES, "tree"], [TOWNS, "town"]]) for (const p of list) assert.ok(continentOf(p[0], p[1]), `a ${what} stands in the sea at ${p}`);
  assert.ok(crowd()[0] > 11, "too close: " + crowd()[1]);
  assert.equal(new Set(PRESENTS).size, 12);
});

test("north is up and east is right", () => {
  const [x, y] = turned([30, 20], [0, 0]);
  assert.ok(x > 0 && y > 0);
  assert.ok(turned([40, 50], [40, 50])[2] > 0.999, "what the globe shows is in front");
});

for (let level = 1; level <= 4; level++) test(`level ${level}: 3000 questions, one right answer, never always in the same place`, () => {
  let seed = level * 977;
  const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647, first = [0, 0, 0], sides = [0, 0];
  for (let i = 0; i < 3000; i++) {
    const q = question(level, rnd);
    assert.ok(q, "no question");
    assert.ok(q.choices.length >= 3, q.item + ": fewer than three to choose from");
    assert.equal(new Set(q.choices).size, q.choices.length);
    const right = q.choices.filter((c) => q.right.includes(c));
    assert.equal(right.length, 1, `${q.item}: ${right.length} right answers among ${q.choices}`);
    first[Math.min(2, q.choices.indexOf(right[0]))]++;
    const who = ANIMALS.find((a) => a.id === right[0]) || LANDS.find((l) => l.id === right[0]);
    if (who) { assert.ok(inSight(who.at, q.view, 0.3), q.item + ": the right one is out of sight"); sides[turned(who.at, q.view)[0] < 0 ? 0 : 1]++; }
    if (q.kind === "sleep") { assert.ok(daylight(who.at, q.view, q.sun) < -0.1); for (const id of q.choices) if (id !== right[0]) assert.ok(daylight(ANIMALS.find((a) => a.id === id).at, q.view, q.sun) > 0.1, "two would sleep"); }
    assert.ok(q.line.split(" ").length <= 8, q.line);
  }
  assert.ok(first.every((n) => n > 200), "the right one is nearly always listed in one place: " + first);
  if (sides[0] + sides[1] > 500) assert.ok(Math.min(...sides) > (sides[0] + sides[1]) * 0.25, "the right one is nearly always on one side: " + sides);
});

const VOICE = JSON.parse(readFileSync(new URL("../next/sounds/words.json", import.meta.url), "utf8")), heard = (line) => takes(VOICE, line).length > 0;

test("nothing is asked or named that he cannot hear", () => {
  let seed = 11;
  const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  for (const x of [...LANDS, ...SEAS, ...ANIMALS]) assert.ok(heard(x.name), "no voice: " + x.name);
  for (let level = 1; level <= 4; level++) for (let i = 0; i < 1000; i++) { const q = question(level, rnd); assert.ok(heard(q.line), "no voice: " + q.line); }
  assert.ok(heard("Turn the Earth!"));
});

const play = (script, env, [wide, high]) => {
  const out = mkdtempSync(path.join(tmpdir(), "earth-"));
  return new Promise((done, no) => execFile("node", ["scripts/play.mjs", "next/games/earth.js", `tests/plays/${script}.mjs`, out, String(wide), String(high)], { cwd: new URL("..", import.meta.url), env: { ...process.env, MOST: "300", ...env, PLAIN: "1" }, maxBuffer: 1 << 26, timeout: 600000 }, (e, text) => {
    rmSync(out, { recursive: true, force: true });
    if (e || !text.includes("no errors")) no(new Error(`${script}: ${e?.message || ""}\n${text.slice(-3000)}`)); else done(text);
  }));
};
for (const size of [[390, 664], [844, 340]]) test(`a child alone wins a star, ${size.join(" x ")}`, async () => {
  assert.match(await play("alone", { SEED: "4", STARS: "1" }, size), /"bad":\[\]/);
});
test("the biggest sea is found by the hand, though a whale swims where it points", async () => {
  assert.match(await play("earth-alone", { SEED: "4", STARS: "1", LEVEL: "3", MOST: "250" }, [390, 664]), /"bad":\[\]/);
});
test("he moves what he touches: the globe turns only when the globe is pulled", async () => {
  assert.match(await play("earth-touch", { SEED: "1" }, [390, 664]), /TOUCH/);
});
test("his first visit, to the star, the present and the way back", async () => {
  assert.match(await play("earth-first", { SEED: "1" }, [820, 1180]), /FIRST/);
});
test("a child who pulls everywhere at once: nothing hangs, nothing piles up", async () => {
  assert.match(await play("earth-storm", { SEED: "1", STEPS: "160" }, [844, 390]), /CALM/);
});
