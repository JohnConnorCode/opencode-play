/* With a word up: the picture never looks from above or turns, the three things are whole, big enough, faced to it and behind nothing, the truck hides none of them and none hides him,
   a big one stands beside its partner and is seen to be big, and wherever he points he stays in the picture and comes out in front. PLACES=beach,… LEVELS=1,6. WORDS=cup,leg,wig. Prints FIELD {…}.
   SHEET=1: only the pictures, the truck started far left, far right and at the back, just after the word came. */
export default async ({ app, run, tap, shot, picture, env, log, wide: W, high: H }) => {
  const { Box3, Vector3 } = await import("../../next/engine/three.js"), bad = [], out = { bad, low: 999, big: 99, pitch: 0 }, pics = [], need = Math.min(W, H) >= 700 ? 110 : H > W ? 90 : 0;
  const starts = env.SHEET ? [[-7, 3], [7, 3], [1, -5.5]] : [[-7, 3], [7, 3], [1, -5.5], [0, 7]], s = () => app.stage;
  const until = async (f, most = 20) => { for (let i = 0; i < most * 10; i++) { if (f()) return true; await run(0.1); } return false; };
  // The outline of a thing on the screen (round all its corners), and how much of one outline lies under another.
  const hull = (object) => { const pts = [], v = new Vector3(); object.updateMatrixWorld(true); object.traverse((o) => { if (!o.isMesh || o.isInstancedMesh) return; for (let n = o; n; n = n.parent) if (!n.visible) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i += 2) { const [x, y] = s().spot(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld)); pts.push([x, y]); } });
    pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), side = (list) => { const h = []; for (const p of list) { while (h.length > 1 && turn(h.at(-2), h.at(-1), p) <= 0) h.pop(); h.push(p); } h.pop(); return h; }; return [...side(pts), ...side([...pts].reverse())]; };
  const within = (h, x, y) => h.every((a, i) => { const b = h[(i + 1) % h.length]; return (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) >= 0; });
  const box = (h) => h.reduce((r, p) => [Math.min(r[0], p[0]), Math.min(r[1], p[1]), Math.max(r[2], p[0]), Math.max(r[3], p[1])], [1e9, 1e9, -1e9, -1e9]);
  const over = (a, b) => { const r = box(a); let n = 0, m = 0; for (let y = r[1] + 2; y < r[3]; y += 4) for (let x = r[0] + 2; x < r[2]; x += 4) if (within(a, x, y)) { n++; if (within(b, x, y)) m++; } return n ? m / n : 0; };
  const truck = (g) => box(hull(g.robot.group));
  const inside = (r, top) => r[0] >= -2 && r[2] <= W + 2 && r[1] >= top - 1 && r[3] <= H + 1;
  app.keep.put("gus", "done", 1); app.keep.data.seen["gus:fetch"] = 1;
  // WORDS=cup,leg,wig: only these are asked, to see one layout for sure.
  if (env.WORDS) { const { THINGS } = await import("../../next/engine/words.js"), only = env.WORDS.split(","); for (const k of Object.keys(THINGS)) if (Array.isArray(THINGS[k])) THINGS[k].splice(0, THINGS[k].length, ...only.filter((w) => THINGS[k].includes(w))); }
  for (const place of (env.PLACES || "beach,ice,jungle,moon").split(",")) for (const level of (env.LEVELS || "1,6").split(",").map(Number)) for (const [k, [x, z]] of starts.entries()) {
    if (env.SHEET && level > 1 && k) continue;
    const at = `${place} level ${level} from ${x},${z}`; app.keep.setLevel("read", level, true); await app.go("home"); await app.go("drive", { place }); const g = app.now, d = g.d;
    await run(2.2); g.drive.put(x, z, 2.2); g.drive.stop();
    let turned = 0, steep = 0; const watch = () => { if (d.board?.text && d.view?.()) { turned = Math.max(turned, Math.abs(s().eye.yaw.x)); steep = Math.max(steep, s().eye.pitch.x); } };
    if (!(await until(() => (watch(), d.things.length === 3 && !d.busy()), 25))) { bad.push(`${at}: no three things`); continue; }
    await run(0.9); watch(); if (env.SHEET) { pics.push(shot()); continue; } if (env.PICTURES && !k) pics.push(shot());
    out.pitch = Math.max(out.pitch, +steep.toFixed(2)); if (steep > 0.6 || turned > 0.03) bad.push(`${at}: the picture looks down ${steep.toFixed(2)}, turned ${turned.toFixed(2)}`);
    const sign = d.board.rect ? d.board.rect() : null, all = d.things.map((t) => (t.group.updateMatrixWorld(true), { t, box: new Box3().setFromObject(t.thing.model, true) })); for (const o of all) { o.h = hull(o.t.thing.model); o.r = box(o.h); }
    const mine = hull(g.robot.group), me = box(mine); if (!inside(me, 0)) bad.push(`${at}: the truck is not all in the picture (${me.map(Math.round)} at ${d.drive.way.x.toFixed(1)},${d.drive.way.z.toFixed(1)}, home ${d.home?.()?.x.toFixed(1)},${d.home?.()?.z.toFixed(1)}, whole ${g.robot.whole})`);
    for (const { t, box: bb, r, h: oh } of all) {
      const c = bb.getCenter(new Vector3()), high = r[3] - r[1]; out.low = Math.min(out.low, Math.round(high));
      if (high < need) bad.push(`${at}: the ${t.word} is only ${Math.round(high)} points high`);
      if (!inside(r, sign[3])) bad.push(`${at}: the ${t.word} is not whole (${r.map(Math.round)})`);
      for (const o of all) if (o.t !== t && o.t.at.z > t.at.z && over(oh, o.h) > 0.08) bad.push(`${at}: the ${o.t.word} is before the ${t.word} (${over(oh, o.h).toFixed(2)})`);
      if (over(oh, mine) > 0.05) bad.push(`${at}: the truck covers the ${t.word} (${over(oh, mine).toFixed(2)}) at ${g.drive.way.x.toFixed(1)},${g.drive.way.z.toFixed(1)} home ${d.home?.().toArray().map((v) => v.toFixed(1))} thing ${t.at.x.toFixed(1)},${t.at.z.toFixed(1)} low ${t.low?.toFixed?.(1)}`); if (over(mine, oh) > 0.2) bad.push(`${at}: the ${t.word} covers the truck (${over(mine, oh).toFixed(2)})`);
      t.thing.model.updateMatrixWorld(true); const front = new Vector3(0, 0, 1).transformDirection(t.thing.model.matrixWorld).setY(0).normalize(), eye = s().camera.position.clone().sub(c).setY(0).normalize(); if (front.dot(eye) < 0.5) bad.push(`${at}: the ${t.word} looks away`);
    }
    for (const a of all) for (const b of all) if (a.t.isBig && !b.t.isBig && a.t.noun === b.t.noun) {
      const ratio = (a.r[3] - a.r[1]) / (b.r[3] - b.r[1]); out.big = Math.min(out.big, +ratio.toFixed(2));
      if (ratio < 1.8 || Math.abs(a.t.at.z - b.t.at.z) > 0.1) bad.push(`${at}: the big ${a.t.noun} is ${ratio.toFixed(2)} times as high in the picture, ${Math.abs(a.t.at.z - b.t.at.z).toFixed(1)} further off`);
    }
    if (k) continue;
    // Wherever he points (beside the things and the gate) he stays in the picture, and in front.
    for (const [px, py] of [[10, H - 10], [W - 10, H - 10], [10, H * 0.3], [W - 10, H * 0.3], [W / 2, H * 0.28], [W * 0.3, H * 0.45]]) {
      if (app.touch.find(px, py)) continue; await tap({ x: px, y: py }); await run(3.2); if ((d.hidden?.() ?? 0) > 0.22) await run(2); watch(); const r = truck(g), hid = d.hidden?.() ?? 0;
      if (!inside(r, 0) && !(d.drive.going && d.out() <= 40)) bad.push(`${at}: sent to ${Math.round(px)},${Math.round(py)} he leaves the picture (out ${d.out()} busy ${d.busy()} v ${d.drive.way.v.toFixed(1)} yaw ${d.drive.way.yaw.toFixed(1)} going ${d.drive.going} ${r.map(Math.round)} at ${d.drive.way.x.toFixed(1)},${d.drive.way.z.toFixed(1)} goal ${JSON.stringify(d.drive.way.goal)} board ${d.board?.text} things ${d.things.length} eye ${s().eye.at ? "" : s().eye.z.x.toFixed(1)} home ${d.home?.()?.z.toFixed(1)})`); if (hid > 0.22 && !d.drive.going) bad.push(`${at}: sent to ${Math.round(px)},${Math.round(py)} he stays ${hid.toFixed(2)} behind a thing (at ${d.drive.way.x.toFixed(1)},${d.drive.way.z.toFixed(1)} yaw ${d.drive.way.yaw.toFixed(1)} v ${d.drive.way.v.toFixed(1)} goal ${JSON.stringify(d.drive.way.goal)} busy ${d.busy()} home ${JSON.stringify(d.home?.()?.toArray().map((v) => +v.toFixed(1)))} on ${d.things.filter((t) => t.on || t.gone).length} things ${JSON.stringify(d.things.map((t) => [+t.at.x.toFixed(1), +t.at.z.toFixed(1)]))})`);
    }
    // Put behind a thing, he is out in front again in a moment.
    const back = d.things.filter((t) => !t.gone && !t.on).sort((a, b) => b.at.z - a.at.z)[0]; if (back) { g.drive.put(back.at.x, back.at.z - 2.6, 0); g.drive.stop(); await run(0.1); const was = d.hidden(); await run(3); if (was > 0.2 && d.hidden() > 0.26) bad.push(`${at}: behind the ${back.word} he stays (${was.toFixed(2)} → ${d.hidden().toFixed(2)})`); out.behind = Math.max(out.behind || 0, +was.toFixed(2)); }
    if (steep > 0.6 || turned > 0.03) bad.push(`${at}: the picture moved while he drove: ${steep.toFixed(2)} ${turned.toFixed(2)}`);
  }
  if (pics.length) picture(env.NAME || "field", pics);
  log("FIELD", JSON.stringify(out));
};
