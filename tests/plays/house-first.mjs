// The first visit and two houses, up to the star. HIS=1: he touches while the app is still showing. Prints FIRST {…}.
export function solver({ app, run, tap }) {
  const see = () => app.now.see();
  const until = async (f, most = 40) => { for (let i = 0; i < most * 20 && !f(); i++) await run(0.05); if (!f()) throw new Error("waited in vain: " + f + " " + (app.now?.see ? see().phase : app.id)); };
  const floor = (it) => see().doors.indexOf(it.name) + 1;
  /** Who is still to be sent home: waiting, or whose turn it is. */
  const free = () => see().items.filter((x) => x.where === "path" || x.where === "front");
  // Ready for him: the next guest stands before the lift by itself.
  const ready = () => until(() => app.now?.see && see().phase === "play" && !see().zoom && see().items.every((x) => x.where !== "back" && x.where !== "fly") && see().lift.rider?.where === "front" && see().lift.goal === null, 60);
  /** A door that is not this one's and where nobody lives. */
  const other = (it) => see().doors.map((_, i) => i + 1).find((f) => f !== floor(it) && !see().res[f] && !it.tried.has(f));
  const enter = async (it) => { if (see().lift.rider !== it) { await tap(see().mid(it.spot)); await until(() => see().lift.rider === it && it.where === "front", 8); } await run(0.2); };
  const go = async (f) => { await tap(see().door(f)); await until(() => see().lift.goal === null && see().phase !== "busy", 12); await run(0.2); };
  /** His three into their rooms, after `wrong` wrong doors for the first; the fourth comes by itself, then the next house stands. */
  const fill = async (wrong = 0) => {
    await ready(); const house = see().house;
    while (house.homes < house.n - 1) {
      await ready(); const it = see().lift.rider;
      for (let k = 0; k < wrong; k++) { const f = other(it); if (f) await go(f); await ready(); }
      wrong = 0; await go(floor(it)); await until(() => it.where === "in", 8); await run(0.3);
    }
    await until(() => see().house !== house, 40); await ready();
    return house;
  };
  return { see, until, ready, floor, free, other, enter, go, fill };
}
export default async (t) => {
  const { app, run, tap, log, env, stage } = t, s = solver(t), said = [], tried = [];
  const say = app.sound.say, keep = app.keep.tried;
  let early = false, start = 0, seconds = 0, starred = 0;
  app.sound.say = (x, o) => { said.push(x); if (x === "Watch me!") start = stage.time; if (x === "A star!") starred ||= stage.time; const n = app.now?.see?.(); if (n?.lift.rider?.name === x && !n.lift.rider.tried.size && n.phase !== "demo") early = true; return say.call(app.sound, x, o); };
  app.keep.tried = (x) => (tried.push(x), keep(x));
  await s.until(() => said.includes("Watch me!"), 20);
  if (env.HIS) { await run(0.2); await tap(s.see().window(s.floor(s.see().lift.rider) % 4 + 1)); await run(1); } // A floor that is not its own.
  else { await s.until(() => s.see().items.some((x) => x.where === "in"), 20); await run(0.9); seconds = +(stage.time - start).toFixed(1); await s.until(() => said.includes("Now you!"), 20); }
  await s.ready(); await run(0.3);
  const shown = env.HIS ? 0 : s.see().goal.n; // What the app itself sent up.
  if (env.HANDS) { await s.fill(0); return log("FIRST", JSON.stringify({ hands: await hands(t, s) })); } // In the second house, where two still wait.
  const roofs = [s.see().house.look.roof], h = s.see().house, fourth = h.spare[0].name, before = said.length;
  await s.fill(1);
  const left = { rooms: h.res.filter((r) => r?.room).length, doors: h.n, named: said.slice(before).includes(fourth), counted: tried.length };
  roofs.push(s.see().house.look.roof);
  await s.fill(0);
  const star = said.indexOf("A star!") >= 0 ? +(starred - start).toFixed(1) : 999;
  log("FIRST", JSON.stringify({ said, seconds, star, early, shown, roofs, left, parts: s.see().goal.n, stars: app.keep.stars("gus"), tried: tried.map((x) => (x.right ? { right: true, helped: x.helped } : { right: false })) }));
};
// The other ways: things let go on windows and doors instead of the lift. A slip of the finger is no answer.
async function hands({ run, tap, drag, stage }, s) {
  const see = () => s.see(), waiting = () => see().items.filter((x) => x.where === "path").sort((p, q) => p.home.x - q.home.x); // The one furthest from the lift first.
  const [a, b] = waiting(), wrong = see().doors.map((_, i) => i + 1).find((f) => f !== s.floor(a));
  const [x, y] = stage.spot(see().mid(a.spot));
  await drag({ x, y }, { x: x + 20, y: y - 12 }, 0.3); await run(1.5); await s.ready();
  const slip = a.task.misses;
  if (a.where !== "path") return { slip, lifted: a.where };
  await drag(see().mid(a.spot), see().window(wrong), 0.5); await s.until(() => a.task.misses && see().phase === "play", 15);
  const out = { slip, wrong: { misses: a.task.misses, floor: see().lift.level === wrong, where: a.where } };
  await s.go(s.floor(a)); await s.until(() => a.where === "in"); await run(2); await s.ready();
  const c = waiting()[0];
  await drag(see().mid(c.spot), see().door(s.floor(c)), 0.4); await s.until(() => c.where === "in", 10); await run(2); await s.ready();
  const e = see().items.find((x) => x.where === "path" || x.where === "front");
  if (e) { await drag(see().mid(e.spot), see().window(s.floor(e)), 0.4); await s.until(() => e.where === "in", 10); }
  return { ...out, door: c.where, window: e?.where };
}
