/* The one control for driving (next/engine/pull.js): what it makes of a child's finger. Without a browser. Run: node --test tests/pull.cjs */
"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
require("../next/engine/pull.js");
const Pull = globalThis.Pull, FPS = 60;
// One finger from a to b in so many seconds. shake: it trembles so far. Returns the finger and all the way it gave.
function drag(f, a, b, seconds, { id = 1, shake = 0, lift = true, rest = 0.6, each } = {}) {
  const got = { x: 0, y: 0, back: 0, steps: [] }, n = Math.max(1, Math.round(seconds * FPS)), go = () => { const s = f.step(1 / FPS); got.x += s.dx; got.y += s.dy; got.steps.push(s.dx); got.back = Math.min(got.back, s.dx); };
  f.down(id, a[0], a[1]);
  for (let i = 1; i <= n; i++) { const k = i / n, j = i < n ? (i % 2 ? shake : -shake) : 0; f.to(id, a[0] + (b[0] - a[0]) * k + j, a[1] + (b[1] - a[1]) * k - j); go(); each?.(i); }
  if (lift) got.what = f.up(id);
  for (let i = 0; i < rest * FPS; i++) go();
  return got;
}
const near = (got, want, by, what) => assert.ok(Math.abs(got - want) <= by, `${what}: ${got.toFixed(1)}, not ${want}`);

test("a trembling finger moves nothing; a long shaky drag ends where the finger ended", () => {
  const f = new Pull.Finger(); f.down(1, 100, 100);
  let way = 0;
  for (let i = 0; i < 300; i++) { assert.equal(f.to(1, 100 + 3 * Math.sin(i), 100 + 3 * Math.cos(i * 1.7) * 0.5), false); way += Math.abs(f.step(1 / FPS).dx); }
  assert.equal(way, 0);
  assert.equal(f.up(1), null, "five seconds on the glass is no tap");
  near(drag(new Pull.Finger(), [50, 300], [250, 300], 2, { shake: 3 }).x, 200, 4, "shaky");
});
test("short: under 14 points is a tap, 20 points moves; slow and quick ones arrive whole", () => {
  const tap = drag(new Pull.Finger(), [100, 100], [107, 100], 0.2);
  assert.deepEqual([tap.what, tap.x], ["tap", 0]);
  const short = drag(new Pull.Finger(), [100, 100], [120, 100], 0.3);
  assert.equal(short.what, "drag");
  near(short.x, 20, 4, "short");
  near(drag(new Pull.Finger(), [40, 100], [240, 100], 6).x, 200, 4, "slow");
  near(drag(new Pull.Finger(), [40, 100], [240, 100], 0.1).x, 200, 4, "quick");
});
test("a thumb first, then the finger: the moving one counts; a second finger in the middle changes nothing; a palm does nothing", () => {
  const f = new Pull.Finger(); f.down(9, 20, 600);
  near(drag(f, [100, 300], [220, 300], 1).x, 120, 4, "with a thumb on the glass");
  assert.equal(f.up(9), null, "and the thumb, lifted alone, does nothing");
  const g = new Pull.Finger(), two = drag(g, [100, 300], [220, 300], 1, { each: (i) => { if (i === 30) g.down(2, 300, 200); if (i > 30) g.to(2, 300 - i * 3, 200); } });
  near(two.x, 120, 4, "a second finger");
  const p = new Pull.Finger();
  assert.equal(p.down(1, 100, 100, Pull.PALM + 10), false);
  assert.equal(p.to(1, 300, 100), false);
  assert.equal(p.step(1 / FPS).dx, 0);
});
test("lifting, or the phone taking the touch away: nothing jumps, nothing is thrown, nothing goes back", () => {
  for (const lost of [false, true]) {
    const f = new Pull.Finger(), got = drag(f, [100, 100], [300, 100], 1, { lift: false, rest: 0 });
    f.up(1, lost);
    let more = 0;
    for (let i = 0; i < FPS; i++) { const s = f.step(1 / FPS); assert.ok(s.dx >= 0 && !s.held); more += s.dx; }
    assert.ok(more < 9, `${more.toFixed(1)} points after`);
    near(got.x + more, 200, 4, "all of the way");
  }
  const f = new Pull.Finger(); f.down(1, 100, 100);
  assert.equal(f.up(1, true), null, "taken away is never a tap");
});
test("the page was hidden for five seconds: no leap", () => {
  const f = new Pull.Finger(); f.down(1, 100, 100); f.to(1, 130, 100);
  const s = f.step(5);
  assert.ok(s.dx >= 0 && s.dx <= 27.1, `${s.dx}`);
  const lane = new Pull.Lane({ lanes: [-3, 0, 3], per: 40 });
  assert.ok(Math.abs(lane.step(5, { dx: s.dx, held: true })) < 1.2);
});
test("on the road: never off it, into the middle of a lane when the finger rests, the same drag the same place", () => {
  const run = () => {
    const f = new Pull.Finger(), lane = new Pull.Lane({ lanes: [-3, 0, 3], per: 40 }), seen = [];
    const frame = () => { const s = f.step(1 / FPS); seen.push(lane.step(1 / FPS, s)); };
    for (const to of [900, -900, 440]) { f.down(1, 200, 100); for (let i = 1; i <= 30; i++) { f.to(1, 200 + (to - 200) * (i / 30), 100); frame(); } f.up(1); for (let i = 0; i < 90; i++) frame(); }
    return seen;
  };
  const a = run();
  assert.ok(a.every((x) => Math.abs(x) <= 3 + 0.35 * 3 + 1e-6));
  near(a.at(-1), 3, 0.05, "rests in the middle of the lane");
  for (let n = 0; n < 9; n++) assert.deepEqual(run(), a);
});
test("short strokes one after the other add up: a finger that has just left gets a moment before the lane takes over", () => {
  const f = new Pull.Finger(), lane = new Pull.Lane({ lanes: [-3, 0, 3], per: 40 }), frame = () => lane.step(1 / FPS, f.step(1 / FPS));
  for (let n = 1; n <= 4; n++) { f.down(n, 100, 100); for (let i = 1; i <= 12; i++) { f.to(n, 100 + i * 3, 100); frame(); } f.up(n); for (let i = 0; i < 12; i++) frame(); }
  for (let i = 0; i < 90; i++) frame();
  near(lane.x, 3, 0.05, "four strokes of 36 points are one lane");
});
test("a thumb that has held the phone for longer than a second and lifts is no tap; a slow small tap still is", () => {
  for (const [seconds, what] of [[0.8, "tap"], [1.3, null]]) { const f = new Pull.Finger(); f.down(1, 40, 600); for (let t = 0; t < seconds; t += 1 / 60) f.step(1 / 60); assert.equal(f.up(1), what, `${seconds} s`); }
});

test("on a page: a button keeps its own touch, a tap is told when he lets go, off means nothing", () => {
  const on = {}, el = { style: {}, addEventListener: (t, f) => (on[t] = f), removeEventListener() {}, setPointerCapture() {} }, taps = [], starts = [];
  let off = false;
  const pull = Pull.on(el, { off: () => off, tap: (e) => taps.push(e), start: () => starts.push(1) }), ev = (x, more) => ({ pointerId: 1, clientX: x, clientY: 5, target: { closest: () => null }, ...more });
  assert.equal(el.style.touchAction, "none");
  on.pointerdown(ev(10)); assert.equal(taps.length, 0); on.pointerup(ev(12));
  assert.deepEqual(taps, [{ x: 12, y: 5 }]);
  on.pointerdown(ev(10, { target: { closest: () => ({}) } })); on.pointermove(ev(90));
  assert.equal(starts.length, 0);
  off = true; on.pointerdown(ev(10)); on.pointerup(ev(10));
  assert.equal(taps.length, 1);
  assert.equal(pull.held, false);
});
