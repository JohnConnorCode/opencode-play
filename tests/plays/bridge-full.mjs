// What a full, a short and a long bridge do, what waits for him, and how it all shows on an upright phone. The gap is set the way a waiting gap is remembered.
// PART=full,long,waits,tries,look,size (all by default). Prints one line per finding, then FULL.
import { solver } from "./bridge-solve.mjs";
export default async (t) => {
  const { app, stage, run, tap, drag, edges, log, wide, high, env } = t, s = solver(t), found = [], lines = [], P = s.P;
  const say = app.sound.say; app.sound.say = (x) => (lines.push(x), say.call(app.sound, x));
  app.keep.once("bridge:watch");
  const come = async () => { app.go("it"); await s.until(() => app.id !== "home" && app.now?.probe); await run(1); await s.ready(); await run(0.8); };
  const go = async (n, level = n > 10 ? 7 : 3) => {
    app.go("home"); await run(0.3); app.keep.setLevel("count", level, true);
    app.keep.put("gus", "waits", { level, q: { do: level === 7 ? "tens" : "bring", n, given: [], signs: [n], item: String(n) }, misses: 0 });
    await come();
  };
  const slot = (len) => P().shelf.find((x) => x.len === len);
  // Lays until it is too long: full takes no more, so the last one has to be longer than what is missing.
  const over = async () => { for (let i = 0; i < 40 && s.end() <= P().q.n; i++) { const left = P().q.n - s.end(), fit = P().shelf.filter((x) => x.has).map((x) => x.len), big = Math.max(...fit); await lay(big > left ? big : fit.filter((x) => x < left).sort((a, b) => b - a)[0] ?? big, 0.7); } };
  const lay = async (len, after = 0.8) => { await tap(slot(len)); await run(after); };
  const check = (ok, what) => { if (!ok) found.push(what); };
  const parts = new Set((env.PART || "full,long,waits,tries,look,size").split(","));

  if (parts.has("full")) {
    // Short: the truck stays where it is, and it does not want to go.
    await go(8); await lay(5); lines.length = 0; await run(6);
    check(!P().ready && P().phase === "build" && Math.abs(P().truck.x - P().truck.wait) < 0.05 && !lines.includes("Push Gus!"), "a short bridge and he wants to go");
    // Full: at once he says so and rolls to the edge; the hand shows where to push, and a touch gives him ten seconds more; then he goes by himself.
    lines.length = 0; await lay(3, 1.3);
    check(P().ready && lines.includes("Push Gus!"), `full, and not said at once: ${lines}`);
    check(P().truck.x > P().truck.wait + 0.3, `full, and he has not rolled to the edge: ${P().truck.x.toFixed(2)}`);
    await run(1.5); await tap({ x: wide - 8, y: 100 }); let shown = false; for (let i = 0; i < 92; i++) { await run(0.1); shown ||= !!app.guide.finger; }
    check(P().phase === "build", "he went less than ten seconds after a touch");
    check(shown, "full, and nobody shows where to push");
    const q = P().q; await run(1.5);
    check(P().phase !== "build", "full and left alone, he does not go");
    await s.until(() => P().q !== q); await s.ready();
    // Taken off again, he rolls back.
    await go(8); await lay(5); await lay(3, 1.3); await tap(() => { const b = P().laid.at(-1); return [b.x, b.y, 0.6]; }); await run(2);
    check(!P().ready && Math.abs(P().truck.x - P().truck.wait) < 0.05 && P().phase === "build", "a beam taken off and he still wants to go");
  }
  if (parts.has("long")) {
    // Too long: nothing of the truck; the last beam wears the ring and wobbles, and one touch on it brings it home.
    for (const [n, then] of [[8, [5, 5]], [28, [10, 10, 10]]]) {
      await go(n); lines.length = 0;
      for (const l of then.slice(0, -1)) await lay(l);
      const before = P().shelf.length, unit = P().unit;
      await lay(then.at(-1), 0.9);
      check(P().ring?.at?.len === then.at(-1), `gap ${n}: no ring on the beam that is too much`);
      if (n > 10 && wide < high) check(P().peeking && P().unit > unit * 1.6, `gap ${n}: the camera does not go near the end (${unit.toFixed(0)} to ${P().unit.toFixed(0)})`);
      const where = []; for (let i = 0; i < 40; i++) { await run(0.06); where.push(P().laid.at(-1).a); }
      check(Math.max(...where) - Math.min(...where) > 0.015, `gap ${n}: the beam that is too much does not wobble`);
      await run(1.5);
      check(!P().peeking && Math.abs(P().unit - unit) < unit * 0.3, `gap ${n}: the camera does not come back`);
      check(!P().ready && P().phase === "build" && !lines.includes("Push Gus!"), `gap ${n}: too long and he wants to go`);
      const count = P().laid.length; await tap(() => { const b = P().ring.at; return [b.x, b.y, 0.6]; }); await run(0.8);
      check(P().laid.length === count - 1 && !P().ring && P().shelf.length === before, `gap ${n}: a touch on the ringed beam did not bring it home`);
    }
  }
  if (parts.has("waits")) {
    // He leaves and comes back: the same gap with the same number.
    app.go("home"); await run(0.3); app.keep.setLevel("count", 3, true); app.keep.put("gus", "waits", null); await come();
    const q = JSON.stringify(P().q);
    for (let i = 0; i < 3; i++) { app.go("home"); await run(0.3); await come(); check(JSON.stringify(P().q) === q, `another gap waits for him: ${q} then ${JSON.stringify(P().q)}`); }
    // The one cube's empty place calls it home.
    await lay(1); check(!slot(1).has, "a second cube");
    await tap(slot(1)); await run(0.8);
    check(slot(1).has && !P().laid.length, "the empty place of the cube does not call it home");
  }
  if (parts.has("tries")) {
    // Two misses on one number, too short or too long, with a visit home between: the third go brings no part of the star.
    for (const [kind, len] of [["short", 2], ["long", 5]]) {
      await go(4);
      for (let i = 0; i < 2; i++) {
        if (!P().laid.length) { if (kind === "long") await lay(3); await lay(len); }
        await s.push(); await s.until(() => P().phase === "help"); await s.ready();
        app.go("home"); await run(0.3); await come();
        check(P().q.n === 4 && P().misses === i + 1, `${kind}: after ${i + 1} misses and a visit home he has ${P().misses}, gap ${P().q.n}`);
      }
      const had = P().goal.n, q = P().q; await s.build(); await s.push(); await s.until(() => P().q !== q); await s.ready();
      check(P().goal.n === had, `${kind}: two misses and still a part of the star (${had} to ${P().goal.n})`);
    }
    // And the other way round: right at once brings one.
    await go(4); const had = P().goal.n, q = P().q; await s.build(); await s.push(); await s.until(() => P().q !== q); await s.ready();
    check(P().goal.n === had + 1, "right at once and no part of the star");
  }
  if (parts.has("look") && wide < high && wide < 500) {
    // The upright phone: the rack has the lower third, the truck is big, dots can be counted up to ten.
    for (const n of [2, 3, 5, 8, 10, 11, 15, 22, 28]) {
      await go(n);
      const p = P(), b = edges(p.car), V = p.car.position.constructor, unit = stage.spot(new V(n / 2 + 1, -0.65, 0.65))[0] - stage.spot(new V(n / 2, -0.65, 0.65))[0];
      const long = b.right - b.left, top = Math.min(...p.shelf.map((x) => x.y - x.h / 2)), least = n <= 10 ? 90 : 64;
      check(long >= least, `gap ${n}: the truck only ${Math.round(long)} long`);
      check(b.left > -3 && b.right < wide + 3, `gap ${n}: the truck cut off`);
      if (n <= 10) check(unit >= 22, `gap ${n}: the dots only ${unit.toFixed(1)} apart`);
      if (high >= 600) check(top >= (2 * high) / 3 - 1, `gap ${n}: the rack begins at ${Math.round(top)} of ${high}`);
      for (const x of p.shelf) check(x.h >= 44 && x.one >= 30, `gap ${n}: a beam too small`);
      for (const x of [0.4, n - 0.4]) { const [px] = stage.spot(new V(x, -0.65, 0.65)); check(px > 0 && px < wide, `gap ${n}: the gap is cut off at ${Math.round(px)}`); }
    }
  }
  if (parts.has("size")) {
    // What the place costs, Gus apart: every canyon, the longest gap with its bridge lying, and a ringed beam.
    let most = 0, calls = 0;
    for (let k = 0; k < 4; k++) for (const n of [28, 8]) {
      app.keep.put("gus", "gorge", k); await go(n); await over(); await run(3);
      const car = P().car; let triangles = 0, draws = 0;
      stage.scene.traverseVisible((m) => { if (!m.isMesh || m.count === 0) return; let p = m; while (p && p !== car) p = p.parent; if (p) return; const g = m.geometry; draws++; triangles += ((g.index?.count ?? g.attributes.position.count) / 3) * (m.isInstancedMesh ? m.count : 1); });
      most = Math.max(most, triangles); calls = Math.max(calls, draws);
    }
    log("SIZE", most, "triangles", calls, "draws");
    check(most <= 300000, `${most} triangles`); check(calls <= 60, `${calls} draws`);
  }
  for (const f of [...new Set(found)]) log("FULL", f); log("FULL", found.length ? "" : "all as it should be");
};
