/* The second box: somebody from over there jumps out of it, runs to the gate, and Gus drives after it. OUT=beach: he was at the beach last, so the ice comes next. Prints TRIP {…}. */
export default async ({ app, run, tap, shot, picture, log, env }) => {
  const own = app.keep.own("gus"), l = [], look = () => env.PICTURES && l.push(shot()), out = { lines: [], places: [], bad: [] }, say = app.sound.say; app.sound.say = (x, o) => (out.lines.push(x), say.call(app.sound, x, o));
  Object.assign(own, { stars: ["read"], gifts: ["siren"], done: 2, jobs: 1, ...(env.OUT ? { out: env.OUT } : {}) }); for (const n of ["count", "read", "spell"]) app.keep.once("gus:" + n); await app.go("workshop"); await run(1);
  const g = app.now, V = g.robot.group.position.constructor; if (env.ROBOT) { g.hands.go(1); await run(4); } look();
  await tap(() => g.crate.localToWorld(new V(0, 0.5, 0))); let t = 0; for (; app.now === g && t < 20; t += 0.1) { await run(0.1); if (Math.round(t * 10) % 7 === 6) look(); }
  if (app.now === g) out.bad.push("he never leaves"); await run(2.5); look(); out.seconds = +t.toFixed(1); out.places.push(app.now?.d?.name); if (own.trip !== own.jobs) out.bad.push("the trip is not kept");
  // And home again: now the box holds a job.
  await app.go("workshop"); await run(1); await tap(() => app.now.crate.localToWorld(new V(0, 0.5, 0))); await run(2); out.job = app.now.w.name; if (!app.now.w.goal) out.bad.push("no job after the trip");
  if (env.PICTURES) picture("trip", l); log("TRIP", JSON.stringify(out));
};
