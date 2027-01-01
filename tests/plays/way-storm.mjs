// A three-year-old, only worse: taps, pulls, two fingers, a whole hand, long nothing, away and back, at every level.
// Afterwards he can still read his way on, at home nothing sounds, and coming and going leaves nothing behind. SEED=1 STEPS=90; prints CALM.
import { solver } from "./way-first.mjs";
export default async (t) => {
  const { app, stage, run, tap, drag, hold, log, wide, high, env } = t, s = solver(t), done = {};
  let seed = +(env.SEED || 1) * 7919; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647, pick = (l) => l[Math.floor(rnd() * l.length)];
  const noise = [], was = { play: app.sound.play, say: app.sound.say, letter: app.sound.letter };
  for (const k of Object.keys(was)) app.sound[k] = (x, o) => (noise.push(x), was[k].call(app.sound, x, o));
  const come = async () => { app.go("way"); await s.until(() => app.id !== "home" && app.now?.see, 60); };
  const go = async (rest) => { app.go("home"); await s.until(() => app.id === "home"); noise.length = 0; await run(rest); if (noise.length || app.sound.loops.size) throw new Error("he is at home and still hears: " + [...noise, app.sound.loops.size]); };
  const point = () => {
    const v = app.now?.see?.(), k = rnd();
    if (v?.cards?.length && k < 0.45) { const c = pick(v.cards), [x, y] = c.free ? c.home : c.at; if (x > 1 && y > 1 && x < wide - 1 && y < high - 1) return { x, y }; }
    return { x: 2 + rnd() * (wide - 4), y: 2 + rnd() * (high - 4) };
  };
  const sane = () => { const v = app.now?.see?.(); if (v && ![stage.camera.position.x, stage.camera.position.y, app.now.robot.group.position.y, v.road].every(Number.isFinite)) throw new Error("a number went wrong"); };
  const KINDS = { tap: 36, pull: 26, two: 7, hand: 3, wait: 12, away: 3, level: 5, off: 3 }, sum = Object.values(KINDS).reduce((a, b) => a + b);
  for (let i = 0; i < +(env.STEPS || 90); i++) {
    let k = rnd() * sum, kind = "tap"; for (const [n, v] of Object.entries(KINDS)) if ((k -= v) < 0) { kind = n; break; }
    done[kind] = (done[kind] || 0) + 1;
    if (kind === "tap") await tap(point());
    if (kind === "pull") await drag(point(), point(), 0.15 + rnd() * 0.8);
    if (kind === "two") { const a = await hold(point(), 1); await run(rnd() * 0.3); const b = await hold(point(), 2); for (let j = 0; j < 8; j++) { a.to(point()); b.to(point()); await run(0.03); } if (rnd() < 0.5) { await a.off(); await b.off(); } else { await b.off(); await a.off(); } }
    if (kind === "hand") { const all = []; for (let f = 1; f <= 5; f++) all.push(await hold(point(), f)); await run(0.4); for (const f of all) await f.off(); }
    if (kind === "off") { const f = await hold(point()); f.to(point()); await run(0.1); await f.off("pointercancel"); }
    if (kind === "wait") await run(1 + rnd() * 9);
    if (kind === "away") { await go(rnd() < 0.5 ? 0.1 : 3); await come(); await run(rnd() * 3); }
    if (kind === "level") app.keep.setLevel("read", 1 + Math.floor(rnd() * 7), true);
    await run(rnd() * 0.6); sane();
  }
  await run(8); await s.ready();
  const stars = app.keep.stars("gus"), words = [];
  for (let i = 0; app.keep.stars("gus") === stars && i < 5; i++) words.push((await s.one(i === 1 ? 2 : 0, i === 2)).word);
  if (app.keep.stars("gus") === stars) throw new Error("no star any more: " + words);
  log("a whole job after it:", words.join(", "), "stars", app.keep.stars("gus"));
  // A touch while the robot is doing it, and he can go on at once.
  await s.ready(); await run(0.3);
  const q = s.see().q, stars2 = s.see().goal.n; await s.give(s.right()); await run(0.5); await tap({ x: wide * 0.4, y: high * 0.35 });
  const from = stage.time; let marks = []; await s.until(() => { const v = s.see(), m = [v.q === q ? "" : "next", v.state, v.goal.n].join(); if (marks.at(-1)?.[0] !== m) marks.push([m, +(stage.time - from).toFixed(2)]); return v.q !== q && s.reading(); }, 30);
  log("TOUCHED", q.word, q.thing, "thirds", stars2, JSON.stringify(marks));
  const touched = Math.round((stage.time - from) * 100) / 100;
  // Ten times away and back, the same word each time: the same things on the stage, the same clocks.
  app.keep.setLevel("read", 3, true);
  const left = [], random = Math.random;
  for (let i = 0; i < 10; i++) {
    await go(0.2);
    app.keep.put("gus", "road", 40);
    let z = 12345; Math.random = () => (z = (z * 48271) % 2147483647) / 2147483647;
    await come(); await s.ready(); await s.see().all; await run(2); // All five countries stand.
    let n = 0; stage.scene.traverse(() => n++); left.push([n, stage.steps.size]);
  }
  Math.random = random;
  if (left.some(([n, c]) => Math.abs(n - left[0][0]) > 2 || c !== left[0][1])) throw new Error("it grows: " + JSON.stringify(left));
  await go(3);
  log("CALM", JSON.stringify(done), "| touched", touched, "| things", JSON.stringify(left[0]), "→", JSON.stringify(left[9]));
};
