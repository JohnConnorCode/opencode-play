// Everything he must see or touch is whole and big enough: words, big words, two words and whole lines. Prints SEEN and SIZE.
import { solver } from "./way-first.mjs";
export default async (t) => {
  const { app, stage, run, edges, log, wide, high } = t, s = solver(t), bad = [], small = {};
  const inside = (name, b, slack = 1) => { if (b.left < -slack || b.top < -slack || b.right > wide + slack || b.bottom > high + slack) bad.push(`${name} cut ${JSON.stringify([b.left, b.top, b.right, b.bottom].map(Math.round))}`); };
  app.keep.once("gus:way");
  const size = { triangles: 0, draws: 0 };
  for (const [level, road] of [[1, 0], [1, 1], [5, 2], [6, 3], [7, 4]]) {
    app.keep.setLevel("read", level, true); app.keep.put("gus", "road", road);
    app.go("home"); await s.until(() => app.id === "home");
    app.go("way"); await s.ready(); await run(1.5);
    const v = s.see(), name = `${level} ${v.q.word}`, plates = v.cards.map((c) => { const [x, y] = c.home; return { left: x - c.w / 2, right: x + c.w / 2, top: y - c.h / 2, bottom: y + c.h / 2 }; });
    plates.forEach((b, i) => { inside(`${name}: plate ${i}`, b); small[level] = Math.round(Math.min(small[level] ?? 999, b.right - b.left, b.bottom - b.top)); if (b.bottom > high - 23) bad.push(name + ": a plate at the very bottom"); });
    for (let i = 1; i < 3; i++) if (plates[i].left < plates[i - 1].right && plates[i].top < plates[i - 1].bottom) bad.push(name + ": plates touch");
    // The robot, whole, and no plate over it.
    const him = edges(app.now.robot.group); inside(`${name}: robot`, him, wide * 0.04);
    for (const b of plates) if (b.left < him.right - 6 && b.right > him.left + 6 && b.top < him.bottom - 6 && b.bottom > him.top + 6) bad.push(`${name}: a plate over the robot ${JSON.stringify([him.left, him.top, him.right, him.bottom].map(Math.round))}`);
    const [gx, gy] = stage.spot(v.goal.where()); inside(`${name}: star`, { left: gx - 20, right: gx + 20, top: gy - 20, bottom: gy + 20 });
    // The place and what stands in the road, without the robot, the plates and the star: how much there is to draw.
    const his = new Set([stage.camera, app.now.robot.group, v.goal.group]), now = { triangles: 0, draws: 0 };
    const count = (o) => { if (!o.visible || his.has(o)) return; const a = o.geometry?.attributes.position; if (a && o.layers.mask & 1) { /* what a part drawn as one (engine/weld.js) hides is not drawn: as tests/stand.mjs counts */ now.draws++; now.triangles += ((o.geometry.index?.count ?? a.count) / 3) * (o.isInstancedMesh ? o.count : 1); } o.children.forEach(count); };
    count(stage.scene);
    if (now.triangles > size.triangles) size.triangles = now.triangles;
    if (now.draws > size.draws) size.draws = now.draws;
  }
  log("SIZE", JSON.stringify(size));
  log("SEEN", bad.length ? "NOT whole: " + bad.join("; ") : "all whole", JSON.stringify(small));
};
