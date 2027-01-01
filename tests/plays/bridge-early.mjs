// The example, and a child who does not wait for it. A touch that is not on a block: toys answer and the app goes on showing. Then twenty storms of early touches,
// one seed each: afterwards every beam is on the bridge or in the rack, each place in the rack is filled, and he can finish. SEEDS=20; prints one line per finding, then EARLY.
import { solver } from "./bridge-solve.mjs";
export default async (t) => {
  const { app, stage, run, tap, drag, hold, log, wide, high, env } = t, s = solver(t), found = [], lines = [], P = s.P;
  const say = app.sound.say; app.sound.say = (x) => (lines.push(x), say.call(app.sound, x));
  const check = (ok, what) => { if (!ok) found.push(what); };
  const first = async () => {
    app.go("home"); await run(0.2); delete app.keep.data.seen["bridge:watch"]; app.keep.put("gus", "waits", null); app.keep.setLevel("count", 1, true);
    lines.length = 0; app.go("it"); await s.until(() => app.id !== "home" && app.now?.probe);
  };

  // Sky, river, the truck itself: the example goes on and shows the push.
  await first();
  let ringed = false, asked = false;
  for (let i = 0; i < 60 && P().q.item === "2" && P().phase === "build"; i++) {
    if (i % 4 === 0) await tap({ x: wide - 6, y: high * 0.12 });
    if (i % 4 === 1) await tap({ x: wide * 0.5, y: P().view.top - 30 });
    if (i % 4 === 2 && P().truck.speed === 0) await tap(() => P().truck.at);
    for (let k = 0; k < 8; k++) { await run(0.05); ringed ||= !!P().ring?.press; asked ||= lines.includes("Push Gus!") && !!P().ready; }
  }
  check(asked, "the example does not show that a full bridge makes him want to go");
  check(ringed, "the example does not show where to push");
  await s.until(() => P().q.item !== "2" || P().phase !== "build", 30); await s.ready(); await run(3);
  check(lines.includes("Now you!"), `touches beside the blocks broke the example off: ${lines}`);

  // A tap on a crate only makes it hop: nothing of his lands, and the example runs to its end.
  await first(); await run(0.8); await tap(P().shelf.find((x) => x.len === 2)); await run(1.5);
  check(P().watch && P().laid.every((b) => b.len === 1), `a crate moved during the example: ${P().laid.map((b) => b.len)}`);
  await run(12); check(lines.includes("Now you!"), `a crate tapped and the example broke off: ${lines}`);

  // Twenty storms.
  for (let seed = 1; seed <= +(env.SEEDS || 20); seed++) {
    let r = seed * 7919; const rnd = () => (r = (r * 48271) % 2147483647) / 2147483647, pick = (l) => l[Math.floor(rnd() * l.length)];
    await first();
    await run(rnd() * 4.5);
    const point = () => {
      const p = P(), k = rnd();
      if (k < 0.55 && p.shelf.length) { const b = pick(p.shelf); return { x: Math.max(2, Math.min(wide - 2, b.x + (rnd() - 0.5) * b.w)), y: b.y }; }
      if (k < 0.75 && p.laid.length) { const b = pick(p.laid), [x, y] = stage.spot(new p.car.position.constructor(b.x, b.y, 0.6)); if (x > 2 && y > 2 && x < wide - 2 && y < high - 2) return { x, y }; }
      return { x: 2 + rnd() * (wide - 4), y: 2 + rnd() * (high - 4) };
    };
    for (let i = 0; i < 26; i++) {
      const k = rnd();
      if (k < 0.55) await tap(point());
      else if (k < 0.8) await drag(point(), point(), 0.1 + rnd() * 0.5);
      else if (k < 0.9) { const a = await hold(point(), 1), b = await hold(point(), 2); await run(rnd() * 0.3); a.to(point()); b.to(point()); await run(0.05); await a.off(); await b.off(); }
      else { const f = await hold(point()); f.to(point()); await run(0.1); await f.off("pointercancel"); }
      await run(rnd() * 0.3);
    }
    await run(9);
    await s.until(() => P().phase === "build" && !P().watch && P().truck.speed === 0, 60); await run(2);
    const p = P(), lost = p.moving.filter((b) => b.state !== "shelf" && b.state !== "laid").map((b) => b.state), empty = p.shelf.filter((x) => !x.has).map((x) => x.len);
    check(!lost.length, `seed ${seed}: beams neither in the rack nor on the bridge: ${lost}`);
    check(!empty.length, `seed ${seed}: places in the rack stay empty: ${empty} (bridge ${p.laid.map((b) => b.len)}, gap ${p.q.n})`);
    check(p.moving.length === p.shelf.length + p.laid.length, `seed ${seed}: ${p.moving.length} beams, ${p.shelf.length} places and ${p.laid.length} laid`);
    await s.build(); const q = P().q; if (P().phase === "build") await s.push(); await s.until(() => P().q !== q, 60);
  }
  for (const f of [...new Set(found)]) log("EARLY", f); log("EARLY", found.length ? "" : "nothing lost");
};
