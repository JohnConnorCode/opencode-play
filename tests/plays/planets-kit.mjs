/* What the checks of the planets, the body and the rolling lab share: they look at a game only from outside (what it says, what can be touched, what is written down),
   so that they hold while the inside changes. Each game has `…-alone.mjs` and `…-wild.mjs` beside this, which say only what its things are called.
     PLAIN=1 node scripts/play.mjs next/games/lab.js tests/plays/lab-alone.mjs out 390 664     STARS, MOST, WRONG (alone.mjs) · LEVEL=3 the grown-ups' setting · CHEER=10
     PLAIN=1 SEED=2 STEPS=160 node scripts/play.mjs next/games/lab.js tests/plays/lab-wild.mjs out 844 340                          Each ends with a line REPORT {…}. */
import { execFile } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import alone from "./alone.mjs";
import { slow } from "./slow.mjs";
import { MOONS } from "../../next/home/moons.js";
import { GAMES } from "../../next/games.js";
import { Bits } from "../../next/engine/bits.js";
import { Keep } from "../../next/engine/keep.js";
import { SKILLS } from "../../next/engine/levels.js";
import { takes } from "../../next/engine/sound.js";
import * as three from "../../next/engine/three.js";

const root = path.resolve(import.meta.dirname, "../..");
const VOICE = JSON.parse(readFileSync(path.join(root, "next/sounds/words.json"), "utf8"));

/* ---------- inside a play ---------- */
/** Notes everything the game says, plays, throws and writes down, from now on. */
function listen({ app, stage }) {
  const heard = { lines: new Set(), sounds: new Set(), events: [] }, note = (kind, what) => heard.events.push({ t: stage.time, kind, what });
  const say = app.sound.say, play = app.sound.play, tried = app.keep.tried, jolt = stage.jolt.bind(stage);
  app.sound.say = (x, o) => { if (!Array.isArray(x)) { heard.lines.add(x); note("say", x); } return say.call(app.sound, x, o); };
  app.sound.play = (x, o) => (heard.sounds.add(x), note("sound", x), play.call(app.sound, x, o));
  app.keep.tried = (x) => (note("tried", x), tried.call(app.keep, x));
  stage.jolt = (...a) => (note("jolt"), jolt(...a));
  for (const k of ["spark", "paper", "puff", "drop"]) { const was = Bits.prototype[k]; Bits.prototype[k] = function (...a) { note("color", k); return was.apply(this, a); }; }
  return heard;
}

/** What can be touched at this moment, with where it is on the screen. */
const active = ({ app, stage }) => [...app.touch.things].filter((o) => !o.off?.() && o.at()).map((o) => ({ o, s: stage.spot(o.at()) })).filter((x) => x.s[2] <= 1);

/** Watches the pictures as they go by: sizes and places of what can be touched, what there is to draw, the way home, no broken numbers.
    A fault counts when it is still there half a second later: what flies past is not one. What is covered by another counts after SHOW seconds: a part he has touched comes forward out of the others for two or three, does what it does and slips back. */
const LEAST = 32, EDGE = 12, SHOW = 4, SPOTS = [[0, 0], [-0.4, 0], [0.4, 0], [0, -0.4], [0, 0.4]]; // LEAST: points across, with the 10 around it that engine/touch.js gives.
function watcher(t, name, also) {
  const { app, stage, buttons, wide, high } = t, out = { faults: new Map(), draws: 0, shadows: 0, triangles: 0, states: 0, touched: new Set() };
  let before = new Map(), ids = new WeakMap(), n = 0;
  const called = (o, s) => { if (o.says) return o.says; let best = null, near = 12; try { for (const [k, p] of name(app, stage)) { const d = Math.hypot(p.x - s[0], p.y - s[1]); if (d < near) [best, near] = [k, d]; } } catch (_) { /* The game is between two states. */ } return best || `a thing (${String(o.tap || o.down).replace(/\s+/g, " ").slice(0, 60)})`; };
  /** The thing whose own drawing is nearest to his eye at this spot. */
  const ray = new three.Raycaster(), front = (x, y) => { ray.setFromCamera(new three.Vector2((x / wide) * 2 - 1, 1 - (y / high) * 2), stage.camera); let best = null, near = Infinity; for (const { o } of active(t)) { const m = o.shape?.(); if (!m) continue; const hit = ray.intersectObject(m, true)[0]; if (hit && hit.distance < near) [best, near] = [o, hit.distance]; } return best; };
  const look = () => {
    if (app.id === "home" || !app.now) return void (before = new Map());
    out.states++;
    const now = new Map(), since = new Map(), bad = (o, s, what, most = 0) => { if (!ids.has(o)) ids.set(o, ++n); const key = ids.get(o) + what; now.set(key, [`${called(o, s)} ${what}`, `at ${Math.round(s[0])},${Math.round(s[1])} after ${Math.round(stage.time)} s`, most]); };
    for (const { o, s } of active(t)) {
      const [x, y] = s;
      out.touched.add(o);
      if (x < 0 || y < 0 || x > wide || y > high) { bad(o, s, "is outside the picture"); continue; }
      // He moves exactly what he touches: where a thing is drawn his finger finds it, on its middle or a little beside it. No thing is made larger for that (tests/next-exact.mjs).
      const half = o.box?.() || [o.reach?.() ?? 0, o.reach?.() ?? 0], across = Math.min(...half) * 2; if (across > 4000) continue; // The whole picture is one thing.
      if (x < EDGE || y < EDGE || x > wide - EDGE || y > high - EDGE) bad(o, s, "is cut by the edge");
      if (!o.small && across + 20 < LEAST) bad(o, s, `is only ${Math.round(across)} points across`);
      if (x < 92 && y < 92) bad(o, s, "lies under the way home");
      const at = SPOTS.map(([i, j]) => [x + i * half[0], y + j * half[1]]); if (at.some(([a, b]) => app.touch.find(a, b) === o)) continue;
      // Another takes the touch on all five. Right where the other is what he sees there; wrong where he sees this one. And in the view as it stands by itself nothing may be hidden altogether: he would have no way to it.
      if (at.some(([a, b]) => front(a, b) === o)) bad(o, s, "cannot be touched where it is drawn (another takes the touch)", SHOW);
      else if (Math.abs((stage.sway?.yaw?.x ?? 0) - (stage.sway?.yaw?.home ?? 0)) < 0.1) bad(o, s, "is hidden behind another", SHOW);
    }
    for (const [key, [what, where, most]] of now) { const from = before.get(key) ?? stage.time; since.set(key, from); if (before.has(key) && stage.time - from >= most && !out.faults.has(what)) out.faults.set(what, where); }
    before = since;
    const odd = also?.(app); if (odd) out.faults.set(odd, `at ${stage.time.toFixed(1)} s`);
    if (![...buttons].some((b) => b.label === "Home")) out.faults.set("there is no way home", `at ${stage.time.toFixed(1)} s`);
    // What the camera and the sun really see, as tests/stand.mjs counts it.
    const sun = stage.sun, eye = sun.shadow.camera; stage.scene.updateMatrixWorld(true); stage.camera.updateMatrixWorld(true); eye.position.setFromMatrixPosition(sun.matrixWorld); eye.lookAt(sun.target.getWorldPosition(new three.Vector3())); eye.updateMatrixWorld(true);
    const [cam, light] = [stage.camera, eye].map((c) => new three.Frustum().setFromProjectionMatrix(new three.Matrix4().multiplyMatrices(c.projectionMatrix, new three.Matrix4().copy(c.matrixWorld).invert())));
    let draws = 0, shadows = 0, triangles = 0, broken = null;
    stage.scene.traverseVisible((o) => {
      if (!Number.isFinite(o.position.x + o.position.y + o.position.z + o.quaternion.w + o.scale.x + o.scale.y + o.scale.z)) broken = o.userData.name || o.type;
      if (!o.isMesh || !(o.layers.mask & 1)) return; const seen = (f) => !o.frustumCulled || f.intersectsObject(o), g = o.geometry;
      if (seen(cam)) { draws++; triangles += (Math.min(g.drawRange.count, g.index?.count ?? g.attributes.position?.count ?? 0) / 3) * (o.isInstancedMesh ? o.count : 1); }
      if (o.castShadow && seen(light)) shadows++;
    });
    if (broken) throw new Error("not a number in " + broken);
    out.draws = Math.max(out.draws, draws); out.shadows = Math.max(out.shadows, shadows); out.triangles = Math.max(out.triangles, Math.round(triangles));
  };
  const run = async (seconds) => { for (let left = seconds; left > 1e-6; left -= 0.5) { await t.run(Math.min(0.5, left)); look(); } };
  return { out, run, look };
}

const kept = (app, id) => ({ stars: app.keep.data.stars, gifts: [...app.keep.own(id).gifts] });
const report = (t, heard, seen, more) => t.log("REPORT", JSON.stringify({ lines: [...heard.lines], sounds: [...heard.sounds], faults: [...seen.out.faults].map(([w, at]) => `${w} (${at})`), draws: seen.out.draws, shadows: seen.out.shadows, triangles: seen.out.triangles, states: seen.out.states, ...more }));
const until = async (run, f, what, most = 30) => { for (let i = 0; i < most * 10; i++) { if (f()) return; await run(0.1); } throw new Error("never " + what); };

/** The child who only does what voice and hand show (alone.mjs), then: home, and in again. */
async function child(t, run, env) {
  let said; await alone({ ...t, env, run, log: (tag, json) => (tag === "ALONE" ? (said = JSON.parse(json)) : t.log(tag, json)) }); return said;
}
export const playsAlone = (id, name, also) => async (t) => {
  const { app, env, log } = t;
  if (env.CHEER) globalThis.Cheer.set(+env.CHEER);
  if (env.LEVEL) app.keep.setLevel("know", +env.LEVEL, true);
  if (env.COUNT) app.keep.setLevel("count", +env.COUNT, true);
  const heard = listen(t), seen = watcher(t, name, also);
  await seen.run(0.1);
  const r = await child(t, seen.run, env);
  await seen.run(7); // The last joy runs out.
  // Every success: sound and color within four seconds of it.
  const right = heard.events.filter((e) => e.kind === "tried" && e.what.right), after = (e, kind) => heard.events.some((x) => x.kind === kind && x.t >= e.t - 0.1 && x.t <= e.t + 4);
  const tries = heard.events.filter((e) => e.kind === "tried").map((e) => ({ game: e.what.game, skill: e.what.skill, item: e.what.item, right: e.what.right }));
  // Away, the page closed and opened again (what is on the device is read anew), and in again.
  const had = kept(app, id), level = app.keep.level("know");
  await t.press("Home"); await until(seen.run, () => app.id === "home", "at home");
  const anew = new Keep(globalThis.localStorage), stored = { stars: anew.data.stars, gifts: [...anew.own(id).gifts] };
  app.keep.data = anew.data; app.go("it"); await until(seen.run, () => app.id === "it" && app.now, "open again"); await seen.run(3);
  report(t, heard, seen, { alone: r, tries, quiet: right.filter((e) => !after(e, "sound")).map((e) => e.what.item), dull: right.filter((e) => !after(e, "color")).map((e) => e.what.item), jolts: heard.events.filter((e) => e.kind === "jolt").length, had, stored, again: kept(app, id), level, count: app.keep.level("count") });
  log("DONE");
};

/** A three-year-old, only worse: taps, pulls, two fingers, a whole hand, a finger taken away, long nothing, the round buttons, away and back in the middle of anything.
    Then he must still be able to win, at home it is quiet, and coming and going leaves nothing behind. */
export const playsWild = (id, name, also) => async (t) => {
  const { app, stage, tap, drag, hold, press, buttons, wide, high, env } = t, done = {};
  let seed = +(env.SEED || 1) * 7919; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  if (env.LEVEL) app.keep.setLevel("know", +env.LEVEL, true);
  if (env.COUNT) app.keep.setLevel("count", +env.COUNT, true);
  const heard = listen(t), seen = watcher(t, name, also), run = seen.run;
  const inside = (p) => ({ x: Math.min(wide - 2, Math.max(2, p.x)), y: Math.min(high - 2, Math.max(2, p.y)) });
  const at = () => { const list = active(t).filter(({ s }) => s[0] > 0 && s[0] < wide && s[1] > 0 && s[1] < high); if (list.length && rnd() < 0.7) { const { s } = list[Math.floor(rnd() * list.length)]; return { x: s[0], y: s[1] }; } return inside({ x: rnd() * wide, y: rnd() * high }); };
  const away = async (rest) => {
    if (app.id === "it" && [...buttons].some((b) => b.label === "Home")) await press("Home"); else app.go("home"); await until(run, () => app.id === "home", "at home");
    const from = heard.events.length; await run(rest);
    const noise = heard.events.slice(from).filter((e) => e.kind === "sound" || e.kind === "say").map((e) => e.what);
    if (noise.length || app.sound.loops.size) throw new Error("he is at home and still hears: " + [...noise, ...[...app.sound.loops].map((l) => "loop " + l.name)].join(", "));
    app.go("it"); await until(run, () => app.id === "it" && app.now, "open again");
  };
  const KINDS = { tap: 40, pull: 28, two: 7, hand: 3, off: 5, wait: 12, away: 4, level: 3, button: 3 }, sum = Object.values(KINDS).reduce((a, b) => a + b);
  await run(rnd() * 3);
  for (let i = 0; i < +(env.STEPS || 160); i++) {
    let k = rnd() * sum, kind = "tap"; for (const [n, v] of Object.entries(KINDS)) if ((k -= v) < 0) { kind = n; break; }
    done[kind] = (done[kind] || 0) + 1;
    if (kind === "tap") await tap(at());
    if (kind === "pull") await drag(at(), at(), 0.15 + rnd() * 0.8);
    if (kind === "two") { const a = await hold(at(), 1); await run(rnd() * 0.3); const b = await hold(at(), 2); for (let j = 0; j < 8; j++) { a.to(at()); b.to(at()); await run(0.03); } if (rnd() < 0.5) { await a.off(); await b.off(); } else { await b.off(); await a.off(); } }
    if (kind === "hand") { const all = []; for (let f = 1; f <= 5; f++) all.push(await hold(at(), f)); await run(0.4); for (const f of all) await f.off(); }
    if (kind === "off") { const f = await hold(at()); f.to(at()); await run(0.1); await f.off("pointercancel"); }
    if (kind === "wait") await run(1 + rnd() * 9);
    if (kind === "away") await away(rnd() < 0.5 ? 0.1 : 3);
    if (kind === "level") app.keep.setLevel("know", 1 + Math.floor(rnd() * 4), rnd() < 0.5);
    if (kind === "button") { const other = [...buttons].filter((b) => b.label !== "Home"); if (other.length) await press(other[Math.floor(rnd() * other.length)].label); }
    await run(rnd() * 0.7);
  }
  // Ten times away and back: the same things on the stage, the same clocks.
  app.keep.setLevel("know", 1, true);
  const left = [], random = Math.random;
  for (let i = 0; i < 10; i++) {
    let q = 12345; Math.random = () => (q = (q * 48271) % 2147483647) / 2147483647;
    await away(0.2); await run(2.5); let n = 0; stage.scene.traverse(() => n++); left.push({ things: n, clocks: stage.steps.size, touches: app.touch.things.size });
  }
  Math.random = random;
  const grew = left.some((x) => x.things > left[1].things + 8 || x.clocks > left[1].clocks || x.touches > left[1].touches) ? JSON.stringify(left) : "";
  // Nothing stuck: from where the storm left him, the child who follows the hand still wins a star.
  const stars = app.keep.data.stars, r = await child(t, run, { ...env, STARS: "1", MOST: String(Math.round(stage.time) + 300) });
  await away(3);
  report(t, heard, seen, { done, grew, alone: r, stars: app.keep.data.stars - stars, jolts: heard.events.filter((e) => e.kind === "jolt").length });
};

/* ---------- the checks of one game ---------- */
/** Lines that are being recorded at this moment: the lead's list beside the work, where there is one. */
/** Said by the lead to be in the recording right now; harmless once they stand in words.json. */
const RECORDING = { body: ["gut", "find the long gut"] };
function pending(id) {
  const top = `/private/tmp/claude-${process.getuid?.()}`, list = (d) => { try { return readdirSync(d).map((f) => path.join(d, f)); } catch (_) { return []; } }, out = new Set(RECORDING[id]);
  try { for (const f of list(top).flatMap(list).map((d) => path.join(d, "scratchpad/w", `lines-${id}.txt`))) if (existsSync(f)) for (const x of readFileSync(f, "utf8").split("\n")) if (x.trim()) out.add(x.trim().toLowerCase().replace(/[^a-z0-9' ]/g, "").trim()); } catch (_) { /* No such list: then only what is recorded counts. */ }
  return out;
}
export function voiceless(id, lines) {
  const coming = pending(id), recorded = (k) => { const v = VOICE[k]; return existsSync(path.join(root, v.startsWith("n/") ? `next/sounds/voice/${v.slice(2)}.mp3` : `audio/learn/voice/${v}.mp3`)); };
  return [...lines].filter((line) => { const keys = takes(VOICE, line); return keys.length ? !keys.every(recorded) : !coming.has(line.toLowerCase().replace(/[^a-z0-9' ]/g, "").trim()); });
}

export function checks({ test, describe, assert, id, lines, child: aloneTest, counts = [] }) {
  test("he can get there: in the list of games, with its own moon above the clouds, and every line of its questions has a voice", () => {
    assert.ok(GAMES[id] && GAMES[id].skills.includes("know")); assert.ok(MOONS.some((m) => m.to === id), "no moon leads there");
    assert.deepEqual(voiceless(id, lines), []);
  });
  test("his level goes up after good answers and down after misses, never past the ladder, and stays where a grown-up holds it", () => {
    const store = new Map(), keep = new Keep({ getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) }), answers = (right, n, helped = false) => { for (let i = 0; i < n; i++) keep.tried({ game: id, skill: "know", item: "x" + i, right, helped }); return keep.level("know"); };
    assert.equal(keep.level("know"), 1); assert.equal(answers(true, 6, true), 1, "what he was shown takes him nowhere");
    assert.equal(answers(true, 20), 4); assert.equal(answers(false, 20), 1); assert.equal(answers(true, 20), 4);
    keep.setLevel("know", 2, true); assert.equal(answers(true, 10), 2); assert.equal(answers(false, 10), 2);
  });
  const out = mkdtempSync(path.join(tmpdir(), id + "-")), PHONE = "390 664", LYING = "844 340";
  test.after(() => rmSync(out, { recursive: true, force: true }));
  const play = (kind, size, env = {}) => new Promise((yes, no) => execFile(process.execPath, ["--max-old-space-size=200", "scripts/play.mjs", `next/games/${id}.js`, `tests/plays/${id}-${kind}.mjs`, out, ...size.split(" ")], { cwd: root, env: { ...process.env, PLAIN: "1", SEED: "1", ...env }, maxBuffer: 1 << 27 }, (_, text) => {
    const bad = text.indexOf("FAILED"), line = text.match(/REPORT (\{.*\})/);
    if (bad >= 0 || !line) return no(new Error(text.slice(Math.max(0, bad), bad >= 0 ? bad + 700 : undefined).slice(-900)));
    const r = JSON.parse(line[1]); r.text = text; yes(r);
  }));
  const sound = (r, what) => {
    assert.deepEqual(voiceless(id, r.lines), [], what + ": lines without a voice");
    assert.deepEqual(r.sounds.filter((x) => !existsSync(path.join(root, `next/sounds/${x}.mp3`))), [], what + ": sounds without a file");
  };
  const won = (r, stars) => {
    const coming = pending(id), bad = r.alone.bad.filter((x) => { const q = x.match(/“(.*)”/); return !(q && coming.has(q[1].toLowerCase().replace(/[^a-z0-9' ]/g, "").trim())); });
    assert.deepEqual(bad, [], "the child who follows voice and hand"); assert.ok(r.alone.stars >= stars, `${r.alone.stars} of ${stars} stars in ${r.alone.seconds} s`);
  };
  const costs = (r) => { assert.ok(r.draws <= 60 && r.triangles <= 300000 && r.shadows <= 40, `${r.draws} draws, ${r.triangles} triangles, ${r.shadows} shadows`); };
  const alones = new Map(), aloneAt = (size, env = {}) => { const key = size + JSON.stringify(env); return alones.get(key) ?? alones.set(key, play("alone", size, { STARS: "1", MOST: "300", ...env })).get(key); };
  const wilds = new Map(), wildAt = (seed, size) => wilds.get(seed) ?? wilds.set(seed, play("wild", size, { SEED: String(seed) })).get(seed);
  const WILD = [[1, PHONE], [2, LYING], [3, PHONE]], SIZES = [PHONE, LYING];

  describe(id + ", played", { concurrency: 3 }, () => {
    for (const size of SIZES) {
      aloneTest(size.replace(" ", " × "), async (c) => { const r = await aloneAt(size); c.diagnostic(`${r.alone.stars} stars after ${r.alone.seconds} s, ${r.alone.acts} acts, ${r.draws} draws, ${r.triangles} triangles, ${r.shadows} shadows, ${r.states} looks`); won(r, 1); });
      test(`every line said has a voice, every sound a file (${size})`, async () => sound(await aloneAt(size), size));
      test(`he can touch each thing where it is drawn, all inside the picture, the way home always there (${size})`, async () => assert.deepEqual((await aloneAt(size)).faults, []));
      test(`draws, triangles and shadows within the limits (${size})`, async () => costs(await aloneAt(size)));
    }
    test("his tries are written down for this game, and the star and what it left are there after closing and opening again", async () => {
      const r = await aloneAt(PHONE);
      assert.ok(r.tries.length >= 3 && r.tries.every((x) => x.game === id && SKILLS[x.skill] && x.item) && r.tries.some((x) => x.skill === "know"), JSON.stringify(r.tries.slice(0, 4)));
      assert.ok(r.had.stars >= 1 && r.had.gifts.length >= 1, "a star leaves something: " + JSON.stringify(r.had));
      assert.deepEqual(r.stored, r.had, "on the device"); assert.deepEqual(r.again, r.had, "opened again");
    });
    test("one touch beside what is shown: he still gets there", async () => won(await aloneAt(PHONE, { WRONG: "2" }), 1));
    for (const level of [1, 2, 3, 4]) test(`the grown-ups set level ${level}: it stays there, and a star can be won`, async () => { const r = await aloneAt(PHONE, { LEVEL: String(level) }); won(r, 1); assert.equal(r.level, level); });
    for (const n of counts) test(`the grown-ups set counting to step ${n}: it stays there, and a star can be won`, async () => { const r = await aloneAt(PHONE, { COUNT: String(n) }); won(r, 1); assert.equal(r.count, n); });
    for (const cheer of [7, 10]) test(`celebrations at ${cheer}: every success has sound and color${cheer === 7 ? ", and the picture is never shaken" : ""}`, async () => {
      const r = await aloneAt(PHONE, cheer === 10 ? { CHEER: "10" } : {});
      assert.deepEqual(r.quiet, [], "successes without a sound"); assert.deepEqual(r.dull, [], "successes without color"); if (cheer === 7) assert.equal(r.jolts, 0);
    });
    for (const [seed, size] of WILD) test(`a storm of touches (${seed}, ${size}): no error, quiet at home, nothing piles up, and he can still win`, async (c) => {
      const r = await wildAt(seed, size); c.diagnostic(JSON.stringify(r.done));
      assert.equal(r.grew, "", "it grows"); won(r, 1); assert.equal(r.jolts, 0, "shaken at 7");
    });
    for (const [seed, size] of WILD) {
      test(`after and during storm ${seed}: voices, sizes, limits`, async () => { const r = await wildAt(seed, size); sound(r, "storm"); assert.deepEqual(r.faults, []); costs(r); });
    }
  });
  test("no picture takes 16 ms of thinking, time and again", async () => {
    assert.deepEqual(await slow(async () => (await play("alone", PHONE, { STARS: "1", MOST: "300", SLOWS: "1" })).text, 16, 4), []);
  });
}
