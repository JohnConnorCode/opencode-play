// The plates are pulled into the robot, so the hand is told to pull them there, and pulling as it shows chooses the right one. Prints HAND good.
import { solver } from "./way-first.mjs";

export default async (t) => {
  const { app, run, drag, log } = t, s = solver(t);
  app.keep.once("gus:way");
  app.go("it"); await s.ready(); await run(0.5);
  const goal = app.guide.goal, g = goal?.among?.[goal.right], q = s.see().q;
  if (!g?.to) return log("FAILED the hand has nowhere to pull the plate to");
  const [a, b] = [g.at, g.to].map((p) => { const [x, y] = app.guide.spot(p); return { x, y }; });
  await drag(a, b, 0.6);
  await s.until(() => s.see().q !== q, 60);
  log("HAND good");
};
