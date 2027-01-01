// A three-year-old, only worse: taps, pulls, two fingers, a whole hand, long nothing, away and back, at every level. Then everything still works,
// and coming and going leaves nothing behind. SEED=1 STEPS=160; prints CALM.
import { flyer } from "./planets-first.mjs";
export default async (t) => {
  const { app, stage, run, tap, drag, hold, log, wide, high, env } = t, s = flyer(t), done = {}, seen = new Set();
  let seed = +(env.SEED || 1) * 7919; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const noise = [], was = { play: app.sound.play, say: app.sound.say };
  for (const k of Object.keys(was)) app.sound[k] = (x, o) => (noise.push(x), was[k].call(app.sound, x, o));
  const come = async () => { app.go("it"); await s.until(() => app.id !== "home" && app.now?.see, 30); };
  const go = async (rest) => { app.go("home"); await s.until(() => app.id === "home"); noise.length = 0; await run(rest); if (noise.length || app.sound.loops.size) throw new Error("he is at home and still hears: " + [...noise, app.sound.loops.size]); };
  const within = (p) => ({ x: Math.min(wide - 2, Math.max(2, p.x)), y: Math.min(high - 2, Math.max(2, p.y)) });
  // Mostly on something: a planet, the rocket, else anywhere.
  const at = () => { const v = app.now?.see?.(), k = rnd(); if (v && k < 0.55) return within(s.at(["sun", "mercury", "venus", "earth", "mars", "jupiter", "saturn", "uranus", "neptune", "moon"][Math.floor(rnd() * 10)])); if (v?.rocket && k < 0.68) { const [x, y] = stage.spot(v.rocket); return within({ x, y }); } return { x: 2 + rnd() * (wide - 4), y: 2 + rnd() * (high - 4) }; };
  const sane = () => { const w = app.now?.w; if (!w) return; const c = stage.camera.position; if (![c.x, c.y, c.z, ...w.bodies.flatMap((b) => [b.holder.position.x, b.holder.position.z, b.holder.scale.x]), w.cam.h].every(Number.isFinite)) throw new Error("not a number"); seen.add(w.mode); };
  const KINDS = { tap: 40, pull: 28, two: 6, hand: 3, wait: 14, away: 3, level: 4, off: 3 }, sum = Object.values(KINDS).reduce((a, b) => a + b);
  await run(1);
  for (let i = 0; i < +(env.STEPS || 160); i++) {
    let k = rnd() * sum, kind = "tap"; for (const [n, v] of Object.entries(KINDS)) if ((k -= v) < 0) { kind = n; break; }
    done[kind] = (done[kind] || 0) + 1;
    if (kind === "tap") await tap(at());
    if (kind === "pull") await drag(at(), at(), 0.15 + rnd() * 0.8);
    if (kind === "two") { const a = await hold(at(), 1); await run(rnd() * 0.3); const b = await hold(at(), 2); for (let j = 0; j < 8; j++) { a.to(at()); b.to(at()); await run(0.03); } if (rnd() < 0.5) { await a.off(); await b.off(); } else { await b.off(); await a.off(); } }
    if (kind === "hand") { const all = []; for (let f = 1; f <= 5; f++) all.push(await hold(at(), f)); await run(0.4); for (const f of all) await f.off(); }
    if (kind === "off") { const f = await hold(at()); f.to(at()); await run(0.1); await f.off("pointercancel"); }
    if (kind === "wait") await run(1 + rnd() * 10);
    if (kind === "away") { await go(rnd() < 0.5 ? 0.1 : 3); await come(); await run(rnd() * 3); }
    if (kind === "level") app.keep.setLevel("know", 1 + Math.floor(rnd() * 4), true);
    await run(rnd() * 0.9); sane();
  }
  // Still his: whatever was going on ends, and a planet can be flown to.
  await run(30); await s.calm(); const w = app.now.w;
  if (w.mode === "land") { await s.sky(); await s.until(() => w.mode === "near", 10); }
  if (w.mode === "near") await s.back();
  if (s.see().question) { await s.sky(); await run(1.5); }
  await s.go("saturn"); await s.back();
  // Ten times away and back: the same things on the stage, the same clocks.
  const left = [];
  for (let i = 0; i < 10; i++) {
    await go(0.2); await come(); await run(2.5);
    let n = 0; stage.scene.traverse(() => n++); left.push([n, stage.steps.size]);
  }
  if (left.some(([n, c]) => Math.abs(n - left[0][0]) > 8 || c !== left[0][1])) throw new Error("it grows: " + JSON.stringify(left));
  await go(3);
  log("CALM", JSON.stringify(done), "| seen", [...seen].join(" "), "| things", JSON.stringify(left[0]), "→", JSON.stringify(left[9]), "| stars", app.keep.stars("gus"));
};
