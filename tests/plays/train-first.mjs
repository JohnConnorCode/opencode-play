// The first visit and three trains, up to the star and the long ride. HIS=1: he takes a block while the app is still showing. Prints FIRST {…}.
import { Vector3 } from "../../next/engine/three.js";

export function solver({ app, stage, run, tap, drag }) {
  const see = () => app.now.see();
  const until = async (f, most = 40) => { for (let i = 0; i < most * 20 && !f(); i++) await run(0.05); if (!f()) throw new Error("waited in vain: " + f + " " + (app.now?.see ? see().phase : app.id)); };
  const ready = () => until(() => app.now?.see && see().phase === "play", 60);
  const loose = () => see().round.blocks.filter((b) => !b.fixed && !see().round.trays.includes(b.id));
  const place = async (id, i) => { await drag(see().mid(id), see().frame(i), 0.5); await until(() => see().round.trays[i] === id, 5); await run(0.5); };
  const fill = async (wrong) => {
    // What stands in a wrong wagon is taken back to the platform first.
    for (const [i, id] of see().round.trays.entries()) if (id !== null && !see().round.blocks[id].fixed && see().round.blocks[id].text !== see().round.parts[i]) {
      await drag(see().mid(id), see().items[id].home.clone().add(new Vector3(0, 0.75, 0)), 0.5);
      await until(() => see().round.trays[i] !== id, 5);
      await run(0.6);
    }
    for (let i = 0; i < see().round.parts.length; i++) {
      const r = see().round;
      if (r.trays[i] !== null) continue;
      const free = loose(), b = (wrong && free.find((x) => x.text !== r.parts[i])) || free.find((x) => x.text === r.parts[i]);
      await place(b.id, i);
    }
  };
  const pull = async () => { await until(() => see().cord, 8); await run(0.4); const k = see().knob, p = stage.spot(k); await drag(k, { x: p[0], y: p[1] + 90 }, 0.4); await run(0.3); };
  /** One whole train, after `wrong` wrong pulls of the chain. */
  const train = async (wrong = 0) => {
    await ready(); await run(0.3);
    const r = see().round;
    for (let k = 0; k < wrong; k++) { await fill(true); await run(0.3); await pull(); await ready(); await run(0.3); }
    await fill(false); await run(0.3); await pull();
    await until(() => see().round !== r, 60); await ready();
    return r;
  };
  return { see, until, ready, loose, fill, pull, train, place };
}
export default async (t) => {
  const { app, run, tap, log, env, stage } = t, s = solver(t), said = [], tried = [], sky = new Set();
  const say = app.sound.say, keep = app.keep.tried;
  app.sound.say = (x, o) => (said.push(x), say.call(app.sound, x, o));
  app.keep.tried = (x) => (tried.push(x), keep(x));
  stage.steps.add(() => stage.place && sky.add(stage.place.light.sky[1]));
  await s.until(() => said.includes("Watch me!"), 20);
  const shownAt = stage.time;
  if (env.HIS) { await run(0.4); const r = s.see().round, i = r.trays.indexOf(null); await s.place(s.loose().find((b) => b.text === r.parts[i]).id, i); }
  else { await s.until(() => s.see().phase === "board", 20); log("SHOWN", (stage.time - shownAt).toFixed(1)); await s.until(() => said.includes("Now you!"), 30); }
  await s.ready(); await run(0.5);
  const before = s.see().round.trays.filter((x) => x !== null).length;
  for (let i = 0; i < 3; i++) await s.train(i === 1 ? 1 : 0);
  await run(3);
  log("FIRST", JSON.stringify({ before, said, stars: app.keep.stars("gus"), countries: sky.size, tried: tried.map((x) => ({ right: x.right, helped: x.helped })) }));
};
