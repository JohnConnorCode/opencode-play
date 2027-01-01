/* A three-year-old, only worse: taps, pulls, two fingers, a whole hand, long nothing, away and back, at every level.
   Afterwards a whole flight still works, at home nothing sounds or runs, and coming and going leaves nothing behind. SEED=1 STEPS=160; prints CALM. */
import { solver } from "./plane-hand.mjs";

export default async (t) => {
  const { app, stage, run, tap, drag, hold, log, wide, high, env } = t, s = solver(t), done = {};
  let seed = +(env.SEED || 1) * 7919;
  const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647, pick = (l) => l[Math.floor(rnd() * l.length)];
  const noise = [], was = { play: app.sound.play, say: app.sound.say };
  for (const k of ["play", "say"]) app.sound[k] = (x, o) => (noise.push(x), was[k].call(app.sound, x, o));
  const come = async () => { app.go("it"); await s.until(() => app.id !== "home" && app.now?.state); };
  const go = async (rest) => {
    app.go("home"); await s.until(() => app.id === "home"); noise.length = 0; await run(rest);
    if (noise.length || app.sound.loops.size) throw new Error("he is at home and something still sounds: " + [...noise, ...[...app.sound.loops].map((l) => l.name)].join(", "));
  };
  const point = () => {
    const st = app.now?.state?.(), k = rnd();
    let at = null;
    if (st?.q) {
      const kinds = Object.keys(st.want), kind = pick(kinds);
      if (k < 0.35) at = app.now.supply(kind);
      else if (k < 0.55 && st.have[kind]) at = app.now.item(kind, Math.floor(rnd() * st.have[kind]));
      else if (k < 0.65) at = app.now.knob();
    }
    if (at) { const [x, y] = stage.spot(at); if (x > 1 && y > 1 && x < wide - 1 && y < high - 1) return { x, y }; }
    return { x: 2 + rnd() * (wide - 4), y: 2 + rnd() * (high - 4) };
  };
  const sane = () => {
    const st = app.now?.state?.(); if (!st) return;
    const n = [...stage.camera.position.toArray(), ...app.now.plane.group.position.toArray(), ...app.now.pip.group.position.toArray(), ...Object.values(st.have)];
    if (!n.every(Number.isFinite)) throw new Error("something went to nowhere " + JSON.stringify(st));
    if (Object.values(st.have).some((v) => v < 0 || v > 40)) throw new Error("more in the belly than fits " + JSON.stringify(st));
  };
  const KINDS = { tap: 34, pull: 30, two: 7, hand: 3, wait: 10, away: 2, level: 4, off: 3 }, sum = Object.values(KINDS).reduce((a, b) => a + b);
  for (let i = 0; i < +(env.STEPS || 160); i++) {
    let k = rnd() * sum, kind = "tap"; for (const [n, v] of Object.entries(KINDS)) if ((k -= v) < 0) { kind = n; break; }
    done[kind] = (done[kind] || 0) + 1;
    if (kind === "tap") await tap(point());
    if (kind === "pull") await drag(point(), point(), 0.15 + rnd() * 0.8);
    if (kind === "two") { const a = await hold(point(), 1); await run(rnd() * 0.3); const b = await hold(point(), 2); for (let j = 0; j < 10; j++) { a.to(point()); b.to(point()); await run(0.03); } if (rnd() < 0.5) { await a.off(); await b.off(); } else { await b.off(); await a.off(); } }
    if (kind === "hand") { const all = []; for (let f = 1; f <= 5; f++) all.push(await hold(point(), f)); await run(0.4); for (const f of all) await f.off(); }
    if (kind === "off") { const f = await hold(point()); f.to(point()); await run(0.1); await f.off("pointercancel"); }
    if (kind === "wait") await run(1 + rnd() * 9);
    if (kind === "away") { await go(rnd() < 0.5 ? 0.1 : 3); await come(); }
    if (kind === "level") app.keep.setLevel("count", 1 + Math.floor(rnd() * 9), true);
    await run(rnd() * 0.6); sane();
  }
  await run(8);
  const before = app.keep.stars("gus"), flown = async () => { await s.load(); const n = s.st().flights; await s.pull(); await s.until(() => s.st().flights > n && !s.st().busy && s.st().waiting, 90); };
  for (let i = 0; i < 4; i++) await flown();
  if (app.keep.stars("gus") <= before) throw new Error("four flights after the storm and no star");
  log("a star after it, stars", before, "→", app.keep.stars("gus"));
  // Ten times away and back: the same things on the stage, the same clocks.
  app.keep.setLevel("count", 3, true);
  const left = [];
  for (let i = 0; i < 10; i++) { await go(0.2); await come(); await s.ready(); await run(1); let n = 0; stage.scene.traverse(() => n++); left.push([n, stage.steps.size]); }
  if (left.some(([n, c]) => Math.abs(n - left[0][0]) > 2 || c !== left[0][1])) throw new Error("it grows: " + JSON.stringify(left));
  await go(3);
  log("CALM", JSON.stringify(done), "| things", JSON.stringify(left[0]), "→", JSON.stringify(left[9]));
};
