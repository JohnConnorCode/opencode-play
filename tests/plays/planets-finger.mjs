// The finger on the rover and the rocket: a finger anywhere drives the rover and Mars turns under it; the rocket pulled onto a world flies there, let go elsewhere it springs home; and the hand shows how to pull a planet.
import { flyer } from "./planets-first.mjs";

export default async (t) => {
  const { app, stage, run, tap, drag, hold, log, wide, high } = t, s = flyer(t);
  const need = (yes, what) => { if (!yes) throw new Error(what); };
  await run(1); await s.calm(); await run(1);
  const w = app.now.w, spot = (o) => { const [x, y] = stage.spot(o.getWorldPosition(o.position.clone())); return { x, y }; };
  const radius = (b) => b.holder.scale.x * stage.per(b.holder.position);
  const rocket = () => { const [x, y] = stage.spot(s.see().rocket); return { x, y }; };
  // Pulled to empty sky it springs home; just beside a planet (20 points off) as well.
  const home = rocket();
  await drag(home, { x: wide * 0.5, y: high * 0.04 }, 0.6); await run(2);
  need(s.see().mode === "far", "let go in the sky, it flew"); need(Math.hypot(rocket().x - home.x, rocket().y - home.y) < 12, "it did not spring home");
  const off = () => { const p = s.at("mars"), away = radius(w.byId.mars) + 22; return { x: p.x, y: p.y + away }; };
  if (!app.touch.find(off().x, off().y)) { await drag(rocket(), off, 0.6); await run(2); need(s.see().mode === "far", "22 points beside Mars it flew"); }
  // Let go on Mars (on its drawing, or 10 points around it), it flies there.
  await drag(rocket(), () => { const p = s.at("mars"); return { x: p.x + radius(w.byId.mars) + 6, y: p.y }; }, 0.6); await run(0.3);
  await s.until(() => s.see().mode === "near", 5); need(s.see().focus === "mars", "it flew to " + s.see().focus);
  await run(3); await s.calm();
  // At Mars: a finger far from the rover drives it, the rover stays before his eyes, and Mars turns under it.
  const car = w.close.car, seen = () => spot(car.car), front = () => { const c = w.byId.mars.holder.position, p = car.car.getWorldPosition(c.clone()), eye = stage.camera.position; return p.clone().sub(c).normalize().dot(eye.clone().sub(c).normalize()); };
  const clear = { x: 30, y: high * 0.22 };
  for (const [dx, dy] of [[1, 0], [0, -1], [-1, 0]]) {
    const was = car.n.clone(), before = seen(), f = await hold({ x: clear.x + 40, y: clear.y + 40 });
    f.to({ x: clear.x + 40 + dx * 30, y: clear.y + 40 + dy * 30 }); await run(0.3); f.to({ x: clear.x + 40 + dx * 60, y: clear.y + 40 + dy * 60 }); await run(0.2);
    const a = seen(); await run(0.3); const b = seen();
    await run(2.5);
    log("ROVER", dx, dy, was.angleTo(car.n).toFixed(2), front().toFixed(2), Math.round(b.x - a.x), Math.round(b.y - a.y));
    need(was.angleTo(car.n) > 1, "a finger anywhere did not drive the rover: " + was.angleTo(car.n).toFixed(2));
    need(front() > 0.6, "the rover went out of sight: " + front().toFixed(2));
    const lifted = seen(), at = car.n.clone(); await f.off(); await run(1 / 60);
    need(Math.hypot(seen().x - lifted.x, seen().y - lifted.y) < 6, "it jumped when he let go"); await run(2.5);
    const rest = car.n.clone(); await run(1); need(rest.angleTo(car.n) < 0.03, "it does not stop after the finger is gone");
    need(s.see().mode === "near" && s.see().focus === "mars", "driving left Mars");
    void before; void at;
  }
  // A tap still sends it to the spot.
  const c = () => { const [x, y] = stage.spot(w.byId.mars.holder.position); return { x, y }; };
  const goal = { x: c().x + radius(w.byId.mars) * 0.5, y: c().y - radius(w.byId.mars) * 0.3 };
  const was = car.n.clone(); await tap(goal); await run(0.05); need(car.to, "a tap did not send the rover"); await run(5); need(!car.to && was.angleTo(car.n) > 0.1, "it did not get there");
  // The rocket is still only the rocket.
  const n = car.n.clone(), r = rocket(); await drag(r, { x: r.x - 60, y: r.y - 60 }, 0.5); await run(2); need(n.angleTo(car.n) < 0.02, "pulling the rocket drove the rover");
  // A thumb that only lies there does not stop the other finger.
  const thumb = await hold(r, 2); const m = car.n.clone(); await run(0.5);
  const f = await hold({ x: 60, y: high * 0.3 }); f.to({ x: 100, y: high * 0.3 }); await run(0.4); f.to({ x: 150, y: high * 0.3 }); await run(1); await f.off(); await thumb.off(); await run(2);
  need(m.angleTo(car.n) > 0.4, "a resting thumb on the rocket stopped the drive");
  // Back to all of them: the hand shows how to pull a planet onto another, and doing what it shows works.
  await s.sky(); await s.until(() => s.see().mode === "far", 10);
  let pulls = null;
  for (let i = 0; i < 100 && !pulls; i++) { await run(0.1); const g = app.guide.finger; if (g?.pulls && g.down) pulls = { x: g.x, y: g.y }; }
  need(pulls, "no hand shows how to drag a planet");
  need(Math.hypot(pulls.x - s.at("earth").x, pulls.y - s.at("earth").y) < 30, "the hand does not start on the Earth");
  await drag(s.at("earth"), s.at("jupiter"), 0.6); await run(0.3); need(s.see().mode === "compare", "pulling one onto the other did nothing");
  await s.until(() => s.see().mode === "far", 40);
  await run(1); if (s.see().question) { await s.sky(); await run(1.5); }
  await s.go("venus"); await s.back(); let again = false;
  for (let i = 0; i < 40; i++) { await run(0.1); if (app.guide.finger?.pulls) again = true; }
  need(!again, "the hand shows the pull again although he did it");
  // A shaky tap on the rocket (a finger that wanders 10 points) is a tap: the tour.
  await s.calm(); await run(1); if (s.see().question) { await s.sky(); await run(1.5); }
  const k = rocket(), g = await hold(k); g.to({ x: k.x + 8, y: k.y + 6 }); await run(0.1); g.to({ x: k.x - 3, y: k.y + 8 }); await run(0.1); await g.off(); await run(0.3);
  await s.until(() => s.see().mode !== "far", 10);
  log("DONE");
};
