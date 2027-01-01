// The whole workshop on one screen size: what matters is whole on it, and big enough. Prints one line per finding.
export default async ({ app, stage, run, tap, edges, log, wide, high }) => {
  const who = process.env.WHO || "gus"; if (who !== "gus") await app.go("workshop", { who });
  const g = app.now, w = g.w, V = g.robot.group.position.constructor, own = app.keep.own(who), found = [], needs = ["hat", "fan", "mop", "net", "jet", "sun", "bag", "lamp"], only = process.env.ONLY?.split(",");
  const worse = new Map(), worst = (key, out) => { const w = worse.get(key) || {}; for (const [k, v] of Object.entries(out)) if (v < (w[k] || 0)) w[k] = v; worse.set(key, w); };
  const check = (when, name, objects, { least = 0, edge = 4 } = {}) => { const b = edges(...objects), out = { left: b.left - edge, top: b.top - edge, right: wide - edge - b.right, bottom: high - edge - b.bottom }, bad = Object.entries(out).filter(([, v]) => v < 0).map(([k, v]) => `${k} ${Math.round(-v)}`); if (bad.length) worst(`${when}: ${name} cut off`, out); const size = Math.min(b.right - b.left, b.bottom - b.top); if (size < least) found.push(`${when}: ${name} only ${Math.round(size)} points`); return b; };
  const until = async (f, most = 60) => { for (let i = 0; i < most * 20 && !f(); i++) await run(0.05); if (!f()) throw new Error("waited in vain: " + f); };
  const start = async (job) => { own.stars = ["read", "spell", "count"].filter((x) => x !== job); await until(() => !g.body.busy && !g.hands.off && !g.hands.job && stage.spot(g.crate.getWorldPosition(new V()))[0] > 30); await run(0.5); own.trip = own.jobs; await tap(() => g.crate.getWorldPosition(new V()).setY(0.5)); await until(() => w.goal); };
  const him = [g.robot.nodes.head], corner = (x, y) => { const [a, b] = stage.spot(w.goal.body.localToWorld(new V(x, y, 0))); return { x: a, y: b }; };
  const star = (when) => { const a = corner(-0.6, 0.6), b = corner(0.6, -0.6), out = [a.x, a.y, wide - b.x, high - b.y].map(Math.round); if (Math.min(...out) < 2) found.push(`${when}: the star cut off ${-Math.min(...out)}`); if (b.x - a.x < 24) found.push(`${when}: the star only ${Math.round(b.x - a.x)} points`); };
  await run(1.5); check("free play, truck", "Gus", [g.robot.group]); check("free play, truck", "the lever", [g.lever], { least: 44 }); if (stage.spot(g.crate.getWorldPosition(new V()))[0] > 0) found.push("free play: the crate is there before he has unfolded him once");
  g.hands.go(1); await until(() => g.robot.whole === 1); await run(3); check("free play, robot", "Gus", [g.robot.group]); check("free play, robot", "the lever", [g.lever], { least: 44 }); check("free play, robot", "the crate", [g.crate], { least: 44 });
  // With all his presents: stickers, lamps, wings, and the pot of paint; standing, as a truck, and round the hall in the air.
  if (!only || only.includes("free")) {
    const keepsake = JSON.stringify(own); Object.assign(own, { stars: ["read", "spell", "count"], more: 13, gifts: ["siren", "paint", ...(who === "gus" ? ["jet"] : [])], done: 1 }); g.x.wear(); g.w.show(); await run(4);
    const all = (when) => { check(when, "Gus", [g.robot.group]); check(when, "the lever", [g.lever], { least: 44 }); check(when, "the crate", [g.crate], { least: 44 }); check(when, "the paint", [g.pot], { least: 44 }); const [a, b, c] = [g.crate, g.pot, g.lever].map((o) => edges(o)); for (const [n, p, q] of [["crate and paint", a, b], ["paint and lever", b, c], ["crate and lever", a, c]]) { const x = Math.min(p.right, q.right) - Math.max(p.left, q.left), y = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top); if (x > 4 && y > 4) found.push(`${when}: ${n} overlap ${Math.round(x)}`); } };
    all("with presents, robot"); let landed = who !== "gus"; if (!landed) g.x.flight(g.body, w.bits).then(() => (landed = true)); while (!landed) { await run(0.1); check("in the air", "Gus", [g.robot.group], { edge: 0 }); }
    await run(1); g.hands.go(0); await until(() => g.robot.whole === 0); await run(2.5); all("with presents, truck"); g.hands.go(1); await until(() => g.robot.whole === 1); await run(1.5); for (const k of Object.keys(own)) delete own[k]; Object.assign(own, JSON.parse(keepsake)); g.w.show(); await run(2);
  }
  if (!only || only.includes("read")) for (const level of [1, 5]) {
    app.keep.setLevel("read", level); let left = level < 4 ? needs.filter((x) => x !== "lamp") : [...needs], had = []; own.needs = []; let old = w.q;
    while (left.length || w.goal) {
      if (!w.goal) await start("read"); own.needs = [];
      await until(() => w.q && w.q !== old && w.tray?.items.length); await run(2.2); const q = (old = w.q), when = `read ${level}, ${q.right}`; had.push(q.right); left = left.filter((x) => x !== q.right);
      const boxes = w.tray.items.map((it) => check(when, "box " + it.name, [it.mesh], { least: 60 })); boxes.sort((a, b) => a.left - b.left).forEach((b, i) => i && b.left < boxes[i - 1].right - 6 && found.push(`${when}: boxes overlap ${Math.round(boxes[i - 1].right - b.left)}`));
      for (let i = 0; i < 12; i++) { check(when, "his head", him); if (w.need.seen) check(when, "the trouble", w.need.seen, { edge: 2 }); await run(0.16); } star(when);
      const it = w.tray.items.find((x) => x.name === q.right), n = w.goal.n; await tap(() => it.mesh.localToWorld(new V(0, 0.4, 0.45))); await until(() => !w.goal || w.goal.n > n || w.goal.n === 0); if (w.goal?.n === 3) { await until(() => !w.goal); own.stars = ["spell", "count"]; } if (had.length > 40) { log("STILL", left.join(" "), "| had", had.join(" ")); break; }
    }
  }
  if (!only || only.includes("spell")) for (let level = 1; level <= 7; level += 2) {
    app.keep.setLevel("spell", level); await start("spell"); await until(() => w.now && w.tray?.items.some((x) => !x.fixed)); await run(2.2); const when = `spell ${level}, ${w.now.word}`;
    check(when, "Gus", [g.robot.group]); for (const it of w.tray.items) check(when, "letter " + it.name, [it.mesh], { least: 36 }); w.now.ropes.visible = false; check(when, "the frames", [w.now.rail]); // Its cables go up out of the picture.
    const need = () => w.tray?.slots.find((s) => !s.item && !s.off); while (w.goal && need()) { const s = need(), it = w.tray.items.find((x) => !x.fixed && !x.slot && x.name === s.want); await tap(() => it.mesh.localToWorld(new V(0, 0.4, 0.3))); await run(1.2); }
    await until(() => g.robot.whole === 1); await run(0.4); check(when + " standing", "his head", him); star(when); w.goal.n = 3; await until(() => !w.goal, 120).catch((e) => found.push(when + ": " + e.message)); own.stars = ["read", "count"];
  }
  if (!only || only.includes("count")) for (let level = 1; level <= 7; level += 2) {
    app.keep.setLevel("count", level); await start("count"); await until(() => w.plate?.()); await run(2); const q = w.q, when = `count ${level}, ${q.do} ${q.n}`;
    for (const [n, o, least] of [["the card", w.plate(), 60], ["the bucket", w.pail, 50], ["the lever", g.lever, 40]]) check(when, n, [o], { least }); if (q.do === "tens") check(when, "the ten", [w.rack], { least: 20 }); check(when, "his head", him); check(when, "his arms", ["L", "R"].map((s) => ["arm", "swing", "shoulder"].map((n) => g.robot.nodes[n + s]).find(Boolean))); star(when);
    const now = () => w.count(); for (let k = 0; k < 40 && now() !== q.n; k++) { now() < q.n ? await tap(() => (q.n > 20 && q.n - now() > 9 ? w.rack.getWorldPosition(new V()) : w.pail.getWorldPosition(new V()).setY(0.6))) : await tap(() => w.hole(now() - 1)); await run(0.3); } await run(0.6); w.goal.n = 2; await tap(() => g.lever.children[0].localToWorld(new V(0, 0, 1.12))); await until(() => !w.goal, 60).catch((e) => found.push(when + ": " + e.message)); own.stars = ["read", "spell"];
  }
  for (const [k, o] of worse) found.push(`${k} ${Object.entries(o).map(([a, b]) => a + " " + Math.round(-b)).join(", ")}`);
  for (const f of [...new Set(found)]) console.log("SEEN", f); console.log("SEEN", found.length ? "" : "all whole");
};
