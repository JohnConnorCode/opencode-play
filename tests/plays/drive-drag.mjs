/* He drives by pulling, with his finger anywhere: eight ways go the right way on the screen at once, the same every time, also with a trembling, slow or short pull and with a second finger on the glass; lifting neither turns it nor makes it jump.
   He is never outside the field and never stands for a second while he pulls, from all over the field and beside every solid thing. PLACE=beach|ice|jungle|moon. Prints DRAG {…}.
   FETCH=1: the word game from the first word to the star with pulls only; TAPS=1: with taps only. Prints DRAG {…}. */
export default async ({ app, stage, run, hold, tap, env, log, wide: W, high: H }) => {
  const { Way } = await import("../../next/engine/drive.js"), bad = [], out = { bad }, place = env.PLACE || "beach";
  app.keep.put("gus", "done", 1); app.keep.once("gus:fetch");
  await app.go("drive", { place }); const g = app.now, d = g.d, w = () => g.drive.way, he = () => g.robot.group.position, turned = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const at = () => { const [x, y] = stage.spot(he()); return { x, y }; };
  /** A pull from a point, this way on the screen, so long, in so many seconds; the finger stays on the glass. */
  const pull = async (from, [dx, dy], long = 90, seconds = 0.15, shake = 0, finger = 1) => { const f = await hold(from, finger), k = Math.max(2, Math.round(seconds * 60)); for (let i = 1; i <= k; i++) { const s = shake * (i % 2 ? 1 : -1); f.to({ x: from.x + (dx * long * i) / k - dy * s, y: from.y + (dy * long * i) / k + dx * s }); await run(1 / 60); } return f; };
  if (env.FETCH || env.TAPS) {
    const tries = [], tried = app.keep.tried; app.keep.tried = (t) => (tries.push(t), tried(t)); const before = app.keep.stars("gus");
    const until = async (f, most = 30) => { for (let i = 0; i < most * 10; i++) { if (f()) return true; await run(0.1); } return false; };
    let finger = null, here = null; const up = async () => { if (finger) await finger.off(); finger = null; };
    for (let n = 0; n < 3 && !bad.length; n++) {
      if (!(await until(() => d.board?.text && !d.busy() && d.things.some((t) => !t.gone && !t.on && t.word === d.q.right)))) { bad.push(`no word ${n + 1}`); break; }
      await run(0.6); const t = d.things.find((x) => !x.gone && !x.on && x.word === d.q.right), many = () => t.on;
      if (env.TAPS) { await tap(t.thing.group.getWorldPosition(he().clone()).add({ x: 0, y: 0.4, z: 0 })); if (!(await until(many, 20))) bad.push(`a tap does not fetch the ${t.word}`); continue; }
      for (let i = 0; i < 250 && !many(); i++) {
        const a = at(), [x, y] = stage.spot(t.at.clone().setY(he().y)), l = Math.hypot(x - a.x, y - a.y) || 1;
        if (!finger) { here = { x: W * 0.5, y: H * 0.7 }; finger = await hold(here); }
        here = { x: here.x + ((x - a.x) / l) * 6, y: here.y + ((y - a.y) / l) * 6 }; if (here.x < 20 || here.x > W - 20 || here.y < 100 || here.y > H - 20) { await up(); continue; }
        finger.to(here); await run(0.1); if (d.busy() && !many()) { await up(); await until(() => !d.busy(), 20); }
      }
      await up(); if (!many()) bad.push(`pulling does not fetch the ${t.word}: at ${w().x.toFixed(1)},${w().z.toFixed(1)}, it is at ${t.at.x.toFixed(1)},${t.at.z.toFixed(1)}`);
    }
    if (!(await until(() => app.keep.stars("gus") === before + 1, 30))) bad.push("no star");
    out.tries = tries.length; return log("DRAG", JSON.stringify(out));
  }
  d.hush = true; /* Driving about: no word comes. */ await run(1.5);
  const EIGHT = Array.from({ length: 8 }, (_, i) => [Math.round(Math.cos((i * Math.PI) / 4) * 1000) / 1000, Math.round(Math.sin((i * Math.PI) / 4) * 1000) / 1000]);
  /** From the middle, facing him: pull, and after a quarter of a second see which way it went on the screen. */
  const go = async (dir, { from = { x: W * 0.5, y: H * 0.72 }, long = 90, seconds = 0.15, shake = 0, second = false, watch = 0.25 } = {}) => {
    g.drive.put(0, 1, 0); app.touch.last = stage.time; await run(0.4); const a = at(), start = he().clone(), palm = second ? await hold({ x: W * 0.12, y: H * 0.9 }, 2) : null;
    const f = await pull(from, dir, long, seconds, shake, 1); if (palm) palm.to({ x: W * 0.1, y: H * 0.88 }); await run(Math.max(0, watch - seconds));
    const b = stage.spot(he()), c = stage.spot(start), x = b[0] - c[0], y = b[1] - c[1], way = [w().x, w().z]; await f.off(); if (palm) await palm.off(); await run(1);
    return { x, y, went: Math.hypot(x, y), off: Math.abs(turned(Math.atan2(y, x) - Math.atan2(dir[1], dir[0]))), way, a };
  };
  out.off = 0;
  for (const [i, dir] of EIGHT.entries()) { const r = await go(dir); out.off = Math.max(out.off, +r.off.toFixed(2)); if (r.went < 4 || r.off > 0.6) bad.push(`way ${i}: after a quarter second it went ${Math.round(r.went)} points, ${r.off.toFixed(2)} rad off`); }
  for (const [name, how] of [["trembling", { shake: 6, seconds: 0.5, watch: 0.7 }], ["slow", { long: 60, seconds: 1.5, watch: 1.6 }], ["short", { long: 24, seconds: 0.08, watch: 0.3 }], ["with a second finger", { second: true }], ["from the top", { from: { x: W * 0.3, y: H * 0.3 } }]])
    for (const dir of [EIGHT[0], EIGHT[2], EIGHT[5]]) { const r = await go(dir, how); if (r.went < 3 || r.off > 0.6) bad.push(`${name} ${dir}: ${Math.round(r.went)} points, ${r.off.toFixed(2)} off`); }
  const ten = []; for (let i = 0; i < 10; i++) ten.push((await go(EIGHT[7], { watch: 0.6 })).way); out.same = +Math.max(...ten.map(([x, z]) => Math.hypot(x - ten[0][0], z - ten[0][1]))).toFixed(2); if (out.same > 0.35) bad.push(`ten times the same pull ends ${out.same} apart`);
  // A pull that begins ON the truck drives it just like one that begins beside it; a tap on it still unfolds him.
  for (const dir of [EIGHT[0], EIGHT[2], EIGHT[5]]) { g.drive.put(0, 1, 0); app.touch.last = stage.time; await run(0.4); const [x, y] = stage.spot(he().clone().setY(he().y + 1)), r = await go(dir, { from: { x, y } }); if (r.went < 4 || r.off > 0.6 || g.robot.whole) bad.push(`from on the truck ${dir}: ${Math.round(r.went)} points, ${r.off.toFixed(2)} off, whole ${g.robot.whole}`); }
  // Lifting: it rolls on the way it went and comes to rest, with no jump.
  g.drive.put(0, 1, 0); await run(0.3); { const f = await pull({ x: W * 0.4, y: H * 0.7 }, [1, 0]); await run(0.7); const before = w().yaw; await f.off(); let last = [w().x, w().z], jump = 0, sent = 0; for (let i = 0; i < 180; i++) { await run(1 / 60); if (w().goal) { sent = 1; break; } /* It may then roll off a hole or heap by itself. */ jump = Math.max(jump, Math.hypot(w().x - last[0], w().z - last[1])); last = [w().x, w().z]; } out.lift = sent ? 0 : +Math.abs(turned(w().yaw - before)).toFixed(2); out.jump = +jump.toFixed(2); out.after = `${g.drive.way.v.toFixed(2)} ${!!w().hand} ${!!w().goal} at ${w().x.toFixed(1)},${w().z.toFixed(1)}`; if (jump > 0.15 || (!sent && (out.lift > 0.15 || g.drive.going))) bad.push(`lifting: turns ${out.lift}, jumps ${out.jump}, still going ${g.drive.going}`); }
  // All over the field and beside every solid thing (the driving alone, with this place's things): pulled any way, never out, never standing for a second.
  const solid = d.place.solid || [], size = d.place.floor.size, starts = [];
  for (let r = 0; r <= size; r += size / 3) for (let a = 0; a < (r ? 12 : 1); a++) starts.push([Math.cos(a * 0.524) * r, Math.sin(a * 0.524) * r]);
  for (const s of solid) for (let a = 0; a < 8; a++) { const x = s.x + Math.cos(a * 0.785) * (s.r + 0.9), z = s.z + Math.sin(a * 0.785) * (s.r + 0.9); if (Math.hypot(x, z) < size) starts.push([x, z]); }
  let stuck = 0, far = 0, n = 0;
  for (const [x, z] of starts) for (let a = 0; a < 16; a++) {
    const way = new Way({ x, z, yaw: a * 2.3, size, grip: d.place.floor.grip ?? 1 }); way.solid = solid; way.pull(Math.cos(a * 0.393), Math.sin(a * 0.393), 1); let still = 0, from = [x, z];
    for (let i = 1; i <= 240; i++) { way.step(1 / 60); far = Math.max(far, Math.hypot(way.x, way.z)); if (i % 30 === 0) { still = Math.hypot(way.x - from[0], way.z - from[1]) < 0.3 ? still + 0.5 : 0; if (still > stuck) { stuck = still; out.where = `from ${x.toFixed(1)},${z.toFixed(1)} way ${a}: at ${way.x.toFixed(1)},${way.z.toFixed(1)}`; } from = [way.x, way.z]; } }
    n++;
  }
  Object.assign(out, { pulls: n, stuck, far: +far.toFixed(2) }); if (stuck > 1 || far > size + 0.6) bad.push(`stuck ${stuck} s, out to ${far}`);
  g.drive.put(0, 1, 0); await run(1); await tap(he().clone().setY(he().y + 1)); await run(4); if (g.robot.whole !== 1) bad.push(`a tap on the truck does not unfold him: ${g.robot.whole}`);
  log("DRAG", JSON.stringify(out));
};
