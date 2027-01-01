/* The cargo plane from the first touch. Without LEVEL: the very first visit (HIS=1: he takes over in the middle of the example), then on to the star and the next one.
   With LEVEL: at that level a load too big, a load too small, then right; pulling a crate over, taking one out; three flights, the star, and on. Prints FIRST {…}. */
import { solver } from "./plane-hand.mjs";

export default async (t) => {
  const { app, run, tap, drag, log, env, spot, wide, high } = t, s = solver(t), bad = [], lines = [], told = [];
  const said = app.sound.say; app.sound.say = (x) => (lines.push(x), said.call(app.sound, x));
  const tried = app.keep.tried.bind(app.keep); app.keep.tried = (x) => (told.push(x), tried(x));
  const must = (what, so) => { if (!so) bad.push(`${what} | ${JSON.stringify(s.st())}`); };
  const sum = () => Object.values(s.st().have).reduce((a, b) => a + b, 0);
  const flown = async () => { const n = s.st().flights; await s.pull(); await s.until(() => s.st().flights > n && !s.st().busy && s.st().waiting, 90); };

  if (env.LEVEL) { app.keep.once("plane:watch"); app.keep.setLevel("count", +env.LEVEL, true); }
  app.go("home"); await run(0.3); lines.length = 0; app.go("it"); await run(1.5);
  if (!env.LEVEL) {
    if (env.HIS) { await run(0.4); await tap(() => app.now.supply("one")); await run(1); }
    else await s.until(() => app.keep.data.seen["plane:watch"] && !s.st().busy && s.st().waiting, 60);
  }
  await s.ready();
  const first = { flights: s.st().flights, tried: told.length, watched: !!app.keep.data.seen["plane:watch"], nowYou: lines.includes("Now you!") };

  if (env.LEVEL) {
    const q = s.st().q, want = s.st().want, kind = Object.keys(want).find((k) => want[k] < 9) || Object.keys(want)[0];
    log("asked", q.do, q.n);
    // Too many: nothing flies, and the ones too many go home by themselves.
    // Where too many are in already, "too many" is his once he has touched the load and it is still too big.
    if (q.do === "less") { await tap(() => app.now.item(kind)); await run(0.8); await tap(() => app.now.supply(kind)); await run(1.5); }
    else await s.load({ [kind]: 2 });
    await s.pull(); await s.ready(); await run(0.5);
    must("too many flew", s.st().flights === 0 && s.st().misses === 1);
    must("the ones too many are still in", Object.entries(s.st().want).every(([k, n]) => s.st().have[k] <= n));
    // Too few, a second miss: it still waits for his hand.
    await s.load({ [kind]: -1 }); const under = JSON.stringify(s.st().have);
    await s.pull(); await s.ready(); await run(0.5);
    must("too few flew", s.st().flights === 0 && s.st().misses === 2); must("the app changed a load that was too small", JSON.stringify(s.st().have) === under);
    // A crate pulled to the plane goes in, one dropped on the empty apron goes back.
    let n = sum(); await drag(() => app.now.supply(kind), () => app.now.plane.sprung.localToWorld(app.now.plane.sprung.position.clone().set(0, 2.5, 0))); await s.until(() => !s.st().moving); await run(0.5);
    must("pulled over, but not in", sum() === n + 1 || kind === "one");
    n = sum(); await drag(() => app.now.supply(kind), { x: wide / 2, y: high - 30 }); await run(1); must("dropped on the ground, yet in", sum() === n);
    // Taking out.
    const have = s.st().have[kind]; if (have) { await tap(() => app.now.item(kind)); await s.until(() => !s.st().moving); await run(0.6); must("touched in the belly, still there", s.st().have[kind] === have - 1); }
    // Ten ones become a ten.
    if (want.ten !== undefined && want.one !== undefined) {
      await s.load({ one: -(want.one) }); const tens = s.st().have.ten;
      for (let i = 0; i < 10; i++) { await tap(() => app.now.supply("one")); await run(0.3); }
      await s.until(() => !s.st().moving); await run(1.5);
      must("ten crates did not become a pallet", s.st().have.one === 0 && s.st().have.ten === tens + 1);
    }
    await s.load(); await flown();
  } else await (env.HIS ? (async () => { await s.load(); await flown(); })() : null);

  // On to the star, and one more after it.
  const stars = () => app.keep.stars("gus"), before = stars(), seen = [];
  for (let i = 0; i < 6 && (stars() === before || i < 4); i++) { await s.load(); seen.push(`${s.st().q.do} ${s.st().q.n}`); await flown(); }
  must("no star", stars() > before); await s.ready(); await s.load(); await flown();
  log("FIRST", JSON.stringify({ ...first, bad, stars: stars() - before, flights: s.st().flights, asked: seen, lines: [...new Set(lines)], allTried: told.length }));
};
