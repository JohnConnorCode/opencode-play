/* He went home just as his star was full, before it had flown to his robot. He comes back and touches nothing: it is given at once, it counts, and an empty one hangs there for the next. Then the game goes on. JOB=bridge|way|house|… Prints GIVEN {…}. */
export default async ({ app, run, log, env }) => {
  const job = env.JOB, keep = app.keep, own = keep.own("gus"), until = async (f, most) => { for (let i = 0; i < most * 10; i++) { if (f()) return i / 10; await run(0.1); } return null; };
  for (const x of ["bridge:watch", "gus:coaster", "gus:fetch", "gus:house", "gus:marbles", "gus:theatre", "gus:way", "plane:watch", "ship:first", "train:first"]) keep.once(x); // Nothing is shown any more.
  await app.go("home"); await run(0.5); own.part = { ...own.part, [job]: 3 }; const had = keep.stars("gus", job);
  app.go("it"); const after = await until(() => keep.stars("gus", job) > had, 30); await run(9);
  log("GIVEN", JSON.stringify({ job, after, stars: keep.stars("gus", job) - had, part: own.part[job] }));
};
