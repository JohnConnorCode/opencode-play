/* What an outside tester found, as a child would meet it: too few, too many, a nought, a number he reads himself, and how long he waits.
   Every word takes as long as a slow recording of it. Prints REPAIRS all good. */
import { solver } from "./plane-hand.mjs";

export default async (t) => {
  const { app, stage, run, tap, log } = t, s = solver(t), bad = [], heard = [], times = {};
  const must = (what, so) => { if (!so) bad.push(`${what} | ${JSON.stringify(s.st())}`); };
  app.sound.say = (x) => (heard.push(x), stage.film.wait(x.includes(" ") ? 1.1 : x.length > 8 ? 1.4 : 0.75));
  let known = "knows";
  app.keep.knows = () => known;
  /** A new game at this level with this number; item as keep writes it down. */
  const start = async (level, item) => {
    app.go("home"); await run(0.3); app.keep.setLevel("count", level, true); app.keep.due = () => [item]; app.keep.own("gus").flown = []; app.keep.own("gus").part = {}; heard.length = 0;
    const dice = Math.random; Math.random = () => 0.1; app.go("it"); await run(1.5); Math.random = dice;
  };
  const since = () => heard.splice(0).join(",");
  /** From the handle until he can go on; what glowed on the way, and when. */
  const pull = async () => {
    const t0 = stage.time, flights = s.st().flights, lit = [];
    await s.pull(); await run(0.1);
    for (let i = 0; i < 400 && !(s.st().waiting && !s.st().busy); i++) { const now = s.st().lit.join(); if (now && now !== lit.at(-1)) lit.push(now); await run(0.1); }
    return { took: stage.time - t0, lit, flew: s.st().flights > flights };
  };

  // The example, at his very first visit: then it is his turn.
  delete app.keep.data.seen["plane:watch"]; app.go("home"); await run(0.3); heard.length = 0; known = "new";
  let t0 = stage.time; app.go("it"); await run(1.5); await s.until(() => s.st().flights === 1 && s.st().waiting && !s.st().busy, 60);
  times.example = +(stage.time - t0).toFixed(1); must(`the example takes ${times.example} s`, times.example <= 9); must("no Now you", heard.includes("Now you!"));
  app.keep.once("plane:watch");

  // He reads it himself: he is told to load, but not how many until he taps the plate or needs help a second time.
  known = "knows"; await start(1, "3"); await s.ready(); await run(3.5);
  must("the number he knows was said at once", heard.includes("Let's load the plane!") && !heard.includes("three")); for (let i = 0; i < 70 && !heard.includes("three"); i++) await run(0.1); must("left alone, and the number not said", heard.includes("three")); since();
  await tap(() => app.now.plate().position.clone().add(app.now.plane.sprung.position)); await run(0.9); must("a tap on the plate is not answered", heard.includes("three"));
  for (const [how, level, item, word] of [["new", 1, "3", "three"], ["hard", 1, "3", "three"]]) { known = how; await start(level, item); await run(1.2); must(`a ${how} number was not said`, heard.includes(word)); }
  known = "knows"; await start(1, "4"); await s.load(); since(); await pull(); must("pulled, and the number not heard", heard.includes("four"));

  // Too few: only the missing places glow, one after the other, while it counts on.
  await start(1, "3"); await s.load({ one: -2 }); since();
  let got = await pull();
  must("too few flew", !got.flew);
  must(`what glowed for one of three: ${got.lit.join(" / ")}`, got.lit.join("/") === "one1/one1,one2");
  must("it does not count on", /one,two,three/.test(since()));
  await run(1); must(`the missing places do not stay lit: ${s.st().lit}`, s.st().lit.join() === "one1,one2");
  await tap(() => app.now.supply("one")); await run(1.5); must(`a filled place still glows: ${s.st().lit}`, s.st().lit.join() === "one2");
  await tap(() => app.now.item("one")); await run(1.5);

  // Too many: counted to the right number, the others go home by themselves, and the next pull flies.
  await start(1, "3"); await s.load({ one: 2 }); since();
  got = await pull();
  must("too many flew", !got.flew); must("not the right number in after it", s.st().have.one === 3 && !s.st().moving && s.st().misses === 1);
  must("it does not count to the number", /one,two,three/.test(since()));
  const stars = s.st().goal;
  got = await pull(); must("the next pull does not fly", got.flew);

  // A nought: its pile is there, and he leaves it alone.
  await start(9, "301"); await s.ready();
  must("no pile of tens for 301", s.st().want.ten === 0 && app.now.gear.ten.count >= 3);

  // Pace: from the handle to the next number.
  for (const [level, item, most] of [[1, "5", 9], [3, "10", 12], [6, "10+9", 12], [7, "90+9", 12], [9, "333", 12], [9, "3333", 12]]) {
    await start(level, item); await s.load(); const n = s.st().q.n; got = await pull();
    times[n] = +got.took.toFixed(1); must(`${n} did not fly`, got.flew); must(`${n}: ${times[n]} s to the next number`, got.took <= most);
  }
  log("TIMES", JSON.stringify(times));
  if (bad.length) log("FAILED", bad.join("; ")); else log("REPAIRS all good", stars);
};
