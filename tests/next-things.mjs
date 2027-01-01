import test from "node:test";
import assert from "node:assert/strict";
import { THINGS } from "../next/engine/words.js";
import { Mesh } from "../next/engine/three.js";
import { thing } from "../next/things/index.js";

// Words whose things are built before (or after) they stand in engine/words.js.
const NAMED = "igloo apple goat gift octopus otter king key kite egg elephant umbrella rat rocket vest wig watch yak yoyo zebra zip shell shop chair chest thumb bat rug mug bun hut ram tin jam pup nest hand truck plug clock brick belt desk stamp milk plant bell wing bath moth lock brush dress shed stick bench".split(" ");
const words = [...new Set([...Object.values(THINGS).flat(), ...NAMED])];
// How a game hangs it: one mesh for each part, turning around its own hinge.
const hang = (spec) => Object.fromEntries(Object.entries(spec.parts()).map(([name, part]) => { const from = spec.from?.[name] || [0, 0, 0], m = new Mesh(part.build(from)); m.position.fromArray(from); return [name, m]; }));
const pose = (p) => Object.values(p).map((m) => ({ at: m.position.clone(), turn: m.quaternion.clone(), size: m.scale.clone() }));
const same = (a, b) => a.every((x, i) => x.at.distanceTo(b[i].at) < 1e-6 && x.turn.angleTo(b[i].turn) < 1e-4 && x.size.distanceTo(b[i].size) < 1e-6);

test("every word has its thing", () => assert.ok(words.length >= 49 + NAMED.length));
for (const word of words) test(word, async () => {
  const spec = await thing(word), p = hang(spec), parts = Object.values(p);
  assert.ok(parts.length <= 3, "at most 3 parts");
  const triangles = parts.reduce((n, m) => n + m.geometry.index.count / 3, 0);
  assert.ok(triangles <= 6000, `${triangles} triangles`); // 3000 until December 24, 15:20: round is round by itself now (shape.js), and the screens have the room.
  const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
  for (const m of parts) { const a = m.geometry.attributes.position; for (let i = 0; i < a.array.length; i++) { const v = a.array[i] + m.position.getComponent(i % 3); assert.ok(Number.isFinite(v)); low[i % 3] = Math.min(low[i % 3], v); high[i % 3] = Math.max(high[i % 3], v); } }
  const size = high.map((h, i) => h - low[i]), big = Math.max(...size);
  assert.ok(Math.abs(low[1]) < 0.015, `stands on y = 0, not ${low[1].toFixed(3)}`);
  assert.ok(big >= 0.8 && big <= 1.2, `0.8 to 1.2, not ${size.map((x) => x.toFixed(2))}`);
  for (const i of [0, 2]) assert.ok(Math.abs(high[i] + low[i]) / 2 <= 0.08, `middle ${"xyz"[i]} at ${((high[i] + low[i]) / 2).toFixed(2)}`);
  assert.ok(spec.long > 0 && typeof spec.sound === "string");
  const first = pose(p);
  let moved = false;
  for (let i = 0; i <= 50; i++) {
    spec.act(p, i / 50);
    const now = pose(p);
    for (const x of now) assert.ok([...x.at.toArray(), ...x.turn.toArray(), ...x.size.toArray()].every(Number.isFinite));
    if (i === 0) assert.ok(same(first, now), "begins at rest");
    moved ||= !same(first, now);
  }
  assert.ok(moved, "does something");
  assert.ok(same(first, pose(p)), "ends as it began");
});

test("the guide's point hits the pen barrel as the nib lifts and writes", async () => {
  const { Raycaster, Vector3 } = await import("../next/engine/three.js");
  const spec = await thing("pen"), parts = hang(spec);
  for (let i = 0; i <= 50; i++) {
    spec.act(parts, i / 50);
    parts.pen.updateMatrixWorld(true);
    const ray = new Raycaster(new Vector3(0, 0.55, 3), new Vector3(0, 0, -1));
    assert.ok(ray.intersectObject(parts.pen).length, "miss at " + i / 50);
  }
});
