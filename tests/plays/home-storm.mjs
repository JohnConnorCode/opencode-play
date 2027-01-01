// A three-year-old, only worse, on the home place: taps, drags, two fingers, a hand on the screen, long nothing, away and back, new stars coming home.
// Afterwards he can still go into a place and start a game. SEED=1 STEPS=160; prints CALM when all is well.
export default async ({ app, stage, run, tap, drag, hold, log, wide, high }) => {
  let seed = +(process.env.SEED || 1) * 7919; const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647), pick = (l) => l[Math.floor(rnd() * l.length)], steps = +(process.env.STEPS || 160), done = {}, d = app.keep.data;
  const go = app.go.bind(app), ids = []; let away = null;
  app.go = async (id, how) => { if (id === "it") return go(id, how); away = id; ids.push(id); };
  globalThis.location = { ...globalThis.location, origin: "https://aury.test", href: "https://aury.test/", protocol: "https:", assign: (u) => { away = new URL(u).pathname; ids.push(away); } }; // A place that is a page of its own.
  // What he can put his finger on: every place, Gus, the tree and the sun.
  const spots = () => [...app.now.places.filter((p) => p.up.visible && p.live).map((p) => () => app.now.heart(p)), () => app.now.gus.robot.group.localToWorld(app.now.world.pads[0].position.clone().set(0, 2, 0)), () => app.now.stars.up.localToWorld(app.now.world.pads[0].position.clone().set(0, 5, 1.4))];
  const noise = [], s0 = { ...app.sound }; for (const k of ["play", "say", "loop"]) app.sound[k] = (x, ...a) => (noise.push(x), s0[k](x, ...a));
  const count = () => { let n = 0; stage.scene.traverse(() => n++); return [n, stage.steps.size, app.touch.things.size]; };
  const come = async (from) => { app.leave(); await go("it", from ? { from } : {}); away = null; await run(0.3); };
  const point = () => { if (app.now && rnd() < 0.65) { const p = stage.spot(pick(spots())()); if (p[0] > 1 && p[1] > 1 && p[0] < wide - 1 && p[1] < high - 1) return { x: p[0], y: p[1] }; } return { x: 2 + rnd() * (wide - 4), y: 2 + rnd() * (high - 4) }; };
  await come(); const start = count();
  const KINDS = { tap: 46, pull: 12, two: 6, hand: 3, wait: 7, away: 4, stars: 6, off: 3 }, sum = Object.values(KINDS).reduce((a, b) => a + b);
  for (let i = 0; i < steps; i++) {
    let k = rnd() * sum, kind = "tap"; for (const [n, v] of Object.entries(KINDS)) { if ((k -= v) < 0) { kind = n; break; } } done[kind] = (done[kind] || 0) + 1;
    if (kind === "tap") await tap(point());
    if (kind === "pull") await drag(point(), point(), 0.15 + rnd() * 0.6);
    if (kind === "two") { const a = await hold(point(), 1), b = await hold(point(), 2); await run(rnd() * 0.3); await b.off(); await a.off(); }
    if (kind === "hand") { const all = []; for (let f = 1; f <= 5; f++) all.push(await hold(point(), f)); await run(0.4); for (const f of all) await f.off(); }
    if (kind === "off") { const f = await hold(point()); f.to(point()); await run(0.1); await f.off("pointercancel"); }
    if (kind === "wait") await run(1 + rnd() * 9);
    if (kind === "away") { await go("home"); await run(0.3); noise.length = 0; await run(rnd() < 0.5 ? 0.5 : 5); if (noise.length || app.sound.loops.size) throw new Error("he is away and still hears: " + noise.join(", ") + [...app.sound.loops].map((x) => x.name).join(", ")); await come(); }
    if (kind === "stars") { d.stars += 1 + Math.floor(rnd() * (rnd() < 0.1 ? 90 : 9)); await come(pick(["bridge", "train", "drive", "workshop", "races", undefined])); }
    await run(rnd() * 0.6);
    if (away) { const from = away; await run(0.3); await come(from); }
    if (!Number.isFinite(stage.camera.position.x)) throw new Error("the camera is lost");
    stage.place.group.traverse((o) => { if (![...o.position.toArray(), ...o.scale.toArray()].every(Number.isFinite)) throw new Error("not a number in " + (o.name || o.type)); });
  }
  await come(); await run(60);
  if (d.hung !== d.stars) throw new Error("stars did not all arrive: " + d.hung + " of " + d.stars);
  // Ten times away and back: nothing is left behind.
  Object.assign(d, { stars: 0, hung: 0 }); await come(); const one = count();
  for (let i = 0; i < 10; i++) { await go("home"); await run(0.2); await come(); }
  const ten = count(); if (String(one) !== String(ten)) throw new Error("something is left behind: " + one + " → " + ten);
  const train = app.now.places.find((p) => p.id === "train"); app.now.round.to(train.i, 3); await run(4); await tap(app.now.heart(train)); await run(2.5);
  if (away !== "train") throw new Error("he cannot start the train: " + away);
  log("CALM", JSON.stringify(done), "| went to", [...new Set(ids)].join(" "), "| stars", d.stars, "| things", start.join(" "), "→", ten.join(" "));
};
