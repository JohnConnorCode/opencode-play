/* The big toys (toy-*.js), built and played without a browser: both shapes, the change between them, and every trick. */
"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
const T = (global.THREE = require("../vendor/three-r128.min.js"));
const files = fs.readdirSync(path.join(__dirname, "..")).filter((f) => /^toy-(?!kit)\w+\.js$/.test(f)), S = files.map((f) => require("../" + f)).at(-1), v = new T.Vector3();
const span = (toy) => {
  let low = 1e9, high = -1e9;
  toy.group.updateMatrixWorld(true);
  toy.group.traverseVisible((m) => {
    if (!m.isMesh || !m.castShadow) return;
    const p = m.geometry.attributes.position;
    for (let i = 0; i < p.count; i += 3) { const { y } = v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); low = Math.min(low, y); high = Math.max(high, y); }
  });
  return [low, high];
};
const play = (toy, seconds, each = () => {}) => { for (let i = 0; i < seconds * 60; i++) { toy.step(1 / 60); each(i); } };
for (const [name, make] of Object.entries(S.toys)) test(name, () => {
  const toy = make();
  assert.match(toy.name, /^[A-Z][a-z]+$/);
  // On the ground in both shapes, or above it while flying; never sunk into it.
  for (const shape of [0, 1]) {
    toy.snap(shape);
    play(toy, 0.5);
    const [low, high] = span(toy);
    assert.ok(low > -0.06 && low < (shape || toy.wheels ? 0.12 : 1.2), `${name} ${shape} stands at ${low}`);
    assert.ok(high > 1.2 && high < 4, `${name} ${shape} is ${high} tall`);
    assert.ok(toy.tricks[shape ? "bot" : "car"].length > 3);
    // Every trick runs, ends by itself, and he is back where he was.
    for (const trick of toy.tricks[shape ? "bot" : "car"]) {
      toy.do(trick);
      let lowest = 1;
      play(toy, 5, (i) => i % 10 === 0 && (lowest = Math.min(lowest, span(toy)[0])));
      assert.equal(toy.trick, null, `${name}: ${trick} ends`);
      assert.ok(lowest > -0.2, `${name}: ${trick} goes ${lowest} into the ground`);
    }
    play(toy, 1);
    if (shape || toy.wheels) assert.ok(Math.abs(span(toy)[1] - high) < 0.12, `${name} ${shape} is himself again`); // In the air his wings beat.
  }
  // He changes once when asked, both ways, and says when he lands.
  const landed = [];
  toy.onland = (m) => landed.push(m);
  assert.equal(toy.change(0), true);
  assert.equal(toy.change(0), false, "not twice");
  play(toy, 3);
  assert.equal(toy.m, 0);
  toy.change();
  play(toy, 3);
  assert.deepEqual([toy.m, ...landed], [1, 0, 1]);
  // The lever: he stops where it is held, forwards and back, and never breaks on the way; let go, he runs to the nearer end.
  toy.trick = null;
  for (const at of [0.55, 0.3, 0.85, 1, 0.4]) {
    toy.pull = at;
    play(toy, 1, () => assert.ok(Number.isFinite(toy.m)));
    assert.equal(toy.m, at);
    const [low, high] = span(toy);
    assert.ok(low > -0.12 && high < 4.6, `${name} at ${at}: ${low} to ${high}`);
  }
  toy.pull = null;
  play(toy, 3);
  assert.deepEqual([toy.m, toy.want], [0, 0]);
  // Drawn in few strokes, with few points: an iPad has to draw him and a whole road.
  let strokes = 0, points = 0;
  toy.group.traverse((m) => { if (m.isMesh) { strokes++; points += m.geometry.index ? m.geometry.index.count / 3 : m.geometry.attributes.position.count / 3; } });
  assert.ok(strokes < 150 && points < 110000, `${name}: ${strokes} strokes, ${Math.round(points)} faces`);
});
