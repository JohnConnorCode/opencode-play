// The springboard crater on the moon: he drives in, is thrown up, goes over once and stands on his wheels again. Prints FLING {…}.
export default async ({ app, run, shot, picture, log, env }) => {
  app.keep.put("gus", "done", 1); app.keep.once("gus:fetch"); await app.go("drive", { place: "moon" }); await run(7); const l = [], n = app.now; let top = 0, time = 0, over = 0;
  n.drive.go({ x: -5.6, z: 3.6 }); for (let i = 0; i < 150 && !n.robot.air; i++) await run(0.05);
  while (n.robot.air > 0 && time < 8) { await run(0.05); time += 0.05; top = Math.max(top, n.robot.air); over = Math.max(over, n.robot.flip); if (env.PICTURES && Math.round(time * 20) % 6 === 0) l.push(shot()); }
  if (!top) log("at", JSON.stringify([n.drive.way.x, n.drive.way.z, n.drive.way.goal, n.robot.whole])); await run(0.6); if (l.length) picture("fling", l); log("FLING", JSON.stringify({ top, time, over, left: n.robot.flip }));
};
