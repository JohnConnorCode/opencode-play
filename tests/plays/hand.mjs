/* Somebody plays by hand: one touch, then see and hear what comes of it. The clock stands still in between.
   HAND=/some/where.sock node scripts/play.mjs next/games/workshop.js tests/plays/hand.mjs out 390 664
     curl -s --unix-socket /some/where.sock 'http://hand/tap?x=100&y=500'             also &s=3: how long to look afterwards (2)
     curl -s --unix-socket /some/where.sock 'http://hand/drag?x=100&y=500&to=200,300&for=0.6'
     curl -s --unix-socket /some/where.sock 'http://hand/wait?s=5'                    nobody touches anything
     curl -s --unix-socket /some/where.sock 'http://hand/home'  or  /again            away, and back into the game
   In front: LEVEL=3 every skill at that level, STARS=20 he has that many, WHO=rex another robot, PLACE=ice (beach, jungle, moon) where he drives.
   The answer: what was said and heard, a picture of now, and a strip of four moments since the touch, from left to right. */
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { png } from "../../scripts/draw.mjs";
import { names } from "../../next/engine/levels.js";
export default async ({ app, run, tap, drag, shot, picture, wide, high }) => {
  const { LEVEL, STARS, WHO, PLACE } = process.env, open = async () => { app.go("it", WHO ? { who: WHO } : PLACE ? { place: PLACE } : undefined); for (let i = 0; i < 100 && (i < 2 || !app.now); i++) await run(0.05); };
  if (LEVEL) for (const s of names) app.keep.setLevel(s, +LEVEL); if (STARS) app.keep.data.stars = +STARS; if (LEVEL || STARS || WHO || PLACE) await open();
  let heard = [], n = 0; const s0 = { ...app.sound }; app.sound.say = (x) => (heard.push(`says "${x}"`), s0.say(x)); app.sound.letter = (x) => (heard.push(`says the sound of ${x}`), s0.letter(x)); app.sound.play = (x, how) => (heard.push(x), s0.play(x, how));
  const watch = async (seconds, first = []) => { const list = [...first], k = 4 - list.length; for (let i = 1; i <= k; i++) { await run(seconds / k); list.push(shot()); } return list; };
  fs.rmSync(process.env.HAND, { force: true }); let turn = Promise.resolve();
  const server = http.createServer((q, r) => (turn = turn.then(async () => {
    const u = new URL(q.url, "http://hand"), v = (k, d) => (u.searchParams.has(k) ? +u.searchParams.get(k) : d), what = u.pathname.slice(1), at = { x: v("x", -1), y: v("y", -1) }; heard = []; n++;
    if (what === "bye") { r.end("bye\n"); server.close(); return; }
    if ((what === "tap" || what === "drag") && !(at.x >= 0 && at.y >= 0 && at.x <= wide && at.y <= high)) return void r.end(`outside the screen, it is ${wide} by ${high}\n`);
    if (what === "tap") await tap(at); if (what === "drag") { const [x, y] = u.searchParams.get("to").split(",").map(Number); await drag(at, { x, y }, v("for", 0.6)); }
    if (what === "home") app.go("home"); if (what === "again") await open();
    const list = await watch(Math.min(20, v("s", 2))), file = picture(`${n} ${what}`, list), now = path.join(path.dirname(file), "now.png"), f = wide / list[3].w; png(now, [list[3]]);
    r.end(`second ${app.stage.time.toFixed(1)}. Heard: ${heard.join(", ") || "nothing"}\nNow: ${now}${f > 1.01 ? ` (a place on the screen = place in this picture × ${f.toFixed(3)})` : ""}\nSince the touch: ${file}\n`);
  }).catch((e) => r.end("BROKEN " + e.stack + "\n")))).listen(process.env.HAND);
  await new Promise((yes) => server.on("close", yes));
};
