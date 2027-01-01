// The stranger's first visit: a tap every 0.4 s from half a second on, always on the same three crates, then nothing. He must never be stuck. Prints one line per finding, then WILD.
import { solver } from "./bridge-solve.mjs";
export default async (t) => {
  const { app, stage, run, tap, log, wide, high, env } = t, s = solver(t), found = [], lines = [], P = s.P;
  const say = app.sound.say; app.sound.say = (x) => (lines.push([stage.time, x]), say.call(app.sound, x));
  const check = (ok, what) => { if (!ok) found.push(what); }, heard = () => lines.map((l) => l[1]);
  const at0 = stage.time, note = (what) => env.LOUD && log("WILD ..", (stage.time - at0).toFixed(1), what, P().phase, s.end(), P().q.n);
  app.go("home"); await run(0.3); delete app.keep.data.seen["bridge:watch"]; app.keep.put("gus", "waits", null); app.keep.setLevel("count", +(env.LEVEL || 1), true);
  lines.length = 0; app.go("it"); await s.until(() => app.now?.probe); await run(0.5);
  const at = [[195, 505], [105, 600], [292, 600]].map(([x, y]) => ({ x: (x * wide) / 390, y: (y * high) / 664 }));
  for (let i = 0; i < 60; i++) { await tap(at[i % 3]); await run(0.34); if (i === 8) check(P().watch && P().laid.every((b) => b.len === 1), `a crate landed during the example: ${P().laid.map((b) => b.len)}`); }
  note("tapped");
  check(heard().includes("Now you!"), `the example never came: ${heard().slice(0, 8)}`);
  await s.until(() => P().phase === "build" && P().truck.speed === 0, 30); await run(1);
  // Now he only looks: it is said and shown twice, and at the third time the one too many hops home.
  // The 3 goes on only where it is one too many: until then what fits below it.
  for (let i = 0; i < 8 && s.end() <= P().q.n; i++) { const left = P().q.n - s.end(); if (!left) await s.off(); else await tap(P().shelf.find((x) => x.len === (left < 3 ? 3 : left > 3 ? 2 : 1))); await run(0.8); }
  check(s.end() > P().q.n, `could not build too long: ${s.end()} of ${P().q.n}`);
  note("too long");
  const long = s.end(), n = P().q.n; lines.length = 0;
  await run(8.8); check(heard().includes("Too many!") && s.end() === long, `the first help: ${heard()} and ${s.end()} of ${n}`);
  for (let i = 0; i < 240 && s.end() > n; i++) await run(0.05); check(s.end() <= n, `left alone, still ${s.end()} in a gap of ${n}`);
  note("room again");
  // Too long once more, and now he does not wait but taps on and on: by the third tap the one too many is home.
  for (let i = 0; i < 8 && s.end() <= n; i++) { const left = n - s.end(); if (!left) await s.off(); else await tap(P().shelf.find((x) => x.len === (left < 3 ? 3 : left > 3 ? 2 : 1))); await run(0.8); }
  check(s.end() > n, `could not build too long again: ${s.end()} of ${n}`);
  let taps = 0; for (; taps < 5 && s.end() > n; taps++) { await tap(P().shelf.find((x) => x.has)); await run(0.5); }
  check(taps === 3, `tapping on, there was room after ${taps} taps`);
  note("room after tapping");
  const q = P().q; await s.build(); if (P().phase === "build") await s.push(); await s.until(() => P().q !== q, 60);
  note("finished");
  // Full, and crates tapped at once and again: the push is asked for once, not three times.
  await s.ready(); lines.length = 0; await s.build(); for (let i = 0; i < 4; i++) { if (P().phase !== "build") break; await tap(P().shelf.find((x) => x.has)); await run(0.1); }
  await run(1);
  for (const [i, [when, line]] of lines.entries()) for (const [later, other] of lines.slice(i + 1)) if (line === other && / |!/.test(line) && later - when < 4) found.push(`“${line}” twice within ${(later - when).toFixed(1)} s`);
  for (const f of [...new Set(found)]) log("WILD", f); log("WILD", found.length ? "" : "never stuck");
};
