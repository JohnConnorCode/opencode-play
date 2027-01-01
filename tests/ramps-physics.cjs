const assert = require("node:assert/strict");
const P = require("../ramps-physics.js");
const close = (a, b, tolerance = 1e-8) =>
  assert.ok(Math.abs(a - b) < tolerance, a + " != " + b);
for (const height of [...P.heights, 0.8])
  for (const surface of ["wood", "felt"]) {
    const lane = P.track(height, surface);
    assert.ok(
      Number.isFinite(lane.duration) &&
        lane.duration > lane.arrival &&
        lane.acceleration > 0,
    );
    close(P.sample(lane, lane.arrival).x, P.line);
    close(P.sample(lane, lane.rampTime).x, 0);
    close(P.sample(lane, lane.rampTime).speed, lane.rampSpeed);
    close(P.sample(lane, lane.rampTime + lane.floorTime).x, P.mat);
    const final = P.sample(lane, lane.duration);
    close(final.speed, 0);
    assert.equal(final.stopped, true);
    assert.deepEqual(final, P.sample(lane, lane.duration + 100));
    let previous = P.sample(lane, 0);
    for (let t = 0.01; t < lane.duration; t += 0.01) {
      const point = P.sample(lane, t);
      assert.ok(point.x >= previous.x && point.y <= previous.y + 1e-9);
      assert.ok(point.speed >= 0 && Number.isFinite(point.angle));
      // Translation plus rotation never gains more energy than the height provides.
      const energy = 0.7 * point.speed ** 2 + P.gravity * (point.y - P.radius);
      assert.ok(energy <= P.gravity * height + 1e-8);
      previous = point;
    }
    for (const boundary of [
      lane.rampTime,
      lane.rampTime + lane.floorTime,
      lane.duration,
    ]) {
      const before = P.sample(lane, boundary - 1e-7),
        after = P.sample(lane, boundary + 1e-7);
      close(before.x, after.x, 1e-5);
      close(before.y, after.y, 1e-5);
      close(before.speed, after.speed, 1e-5);
      close(before.angle, after.angle, 1e-5);
    }
  }
for (const a of [0, 1])
  for (const b of [0, 1]) {
    const trial = P.experiment("height", [a, b]);
    assert.equal(
      trial.winner,
      a === b ? "together" : a > b ? "blue" : "orange",
    );
    assert.equal(trial.tracks[0].surface, trial.tracks[1].surface);
  }
for (const a of ["wood", "felt"])
  for (const b of ["wood", "felt"]) {
    const trial = P.experiment("surface", [a, b]);
    assert.equal(
      trial.winner,
      a === b ? "together" : a === "wood" ? "blue" : "orange",
    );
    assert.equal(trial.tracks[0].height, trial.tracks[1].height);
  }
const ideal = P.track(0.8);
close(
  ideal.acceleration,
  (5 / 7) * P.gravity * (Math.sin(ideal.angle) - 0.012 * Math.cos(ideal.angle)),
);
for (const args of [
  ["height", [2, 0]],
  ["surface", ["toString", "wood"]],
  ["height", []],
  ["unknown", [1, 0]],
])
  assert.throws(() => P.experiment(...args), RangeError);
for (const surface of ["toString", "__proto__", "sand", null])
  assert.throws(() => P.track(0.8, surface), RangeError);
assert.throws(() => P.sample(ideal, Infinity), RangeError);
assert.deepEqual(P.sample(ideal, -5), P.sample(ideal, 0));
console.log(
  "PASS: every ramp setting; height/surface comparisons and ties; energy bounds, segment continuity, finite motion, identical balls, exact finish times, final rest, and invalid inputs.",
);
