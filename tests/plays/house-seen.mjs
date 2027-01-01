// Everything he must see or touch is whole, with short names, long ones and two words, with who waits and whose turn it is, with someone in the lift and everybody at home.
// Whoever stands before the lift covers no name, not the ring's handle and not the robot. Prints FRONT, SIZE and SEEN.
import { solver } from "./house-first.mjs";
export default async (t) => {
  const { app, stage, run, tap, edges, log, wide, high, picture } = t, s = solver(t), bad = [], small = {};
  const inside = (name, b, slack = 1) => { if (b.left < -slack || b.top < -slack || b.right > wide + slack || b.bottom > high + slack) bad.push(`${name} cut ${JSON.stringify([b.left, b.top, b.right, b.bottom].map(Math.round))}`); };
  const point = (name, p, r = 24) => { const [x, y] = stage.spot(p); inside(name, { left: x - r, right: x + r, top: y - r, bottom: y + r }); };
  app.keep.once("gus:house");
  let low = 9, door = 999;
  const front = {};
  for (const level of [1, 4, 7]) {
    app.keep.setLevel("read", level, true);
    app.go("home"); await s.until(() => app.id === "home");
    app.go("it"); await s.until(() => app.id === "it" && app.now?.see && app.now.see().items.every((x) => x.where === "path" || x.where === "front")); await s.ready(); await run(0.6);
    const v = s.see(); // One stands before the lift, two wait.
    inside(`${level}: names`, edges(v.house.plates.mesh));
    door = Math.round(Math.min(door, v.doorHigh));
    // Who waits: whole with its suitcase, side by side, never behind the house or across a name. (The steam and drops of a two-word one drift: only the thing itself counts.)
    const joined = (a, b) => ({ left: Math.min(a.left, b.left), top: Math.min(a.top, b.top), right: Math.max(a.right, b.right), bottom: Math.max(a.bottom, b.bottom) }), solid = (it) => edges(it.name.includes(" ") ? it.body.children[0].children[0].children[0] : it.body), boxes = v.items.map((it) => joined(solid(it), edges(it.bag))), shell = edges(v.house.group.children[0]), names = edges(v.house.plates.mesh), over = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
    v.items.forEach((it, k) => {
      const e = solid(it), whole = edges(it.body); inside(`${level}: ${it.name}`, joined(edges(it.body), boxes[k])); small[level] = Math.round(Math.min(small[level] ?? 999, Math.max(whole.right - whole.left, whole.bottom - whole.top)));
      if (over(e, names)) bad.push(`${level}: ${it.name} across a name ${JSON.stringify([e, names].map((b) => [b.left, b.top, b.right, b.bottom].map(Math.round)))}`);
      if (v.house.side && wide > high && it.where === "path" && boxes[k].right > shell.left + 1) bad.push(`${level}: ${it.name} behind the house ${Math.round(boxes[k].right)} > ${Math.round(shell.left)}`);
      boxes.slice(0, k).forEach((b, j) => over(b, boxes[k]) && bad.push(`${level}: ${it.name} behind ${v.items[j].name} ${JSON.stringify([b, boxes[k]].map((x) => [x.left, x.top, x.right, x.bottom].map(Math.round)))}`));
    });
    // Before the lift: not over the handle of the rope, not over the robot, and higher than the rest.
    const first = v.lift.rider, k = v.items.indexOf(first), size = (it) => Math.round(it.mesh.scale.x * it.mesh.userData.big * v.ppu), [hx, hy] = stage.spot(v.handle());
    if (over(boxes[k], edges(v.pip.group))) bad.push(`${level}: ${first.name} over the robot`);
    if (over(boxes[k], { left: hx - 22, right: hx + 22, top: hy - 22, bottom: hy + 22 })) bad.push(`${level}: ${first.name} over the handle`);
    const figure = edges(first.body);
    front[level] = { size: size(first), others: v.items.filter((it) => it !== first).map(size), high: Math.round(figure.bottom - figure.top) };
    for (let f = 1; f <= v.n; f++) { point(`${level}: door ${f}`, v.door(f)); point(`${level}: room ${f}`, v.window(f)); }
    point(`${level}: cage`, v.cage(), 36); point(`${level}: handle`, v.handle());
    inside(`${level}: pip`, edges(v.pip.group), 4); point(`${level}: star`, v.goal.where(), 0.44 * v.ppu);
    picture(`level ${level}`);
    await s.enter(v.items[0]); await s.go(s.floor(v.items[0])); await run(1.5);
    await s.ready(); await tap(v.handle()); await run(2.5);
    await s.enter(v.items[1]); await s.go(v.n); await s.ready(); point(`${level}: cage at the top`, s.see().cage(), 36); point(`${level}: handle then`, s.see().handle());
  }
  // Everybody at home, at night: the most there ever is to draw.
  const h = s.see().house;
  while (h.homes < h.n - 1) { await s.ready(); const it = s.see().lift.rider; await s.go(s.floor(it)); await s.until(() => it.where === "in", 8); }
  await s.until(() => h.res.filter((r) => r?.room).length === h.n, 20); await run(1); picture("night");
  for (const g of s.see().guests) low = Math.min(low, +g.toFixed(2));
  log("ROOMS", JSON.stringify({ low, door }));
  log("FRONT", JSON.stringify(front));
  // The place and the machines, without who lives there: how much there is to draw.
  const v = s.see(), his = new Set([...[...v.items, ...h.spare].map((i) => i.mesh), v.pip.group, v.goal.group]), size = { triangles: 0, draws: 0 };
  const count = (o) => { if (!o.visible || his.has(o) || o.instanceMatrix?.count === 180) return; // Not the flying confetti.
    const a = o.geometry?.attributes.position; if (a) { size.draws++; size.triangles += ((o.geometry.index?.count ?? a.count) / 3) * (o.isInstancedMesh ? o.count : 1); } o.children.forEach(count); };
  count(stage.scene);
  log("SIZE", JSON.stringify(size));
  log("SEEN", bad.length ? "NOT whole: " + bad.join("; ") : "all whole", JSON.stringify(small));
};
