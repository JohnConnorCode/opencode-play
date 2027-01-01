// A three-year-old, only worse: taps, drags, two fingers, a whole hand, long nothing, away and back, at every level and with every piece.
// Afterwards a whole job must still be possible, at home it is quiet, and coming and going leaves nothing behind. SEED=1 STEPS=250; prints CALM when all is well.
import { solver } from "./coaster-first.mjs";
export default async (p) => {
  const { app, stage, run, tap, drag, hold, log, wide, high, env } = p, s = solver(p), w = () => app.now.w;
  let seed = +(env.SEED || 1) * 7919; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647), pick = (l) => l[Math.floor(rnd() * l.length)], steps = +(env.STEPS || 250), done = {};
  if (rnd() < 0.7) { app.keep.put("gus", "coaster", Math.floor(rnd() * 9)); if (rnd() < 0.6) app.keep.data.seen["gus:coaster"] = 1; app.go("it"); await run(0.5); }
  const noise = [], s0 = { ...app.sound }; for (const k of ["play", "say", "letter"]) app.sound[k] = (x, ...a) => (noise.push(x), s0[k](x, ...a));
  const thing = () => { const g = w(), all = [...(g.tray?.items.filter((x) => !x.gone).map((i) => s.mid(i)) || []), ...g.riders().map((r) => () => r.mesh.getWorldPosition(s.V())), () => g.knob(), () => g.pip.group.localToWorld(s.V(0, 0.6, 0)), s.seat]; return pick(all)(); };
  const point = () => { if (rnd() < 0.65) { const [x, y] = stage.spot(thing()); if (x > 1 && y > 1 && x < wide - 1 && y < high - 1) return { x, y }; } return { x: 2 + rnd() * (wide - 4), y: 2 + rnd() * (high - 4) }; };
  const sane = () => { stage.scene.traverse((o) => { if (!Number.isFinite(o.position.x + o.position.y + o.position.z + o.quaternion.w + o.scale.x)) throw new Error("not a number in " + o.type); }); if (!Number.isFinite(stage.camera.position.x)) throw new Error("the camera is lost"); };
  const away = async (long) => { app.go("home"); await run(0.1); for (let j = 0; j < 20 && app.id !== "home"; j++) await run(0.05); if (app.id !== "home") throw new Error("does not get home"); noise.length = 0; await run(long); if (noise.length || app.sound.loops.size) throw new Error("he is at home and still hears: " + [...noise, ...[...app.sound.loops].map((x) => x.name + " on and on")].join(", ")); app.go("it"); for (let j = 0; j < 200 && !app.now?.w; j++) await run(0.05); if (!app.now?.w) throw new Error("does not come back"); };
  const KINDS = { tap: 40, pull: 25, two: 8, hand: 4, wait: 9, away: 2, level: 4, off: 3 }, sum = Object.values(KINDS).reduce((a, b) => a + b);
  for (let i = 0; i < steps; i++) {
    let k = rnd() * sum, kind = "tap"; for (const [n, v] of Object.entries(KINDS)) { if ((k -= v) < 0) { kind = n; break; } } done[kind] = (done[kind] || 0) + 1;
    if (kind === "tap") await tap(point());
    if (kind === "pull") await drag(point(), point(), 0.15 + rnd() * 0.8);
    if (kind === "two") { const a = await hold(point(), 1); await run(rnd() * 0.3); const b = await hold(point(), 2); for (let j = 0; j < 12; j++) { a.to(point()); b.to(point()); await run(0.03); } if (rnd() < 0.5) { await a.off(); await b.off(); } else { await b.off(); await a.off(); } }
    if (kind === "hand") { const all = []; for (let f = 1; f <= 5; f++) all.push(await hold(point(), f)); await run(0.4); for (const f of all) await f.off(); }
    if (kind === "off") { const f = await hold(point()); f.to(point()); await run(0.1); await f.off("pointercancel"); }
    if (kind === "wait") await run(1 + rnd() * 8);
    if (kind === "away") await away(rnd() < 0.5 ? 0.1 : 4);
    if (kind === "level") app.keep.setLevel("ear", 1 + Math.floor(rnd() * 4));
    await run(rnd() * 0.7); if (i % 10 === 0) sane();
  }
  const stars = app.keep.stars("gus"); await s.job(); if (app.keep.stars("gus") === stars) await s.job(); // A held-back third may need one more round.
  sane();
  const count = () => { let plain = 0; stage.scene.traverse(() => plain++); return { top: stage.scene.children.length, clocks: stage.steps.size, touches: app.touch.things.size, all: plain }; };
  await away(0.2); await s.until(s.asked); await run(2); const a = count();
  for (let i = 0; i < 10; i++) { await away(0.1); await run(0.3 + rnd() * 2); }
  await away(0.2); await s.until(s.asked); await run(2); const b = count();
  if (b.top > a.top || b.clocks > a.clocks || b.touches > a.touches || b.all > a.all + 40) throw new Error("it grows: " + JSON.stringify(a) + " → " + JSON.stringify(b));
  log("CALM", JSON.stringify(done), "| stars", app.keep.stars("gus"), "| pieces", app.keep.own("gus").coaster, "| stage", JSON.stringify(a), "→", JSON.stringify(b));
};
