// A beam let go goes where he means: pulled off the bridge and back to it, between the others where he lets it go; from the rack to the one free place, at the end. Prints ORDER {…}.
import { solver } from "./bridge-solve.mjs";
export default async (t) => {
  const { app, stage, run, drag, tap, log, wide } = t, s = solver(t), P = s.P, out = {};
  app.keep.once("bridge:watch"); app.keep.setLevel("count", 3, true);
  app.keep.put("gus", "waits", { level: 3, q: { do: "bring", n: 8, given: [], signs: [8], item: "8" }, misses: 0 });
  app.go("it"); await s.until(() => app.now?.probe); await run(1); await s.ready(); await run(0.8);
  const slot = (len) => P().shelf.find((x) => x.len === len), order = () => P().laid.map((b) => b.len).join();
  for (const len of [3, 2, 1]) { await tap(slot(len)); await run(1); }
  out.laid = order();
  const V = P().car.position.constructor, on = (x) => { const [a, b] = stage.spot(new V(x, -0.3, 0.6)); return { x: a, y: b }; };
  // Where a beam hangs while he holds it: above his finger.
  const move = async (i, left) => { const b = P().laid[i], from = on(b.x), to = on(left + b.len / 2); to.x = Math.min(wide - 4, Math.max(4, to.x)); const f = await t.hold(from); f.to({ x: from.x, y: from.y - 90 }); await run(0.3); f.to({ x: to.x, y: to.y + 26 }); await run(0.6); await f.off(); await run(1.2); return order(); };
  out.same = await move(1, 3); // The middle one, put back where it was.
  out.front = await move(2, 0); // The last one, to the start.
  out.end = await move(0, 6); // The first one, beyond the last.
  await tap(() => { const b = P().laid[0]; return [b.x, b.y, 0.6]; }); await run(1);
  const taken = order(), rack = slot(1); await drag(rack, on(0.5), 0.5); await run(1); out.rack = [taken, order()];
  log("ORDER", JSON.stringify(out));
};
