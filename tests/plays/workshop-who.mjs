/* Another robot in the same workshop: WHO=dig|rex|zap. He folds it out, it does one of each job and gets its star and presents; its tricks; then it drives. Prints WHO {…}; PICTURES=1 draws it. */
import { solver } from "./workshop-solve.mjs";
export default async ({ app, run, tap, picture, shot, log, env }) => {
  const who = env.WHO || "rex", l = [], look = () => env.PICTURES && l.push(shot()), out = { who, lines: [], bad: [], gifts: [] }, say = app.sound.say; app.sound.say = (x, o) => (out.lines.push(x), say.call(app.sound, x, o));
  for (const n of ["count", "read", "spell"]) app.keep.once("gus:" + n); app.keep.put("gus", "done", 1); app.keep.star("gus", "read"); await app.go("workshop", { who }); await run(1.5); look();
  const g = app.now, own = app.keep.own(who), s = solver({ app, run, tap, log, who }), V = g.robot.group.position.constructor, until = async (what, f, most = 40) => { for (let i = 0; i < most * 10; i++) { if (f()) return; await run(0.1); } throw new Error("never: " + what + " " + s.state()); };
  if (g.robot.spec.id !== who) out.bad.push("somebody else is here: " + g.robot.spec.id); g.hands.go(1); await until("he stands", () => g.robot.whole === 1); await run(1.2); look();
  for (let i = 0; i < 6; i++) { await tap(() => g.robot.nodes.body.getWorldPosition(new V()).setY(2.2)); await run(0.7); look(); await until("the trick ends", () => !g.body.busy && !g.body.trick, 20); await run(0.4); }
  for (const job of ["read", "count", "spell"]) { own.stars = ["read", "count", "spell"].filter((x) => x !== job && own.stars.includes(x)); await s.job(); look(); out.gifts.push(own.gifts.at(-1)); await run(2); look(); }
  await run(2); look(); g.x.siren(); await run(0.6); look(); await run(4); g.hands.go(0); await until("folded", () => g.robot.whole === 0); await run(1); look();
  { // On the vehicle, where there is nothing to pull: it hoots.
    const c = app.stage.spot(g.robot.group.position.clone().setY(1.1)), heard = [], play = app.sound.play; let at = null;
    for (let i = 0; i < 400 && !at; i++) { const a = i * 2.4, r = 2.4 * Math.sqrt(i), x = c[0] + r * Math.cos(a), y = c[1] + r * Math.sin(a); if (x > 0 && y > 0 && x < app.stage.wide && y < app.stage.high && !app.touch.find(x, y)) at = { x, y }; }
    app.sound.play = (n, o) => (heard.push(n), play.call(app.sound, n, o)); if (at) { await tap(at); await run(0.4); look(); } app.sound.play = play; if (at && !heard.includes("horn")) out.bad.push("the vehicle says nothing"); out.free = !!at; await run(3);
  }
  Object.assign(out, { stars: app.keep.stars(who), gus: app.keep.stars("gus"), total: app.keep.data.stars }); if (out.stars < 3) out.bad.push("no stars of its own"); if (out.gus !== 1) out.bad.push("its stars went to Gus");
  await app.go("drive", { place: "beach" }); await run(2.5); look(); if (app.now.robot.spec.id !== who) out.bad.push("another one drives: " + app.now.robot.spec.id); app.now.hands.go(1); await run(4); look(); if (env.PICTURES) picture("who-" + who, l); log("WHO", JSON.stringify(out));
};
