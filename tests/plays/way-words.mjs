/* What an outside tester missed: the word after he has read it, early touches, help after a miss, what is left in the road,
   a gate that says "run", and coming back to the same thing. Prints WORDS all well, or throws at the first thing that is not. */
import { WHOLE, sounds } from "../../next/engine/words.js";
import { solver } from "./way-first.mjs";
import { force, next } from "./way-must.mjs";

export default async (t) => {
  const { app, stage, run, hold, log } = t, s = solver(t), heard = [];
  const was = { say: app.sound.say, letter: app.sound.letter, play: app.sound.play };
  for (const kind of Object.keys(was)) app.sound[kind] = (x, o) => (heard.push([kind, x, stage.time]), was[kind].call(app.sound, x, o));
  const must = (ok, what) => { if (!ok) throw new Error(what + " | heard: " + JSON.stringify(heard.filter((h) => h[0] !== "play").slice(-20))); };
  const voice = () => heard.filter((h) => h[0] !== "play" && !Array.isArray(h[1])).map((h) => h[1]);
  /** The hand is there, and on the right one. */
  const shown = async (what) => { await s.until(() => app.guide.finger?.down, 30); const f = app.guide.finger, c = s.see().right; must(Math.hypot(f.x - c.home[0], f.y - c.home[1]) < 20, what); };
  const spelled = (text) => text.split(" ").map((w) => w.toLowerCase().replace(/[^a-z]/g, "")).flatMap((w) => (WHOLE.includes(w) ? [w] : sounds(w))); // "the" and "to" are said, not sounded.
  // Its sounds one by one, then the whole of it, once.
  const confirms = (text, said, where) => {
    const v = voice(), at = v.indexOf(said);
    must(at >= 0 && v.lastIndexOf(said) === at, `${where}: "${said}" once`);
    must(JSON.stringify(v.slice(at - spelled(text).length, at)) === JSON.stringify(spelled(text)), `${where}: the sounds of "${text}" come right before it`);
  };
  app.keep.once("gus:way");
  const card = (word) => s.see().cards.find((c) => c.text === word);

  // ---------- the word, after he has read it: one word, two words, a whole line ----------
  for (const [level, word, said] of [[1, "zip", "zip"], [6, "six hops", "Six hops!"], [6, "red van", "Red van!"], [7, "Dig in the mud.", "Dig in the mud."]]) {
    await force(t, s, level, word);
    const q = s.see().q; heard.length = 0;
    await s.give(card(word)); await s.until(() => s.see().q !== q, 60);
    confirms(word, said, `level ${level} read`);
  }
  // ---------- a wrong one: he hears what he chose, and which one to find; after the second the hand shows it ----------
  await force(t, s, 1, "hop");
  const other = s.wrong(0); heard.length = 0; await s.give(other); await s.until(() => voice().includes("hop"), 30);
  must(voice().join() === [other.text, "find", "hop"].join(), "first miss: what he chose, and once more which one to find");
  await s.ready(); await s.give(s.wrong(1)); await s.ready(); await shown("second miss: the hand shows the right one");

  // ---------- an early touch counts ----------
  await force(t, s, 1, "hop");
  let q = s.see().q; await s.give(card("hop"));
  await s.until(() => s.see().q !== q && s.see().cards.length && !s.see().cards[0].hidden, 60);
  q = s.see().q;
  must(s.see().state === "walk", "the plates are there before he stands");
  heard.length = 0;
  await run(0.2);
  const early = card(q.word), seen = () => { const [x, y] = stage.spot(early.group.getWorldPosition(app.now.robot.group.position.clone())); return { x, y }; };
  const finger = await hold(seen()); // Where he sees it, still on its way in.
  must(s.see().state === "walk", "he is still walking");
  await run(0.05); must(Math.abs(early.dip.x) > 1, "the plate dips at once"); await finger.off(); must(heard.some((h) => h[1] === "knock"), "and knocks");
  await s.until(() => s.see().q !== q, 60); // No second touch.
  // Another plate while the voice still says a miss is answered too.
  await s.ready(); q = s.see().q; await s.give(s.wrong(0)); await s.until(() => s.see().state === "read", 20);
  heard.length = 0; const second = s.wrong(1), other2 = await hold(s.mid(second)); await run(0.05);
  must(second.held && heard.some((h) => h[1] === "knock"), "no touch is swallowed");
  await other2.off();

  // ---------- a whole line: each one says itself, then he hears which one to find ----------
  heard.length = 0; await force(t, s, 7, "Hop on the log."); await s.until(() => voice().includes("find"), 30);
  q = s.see().q; must(q.plates.every((p) => voice().indexOf(p) >= 0 && voice().indexOf(p) < voice().indexOf("find")), "every line says itself before he is asked for one");
  await s.give(s.wrong(0)); await s.ready(); await s.give(s.wrong(1)); await s.ready(); await shown("a line: after two misses the hand shows it");
  q = s.see().q; await s.give(s.see().right); await s.until(() => s.see().q !== q, 60);

  // ---------- a touch while it happens hurries it, also through the longest ones ----------
  for (const [level, word] of [[7, "Nap on the bed."], [6, "six digs"], [6, "six kicks"], [1, "clap"]]) {
    await force(t, s, level, word);
    const was2 = s.see().q; await s.give(s.right()); await run(0.5); await t.tap({ x: t.wide * 0.4, y: t.high * 0.35 });
    const at0 = stage.time; await s.until(() => s.see().q !== was2 && s.reading(), 30);
    log("HURRIED", word, (stage.time - at0).toFixed(2));
    must(stage.time - at0 <= 1.5, `${word}: ${(stage.time - at0).toFixed(1)} s after a touch`);
  }

  // ---------- what he drove past does not stand in the next one ----------
  await force(t, s, 7, "Run to the bus.");
  const old = s.see().here; await next(t, s);
  const now = s.see().here; stage.scene.updateMatrixWorld(true);
  const left = [];
  const look = (o) => { if (!o.visible) return; if (o.geometry) { o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld); if (b.max.x > now.group.position.x - 2.5 && b.min.x < now.group.position.x + 2.5) left.push(b.min.x.toFixed(1)); } o.children.forEach(look); };
  look(old.group);
  must(old !== now && !left.length, "something of the last one is left in this one: " + left);

  // ---------- "run": a gate that opens and shuts, over and over ----------
  await force(t, s, 1, "run");
  const open = []; for (let i = 0; i < 70; i++) { await run(0.1); open.push(s.see().here.open()); }
  const shut = open.filter((v, i) => v < 0.05 && !(open[i - 1] < 0.05)).length, wide = open.filter((v, i) => v > 0.97 && !(open[i - 1] > 0.97)).length;
  must(shut >= 2 && wide >= 2, `open and shut in turn: ${shut} ${wide}`);

  // ---------- away and back: the same thing, the same words, and it speaks within 2 seconds ----------
  await force(t, s, 3, "hop");
  await next(t, s); q = s.see().q;
  await s.give(s.wrong(0)); await s.ready();
  const before = app.now; // The game he left answers until the new one stands: wait for the new one.
  app.go("home"); await s.until(() => app.id === "home"); await run(3);
  heard.length = 0; const from = stage.time; app.go("way"); await s.until(() => app.id === "way" && app.now !== before && app.now?.see && s.see().q, 60); await s.ready();
  await s.until(() => heard.some((h) => h[0] === "say"), 10); // He may stand before the voice has begun: then wait for it, and still count from when he went.
  const line = heard.find((h) => h[0] === "say");
  must(line && line[2] - from <= 2, "the first line within 2 s: " + (line && (line[2] - from).toFixed(1)));
  must(s.see().q.word === q.word && s.see().q.thing === q.thing && s.see().q.plates.join() === q.plates.join(), `the same as before: ${q.plates} now ${s.see().q.plates}`);
  await s.give(s.wrong(1)); await s.ready(); await shown("what he had already tried still counts");
  log("WORDS all well");
};
