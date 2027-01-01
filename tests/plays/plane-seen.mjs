/* What matters is whole, apart and big enough on any screen: the number, the stacks, the handle, the star, at the levels that fill the screen most.
   And a touch on each of them does what it says. Prints SEEN all whole. */
import { solver } from "./plane-hand.mjs";
import { HOLD } from "../../next/games/plane-rules.js";
import { FLOOR } from "../../next/games/plane-world.js";

export default async (t) => {
  const { app, stage, run, tap, log, edges, spot, wide, high } = t, s = solver(t), bad = [];
  const V = stage.camera.position.constructor;
  app.keep.once("plane:watch");
  // The last one with all four piles, which fills the screen most.
  for (const [level, item] of [[1], [7], [8], [9], [9, "1111"]]) {
    app.go("home"); await run(0.3); app.keep.setLevel("count", level, true);
    const due = app.keep.due, dice = Math.random;
    if (item) { app.keep.due = () => [item]; app.keep.own("gus").flown = []; Math.random = () => 0.1; }
    app.go("it"); await run(2); app.keep.due = due; Math.random = dice; await s.ready(); await run(1.5);
    const must = (what, so) => { if (!so) bad.push(`level ${level}: ${what}`); };
    const box = (o) => edges(o), inside = (b) => b.left >= 0 && b.top >= 0 && b.right <= wide && b.bottom <= high;
    const apart = (a, b) => a.right < b.left || b.right < a.left || a.bottom < b.top || b.bottom < a.top;
    // The star without the string it hangs from, which comes from above the screen.
    const g = app.now.goal(), mid = g.where(), half = 0.6 * g.group.scale.x, a = spot(mid.clone().add(new V(-half, half, 0))), z = spot(mid.clone().add(new V(half, -half, 0)));
    const plate = box(app.now.plate()), goal = { left: a.x, top: a.y, right: z.x, bottom: z.y }, lever = box(app.now.lever.base), pip = box(app.now.pip.group);
    must("the number is cut off " + JSON.stringify(plate), inside(plate));
    must("the handle is cut off " + JSON.stringify(lever), inside(lever));
    must("the star is cut off " + JSON.stringify(goal), inside(goal));
    for (const [name, b] of [["star", goal], ["handle", lever], ["Pip", pip]]) must(`the ${name} covers the number`, apart(b, plate));
    const kinds = Object.keys(s.st().want), at = kinds.map((k) => spot(app.now.supply(k))), knob = spot(app.now.knob());
    for (const [i, p] of at.entries()) {
      must(`stack ${kinds[i]} too near an edge ${Math.round(p.x)} ${Math.round(p.y)}`, p.x > 20 && p.x < wide - 20 && p.y < high - 30);
      for (const q of [...at.slice(i + 1), knob]) must(`stack ${kinds[i]} too near another thing to touch (${Math.round(Math.hypot(p.x - q.x, p.y - q.y))})`, Math.hypot(p.x - q.x, p.y - q.y) >= 60);
    }
    must("the handle is too low", knob.y < high - 30);
    // Upright he has the apron to himself: each stack and the knob are big.
    if (wide < high * 1.1) {
      for (const [i, k] of kinds.entries()) {
        const centre = app.now.supply(k), half = app.now.width(k) / 2, w = spot(centre.clone().add(new V(half, 0, 0))).x - spot(centre.clone().add(new V(-half, 0, 0))).x;
        must(`stack ${k} is only ${Math.round(w)} points wide`, w >= 96);
        must(`stack ${kinds[i]} is cut at the side`, at[i].x - w / 2 >= 0 && at[i].x + w / 2 <= wide);
      }
      const centre = app.now.knob(), r = 0.54 * app.now.lever.base.scale.x, size = spot(centre.clone().add(new V(r, 0, 0))).x - spot(centre.clone().add(new V(-r, 0, 0))).x;
      must(`the knob is only ${Math.round(size)} points`, size >= 72);
    }
    // The whole plane, the tail with its star and the nose; on a small screen both ends of the hold he loads: there a crate of 44 points goes before the tail (plane.js, seen).
    const small = Math.min(wide, high) < 600, ends = small ? [["hold's left end", [-HOLD.wide / 2, FLOOR, 0]], ["hold's right end", [HOLD.wide / 2, FLOOR, 0]]] : [["tail", [-6.6, 8.9 + app.now.plane.rise, 0]], ["nose", [6.2, 3, 0]]];
    for (const [name, q] of ends) { const p = spot(app.now.plane.sprung.localToWorld(new V(...q))); must(`the ${name} is cut off ${Math.round(p.x)} ${Math.round(p.y)}`, p.x >= 0 && p.x <= wide && p.y >= 0 && p.y <= high); }
    // Each small thing on the apron answers a touch and is no stack's or handle's neighbour.
    for (const thing of app.now.things) {
      if (!thing.on) continue;
      const middle = () => thing.move.position.clone().add(new V(0, (thing.lift || 0) * thing.k, 0)), p = spot(middle());
      must(`the ${thing.name} is off the screen ${Math.round(p.x)} ${Math.round(p.y)}`, p.x > 0 && p.x < wide && p.y > 0 && p.y < high - 12);
      for (const q of [...at, knob]) must(`the ${thing.name} is too near something he needs`, Math.hypot(p.x - q.x, p.y - q.y) >= 56);
      await tap(middle); await run(0.4); must(`a touch on the ${thing.name} did nothing`, thing.t > 0);
    }
    // Each stack sends one in, each of them comes out again by a touch, the handle answers.
    for (const k of kinds) {
      const n = s.st().have[k]; await tap(() => app.now.supply(k)); await s.until(() => !s.st().moving); await run(0.6);
      must(`a touch on the ${k} stack sent nothing in`, s.st().have[k] === n + 1);
      const where = spot(app.now.item(k)); must(`the ${k} in the belly is off the screen`, where.x > 0 && where.y > 0 && where.x < wide && where.y < high);
      await tap(() => app.now.item(k)); await s.until(() => !s.st().moving); await run(0.6);
      must(`a touch on the ${k} in the belly did not take it out`, s.st().have[k] === n);
    }
    await s.load(); const flights = s.st().flights; await s.pull(); await s.until(() => s.st().aloft, 60);
    await run(2.2); const p = app.now.plane.sprung.localToWorld(new V(0, 3, 0)), c = spot(p);
    must(`the plane leaves the screen in its loop ${Math.round(c.x)} ${Math.round(c.y)}`, c.x > 0 && c.y > 0 && c.x < wide && c.y < high);
    await s.until(() => s.st().flights > flights && !s.st().busy && s.st().waiting, 90);
  }
  if (bad.length) log("FAILED", bad.join("; ")); else log("SEEN all whole");
};
