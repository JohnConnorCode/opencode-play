// A first visit to the Earth: he spins it, taps a continent and the sea, pulls the Sun, is shown the first find, finds three by himself, gets the star and its present,
// carries the lost one home (wrong first, then right), and comes back to the Earth as he left it. LEVEL=1…4.
export default async (p) => {
  const { app, stage, run, tap, drag, log, env, picture, wide, high } = p;
  if (env.LEVEL) app.keep.setLevel("know", +env.LEVEL);
  if (app.id !== "earth") app.go("earth"); // try.mjs may have opened it already.
  for (let i = 0; i < 100 && !app.now?.world; i++) await run(0.1);
  await run(1.5);
  const g = () => app.now, w = () => g().world, fail = (why) => { throw new Error(why + " | " + JSON.stringify({ q: g().question()?.item, busy: g().busy(), view: g().facing().map(Math.round), lost: g().lost()?.id })); };
  const until = async (f, what, most = 30) => { for (let i = 0; i < most * 10 && !f(); i++) await run(0.1); if (!f()) fail("waited in vain for " + what); };
  const V = (x, y, z) => g().sunAt.position.clone().set(x, y, z), on = (at, r = 3.12) => () => w().point(at, r);
  picture("arrived");

  // It turns under his finger and glides on.
  const before = g().facing()[0];
  await drag({ x: wide * 0.35, y: high * 0.5 }, { x: wide * 0.65, y: high * 0.5 }, 0.25);
  await run(0.05); const let_go = g().facing()[0]; await run(1.5);
  if (Math.abs(before - g().facing()[0]) < 20) fail("it does not turn");
  if (Math.abs(let_go - g().facing()[0]) < 1) fail("it does not glide on");

  // A tap on land brings it to the front and nearer; a tap beside it goes back.
  g().fly([20, 5]); await run(1.6);
  await tap(on([20, -2])); await run(1.8);
  if (!g().zoomed()) fail("a tap on Africa does not fly nearer");
  picture("africa");
  await tap({ x: wide * 0.5, y: high - 30 }); await run(1.6);
  if (g().zoomed()) fail("a tap beside it does not go back");
  g().fly([-140, 10]); await run(1.8); await tap(on([-130, -10], 3.02)); await run(0.5); picture("splash");

  // The Sun is pulled up behind the Earth: night runs over it and those there sleep.
  g().fly([20, 5]); await run(1.8);
  const [cx, cy] = stage.spot(V(0, 0, 0));
  await drag(() => g().sunAt.position, { x: cx, y: cy - (stage.spot(V(0, 0, 0))[1] - stage.spot(V(0, 3.6, 0))[1]) * 1.1 }, 0.8);
  await run(3);
  if (!w().all.some((x) => x.kind === "animal" && x.asleep)) fail("nobody sleeps at night");
  picture("night");

  // The first find: the app shows it, then it is his turn.
  g().ask(); await until(() => g().question(), "the first question"); await until(() => !g().busy() && g().question(), "his turn", 40);

  const answer = async () => {
    const q = g().question();
    if (q.kind === "home") {
      const land = q.right[0], at = { africa: [20, 0], europe: [20, 52], asia: [90, 45], northam: [-100, 48], southam: [-60, -10], australia: [134, -24], antarctica: [20, -78] }[land];
      await drag(() => g().stray.position.clone().setY(g().stray.position.y + 0.3), on(at), 0.8);
    } else {
      const id = q.right[0], x = w().all.find((o) => o.id === id);
      const seas = { pacific: [-135, 12], atlantic: [-40, 28], arctic: [-150, 80] }, lands = { africa: [20, 0], europe: [20, 52], asia: [90, 45], northam: [-100, 48], southam: [-60, -10], australia: [134, -24], antarctica: [20, -80] };
      await tap(x ? () => x.where() : on(seas[id] || lands[id], 3.1));
    }
    await until(() => !g().question() || g().question() !== q, "his answer to count", 15);
    await until(() => !g().busy(), "the joy to end", 20);
    return q;
  };
  const stars = app.keep.stars("earth");
  for (let i = 0; i < 6 && app.keep.stars("earth") === stars; i++) {
    if (!g().question()) { await until(() => !g().busy(), "rest"); g().ask(); await until(() => g().question() && !g().busy(), "a question"); }
    const q = await answer(); log("found", q.item); await run(0.5);
  }
  if (app.keep.stars("earth") !== stars + 1) fail("three finds are no star");
  await run(4); picture("star");
  if (!app.keep.own("earth").gifts.length) fail("the star left no present");

  // The lost one: in the sea it sinks and hops back; at home its family comes.
  await until(() => !g().busy() && g().lost() && !g().lost().gone && !g().question(), "somebody lost", 20);
  g().fly([-140, 0]); await run(1.8);
  const lost = g().lost().id, grab = () => g().stray.position.clone().setY(g().stray.position.y + 0.3);
  await drag(grab, on([-140, -10], 3.02), 0.8); await run(3.5);
  if (g().lost().id !== lost || g().lost().gone) fail("a wrong place takes it");
  const home = { africa: [20, 0], europe: [20, 52], asia: [90, 45], northam: [-100, 48], southam: [-60, -10], australia: [134, -24], antarctica: [20, -80] }[g().lost().land];
  g().fly(home); await run(2);
  await drag(grab, on(home), 0.8); await run(1.5);
  if (!g().lost().gone && g().lost().id === lost) fail("home does not take it");
  picture("family"); await run(6);

  // He goes home and comes back: the Earth stands as he left it, with his present.
  g().fly([100, 20]); await run(2.5);
  const view = g().facing().map(Math.round);
  app.go("home"); await run(2); app.go("earth"); for (let i = 0; i < 100 && !(app.id === "earth" && app.now?.world); i++) await run(0.1); await run(1.5);
  if (Math.abs(g().facing()[0] - view[0]) > 3) fail("it does not stand as he left it: " + view);
  if (!w().gifts[app.keep.own("earth").gifts[0]].shown) fail("his present is gone");
  log("FIRST", JSON.stringify({ stars: app.keep.stars("earth"), gifts: app.keep.own("earth").gifts }));
};
