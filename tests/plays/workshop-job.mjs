// While a job is going on (JOB=read|count|spell, WHO) he moves exactly what he touches, as before it: a drag from every point where the robot is drawn, then more of them while the game answers him, and the job still ends with its star. Prints JOB {…} and one line WRONG … for each fault.
import { solver } from "./workshop-solve.mjs";
export default async ({ app, stage, run, tap, hold, log, env, wide, high }) => {
  const who = env.WHO || "gus", job = env.JOB || "read"; for (const n of ["count", "read", "spell"]) app.keep.once("gus:" + n); app.keep.put("gus", "done", 1);
  await app.go("workshop", { ...(who === "gus" ? {} : { who }), jobs: [job] }); await run(4);
  const g = app.now, { robot, hands, body, w } = g, play = solver({ app, run, tap, log, who }), out = { points: 0, turned: 0, parts: {}, busy: 0 }, until = async (f, most, what) => { for (let i = 0; i < most * 20 && !f(); i++) await run(0.05); if (!f()) throw new Error("waited in vain: " + what); };
  const wrong = (at, why) => { out.wrong = (out.wrong || 0) + 1; if (out.wrong < 14) log("WRONG", who, job, `${Math.round(at.x)},${Math.round(at.y)}`, why); };
  const mine = (p) => app.touch.find(p.x, p.y)?.shape?.() === robot.group && hands.touched(p.x, p.y), start = () => { g.next().catch?.(() => {}); };
  // One drag from here, and what it moved: the room, all of him, or a part.
  const pull = async (p, part) => {
    const does = part && hands.does(part.n), far = Math.min(wide, high) * 0.16, way = p.x > wide / 2 ? -far : far, eye = stage.sway.yaw.x, yaw = hands.yaw, t0 = { ...robot.t }, due = Object.fromEntries(Object.values(hands.p).map((h) => [h.name, h.goal])), g = does?.g, L = g?.node.slice(-1), o = g && robot.nodes[g.limb === "head" ? "head" : (g.limb.startsWith("arm") ? "hand" : "foot") + L], at = o?.getWorldPosition(robot.group.position.clone()), nod = robot.nodes.head.quaternion.clone();
    const f = await hold(p, 1); for (let i = 1; i <= 12; i++) { f.to({ x: p.x + (way * i) / 12, y: p.y + 2 }); await run(1 / 30); }
    const room = Math.abs(stage.sway.yaw.x - eye), turned = Math.abs(hands.yaw - yaw), moved = Object.keys(t0).filter((n) => Math.abs(robot.t[n] - t0[n]) > 0.004 && due[n] === null); if (room > 0.004) wrong(p, `the room turned with him (${room.toFixed(3)}, on ${part?.n})`);
    const before = o ? o.getWorldPosition(at.clone()).distanceTo(at) : 0; await f.off(); return { does, turned, moved, went: !o ? 0 : g.limb === "head" ? nod.angleTo(robot.nodes.head.quaternion) : before };
  };
  start(); await until(() => w.name === job && w.busy && !w.busy(), 40, "the job begins");
  const step = Math.round(Math.min(wide, high) / +(env.FINE || 13)), points = []; for (let y = Math.round(high * 0.08); y < high * 0.92; y += step) for (let x = step / 2; x < wide; x += step) points.push({ x, y });
  for (const p of points) {
    if (w.busy()) await until(() => w.busy && !w.busy(), 30, "his turn"); stage.scene.updateMatrixWorld(true); const part = mine(p); if (!part) continue; out.points++;
    const r = await pull(p, part), { does } = r;
    if (does.h) { out.parts[does.h.name] = (out.parts[does.h.name] || 0) + 1; if (r.moved.some((n) => n !== does.h.name)) wrong(p, `touched ${part.n}, moved ${r.moved}`); if (r.turned > 0.02) wrong(p, `touched ${part.n}, and all of him turned`); if (!r.moved.length) wrong(p, `touched ${part.n}: nothing moved`); }
    else if (does.g) { out.parts[does.g.limb] = (out.parts[does.g.limb] || 0) + 1; if (r.moved.length) wrong(p, `posed ${does.g.limb}, but ${r.moved} folded`); if (r.turned > 0.02) wrong(p, `touched ${part.n}, and all of him turned`); if (r.went < 0.03) wrong(p, `touched ${part.n}: ${does.g.limb} did not move`); }
    else { out.turned++; if (r.turned < 0.3) wrong(p, `his body ${part.n} did not turn (${r.turned.toFixed(2)})`); if (r.moved.length) wrong(p, `his body ${part.n}: ${r.moved} moved as well`); }
    await run(0.7); for (const h of Object.values(hands.p)) if (robot.t[h.name] !== (h.due || 0) && h.goal === null && does.h) wrong(p, `${h.name} stayed at ${robot.t[h.name].toFixed(2)}`); if (Object.values(body.j).some((j) => j.kept) && !body.load) wrong(p, "a part stayed where he left it");
  }
  // He comes back to how the job wants him.
  hands.swipe(120); await run(5.5); const off = Math.abs(Math.atan2(Math.sin(hands.yaw - hands.way), Math.cos(hands.yaw - hands.way))); if (off > 0.08) wrong({ x: 0, y: 0 }, `he stayed turned away (${off.toFixed(2)})`);
  // The rest of the job, with a drag on him whenever the game is busy with an answer.
  const goal = w.goal; let left = 0, stop = false; const tease = (dt) => { if (stop || !w.busy?.() || w.goal !== goal || (left -= dt) > 0) return; left = 0.9; stop = true; const p = points.find((q, i) => i >= (out.busy * 37) % points.length && mine(q)) || points.find(mine); (p ? pull(p, mine(p)) : Promise.resolve()).then(() => { out.busy++; stop = false; }, (e) => { stop = false; if (!String(e).includes("run")) log("WRONG tease", e.message); }); };
  if (env.TEASE !== "0") stage.steps.add(tease);
  await play.finish(); stage.steps.delete(tease); const stars = app.keep.own(who).stars; if (!stars.includes(job)) wrong({ x: 0, y: 0 }, "no star at the end");
  log("JOB", who, job, `${wide}x${high}`, JSON.stringify(out));
};
