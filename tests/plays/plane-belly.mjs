/* What is in the belly: nothing leaves as the finger comes down. A tap takes one out; a pulled one goes with his finger, stays when let go by the plane and leaves when pulled to its stack.
   A long pallet answers at its ends. Prints BELLY good. */
import { solver } from "./plane-hand.mjs";

export default async (t) => {
  const { app, stage, run, tap, hold, spot, log } = t, s = solver(t), bad = [], must = (what, so) => { if (!so) bad.push(what); };
  const V = stage.camera.position.constructor, dice = Math.random;
  app.keep.once("plane:watch"); app.keep.setLevel("count", 9, true); app.keep.due = () => ["1111"]; app.keep.own("gus").flown = [];
  Math.random = () => 0.1; app.go("it"); await run(1.5); Math.random = dice; await s.ready(); await run(1.5);
  await s.load({ hundred: -1, thousand: -1, one: 1, ten: 1 }); // Two pallets and two crates.
  for (const kind of ["one", "ten"]) {
    const n = () => s.st().have[kind], at = () => spot(app.now.item(kind, 0)), was = n();
    let f = await hold(at()); await run(0.3); must(`${kind}: it left as the finger came down`, n() === was);
    const from = f.at, to = { x: from.x, y: from.y - 60 }; f.to(to); await run(0.4);
    must(`${kind}: it does not go with his finger (${Math.round(at().y - from.y)})`, Math.abs(at().y - from.y + 60) < 20);
    await f.off(); await run(1); must(`${kind}: let go by the plane, it did not stay`, n() === was && Math.abs(at().y - from.y) < 8);
    f = await hold(at()); const stack = spot(app.now.supply(kind)); f.to(stack); await run(0.4); must(`${kind}: gone before he let go`, n() === was);
    await f.off(); await run(1); must(`${kind}: pulled to its stack, it stayed`, n() === was - 1);
    await s.load({ hundred: -1, thousand: -1, one: 1, ten: 1 });
    f = await hold(at()); f.to({ x: f.at.x + 8, y: f.at.y + 8 }); await run(0.1); await f.off(); await run(1); must(`${kind}: a shaky tap did not take it out`, n() === was - 1);
    await s.load({ hundred: -1, thousand: -1, one: 1, ten: 1 });
  }
  // The end of a pallet, well beside its middle.
  const box = (kind) => { const c = app.now.plane.sprung.worldToLocal(app.now.item(kind, 0)); return (x) => app.now.plane.sprung.localToWorld(c.clone().add(new V(x, 0, 0))); };
  for (const side of [-1, 1]) {
    const was = s.st().have.ten, end = box("ten")(side * 0.42 * app.now.wideIn("ten"));
    await tap(end); await run(1); must(`the ${side < 0 ? "left" : "right"} end of a pallet is dead`, s.st().have.ten === was - 1);
    await s.load({ hundred: -1, thousand: -1, one: 1, ten: 1 });
  }
  if (bad.length) log("FAILED", bad.join("; ")); else log("BELLY good");
};
