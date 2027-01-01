// A child who only taps, never drags: every level, rack to bridge and back, fast taps, the push; and what is said when he then does nothing.
// LEVELS="3 8"; PICTURES=1 draws the long bridge and the feast. Prints one line per finding, then TAPPED.
import { solver } from "./bridge-solve.mjs";
export default async (t) => {
  const { app, stage, run, tap, picture, log, env, wide, high } = t, s = solver(t), found = [], lines = [];
  const say = app.sound.say, P = s.P;
  app.sound.say = (x) => (lines.push(x), say.call(app.sound, x));
  app.keep.once("bridge:watch");
  const slot = (len) => P().shelf.find((x) => x.len === len);
  const lay = async (len, after = 0.8) => { await tap(slot(len)); await run(after); };
  const takeOff = async (after = 0.8) => { await tap(() => { const b = P().laid.at(-1); return [b.x, b.y, 0.6]; }); await run(after); };
  const quiet = async () => { lines.length = 0; await run(8.6); return lines.join(" "); };
  // Every corner of every beam that lies is in the picture; while the camera is near the far end, of the last one.
  const inside = (when) => { const V = P().car.position.constructor; for (const b of P().peeking ? P().laid.slice(-1) : P().laid) for (const [u, v] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) { const c = Math.cos(b.a), si = Math.sin(b.a), x = (u * b.len) / 2, y = (v * 0.65) / 2, [px, py] = stage.spot(new V(b.x + c * x - si * y, b.y + si * x + c * y, 0.65)); if (px < -3 || py < -3 || px > wide + 3 || py > high + 3) found.push(`${when}: the beam of ${b.len} leaves the picture at ${Math.round(px)},${Math.round(py)}`); } };
  for (const level of (env.LEVELS || "1 3 4 5 7 8").split(" ").map(Number)) {
    app.go("home"); await run(0.2); app.keep.setLevel("count", level, true); app.go("it"); await s.until(() => app.now?.probe); await run(1); await s.ready(); await run(0.8);
    const when = () => `level ${level} (${P().q.do} ${P().q.n})`, sign = P().q.signs.length && P().q.do !== "tens";
    // Too long first: the beams that lie go off one tap each, then the longest until it is over.
    while (P().laid.length && !P().laid.at(-1).fixed) await takeOff();
    if (P().q.do !== "less") {
      const n = P().q.n, words = [];
      for (let i = 0; i < 40 && s.end() <= n; i++) {
        const left = n - s.end(), fit = P().shelf.filter((x) => x.has).map((x) => x.len), over = Math.max(...fit), len = over > left ? over : (fit.filter((l) => l < left).sort((a, b) => b - a)[0] ?? over), before = P().laid.length;
        lines.length = 0; await lay(len); words.push(lines.join(" "));
        if (P().laid.length !== before + 1) { found.push(`${when()}: a tap on the ${len} laid nothing at ${s.end()}`); break; }
        if (len === 1 && sign && slot(1).has) found.push(`${when()}: the cube is in the rack again right after he used it`);
      }
      if (words.some((w) => !w)) found.push(`${when()}: a beam was laid and no number said: ${words.join(" / ")}`);
      if (s.end() > n) {
        inside(when()); await run(2.5); inside(when() + " settled"); if (env.PICTURES) picture("long " + level);
        const laid = s.end(); await lay(P().shelf.find((x) => x.has).len);
        if (s.end() !== laid) found.push(`${when()}: more was laid on a bridge that is too long`);
        const q = await quiet(); if (!q.startsWith("Too many!") || /Push|Build/.test(q) || s.end() !== laid) found.push(`${when()}: too long and quiet, it says “${q}”, ${laid} and then ${s.end()}`);
        await takeOff();
        if (s.end() >= laid) found.push(`${when()}: a tap did not take the long beam off`);
      }
      while (s.end() > n) await takeOff();
    }
    // Short: the task or the number, never the push.
    while (P().laid.length && !P().laid.at(-1).fixed) await takeOff();
    const short = await quiet(); if (/Push|Too/.test(short)) found.push(`${when()}: not enough and quiet, it says “${short}”`);
    // Right, by taps only, as fast as a child can.
    for (let i = 0; i < 60 && s.end() < P().q.n; i++) { const l = s.best(); if (l) await lay(l, 0.05); else await takeOff(0.05); }
    lines.length = 0; await run(1.5);
    if (s.end() !== P().q.n) found.push(`${when()}: fast taps made ${s.end()}`);
    if (!lines.includes("Push Gus!") || lines.includes("Build the bridge!")) found.push(`${when()}: right, and it says “${lines.join(" ")}”`);
    const q = P().q; if (P().phase === "build") await s.push(); await s.until(() => P().q !== q || P().party > 0, 60);
    await s.until(() => P().q !== q, 60); await s.ready();
  }
  // Three rounds right make a star, with a feast, and the next canyon is another.
  app.go("home"); await run(0.2); app.keep.setLevel("count", 3, true); delete app.keep.own("gus").part; app.go("it"); await s.until(() => app.now?.probe); await run(1); await s.ready();
  const was = P().kind, stars = app.keep.stars("gus"); let feast = 0;
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 60 && s.end() !== P().q.n; j++) { const l = s.best(); if (s.end() < P().q.n && l) await lay(l, 0.3); else await takeOff(0.3); }
    await run(0.8); const q = P().q; await s.push();
    await s.until(() => P().party > 0 || P().q !== q, 60);
    if (P().party > 0 && !feast++) { await run(1); if (env.PICTURES) picture("feast"); }
    await s.until(() => P().q !== q, 60); await s.ready();
  }
  if (app.keep.stars("gus") !== stars + 1) found.push("three right rounds made no star");
  if (!feast) found.push("no feast before the star");
  if (P().kind === was) found.push("the canyon after the star is the same");
  await run(1); if (env.PICTURES) picture("next canyon");
  for (const f of [...new Set(found)]) log("TAPPED", f); log("TAPPED", found.length ? "" : "all laid");
};
