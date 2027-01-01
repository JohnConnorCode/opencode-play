// The very first visit, from the lever to the third present. Every job shows its first step: two objects, or the app does it itself.
// HIS=1: he does not wait for that, he takes over. Prints FIRST {…} for the test to read. PICTURES=1 draws it.
import { solver } from "./workshop-solve.mjs";
export default async ({ app, run, tap, picture, log, env }) => {
  const g = app.now, w = g.w, own = app.keep.own("gus"), s = solver({ app, run, tap, log }), V = g.robot.group.position.constructor, out = { lines: [], tried: [], shown: {}, gifts: [] }, look = (name) => env.PICTURES && picture(name);
  const say = app.sound.say, tried = app.keep.tried; app.sound.say = (x, o) => (out.lines.push(x), say.call(app.sound, x, o)); app.keep.tried = (t) => (out.tried.push(t.skill + " " + t.item), tried.call(app.keep, t));
  const until = async (f, most = 60) => { for (let i = 0; i < most * 20 && !f(); i++) await run(0.05); if (!f()) throw new Error("in vain " + f + s.state()); }, knob = () => g.lever.children[0].localToWorld(new V(0, 0, 1.12)), side = (o) => app.stage.spot(o.getWorldPosition(new V()))[0];
  await run(1); out.crate = side(g.crate) > 0; if (!env.HIS) { await run(4.6); look("the lever shows itself"); } await tap(knob); await until(() => g.robot.whole === 1); await run(4.4); out.crateAfter = side(g.crate) > 0; look("the crate has come");
  for (const name of ["read", "count", "spell"]) {
    await until(() => !g.body.busy && !g.hands.off && !g.hands.job && side(g.crate) > 15); await run(0.6); app.keep.own("gus").trip = app.keep.own("gus").jobs; await tap(() => g.crate.localToWorld(new V(0, 0.5, 0))); await until(() => w.goal && w.busy && !w.busy());
    const n = out.tried.length; look(name + ": the first step");
    if (name === "read") { if (!env.HIS) await until(() => app.guide.finger, 12); out.shown.read = w.tray.items.length === 2 && w.tray.items.every(it => it.picture); await s.step(name); }
    else if (env.HIS) { await run(0.7); await s.step(name); out.shown[name] = out.tried.length === n; } else { await until(() => !w.first(name) && w.busy && !w.busy(), 38); out.shown[name] = w.goal.n === 0 && out.tried.length === n; look(name + ": shown"); }
    await s.finish(); out.gifts.push(own.gifts.at(-1)); look(name + ": " + own.gifts.at(-1)); await run(1.5);
  }
  await run(2); look("at the end"); Object.assign(out, { stars: app.keep.stars("gus"), total: app.keep.data.stars, hat: !!g.x?.hat, coat: own.coat, seconds: Math.round(app.stage.time) }); log("FIRST", JSON.stringify(out));
};
