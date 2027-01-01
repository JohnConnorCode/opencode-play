// One whole run on a phone by one who has seen it: a wrong tower by leaving the truck there, the same one again by a tap, the hand that comes then, a stroke up, going home at a wall and coming back. LEVEL=5: his father has set the level, so it stays. Prints RUN {…}.
import { solver } from "./race-first.mjs";
export default async (p) => {
  const { app, run, tap, drag, picture, log, env } = p, s = solver(p), w = s.w, out = { said: [], tried: [] };
  const say = app.sound.say, tried = app.keep.tried; app.sound.say = (x, how) => (out.said.push(x), say.call(app.sound, x, how)); app.keep.tried = (t) => (out.tried.push(`${t.item} ${t.right}`), tried.call(app.keep, t));
  const look = (name) => env.PICTURES && picture(name), must = (ok, what) => { if (!ok) throw new Error(what + " | " + s.state()); };
  if (env.LEVEL) app.keep.setLevel("count", +env.LEVEL, true);
  app.keep.once("gus:race"); app.go("home"); await run(0.3); app.go("it"); await run(1.5); must(w().state === "start" && !w().demo, "not at the start");
  await tap(s.truck()); await s.until(s.asked, 40); look("first wall");
  const q = w().q;
  await run(6.5); must(w().state === "wall" && !app.guide.finger && out.tried.length === 0, "it did not wait for him"); // Without a finger it never chooses, and he may look first.
  await s.until(() => app.guide.finger?.down, 5); look("the hand helps"); await run(4); must(w().state === "wall" && out.tried.length === 0, "the hand chose for him");
  // A finger that hardly moves chooses nothing; tap, tap, tap: only the last one could count, and not yet.
  { const [x, y] = p.stage.spot(s.truck()); await drag({ x: x + 90, y }, { x: x + 107, y }, 0.4); await run(2); must(w().state === "wall" && out.tried.length === 0, "a touch that hardly moved chose"); const thumb = await p.hold({ x: x + 100, y }); await run(1.5); await thumb.off(); await run(2); must(w().state === "wall" && out.tried.length === 0, "a thumb that lay there chose"); }
  const no = (q.right + 1) % 3, two_ = (q.right + 2) % 3;
  for (const l of [q.right, two_, no]) { await tap(app.now.tower(l)); await run(0.3); } must(w().state === "wall" && out.tried.length === 0, "a wild tap chose at once");
  // The truck before a wrong tower, and left there: that is his answer, a moment later.
  await s.until(() => w().state !== "wall" || w().busy, 4); must(w().lane + 1 === no, "another tower than the last one he touched"); await s.until(s.asked); must(w().k === 1 && out.tried.at(-1) === `${q.item} false`, "the miss was not written");
  await drag(s.truck(), app.now.spot(two_), 0.6); await run(0.6); must(w().state === "wall" && w().lane + 1 === two_, "letting go chose at once"); await s.until(() => w().state !== "wall" || w().busy, 3); await s.until(s.asked); must(w().k === 1, "it went on");
  await s.until(() => app.guide.finger?.down, 4); look("the hand after two misses"); // Now the hand shows the right one, at once.
  await s.wall(); await s.until(() => w().k === 2, 20); must(w().mine === 1 && w().good === 0, "a third for guessing");
  await s.until(s.asked); const two = w().q.item;
  app.go("home"); await run(1); app.go("it"); await run(1.5); must(w().k === 2 && w().q.item === two, "another question after coming back");
  // A short push, let go below the towers.
  await tap(s.truck()); await s.until(s.asked, 30);
  const at = w().q.right; await drag(s.truck(), app.now.spot(at), 0.4);
  const [x, y] = p.stage.spot(app.now.spot(at)); await drag({ x, y }, { x, y: y - 55 }, 0.3); await s.until(() => w().k === 3, 20);
  await s.finish(); look("finish");
  out.end = { nuts: w().nuts, got: w().got, good: w().good, mine: w().mine, goal: w().goal };
  must(w().good === 4 && w().goal === 1, "one third for this run");
  // At the finish a touch folds him up, the next one stands him up again, and neither goes on.
  for (let i = 0; i < 2; i++) { await tap(app.now.spot(1)); await run(1.5); must(w().state === "done" && !w().busy, "a touch on him went on"); }
  log("RUN", JSON.stringify({ ...out.end, lines: [...new Set(out.said)].length }));
};
