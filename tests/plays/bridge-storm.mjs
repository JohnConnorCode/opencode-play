// A three-year-old, only worse: taps, drags, two fingers, a whole hand, long nothing, away and back, at every level.
// Afterwards a whole bridge can still be built, at home nothing sounds, and coming and going leaves nothing behind. SEED=1 STEPS=160; prints CALM.
import { solver } from "./bridge-solve.mjs";
export default async (t) => {
  const { app, stage, run, tap, drag, hold, log, wide, high, env } = t, s = solver(t), done = {};
  let seed = +(env.SEED || 1) * 7919; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647, pick = (l) => l[Math.floor(rnd() * l.length)];
  const noise = [], was = { play: app.sound.play, say: app.sound.say };
  for (const k of ["play", "say"]) app.sound[k] = (x, o) => (noise.push(x), was[k].call(app.sound, x, o));
  const come = async () => { app.go("it"); await s.until(() => app.id !== "home" && app.now?.probe); };
  const go = async (rest) => { app.go("home"); await s.until(() => app.id === "home"); noise.length = 0; await run(rest); if (noise.length || app.sound.loops.size) throw new Error("he is at home and still hears: " + [...noise, ...[...app.sound.loops].map((l) => l.name + " on and on")].join(", ")); };
  const point = () => {
    const p = app.now?.probe?.(), k = rnd();
    if (p && k < 0.3 && p.shelf.length) { const b = pick(p.shelf); return { x: b.x + (rnd() - 0.5) * b.w, y: b.y }; }
    let at = null;
    if (p && k < 0.45) at = p.truck.at; else if (p && k < 0.65) at = [rnd() * (p.q.n + 2) - 0.5, rnd() - 0.6, 0.6];
    if (at) { const [x, y] = at.length ? stage.spot(new p.car.position.constructor(...at)) : stage.spot(at); if (x > 1 && y > 1 && x < wide - 1 && y < high - 1) return { x, y }; }
    return { x: 2 + rnd() * (wide - 4), y: 2 + rnd() * (high - 4) };
  };
  const sane = () => { const p = app.now?.probe?.(); if (p && ![p.truck.x, stage.camera.position.x, ...p.wheels.flatMap((w) => [w.x, w.y]), ...p.laid.flatMap((b) => [b.x, b.y])].every(Number.isFinite)) throw new Error("not a number"); if (p && p.moving.length > 24) throw new Error(p.moving.length + " beams lie about"); };
  const KINDS = { tap: 30, pull: 34, two: 7, hand: 3, wait: 10, away: 2, level: 4, off: 3 }, sum = Object.values(KINDS).reduce((a, b) => a + b);
  for (let i = 0; i < +(env.STEPS || 160); i++) {
    let k = rnd() * sum, kind = "tap"; for (const [n, v] of Object.entries(KINDS)) if ((k -= v) < 0) { kind = n; break; }
    done[kind] = (done[kind] || 0) + 1;
    if (kind === "tap") await tap(point());
    if (kind === "pull") await drag(point(), point(), 0.15 + rnd() * 0.8);
    if (kind === "two") { const a = await hold(point(), 1); await run(rnd() * 0.3); const b = await hold(point(), 2); for (let j = 0; j < 10; j++) { a.to(point()); b.to(point()); await run(0.03); } if (rnd() < 0.5) { await a.off(); await b.off(); } else { await b.off(); await a.off(); } }
    if (kind === "hand") { const all = []; for (let f = 1; f <= 5; f++) all.push(await hold(point(), f)); await run(0.4); for (const f of all) await f.off(); }
    if (kind === "off") { const f = await hold(point()); f.to(point()); await run(0.1); await f.off("pointercancel"); }
    if (kind === "wait") await run(1 + rnd() * 9);
    if (kind === "away") { await go(rnd() < 0.5 ? 0.1 : 3); await come(); }
    if (kind === "level") app.keep.setLevel("count", 1 + Math.floor(rnd() * 9));
    await run(rnd() * 0.6); sane();
  }
  await run(8); const stars = app.keep.stars("gus"); for (let i = 0; i < 2; i++) await s.bridge(); log("a whole bridge after it, stars", stars, "→", app.keep.stars("gus"));
  // Ten times away and back: the same things on the stage, the same clocks.
  app.keep.setLevel("count", 3, true);
  const left = [];
  for (let i = 0; i < 10; i++) { await go(0.2); await come(); await s.ready(); await run(1); let n = 0; stage.scene.traverse(() => n++); left.push([n, stage.steps.size]); }
  if (left.some(([n, c]) => Math.abs(n - left[0][0]) > 2 || c !== left[0][1])) throw new Error("it grows: " + JSON.stringify(left));
  await go(3);
  log("CALM", JSON.stringify(done), "| things", JSON.stringify(left[0]), "→", JSON.stringify(left[9]));
};
