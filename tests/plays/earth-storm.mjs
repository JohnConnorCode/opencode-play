// A three-year-old, only worse, on the Earth: taps, pulls, two fingers, a whole hand, long nothing, away and back, at every level.
// Afterwards a find must still be possible, and coming and going leaves nothing behind. SEED=1 STEPS=220; prints CALM when all is well.
export default async (p) => {
  const { app, stage, run, tap, drag, hold, log, wide, high, env } = p;
  let seed = +(env.SEED || 1) * 7919; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647), steps = +(env.STEPS || 220), done = {};
  const ready = async () => { for (let i = 0; i < 200 && !(app.id === "earth" && app.now?.world); i++) await run(0.1); if (!app.now?.world) throw new Error("the Earth does not open"); };
  if (app.id !== "earth") app.go("earth"); await ready(); await run(1);
  const g = () => app.now;
  const thing = () => {
    const x = g().world.all.filter((o) => o.shown && o.near() > 0.3), list = [...x.map((o) => o.where()), g().sunAt.position, g().moonAt.position, g().stray.position.clone().setY(g().stray.position.y + 0.3), g().wish.position];
    return list[Math.floor(rnd() * list.length)];
  };
  const point = () => { if (rnd() < 0.6) { const [x, y] = stage.spot(thing()); if (x > 1 && y > 1 && x < wide - 1 && y < high - 1) return { x, y }; } return { x: 2 + rnd() * (wide - 4), y: 2 + rnd() * (high - 4) }; };
  const sane = () => stage.scene.traverse((o) => { if (!Number.isFinite(o.position.x + o.position.y + o.position.z + o.quaternion.w + o.scale.x)) throw new Error("not a number in " + o.type); });
  const away = async (long) => { app.go("home"); await run(0.1); for (let j = 0; j < 40 && app.id !== "home"; j++) await run(0.05); if (app.id !== "home") throw new Error("does not get home"); await run(long); app.go("earth"); await ready(); };
  const KINDS = { tap: 40, pull: 25, two: 8, hand: 4, wait: 9, away: 2, level: 4, off: 3, ask: 6 }, sum = Object.values(KINDS).reduce((a, b) => a + b);
  for (let i = 0; i < steps; i++) {
    let k = rnd() * sum, kind = "tap"; for (const [n, v] of Object.entries(KINDS)) { if ((k -= v) < 0) { kind = n; break; } } done[kind] = (done[kind] || 0) + 1;
    if (kind === "tap") await tap(point());
    if (kind === "pull") await drag(point(), point(), 0.15 + rnd() * 0.8);
    if (kind === "two") { const a = await hold(point(), 1); await run(rnd() * 0.3); const b = await hold(point(), 2); for (let j = 0; j < 12; j++) { a.to(point()); b.to(point()); await run(0.03); } await b.off(); await a.off(); }
    if (kind === "hand") { const all = []; for (let f = 1; f <= 5; f++) all.push(await hold(point(), f)); await run(0.4); for (const f of all) await f.off(); }
    if (kind === "off") { const f = await hold(point()); f.to(point()); await run(0.1); await f.off("pointercancel"); }
    if (kind === "wait") await run(1 + rnd() * 8);
    if (kind === "away") await away(rnd() < 0.5 ? 0.1 : 3);
    if (kind === "level") app.keep.setLevel("know", 1 + Math.floor(rnd() * 4));
    if (kind === "ask") g().ask();
    await run(rnd() * 0.6); if (i % 10 === 0) sane();
  }
  // Still in one piece: nothing hangs, and a find can be made.
  await run(12); app.keep.setLevel("know", 1);
  for (let i = 0; i < 300 && g().busy(); i++) await run(0.1);
  if (g().busy()) throw new Error("it stays busy: " + g().busy());
  if (!g().question()) g().ask();
  for (let i = 0; i < 300 && !(g().question() && !g().busy()); i++) await run(0.1);
  if (!g().question()) throw new Error("no more questions");
  sane();
  const count = () => { let all = 0; stage.scene.traverse(() => all++); return { top: stage.scene.children.length, clocks: stage.steps.size, touches: app.touch.things.size, all }; };
  await away(0.2); await run(3); const a = count();
  for (let i = 0; i < 6; i++) await away(0.2 + rnd());
  await run(3); const b = count();
  if (b.top > a.top || b.clocks > a.clocks || b.touches > a.touches || b.all > a.all + 20) throw new Error("it grows: " + JSON.stringify(a) + " → " + JSON.stringify(b));
  log("CALM", JSON.stringify(done), "| stars", app.keep.stars("earth"), "| stage", JSON.stringify(a), "→", JSON.stringify(b));
};
