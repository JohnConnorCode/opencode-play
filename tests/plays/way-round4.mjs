/* What a child-tester found by hand, held fast: counting is plain, "to" and "the" are whole words, the example stays, the robot shows
   what there is to do before the plates come, each plate says itself, and in a quiet spell the hand comes. Prints ROUND {fault: true when it is gone}. */
import { Box3, Vector3 } from "../../next/engine/three.js";
import { solver } from "./way-first.mjs";
import { force } from "./way-must.mjs";

export default async (t) => {
  const { app, stage, run, tap, log, wide } = t, s = solver(t), said = [], out = {};
  const say = app.sound.say, letter = app.sound.letter, play = app.sound.play, heard = [], when = [];
  app.sound.say = (x, o) => (said.push(x), when.push(stage.time), say.call(app.sound, x, o));
  app.sound.letter = (x) => (said.push("-" + x), when.push(stage.time), letter.call(app.sound, x));
  app.sound.play = (x, o) => (heard.push(x), play.call(app.sound, x, o));

  // The first visit: touches beside the plates, on the sky and on him, and the showing goes on as before.
  await s.until(() => said.includes("Watch me!"), 20);
  const from = stage.time, word = s.see().q.word;
  await tap({ x: wide * 0.9, y: 40 }); await run(0.3); await tap({ x: wide * 0.5, y: 60 });
  await s.until(() => said.includes("Now you!"), 30);
  const shown = said.slice(said.indexOf("Watch me!") + 1, said.indexOf("Now you!"));
  out.example = stage.time - from > 4 && [...word].every((c) => shown.includes("-" + c)) && shown.includes(word);

  // Every plate says itself, from left to right and one at a time, then he hears which one to find; when he is quiet the hand shows it.
  const since = said.length; await s.until(() => said.slice(since).includes("find"), 30);
  const names = said.map((x, i) => [x, when[i]]).slice(since).filter(([x]) => s.see().cards.some((c) => c.text === x)).slice(0, 3);
  await s.until(() => app.guide.finger?.down, 30); const f = app.guide.finger, c0 = s.see().right;
  out.quiet = names.map(([x]) => x).join() === s.see().cards.map((c) => c.text).join() && Math.hypot(f.x - c0.home[0], f.y - c0.home[1]) < 20;
  out.pauses = names.slice(1).every(([, at], i) => at - names[i][1] >= 0.4);

  // Six are six small ones in a row with room between; big is one single huge one.
  const sizes = () => { const here = s.see().here; here.group.updateMatrixWorld(true); return here.items.map((o) => new Box3().setFromObject(o)); };
  let counts = true;
  for (const act of ["hop", "dig", "kick"]) {
    await force(t, s, 6, `six ${act}s`);
    const six = sizes(), gaps = six.slice(1).map((b, i) => b.min.x - six[i].max.x), mids = six.map((b) => b.getCenter(new Vector3()).z);
    await force(t, s, 6, `big ${act}`);
    const big = sizes(), of = (b) => { const v = b.getSize(new Vector3()); return Math.max(v.x, v.y); };
    counts &&= six.length === 6 && gaps.every((g) => g > 0.08) && Math.max(...mids) - Math.min(...mids) < 0.05 && big.length === 1 && of(big[0]) > 1.6 * of(six[0]);
  }
  out.counts = counts;

  // "to" and "the" light up whole and are said as words.
  await force(t, s, 7, "Run to the bus.");
  const run1 = s.see().cards.find((c) => c.text === "Run to the bus.");
  out.units = run1.units.map((u) => u.ch).join() === "r,u,n,to,the,b,u,s";
  said.length = 0;
  const q = s.see().q;
  await s.give(s.right());
  await s.until(() => s.see().q !== q, 40);
  out.whole = said.includes("to") && said.includes("the") && !said.some((x) => x === "-t" || x === "-o" || x === "-th" || x === "-e");

  // Before the plates: a yawn with his eyes shut where he is to nap, the bus honks and rolls where he is to run.
  const shows = [];
  for (const [level, word, seen] of [[1, "nap", () => s.see().eyes < 0.2], [7, "Nap on the bed.", () => s.see().eyes < 0.2], [7, "Run to the bus.", () => s.see().here.rolled() > 0.5 && heard.includes("toot")]]) {
    await force(t, s, level, word);
    const kept = app.keep.own("gus")["way-q"];
    app.go("home"); await s.until(() => app.id === "home");
    app.keep.put("gus", "way-q", kept); heard.length = 0; app.go("way");
    await s.until(() => app.id === "way" && app.now?.see && s.see().cards.length && !s.see().cards[0].hidden, 60);
    shows.push(seen()); // Already so when the plates first come.
  }
  out.shows = shows.every(Boolean);

  // No bus drives by, at night or next door to it, while a plate speaks of one. (land: the night country.)
  await force(t, s, 7, "Run to the bus."); const gone = !s.see().land.goer.visible;
  await force(t, s, 7, "Kick the can."); const next = !s.see().land.goer.visible;
  await force(t, s, 7, "Hop on the log."); out.nobus = gone && next && s.see().land.goer.visible;
  // The letter that is sounded is told by its colour alone: nothing is drawn under it, so nothing can run into a tail.
  await force(t, s, 1, "dig"); await s.give(s.right());
  let clear = null;
  for (let k = 0; k < 400 && clear === null; k++) {
    await run(0.1);
    const c = s.see().cards.find((c) => c.lit);
    if (!c) continue;
    c.lit.geometry.computeBoundingBox();
    const u = c.units.find((u) => { const b = c.lit.geometry.boundingBox; return u.x >= b.min.x && u.x <= b.max.x; }), b = c.lit.geometry.boundingBox;
    clear = !!u && b.min.y > u.y - u.high * 0.55 && b.max.x - b.min.x < u.high;
  }
  out.noline = clear === true;

  // The heap is one broad low mound of earth.
  const box = () => { const [m] = sizes(); return m.getSize(new Vector3()); };
  const mound = box();
  out.earth = s.see().here.items.length === 1 && mound.y < mound.x * 0.45 && mound.x > 2;

  // Under the zip line the ground is gone and a river lies below the road.
  await force(t, s, 1, "zip"); await run(0.3);
  const river = new Box3().setFromObject(s.see().here.group.children[0]);
  out.river = s.see().ground.ford.visible === false && river.max.y < 0.02 && river.min.y < -0.4; // Sunk: banks from road level down, water below.

  // The puppy looks up at its wish and hops for it when the question comes.
  await force(t, s, 6, "red van");
  const kept = app.keep.own("gus")["way-q"];
  app.go("home"); await s.until(() => app.id === "home");
  app.keep.put("gus", "way-q", kept); heard.length = 0; app.go("way");
  await s.until(() => app.id === "way" && app.now?.see && s.see().cards.length && !s.see().cards[0].hidden, 60); await run(0.3);
  out.wish = heard.includes("yip");
  log("ROUND", JSON.stringify(out));
};
