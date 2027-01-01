/* What the recording page hears, and the clean-up of a parent's recording. node --test tests/own-sounds.cjs */
const { test } = require("node:test"), assert = require("node:assert/strict"), { ear, tidy, voice, fault } = require("../own-sounds.js");
const RATE = 48000;
// A made-up tape: a quiet room, with noise bursts [from, to, how loud] in it.
function tape(long, ...parts) {
  let r = 7;
  const noise = () => ((r = (r * 16807) % 2147483647) / 2147483647) * 2 - 1;
  return Float32Array.from({ length: long * RATE }, (_, i) => { const t = i / RATE, p = parts.find(([a, b]) => t >= a && t < b); return noise() * (p ? p[2] : 0.0008); });
}
const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a} is not near ${b}`);
test("a held sound is cut to itself, whole, and loud enough", () => {
  const t = tidy(tape(4, [1, 3, 0.05]), RATE);
  near(t.long, 2, 0.05, "length");
  near(t.data.length / RATE, 2.07, 0.06, "with a little air");
  const rms = Math.sqrt(t.data.reduce((s, v) => s + v * v, 0) / t.data.length);
  near(rms, 0.16, 0.03, "loudness");
  assert.ok(t.data.every((v) => Math.abs(v) <= 1) && Math.abs(t.data[0]) < 0.01);
});
test("a tap on the button before or after is not part of it", () => {
  const t = tidy(tape(4, [0.1, 0.13, 0.08], [1, 2.5, 0.2], [3.4, 3.43, 0.1]), RATE);
  near(t.long, 1.5, 0.05, "length");
});
test("a knock louder than the voice does not win", () => {
  near(tidy(tape(4, [1, 3, 0.1], [3.5, 3.53, 0.5]), RATE).long, 2, 0.05, "length");
});
test("a sound that fills the whole tape is still a sound", () => {
  near(tidy(tape(2, [0.05, 2, 0.1]), RATE).long, 1.95, 0.06, "length");
});
test("the small silence inside a word stays, and a short t stays short", () => {
  near(tidy(tape(3, [1, 1.3, 0.2], [1.55, 1.63, 0.1]), RATE).long, 0.63, 0.05, "a slow sit");
  near(tidy(tape(3, [1, 1.06, 0.1]), RATE).long, 0.06, 0.03, "t");
});
test("an empty room, or nothing at all, is no sound", () => {
  assert.equal(tidy(tape(3), RATE), null);
  assert.equal(tidy(Float32Array.from(tape(3), (v) => v * 20), RATE), null, "a noisy room is still only a room");
  assert.equal(tidy(new Float32Array(0), RATE), null);
});
test("a breath in the middle of a whole line does not cost half of it", () => {
  const line = tape(5, [1, 1.9, 0.2], [2.6, 3.8, 0.2]);
  near(tidy(line, RATE, 110).long, 2.8, 0.05, "the whole line");
  near(tidy(line, RATE).long, 1.2, 0.05, "a single word is still cut to itself");
});

// A made-up voice: 110 Hz and what sounds with it.
const hum = (long, loud = 0.2) => (t) => (t < long ? [1, 2, 3, 4, 5].reduce((v, k) => v + Math.sin(2 * Math.PI * 110 * k * t) / k, 0) * loud * 0.5 : 0);
const air = (long, loud = 0.1) => { let r = 11; return (t) => (t < long ? (((r = (r * 16807) % 2147483647) / 2147483647) * 2 - 1) * loud : 0); };
// He presses, and says this after `after` seconds. What comes out, and when.
function press(sound, { after = 0.6, room = 0.0004, o = {}, stop = 0 } = {}) {
  let r = 5, rum = 0, t = 0, out = null, began = null;
  const noise = () => ((r = (r * 16807) % 2147483647) / 2147483647) * 2 - 1, long = [], e = ear(RATE, (_, l) => long.push(l));
  const feed = (f) => { e.feed(Float32Array.from({ length: 128 }, (_, i) => { rum += 0.013 * (noise() - rum); return rum * room * 21 + noise() * room * 0.3 + (f ? f(t + i / RATE) || 0 : 0); })); t += 128 / RATE; };
  while (t < 1) feed();
  e.listen({ ...o, now: () => (began = t) }, (tape, why) => (out = { tape, why, at: t }));
  const from = t;
  while (!out && t < from + 30) { feed((x) => (x - from >= after ? sound(x - from - after) : 0)); if (stop && t > from + stop) e.stop(); }
  return { ...out, took: out.at - from - after, began: began - from, long: Math.max(...long), e };
}
test("the ear waits, hears one sound, and ends by itself after it", () => {
  const s = press(air(2));
  assert.equal(s.why, "heard");
  near(s.took, 2.6, 0.1, "it ends soon after the sound");
  near(s.long, 2, 0.1, "and knows how long he holds it");
  near(tidy(s.tape, RATE).long, 2, 0.05, "all of it is there");
  assert.equal(fault(tidy(s.tape, RATE), "hold", true), "");
  assert.ok(s.began > 0.2 && s.began < 0.3, "the tap on the button passes first");
});
test("it hears a quiet f from an arm's length, and not the rumble of the room", () => {
  assert.equal(press(air(1.5, 0.004)).why, "heard");
  const n = press(() => 0, { room: 0.01 });
  assert.equal(n.why, "nothing");
  near(n.at, 9.3, 0.2, "it gives up after eight seconds");
});
test("a click is not a sound; a breath before it does not end it too early", () => {
  assert.equal(press((t) => (t < 0.008 ? 0.5 : 0)).why, "nothing");
  const s = press((t) => (t < 0.08 ? air(1, 0.02)(t) : t > 1 && t < 2.6 ? 0.1 * Math.sin(t * 5000) : 0), { o: { least: 0.3 } });
  near(tidy(s.tape, RATE).long, 1.6, 0.08, "the real one");
});
test("a sound without an end stops after five seconds, a line may take nine; he can stop it too", () => {
  const s = press(air(99));
  assert.equal(s.why, "full");
  near(s.took, 5, 0.1, "length");
  assert.equal(fault(tidy(s.tape, RATE), "hold", true), "cut");
  near(press(air(99), { o: { most: 9 } }).took, 9, 0.1, "a line");
  const mine = press(air(99), { stop: 2 });
  assert.deepEqual([mine.why, fault(tidy(mine.tape, RATE), "hold", true)], ["stopped", "cut"]);
});
test("what is wrong with it: too early, too quiet, too loud, too short, too long", () => {
  const f = (sound, kind, isAir, o) => { const s = press(sound, o), t = tidy(s.tape, RATE); return t ? fault(t, kind, isAir) : "nothing"; };
  assert.equal(f(hum(2), "hold", false, { after: 0.1 }), "early");
  assert.equal(f(hum(2, 0.03), "hold", false, { room: 0.0012 }), "quiet");
  assert.equal(f(hum(2, 2.4), "hold"), "loud");
  assert.equal(f(hum(0.5), "hold"), "short");
  assert.equal(f(hum(2), "hold"), "");
  assert.equal(f(hum(0.15), "short"), "", "a d");
  assert.equal(f(hum(0.45), "short"), "long", "dee");
  assert.equal(f(air(0.05), "short", true), "", "a t");
  assert.equal(f(air(0.4), "short", true), "", "a long breath is still an h");
});
test("a voice in a sound that is only air: its name, or an uh after it", () => {
  const f = (sound, kind) => fault(tidy(press(sound).tape, RATE), kind, true);
  assert.equal(f((t) => (t < 0.05 ? air(1)(t) : hum(0.25)(t)), "short"), "voice", "tuh");
  assert.equal(f((t) => (t < 0.18 ? hum(1)(t) : air(0.45)(t)), "hold"), "voice", "ess");
  assert.equal(voice(tidy(press(air(2)).tape, RATE)), 0, "ssss");
  assert.ok(voice(tidy(press(hum(1)).tape, RATE)) > 0.9, "aaaa");
});
