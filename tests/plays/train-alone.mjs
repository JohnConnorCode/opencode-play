// A child alone: he does nothing, does the wrong thing, then the right one. What he hears, and where the hand comes. Prints ALONE {…}.
import { solver } from "./train-first.mjs";
export default async (t) => {
  const { app, stage, run, tap, log } = t, s = solver(t), said = [];
  const say = app.sound.say;
  app.sound.say = (x, o) => (said.push([x].flat().join(" ")), say.call(app.sound, x, o));
  let taps = [];
  stage.steps.add(() => app.guide.finger?.down && taps.push(app.guide.finger));
  // Watches until the voice has said the line and the hand has touched its place.
  const help = async (line, places, most = 14) => {
    const got = { said: false, shown: false, near: false };
    for (let i = 0; i < most * 20 && !(got.said && got.near); i++) {
      await run(0.05);
      got.said ||= said.includes(line);
      for (const f of taps.splice(0)) {
        got.shown = true;
        got.near ||= places().some((p) => { const [x, y] = stage.spot(p); return Math.hypot(f.x - x, f.y - y) < 60; });
      }
    }
    said.length = 0; taps = [];
    return got;
  };
  // The blocks that belong on the first free wagon.
  const next = () => { const r = s.see().round, i = r.trays.indexOf(null); return s.loose().filter((b) => b.text === r.parts[i]).map((b) => s.see().mid(b.id)); };
  const build = () => `build ${s.see().round.word}`;
  await s.until(() => said.includes("Now you!"), 40);
  await s.ready(); said.length = 0;
  const out = { first: await help(build(), next) };
  out.quiet = await help(build(), next);
  // Wrong: a pull at the engine with empty wagons.
  await tap(() => s.see().train.engine.root.position.clone().add(s.see().train.group.position).add({ x: 1.1, y: 1.4, z: 0 }));
  out.early = await help(build(), next, 4);
  // Every letter in a wrong place: the handle comes down, and the first time the hand shows it at once. Then he pulls, wrong.
  said.length = 0; taps = []; await s.fill(true);
  out.whistle = await help("Pull the whistle!", () => [s.see().knob], 4);
  await s.pull(); said.length = 0; taps = [];
  const from = stage.time;
  out.wrong = await help(build(), next);
  out.after = +(stage.time - from).toFixed(1);
  // Right: the word is built, and he pulls.
  await s.fill(false); await s.pull(); out.right = s.see().phase;
  // Home and back: no showing by the app, he hears the word and sees the hand when he waits.
  app.go("home"); await s.until(() => app.id === "home");
  said.length = 0; app.go("it"); await s.ready();
  out.later = await help(build(), next);
  log("ALONE", JSON.stringify(out));
};
