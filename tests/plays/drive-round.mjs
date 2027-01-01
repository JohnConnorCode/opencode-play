/* All the way round: out of the workshop's door, over the beach, the ice, through the jungle and over the moon, and home. In every place he drives a little, stands up and folds again. Prints ROUND whole. */
export default async ({ app, run, tap, shot, picture, env, log }) => {
  const bad = [], l = [], he = () => app.now.robot.group.position, until = async (what, f, most = 20) => { for (let i = 0; i < most * 5; i++) { if (f()) return true; await run(0.2); } bad.push(what); };
  app.keep.put("gus", "done", 1); await app.go("workshop"); await run(1.5); if (env.UP) { app.now.hands.go(1); await run(3); app.now.hands.go(0); await run(3); }
  const mid = (g) => () => g.localToWorld(g.position.clone().set(0, 1.9, 0)); const first = app.now, gate = first.out.group; await tap(mid(gate)); await run(2.6); l.push(shot());
  await until("the beach", () => app.now !== first && app.id === "drive"); await run(2.5); l.push(shot()); if (app.keep.own("gus").out !== "beach") bad.push("not the beach");
  for (const to of ["ice", "jungle", "moon", "home"]) {
    const was = app.now, g = was.door.group, here = was.d.name; was.drive.go({ x: -2, z: 2 }); await run(2.5); was.d.stand(); await until("he stands in " + here, () => was.robot.whole === 1); await run(1); l.push(shot()); was.hands.go(0); await until("he folds in " + here, () => was.robot.whole === 0); await run(0.6);
    // Things may stand before the gate: then he touches it where it shows. That must always be possible.
    const free = () => [[0, 1.9], [0, 1.1], [0, 2.8], [-1, 1.9], [1, 1.9], [-1.4, 1.2], [1.4, 1.2], [0, 4], [-1.3, 3.5], [1.3, 3.5], [-2, 1.9], [2, 1.9]].map(([x, y]) => app.stage.spot(g.localToWorld(g.position.clone().set(x, y, 0)))).find(([x, y]) => { const at = app.touch.find(x, y)?.at?.(); return at && Math.hypot(at.x - g.position.x, at.z - g.position.z) < 0.3 && !app.now.d.under?.({ x, y }); }), p = free(); // Not where a thing shows in front of it.
   
    if (p) { await tap({ x: p[0], y: p[1] }); if (app.now?.d?.board) { await run(1); const q = free(); if (q) await tap({ x: q[0], y: q[1] }); /* With a word up the second touch is meant. */ } } else bad.push("the gate is behind something in " + here); await until(to, () => app.now && app.now !== was); await run(2.5); l.push(shot()); if (to !== "home" && app.now?.d?.name !== to) bad.push(`after ${here} comes ${app.now?.d?.name || app.id}, not ${to}`);
  }
  if (app.id !== "home") bad.push("ends in " + app.id); if (env.PICTURES) picture("round", l); log(bad.length ? "ROUND " + bad.join("; ") : "ROUND whole");
};
