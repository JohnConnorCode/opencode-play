// A child's finger in the body: a shaky tap is a tap, a tap that misses a small part does not step back, and an answer is a tap, not where a pull ends.
export default async (t) => {
  const { app, run, tap, drag, hold, log, wide, high } = t, see = () => app.now.see(), need = (yes, what) => { if (!yes) throw new Error(what); };
  const until = async (f, most = 40) => { for (let i = 0; i < most * 10 && !f(); i++) await run(0.1); need(f(), "waited in vain: " + f); };
  const shaky = async (p) => { const f = await hold(p); for (const [x, y] of [[7, 0], [-4, 5], [6, -3], [0, 8], [2, 1]]) { f.to({ x: p.x + x, y: p.y + y }); await run(0.05); } await f.off(); };
  await run(8);
  // What he carries, tapped with a trembling finger, is tapped: the carrot says its name and stays at its place.
  { const said = [], say = app.sound.say, p = see().at("carrot"); app.sound.say = (x, o) => (said.push(String(x)), say.call(app.sound, x, o)); await shaky(p); await run(1); app.sound.say = say; need(said.some((x) => /carrot/i.test(x)), "a shaky tap on the carrot is no tap: " + said); await run(3); }
  await shaky(see().at("zip")); await run(3); need(see().zip > 0.9, "a shaky tap on the zip did not open it: " + see().zip.toFixed(2));
  need(see().view === "in", "not near: " + see().view);
  // On what he looks at, but on no part: it stays.
  const near = see().at("stomach"), miss = (() => { for (let r = 6; r < 120; r += 4) for (let a = 0; a < 16; a++) { const p = { x: near.x + Math.cos(a * Math.PI / 8) * r, y: near.y + Math.sin(a * Math.PI / 8) * r }; if (!app.touch.find(p.x, p.y)) return p; } return null; })();
  if (miss) { log("MISS", Math.round(miss.x), Math.round(miss.y)); await tap(miss); await run(1.5); need(see().view === "in", "a near miss stepped back: " + see().view); }
  else log("MISS none");
  // Well away from the doll it still steps back.
  const out = (() => { for (let y = high * 0.2; y < high * 0.95; y += 14) for (const x of [6, wide - 6]) if (!app.touch.find(x, y)) return { x, y }; return null; })();
  await tap(out); await run(2); need(see().view === "all", "a tap beside does not step back: " + see().view);
  // A question with three to choose from.
  app.keep.put("body", "turn", 1); await tap(see().tummy()); await run(2);
  await until(() => see().q && !see().q.back && !see().q.try, 60); await run(2);
  const q = see().q, p = see().at(q.answer), tried = []; const was = app.keep.tried; app.keep.tried = (x) => (tried.push(x), was.call(app.keep, x));
  await drag(p, { x: p.x + 60, y: p.y + 40 }, 0.5); await run(1); need(!tried.length && see().q?.answer === q.answer, "letting go after a pull counted as an answer");
  await shaky(see().at(q.answer)); await run(1); need(tried.length === 1 && tried[0].right, "a shaky tap did not answer: " + JSON.stringify(tried));
  log("DONE");
};
