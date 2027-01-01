/* A child who is alone, cannot read and knows nothing himself: he does what the hand shows, once a voice has said something, and otherwise nothing at all. Does he get his star? Prints ALONE {…}, for every game the same:
   PLAIN=1 node scripts/play.mjs next/games/x.js tests/plays/alone.mjs out 390 664     STARS=3 so many shall he win, MOST=300 in so many seconds, WRONG=1 the first time he touches somewhere beside it, THUMB=left|right the thumb of the hand that holds the phone lies on the lower corner all the time and trembles */
import { readFileSync } from "node:fs";
import { takes } from "../../next/engine/sound.js";
import { thumb } from "./thumb.mjs";
const VOICE = JSON.parse(readFileSync(new URL("../../next/sounds/words.json", import.meta.url), "utf8"));
export default async ({ app, stage, run, tap, drag, hold, log, env, wide, high }) => {
  const want = +(env.STARS || 1), most = +(env.MOST || 300), stars = app.keep.data.stars, say = app.sound.say, out = { bad: [], acts: 0, seconds: 0, longest: 0, lines: [] };
  let said = 0, still = 0, last = ""; const bad = (x) => out.bad.includes(x) || out.bad.push(x);
  app.sound.say = (x, o) => { if (!Array.isArray(x)) { if (takes(VOICE, x).length) said++; else if (/^[A-Z]\w*$/.test(x)) return say.call(app.sound, x, o); /* the name of a thing he touched: tests/next-words.mjs has the list of those */ else bad(`“${x}” has no voice: he hears nothing`); last = x; if (!out.lines.includes(x)) out.lines.push(x); } return say.call(app.sound, x, o); };
  if (env.THUMB) await thumb({ stage, hold, wide, high }, env.THUMB);
  while (app.keep.data.stars < stars + want && stage.time < most) {
    const f = app.guide.finger; if (!f?.down) { await run(0.05); still += 0.05; if (still > 45) { bad(`nobody shows him anything for 45 s, after “${last}”`); break; } continue; }
    const from = { x: f.x, y: f.y }; if (!said) bad(`the hand shows something and nobody says what, after “${last}”`); if (from.x < 0 || from.y < 0 || from.x > wide || from.y > high) bad(`the hand points beside the screen after “${last}”`);
    out.longest = Math.max(out.longest, Math.round(still)); still = said = 0; out.acts++;
    if (env.WRONG && out.acts === +env.WRONG) { await run(0.2); await tap({ x: wide * 0.5, y: high * 0.4 }); continue; }
    if (!f.pulls) { await run(0.25); await tap(from); } else { let to = from; for (let i = 0; i < 80 && app.guide.finger?.down; i++) { to = { x: app.guide.finger.x, y: app.guide.finger.y }; await run(0.05); } await run(0.2); await drag(from, to, 0.5); }
    await run(0.3);
  }
  out.stars = app.keep.data.stars - stars; out.seconds = Math.round(stage.time); if (out.stars < want) bad(`${out.stars} of ${want} stars in ${out.seconds} s`); log("ALONE", JSON.stringify(out));
};
