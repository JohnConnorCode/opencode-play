// A three-year-old, only worse, at the lab: taps and pulls on everything, two fingers, long nothing, away and back. Then a whole goal must still be possible,
// nothing is ever not a number and nothing piles up. PLAIN=1 SEED=1 STEPS=220 node scripts/play.mjs next/games/lab.js tests/plays/lab-storm.mjs out 390 664     Prints CALM.
import { lab } from "./lab-first.mjs";
export default async (p) => {
  const { app, stage, run, tap, drag, hold, log, wide, high, env } = p, s = lab(p);
  let seed = +(env.SEED || 1) * 7919; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647), done = {};
  app.go("it"); await run(0.3); await s.until(() => app.now?.see);
  const point = () => {
    const live = [...app.touch.things].filter((t) => !t.off?.() && t.at());
    if (live.length && rnd() < 0.75) { const [x, y] = stage.spot(live[Math.floor(rnd() * live.length)].at()); if (x > 1 && y > 1 && x < wide - 1 && y < high - 1) return { x, y }; }
    return { x: 2 + rnd() * (wide - 4), y: 2 + rnd() * (high - 4) };
  };
  const sane = () => stage.scene.traverse((o) => { if (!Number.isFinite(o.position.x + o.position.y + o.position.z + o.quaternion.w + o.scale.x)) throw new Error("not a number in " + o.type); });
  const away = async () => { app.go("home"); for (let j = 0; j < 400 && app.id !== "home"; j++) await run(0.05); await run(1); app.go("it"); await run(0.3); await s.until(() => app.now?.see); };
  const KINDS = { tap: 44, pull: 28, two: 7, wait: 10, away: 2, off: 4 }, sum = Object.values(KINDS).reduce((a, b) => a + b);
  for (let i = 0; i < +(env.STEPS || 220); i++) {
    let k = rnd() * sum, kind = "tap"; for (const [n, v] of Object.entries(KINDS)) if ((k -= v) < 0) { kind = n; break; }
    done[kind] = (done[kind] || 0) + 1;
    if (kind === "tap") await tap(point());
    if (kind === "pull") await drag(point(), point(), 0.15 + rnd() * 0.8);
    if (kind === "two") { const a = await hold(point(), 1), b = await hold(point(), 2); for (let j = 0; j < 8; j++) { a.to(point()); b.to(point()); await run(0.03); } await a.off(); await b.off(); }
    if (kind === "off") { const f = await hold(point()); f.to(point()); await run(0.1); await f.off("pointercancel"); }
    if (kind === "wait") await run(1 + rnd() * 9);
    if (kind === "away") await away();
    await run(rnd() * 0.7); if (i % 10 === 0) sane();
  }
  const count = () => { let all = 0; stage.scene.traverse(() => all++); return { clocks: stage.steps.size, touches: app.touch.things.size, all }; };
  await s.goal(); sane();
  await away(); await run(3); const a = count();
  for (let i = 0; i < 6; i++) await away();
  await run(3); const b = count();
  if (b.clocks > a.clocks || b.touches > a.touches || b.all > a.all + 12) throw new Error("it grows: " + JSON.stringify(a) + " → " + JSON.stringify(b));
  log("CALM", JSON.stringify(done), "| stars", app.keep.stars("gus", "lab"), "| stage", JSON.stringify(a), "→", JSON.stringify(b));
};
