// His first visit: the app builds the first bridge itself, then he builds: one too short, then right, until the star is his.
// HIS=1: he does not wait, he taps a crate: it hops and the app goes on. Prints FIRST {…} for the test. PICTURES=1 draws it.
import { solver } from "./bridge-solve.mjs";
export default async (t) => {
  const { app, run, tap, drag, picture, log, env } = t, s = solver(t), out = { lines: [], tried: [], sounds: [], shown: false, missed: null }, look = (name) => env.PICTURES && picture(name);
  const say = app.sound.say, tried = app.keep.tried, play = app.sound.play;
  app.sound.say = (x) => (out.lines.push([x].flat().join(" ")), say.call(app.sound, x));
  app.sound.play = (x, o) => (out.sounds.push(x), play.call(app.sound, x, o));
  app.keep.tried = (x) => (out.tried.push([x.item, x.right, !!x.helped]), tried.call(app.keep, x));
  app.go("home"); await run(0.3); delete app.keep.data.seen["bridge:watch"]; out.lines.length = 0; app.go("it"); await s.until(() => app.now?.probe);
  await run(0.8); look("watch me");
  if (env.HIS) await tap(s.P().shelf.find((x) => x.len === 1));
  { await s.until(() => s.P().laid.length === 2); look("the app has laid them"); await s.until(() => s.P().q.item !== "2" || s.P().phase === "show"); look("over"); await s.ready(); out.shown = out.tried.length === 0; }
  look("his turn");
  // Too short, on purpose: Gus hangs over the end, comes back, and everything stays.
  await s.lay(Math.min(...s.P().shelf.map((x) => x.len))); if (s.end() >= s.P().q.n) await s.off();
  const q = s.P().q, n = s.P().laid.length; await s.push(); await s.until(() => s.P().phase === "help"); look("too short"); await s.ready(); out.missed = s.P().q === q && s.P().laid.length === n;
  for (let i = 0; i < 2; i++) { await s.bridge(); look("bridge " + i); }
  await s.build(); await s.push(); await s.until(() => app.keep.stars("gus") > 0, 40); look("the star"); await s.until(() => s.P().phase === "build"); await s.ready(); look("another");
  log("FIRST", JSON.stringify({ ...out, stars: app.keep.stars("gus"), seconds: Math.round(app.stage.time) }));
};
