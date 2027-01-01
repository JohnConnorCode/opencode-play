// The marble run on one screen size: the ball, the pipes with their letters and the star are whole, big and apart; nothing is in the lowest points; on the ride the ball stays in view.
import { solver } from "./marbles-first.mjs";
export default async (p) => {
  const { app, stage, run, edges, log, wide, high, env } = p, s = solver(p), w = () => app.now.w, found = new Set();
  if (!s.asked() || !w().pipes.length) throw new Error("opened before the first marble could be played");
  await app.now.all;
  const names = new Set();
  stage.place.group.traverse((o) => { for (const t of o.geometry?.things || []) names.add(t.name); });
  for (const name of ["Fence", "Stage", "Flower", "Tree", "Windmill", "Mountain"]) if (!names.has(name)) throw new Error("missing " + name);
  app.keep.data.seen["gus:marbles"] = 1; if (env.N) app.keep.put("gus", "marbles", +env.N); if (env.LEVEL) app.keep.setLevel("sound", +env.LEVEL, true); const old = app.now; app.go("it"); while (!app.now?.w || app.now === old) await run(0.05); await run(0.5);
  const whole = (name, b, low = 2) => { if (b.left < 2 || b.top < 2 || b.right > wide - 2 || b.bottom > high - low) found.add(`${name} cut off (${Math.round(b.left)} ${Math.round(b.top)} ${Math.round(wide - b.right)} ${Math.round(high - b.bottom)})`); return b; };
  const over = (a, b, by = 3) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > by && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > by;
  const small = { plate: 999, ball: 999 };
  for (let k = 0; k < 3; k++) {
    await s.until(s.asked); await s.look(); await run(2.4); // The thing has done its little act and is at rest.
    const ball = whole("the ball", edges(w().ball().m.group), 24), thing = edges(w().ball().thing.mesh);
    small.ball = Math.min(small.ball, Math.round(ball.right - ball.left));
    // He names what is in the ball, so it fills it.
    if (Math.max(thing.right - thing.left, thing.bottom - thing.top) < 0.75 * (ball.right - ball.left)) found.add(`the ${w().q.word} fills only ${((thing.right - thing.left) / (ball.right - ball.left)).toFixed(2)} of the ball`);
    const plates = w().pipes.map((x, i) => whole("plate " + w().q.letters[i], edges(x.board)));
    plates.forEach((b, i) => { small.plate = Math.min(small.plate, Math.round(b.right - b.left)); if (over(b, ball)) found.add("the ball covers the plate " + w().q.letters[i]); plates.forEach((c, j) => j > i && over(b, c) && found.add("plates overlap")); });
    const g = w().goal.group.scale.x * 0.6, mid = w().goal.where(), c = stage.spot(mid), rim = stage.spot(mid.clone().setX(mid.x + g)), half = Math.abs(rim[0] - c[0]), star = whole("the star", { left: c[0] - half, right: c[0] + half, top: c[1] - half, bottom: c[1] + half });
    if (half < 12) found.add("the star only " + Math.round(half));
    for (const b of [...plates, ball]) if (over(b, star)) found.add("the star is covered");
    await s.choose({ pull: k === 1 });
    for (let t = 0; t < 30 && w().phase() !== "gone"; t++) await run(0.1);
    // While the camera goes with it, the ball is on the screen all the way.
    const r = w().rides.at(-1);
    while (w().rides.includes(r)) { await run(0.25); const [x, y] = stage.spot(r.b.m.body.getWorldPosition(w().pipes[0].group.position.clone())); if (r.t > 0.6 && (x < 0 || y < 0 || x > wide || y > high)) found.add(`the ball is off the screen at ${r.t.toFixed(1)} s (${Math.round(x)} ${Math.round(y)})`); }
  }
  if (small.plate < (wide < 360 || high < 360 ? 58 : 68)) found.add("plates only " + small.plate);
  if (small.ball < (Math.min(wide, high) < 360 ? 100 : 120)) found.add("the ball only " + small.ball);
  log(found.size ? "SEEN " + [...found].join("; ") : "SEEN all whole", JSON.stringify(small));
};
