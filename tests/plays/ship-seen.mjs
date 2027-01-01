// Everything he must see or touch is whole and big enough, on every kind of ship, with short words, two letters on one box and long words;
// nothing lies before the star, the word, a container or what waits, while loading, waiting and after a miss. Prints SEEN.
import { Matrix4, Raycaster, Vector2, Vector3 } from "../../next/engine/three.js";
import { solver } from "./ship-first.mjs";
export default async (t) => {
  const { app, stage, run, tap, edges, log, wide, high } = t, s = solver(t), bad = [], small = {};
  const inside = (name, b, slack = 1) => { if (b.left < -slack || b.top < -slack || b.right > wide + slack || b.bottom > high + slack) bad.push(`${name} cut ${JSON.stringify([b.left, b.top, b.right, b.bottom].map(Math.round))}`); };
  const point = (name, p) => { const [x, y] = stage.spot(p); inside(name, { left: x - 24, right: x + 24, top: y - 24, bottom: y + 24 }); };
  // What is nearer than this along the line of sight through this point of the screen, and is not the thing itself?
  const ray = new Raycaster(), n = new Vector2(), shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; }, part = (o, own) => { for (; o; o = o.parent) if (o === own) return true; return false; };
  const before = (x, y, far, own) => { ray.setFromCamera(n.set((x / wide) * 2 - 1, 1 - (y / high) * 2), stage.camera); return ray.intersectObject(stage.scene, true).find((h) => h.distance < far && shown(h.object) && !h.object.isInstancedMesh && h.object !== s.see().rim && !(own && part(h.object, own))); };
  // A container on its way over another is what he is watching, not something in the way.
  const moving = (o) => s.see().items.some((it) => it.mode !== "seat" && part(o, it.mesh));
  const whose = (o) => { const v = s.see(); for (const [n, g] of [["ship", v.ship.group], ["what waits", v.passenger.group], ["pip", v.pip.group], ["star", v.starAt], ...v.items.map((it) => [`box ${it.text} (${it.mode})`, it.mesh])]) if (part(o, g)) return n; return "harbour " + o.geometry.type + " " + o.getWorldPosition(new Vector3()).toArray().map((x) => x.toFixed(1)); };
  const covered = (name, p, own, slack = 0.12) => { const [x, y] = stage.spot(p); if (x < 0 || y < 0 || x > wide || y > high) return; const h = before(x, y, p.distanceTo(stage.camera.position) - slack, own); if (h && !moving(h.object)) bad.push(`${name} covered at ${Math.round(x)},${Math.round(y)} by ${whose(h.object)}`); };
  const clear = (when) => {
    const v = s.see();
    stage.camera.updateMatrixWorld(); stage.scene.updateMatrixWorld();
    for (const it of v.items) if (it.mesh.visible && it.mode === "seat" && !(v.ringUp && !it.at)) for (const [x, y] of [[-0.27, 0.27], [0.27, 0.27], [0, 0.5], [-0.27, 0.73], [0.27, 0.73]]) covered(`${when}: box ${it.text}`, it.mesh.localToWorld(new Vector3(x, y, 0.38)), it.mesh);
    v.round.parts.forEach((_, i) => { if (v.round.trays[i] === null && v.phase !== "come") covered(`${when}: frame ${i}`, v.frame(i).add(new Vector3(0, 0, 0.36)), null); });
    const [sx, sy, r] = v.star, mid = v.starAt.getWorldPosition(new Vector3()), far = mid.distanceTo(stage.camera.position) - 0.6;
    for (const [x, y] of [[0, 0], [-0.5, 0], [0.5, 0], [0, -0.5], [0, 0.5]]) if (before(sx + x * r, sy + y * r, far, v.starAt)) bad.push(`${when}: star covered`);
  };
  // Where an object is really drawn: every point of every shape, each of the many too. Nobody and nothing is cut in half.
  const dot = new Vector3(), own = new Matrix4(), box = (o, only = () => true) => {
    const b = { left: 1e9, top: 1e9, right: -1e9, bottom: -1e9 };
    stage.camera.updateMatrixWorld(); o.updateMatrixWorld(true);
    o.traverseVisible((m) => {
      const a = m.geometry?.attributes.position;
      if (!a || !only(m)) return;
      for (let k = 0; k < (m.isInstancedMesh ? m.count : 1); k++) {
        if (m.isInstancedMesh) m.getMatrixAt(k, own); else own.identity();
        for (let i = 0; i < a.count; i++) { const [x, y] = stage.spot(dot.fromBufferAttribute(a, i).applyMatrix4(own).applyMatrix4(m.matrixWorld)); b.left = Math.min(b.left, x); b.right = Math.max(b.right, x); b.top = Math.min(b.top, y); b.bottom = Math.max(b.bottom, y); }
      }
    });
    return b;
  };
  const all = (when) => {
    const v = s.see();
    if (v.passenger.group.visible) inside(`${when}: what he spells`, box(v.passenger.turns), 4); // In the middle of a jump a few points may be out.
    if (v.wavers.visible) inside(`${when}: a friend`, box(v.wavers), 1);
    const star = box(v.starAt); if (star.left < -1 || star.right > wide + 1) bad.push(`${when}: star cut ${Math.round(star.left)} ${Math.round(star.right)}`);
  };
  /* A word always stands in one row, read from left to right, its places big enough (56 points on a phone for long words). */
  const row = (when) => {
    const v = s.see(), boxes = v.round.trays.map((id) => edges(v.items[id].mesh)), tops = boxes.map((e) => e.top), least = Math.min(...boxes.map((e) => e.right - e.left));
    if (Math.max(...tops) - Math.min(...tops) > 8 || boxes.some((e, i) => i && e.left <= boxes[i - 1].left)) bad.push(`${when}: ${v.round.word} is not in one row`);
    if (least < (wide === 390 ? 56 : 46)) bad.push(`${when}: ${v.round.word} places ${Math.round(least)} wide`);
    boxes.forEach((e, i) => inside(`${when}: letter ${i} of ${v.round.word}`, e));
  };
  const things = [];
  for (const [level, nth] of [[1, 3], [5, 0], [6, 1], [2, 2], [6, 3], [4, 4]]) {
    app.keep.setLevel("spell", level, true); app.keep.put("gus", "harbour", nth); app.keep.put("gus", "cargo", null);
    app.go("home"); await s.until(() => app.id === "home");
    app.go("it"); await s.until(() => app.now?.see);
    for (let i = 0; i < 6; i++) { await run(0.3); if (i > 2) clear(`${level}/${nth} loading`); }
    await s.ready(); await run(1.5);
    const v = s.see(), word = v.round.word, p = v.passenger, [x0, y0, x1, y1] = p.rect;
    clear(`${level}/${nth} waiting`);
    const drawn = edges(p.turns); // Measured on what is really drawn, not on where it should be.
    things.push(Math.round(drawn.bottom - drawn.top));
    inside(`${level} ${word}: what waits`, edges(p.group), 1);
    const need = Math.min(wide, high) >= 700 && wide < 1400 ? 150 : wide === 390 ? 110 : 88;
    const tall = drawn.bottom - drawn.top; // A rug lies: a little lower is fine when it is that much wider.
    if (!(tall >= need - 3 || (tall >= need * 0.9 && drawn.right - drawn.left >= need * 1.3))) bad.push(`${level} ${word}: only ${Math.round(drawn.bottom - drawn.top)} high`);
    for (const [x, y] of [[0.5, 0.5], [0.3, 0.3], [0.7, 0.3], [0.3, 0.7], [0.7, 0.7]]) if (before(x0 + (x1 - x0) * x, y0 + (y1 - y0) * y, p.middle.distanceTo(stage.camera.position) - 1.2, p.group)) bad.push(`${level} ${word}: something before what waits`);
    // A touch on a container or a frame is for it, not for the horn or what waits beside it.
    for (const b of s.loose()) {
      const e = edges(v.items[b.id].mesh);
      for (const dx of [0.2, 0.5, 0.8]) for (const dy of [0.3, 0.7]) { const got = app.touch.find(e.left + (e.right - e.left) * dx, e.top + (e.bottom - e.top) * dy); if (!got || !String(got.down).includes("wig.kick")) bad.push(`${level} ${word}: a touch on box ${b.text} goes elsewhere`); }
    }
    for (const b of s.loose()) {
      const e = edges(v.items[b.id].mesh);
      inside(`${level} ${word}: box ${b.text}`, e);
      small[level] = Math.round(Math.min(small[level] ?? 999, e.right - e.left));
    }
    v.round.parts.forEach((_, i) => point(`${level} ${word}: frame ${i}`, v.frame(i)));
    // A tap on what waits: whatever it does then, it stays in the picture.
    await tap(v.passenger.middle);
    for (let i = 0; i < 10; i++) { await run(0.2); all(`${level}/${nth} acting`); }
    if (v.ringUp || v.ring.visible) bad.push(`${level} ${word}: a ring while places are empty`);
    // After a miss: while the word is sounded out, and when all is still again.
    await s.fill(true); await run(0.8);
    clear(`${level}/${nth} full`);
    row(`${level}/${nth} full`);
    // The ring: down, big, in the lower half, whole, and before no letter on the ship.
    const ringed = box(s.see().ring), mid = [(ringed.left + ringed.right) / 2, (ringed.top + ringed.bottom) / 2];
    inside(`${level} ${word}: ring`, ringed, 1);
    if (!s.see().ringUp || s.see().ringSize < 96 || mid[1] < high / 2) bad.push(`${level} ${word}: the ring ${Math.round(s.see().ringSize)} at ${mid.map(Math.round)}`);
    // It hangs beside the letters that still wait, not before the face of one he may need.
    for (const it of s.see().items) if (!it.at && !it.gone && it.mesh.visible) { const face = (x, y) => stage.spot(it.mesh.localToWorld(new Vector3(x, y, 0.36))), [left, top] = face(-0.5, 1), [right, bottom] = face(0.5, 0), b = { left, top, right, bottom }, r = s.see().ringSize / 2, over = Math.min(b.right, mid[0] + r) - Math.max(b.left, mid[0] - r), deep = Math.min(b.bottom, mid[1] + r) - Math.max(b.top, mid[1] - r); if (over > 6 && deep > 6) bad.push(`${level} ${word}: the ring is before the waiting ${it.text}, ${Math.round(over)} by ${Math.round(deep)}`); }
    for (const it of s.see().items) if (it.at && box(it.mesh).bottom > ringed.top + 8) bad.push(`${level} ${word}: the ring is before the word, ${Math.round(box(it.mesh).bottom)} under ${Math.round(ringed.top)}`);
    // What stands on the ship can still be taken off again: a touch on it is not the horn's or the ship's.
    for (const [i, id] of s.see().round.trays.entries()) if (id !== null && !s.see().round.blocks[id].fixed) { const [x, y] = stage.spot(s.see().frame(i)), got = app.touch.find(x, y); if (!got || !String(got.down).includes("wig.kick")) bad.push(`${level} ${word}: a touch on frame ${i} goes elsewhere`); }
    point(`${level} ${word}: horn`, s.see().knob);
    if (!s.see().round.parts.every((t, i) => s.see().round.blocks[s.see().round.trays[i]].text === t)) {
      await tap(s.see().ring.position.clone());
      for (let i = 0; i < 5; i++) { await run(0.5); clear(`${level}/${nth} after a miss`); }
      await s.ready(); await run(1); clear(`${level}/${nth} still again`);
    }
    // The right word: what he spelled flies down and acts, the friends wave, the star counts.
    await s.fill(false); await run(0.8);
    await tap(s.see().ring.position);
    for (let i = 0; i < 24; i++) { await run(0.15); if (s.see().phase === "show" || s.see().phase === "leave") all(`${level}/${nth} reward`); }
  }
  // Some things grow or spread when they move: waiting, and flown down onto the word, they stay in the picture all the same.
  const R = await import("../../next/games/spell-train-rules.js");
  for (const word of ["plant", "web", "dragon"]) {
    const round = R.makeRound(word, { gaps: 7, extra: 0, size: word.length });
    round.loose = round.blocks.filter((b) => !b.fixed).length;
    app.go("home"); await s.until(() => app.id === "home"); app.keep.put("gus", "cargo", { nth: app.keep.own("gus").harbour, level: app.keep.level("spell"), round, misses: 0 });
    app.go("it"); await s.ready(); await run(1.5);
    await tap(s.see().passenger.middle);
    for (let i = 0; i < 16; i++) { await run(0.15); all(`${word} acting`); }
    await s.fill(false); await run(0.8); row(word); await tap(s.see().ring.position);
    for (let i = 0; i < 24; i++) { await run(0.15); if (s.see().phase === "show" || s.see().phase === "leave") all(`${word} reward`); }
    await s.ready(); await run(1);
  }
  // The place and the machines, without what belongs to this word: how much there is to draw.
  const v = s.see(), his = new Set([...v.items.map((i) => i.mesh), v.passenger.group, v.pip.group, v.goal.group]), size = { triangles: 0, draws: 0 };
  const count = (o) => { if (!o.visible || his.has(o)) return; const a = o.geometry?.attributes.position; if (a) { size.draws++; size.triangles += ((o.geometry.index?.count ?? a.count) / 3) * (o.isInstancedMesh ? o.count : 1); } o.children.forEach(count); };
  count(stage.scene);
  log("SIZE", JSON.stringify(size));
  log("THINGS", things.join(" "));
  log("SEEN", bad.length ? "NOT whole: " + [...new Set(bad)].join("; ") : "all whole", JSON.stringify(small));
};
