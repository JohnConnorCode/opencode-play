// The whistle, the wrong letter that goes by itself, one pull, and the pace. Prints NEW {…}.
import { solver } from "./train-first.mjs";
export default async (t) => {
  const { app, stage, run, tap, drag, edges, log } = t, s = solver(t), said = [], noise = [];
  for (const [list, key] of [[said, "say"], [noise, "play"]]) { const was = app.sound[key]; app.sound[key] = (x, o) => (list.push(x), was.call(app.sound, x, o)); }
  const tried = [], keep = app.keep.tried;
  app.keep.tried = (x) => (tried.push(x), keep.call(app.keep, x));
  app.keep.setLevel("spell", 2, true); // three wagons, all three his
  app.go("home"); await s.until(() => app.id === "home");
  app.go("it"); const came = stage.time; await s.ready();
  const out = { came: +(stage.time - came).toFixed(1), whistle: {}, pulls: {}, go: [], wrong: {} };
  await run(1.5);
  const lines = () => said.filter((x) => x === "Pull the whistle!").length, trays = () => [...s.see().round.trays];
  const put = async (i, text = s.see().round.parts[i]) => { const b = s.loose().find((x) => x.text === text); await s.place(b.id, i); };
  const engine = () => tap(() => stage.scene && s.see().train.engine.root.position.clone().add(s.see().train.group.position).add({ x: 1.1, y: 1.4, z: 0 }));
  const fill = async () => { for (let i = 0; i < 3; i++) if (trays()[i] === null) await put(i); await run(1.5); };
  // After his pull: when the thing is aboard, when the train goes, when the next letters are ready.
  const gone = async (pull) => {
    const r = s.see().round, train = s.see().train;
    const from = (await pull()) ?? stage.time;
    let aboard = 0, leaves = 0, ride = false;
    for (let i = 0; i < 900 && (s.see().round === r || s.see().phase !== "play"); i++) {
      await run(0.05);
      if (!aboard && train.cars[train.n].rider) aboard = stage.time;
      if (aboard && !leaves && s.see().phase === "leave") leaves = stage.time;
      if (s.see().fore.riding && !ride) { ride = true; await run(2); noise.length = 0; await engine(); await run(0.2); out.toot = noise.includes("toot"); }
    }
    await s.until(() => s.see().round !== r && s.see().phase === "play", 5);
    out.go.push({ leaves: leaves ? +(leaves - aboard).toFixed(2) : -1, next: +(stage.time - from).toFixed(1), ride });
    await run(1.5);
  };

  /* The whistle. */
  const w = out.whistle;
  await put(0); await put(1); await run(1);
  w.before = !!s.see().cord || s.see().handle.visible;
  await engine(); await run(0.5); w.early = s.see().phase;
  await put(2); await run(1.5);
  w.full = !!s.see().cord && s.see().handle.visible;
  const grip = edges(s.see().handle.children[0]); w.wide = Math.round(grip.right - grip.left);
  // He can still swap two: he drags one onto the other, high over the letter itself.
  const was = trays(), over = stage.spot(s.see().frame(1));
  await drag(s.see().mid(was[0]), { x: over[0], y: over[1] - 40 }, 0.5); await run(1.5);
  w.swap = trays()[1] === was[0] && trays()[0] === was[1];
  await drag(s.see().mid(was[0]), s.see().frame(0), 0.5); await run(1.5);
  const id = trays()[1];
  await tap(s.see().mid(id)); await run(1.5); w.off = !!s.see().cord || s.see().handle.visible;
  await put(1); await run(0.3); w.again = !!s.see().cord;
  // He does nothing.
  const left = stage.time, x = s.see().cord.x;
  await gone(async () => { await s.until(() => s.see().phase !== "play", 12); w.pip = +(stage.time - left).toFixed(1); w.under = Math.round(Math.abs(stage.spot(s.see().pip.where())[0] - x)); return stage.time; });
  await fill();
  await gone(async () => { await tap(s.see().knob); out.pulls.handle = s.see().phase; });
  await fill();
  await gone(async () => { await engine(); out.pulls.engine = s.see().phase; });
  noise.length = 0; await fill(); out.lines = lines(); out.chime = noise.includes("chime");

  /* A wrong letter. Two of them swapped; where two letters of the word are the same, the next word is taken. */
  await gone(async () => s.pull());
  while (new Set(s.see().round.parts).size < 3) { await fill(); await gone(async () => s.pull()); }
  const q = out.wrong, parts = s.see().round.parts, miss = async () => {
    if (trays()[0] === null) await put(0);
    await put(1, parts[2]); await put(2, parts[1]);
    await s.pull();
    const from = stage.time;
    await s.until(() => trays()[1] === null && trays()[2] === null && s.see().phase === "play", 12);
    const after = +(stage.time - from).toFixed(1);
    await run(1.5);
    return after;
  };
  const stars = () => s.see().goal.n;
  q.after = await miss();
  const v = s.see();
  q.left = trays().map((x) => x !== null);
  q.home = v.items.filter((i) => i.tray === null).every((i) => { const a = stage.spot(i.root.position), b = stage.spot(i.home); return Math.hypot(a[0] - b[0], a[1] - b[1]) < 4; });
  q.glows = v.glow.visible && Math.abs(v.glow.position.x - v.train.cars[1].x) < 0.05;
  const right = s.loose().find((b) => b.text === parts[1]);
  await tap(v.mid(right.id)); await run(1); q.tapped = trays()[1] === right.id;
  await tap(s.see().mid(right.id)); await run(1.2);
  await miss(); await run(2);
  const third = stars();
  await fill(); await gone(async () => s.pull());
  q.helped = tried.at(-1).helped; q.third = stars() !== third;
  log("NEW", JSON.stringify(out));
};
