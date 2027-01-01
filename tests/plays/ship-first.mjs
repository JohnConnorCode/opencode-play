// The first visit and three ships, up to the star. HIS=1: he takes a container while the app is still showing. Prints FIRST {…}.
export function solver({ app, stage, run, tap, drag }) {
  const see = () => app.now.see();
  const until = async (f, most = 40) => { for (let i = 0; i < most * 20 && !f(); i++) await run(0.05); if (!f()) throw new Error("waited in vain: " + f + " " + (app.now?.see ? see().phase : app.id)); };
  const ready = () => until(() => app.now?.see && see().phase === "play" && !see().items.some((x) => x.wrong || x.mode === "free"), 60);
  const loose = () => see().round.blocks.filter((b) => !b.fixed && !see().round.trays.includes(b.id));
  const fill = async (wrong) => {
    // What lies on a wrong frame is taken off again first, with a touch.
    for (const [i, id] of see().round.trays.entries()) if (id !== null && !see().round.blocks[id].fixed && see().round.blocks[id].text !== see().round.parts[i]) { await tap(see().mid(id)); await until(() => see().round.trays[i] !== id, 5); await run(1.5); }
    for (let i = 0; i < see().round.parts.length; i++) {
      const s = see(), r = s.round;
      if (r.trays[i] !== null) continue;
      const free = loose(), b = (wrong && free.find((x) => x.text !== r.parts[i])) || free.find((x) => x.text === r.parts[i]);
      if (i % 2) await drag(s.mid(b.id), s.frame(i), 0.6); else await tap(s.mid(b.id));
      await until(() => see().round.trays[i] !== null, 5);
      await run(1.2);
    }
  };
  const pull = async () => { const k = see().ringUp ? see().ring.position.clone() : see().knob, p = stage.spot(k); await drag(k, { x: p[0], y: p[1] + 90 }, 0.4); await run(0.3); };
  /** One whole ship, after `wrong` wrong pulls of the horn. */
  const ship = async (wrong = 0) => {
    await ready(); await run(0.3);
    const r = see().round;
    for (let k = 0; k < wrong; k++) { await fill(true); await run(0.6); await pull(); await ready(); await run(0.3); }
    await fill(false); await run(0.6);
    const at = stage.time;
    await pull();
    await until(() => see().round !== r, 60); await ready();
    r.took = Math.round((stage.time - at) * 10) / 10; // From the pull until the next letters are his.
    return r;
  };
  return { see, until, ready, loose, fill, pull, ship };
}
export default async (t) => {
  const { app, stage, run, tap, log, env } = t, s = solver(t), said = [], tried = [];
  const say = app.sound.say, keep = app.keep.tried;
  app.sound.say = (x, o) => (said.push(x), say.call(app.sound, x, o));
  app.keep.tried = (x) => (tried.push(x), keep(x));
  await s.until(() => said.includes("Watch me!"), 20);
  if (env.HIS) { await run(0.4); const r = s.see().round, i = r.trays.indexOf(null); await tap(s.see().mid(s.loose().find((b) => b.text === r.parts[i]).id)); await run(1.5); }
  else if (!env.TOY) await s.until(() => said.includes("Now you!"), 30);
  // While Pip is on his way to the ring he touches something else, the thing on the stand. The showing is over, and the ring is his at once.
  if (env.TOY) { await s.until(() => s.see().ringUp && s.see().phase === "demo", 30); await run(0.3); await tap(() => s.see().passenger.middle); const from = stage.time; await s.until(() => s.see().phase === "play", 4); await run(1); const r = s.see().round; await s.pull(); await s.until(() => s.see().round !== r, 30); return log("FIRST", JSON.stringify({ ring: +(stage.time - from).toFixed(1), tried: tried.map((x) => x.right) })); }
  await s.ready(); await run(0.5);
  const before = s.see().round.trays.filter((x) => x !== null).length, shown = tried.slice(); // What the app had done when it handed over.
  const took = [];
  for (let i = 0; i < 3; i++) took.push((await s.ship(i === 1 ? 1 : 0)).took);
  await run(3);
  log("FIRST", JSON.stringify({ took, before, shown: shown.map((x) => ({ right: x.right, helped: x.helped })), said, stars: app.keep.stars("gus"), tried: tried.map((x) => ({ right: x.right, helped: x.helped })) }));
};
