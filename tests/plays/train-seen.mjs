// Everything he must see or touch is whole, big enough and not under something else, with short words, two letters on one block and long words. Prints SEEN.
import { solver } from "./train-first.mjs";
import { Frustum, Matrix4, Vector3 } from "../../next/engine/three.js";
export default async (t) => {
  const { app, stage, run, edges, log, wide, high } = t, s = solver(t), bad = [], small = {};
  const inside = (name, b, slack = 1) => { if (b.left < -slack || b.top < -slack || b.right > wide + slack || b.bottom > high + slack) bad.push(`${name} cut ${JSON.stringify([b.left, b.top, b.right, b.bottom].map(Math.round))}`); };
  const point = (name, p) => { const [x, y] = stage.spot(p); inside(name, { left: x - 24, right: x + 24, top: y - 24, bottom: y + 24 }); };
  const over = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)) / ((a.right - a.left) * (a.bottom - a.top));
  const upright = wide < high * 0.9, waits = {};
  for (const level of [1, 5, 6]) {
    app.keep.setLevel("spell", level, true);
    app.go("home"); await s.until(() => app.id === "home");
    app.go("it"); await s.ready(); await run(1.5);
    const v = s.see(), word = v.round.word, rider = edges(v.train.rider.group), pip = edges(v.pip.group);
    for (const b of s.loose()) {
      const e = edges(v.items[b.id].root), name = `${level} ${word}: block ${b.text}`;
      inside(name, e);
      small[level] = Math.round(Math.min(small[level] ?? 999, e.bottom - e.top));
      // No letter hides another: he looks for the one he needs.
      for (const o of s.loose()) { const f = edges(v.items[o.id].root), near = v.items[o.id].root.position.z - v.items[b.id].root.position.z; if (o !== b && near > 0.3 && over(e, f) > 0.05) bad.push(`${name} hidden by ${o.text} ${Math.round(over(e, f) * 100)}%`); }
      for (const [what, box] of [["the one who waits", rider], ["Pip", pip]]) if (over(e, box) > 0.2) bad.push(`${name} under ${what} ${Math.round(over(e, box) * 100)}%`);
    }
    if (upright) {
      // The one who waits stands on the platform, in front of the rails, at least 90 points high.
      waits[level] = Math.round(rider.bottom - rider.top);
      if (v.train.rider.group.position.z < 0.95) bad.push(`${level} ${word}: the one who waits stands behind the rails`);
      if (waits[level] < 90) bad.push(`${level} ${word}: the one who waits is ${waits[level]} points high`);
    } else {
      // Sideways no block lies over the engine's wheels.
      const at = [-1.45, 1.3].flatMap((x) => [0.16, 0.84].map((y) => stage.spot(new Vector3(-2.27 + x, y, 0.5))));
      const wheels = { left: Math.min(...at.map((p) => p[0])), right: Math.max(...at.map((p) => p[0])), top: Math.min(...at.map((p) => p[1])), bottom: Math.max(...at.map((p) => p[1])) };
      for (const b of s.loose()) { const e = edges(v.items[b.id].root); if (over(wheels, e) > 0.02) bad.push(`${level} ${word}: block ${b.text} over the wheels ${Math.round(over(wheels, e) * 100)}%`); }
    }
    v.round.parts.forEach((_, i) => point(`${level} ${word}: wagon ${i}`, v.frame(i)));
    inside(`${level} ${word}: passenger`, rider, wide * 0.04);
    await s.fill(false); await run(1);
  }
  // Upright, the long words and those with two letters on a block: with every wagon full, no letter on the train lies on another.
  if (upright) {
    const want = [[4, null], [5, "brush"], [5, "chick"], [6, "dragon"], [6, "rocket"]], low = {};
    for (const [level, word] of want) {
      app.keep.setLevel("spell", level, true);
      let v = null;
      for (let i = 0; i < 400 && !(v && (!word || v.round.word === word)); i++) { app.go("home"); await s.until(() => app.id === "home"); app.go("it"); await s.ready(); v = s.see(); }
      if (word && v.round.word !== word) { bad.push(`${word} never came`); continue; }
      const w = v.round.word;
      await run(1.5);
      for (const b of s.loose()) { const e = edges(v.items[b.id].root), name = `${level} ${w}: block ${b.text}`; inside(name, e); low[w] = Math.round(Math.min(low[w] ?? 999, e.bottom - e.top)); }
      const boxes = s.loose().map((b) => edges(v.items[b.id].root));
      boxes.forEach((e, i) => boxes.slice(i + 1).forEach((o) => { if (over(e, o) > 0.05) bad.push(`${level} ${w}: two blocks on the platform lie on each other ${Math.round(over(e, o) * 100)}% ${JSON.stringify([e, o].map((q) => [q.left, q.top, q.right, q.bottom].map(Math.round)))}`); }));
      const rider = edges(v.train.rider.group);
      for (const e of boxes) if (over(e, rider) > 0.2) bad.push(`${level} ${w}: a block under the one who waits`);
      if (rider.bottom - rider.top < 90) bad.push(`${level} ${w}: the one who waits is ${Math.round(rider.bottom - rider.top)} points high`);
      inside(`${level} ${w}: passenger`, rider, wide * 0.04);
      await s.fill(false); await run(1.2);
      const on = v.round.trays.map((id) => ({ text: v.items[id].text, e: edges(v.items[id].root) }));
      on.forEach((a, i) => on.slice(i + 1).forEach((b) => {
        const x = Math.min(a.e.right, b.e.right) - Math.max(a.e.left, b.e.left), y = Math.min(a.e.bottom, b.e.bottom) - Math.max(a.e.top, b.e.top), one = Math.min(a.e.right - a.e.left, b.e.right - b.e.left);
        if (x > one * 0.1 && y > 0) bad.push(`${level} ${w}: ${a.text} and ${b.text} on the train overlap by ${Math.round(x)} of ${Math.round(one)}`);
      }));
      on.forEach((a) => inside(`${level} ${w}: ${a.text} on the train`, a.e));
    }
    log("LOW", JSON.stringify(low));
  }
  // What the camera sees, and what the sun sees for the shadows (as tests/stand.mjs counts it).
  const sun = stage.sun, eye = sun.shadow.camera, size = { triangles: 0, draws: 0, shadows: 0 };
  stage.scene.updateMatrixWorld(true); eye.position.setFromMatrixPosition(sun.matrixWorld); eye.lookAt(sun.target.getWorldPosition(new Vector3())); eye.updateMatrixWorld(true);
  const [cam, light] = [stage.camera, eye].map((c) => new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(c.projectionMatrix, new Matrix4().copy(c.matrixWorld).invert())));
  stage.scene.traverseVisible((o) => { if (!o.isMesh || o.count === 0 || !(o.layers.mask & 1)) return; /* None of many: three.js asks the card for nothing. */ const in_ = (f) => !o.frustumCulled || f.intersectsObject(o), g = o.geometry; if (in_(cam)) { size.draws++; size.triangles += ((g.index?.count ?? g.attributes.position.count) / 3) * (o.isInstancedMesh ? o.count : 1); } if (o.castShadow && in_(light)) size.shadows++; });
  log("SIZE", JSON.stringify(size));
  log("WAITS", JSON.stringify(waits));
  log("SEEN", bad.length ? "NOT whole: " + bad.join("; ") : "all whole", JSON.stringify(small));
};
