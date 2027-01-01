// A drag from every point of the vehicle, on a grid: does it pull a part? For one robot (WHO). Prints GRID {…}.
import { Raycaster, Vector2 } from "../../next/engine/three.js";
export default async ({ app, stage, run, drag, log, env, wide, high }) => {
  const who = env.WHO || "gus"; for (const n of ["count", "read", "spell"]) app.keep.once("gus:" + n); app.keep.put("gus", "done", 1); app.keep.star("gus", "read"); await app.go("workshop", who === "gus" ? {} : { who }); await run(1.5);
  const g = app.now, { robot, hands, body } = g, ray = new Raycaster(), yaw = hands.yaw, step = Math.round(wide / 16), out = { on: 0, pull: 0, turn: 0, nothing: 0 };
  const on = (x, y) => { stage.scene.updateMatrixWorld(true); ray.setFromCamera(new Vector2((x / wide) * 2 - 1, 1 - (y / high) * 2), stage.camera); return ray.intersectObject(robot.group, true).some((hit) => { for (let o = hit.object; o; o = o.parent) if (!o.visible) return false; return true; }); }; // Only what is drawn: a hidden part is found by the ray as well.
  const reset = async () => { for (const h of Object.values(hands.p)) { h.hum?.stop(); Object.assign(h, { held: false, scrub: false, goal: null, snap: null, hum: null, v: 0 }); robot.t[h.name] = 0; } hands.was = 0; hands.spin = 0; hands.to = null; hands.yaw = yaw; hands.still = 0; body.stop(); body.look(null); robot.shape(); await run(0.1); };
  await reset(); await run(4); await reset(); await run(1); /* What the hand shows is over, and his arm has come to rest. */ const points = []; for (let y = Math.round(high * 0.2); y < high * 0.8; y += step) for (let x = step; x < wide; x += step) if (on(x, y)) points.push({ x, y });
  for (const p of points) {
    await reset(); await run(0.2); for (let i = 0; i < 30 && Object.values(stage.eye).some((e) => Math.abs((e.x ?? 0) - (e.to ?? 0)) > 0.02); i++) await run(0.1); /* The picture has come back to where the points were taken. */ let most = 0; const seen = stage.steps, watch = () => (most = Math.max(most, ...robot.spec.pulls.map((n) => robot.t[n]))); seen.add(watch);
    await drag(p, { x: p.x, y: p.y + Math.round(high * 0.11) }, 0.5); await run(0.3); seen.delete(watch); out.on++;
    if (most > 0.05) out.pull++; else if (Math.abs(hands.yaw - yaw) > 0.05) out.turn++; else out.nothing++;
  }
  log("GRID", who, wide + "x" + high, JSON.stringify(out));
};
