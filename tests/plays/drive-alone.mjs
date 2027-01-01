/* A child alone with the drive: he does nothing, touches the gate, the wrong thing twice, then the right one, to the star and on to the gate. At every step he hears what to do and the hand shows it. Prints ALONE {…}. */
import { thumb } from "./thumb.mjs";
export default async ({ app, stage, run, tap, hold, env, log, wide, high }) => {
  const bad = [], said = [], say = app.sound.say; app.sound.say = (x, o) => (said.push(x), say.call(app.sound, x, o));
  app.keep.put("gus", "done", 1); app.keep.once("gus:fetch"); await app.go("drive", { place: "beach" }); const g = app.now, d = g.d; if (env.THUMB) await thumb({ stage, hold, wide, high }, env.THUMB); // THUMB=left|right: one lies on the glass all the time.
  // Waits until f holds; the hand is looked at meanwhile.
  let hand = [];
  const until = async (what, f, most = 30) => { for (let i = 0; i < most * 10; i++) { const h = app.guide.finger; if (h) hand.push(h); if (f()) return true; await run(0.1); } bad.push("never: " + what); return false; };
  const heard = (line) => said.includes(line), fresh = () => { said.length = 0; hand = []; }, things = () => d.things.filter((t) => !t.gone && !t.on), at = (t) => () => t.group.position.clone().setY(t.group.position.y + t.hold.mid);
  const near = (p, what) => { const s = app.stage.spot(p); return hand.some((h) => h.down && Math.hypot(h.x - s[0], h.y - s[1]) < what); };
  await until("the things", () => d.things.length === 3 && !d.busy?.());
  // He does nothing.
  await until("he hears what to do", () => heard("Read the word!"), 6); 
  if (things().some((t) => said.includes(t.line))) bad.push("a thing was named before his first try");
  await run(3); fresh(); await until("after a quiet while, again: voice and hand", () => heard("Read the word!") && hand.some((h) => h.down), 30);
  // One stray touch on the gate: he stays, and hears it again.
  const door = g.door.group; fresh(); const shows = [[1.6, 0], [2.2, 0], [0, 3.4], [-1.6, 1.9], [1.6, 1.9]].map(([x, y]) => app.stage.spot(door.localToWorld(door.position.clone().set(x, y || 1.9, 0)))).find(([x, y]) => { const q = app.touch.find(x, y)?.at?.(); return q && Math.hypot(q.x - d.door.x, q.z - d.door.z) < 0.1 && !d.under({ x, y }); });
  if (!shows) bad.push("the gate can not be touched"); else { await tap({ x: shows[0], y: shows[1] }); await until("after the gate, what to do", () => heard("Read the word!"), 8); if (app.now !== g) return void log("ALONE", JSON.stringify({ bad: [...bad, "one touch on the gate left in the middle of a word"] })); }
  // The wrong one, twice.
  for (let n = 1; n <= 2; n++) {
    const wrong = things().find((t) => t.word !== d.q.right); fresh(); await tap(at(wrong)); await until("it says its name", () => heard(wrong.line), 20); await until("he may go on", () => !d.busy(), 25);
    if (n === 1) for (const t of things()) if (!heard(t.line)) bad.push("after a miss he did not hear " + t.line);
    hand = []; await until("then what to do", () => heard("Read the word!"), 12);
  }
  const right = things().find((t) => t.word === d.q.right); await run(1); hand = []; await until("after two misses the hand goes to the right one", () => near(right.group.position.clone().setY(right.group.position.y + right.hold.mid), 60), 25);
  fresh(); await tap(at(right)); await until("on the truck, and said", () => right.on && heard(right.line), 20);
  // The rest of the star, and where next.
  for (let k = 0; k < 6 && app.keep.stars("gus") < 1; k++) { if (!(await until("a word or the star", () => app.keep.stars("gus") > 0 || (d.q && !d.busy() && things().some((t) => t.word === d.q.right)), 40))) break; if (app.keep.stars("gus") > 0) break; await run(1); const t = things().find((t) => t.word === d.q.right), q = d.q; await tap(at(t)); await until("the next", () => app.keep.stars("gus") > 0 || d.q !== q, 30); }
  fresh(); await until("where next: voice and hand", () => heard("Look, a penguin!") && hand.length, 40);
  log("ALONE", JSON.stringify({ bad }));
};
