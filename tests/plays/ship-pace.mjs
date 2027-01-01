// How long he waits, in seconds of the game's clock. After a wrong pull: until his hands are free, and until the boxes are home.
// After a right one: until the next ship is his, left alone (the way out is long) or with a touch. Prints PACE {…}.
import { solver } from "./ship-first.mjs";
export default async (t) => {
  const { app, stage, run, tap, hold, log, wide, high } = t, s = solver(t), r = {};
  if (t.env.LEVEL) app.keep.setLevel("spell", +t.env.LEVEL, true);
  app.go("home"); await s.until(() => app.id === "home"); app.go("it"); // Not the first ship of all any more: nothing is shown first.
  await s.ready(); await run(1.5);
  const see = s.see;
  const release = async () => { const k = see().ring.position.clone(), p = stage.spot(k), f = await hold(k); for (let i = 1; i <= 12; i++) { f.to({ x: p[0], y: p[1] + i * 8 }); await run(1 / 60); } await f.off(); return stage.time; };
  const since = async (from, ok) => { await s.until(ok, 20); return Math.round((stage.time - from) * 100) / 100; };
  const sea = () => tap({ x: wide * 0.5, y: high * 0.3 });
  // Wrong: free hands, then everything home; and a box can be fished out of the water by hand.
  await s.fill(true); await run(0.6);
  const tipped = see().round.trays.filter((id, i) => see().round.blocks[id].text !== see().round.parts[i]).map((id) => see().items[id]);
  let from = await release();
  r.wrongFree = await since(from, () => see().phase === "play");
  r.stillFlying = tipped.length;
  r.wrongHome = await since(from, () => tipped.every((x) => !x.at && x.mode === "seat" && !x.wrong)); // Back on the quay, and his to touch.
  await run(2);
  await s.fill(true); await run(0.6);
  from = await release();
  await since(from, () => see().phase === "play");
  const wet = see().items.find((x) => !x.given && x.mode !== "seat");
  await tap(see().mid(wet.data.id)); await run(2.5);
  r.fished = see().round.trays.includes(wet.data.id);
  // Right, left alone.
  await s.fill(false); await run(0.6);
  let word = see().round;
  from = await release();
  r.rightLeave = await since(from, () => see().phase === "leave");
  r.rightNext = await since(from, () => see().round !== word && see().phase === "play");
  // Right, and he touches: in the first 2 seconds of the way out it changes nothing, after that a touch on her makes the next ship his at once.
  await run(1.5); await s.fill(false); await run(0.6);
  word = see().round;
  from = await release();
  await s.until(() => see().phase === "leave", 10);
  const out = stage.time;
  await run(1); await tap(see().hull); await run(0.1);
  r.earlyKept = see().round === word;
  await run(Math.max(0, out + 2.1 - stage.time));
  const touched = stage.time;
  await tap(see().hull);
  r.touchNext = await since(touched, () => see().round !== word && see().phase === "play");
  const box = s.loose()[0];
  await tap(see().mid(box.id)); await run(2);
  r.thenHis = see().round.trays.includes(box.id);
  await run(3);
  r.ships = see().fleet.length;
  log("PACE", JSON.stringify(r));
};
