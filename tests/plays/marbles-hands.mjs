// What he touches in the marble run: a toy behind a letter tower gives way to the tower only where the tower is drawn; the wheels turn with his finger; the hand carries the ball. Prints HANDS {…}.
import { solver } from "./marbles-first.mjs";
export default async (p) => {
  const { app, stage, run, tap, drag, hold, log, wide, high } = p, s = solver(p), w = () => app.now.w, out = {};
  app.keep.put("gus", "marbles", 6); app.go("it"); await run(0.1); await s.until(() => app.now?.w && s.asked());
  // The very first ball: the hand carries it, and he does what it shows.
  await s.until(() => app.guide.finger?.down, 12);
  const hand = app.guide.finger, from = { x: hand.x, y: hand.y }, ball = stage.spot(s.ball()); let to = from;
  while (app.guide.finger?.down) { to = { x: app.guide.finger.x, y: app.guide.finger.y }; await run(0.05); }
  out.hand = { pulls: hand.pulls, onBall: Math.hypot(from.x - ball[0], from.y - ball[1]) < 40 };
  await run(0.2); await drag(from, to, 0.5); await s.until(() => w().phase() === "gone", 8); out.hand.in = true;
  await s.until(s.asked, 30); await s.look(); await run(3);
  // A toy that stands behind a tower: beside what is drawn of the tower he sees the toy, and a touch there is the toy's, not an answer.
  const towers = w().pipes, drawn = (t, x, y) => app.touch.meets(t.group, x, y) !== null;
  const clear = (t, x, y) => !drawn(t, x, y) && app.touch.rings(t.group, x, y, 28) === null && !Array.from({ length: 16 }, (_, k) => (k * Math.PI) / 8).some((k) => [6, 11].some((r) => drawn(t, x + r * Math.cos(k), y + r * Math.sin(k))));
  // Check the ten-point touch margin on the phone and the interior of the box on a larger screen.
  const margin = Number(p.env.MARGIN || 0);
  let seen = null, hitToy = false;
  for (const toy of [...app.touch.things].filter((t) => t.ring && t.reach)) {
    const [cx, cy] = stage.spot(toy.at()), r = toy.reach();
    for (let y = cy - r; y <= cy + r; y += 3) for (let x = cx - r; x <= cx + r; x += 3) {
      if (seen || x < 2 || y < 2 || x > wide - 2 || y > high - 2 || Math.hypot(x - cx, y - cy) > r - 2) continue;
      const tower = towers.find((t) => { const [a, b] = stage.spot(t.mid()), [hx, hy] = t.box(); return Math.abs(x - a) < hx + margin && Math.abs(y - b) < hy + margin; });
      if (tower && clear(tower, x, y)) { seen = { x, y }; hitToy = app.touch.find(x, y) === toy; }
    }
  }
  if (seen) { await tap(seen); await run(0.1); out.toy = { found: true, hitToy, answered: w().busy() || !w().ball() || !!w().ball().it.slot }; } else out.toy = { found: false };
  await run(3); await s.until(s.asked, 30);
  // Each wheel a quarter turn: it follows, rolls on, and nothing is answered for him.
  out.wheels = [];
  for (const wheel of [...app.touch.things].filter((t) => t.angle)) {
    const [cx, cy] = stage.spot(wheel.at()), r = Math.min(16, wheel.reach() * 0.7);
    if (cx < r + 2 || cy < r + 2 || cx > wide - r - 2 || cy > high - r - 2) continue; // A wheel half off the screen is not tried.
    const start = [0, 1, 2, 3].map((k) => (k * Math.PI) / 2).find((a) => app.touch.find(cx + r * Math.cos(a), cy - r * Math.sin(a)) === wheel);
    if (start === undefined) continue;
    const point = (a) => ({ x: cx + r * Math.cos(a), y: cy - r * Math.sin(a) }), f = await hold(point(start));
    for (let i = 1; i <= 6; i++) { f.to(point(start + (i / 6) * (Math.PI / 2))); await run(0.02); }
    const a0 = wheel.angle(); for (let i = 7; i <= 12; i++) { f.to(point(start + (i / 12) * Math.PI)); await run(0.02); }
    const a1 = wheel.angle(); await f.off(); await run(0.2);
    out.wheels.push([+(a1 - a0).toFixed(2), +(wheel.angle() - a1).toFixed(2)]); await run(3);
  }
  out.busy = w().busy();
  log("HANDS", JSON.stringify(out));
};
