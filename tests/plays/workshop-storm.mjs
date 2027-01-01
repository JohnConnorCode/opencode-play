// A three-year-old, only worse: taps, drags, two fingers, a hand on the screen, long nothing, away and back, at every level.
// Afterwards he must still be able to do a whole job. SEED=1 STEPS=250; prints CALM when all is well.
import { solver } from "./workshop-solve.mjs";
export default async ({ app, stage, run, tap, drag, hold, log, wide, high }) => {
  let seed = +(process.env.SEED || 1) * 7919; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647), pick = (l) => l[Math.floor(rnd() * l.length)], steps = +(process.env.STEPS || 250), done = {};
  const V = app.now.robot.group.position.constructor, own = app.keep.own("gus");
  if (rnd() < 0.6) { Object.assign(own, { stars: ["read", "spell", "count"].slice(0, 1 + Math.floor(rnd() * 3)), done: 1, more: Math.floor(rnd() * 14) }); own.gifts = ["siren", "paint", "jet", "fist", "gold"].slice(0, own.stars.length < 3 ? own.stars.length : 3 + Math.min(2, own.more)); app.now.x.wear(); app.now.w.show(); }
  const meshes = () => { let n = 0; stage.scene.traverse(() => n++); return n; }, start = meshes(), loops = stage.steps.size;
  // What is heard, and what goes on and on: at home there must be nothing left of the workshop.
  const noise = [], s0 = { ...app.sound }; for (const k of ["play", "say", "letter"]) app.sound[k] = (x, ...a) => (noise.push(x), s0[k](x, ...a));
  const thing = () => { const g = app.now; if (!g?.w) return null; const w = g.w, all = [g.crate, g.lever, g.pot, g.robot.nodes.body, g.robot.nodes.head, g.robot.nodes.handL, ...(w.tray?.items.map((i) => i.mesh) || []), w.pail].filter((o) => o?.visible); return pick(all).getWorldPosition(new V()).setY(0.4 + rnd()); };
  const point = () => { if (rnd() < 0.6) { const t = thing(); if (t) { const [x, y] = stage.spot(t); if (x > 1 && y > 1 && x < wide - 1 && y < high - 1) return { x, y }; } } return { x: 2 + rnd() * (wide - 4), y: 2 + rnd() * (high - 4) }; };
  const sound = () => { const g = app.now; if (!g?.robot) return; g.robot.group.traverse((o) => { if (![...o.position.toArray(), ...o.quaternion.toArray(), ...o.scale.toArray()].every(Number.isFinite)) throw new Error("not a number in " + (o.name || o.type)); }); if (!Number.isFinite(stage.camera.position.x)) throw new Error("the camera is lost"); };
  const KINDS = { tap: 40, pull: 25, two: 8, hand: 4, wait: 9, away: 2, level: 4, off: 3 }, sum = Object.values(KINDS).reduce((a, b) => a + b);
  for (let i = 0; i < steps; i++) {
    let k = rnd() * sum, kind = "tap"; for (const [n, v] of Object.entries(KINDS)) { if ((k -= v) < 0) { kind = n; break; } } done[kind] = (done[kind] || 0) + 1;
    if (kind === "tap") await tap(point());
    if (kind === "pull") await drag(point(), point(), 0.15 + rnd() * 0.8);
    if (kind === "two") { const a = await hold(point(), 1); await run(rnd() * 0.3); const b = await hold(point(), 2); for (let j = 0; j < 12; j++) { const [p, q] = [point(), point()]; a.to(p); b.to(q); await run(0.03); } if (rnd() < 0.5) { await a.off(); await b.off(); } else { await b.off(); await a.off(); } }
    if (kind === "hand") { const all = []; for (let f = 1; f <= 5; f++) all.push(await hold(point(), f)); await run(0.4); for (const f of all) await f.off(); }
    if (kind === "off") { const f = await hold(point()); f.to(point()); await run(0.1); await f.off("pointercancel"); }
    if (kind === "wait") await run(1 + rnd() * 8);
    if (kind === "away") { app.go("home"); await run(0.1); for (let j = 0; j < 200 && app.id !== "home"; j++) await run(0.05); /* What is just being built is finished first; on a busy Mac that takes a while. */ if (app.id !== "home") throw new Error("does not get home"); noise.length = 0; await run(rnd() < 0.5 ? 0.1 : 4); if (noise.length || app.sound.loops.size) throw new Error("he is at home and still hears: " + [...noise, ...[...app.sound.loops].map((x) => x.name + " on and on")].join(", ")); app.go("it"); for (let j = 0; j < 200 && !app.now?.w; j++) await run(0.05); if (!app.now?.w) throw new Error("does not come back"); }
    if (kind === "level") app.keep.setLevel(pick(["read", "spell", "count"]), 1 + Math.floor(rnd() * 7));
    await run(rnd() * 0.7); sound();
  }
  await run(6); for (let j = 0; j < 90 && app.now?.w?.place.clear && !app.now.w.goal; j++) await run(0.5); if (!app.now?.w || app.now.w.over) { done.out = 1; app.go("it"); for (let j = 0; j < 200 && !app.now?.w; j++) await run(0.05); await run(1); } // He may have driven out of the door.
  const s = solver({ app, run, tap, log }); await s.finish(); log("after the storm:", s.state()); const name = await s.job(); await s.home(); const left = meshes();
  log("CALM", JSON.stringify(done), "whole job after it:", name, "| stars", app.keep.stars("gus"), "| parts", start, "→", left, "| clocks", loops, "→", stage.steps.size);
};
