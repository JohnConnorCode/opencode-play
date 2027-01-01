// A child's finger in the rolling lab: a short pull on the lever pulls it, a shaky tap is a tap, the wheel turns sideways too, the rug follows his finger, and a hand shows the shelf, the wheel and the flag.
import { lab } from "./lab-first.mjs";

export default async (t) => {
  const { app, run, tap, drag, hold, log } = t, s = lab(t), { see, until } = s, need = (yes, what) => { if (!yes) throw new Error(what); };
  const on = (v) => { const [x, y] = see().spot(v); return { x, y }; };
  const shaky = async (p) => { const f = await hold(p); for (const [x, y] of [[7, 0], [-4, 5], [6, -3], [0, 8], [-7, -2], [5, 4], [1, 1]]) { f.to({ x: p.x + x, y: p.y + y }); await run(0.05); } await f.off(); };
  app.go("it"); await run(0.2); await until(() => app.now?.see); await run(3); await s.still();
  // The lever, pulled 20 points.
  const l = on(see().lever); await drag(l, { x: l.x, y: l.y + 20 }, 0.3); await run(0.3); need(see().phase !== "wait", "a pull of 20 points on the lever did nothing");
  await until(s.roll, 60); await s.goal(); await s.goal(); await until(() => see().loose && see().phase === "wait", 90);
  // The hand shows one thing after the other, and he does each with a pull.
  const hand = async (what, at) => { let g = null; for (let i = 0; i < 100 && !g; i++) { await run(0.1); const f = app.guide.finger; if (f?.pulls && f.down) g = { x: f.x, y: f.y }; } need(g, "no hand shows " + what); const p = at(); need(Math.hypot(g.x - p.x, g.y - p.y) < 40, "the hand for " + what + " starts somewhere else: " + Math.round(Math.hypot(g.x - p.x, g.y - p.y))); };
  const shelf = () => see().stock[0].m.position, wheel = () => see().lanes[1].wheel.getWorldPosition(see().lanes[1].wheel.position.clone()), flag = () => see().flag.position.clone().setY(1.1);
  await hand("the shelf", () => on(shelf()));
  // Carried with a shaky finger that only wanders: it is a tap, and goes up a ramp.
  const before = see().thing.join(), id = see().stock[0].id; await shaky(on(shelf())); await run(1.5); need(see().thing.includes(id), "a shaky tap on the shelf did nothing: " + before);
  await drag(shelf(), () => see().lanes[1].body.position.clone(), 0.7); await run(1.5);
  await hand("the wheel", () => on(wheel()));
  const was = see().notch[1], w = on(wheel()); await drag(w, { x: w.x + (was > 1 ? -90 : 90), y: w.y + 4 }, 0.5); await run(1); need(see().notch[1] !== was, "the wheel does not turn sideways");
  await hand("the flag", () => on(flag()));
  const f0 = see().flag.position.x; await drag(on(flag()), on(see().flag.position.clone().set(see().slots[0][0], 0.3, see().slots[0][1])), 0.7); await run(1); need(see().bet === 0 && see().flag.position.x !== f0, "the flag was not pulled");
  // The rug: under his finger as he pulls, and the next one rolls out from there.
  const lane = see().lanes[1], rug = see().rug[1], board = lane.board.position, plank = (k) => on(board.clone().set(board.x * k, board.y * k + 0.05, lane.z.x));
  const a = plank(0.34), b = plank(0.62), f = await hold(a); for (let i = 1; i <= 10; i++) { f.to({ x: a.x + (b.x - a.x) * i / 10, y: a.y + (b.y - a.y) * i / 10 }); await run(0.05); }
  await run(0.2); const half = lane.unroll; need(half < 0.8, "the rug does not follow his finger: " + half.toFixed(2));
  await f.off(); await run(1.5); need(see().rug[1] !== rug && lane.unroll === 1, "no next rug: " + see().rug[1] + " " + lane.unroll);
  log("DONE", app.guide.shown.size);
};
