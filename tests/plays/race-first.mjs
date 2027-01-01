// The first visit: the app drives to the first wall and takes the right tower; then it is his, to the finish, and three runs are one star. SEED=1, prints FIRST {…}.
// Also the solver the other plays use. PICTURES=1 draws it.
export function solver({ app, run, tap, drag, hold }) {
  const w = () => app.now.state();
  const state = () => JSON.stringify({ ...w(), q: w().q && [w().q.form, w().q.answers, w().q.right], had: undefined });
  const until = async (f, most = 60) => { for (let i = 0; i < most * 10 && !f(); i++) await run(0.1); if (!f()) throw new Error("waited in vain: " + f + " | " + state()); };
  const asked = () => w().state === "wall" && !w().busy && !w().demo;
  const truck = () => app.now.spot(w().lane + 1);
  /** Finger on the truck, over to the lane and up into its tower. */
  const push = async (l) => { await drag(truck(), app.now.tower(l), 0.7); };
  async function wall({ wrong = false } = {}) {
    await until(asked);
    const q = w().q, k = w().k, l = wrong ? (q.right + 1) % 3 : q.right;
    await push(l);
    await until(() => w().state !== "wall" || w().busy, 5);
    return { q, k, l };
  }
  return {
    until, state, asked, push, wall, truck, w,
    /** From wherever he is to the end of this run: the nuts counted, the star's third given. A finger on the truck now and then, so that it does not dawdle. */
    async finish(how) {
      if (w().state === "start") await tap(truck());
      for (let i = 0; i < 40 && !["finish", "done"].includes(w().state); i++) {
        await until(() => asked() || ["finish", "done", "start"].includes(w().state), 90);
        if (w().state === "start") await tap(truck()); else if (asked()) await wall(how);
      }
      await until(() => w().state === "done", 90);
    },
    /** On to the next country. */
    async onward() { await tap({ x: 30, y: app.stage.high * 0.6 }); await until(() => w().state === "start", 30); },
  };
}
export default async (p) => {
  const { app, run, picture, log, env } = p, s = solver(p), out = { said: [], tried: [] };
  const say = app.sound.say, tried = app.keep.tried; app.sound.say = (x, how) => (out.said.push(x), say.call(app.sound, x, how)); app.keep.tried = (t) => (out.tried.push(`${t.item} ${t.right}`), tried.call(app.keep, t));
  if (env.LEVEL) app.keep.setLevel("count", +env.LEVEL, true);
  const look = (name) => env.PICTURES && picture(name);
  await run(1.5); look("start"); out.watch = s.w().demo;
  await s.until(() => s.w().k === 2, 40); out.shown = out.tried.length === 0; out.now = out.said.includes("Now you!");
  await s.until(s.asked); look("second wall");
  await s.finish(); look("finish");
  out.first = { nuts: s.w().nuts, got: s.w().got, goal: s.w().goal, mine: s.w().mine, good: s.w().good };
  await s.onward(); look("second country"); out.at = s.w().at;
  await s.finish(); await s.onward(); await s.finish();
  out.stars = app.keep.stars("gus"); out.flags = app.keep.own("gus").race.flags.filter(Boolean).length;
  if (!out.watch || !out.shown || !out.now) throw new Error("not shown: " + JSON.stringify(out));
  if (out.stars < 1 || out.flags !== 3 || out.at !== 1 || out.first.got < 40) throw new Error("not as it should be: " + JSON.stringify({ ...out, said: undefined, tried: undefined }));
  log("FIRST", JSON.stringify({ ...out, said: undefined, tried: out.tried.length }));
};
