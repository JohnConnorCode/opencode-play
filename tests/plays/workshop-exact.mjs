// He moves exactly what he touches: a drag from every point of the robot, of his plate and of the room, as a vehicle and as a robot (WHO, FORM=0|1). Prints EXACT {…} and one line WRONG … for each fault.
export default async ({ app, stage, run, drag, log, env, wide, high }) => {
  const who = env.WHO || "gus", form = +(env.FORM || 0); for (const n of ["count", "read", "spell"]) app.keep.once("gus:" + n); app.keep.put("gus", "done", 1); app.keep.star("gus", "read"); await app.go("workshop", who === "gus" ? {} : { who }); await run(1.5);
  const g = app.now, { robot, hands, body } = g, spec = robot.spec, yaw = hands.yaw, out = { points: 0, parts: {}, turns: 0, room: 0, wrong: 0 };
  const reset = async () => { for (const h of Object.values(hands.p)) { h.hum?.stop(); Object.assign(h, { held: false, scrub: false, goal: null, snap: null, hum: null, v: 0 }); h.peek.set(0); robot.t[h.name] = form; } hands.was = form; hands.turn(false); hands.spin = 0; hands.to = null; hands.yaw = yaw; hands.still = 0; body.free(); body.stop(); body.look(null); robot.shape(); stage.sway.home(); await run(0.4); };
  const pose = () => { const q = {}; for (const [n, j] of Object.entries(body.j)) q[n] = j.kept ? 1 : 0; return q; };
  const wrong = (at, why) => { out.wrong++; if (out.wrong < 14) log("WRONG", who, form ? "robot" : "vehicle", Math.round(at.x) + "," + Math.round(at.y), why); };
  await reset(); await run(4); /* What the hand shows is over. */ await reset(); const step = Math.round(Math.min(wide, high) / +(env.FINE || 13)), points = [];
  for (let y = Math.round(high * 0.14); y < high * 0.86; y += step) for (let x = step / 2; x < wide; x += step) points.push({ x, y });
  for (const p of points) {
    await reset(); stage.scene.updateMatrixWorld(true);
    const thing = app.touch.find(p.x, p.y), on = hands.under(p.x, p.y).length > 0, part = on && hands.touched(p.x, p.y), does = part && hands.does(part.n); if (thing && !on && !hands.touched(p.x, p.y)) continue; // The lever, the box, the paint.
    const t0 = { ...robot.t }, p0 = pose(), y0 = hands.yaw, far = Math.min(wide, high) * 0.16, way = p.x > wide / 2 ? -far : far; out.points++;
    let most = 0, room = 0; const seen = () => { for (const n of spec.pulls) if (robot.t[n] !== t0[n]) moved.add(n); most = Math.max(most, Math.abs(hands.yaw - y0)); room = Math.max(room, Math.abs(stage.sway.yaw.x)); for (const [n, k] of Object.entries(pose())) if (k && !p0[n]) held.add(n); }, moved = new Set(), held = new Set(); stage.steps.add(seen);
    await drag(p, { x: p.x + way, y: p.y + 3 }, 0.4); stage.steps.delete(seen); const posed = [...held];
    if (on && (!thing || thing.shape?.() === robot.group)) {
      if (room > 0.004) wrong(p, `the room turned with him (${room.toFixed(3)}, on ${part?.n})`);
      if (does.h) { out.parts[does.h.name] = (out.parts[does.h.name] || 0) + 1; if (moved.size > 1 || (moved.size && !moved.has(does.h.name))) wrong(p, `touched ${part.n}, moved ${[...moved]}`); if (most > 0.02) wrong(p, `touched ${part.n}, and all of him turned`); }
      else if (does.g) { out.parts[does.g.limb] = (out.parts[does.g.limb] || 0) + 1; if (moved.size) wrong(p, `posed ${does.g.limb}, but ${[...moved]} folded`); if (most > 0.02) wrong(p, `touched ${part.n}, and all of him turned`); if (!posed.length && does.g.limb !== "head") wrong(p, `touched ${part.n}: ${does.g.limb} did not move`); }
      else { out.turns++; if (most < 0.3) wrong(p, `his body ${part.n} did not turn (${most.toFixed(2)})`); if (moved.size || posed.length) wrong(p, `his body ${part.n}: ${[...moved, ...posed]} moved as well`); }
    } else if (!thing) {
      const q = hands.touched(p.x, p.y); if (q) continue; // Within the margin of a part.
      if (most > 0.02 && room > 0.004) wrong(p, "both he and the room turned"); if (moved.size || posed.length) wrong(p, `beside him, and ${[...moved, ...posed]} moved`); if (most > 0.02) out.turns++; else if (room > 0.004) out.room++; else wrong(p, "nothing moved");
    }
  }
  log("EXACT", who, form, wide + "x" + high, JSON.stringify(out));
};
