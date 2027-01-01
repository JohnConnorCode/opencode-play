// The first visit, then he reads on to the star. HIS=1: he takes over while the robot is still showing. Prints FIRST {…}.
export function solver({ app, stage, run, tap, drag, wide, high }) {
  const see = () => app.now.see();
  const until = async (f, most = 40) => { for (let i = 0; i < most * 20 && !f(); i++) await run(0.05); if (!f()) throw new Error("waited in vain: " + f + " " + (app.now?.see ? see().state : app.id)); };
  const reading = () => !!app.now?.see && see().state === "read" && !see().busy && see().cards.length > 0;
  const ready = () => until(reading, 60);
  const mid = (c) => { const [x, y] = c.free ? c.home : c.at; return { x, y }; };
  const right = () => see().cards.find((c) => c.text === see().q.word);
  const wrong = (k = 0) => see().cards.filter((c) => c.text !== see().q.word)[k % (see().cards.length - 1)];
  /** A plate into the robot: by a touch, or carried there. */
  const give = async (c, carry) => (carry ? drag(mid(c), { x: wide * 0.3, y: high * 0.4 }, 0.5) : tap(mid(c)));
  /** One thing in the road, after `misses` wrong plates. */
  const one = async (misses = 0, carry = false) => {
    await ready(); await run(0.3);
    const q = see().q;
    for (let k = 0; k < misses; k++) { await give(wrong(k), carry); await ready(); await run(0.3); }
    await give(right(), carry);
    await until(() => see().q !== q, 60); await ready();
    return q;
  };
  return { see, until, ready, reading, mid, right, wrong, give, one };
}
export default async (t) => {
  const { app, stage, run, log, env } = t, s = solver(t), said = [], at = {}, tried = [];
  const say = app.sound.say, keep = app.keep.tried;
  app.sound.say = (x, o) => (said.push(x), (at[x] ??= stage.time), say.call(app.sound, x, o));
  app.keep.tried = (x) => (tried.push(x), keep(x));
  const letter = app.sound.letter; app.sound.letter = (x) => (said.push("-" + x), letter.call(app.sound, x));
  await s.until(() => said.includes("Watch me!"), 20);
  const early = [];
  if (env.HIS) { await run(0.4); await s.give(s.right()); early.push(...tried); }
  else await s.until(() => said.includes("Now you!"), 30);
  // Each plate says itself before he hears which one to find: what did not.
  if (!env.HIS) { await s.until(() => said.includes("find"), 30); const names = said.slice(said.indexOf("Now you!"), said.indexOf("find")); early.push(...s.see().cards.map((c) => c.text).filter((x) => !names.includes(x))); }
  // What the robot showed: after "Watch me!" its sounds one by one, then the whole word, then it is his.
  const shownWord = said.find((x, i) => i > 0 && x[0] !== "-"), example = !env.HIS && [said[0], ...[...shownWord].map((c) => "-" + c), shownWord, "Now you!"].join() === said.slice(0, shownWord.length + 3).join();
  await s.ready();
  const before = s.see().goal.n, shown = at["Now you!"] - at["Watch me!"];
  for (let i = 0; app.keep.stars("gus") < 1 && i < 4; i++) await s.one(i === 1 ? 1 : 0, i === 0);
  await run(1);
  log("FIRST", JSON.stringify({ before, shown, example, said, early: env.HIS ? said.includes("Now you!") : early, stars: app.keep.stars("gus"), tried: tried.map((x) => ({ right: x.right, helped: x.helped })) }));
};
