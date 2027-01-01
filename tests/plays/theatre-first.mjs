// The very first time: one card with two actors, and the hand shows it. Then one card with two misses, the finale, and one whole line.
// Prints FIRST {…} for the test to read. PICTURES=1 draws it.
// SHOWS=1 goes on: every show once with its length and its place, one touched on the actor, one hurried by a touch elsewhere. Prints SHOWS {…}.
// MORE=1 goes on: a touch that comes too early, away in the middle of a word and back, and the star's moment. Prints MORE {…}.
export default async ({ app, run, tap, drag, picture, log, env }) => {
  const P = () => app.now.probe(), own = [], out = {}, look = (name) => env.PICTURES && picture(name);
  const say = app.sound.say, tried = app.keep.tried; app.sound.say = (x, o) => (own.push({ t: app.stage.time, x }), say.call(app.sound, x, o)); app.keep.tried = (t) => (own.push({ tried: t }), tried.call(app.keep, t));
  const until = async (f, most = 40) => { for (let i = 0; i < most * 20 && !f(); i++) await run(0.05); if (!f()) throw new Error("waited in vain: " + f); };
  const mid = (it) => () => it.mesh.position.clone().setY(it.mesh.position.y + 0.8), ready = () => until(() => !P().busy && P().items.some((i) => !i.gone)), item = (i) => P().items.find((x) => x.i === i), said = () => own.filter((e) => e.x).map((e) => e.x), results = () => own.filter((e) => e.tried).map((e) => e.tried);
  await until(() => app.guide.finger?.down, 12); Object.assign(out, { one: P().items.length, told: said().join(), seconds: app.stage.time }); await tap(app.guide.finger);
  await until(() => P().q && !P().q.example, 25);
  Object.assign(out, { shown: results().filter(t=>t.helped).length, third: P().goal.n });

  // One word: the wrong one twice over, then the right one.
  await ready(); own.length = 0; const q = P().q, wrong = [0, 1, 2].filter((i) => i !== q.right);
  await run(1); out.kept = !said().includes(q.line); look("the card waits");
  const n = P().goal.n;
  await tap(mid(item(wrong[0]))); await run(0.9); look("it bows"); await ready(); await run(0.6);
  out.missed = P().items.length === 3 && item(wrong[0]).tried && item(wrong[0]).mesh.position.distanceTo(item(wrong[0]).place) < 0.3;
  own.length = 0; await tap(mid(item(wrong[0]))); await run(1); out.again = results().length === 0 && said().join() === item(wrong[0]).fig.said;
  own.length = 0; await tap(mid(item(wrong[1]))); await run(0.5); await ready(); out.slowly = said().includes(q.line); look("after two misses");
  // The hand goes to the right one.
  await until(() => app.guide.finger?.down, 15); { const [x] = app.stage.spot(mid(item(q.right))()); out.hand = Math.abs(app.guide.finger.x - x) < 25; }
  own.length = 0; await tap(mid(item(q.right))); await run(2); look("the show"); await until(() => P().q !== q);
  Object.assign(out, { helped: results().map((t) => [t.right, !!t.helped]), noThird: P().goal.n === n });

  // Right ones until the star is whole.
  for (let k = 0; k < 5 && !app.keep.stars("gus", "theatre"); k++) { await ready(); const now = P().q; await tap(mid(item(now.right))); await until(() => P().q !== now || app.keep.stars("gus", "theatre")); }
  await until(() => P().th.studs.count, 8); await run(0.3); look("the star is up"); // The star has its moment first.
  Object.assign(out, { stars: app.keep.stars("gus", "theatre"), studs: P().th.studs.count });

  // A whole line: the actor is pulled to its place.
  app.keep.setLevel("read", 7);
  for (let k = 0; k < 4; k++) { await ready(); const now = P().q; if (now.kind === 3) break; await tap(mid(item(now.right))); await until(() => P().q !== now); }
  await ready(); own.length = 0; const line = P().q, place = () => P().places[line.at].g.position.clone().setY(1);
  look("a line"); await drag(mid(item(line.right)), place, 0.7); await run(2.5); look("the line is read"); await until(() => P().q !== line);
  Object.assign(out, { line: said().includes(line.line), lineTried: results().map((t) => t.right) });
  log("FIRST", JSON.stringify(out));
  if (env.MORE) return more();
  if (!env.SHOWS) return;

  // The card's right one is swapped for a thing whose show is wanted.
  const { actor } = await import("../../next/engine/looks.js"), lengths = {}, places = [], live = () => until(() => P().live);
  const bring = async (word) => {
    await ready(); const q = P().q, it = item(q.right), f = await actor(app, { word, name: word }, 1.45);
    it.mesh.remove(it.fig.g); it.fig.free(); it.mesh.add(f.g); f.g.position.set(0, 0.36, 0); it.fig = f; q.things[q.right] = { word, name: word };
    await tap(mid(it)); await live(); return q;
  };
  let q2;
  const over = async (q) => { await until(() => !P().live); const shown = P().shown; await until(() => P().q !== q); return shown; };
  app.keep.setLevel("read", 1, true); await ready(); for (let k = 0; k < 4 && P().q.kind !== 1; k++) { const now = P().q; if (now.kind === 3) await drag(mid(item(now.right)), () => P().places[now.at].g.position.clone().setY(1), 0.7); else await tap(mid(item(now.right))); await until(() => P().q !== now); await ready(); }
  await over(await bring("mug")); // So that the last show was a trick, and each thing below gets its own.
  for (const word of ["cat", "duck", "pig", "van", "jet", "mug", "mug", "mug", "mug", "mug"]) { const s = await over(await bring(word)); lengths[s.name] = +s.seconds.toFixed(2); places.push(P().th.where()); }
  // Touched, it jumps and the show goes on as long as ever; a touch elsewhere after a second hurries it.
  q2 = await bring("cat"); await run(1.2); const who = P().actor; await tap(() => who.g.position.clone().setY(who.g.position.y + 0.7)); await run(0.28);
  const jumped = who.body.position.y > 0.1, full = (await over(q2)).seconds;
  q2 = await bring("duck"); await run(1.1); await tap(() => P().th.footAt[0].clone().set(-2.2, 2.6, -2)); const short = (await over(q2)).seconds;
  log("SHOWS", JSON.stringify({ lengths, places, jumped, full, short }));

  async function more() {
    const got = {};
    app.keep.setLevel("read", 1); app.go("home"); await run(0.3); app.go("it"); await until(() => app.now?.probe && P().q?.kind === 1); await ready(); await run(1.5);
    // A wrong one, and half a second later the right one: the second is not lost.
    let q = P().q; const wrong = [0, 1, 2].find((i) => i !== q.right && !item(i).tried);
    await tap(mid(item(wrong))); await run(0.5); await tap(mid(item(q.right))); await until(() => P().q !== q, 20); got.early = true;
    // The last tap at the show meets the next card as it comes: that is no answer.
    q = P().q; const other = [0, 1, 2].find((i) => i !== q.right); await until(() => item(other)); await run(0.7); own.length = 0; await tap(mid(item(other))); await run(1.5); got.rest = [results().length, item(other).tried];
    // Away in the middle of a word and back: the same word, the same three, and he is told what to do.
    await ready(); await run(1); q = P().q; const same = () => P().q.item + ":" + P().items.map((i) => i.i + i.fig.said).sort().join(), was = same();
    await tap(mid(item([0, 1, 2].find((i) => i !== q.right)))); await run(0.4);
    app.go("home"); for (let j = 0; j < 100 && app.id !== "home"; j++) { await new Promise((f) => setTimeout(f, 2)); await run(0.05); } await run(1);
    // Opening yields to a real timer. Count its actual duration, then the stage's simulated frames.
    // Running simulated frames during that yield inflated one millisecond into seconds on fast runners.
    own.length = 0; const start = performance.now(); await app.go("it");
    const opened = (performance.now() - start) / 1000, from = app.stage.time;
    await until(() => app.now?.probe && P().q); await ready(); got.same = same() === was;
    await until(() => said().includes("Read the card!"), 5); got.told = opened + own.find((e) => e.x === "Read the card!").t - from;
    // The star whole: it comes to the middle, goes to its place in the arch, and something in the house is new.
    const stars = app.keep.stars("gus", "theatre"), gifts = () => P().th.gifts.filter((m) => m.visible).length; got.before = gifts(); let began = 0, high = 0;
    for (let k = 0; k < 8 && P().goal.n < 3; k++) { await ready(); const now = P().q; await tap(mid(item(now.right))); await until(() => P().goal.n === 3 || (P().q !== now && !P().busy)); }
    const star = () => P().th.group.children.find((o) => o.userData.star && o.visible);
    await until(star, 20); began = app.stage.time;
    for (let j = 0; j < 200 && star(); j++) { high = Math.max(high, star().scale.x); await run(0.05); }
    Object.assign(got, { moment: app.stage.time - began, big: high, studs: P().th.studs.count, gifts: 0 }); await run(1); got.gifts = gifts();
    log("MORE", JSON.stringify(got));
  }
};
