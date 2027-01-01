// A beam let go anywhere above the rack is laid: over the gap, on the deck, on the blocks under it, beside them, in the sky. Let go at the rack it goes back.
// LEVELS="3 7"; prints one line per finding, then DROPPED.
import { solver } from "./bridge-solve.mjs";
export default async (t) => {
  const { app, stage, run, drag, tap, log, env, wide, high } = t, s = solver(t), found = [], P = s.P;
  app.keep.once("bridge:watch");
  let drops = 0;
  for (const level of (env.LEVELS || "3 7").split(" ").map(Number)) {
    app.go("home"); await run(0.2); app.keep.setLevel("count", level, true); app.go("it"); await s.until(() => app.now?.probe); await run(1); await s.ready(); await run(0.8);
    const takeOff = async () => { await tap(() => { const b = P().laid.at(-1); return [b.x, b.y, 0.6]; }); await run(0.8); };
    while (P().laid.length) await takeOff();
    const V = P().car.position.constructor, spot = (x, y, z) => stage.spot(new V(x, y, z)), n = P().q.n, top = P().view.top, deck = spot(n / 2, 0, 0)[1], blocks = spot(n / 2, -1.05, 0.65)[1];
    const places = [];
    for (const x of [spot(-1, 0, 0)[0], spot(0.2, 0, 0)[0], wide / 2, spot(n - 0.2, 0, 0)[0], spot(n + 1.5, 0, 0)[0]]) for (const y of [deck - 60, deck, blocks, blocks + 24, top - 6]) places.push({ x: Math.max(4, Math.min(wide - 4, x)), y: Math.min(top - 6, y) });
    places.push({ x: wide / 2 + 5, y: top - 30 }, { x: 4, y: 90 }, { x: wide - 4, y: top - 8 });
    for (const [i, to] of places.entries()) {
      const fit = P().shelf.filter((b) => b.has && b.len < n), from = fit[i % fit.length];
      await drag(from, to, 0.3); await run(0.8); drops++;
      if (P().laid.length !== 1) found.push(`level ${level}: a ${from.len} let go at ${Math.round(to.x)},${Math.round(to.y)} was not laid (rack from ${Math.round(top)})`);
      while (P().laid.length) await takeOff();
    }
    // Back at the rack it returns, from his hand and from the bridge.
    for (const to of [{ x: wide / 2, y: high - 30 }, { x: 20, y: top + 30 }, { x: wide - 20, y: high - 30 }]) {
      const from = P().shelf.find((b) => b.has); await drag(from, { x: wide / 2, y: top - 100 }, 0.3); await run(0.8);
      const b = P().laid[0]; await drag([b.x, b.y, 0.6], to, 0.4); await run(0.8);
      if (P().laid.length) found.push(`level ${level}: a beam pulled back to ${Math.round(to.x)},${Math.round(to.y)} stayed on the bridge`);
      const again = P().shelf.find((x) => x.has && x.len > 1) || P().shelf.find((x) => x.has); await drag(again, to, 0.4); await run(0.8);
      if (P().laid.length) { found.push(`level ${level}: a beam let go at the rack was laid`); while (P().laid.length) await takeOff(); }
    }
    // Where a sign shows the number, the cube on the bridge is the only one: pulling it about brings no second.
    if (P().q.signs.length && P().q.do !== "tens") {
      const one = () => P().shelf.find((x) => x.len === 1);
      await tap(one()); await run(0.8);
      const c = P().laid[0]; await drag([c.x, c.y, 0.6], { x: wide - 40, y: 120 }, 0.4); await run(0.8);
      if (P().laid.length !== 1 || one().has) found.push(`level ${level}: the cube pulled about: ${P().laid.length} on the bridge, ${one().has ? "another" : "none"} in the rack`);
      while (P().laid.length) await takeOff();
      if (!one().has) found.push(`level ${level}: the cube taken off did not come home`);
    }
    // A finger beside a beam of the rack means that beam.
    const b = P().shelf.find((x) => x.has); await tap({ x: b.x, y: Math.min(high - 2, b.y + b.h / 2 + 7) }); await run(0.8);
    if (P().laid.length !== 1) found.push(`level ${level}: a tap just under a beam of the rack did nothing`);
  }
  // The very drag that once splashed: the three, from the rack of level 1 on an upright phone, to the deck.
  if (wide === 390 && high === 664) {
    app.go("home"); await run(0.2); app.keep.setLevel("count", 1, true); app.go("it"); await s.until(() => app.now?.probe); await run(1); await s.ready(); await run(0.8);
    await drag({ x: 195, y: 505 }, { x: 200, y: 343 }, 0.5); await run(0.8); drops++;
    if (P().laid.map((b) => b.len).join() !== "3") found.push("the three dragged from 195,505 to 200,343 was not laid");
  }
  for (const f of [...new Set(found)]) log("DROPPED", f); log("DROPPED", found.length ? "" : `all laid (${drops} places)`);
};
