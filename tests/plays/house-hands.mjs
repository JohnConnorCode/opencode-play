// What a finger pulls and what only turns the view: a long pull over the floors sends nothing and leaves the view, one in the sky turns it, a tap still sends; the brass wheel turns with his finger round its middle and rolls out;
// after two misses the hand carries the guest to its door, or pulls the lift it sits in. Prints HANDS {…}.
import { solver } from "./house-first.mjs";
export default async (t) => {
  const { app, stage, run, tap, hold, log } = t, s = solver(t), see = () => s.see(), out = {};
  app.keep.once("gus:house"); app.keep.setLevel("read", 1, true);
  app.go("home"); await run(0.3); app.go("it"); await s.until(() => app.id === "it" && app.now?.see); await s.ready(); await run(0.5);
  const at = (p) => { const [x, y] = stage.spot(p); return { x, y }; };
  // A long pull over the floors: up across them, and sideways.
  out.pull = [];
  for (const [dx, dy] of [[0, -150], [130, 0], [0, -40]]) {
    const from = at(see().window(2)), f = await hold(from); let turned = 0, moved = 0;
    for (let i = 1; i <= 20; i++) { f.to({ x: from.x + (dx * i) / 20, y: from.y + (dy * i) / 20 }); await run(0.02); turned = Math.max(turned, Math.abs(stage.sway.yaw.x - stage.sway.yaw.home) + Math.abs(stage.sway.pitch.x - stage.sway.pitch.home)); }
    await f.off(); for (let i = 0; i < 20; i++) { await run(0.05); moved = Math.max(moved, Math.abs(see().lift.y.x)); }
    out.pull.push({ moved: moved > 0.1, turned: turned > 0.02 });
    await run(2.5);
  }
  // The sky over the house is the background: a pull there turns the view. The first place with nothing to touch, from under the top buttons down.
  let y = 80; while (y < 400 && [20, 60, 100, 140].some((x) => app.touch.find(x, y))) y += 10;
  const s0 = await hold({ x: 20, y }); let sky = 0;
  for (let i = 1; i <= 10; i++) { s0.to({ x: 20 + i * 12, y }); await run(0.02); sky = Math.max(sky, Math.abs(stage.sway.yaw.x - stage.sway.yaw.home)); }
  for (let i = 0; i < 20; i++) { await run(0.05); sky = Math.max(sky, Math.abs(stage.sway.yaw.x - stage.sway.yaw.home)); }
  await s0.off(); out.sky = sky > 0.02; if (!out.sky) log("SKY at", y); await run(3);
  // The wheel, a quarter turn to the left.
  const wheel = see().house.wheel, mid = () => at(wheel.getWorldPosition(wheel.position.clone())), c = mid(), r = 20, f = await hold({ x: c.x + r, y: c.y });
  const was = wheel.rotation.z;
  for (let i = 1; i <= 12; i++) { const a = (i / 12) * (Math.PI / 2); f.to({ x: c.x + r * Math.cos(a), y: c.y - r * Math.sin(a) }); await run(0.03); }
  await run(0.05); const held = wheel.rotation.z - was; await f.off(); await run(0.3);
  out.wheel = { follows: +held.toFixed(2), rolls: +(wheel.rotation.z - was - held).toFixed(2), lift: see().lift.level };
  await run(2);
  // A tap on a floor still sends.
  await s.ready(); const it = see().lift.rider, miss = async () => { await tap(see().window(s.other(it))); await s.until(() => see().phase === "busy", 6); out.sent = true; await s.until(() => see().phase === "play" && see().lift.goal === null && it.where === "front", 20); };
  await miss(); await miss();
  // Two misses: the hand carries the guest. He does what it shows.
  await s.until(() => app.guide.finger?.down, 15);
  const hand = app.guide.finger, from = { x: hand.x, y: hand.y }; let to = from;
  while (app.guide.finger?.down) { to = { x: app.guide.finger.x, y: app.guide.finger.y }; await run(0.05); }
  out.carry = { pulls: hand.pulls, far: Math.hypot(to.x - from.x, to.y - from.y) > 60 };
  await run(0.3); await t.drag(from, to, 0.5); await s.until(() => it.where === "in", 15); out.carry.in = true;
  // He puts the next one into the lift and leaves it there: after two misses the hand pulls the lift.
  await s.ready(); const two = see().lift.rider, again = async () => { await tap(see().window(s.other(two))); await s.until(() => see().phase === "busy", 6); await s.until(() => see().phase === "play" && see().lift.goal === null && two.where === "front", 20); };
  await again(); await again(); await run(0.3);
  await t.drag(see().mid(two.spot), see().cage(), 0.4); await s.until(() => two.where === "cage", 6);
  await s.until(() => app.guide.finger?.down, 25);
  const h2 = app.guide.finger, a = { x: h2.x, y: h2.y }, cage = at(see().cage()); let b = a;
  while (app.guide.finger?.down) { b = { x: app.guide.finger.x, y: app.guide.finger.y }; await run(0.05); }
  await run(0.3); await t.drag(a, b, 0.6); await s.until(() => two.where === "in", 15);
  out.lift = { pulls: h2.pulls, fromCage: Math.hypot(a.x - cage.x, a.y - cage.y) < 30, in: true };
  log("HANDS", JSON.stringify(out));
};
