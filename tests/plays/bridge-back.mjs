// What waits for him when he comes back, what of it is fixed, and when the task is said. Prints one line per finding, then BACK.
import { solver } from "./bridge-solve.mjs";
export default async (t) => {
  const { app, stage, run, tap, drag, log, wide, env } = t, s = solver(t), found = [], lines = [], P = s.P;
  const say = app.sound.say; app.sound.say = (x) => (lines.push([stage.time, x]), say.call(app.sound, x));
  const check = (ok, what) => { if (!ok) found.push(what); }, heard = () => lines.map((l) => l[1]).join(" | ");
  app.keep.once("bridge:watch");
  const come = async () => { app.go("it"); await s.until(() => app.id !== "home" && app.now?.probe); await run(1.5); await s.ready(); };
  const fresh = async (level) => { app.go("home"); await run(0.3); app.keep.setLevel("count", level, true); app.keep.put("gus", "waits", null); lines.length = 0; await come(); };
  const row = () => P().laid.map((b) => `${b.len}${b.mine ? "" : "g"}`).join();
  const slot = (len) => P().shelf.find((x) => x.len === len);
  const onIt = async () => { const b = P().laid.at(-1); await tap([b.x, b.y, 0.6]); await run(0.8); };

  // Two crates, home, back: the same gap with the same crates, and the one cube still used.
  await fresh(3); const q = JSON.stringify(P().q); await tap(slot(2)); await run(0.8); await tap(slot(1)); await run(0.8);
  const laid = row(); app.go("home"); await run(0.3); await come();
  check(JSON.stringify(P().q) === q && row() === laid && !slot(1).has, `left with ${laid}, came back to ${row()} (cube there: ${slot(1).has})`);
  // Two single crates side by side, a longer one between them taken off again: both are there when he comes back.
  await fresh(3); for (const len of [1, 2, 1]) { await tap(slot(len)); await run(0.8); } const mid = P().laid[1]; await tap([mid.x, mid.y, 0.6]); await run(0.8);
  const two = row(); app.go("home"); await run(0.3); await come(); check(two === "1,1" && row() === two, `left with ${two}, came back to ${row()}`);
  // Home while the truck is crossing a bridge that fits: his part of the star is his.
  await fresh(3); delete app.keep.own("gus").part; await s.build(); if (P().phase === "build") await s.push(); await s.until(() => P().phase === "drive", 10); await run(0.3); app.go("home"); await run(0.3);
  check(app.keep.own("gus").part?.bridge === 1, "gone home while the truck was crossing: the part of the star is lost");
  // At another level the half-done one is dropped.
  app.go("home"); await run(0.3); app.keep.setLevel("count", 1, true); await come(); check(!P().laid.length && P().q.n <= 5, `another level and still ${row()}`);
  // What the game laid to be added to stays, by tap and by drag; his own comes off.
  for (const level of [2, 4]) {
    await fresh(level); const given = row(); await onIt(); const b = P().laid[0]; await drag([b.x, b.y, 0.6], { x: wide / 2, y: t.high - 30 }, 0.4); await run(0.8);
    check(row() === given, `level ${level}: a crate of the game came out: ${given} to ${row()}`);
    await tap(slot(1)); await run(0.8); await onIt(); check(row() === given, `level ${level}: his own crate does not come off: ${row()}`);
  }
  // In a round of taking away the game's crates do come off.
  await fresh(5); const before = P().laid.length; await onIt(); check(P().laid.length === before - 1, "level 5: a crate too many cannot be taken off");
  // A grown-up's level on the first visit: the example is there to watch, and again if he left in the middle of it.
  for (const level of [4, 7]) {
    app.go("home"); await run(0.3); app.keep.setLevel("count", level, true); delete app.keep.data.seen["bridge:watch"]; app.keep.put("gus", "waits", null);
    app.go("it"); await s.until(() => app.id !== "home" && app.now?.probe); await run(0.5); app.go("home"); await run(0.3);
    lines.length = 0; app.go("it"); await s.until(() => app.id !== "home" && app.now?.probe); await run(5);
    check(heard().startsWith("Watch me!") && P().laid.length === 2, `level ${level}: “${heard()}” and ${P().laid.length} crates to watch`);
    await s.until(() => !P().watch && P().phase === "build", 40); await run(1);
    // Without an example the task is said at once.
    app.go("home"); await run(0.3); lines.length = 0; await come(); check(/^Build the bridge! \| \w+/.test(heard()), `level ${level}: on coming back “${heard()}”`);
  }
  // After a win: at most 6 s from the last word to the next task, the round that brings the star included.
  await fresh(3); delete app.keep.own("gus").part; let most = 0;
  for (let i = 0; i < 4; i++) {
    await s.build(); const was = P().q; lines.length = 0; if (P().phase === "build") await s.push();
    await s.until(() => P().q !== was, 60); await s.ready(); await run(0.5);
    const at = lines.findIndex((l) => l[1] === "Build the bridge!");
    if (env.LOUD) log("BACK ..", lines.map((l) => `${(l[0] - lines[0][0]).toFixed(1)} ${l[1]}`).join(" | "));
    if (at < 1) { found.push(`no task said after a win: ${heard()}`); continue; }
    most = Math.max(most, lines[at][0] - lines[at - 1][0]);
  }
  log("BACK longest from the last word to the next task", most.toFixed(1)); check(most <= 6, `${most.toFixed(1)} s without a voice after a win`);
  // He does nothing: twice in a row the hand shows him a crate that fits, and that crate hops.
  await fresh(1); const from = P().shelf.map(() => null), order = []; let shows = 0, up = false;
  for (let i = 0; i < 700 && shows < 3; i++) { await run(0.05); const f = !!app.guide.finger; if (f && !up) shows++; up = f; P().shelf.forEach((x, j) => { if (x.has && x.at) { from[j] ??= x.at.y; if (!order.includes(j) && Math.abs(x.at.y - from[j]) > 0.02) order.push(j); } }); }
  check(shows > 2 && order.length === 1 && P().shelf[order[0]].len <= P().q.n, `the hand came ${shows} times, and ${order.length} crates hopped`);
  for (const f of [...new Set(found)]) log("BACK", f); log("BACK", found.length ? "" : "all kept");
};
