// A three-year-old, only worse: taps, pulls on everything, two fingers, a whole hand, long nothing, away and back, at every level.
// Afterwards a whole house still fills, at home nothing sounds, and coming and going leaves nothing behind. SEED=1 STEPS=90; prints CALM.
import { solver } from "./house-first.mjs";
export default async (t) => {
  const { app, stage, run, tap, drag, hold, log, wide, high, env } = t, s = solver(t), done = {};
  let seed = +(env.SEED || 1) * 7919; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const noise = [], was = { play: app.sound.play, say: app.sound.say, letter: app.sound.letter };
  for (const k of Object.keys(was)) app.sound[k] = (x, o) => (noise.push(x), was[k].call(app.sound, x, o));
  const come = async () => { app.go("it"); await s.until(() => app.id !== "home" && app.now?.see); };
  const go = async (rest) => { app.go("home"); await s.until(() => app.id === "home"); noise.length = 0; await run(rest); if (noise.length || app.sound.loops.size) throw new Error("he is at home and still hears: " + [...noise, app.sound.loops.size]); };
  const at = () => {
    const v = app.now?.see?.(), k = rnd();
    let p = null;
    if (v?.n) { const f = 1 + Math.floor(rnd() * v.n); if (k < 0.3) p = v.mid(Math.floor(rnd() * 3)); else if (k < 0.48) p = v.cage(); else if (k < 0.55) p = v.handle(); else if (k < 0.8) p = v.door(f); else if (k < 0.84) p = v.window(f); }
    let x = 2 + rnd() * (wide - 4), y = 2 + rnd() * (high - 4);
    if (p) { const q = stage.spot(p); if (q[0] > 2 && q[1] > 2 && q[0] < wide - 2 && q[1] < high - 2) [x, y] = q; }
    return { x, y };
  };
  const sane = () => { const v = app.now?.see?.(); if (v?.n && ![stage.camera.position.x, stage.camera.position.y, v.lift.y.x, ...v.items.flatMap((x) => [x.mesh.position.x, x.mesh.position.y, x.mesh.position.z])].every(Number.isFinite)) throw new Error("not a number"); };
  const KINDS = { tap: 34, pull: 34, two: 7, hand: 3, wait: 10, away: 3, level: 4, off: 3 }, sum = Object.values(KINDS).reduce((a, b) => a + b);
  for (let i = 0; i < +(env.STEPS || 90); i++) {
    let k = rnd() * sum, kind = "tap"; for (const [n, v] of Object.entries(KINDS)) if ((k -= v) < 0) { kind = n; break; }
    done[kind] = (done[kind] || 0) + 1;
    if (kind === "tap") await tap(at());
    if (kind === "pull") await drag(at(), at(), 0.15 + rnd() * 0.8);
    if (kind === "two") { const a = await hold(at(), 1); await run(rnd() * 0.3); const b = await hold(at(), 2); for (let j = 0; j < 8; j++) { a.to(at()); b.to(at()); await run(0.03); } if (rnd() < 0.5) { await a.off(); await b.off(); } else { await b.off(); await a.off(); } }
    if (kind === "hand") { const all = []; for (let f = 1; f <= 5; f++) all.push(await hold(at(), f)); await run(0.4); for (const f of all) await f.off(); }
    if (kind === "off") { const f = await hold(at()); f.to(at()); await run(0.1); await f.off("pointercancel"); }
    if (kind === "wait") await run(1 + rnd() * 9);
    if (kind === "away") { await go(rnd() < 0.5 ? 0.1 : 3); await come(); await run(rnd() * 3); }
    if (kind === "level") app.keep.setLevel("read", 1 + Math.floor(rnd() * 7), true);
    await run(rnd() * 0.6); sane();
  }
  await run(8);
  // A guest he has put into the lift waits there for his floor: that is no fault, so he taps it.
  const sat = app.now.see().lift.rider; if (sat?.where === "cage") await s.go(s.floor(sat));
  const names = [(await s.fill()).doors, (await s.fill(1)).doors];
  log("two whole houses after it:", JSON.stringify(names), "stars", app.keep.stars("gus"));
  // Ten times away and back, with the same throw of the dice: the same things on the stage, the same clocks.
  app.keep.setLevel("read", 3, true);
  const left = [], random = Math.random;
  for (let i = 0; i < 10; i++) {
    await go(0.2);
    let q = 12345; Math.random = () => (q = (q * 48271) % 2147483647) / 2147483647;
    app.keep.put("gus", "town", 0); app.keep.put("gus", "names", []); app.keep.put("gus", "rooms", 0);
    await come(); await s.ready(); await run(2);
    let n = 0; stage.scene.traverse(() => n++); left.push([n, stage.steps.size]);
  }
  Math.random = random;
  if (left.some(([n, c]) => Math.abs(n - left[0][0]) > 2 || c !== left[0][1])) throw new Error("it grows: " + JSON.stringify(left));
  await go(3);
  log("CALM", JSON.stringify(done), "| things", JSON.stringify(left[0]), "→", JSON.stringify(left[9]));
};
