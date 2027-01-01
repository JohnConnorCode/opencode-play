// What somebody who had never seen it stumbled over: the horn and the thing answer a tap, the crane does not make him wait,
// the horn is not talked about at once, a wrong word is sounded out, and what he left is there when he comes back. Prints AGAIN {…}.
import { solver } from "./ship-first.mjs";
export default async (t) => {
  const { app, stage, run, tap, log } = t, s = solver(t), r = {}, heard = [], was = { play: app.sound.play, say: app.sound.say, letter: app.sound.letter };
  for (const k of Object.keys(was)) app.sound[k] = (x, o) => (heard.push({ kind: k, x, at: stage.time }), was[k].call(app.sound, x, o));
  const see = s.see, said = (line, from = 0) => heard.filter((h) => h.kind === "say" && h.x === line && h.at >= from).length, round = (n) => Math.round(n * 100) / 100;
  const full = () => see().round.trays.every((id) => id !== null), home = () => see().items.every((x) => !x.wrong && x.mode !== "free" && x.mode !== "queue");
  const open = async () => { app.go("home"); await s.until(() => app.id === "home"); app.go("it"); await s.ready(); };
  app.keep.once("ship:first"); app.keep.setLevel("spell", 4, true);
  await open(); await run(1.5);

  // The thing he spells: its word as often as he likes, and every third time the sounds knock in the empty places.
  const word = see().round.word, who = () => see().passenger.middle;
  let from = stage.time;
  for (let i = 0; i < 2; i++) { await tap(who()); await run(0.5); }
  const knocks = () => heard.filter((h) => h.x === "knock" && h.at >= from).length;
  const early = knocks();
  await tap(who());
  let lit = 0;
  for (let i = 0; i < 100; i++) { await run(0.05); if (see().rim.visible) lit++; }
  r.words = said(word, from); r.knocks = [early, knocks(), see().round.parts.length, lit > 10, !see().rim.visible];

  // Three containers touched one after another: each is on its way at once, stands within 1.1 s, and none is lost.
  const three = see().round.parts.slice(0, 3).reduce((list, text) => [...list, s.loose().find((b) => b.text !== text && !list.includes(b))], []).map((b) => see().items[b.id]), took = [], began = [];
  const at = [], p0 = [];
  const watch = async (secs) => { for (let k = 0; k < secs * 60; k++) { await run(1 / 60); three.forEach((it, i) => { if (at[i] === undefined) return; if (began[i] === undefined && it.mesh.position.distanceTo(p0[i]) > 0.05) began[i] = round(stage.time - at[i]); if (took[i] === undefined && it.mode === "seat" && it.at) took[i] = round(stage.time - at[i]); }); } };
  // While a place is empty there is no ring.
  r.noRing = !see().ringUp && !see().ring.visible;
  let last = 0;
  for (const [i, it] of three.entries()) { p0[i] = it.mesh.position.clone(); at[i] = stage.time; await tap(see().mid(it.data.id)); if (full()) last ||= at[i]; else r.noRing &&= !see().ringUp && !see().ring.visible; await watch(0.1); }
  await watch(2.5);
  r.began = Math.max(...began); r.stood = Math.max(...took); r.lost = 3 - three.filter((it) => it.at && see().round.trays.includes(it.data.id)).length;

  // With the last one filled the ring is there, big, and he is told at once.
  for (const b of s.loose()) { if (full()) break; last = stage.time; await tap(see().mid(b.id)); await run(full() ? 0.2 : 1.3); }
  if (see().round.parts.every((text, i) => see().round.blocks[see().round.trays[i]].text === text)) throw new Error("meant to be wrong");
  const line = heard.find((h) => h.kind === "say" && h.x === "Pull the horn!" && h.at >= last);
  r.atOnce = line ? round(line.at - last) : 99;
  await run(0.8); r.ring = Math.round(see().ring.visible && see().ringUp ? see().ringSize : 0);

  // He leaves it: after five quiet seconds Pip pulls. The word is sounded out left to right, the right ones stay and light, the wrong ones hop home.
  const parts = see().round.parts, right = see().round.trays.map((id, i) => see().round.blocks[id].text === parts[i]), wrong = see().round.trays.filter((_, i) => !right[i]).map((id) => see().items[id]);
  const quiet = app.touch.last, nodded = new Set();
  await s.until(() => see().phase !== "play", 12);
  from = stage.time; r.pip = round(from - quiet);
  let backAt = null, glows = 0;
  for (let i = 0; i < 130; i++) {
    await run(0.05); see().items.forEach((x) => Math.abs(x.nod.x) > 0.02 && nodded.add(x.data.id));
    if (backAt === null && wrong.every((x) => !x.at && x.mode === "seat" && !x.wrong)) backAt = stage.time;
    glows = Math.max(glows, see().lamps.visible ? see().lamps.count : 0);
  }
  r.backIn = round(backAt - from);
  const empty = () => see().round.trays.filter((id) => id === null).length;
  r.lit = [glows >= parts.length, see().lamps.visible && see().lamps.count === empty()];
  const letters = heard.filter((h) => h.kind === "letter" && h.at >= from - 0.1);
  r.sounded = letters.slice(0, parts.length).map((h) => h.x).join("") === parts.join("") && letters[parts.length - 1].at - letters[0].at > 0.4;
  r.nodded = nodded.size === right.filter(Boolean).length; r.back = see().round.trays.every((id, i) => (id !== null) === right[i]) && home();
  r.slow = said(word, from) >= 1;

  // Twice wrong: the hand shows the one that comes next, he puts it there himself, the hand goes on to the next, and this word brings no part of the star.
  await s.fill(true); await run(0.8); await tap(see().ring.position); await run(4);
  const shows = async (b) => { const on = () => { const f = app.guide.finger, [x, y] = stage.spot(see().mid(b.id)); return !!f?.down && Math.hypot(f.x - x, f.y - y) < 30; }; for (let i = 0; i < 100 && !on(); i++) await run(0.1); return on(); };
  const nextUp = () => { const i = parts.findIndex((t, k) => see().round.trays[k] === null); return s.loose().find((x) => x.text === parts[i]); };
  const first = nextUp();
  r.lights = await shows(first);
  await tap(see().mid(first.id)); await run(1.5);
  const second = nextUp();
  r.moved = !second || (await shows(second));
  const had = see().goal.n;
  await s.fill(false); await run(0.6);
  const w0 = see().round; await tap(see().ring.position); await s.until(() => see().round !== w0, 20); await s.ready(); await run(1);
  r.noStar = see().goal.n === had;

  // The trumpet, the rope and the full ship herself pull just the same.
  r.pulls = [];
  for (const where of ["bell", "ring", "hull"]) {
    await s.fill(true); await run(1);
    from = stage.time;
    await tap(where === "ring" ? see().ring.position.clone() : see()[where]); await run(0.5);
    r.pulls.push(heard.some((h) => h.x === "horn" && h.at >= from) && !full());
    await run(6); await s.ready();
  }

  // He goes away in the middle: the same ship, the same word, the right ones still on it, and the word within two seconds.
  const want = see().round.parts.findIndex((_, i) => see().round.trays[i] === null), b = s.loose().find((x) => x.text === see().round.parts[want]);
  await tap(see().mid(b.id)); await run(1.5);
  const before = { word: see().round.word, shape: see().ship.shape, on: see().round.trays.map((id) => (id === null ? "" : see().round.blocks[id].text)).join(",") };
  app.go("home"); await s.until(() => app.id === "home"); await run(2);
  from = stage.time; app.go("it"); await s.until(() => app.now?.see && said(before.word, from), 10);
  r.wordAfter = round(heard.find((h) => h.kind === "say" && h.x === before.word && h.at >= from).at - from);
  r.same = see().round.word === before.word && see().ship.shape === before.shape && see().round.trays.map((id) => (id === null ? "" : see().round.blocks[id].text)).join(",") === before.on;
  await s.ready(); await run(1);

  // Right: the way out to sea is long; a touch in its first 2 s changes nothing, after that the next ship comes.
  await s.fill(false); await run(0.8);
  let r0 = see().round;
  await tap(see().ring.position.clone());
  await s.until(() => see().phase === "leave", 10);
  from = stage.time;
  await run(1.2); await tap({ x: t.wide / 2, y: t.high * 0.45 }); await run(0.2);
  r.kept = see().round === r0;
  await run(from + 2.1 - stage.time);
  // Only a touch on her sends her off: one on the empty quay, far below her, changes nothing.
  await tap({ x: t.wide / 2, y: t.high * 0.75 }); await run(0.2);
  r.stays = see().round === r0 && see().phase === "leave";
  const touched = stage.time;
  await tap(see().hull);
  await s.until(() => see().round !== r0 && see().phase === "play", 5);
  r.next = round(stage.time - touched);
  await run(4);
  // Left alone she sails far.
  await s.fill(false); await run(0.8); r0 = see().round;
  await tap(see().ring.position.clone()); await s.until(() => see().phase === "leave", 10);
  from = stage.time; await s.until(() => see().round !== r0, 20); r.voyage = round(stage.time - from);
  await s.ready(); await run(2); r.ships = see().fleet.length;
  // A grown-up changes the level while a word is half done: the next one is new, and of that level.
  const half = see().round.word, to = app.keep.level("spell") === 4 ? 2 : 4; app.go("home"); await s.until(() => app.id === "home"); app.keep.setLevel("spell", to, true);
  app.go("it"); await s.until(() => app.id !== "home"); await s.ready(); r.fresh = see().round.word !== half && app.keep.own("gus").cargo.level === to;
  log("AGAIN", JSON.stringify(r));
};
