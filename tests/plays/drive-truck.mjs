/* The truck and the things about it, no word up: a tap beside the truck leaves it a truck, a tap on it unfolds him; a finger on the standing robot turns him and only him, a pull on the ground drives;
   a tap on a thing about the place is answered by the thing, and the truck stays where it is. PLACE=beach|ice|jungle|moon. Prints TRUCK {…}. */
export default async ({ app, run, tap, drag, hold, log, env, wide: W, high: H }) => {
  const bad = [], s = app.stage; app.keep.put("gus", "done", 1); app.keep.once("gus:fetch");
  await app.go("drive", { place: env.PLACE || "beach" }); const g = app.now, d = g.d, w = d.drive.way; d.hush = true; await run(5);
  const moved = (from) => Math.hypot(w.x - from[0], w.z - from[1]), stand = async (x = 0, z = 2, yaw = 0) => { g.drive.put(x, z, yaw); g.drive.stop(); await run(2.5); return [w.x, w.z]; };
  // Beside it, a finger's breadth off what is drawn.
  let at = await stand(); const [cx, cy] = s.spot(g.robot.group.position.clone().setY(g.robot.group.position.y + 1)); let x = cx; while (x < W - 2 && [0, 8, 16].some((k) => [-12, -6, 0, 6, 12].some((r) => app.touch.meets(g.robot.group, x + k, cy + r) !== null))) x += 2;
  await tap({ x: x + 14, y: cy }); await run(3); if (g.robot.whole !== 0) bad.push(`a tap ${Math.round(x + 14 - cx)} points beside its middle unfolds him`);
  at = await stand(); await tap(g.robot.group.position.clone().setY(g.robot.group.position.y + 1)); await run(4); if (g.robot.whole !== 1) bad.push("a tap on the truck does not unfold him");
  // Standing: the finger on his body.
  at = [w.x, w.z]; const yaw = w.yaw, eye = s.camera.position.clone(), chest = () => s.spot(g.robot.nodes.body.getWorldPosition(g.robot.group.position.clone()));
  { const [bx, by] = chest(); await drag({ x: bx, y: by }, { x: bx + 90, y: by }, 0.5); await run(1.5); }
  if (Math.abs(w.yaw - yaw) < 0.3) bad.push(`a finger on him does not turn him (${(w.yaw - yaw).toFixed(2)})`); if (moved(at) > 0.1 || g.robot.whole !== 1) bad.push("turning him drove him"); if (s.camera.position.distanceTo(eye) > 0.6) bad.push("turning him moved the picture " + s.camera.position.distanceTo(eye).toFixed(1));
  // On the ground: he folds and drives.
  { const f = await hold({ x: W * 0.2, y: H * 0.85 }); for (let i = 1; i <= 30; i++) { f.to({ x: W * (0.2 + i * 0.02), y: H * 0.85 }); await run(1 / 30); } await run(3); await f.off(); await run(1.5); } /* He folds first. */ if (g.robot.whole !== 0 || moved(at) < 1) bad.push(`a pull on the ground does not drive (whole ${g.robot.whole}, ${moved(at).toFixed(1)})`);
  // A thing about the place, under his finger.
  at = await stand(); let n = 0;
  for (const t of g.place.toys) { if (n >= 3 || !t.tap) continue; const [tx, ty, deep] = s.spot(t.at); if (deep > 1 || tx < 20 || tx > W - 20 || ty < 60 || ty > H - 20 || app.touch.find(tx, ty)) continue; let answered = false; const was = t.tap; t.tap = () => { answered = true; was(); }; await tap({ x: tx, y: ty }); const sent = !!w.goal; await run(2); t.tap = was; n++; if (!answered) bad.push(`${t.name} does not answer`); if (sent || moved(at) > 1) { bad.push(`a tap on the ${t.name} sends the truck (${moved(at).toFixed(1)})`); at = await stand(); } }
  if (!n) bad.push("no thing to touch here");
  log("TRUCK", JSON.stringify({ bad, things: n }));
};
