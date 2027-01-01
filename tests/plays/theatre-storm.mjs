// A three-year-old, only worse: taps, pulls, two fingers, a hand on the screen, long nothing, away and back, at every level.
// Afterwards a whole star must still work, at home it must be quiet, and ten visits must leave nothing behind. SEED=1 STEPS=200; prints CALM.
export default async ({ app, stage, run, tap, drag, hold, log, wide, high, env }) => {
  let seed = +(env.SEED || 1) * 7919; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647), pick = (l) => l[Math.floor(rnd() * l.length)], done = {};
  const V = stage.camera.position.constructor, P = () => app.now?.probe?.(), noise = [], s0 = { ...app.sound }; for (const k of ["play", "say", "letter"]) app.sound[k] = (x, ...a) => (noise.push(x), s0[k](x, ...a));
  const come = async () => { app.go("it"); for (let j = 0; j < 300 && !P()?.q; j++) await run(0.05); if (!P()?.q) throw new Error("does not come back"); };
  const leave = async (long) => { app.go("home"); for (let j = 0; j < 100 && app.id !== "home"; j++) { await new Promise((f) => setTimeout(f, 2)); await run(0.05); } if (app.id !== "home") throw new Error("does not get home"); /* The app waits one real tick on the way. */ await run(0.1); noise.length = 0; await run(long); if (noise.length) throw new Error("he is at home and still hears " + noise.join()); };
  const things = () => { const p = P(); if (!p) return []; return [...p.items.map((i) => i.mesh.position), ...p.places.map((x) => x.g.position), ...p.th.footAt, ...p.th.guests.map((g) => g.g.getWorldPosition(new V())), new V(0, 4.3, 0.95), ...(p.card ? [p.card.g.position] : []), p.pip.group.position]; };
  const point = () => { const t = rnd() < 0.7 && things(); if (t && t.length) { const [x, y] = stage.spot(pick(t).clone().setY(pick(t).y + rnd() * 0.8)); if (x > 1 && y > 1 && x < wide - 1 && y < high - 1) return { x, y }; } return { x: 2 + rnd() * (wide - 4), y: 2 + rnd() * (high - 4) }; };
  const finite = () => stage.scene.traverse((o) => { if (![...o.position.toArray(), ...o.quaternion.toArray(), ...o.scale.toArray()].every(Number.isFinite)) throw new Error("not a number in " + (o.name || o.type)); });
  const KINDS = { tap: 40, pull: 25, two: 8, hand: 4, wait: 9, away: 3, level: 4, off: 3 }, sum = Object.values(KINDS).reduce((a, b) => a + b);
  for (let i = 0; i < +(env.STEPS || 200); i++) {
    let k = rnd() * sum, kind = "tap"; for (const [n, v] of Object.entries(KINDS)) if ((k -= v) < 0) { kind = n; break; } done[kind] = (done[kind] || 0) + 1;
    if (kind === "tap") await tap(point());
    if (kind === "pull") await drag(point(), point(), 0.15 + rnd() * 0.8);
    if (kind === "two") { const a = await hold(point(), 1); await run(rnd() * 0.3); const b = await hold(point(), 2); for (let j = 0; j < 12; j++) { a.to(point()); b.to(point()); await run(0.03); } if (rnd() < 0.5) { await a.off(); await b.off(); } else { await b.off(); await a.off(); } }
    if (kind === "hand") { const all = []; for (let f = 1; f <= 5; f++) all.push(await hold(point(), f)); await run(0.4); for (const f of all) await f.off(); }
    if (kind === "off") { const f = await hold(point()); f.to(point()); await run(0.1); await f.off("pointercancel"); }
    if (kind === "wait") await run(1 + rnd() * 9);
    if (kind === "away") { await leave(rnd() < 0.5 ? 0.2 : 5); await come(); }
    if (kind === "level") app.keep.setLevel("read", 1 + Math.floor(rnd() * 7));
    await run(rnd() * 0.7); finite();
  }
  // A whole star after all that: the right one each time.
  const before = app.keep.stars("gus", "theatre"); let cards = 0;
  for (; cards < 9 && app.keep.stars("gus", "theatre") === before; cards++) {
    for (let j = 0; j < 600 && (P().busy || !P().items.some((i) => !i.gone)) && app.keep.stars("gus", "theatre") === before; j++) await run(0.05);
    if (app.keep.stars("gus", "theatre") !== before) break;
    const p = P(), q = p.q, it = p.items.find((x) => x.i === q.right); if (!it) throw new Error("no right one to take: " + q.item);
    await tap(() => it.mesh.position.clone().setY(it.mesh.position.y + 0.8)); if (q.kind === 3) { await run(0.4); await tap(() => p.places[q.at].g.position.clone().setY(0.8)); }
    for (let j = 0; j < 600 && P().q === q && app.keep.stars("gus", "theatre") === before; j++) await run(0.05);
  }
  if (app.keep.stars("gus", "theatre") === before) throw new Error("no star after " + cards + " right ones: " + P().q.item + " " + P().goal.n);
  await run(3);
  const count = () => { let n = 0; stage.scene.traverse(() => n++); return n; }, sizes = [];
  for (let i = 0; i < 10; i++) { await leave(0.3); sizes.push(count() + "/" + stage.steps.size); await come(); await run(rnd() * 4); }
  await leave(6);
  if (new Set(sizes.slice(1)).size > 1) throw new Error("something piles up: " + sizes.join(" "));
  log("CALM", JSON.stringify(done), "| cards to the star", cards, "| parts/clocks at home", sizes[9]);
};
