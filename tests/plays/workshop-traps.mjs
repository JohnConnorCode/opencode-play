/* What a child does who only wants to see something happen: fills the rail, opens the wrong box, sits and waits. He always gets on, nothing is taken away from him, and trying everything brings no part of the star. Prints TRAPS {…}. */
import { solver } from "./workshop-solve.mjs";
export default async ({ app, run, tap, shot, picture, log, env }) => {
  const own = app.keep.own("gus"), l = [], look = () => env.PICTURES && l.push(shot()), out = { lines: [], tried: [], bad: [] }, say = app.sound.say, tried = app.keep.tried; app.sound.say = (x, o) => (out.lines.push(x + (o?.slow ? " slowly" : "")), say.call(app.sound, x, o)); app.keep.tried = (t) => (out.tried.push(t.skill + " " + t.item + (t.right ? "" : " no") + (t.helped ? " helped" : "")), tried.call(app.keep, t));
  Object.assign(own, { stars: ["read", "spell"], gifts: ["siren", "paint", "jet"], done: 2, jobs: 5 }); for (const n of ["count", "read", "spell"]) app.keep.once("gus:" + n); await app.go("workshop"); await run(1);
  const g = app.now, w = g.w, V = g.robot.group.position.constructor, s = solver({ app, run, tap, log }), on = (o, y, z = 0) => () => o.localToWorld(new V(0, y, z)), knob = () => g.lever.children[0].localToWorld(new V(0, 0, 1.12)), until = async (what, f, most = 40) => { for (let i = 0; i < most * 10; i++) { if (f()) return; await run(0.1); } throw new Error("never: " + what + " " + s.state()); }, bad = (x) => out.bad.push(x);
  g.hands.go(1); await run(4); own.trip = own.jobs; await tap(on(g.crate, 0.5)); await until("counting", () => w.goal && w.busy && !w.busy());
  const bucket = on(w.pail, 0.6), fill = async () => { for (let i = 0; i < 24; i++) { await tap(bucket); await run(0.3); } }, pull = async () => { await tap(knob); await run(0.6); await until("back", () => !w.busy()); }, take = async () => { for (let i = 0; i < 24 && w.count() > w.want(); i++) { await tap(() => w.hole(w.count() - 1)); await run(0.5); } if (w.count() !== w.want()) bad("he cannot take them out again"); await run(0.7); };
  // A full rail: always too many, and nobody takes them out but he.
  await fill(); if (w.count() <= w.want()) bad("the full rail is right"); await pull(); await run(0.6); look(); if (!out.lines.includes("Too many! Take some out.")) bad("nobody says too many"); const many = w.count(); await run(4); if (w.count() !== many) bad("the bolts go by themselves"); await take(); await tap(knob); await until("a part", () => w.goal.n === 1);
  // Twice wrong: the app does it, the part stays, and this third is not his.
  await until("next", () => !w.busy()); const was = w.q; await fill(); await pull(); await tap(knob); await until("the next question", () => w.q !== was && !w.busy(), 60); if (w.goal.n !== 1) bad("trying everything brought a part of the star");
  // Nothing at all: the number once more, and what lies there is counted for him.
  await tap(bucket); await run(1); const heard = out.lines.length; await run(30); if (out.lines.length < heard + 3) bad("he sits there and nobody helps: " + out.lines.slice(heard)); await s.finish();
  // Reading, the wrong box first.
  own.part = { read: 0 }; own.jobs = 3; await until("free", () => !g.hands.off && !g.hands.job); await run(4); const job = async (name) => { for (let i = 0; i < 6; i++) { await until("the crate", () => !g.body.busy && !g.hands.off && !g.hands.job && app.stage.spot(g.crate.getWorldPosition(new V()))[0] > 15); await run(0.6); own.trip = own.jobs; await tap(on(g.crate, 0.5)); await until("a job", () => w.goal && w.busy); if (w.name === name) return; await s.finish(); } throw new Error("no " + name); };
  await job("read"); for (let k = 0; w.goal && w.goal.n < 3 && k < 9; k++) {
    await until("boxes", () => !w.busy()); const n = w.goal.n, q = w.q, there = () => w.tray.items.filter((x) => !x.gone), box = (right) => there().find((x) => !x.tried && (x.name === q.right) === right), all = there().length;
    for (let miss = 1; miss <= (k === 1 ? 2 : 1); miss++) {
      const it = box(false); if (!it) break; const said = out.lines.length, many = out.tried.length; await tap(on(it.mesh, 0.4, 0.45)); if (!k) { await run(0.25); await tap(on(box(true).mesh, 0.4, 0.45)); } await until("tried", () => it.tried); await until("free again", () => !w.busy()); look(); if (out.tried.length > many + 1) bad("a box touched before he saw what was in the first went by itself"); if (there().length !== all) bad("a miss took something away"); await run(1.2); if (!out.lines.slice(said).includes(`Find the ${q.right}!`)) bad("he does not hear what is needed");
      const t = out.tried.length; await tap(on(it.mesh, 0.4, 0.45)); await run(2.5); if (out.tried.length !== t) bad("the same box counts twice"); await until("free again", () => !w.busy());
    }
    await tap(on(box(true).mesh, 0.4, 0.45)); await until("the next need", () => !w.goal || w.q !== q || w.goal.n === 3, 60); if (k === 1 && all > 2 && w.goal && w.goal.n !== n) bad("two misses, and still a part of the star");
  }
  await until("the star for reading", () => !w.goal, 60); if (env.PICTURES) picture("traps", l); log("TRAPS", JSON.stringify(out));
};
