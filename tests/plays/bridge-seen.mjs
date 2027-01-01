// Every level on one screen size: what matters is whole on it, big enough, and nothing covers it. Prints one line per finding.
import { solver } from "./bridge-solve.mjs";
export default async (t) => {
  const { app, stage, run, picture, edges, log, wide, high, env } = t, s = solver(t), found = [];
  app.keep.once("bridge:watch");
  for (const level of (env.LEVELS || "1 2 3 4 5 6 7 8 9").split(" ").map(Number)) {
    app.go("home"); await run(0.2); app.keep.setLevel("count", level, true); app.go("it"); await s.until(() => app.now?.probe); await run(1); await s.ready(); await run(0.8);
    const p = s.P(), when = `level ${level} (${p.q.do} ${p.q.n})`, V = p.car.position.constructor, top = p.view.top;
    const whole = (name, b, { above = high } = {}) => { const out = [["left", -b.left], ["top", -b.top], ["right", b.right - wide], ["bottom", b.bottom - above]].filter(([, v]) => v > 3).map(([k, v]) => `${k} ${Math.round(v)}`); if (out.length) found.push(`${when}: ${name} cut off or covered: ${out.join(", ")}`); };
    const spot = (x, y, z) => { const [a, b] = stage.spot(new V(x, y, z)); return { left: a, right: a, top: b, bottom: b }; };
    whole("Gus", edges(p.car), { above: top });
    for (const o of p.signs) { const b = edges(o); whole("a sign", b, { above: top }); if (b.left < 66 && b.top < 66) found.push(`${when}: a sign under the home button`); if (p.signs.indexOf(o) < p.q.signs.length && b.bottom - b.top < 30) found.push(`${when}: a sign only ${Math.round(b.bottom - b.top)} high`); }
    whole("the far end of the bridge", spot(p.q.n + 0.4, -0.9, 0.7), { above: top });
    whole("the near end of the bridge", spot(-0.3, -0.9, 0.7), { above: top });
    const g = p.goal.body, c = [g.localToWorld(new V(-0.6, 0.6, 0)), g.localToWorld(new V(0.6, -0.6, 0))].map((v) => stage.spot(v));
    whole("the star", { left: c[0][0], top: c[0][1], right: c[1][0], bottom: c[1][1] }, { above: top });
    for (const b of p.shelf) {
      whole("a beam on the shelf", { left: b.x - b.w / 2, right: b.x + b.w / 2, top: b.y - b.h / 2, bottom: b.y + b.h / 2 }, { above: high - 20 });
      if (b.len < 10 ? b.one < Math.min(68, (wide - 16) / 6) : b.w < Math.min(wide * 0.7, 300)) found.push(`${when}: a block of the ${b.len} only ${Math.round(b.one)} wide`);
      if (b.h < 44) found.push(`${when}: the ${b.len} only ${Math.round(b.h)} high`);
    }
    for (const [i, a] of p.shelf.entries()) for (const b of p.shelf.slice(i + 1)) if (Math.abs(a.x - b.x) < (a.w + b.w) / 2 - 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2 - 2) found.push(`${when}: beams ${a.len} and ${b.len} overlap`);
    if (env.PICTURES) picture("level " + level);
    await s.build(); if (env.PICTURES) picture("built " + level); await s.push(); await run(1.2); whole("Gus on the bridge", edges(p.car), { above: top }); await s.until(() => s.P().q !== p.q);
  }
  for (const f of [...new Set(found)]) log("SEEN", f); log("SEEN", found.length ? "" : "all whole");
};
