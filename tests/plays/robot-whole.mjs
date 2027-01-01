// One robot in the workshop through every pull: by the lever, and one part after the other in both orders, his cheer at the end of each.
// Told at each moment: how much of him is beyond an edge of the picture, as a part of his own height or width there. WHO=gus|dig|rex|zap. Prints "WHOLE {…}".
export default async ({ app, stage, run, log, wide, high, env }) => {
  const who = env.WHO || "gus";
  app.keep.once("gus:count"); app.keep.once("gus:read"); app.keep.once("gus:spell"); app.keep.put("gus", "done", 1); app.keep.star("gus", "read");
  await app.go("workshop", who === "gus" ? {} : { who }); await run(3);
  const g = app.now, r = g.robot, v = new r.group.position.constructor();
  const outside = () => {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    r.group.updateMatrixWorld(true);
    r.group.traverse((m) => { if (!m.isMesh || !m.visible) return; const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i += 5) { const [x, y] = stage.spot(v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld)); x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); } });
    return { left: -x0 / (x1 - x0), top: -y0 / (y1 - y0), right: (x1 - wide) / (x1 - x0), foot: (y1 - high) / (y1 - y0) };
  };
  const worst = { share: 0, how: "", when: "" }, each = {};
  const watch = async (when, seconds) => { for (let t = 0; t < seconds; t += 0.05) { await run(0.05); for (const [how, share] of Object.entries(outside())) { const key = `${when} ${how}`; if (share > 0.09 && !(share <= each[key]?.[0])) each[key] = [+share.toFixed(3), +t.toFixed(1)]; if (share > worst.share) Object.assign(worst, { share: +share.toFixed(3), how, when: `${when} +${t.toFixed(1)}` }); } } };
  g.hands.go(1); await watch("lever up", 6); g.hands.go(0); await watch("lever down", 4);
  for (const order of [["legs", "armL", "armR", "head"], ["head", "armR", "armL", "legs"]]) {
    for (const [i, name] of order.entries()) { g.hands.go(1, [name]); await watch(order.slice(0, i + 1).join(">"), i === 3 ? 5 : 2.2); }
    g.hands.go(0); await watch(order[0] + " back", 4);
  }
  if (env.EACH) log("EACH " + JSON.stringify(each));
  log("WHOLE " + JSON.stringify(worst));
};
