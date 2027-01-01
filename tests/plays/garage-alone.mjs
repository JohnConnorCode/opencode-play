// A child who is alone and cannot read: he does only what the voice says and the hand shows. Prints ALONE when he is called, shown the pull, drives by it every time, and is never left without help for long.
import { player } from "./garage-first.mjs";

export default async (p) => {
  const { app, run, drag, log } = p, { g, must } = player(p), said = [], say = app.sound.say; app.sound.say = (x, o) => (said.push(String(x)), say.call(app.sound, x, o));
  app.go("home"); await run(0.3); app.go("it"); let quiet = 0, longest = 0, drives = 0;
  for (let i = 0; i < 1200 && drives < 4; i++) {
    await run(0.1); quiet += 0.1; longest = Math.max(longest, quiet);
    if (!app.guide.finger?.down) continue;
    const from = { x: app.guide.finger.x, y: app.guide.finger.y }; let to = from; for (let k = 0; k < 60 && app.guide.finger?.down; k++) { to = { x: app.guide.finger.x, y: app.guide.finger.y }; await run(0.05); }
    await run(0.4); const way = g().he.way, x = way.x, z = way.z; must(Math.hypot(to.x - from.x, to.y - from.y) > 20, "the hand shows no pull");
    await drag(from, to, 1); await run(1.5); must(Math.hypot(way.x - x, way.z - z) > 2, `the pull the hand shows does not drive him: ${Math.hypot(way.x - x, way.z - z).toFixed(1)}`); drives++; quiet = 0;
  }
  must(drives === 4, `the hand came ${drives} times in two minutes`); must(said.some((x) => /drive/i.test(x)), "no voice says what to do: " + said); must(longest < 20, `alone for ${longest.toFixed(0)} seconds`);
  log("ALONE", JSON.stringify({ drives, longest: Math.round(longest), said }));
};
