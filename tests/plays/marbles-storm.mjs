// A three-year-old, only worse: taps, drags, two fingers, a whole hand, long nothing, away and back, at every level and with every piece.
// Afterwards a whole job must still be possible, at home it is quiet, and coming and going leaves nothing behind. SEED=1 STEPS=220; prints CALM when all is well.
import { solver } from "./marbles-first.mjs";
export default async (p) => {
  const { app, stage, run, tap, drag, hold, log, wide, high, env } = p, s = solver(p), w = () => app.now.w;
  let seed = +(env.SEED || 1) * 7919; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647), pick = (l) => l[Math.floor(rnd() * l.length)], steps = +(env.STEPS || 220), done = {};
  if (rnd() < 0.7) { app.keep.put("gus", "marbles", Math.floor(rnd() * 9)); if (rnd() < 0.6) app.keep.data.seen["gus:marbles"] = 1; const old = app.now; app.go("it"); while (!app.now?.w || app.now === old) await run(0.05); await run(0.5); }
  const noise = [], s0 = { ...app.sound }; for (const k of ["play", "say", "letter"]) app.sound[k] = (x, ...a) => (noise.push(x), s0[k](x, ...a));
  const thing = () => { const all = [...w().pipes.map((_, i) => () => s.pipe(i)), ...w().pipes.map((_, i) => () => s.mouth(i)), () => w().pip.where(), () => w().goal?.where() || s.pipe(0), ...[...app.touch.things].map((t) => () => t.at() || s.pipe(0))]; if (w().ball()) for (let i = 0; i < 6; i++) all.push(s.ball); return pick(all)(); };
  const point = () => { if (rnd() < 0.7) { const [x, y] = stage.spot(thing()); if (x > 1 && y > 1 && x < wide - 1 && y < high - 1) return { x, y }; } return { x: 2 + rnd() * (wide - 4), y: 2 + rnd() * (high - 4) }; };
  const seen = (at) => { const [x, y] = stage.spot(at); return x > 1 && y > 1 && x < wide - 1 && y < high - 1 ? { x, y } : point(); };
  const sane = () => { stage.scene.traverse((o) => { if (!Number.isFinite(o.position.x + o.position.y + o.position.z + o.quaternion.w + o.scale.x)) throw new Error("not a number in " + o.type); }); if (!Number.isFinite(stage.camera.position.x)) throw new Error("the camera is lost"); };
  const away = async (long) => { await app.go("home"); await run(0.1); if (app.id !== "home") throw new Error("does not get home"); noise.length = 0; await run(long); if (noise.length || app.sound.loops.size) throw new Error("he is at home and still hears: " + [...noise, ...[...app.sound.loops].map((x) => x.name + " on and on")].join(", ")); app.go("it"); for (let j = 0; j < 2000 && !app.now?.w; j++) await run(0.05); if (!app.now?.w) throw new Error("does not come back"); };
  const KINDS = { tap: 40, pull: 25, two: 8, hand: 4, wait: 9, away: 2, level: 4, off: 3 }, sum = Object.values(KINDS).reduce((a, b) => a + b);
  for (let i = 0; i < steps; i++) {
    let k = rnd() * sum, kind = "tap"; for (const [n, v] of Object.entries(KINDS)) { if ((k -= v) < 0) { kind = n; break; } } done[kind] = (done[kind] || 0) + 1;
    if (kind === "tap") await tap(point());
    if (kind === "pull") await drag(w().ball() && rnd() < 0.7 ? seen(s.ball()) : point(), rnd() < 0.6 ? seen(s.mouth(Math.floor(rnd() * w().pipes.length))) : point(), 0.15 + rnd() * 0.8);
    if (kind === "two") { const a = await hold(point(), 1); await run(rnd() * 0.3); const b = await hold(point(), 2); for (let j = 0; j < 12; j++) { a.to(point()); b.to(point()); await run(0.03); } if (rnd() < 0.5) { await a.off(); await b.off(); } else { await b.off(); await a.off(); } }
    if (kind === "hand") { const all = []; for (let f = 1; f <= 5; f++) all.push(await hold(point(), f)); await run(0.4); for (const f of all) await f.off(); }
    if (kind === "off") { const f = await hold(point()); f.to(point()); await run(0.1); await f.off("pointercancel"); }
    if (kind === "wait") await run(1 + rnd() * 8);
    if (kind === "away") await away(rnd() < 0.5 ? 0.1 : 4);
    if (kind === "level") app.keep.setLevel("sound", 1 + Math.floor(rnd() * 5));
    await run(rnd() * 0.7); if (i % 10 === 0) sane();
  }
  await s.until(() => s.asked() && !w().rides.length && w().goal, 60); await run(3); await s.job(); sane();
  const count = () => { let all = 0; stage.scene.traverse(() => all++); return { top: stage.scene.children.length, clocks: stage.steps.size, touches: app.touch.things.size, all }; };
  const settle = async () => { await s.until(() => s.asked() && !w().rides.length, 60); await run(3); };
  app.keep.setLevel("sound", 1, true); app.keep.data.seen["gus:marbles"] = 1; app.keep.put("gus", "marbles", 6); await away(0.2); await settle(); const a = count();
  for (let i = 0; i < 10; i++) { await away(0.1); await run(0.3 + rnd() * 2); }
  await away(0.2); await settle(); const b = count();
  if (b.top > a.top || b.clocks > a.clocks || b.touches > a.touches || b.all > a.all + 12) throw new Error("it grows: " + JSON.stringify(a) + " → " + JSON.stringify(b));
  log("CALM", JSON.stringify(done), "| stars", app.keep.stars("gus"), "| pieces", app.keep.own("gus").marbles, "| stage", JSON.stringify(a), "→", JSON.stringify(b));
};
