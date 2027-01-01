/* Every choice of a game once: each level of each skill it trains, and each place he can drive to. It opens, asks its question, answers a few touches, and he goes home again.
   GAME=ship (its name in next/games.js); ONLY=read: one skill; FROM, TO: some of the levels; PLACES=ice+moon. Prints OPENS n; a picture of each choice. In a real browser: real.cjs … ship:every:GAME=ship */
import { GAMES } from "../../next/games.js";
import { top } from "../../next/engine/levels.js";
import { PLACES } from "../../next/games/drive-places.js";
export default async ({ app, stage, run, tap, shot, picture, log, env, wide, high }) => {
  const id = env.GAME, game = GAMES[id], list = [], until = async (what, f, most = 30) => { for (let i = 0; i < most * 10; i++) { if (f()) return; await run(0.1); } throw new Error(`${id}: never ${what}`); };
  for (const n of ["read", "spell", "count", "pull", "fetch", id]) app.keep.once("gus:" + n); for (const n of ["plane:watch", "bridge:watch", "train:first", "train:whistle", "ship:first", "home:stars"]) app.keep.once(n); // He knows how it goes: no examples.
  app.keep.put("gus", "done", 1); app.keep.star("gus", "read");
  const places = id === "drive" ? (env.PLACES?.split("+") || Object.keys(PLACES)) : [null]; let n = 0;
  for (const skill of game.skills.filter((s) => !env.ONLY || s === env.ONLY)) for (let level = +env.FROM || 1; level <= Math.min(top(skill), +env.TO || 99); level++) for (const place of places) {
    await app.go("home"); await run(0.4); app.keep.setLevel(skill, level, true);
    if (id === "workshop") { const own = app.keep.own("gus"); own.stars = ["read", "spell", "count"].filter((x) => x !== skill && own.stars.includes(x)); own.trip = own.jobs; own.part = {}; /* What was left in the middle would come again. */ }
    await app.go("it", place ? { place } : undefined); await run(1.5);
    if (id === "workshop") { app.now.hands.go(1); await until("stands", () => app.now.robot.whole === 1 && !app.now.body.busy); const V = app.now.crate.position.constructor; await until("the crate", () => stage.spot(app.now.crate.getWorldPosition(new V()))[0] > 15); await run(0.6); app.keep.own("gus").trip = app.keep.own("gus").jobs; /* A job, not the trip outside. */ await tap(() => app.now.crate.localToWorld(new V(0, 0.5, 0))); await until("a job", () => app.now.w.goal); await run(2); }
    if (place) app.now.hands?.go(0);
    await run(4.5); list.push(shot()); log("LEVEL", skill, level, place || "");
    // A few touches on whatever stands there, and one on nothing.
    const things = [...app.touch.things].filter((t) => !t.off?.()).map((t) => t.at()).filter(Boolean).map((p) => stage.spot(p)).filter((s) => s[2] < 1 && s[0] > 0 && s[0] < wide && s[1] > 0 && s[1] < high); if (!things.length) throw new Error(`${id} ${skill} ${level}: nothing to touch`);
    for (const k of [0, Math.floor(things.length / 2), things.length - 1]) { await tap({ x: things[k][0], y: things[k][1] }); await run(0.8); }
    await tap({ x: wide / 2, y: 30 }); await run(0.8); n++;
  }
  picture(id, list); log("OPENS", n);
};
