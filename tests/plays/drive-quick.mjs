/* Quick fingers and second thoughts while a word is up. After a wrong thing he taps them all: he is not sent through the gate. Standing close beside a thing he taps it: that is his answer. He pulls, and the truck drives into a thing: that too.
   He touches the gate (the first touch only asks again, the second is meant) and then the truck: he stays, and the things are back. PLACE=beach|ice|jungle|moon. Prints QUICK {…}. */
export default async ({ app, run, tap, hold, env, log, wide: W, high: H }) => {
  const bad = [], place = env.PLACE || "beach", s = app.stage, tries = [], tried = app.keep.tried; app.keep.tried = (t) => (tries.push(t), tried(t));
  const until = async (f, most = 20) => { for (let i = 0; i < most * 10; i++) { if (f()) return true; await run(0.1); } return false; };
  app.keep.put("gus", "done", 1); app.keep.once("gus:fetch"); let g;
  const open = async () => { await app.go("home"); await app.go("drive", { place }); g = app.now; tries.length = 0; if (!(await until(() => g.d.things.length === 3 && !g.d.busy(), 25))) bad.push("no word"); await run(0.6); };
  const on = (t) => () => { const v = t.thing.group.getWorldPosition(t.thing.group.position.clone()); v.y += 0.4; return v; }, truck = () => g.robot.group.position.clone().setY(g.robot.group.position.y + 1), wrong = () => g.d.things.find((t) => t.word !== g.d.q.right), right = () => g.d.things.find((t) => t.word === g.d.q.right);

  await open(); await tap(on(wrong())); if (!(await until(() => tries.length, 12))) bad.push("a tap on a thing is no answer");
  for (let i = 0; i < 9 && app.now === g; i++) { await tap(on(g.d.things[i % 3])); await run(0.35); }
  await run(5); if (app.now !== g) bad.push("taps on the things sent him through the gate"); else if (g.d.things.some((t) => !t.gone && !t.on && t.size.to !== 1)) bad.push("the things went away");

  if (place === "jungle") for (const side of [0.75, -0.75]) { await open(); const t = right(); g.drive.put(t.at.x + side, t.at.z + 0.6, Math.PI); await run(0.2); await tap(on(t)); if (!(await until(() => tries.length, 9))) bad.push(`beside it by ${side}: a tap does nothing`); }

  await open(); { const t = right(); g.drive.put(t.at.x, t.at.z + 4, Math.PI); g.drive.stop(); await run(0.3); const from = { x: W * 0.5, y: H * 0.85 }, f = await hold(from); for (let i = 1; i <= 10; i++) { f.to({ x: from.x, y: from.y - i * 9 }); await run(1 / 60); } if (!(await until(() => tries.length, 6))) bad.push("the truck pulled into a thing: no answer"); else if (!tries[0].right) bad.push("the truck pulled into the right thing, and another was taken"); await f.off(); }

  await open(); await run(12); /* Longer than the moment after a star, when the gate is offered and one touch takes him. */ const d = g.d, all = [2.2, 1.6, 0.8, 0].flatMap((r) => Array.from({ length: 16 }, (_, a) => s.spot(g.place.group.localToWorld(d.door.clone().setX(d.door.x + Math.sin(a * 0.393) * r).setY(d.door.y + 1.93 + Math.cos(a * 0.393) * r)))));
  const at = all.find(([x, y]) => { const q = x > 4 && x < W - 4 && y > 4 && y < H - 4 && app.touch.find(x, y)?.at?.(); return q && Math.hypot(q.x - d.door.x, q.z - d.door.z) < 0.1 && !d.under({ x, y }); });
  if (!at) bad.push("the gate can not be touched"); else {
    await tap({ x: at[0], y: at[1] }); await run(0.7); if (g.d.things.some((t) => t.size.to !== 1)) bad.push("one touch on the gate in the middle of a word sends the things away"); await tap({ x: at[0], y: at[1] }); await run(0.7); const off = g.d.things.every((t) => t.size.to === 0); await tap(truck); await run(6);
    if (!off) bad.push("the things stay in the way of the gate"); if (app.now !== g) bad.push("he touched the truck to stay, and went through the gate"); else if (g.d.things.some((t) => !t.gone && !t.on && t.size.to !== 1)) bad.push("he stays, and the things do not come back");
  }
  log("QUICK", JSON.stringify({ bad }));
};
