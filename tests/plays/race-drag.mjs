// One whole run with nothing but drags of one kind, begun anywhere on the picture, never on the truck: HOW=plain wobbly short slow two palm. The truck goes where the finger meant, never leaves the road, never jumps, and lifting the finger makes no answer sooner. Prints DRAG {…}.
import { WALLS } from "../../next/games/race-rules.js";
export default async ({ app, stage, run, hold, log, wide, high, env }) => {
  const how = env.HOW || "plain", w = () => app.now.state(), bad = (what) => { throw new Error(`${how}: ${what} | ${JSON.stringify({ ...w(), q: undefined, had: undefined })}`); };
  let seed = 7919 * +(env.SEED || 1); const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const until = async (f, most, what) => { for (let i = 0; i < most * 20 && !f(); i++) await run(0.05); if (!f()) bad("waited in vain: " + what); };
  if (env.LEVEL) app.keep.setLevel("count", +env.LEVEL, true); app.keep.once("gus:race"); app.go("home"); await run(0.3); app.go("it"); await run(1.5);
  let x = w().x, far = 0, leap = 0; const watch = (dt) => { if (app.id !== "it") return; const n = w().x; far = Math.max(far, Math.abs(n)); if (w().state !== "between" && dt) leap = Math.max(leap, Math.abs(n - x)); x = n; }; stage.steps.add(watch);
  const one = () => Math.abs(stage.spot(app.now.spot(2))[0] - stage.spot(app.now.spot(1))[0]); // So many points are one lane.
  const free = (dx) => { for (;;) { const p = { x: 20 + rnd() * (wide - 40), y: 60 + rnd() * (high - 90) }, [a, b] = stage.spot(app.now.spot(w().lane + 1)); if (p.x + dx > 6 && p.x + dx < wide - 6 && Math.hypot(p.x - a, p.y - b) > 90) return p; } };
  /** So far to the side, as such a child does it. */
  async function pull(dx) {
    const pieces = how === "short" ? Math.ceil(Math.abs(dx) / 34) : 1, steps = how === "slow" ? 60 : 12;
    const other = how === "two" ? await hold({ x: 24, y: high - 30 }, 9) : how === "palm" ? await hold({ x: wide - 30, y: high - 40, wide: 140 }, 9) : null; // Wider than 110 points: a hand that lies there.
    for (let i = 0; i < pieces; i++) {
      const way = dx / pieces, from = free(way), f = await hold(from, i + 1);
      for (let n = 1; n <= steps; n++) { const j = how === "wobbly" && n < steps ? (n % 2 ? 4 : -4) : 0; f.to({ x: from.x + (way * n) / steps + j, y: from.y + j }); if (other && n === 6) other.to({ x: how === "two" ? 26 : wide - 60, y: high - 34 }); await run(0.04); }
      await f.off();
    }
    await other?.off();
  }
  const tries = [], tried = app.keep.tried; app.keep.tried = (t) => (tries.push(t.right), tried.call(app.keep, t));
  if (w().state === "start") await pull(40);
  for (let k = 1; k <= WALLS; k++) {
    if (rnd() < 0.7) { await until(() => w().state === "drive", 20, "no road"); await run(0.8); if (w().state === "drive") await pull((rnd() - 0.5) * 2 * one()); } // He plays about on the way.
    await until(() => w().state === "wall" && !w().busy, 30, "no wall"); if (w().k !== k) bad("the wrong wall"); await run(0.5); if (w().state !== "wall") bad("it chose without him");
    const at = w().lane + 1, to = w().q.right;
    if (at === to) { const aside = to === 2 ? -1 : 1; await pull(aside * one()); await pull(-aside * one()); } else await pull((to - at) * one()); // It stands there already: aside and back.
    { const t0 = stage.time; await run(0.35); if (w().state !== "wall") bad("lifting the finger made it sooner"); if (w().lane + 1 !== to) bad(`meant tower ${to}, stands before ${w().lane + 1}`); await until(() => w().state !== "wall", 3, "it does not go by itself"); if (stage.time - t0 < 1) bad("lifting the finger made it sooner"); }
    await until(() => w().k > k || w().busy, 8, "not through"); if (w().busy || tries.at(-1) !== true || tries.length !== k) bad("a wrong tower: " + tries);
  }
  await until(() => w().state === "done", 60, "no finish"); stage.steps.delete(watch); app.keep.tried = tried;
  if (far > 2.6) bad("off the road: " + far); if (leap > 0.75) bad("it jumped: " + leap); if (w().good !== WALLS) bad("not all his own: " + w().good);
  log("DRAG", JSON.stringify({ how, far: +far.toFixed(2), leap: +leap.toFixed(2), good: w().good, seconds: Math.round(stage.time) }));
};
