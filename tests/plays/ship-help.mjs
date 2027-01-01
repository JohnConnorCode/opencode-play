// A first visit in which he does not know what to touch: left alone twice, the hand shows him the container that comes next; then the horn and an empty place too early. Prints HELP {…}.
import { solver } from "./ship-first.mjs";
import * as S from "../../next/games/ship-rules.js";
export default async (t) => {
  const { app, stage, run, tap, log } = t, s = solver(t), see = s.see, heard = [], was = { say: app.sound.say, letter: app.sound.letter };
  for (const k of Object.keys(was)) app.sound[k] = (x, o) => (heard.push({ kind: k, x, at: stage.time }), was[k].call(app.sound, x, o));
  const loose = () => see().items.filter((x) => !x.at && x.mode === "seat"), lamps = () => (see().lamps.visible ? see().lamps.count : 0);
  await s.until(() => heard.some((h) => h.x === "Now you!") && see().phase === "play", 60); await run(0.5);

  /* How many crates on the quay left the ground, how many places glowed, how often the glow went out, and what was said. */
  const watch = async (secs, from = stage.time) => {
    const top = loose().map(() => 0);
    let most = 0, out = 0, was = 0;
    for (let i = 0; i < secs * 20; i++) {
      await run(0.05);
      loose().forEach((x, k) => (top[k] = Math.max(top[k], x.mesh.position.y - x.home.y)));
      const n = lamps();
      if (was && !n) out++;
      most = Math.max(most, (was = n));
    }
    const said = heard.filter((h) => h.at >= from - 0.1);
    return { hopped: top.filter((y) => y > 0.3).length, of: top.length, glows: most, blinks: out, word: said.some((h) => h.x === see().round.word), sound: said.filter((h) => h.kind === "letter").map((h) => h.x).join("") };
  };
  const r = { empty: see().round.trays.filter((id) => id === null).length, first: see().round.parts[see().round.trays.indexOf(null)] };
  // Which container the hand points at, and what is said with it.
  const next = () => S.wanted(see().round).find((w) => w.tray === see().round.trays.indexOf(null)).id;
  for (const k of ["once", "twice"]) {
    const from = stage.time; await s.until(() => app.guide.finger?.down, 20); const f = app.guide.finger, [x, y] = stage.spot(see().mid(next()));
    r[k] = { after: Math.round(stage.time - from), off: Math.round(Math.hypot(f.x - x, f.y - y)), word: heard.some((h) => h.at >= from && [h.x].flat().includes(see().round.word)), sound: heard.filter((h) => h.kind === "letter" && h.at >= from).map((h) => h.x).join("") };
    await s.until(() => !app.guide.finger, 10);
  }
  await run(1);
  let from = stage.time; await tap(see().knob); r.horn = await watch(2.2, from);
  await run(1);
  from = stage.time; await tap(see().frame(see().round.trays.lastIndexOf(null))); r.place = await watch(2.2, from);
  log("HELP", JSON.stringify(r));
};
