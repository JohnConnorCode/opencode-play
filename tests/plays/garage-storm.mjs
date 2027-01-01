// A three-year-old, only worse: taps, pulls every way, two fingers, a whole hand, long nothing, home and back, turning the tablet.
// Afterwards he must still drive, stand up and take a star, everything is on the field, and coming and going leaves nothing behind. SEED=1 STEPS=220; prints CALM when all is well.
import { player } from "./garage-first.mjs";

export default async (p) => {
  const { app, stage, run, tap, drag, hold, log, wide, high, env } = p, s = player(p), { g, must, until } = s;
  let seed = +(env.SEED || 1) * 7919; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647), pick = (l) => l[Math.floor(rnd() * l.length)], steps = +(env.STEPS || 220), done = {};
  app.go("home"); await run(0.3); app.go("it"); await run(1.5);
  const at3 = (x, y, z) => stage.spot(stage.camera.position.clone().set(x, y, z));
  const thing = () => !g()?.world ? [0, 0, 0] : pick([
    () => [g().he.way.x, 1.5 + rnd() * 3, g().he.way.z], () => [g().he.way.x + rnd() * 2 - 1, 1, g().he.way.z + rnd() * 2 - 1],
    () => pick(g().world.blocks.map((b) => [b.x, b.y, b.z])), () => pick(g().world.balls.map((b) => [b.x, b.y, b.z])), () => pick(g().world.stars.map((b) => [b.x, b.y, b.z])),
    () => pick(g().world.cars.map((c) => [c.x, 1, c.z])), () => [0, 2.6, -17.8], () => (g().friend ? [g().friend.way.x, 1.5, g().friend.way.z] : [0, 2.6, -17.8]),
    () => [rnd() * 30 - 15, 0, rnd() * 30 - 15],
  ])();
  const point = () => { if (rnd() < 0.7) { const [x, y] = at3(...thing()); if (x > 1 && y > 1 && x < wide - 1 && y < high - 1) return { x, y }; } return { x: 2 + rnd() * (wide - 4), y: 70 + rnd() * (high - 80) }; };
  const sane = () => {
    stage.scene.traverse((o) => { if (!Number.isFinite(o.position.x + o.position.y + o.position.z + o.quaternion.w + o.scale.x)) throw new Error("a broken number in " + (o.name || o.userData.name)); });
    if (!g()) return;
    for (const a of [g().he, g().friend]) if (a) must(Math.hypot(a.way.x, a.way.z) < 22 && a.air >= 0 && a.air < 9, `${a.id} left the field`);
    for (const b of g().world.blocks) must(b.y > 0.5 && b.y < 30 && Math.hypot(b.x, b.z) < 21, "a block left the field");
  };
  const away = async (long) => { app.go("home"); await run(long); app.go("it"); await run(0.6); };
  const KINDS = { tap: 34, pull: 34, two: 7, hand: 4, wait: 9, away: 3, off: 4, door: 5 }, sum = Object.values(KINDS).reduce((a, b) => a + b);
  for (let i = 0; i < steps; i++) {
    let k = rnd() * sum, kind = "tap"; for (const [n, v] of Object.entries(KINDS)) if ((k -= v) < 0) { kind = n; break; }
    done[kind] = (done[kind] || 0) + 1;
    if (!g()?.world) { app.go("it"); await run(1); } // A finger found the way home.
    if (kind === "tap") await tap(point());
    if (kind === "pull") await drag(point(), point(), 0.15 + rnd() * 1.6);
    if (kind === "two") { const a = await hold(point(), 1); await run(rnd() * 0.3); const b = await hold(point(), 2); for (let j = 0; j < 8; j++) { a.to(point()); b.to(point()); await run(0.07); } await a.off(); await run(0.1); await b.off(); }
    if (kind === "hand") { const all = []; for (let f = 1; f <= 5; f++) all.push(await hold(point(), f)); await run(0.4); for (const f of all) await f.off(); }
    if (kind === "off") { const f = await hold(point()); f.to(point()); await run(0.1); await f.off("pointercancel"); }
    if (kind === "wait") await run(1 + rnd() * 9);
    if (kind === "away") await away(rnd() < 0.5 ? 0.1 : 3);
    if (kind === "door") { g().visit(); await run(rnd() * 5); if (rnd() < 0.6) g().swap(); }
    await run(rnd() * 0.7); if (i % 10 === 0) sane();
  }
  // And now as if nothing had happened.
  if (!g()?.world) app.go("it");
  await run(12); sane();
  const taken = g().stars, i = g().world.stars.findIndex((o) => !o.got), o = g().world.stars[i];
  for (let k = 0; k < 4 && g().stars === taken; k++) { g().reach(i); await run(12); }
  must(g().stars > taken || o.got, "no star after all that");
  await s.drive(3, 5, 4);
  if (env.DBG) { const at = s.him(), h = app.answer.under(at.x, at.y); log("him", at.x | 0, at.y | 0, "zone", String(app.touch.find(at.x, at.y)?.name || app.touch.find(at.x, at.y)?.label || !!app.touch.find(at.x, at.y)), "hit", h?.object.userData.name || h?.object.parent?.name || h?.object.name, "state", g().he.state, g().he.hands?.busy, g().he.drive?.on, g().he.flying, g().he.body.busy); }
  await tap(s.him()); await until(() => g().he.robot.whole === 1, 16, "he does not stand up any more");
  const count = () => { let all = 0; stage.scene.traverse(() => all++); return { top: stage.scene.children.length, clocks: stage.steps.size, touches: app.touch.things.size, all }; };
  await away(0.3); await run(4); const a = count();
  for (let j = 0; j < 6; j++) await away(0.2 + rnd());
  await away(0.3); await run(4); const b = count();
  must(b.top <= a.top && b.clocks <= a.clocks + 1 && b.touches <= a.touches && b.all <= a.all + 40, "it grows: " + JSON.stringify(a) + " → " + JSON.stringify(b));
  log("CALM", JSON.stringify(done), "| stars", g().stars, "| stage", JSON.stringify(a), "→", JSON.stringify(b));
};
