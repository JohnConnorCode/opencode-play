// He goes quickly on: after a right pipe the next ball waits within five and a half seconds while the last one still rolls, and nothing is ever spoken over something else.
// Only tapped, the ball shows where it goes: the funnels open one after the other. A funnel is at least 72 points wide to touch. Every word's thing fills its ball. Prints QUICK {…}.
import { solver } from "./marbles-first.mjs";
import { BEGINS } from "../../next/engine/words.js";
export default async (p) => {
  const { app, stage, run, tap, edges, log, wide, high, env } = p, s = solver(p), w = () => app.now.w, out = { over: [], waits: [], both: 0, opened: [], says: false, chose: null, narrow: [], rim: false, thin: [] };
  // Speech takes its time here, as on a tablet, so that one line over another is seen.
  let until = 0, last = "", heard = [];
  const speak = (what, long) => { if (stage.time < until - 0.02) out.over.push(`${what} over ${last} at ${stage.time.toFixed(1)}`); until = stage.time + long; last = what; heard.push(what); return app.stage.film.wait(long).then(() => true); };
  app.sound.say = (x) => speak(x, 1.3); app.sound.letter = (l) => speak("sound " + l, 0.6);
  let tried = 0; const keep = app.keep.tried; app.keep.tried = (t) => (tried++, keep.call(app.keep, t));
  if (env.LEVEL) app.keep.setLevel("sound", +env.LEVEL, true);
  app.keep.once("gus:marbles"); const was = app.now; app.go("it");
  for (let k = 0; k < 100 && app.now === was; k++) await run(0.02);
  until = 0; out.over.length = 0; // The visit that was open before may have begun to speak: that is over with it.
  await run(0.1); await s.until(() => app.now?.w && s.asked()); await s.look(); await run(1.5);
  const on = (i, y) => stage.spot(w().pipes[0].group.position.clone().set(w().pipes[i].group.position.x, w().lift() + y, 1.4));

  // The top of the ball is the ball, never the pipe behind it.
  const b = edges(w().ball().m.group); await tap({ x: (b.left + b.right) / 2, y: b.top + 6 }); await run(0.3); out.rim = tried === 0 && w().phase() === "ask" && !w().busy(); await run(3);

  // Only tapped: the word, a hop to the letters, the funnels open one after the other, and nothing is counted.
  heard = []; const word = w().ball().it.name, from = w().ball().m.group.position.clone(), wideAt = w().pipes.map(() => 0); let near = 0, up = 0;
  await tap(s.ball);
  for (let k = 0; k < 40; k++) { await run(0.05); const g = w().ball().m.group.position; near = Math.max(near, from.z - g.z); up = Math.max(up, g.y - from.y); w().pipes.forEach((x, i) => !wideAt[i] && x.head.scale.x > 1.25 && (wideAt[i] = stage.time)); }
  out.opened = wideAt.map((t, i) => (i ? Math.round((t - wideAt[i - 1]) * 100) / 100 : t > 0)); out.says = heard.includes(word) && up > 0.4 && near > 0.4 && tried === 0 && w().phase() === "ask";

  // Every letter and funnel is 72 points wide to the finger. Touched while the ball is away in another pipe, each only swings.
  const q0 = w().q, wrong = (q0.letters.indexOf(q0.letter) + 1) % q0.letters.length; let away = -9;
  for (let i = 0; i < w().pipes.length; i++) for (const y of [1.8, 3.4]) for (const dx of [-36, 36]) {
    if (stage.time - away > 2.2) { await s.until(s.asked); await run(0.3); away = stage.time; await tap(s.pipe(wrong)); await run(1.5); }
    const x = w().pipes[i], [px, py] = on(i, y); x.swing.set(0); await tap({ x: px + dx, y: py }); if (Math.abs(x.swing.x) + Math.abs(x.swing.v) < 0.05) out.narrow.push(`${q0.letters[i]} ${y} ${dx}`);
  }
  await s.until(s.asked); await run(1);

  // The first ride is his to watch. From then on he is back with the next ball while the last one rolls.
  await s.choose(); await s.until(() => w().phase() === "gone", 12); await s.until(() => s.asked() && !w().focus(), 30); await run(2);
  for (let k = 0; k < 3; k++) {
    const q = w().q, i = q.letters.indexOf(q.letter), was = w().ball(), dropped = stage.time;
    const told = heard.length;
    await tap(s.pipe(i)); if (k === 0) out.chose = tried > 0;
    const stands = () => { const c = w().ball(); if (!c || c === was || !s.asked()) return false; const e = edges(c.m.group); return e.left >= 0 && e.right <= wide && e.top >= 0 && e.bottom <= high && e.right - e.left >= (Math.min(wide, high) < 360 ? 100 : 120) && Math.abs(c.it.x.x - c.it.home.x) < 0.4; };
    await s.until(stands, 30); if (w().rides.length) out.both++;
    if (!heard.slice(told).some((x) => x === "A star!" || x === "A new piece!")) out.waits.push(Math.round((stage.time - dropped) * 10) / 10); // The star he may watch.
  }
  // Through the star and the new piece.
  await run(14);
  if (env.ALL) {
    await s.until(s.asked, 30); await run(4); await s.look(); await run(1);
    const c = w().ball(), size = edges(c.m.group); c.thing.mesh.removeFromParent();
    for (const x of BEGINS) { const t = await w().toy(x); c.m.inner.add(t.mesh); await run(1 / 60); const e = edges(t.mesh), k = Math.max(e.right - e.left, e.bottom - e.top) / (size.right - size.left); if (k < 0.745) out.thin.push(`${x} ${k.toFixed(2)}`); t.mesh.removeFromParent(); t.it.free(); }
    c.m.inner.add(c.thing.mesh);
  }
  log("QUICK", JSON.stringify(out));
};
