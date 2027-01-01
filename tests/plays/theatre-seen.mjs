// The theatre on one screen size: what matters is whole on it, and big enough to touch. Prints one line per finding.
export default async ({ app, run, tap, edges, log, wide, high, env }) => {
  const found = new Set(), P = () => app.now.probe(), V = app.stage.camera.position.constructor;
  const until = async (f) => { for (let i = 0; i < 800 && !f(); i++) await run(0.05); if (!f()) throw new Error("waited in vain: " + f); };
  const check = (when, name, box, least = 0) => { const out = Math.round(Math.max(-box.left, -box.top, box.right - wide, box.bottom - high)); if (out > 0) found.add(`${when}: ${name} cut off ${out}`); const size = Math.min(box.right - box.left, box.bottom - box.top); if (size < least) found.add(`${when}: ${name} only ${Math.round(size)} points`); };
  const spot = (x, y, z) => app.stage.spot(new V(x, y, z));
  // The robot's box never meets the box of a choice, of the word or of the star.
  const meets = (a, b) => Math.min(a.right, b.right) > Math.max(a.left, b.left) && Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top);
  const clear = (when) => {
    const p = P(), pip = edges(p.pip.group), [ax, ay] = spot(-0.56, 4.86, 0.93), [bx, by] = spot(0.56, 3.78, 0.93);
    for (const it of p.items) if (meets(pip, edges(it.mesh))) found.add(`${when}: the robot is on ${it.fig.said}`);
    for (const x of p.places) if (meets(pip, edges(x.g))) found.add(`${when}: the robot is on the ${x.name}`);
    if (p.card && meets(pip, edges(p.card.g))) found.add(`${when}: the robot is on the word`);
    if (meets(pip, { left: ax, top: ay, right: bx, bottom: by })) found.add(`${when}: the robot is on the star`);
    check(when, "the robot", pip);
  };
  // The first visit: he fetches the thing and goes back to his place.
  app.go("it"); await until(() => app.guide.finger?.down); await tap(app.guide.finger); await until(() => app.now?.probe && P().q && !P().q.example && !P().busy && P().items.length === 3); await run(1.6); clear("after the first visit");
  app.go("home"); await run(0.3);
  for (const level of (env.LEVELS || "1 6 7").split(" ").map(Number)) {
    app.keep.setLevel("read", level); app.go("home"); await run(0.2); app.go("it"); await until(() => app.now?.probe);
    for (let k = 0; k < 3; k++) {
      await until(() => !P().busy && P().items.some((i) => !i.gone)); await run(1.4);
      const p = P(), q = p.q, when = `level ${level}, ${q.item}`;
      for (const it of p.items) check(when, "choice " + it.fig.said, edges(it.mesh), 44);
      const boxes = p.items.map((it) => edges(it.mesh)); boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => { if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 6 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 6) found.add(when + ": two choices overlap"); }));
      clear(when);
      p.places.forEach((x) => check(when, "place " + x.name, edges(x.g), 30));
      const card = edges(p.card.g); check(when, "the card", card, 56); if (card.right - card.left < 120) found.add(`${when}: the card is narrow`);
      for (const c of p.items.map((it) => edges(it.mesh))) if (Math.min(c.right, card.right) - Math.max(c.left, card.left) > 6 && Math.min(c.bottom, card.bottom) - Math.max(c.top, card.top) > 6) found.add(when + ": the card covers a choice");
      const [ax, ay] = spot(-0.45, 4.75, 0.93), [bx, by] = spot(0.45, 3.85, 0.93); check(when, "the star", { left: ax, top: ay, right: bx, bottom: by }, 24);
      const it = p.items.find((x) => x.i === q.right);
      await tap(() => it.mesh.position.clone().setY(it.mesh.position.y + 0.8));
      if (q.kind === 3) { await run(0.4); await tap(() => p.places[q.at].g.position.clone().setY(0.8)); }
      await until(() => P().figs.length && P().curtain > 0.9); await run(0.5);
      for (const f of P().figs) if (f.g.visible && f.g.parent === P().th.group && f.g.scale.x > 0.9) check(when + " show", f.said || "the actor", edges(f.g), 24);
      await until(() => P().q !== q || !P().items.length);
    }
  }
  for (const f of found) console.log("SEEN", f); log(found.size ? "SEEN some" : "SEEN all whole");
};
