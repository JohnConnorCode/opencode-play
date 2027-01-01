// The cat tapped again while it still moves answers again: never a silent finger. Upright tablet. Prints CAT.
import { solver } from "./train-first.mjs";
export default async (t) => {
  const { app, run, tap, log } = t, s = solver(t), heard = [], play = app.sound.play;
  app.sound.play = (x, how) => (heard.push(x), play.call(app.sound, x, how));
  app.go("it"); await s.ready(); await run(3);
  const at = { x: 501, y: 1135 }, tapped = async () => { heard.length = 0; await tap(at); await run(0.15); return heard.join("+"); };
  const first = await tapped(), again = await tapped();
  log("CAT", first && again ? "answers twice" : "silent", JSON.stringify([first, again]));
};
