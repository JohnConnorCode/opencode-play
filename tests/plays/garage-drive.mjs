// Driving with a finger anywhere (engine/pull.js), and everything else exactly what he touches. Prints DRIVE when all holds.
import { player } from "./garage-first.mjs";

export default async (p) => {
  const { app, run, tap, drag, hold, stage, log, wide, high } = p, { g, must, until, him } = player(p);
  app.go("home"); await run(0.3); app.go("it"); await run(4);
  const at = () => ({ x: g().he.way.x, z: g().he.way.z, yaw: g().he.way.yaw, whole: g().he.robot.whole }), went = (a) => Math.hypot(g().he.way.x - a.x, g().he.way.z - a.z);
  const seen = (what) => { const s = stage.spot(g().he.robot.group.position); must(s[0] > 12 && s[0] < wide - 12 && s[1] > 90 && s[1] < high - 10, `he is outside the picture ${what}: ${s[0] | 0}, ${s[1] | 0}`); };
  // The hand shows the drive, and what it shows drives him.
  await until(() => app.guide.finger?.down, 12, "no hand");
  const f = app.guide.finger, from = { x: f.x, y: f.y }; let to = from; for (let i = 0; i < 60 && app.guide.finger?.down; i++) { to = { x: app.guide.finger.x, y: app.guide.finger.y }; await run(0.05); }
  await run(0.3); let a = at(); await drag(from, to, 1); await run(1); must(went(a) > 2, `the pull the hand shows drives him ${went(a).toFixed(1)}`);
  // It comes again when he is quiet.
  await until(() => app.guide.finger?.down, 20, "the hand does not come again");
  // A pull that begins on the truck drives too, and does not unfold him.
  a = at(); const h = him(); await drag(h, { x: h.x + 100, y: h.y }, 1.2); await run(1); must(went(a) > 2 && g().he.robot.whole === 0, `a pull on the truck: went ${went(a).toFixed(1)}, whole ${g().he.robot.whole}`);
  // Far out every way, he stays in the picture.
  for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    const s = { x: wide * 0.5, y: high * 0.75 }, u = await hold(s);
    for (let i = 1; i <= 60; i++) { u.to({ x: s.x + dx * Math.min(i * 6, 90), y: s.y + dy * Math.min(i * 4, 60) }); await run(0.1); }
    seen(`driving ${dx}, ${dy}`); await u.off(); await run(1);
  }
  g().go({ x: 0, z: 6 }); await run(6);
  // A resting thumb does not stop the finger that drives.
  const thumb = await hold({ x: 20, y: high - 40 }, 1); await run(1); a = at();
  const s = { x: wide * 0.6, y: high * 0.75 }, u = await hold(s, 2); for (let i = 1; i < 12; i++) { u.to({ x: s.x - i * 9, y: s.y }); await run(0.1); }
  await u.off(); await thumb.off(); await run(1); must(went(a) > 2, "a resting thumb stops him");
  // A tap on the truck stands him up.
  await tap(him()); await until(() => g().he.robot.whole === 1, 16, "a tap on the truck does not unfold him"); await run(3);
  // A finger on his standing body turns only him.
  const hands = g().he.hands, c = him(), trunk = () => { for (let dy = 0; dy < 120; dy += 6) for (const dx of [0, 8, -8, 16, -16]) for (const sy of [1, -1]) { const x = c.x + dx, y = c.y + dy * sy, n = hands.touched(x, y)?.n; if (n && !Object.keys(hands.does(n)).length) return { x, y }; } return c; }; // His body itself: an arm, a leg and the head move by themselves.
  a = at(); const b = trunk(); await drag(b, { x: b.x + 90, y: b.y }, 0.6); await run(1.5);
  must(Math.abs(g().he.way.yaw - a.yaw) > 0.4 && went(a) < 0.3 && g().he.robot.whole === 1, `a pull on his body: turned ${(g().he.way.yaw - a.yaw).toFixed(2)}, went ${went(a).toFixed(1)}, whole ${g().he.robot.whole}`);
  // A pull beside him folds him and drives.
  const t = { x: wide * 0.2, y: high * 0.85 }, v = await hold(t); for (let i = 1; i <= 40; i++) { v.to({ x: t.x + Math.min(i * 6, 90), y: t.y }); await run(0.1); } await v.off(); await run(2);
  must(g().he.robot.whole === 0 && went(a) > 1, "a pull beside him does not drive");
  // A block is carried by the finger that takes it, and he stays where he is.
  g().go({ x: -7, z: 7 }); await run(7);
  const spot = (o) => stage.spot(stage.camera.position.clone().set(o.x, o.y, o.z)), bl = g().world.blocks.find((o) => { const [x, y] = spot(o); return x > 20 && x < wide - 90 && y > 130 && y < high - 30; });
  must(!!bl, "no block in sight");
  const was = [bl.x, bl.z], [x, y] = spot(bl); a = at(); await drag({ x, y }, { x: x + 70, y: y - 40 }, 0.8); await run(1);
  must(Math.hypot(bl.x - was[0], bl.z - was[1]) > 0.5 && went(a) < 0.3, `a block: moved ${Math.hypot(bl.x - was[0], bl.z - was[1]).toFixed(1)}, he went ${went(a).toFixed(1)}`);
  log("DRIVE", "all holds");
};
