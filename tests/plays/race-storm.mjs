// A three-year-old, only worse: taps, pulls every way, two fingers, a whole hand, long nothing, home and back, every level and every country.
// Afterwards a whole run must still be possible, at home it is quiet, and coming and going leaves nothing behind. SEED=1 STEPS=250; prints CALM when all is well.
import { solver } from "./race-first.mjs";
export default async (p) => {
  const { app, stage, run, tap, drag, hold, log, wide, high, env } = p, s = solver(p), w = s.w;
  let seed = +(env.SEED || 1) * 7919; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647), pick = (l) => l[Math.floor(rnd() * l.length)], steps = +(env.STEPS || 250), done = {};
  if (rnd() < 0.8) { const run_ = Math.floor(rnd() * 5); app.keep.put("gus", "race", { run: run_, flags: [0, 1, 2, 3, 4].map((i) => i < run_), round: rnd() < 0.3 ? 1 : 0 }); app.keep.once("gus:race"); app.go("home"); await run(0.2); app.go("it"); await run(0.5); }
  const thing = () => pick([() => s.truck(), () => app.now.spot(Math.floor(rnd() * 3)), () => app.now.tower(Math.floor(rnd() * 3)), () => app.now.flag(Math.floor(rnd() * 5))])();
  const point = () => { if (rnd() < 0.65) { const [x, y] = stage.spot(thing()); if (x > 1 && y > 1 && x < wide - 1 && y < high - 1) return { x, y }; } return { x: 2 + rnd() * (wide - 4), y: 2 + rnd() * (high - 4) }; };
  const sane = () => { stage.scene.traverse((o) => { if (!Number.isFinite(o.position.x + o.position.y + o.position.z + o.quaternion.w + o.scale.x)) throw new Error("not a number in " + o.type); }); if (!Number.isFinite(stage.camera.position.x)) throw new Error("the camera is lost"); };
  const real = () => new Promise((f) => setTimeout(f, 5)); // A country is made beside the page: that takes true time, not the game's.
  const away = async (long) => { app.go("home"); await run(0.1); for (let j = 0; j < 200 && app.id !== "home"; j++) { await run(0.05); await real(); } if (app.id !== "home") throw new Error("does not get home"); const noise = [], was = { ...app.sound }; for (const k of ["play", "say", "loop"]) app.sound[k] = (x, ...a) => (noise.push(x), was[k](x, ...a)); await run(long); Object.assign(app.sound, was); if (noise.length || app.sound.loops?.size) throw new Error("not quiet at home: " + noise); app.go("it"); await run(0.2); for (let j = 0; j < 200 && !app.now; j++) { await run(0.05); await real(); } };
  const KINDS = { tap: 30, pull: 40, two: 8, hand: 4, wait: 9, away: 2, level: 3, off: 4 }, sum = Object.values(KINDS).reduce((a, b) => a + b);
  for (let i = 0; i < steps; i++) {
    let k = rnd() * sum, kind = "tap"; for (const [n, v] of Object.entries(KINDS)) { if ((k -= v) < 0) { kind = n; break; } } done[kind] = (done[kind] || 0) + 1;
    if (kind === "tap") await tap(point());
    if (kind === "pull") await drag(point(), point(), 0.15 + rnd() * 1.6);
    if (kind === "two") { const a = await hold(point(), 1); await run(rnd() * 0.3); const b = await hold(point(), 2); for (let j = 0; j < 12; j++) { a.to(point()); b.to(point()); await run(0.03); } if (rnd() < 0.5) { await a.off(); await b.off(); } else { await b.off(); await a.off(); } }
    if (kind === "hand") { const all = []; for (let f = 1; f <= 5; f++) all.push(await hold(point(), f)); await run(0.4); for (const f of all) await f.off(); }
    if (kind === "off") { const f = await hold(point()); f.to(point()); await run(0.1); await f.off("pointercancel"); }
    if (kind === "wait") await run(1 + rnd() * 8);
    if (kind === "away") await away(rnd() < 0.5 ? 0.1 : 4);
    if (kind === "level") app.keep.setLevel("count", 1 + Math.floor(rnd() * 9));
    await run(rnd() * 0.7); if (i % 10 === 0) sane();
  }
  await s.until(() => app.now && w().state !== "between", 30); await s.until(() => ["start", "done", "wall", "drive"].includes(w().state) && !w().busy, 90);
  const runs = () => app.keep.own("gus").race?.run || 0, was = runs();
  if (w().state === "done") await s.onward(); await s.finish();
  if (runs() <= was) throw new Error("no whole run after all that: " + s.state());
  sane();
  const count = () => { let all = 0; stage.scene.traverse(() => all++); return { top: stage.scene.children.length, clocks: stage.steps.size, touches: app.touch.things.size, all }; };
  await s.onward(); await away(0.2); await run(1); const a = count();
  for (let i = 0; i < 8; i++) { await away(0.1); await run(0.3 + rnd() * 2); }
  await away(0.2); await run(1); const b = count();
  if (b.top > a.top || b.clocks > a.clocks || b.touches > a.touches || b.all > a.all + 40) throw new Error("it grows: " + JSON.stringify(a) + " → " + JSON.stringify(b));
  log("CALM", JSON.stringify(done), "| runs", runs(), "| stars", app.keep.stars("gus"), "| nuts", app.keep.own("gus").nuts, "| stage", JSON.stringify(a), "→", JSON.stringify(b));
};
