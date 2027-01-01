/* He never comes to rest on a hole, a heap, a drum, a castle or the pad; one touch on the gate takes him to the next place within six seconds, from anywhere;
   one touch between two things is one sound, and left alone the place is all but quiet. PLACES=beach,… Prints STAY {…}. */
export default async ({ app, run, tap, env, log, wide: W, high: H }) => {
  const bad = [], out = { bad, rest: 0, gate: 0, idle: 0 }, s = () => app.stage, heard = []; let now = null; const play = app.sound.play;
  app.sound.play = (n, o) => (heard.push([n, s().time, now === n]), play.call(app.sound, n, o));
  const until = async (f, most = 20) => { for (let i = 0; i < most * 10; i++) { if (f()) return true; await run(0.1); } return false; };
  app.keep.put("gus", "done", 1); app.keep.data.seen["gus:fetch"] = 1;
  const open = async (place) => { await app.go("home"); await app.go("drive", { place }); const g = app.now, sing = g.place.sing; g.place.sing = (n, o) => { now = n; sing(n, o); now = null; }; await run(1); return g; };
  // Is the truck on top of one of them? Its middle line, a little more than half a truck wide.
  const on = (g) => { const w = g.d.drive.way, sin = Math.sin(w.yaw), cos = Math.cos(w.yaw); return [...(g.place.solid || []), ...(g.place.rest || [])].find((z) => { const f = Math.max(-1, Math.min(1, (z.x - w.x) * sin + (z.z - w.z) * cos)); return Math.hypot(z.x - w.x - sin * f, z.z - w.z - cos * f) < z.r + 0.7; }); };
  for (const place of (env.PLACES || "beach,ice,jungle,moon").split(",")) {
    let g = await open(place);
    // Put on each of them that he can get to, with no word up: off he goes.
    const zones = [...(g.place.solid || []), ...(g.place.rest || [])].filter((z) => Math.hypot(z.x, z.z) < 7.5).slice(0, 6);
    for (const z of zones) { if (app.now !== g) g = await open(place); g.drive.put(z.x + 0.2, z.z, 1); g.drive.stop(); let calm = 0; await until(() => (calm = g.d.drive.going || on(g) ? 0 : calm + 1) > 12, 14); const still = on(g); if (still && g.robot.whole === 0) bad.push(`${place}: he stays on what lies at ${still.x.toFixed(1)},${still.z.toFixed(1)} (at ${g.drive.way.x.toFixed(1)},${g.drive.way.z.toFixed(1)}, going ${g.drive.going}, things ${g.d.things.length}, whole ${g.robot.whole})`); out.rest++; }
    // He comes to stand crosswise in his place before the things, with one of them close beside it: he does not stay reaching onto it.
    g = await open(place); if (!(await until(() => g.d.things.length === 3 && !g.d.busy(), 20))) bad.push(`${place}: no word`); else { const h = g.d.home(), z = [...(g.place.solid || []), ...(g.place.rest || [])][0]; Object.assign(z, { x: h.x + z.r + 1.2, z: h.z }); g.drive.put(h.x, h.z, Math.PI / 2); g.drive.stop(); let calm = 0; await until(() => (calm = g.d.drive.going || on(g) ? 0 : calm + 1) > 12, 8); if (on(g) && g.robot.whole === 0) bad.push(`${place}: with something beside his place he stays on it (at ${g.drive.way.x.toFixed(1)},${g.drive.way.z.toFixed(1)}, home ${h.x.toFixed(1)},${h.z.toFixed(1)}, yaw ${g.drive.way.yaw.toFixed(1)})`); }
    // The gate, a word up, from eight starts.
    for (const [x, z] of [[-6, 6], [0, 7], [6, 6], [-7, 1], [7, 1], [-4, -3], [4, -3], [0, 2]]) {
      g = await open(place); await run(1); g.drive.put(x, z, x + z); g.drive.stop(); if (!(await until(() => g.d.things.length === 3 && !g.d.busy(), 20))) { bad.push(`${place}: no word from ${x},${z}`); continue; }
      const shows = [2.2, 1.6, 0.8].flatMap((r) => Array.from({ length: 16 }, (_, a) => s().spot(g.place.group.localToWorld(g.d.door.clone().setX(g.d.door.x + Math.sin(a * 0.393) * r).setY(g.d.door.y + 1.93 + Math.cos(a * 0.393) * r))))).filter((p) => p[0] > 4 && p[0] < W - 4 && p[1] > 4 && p[1] < H - 4 && Math.hypot(app.touch.find(p[0], p[1])?.at?.().x - g.d.door.x, app.touch.find(p[0], p[1])?.at?.().z - g.d.door.z) < 0.1 && !g.d.under?.({ x: p[0], y: p[1] })), at = shows.length >= 6 && shows[0]; // An eighth of the gate, at the least.
      if (!at) { bad.push(`${place}: the gate can not be touched, from ${x},${z} ${JSON.stringify([1.9, 2.8].map((y) => { const p = s().spot(g.place.group.localToWorld(g.d.door.clone().setY(g.d.door.y + y))); const f = app.touch.find(p[0], p[1]); return [p.map(Math.round), f?.at?.().toArray().map((v) => +v.toFixed(1))]; }))} door ${g.d.door.x.toFixed(1)},${g.d.door.z.toFixed(1)} he ${g.drive.way.x.toFixed(1)},${g.drive.way.z.toFixed(1)} whole ${g.robot.whole} up ${g.d.board?.text} board ${g.d.board?.high} now ${app.now === g} busy ${g.d.busy?.()}`); continue; }
      await tap({ x: at[0], y: at[1] }); await run(0.5); if (app.now !== g) bad.push("one stray touch on the gate left in the middle of a word"); const t = s().time; await tap({ x: at[0], y: at[1] }); await until(() => app.now && app.now !== g, 9); const took = s().time - t; out.gate = Math.max(out.gate, +took.toFixed(1)); if (app.now === g || took > 6) bad.push(`${place}: from ${x},${z} the gate takes ${took.toFixed(1)} s`);
    }
    // Twenty seconds of nobody touching anything, with no word yet and with one up.
    for (const word of [false, true]) {
      g = await open(place); if (word) await until(() => g.d.things.length === 3 && !g.d.busy(), 20); else g.d.board || (g.hands.still = 0); await run(word ? 4 : 6);
      const from = s().time; heard.length = 0; await run(20); const mine = heard.filter((h) => h[2]); out.idle = Math.max(out.idle, mine.length);
      if (mine.length > 3) bad.push(`${place}: ${mine.length} sounds in 20 s of nobody touching anything (${mine.map((h) => h[0])})`);
      for (const [n, t] of heard) if (heard.some(([m, u]) => m === n && u > t && u - t < 0.95 && ["clack", "peep", "bump", "boing", "drum"].includes(n))) { bad.push(`${place}: "${n}" twice within a second (word ${word}: ${heard.filter((h) => h[0] === n).map((h) => (h[1] - from).toFixed(1) + (h[2] ? "p" : ""))})`); break; }
    }
    // Driving through everything for a while: no sound of the place comes twice within a second.
    g = await open(place); heard.length = 0; for (let i = 0; i < 24; i++) { if (app.now !== g) g = await open(place); g.drive.go({ x: Math.sin(i * 2.4) * 7, y: 0, z: Math.cos(i * 1.7) * 5 + 1 }); await run(1.1); }
    const mine = heard.filter((h) => h[2]), twice = mine.find(([n, t], i) => mine.some(([m, u], j) => j > i && m === n && u - t < 0.95)); if (twice) bad.push(`${place}: "${twice[0]}" twice within a second while driving`);
  }
  log("STAY", JSON.stringify(out));
};
