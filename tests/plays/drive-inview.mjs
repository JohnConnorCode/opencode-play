/* He never leaves the picture: pulled left, right, up, down for five seconds each, in circles and in fifty wobbly pulls, tapped to the corners; and after a turn of the phone he is brought back.
   PLACE=beach|ice|jungle|moon LEVEL=1|6 (a word up), FREE=1 without the board. Prints VIEW {…}: low is the least room round the truck's middle, in points. */
export default async ({ app, stage, run, hold, tap, env, log, wide: W, high: H }) => {
  const bad = [], out = { bad, low: 999 }, place = env.PLACE || "beach";
  app.keep.put("gus", "done", 1); app.keep.once("gus:fetch"); app.keep.setLevel("read", +(env.LEVEL || 1), true);
  await app.go("drive", { place }); const g = app.now, d = g.d, he = () => g.robot.group.position; if (env.FREE) d.hush = true; await run(5);
  let seed = 7; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
  const see = (what) => { if (app.now !== g) return; const [x, y] = stage.spot(he()), top = d.board && !d.board.gone ? d.board.high : 0, room = Math.round(Math.min(x, W - x, y - top, H - y)); if (room < out.low) { out.low = room; out.where = `${what}: ${Math.round(x)},${Math.round(y)} top ${Math.round(top)} world ${he().x.toFixed(1)},${he().z.toFixed(1)}`; } };
  const move = async (f, to, seconds, what) => { for (let i = 0; i < seconds * 10 && app.now === g; i++) { if (to) f.to(to(i)); await run(0.1); see(what); } };
  const from = { x: W * 0.5, y: H * 0.7 }, FOUR = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
  for (const [name, [dx, dy]] of Object.entries(FOUR)) { if (app.now !== g) break; const f = await hold(from); await move(f, (i) => ({ x: from.x + dx * Math.min(100, (i + 1) * 30), y: from.y + dy * Math.min(100, (i + 1) * 30) }), 5, name); await f.off(); await move(null, null, 1, name); }
  if (app.now === g) { const f = await hold(from); await move(f, (i) => ({ x: from.x + Math.sin(i * 0.25) * W * 0.3, y: from.y - 60 + Math.cos(i * 0.25) * 80 }), 8, "circles"); await f.off(); }
  for (let n = 0; n < 50 && app.now === g; n++) { const a = rnd() * 6.28, f = await hold(from); await move(f, (i) => ({ x: from.x + Math.cos(a) * i * 12 + (i % 2 ? 6 : -6), y: from.y + Math.sin(a) * i * 12 }), 0.8, "wobble"); await f.off(); await move(null, null, 0.2, "wobble"); }
  for (const [x, y] of [[8, H - 8], [W - 8, H - 8], [8, H * 0.35], [W - 8, H * 0.35]]) { if (app.now !== g || app.touch.find(x, y)) continue; await tap({ x, y }); await move(null, null, 3, "tap"); }
  // Free: the gate is still to be had by pulling alone.
  if (env.FREE && app.now === g) { const gate = d.gate; let at = { ...from }, f = await hold(at); for (let i = 0; i < 150 && app.now === g && app.now; i++) { const [x, y] = stage.spot(gate.clone().setY(he().y)), [a, b] = stage.spot(he()), l = Math.hypot(x - a, y - b) || 1; const next = { x: at.x + ((x - a) / l) * 6, y: at.y + ((y - b) / l) * 6 }; if (next.x < 20 || next.x > W - 20 || next.y < 90 || next.y > H - 20) { await f.off(); at = { ...from }; f = await hold(at); continue; } at = next; f.to(at); await run(0.1); see("to the gate"); } await f.off(); await run(3); if (app.now === g) bad.push(`the gate is not reached by pulling: at ${he().x.toFixed(1)},${he().z.toFixed(1)}`); }
  if (out.low < 30) bad.push(`only ${out.low} points from the edge (${out.where})`);
  log("VIEW", JSON.stringify(out));
};
