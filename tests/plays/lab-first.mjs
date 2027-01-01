// The Rolling lab, his first visit: the lever, the crash, then numbers and races up to the first star (one guess wrong), and his free moment with both ramps.
// PLAIN=1 SEED=1 node scripts/play.mjs next/games/lab.js tests/plays/lab-first.mjs out 390 664     Prints FIRST {…}. Without PLAIN and with PICTURES=1 it draws.
import assert from "node:assert/strict";

export function lab({ app, stage, run, tap }) {
  const see = () => app.now.see();
  const state = () => JSON.stringify({ mode: see().mode, phase: see().phase, bet: see().bet, q: see().q?.key, loose: see().loose, goal: see().goal?.n });
  const until = async (f, most = 60) => { for (let i = 0; i < most * 20 && !f(); i++) await run(0.05); if (!f()) throw new Error("waited in vain: " + f + " | " + state()); };
  /** Is there something he can touch here, in the world? */
  const there = (v) => { const [x, y] = see().spot(v); return !!app.touch.find(x, y); };
  const winner = () => ({ blue: 0, orange: 1, both: 2 })[see().q.winner];
  const asked = () => see().mode === "race" && see().phase === "wait" && !!see().q && see().bet === null;
  /** He has said which one, and the lever waits for him. */
  const said = () => see().mode === "race" && see().phase === "wait" && !!see().q && see().bet !== null;
  const roll = () => see().mode === "roll" && see().phase === "wait";
  const crash = () => see().mode === "crash" && see().phase === "wait";
  /** The picture stands still, and what he pulled aside has glided back (within ten seconds). From then on one touch must do. */
  const still = async () => { let was = see().spot(see().lever); for (let i = 0; i < 100; i++) { await run(0.1); const now = see().spot(see().lever); if (Math.hypot(now[0] - was[0], now[1] - was[1]) < 0.3 && Math.abs(stage.sway.yaw.x) + Math.abs(stage.sway.pitch.x) < 0.02) return; was = now; } throw new Error("the picture never stands still | " + state()); };
  /** The goal that is up now, done: right, or once wrong. */
  async function goal({ wrong = false } = {}) {
    await until(() => asked() || said() || roll() || crash() || see().loose);
    if (see().loose) await until(() => !see().loose, 60);
    await run(0.6);
    if (said()) { await still(); await tap(see().lever); await until(() => see().loose || see().phase === "star" || see().mode !== "race", 90); return "race"; }
    if (crash()) { await still(); await tap(see().lever); await until(roll, 60); return "crash"; }
    if (roll()) { await still();
      const want = see().want - see().row.base;
      for (let i = 0; i < 25 && see().k !== want; i++) { await tap(see().k < want ? see().plus : see().minus); await run(0.3); }
      await still(); await tap(see().lever); await until(() => see().phase !== "wait", 10); await until(() => see().phase === "wait" || see().phase === "star", 60); return "roll";
    }
    await still(); const i = winner(), at = i < 2 ? see().lanes[i === undefined ? 0 : wrong ? 1 - i : i].body.position.clone() : see().flag.position.clone().set(see().slots[2][0], 0.1, see().slots[2][1]);
    await tap(at); await run(1); assert.notEqual(see().bet, null, "a tap on a ball is his guess");
    await still(); await tap(see().lever); await until(() => see().loose || see().phase === "star" || see().mode !== "race", 90); return "race";
  }
  return { see, state, until, still, there, winner, asked, roll, crash, goal };
}

export default async (p) => {
  const { app, run, tap, drag, picture, log, env } = p, s = lab(p), { see, until, there } = s, out = { lines: [], tried: [], done: [] };
  const say = app.sound.say, tried = app.keep.tried, look = (name) => env.PICTURES && picture(name);
  app.sound.say = (x, how) => (out.lines.push(x), say.call(app.sound, x, how));
  app.keep.tried = (t) => (out.tried.push([t.item, t.right]), tried.call(app.keep, t));
  if (env.LEVEL) app.keep.setLevel("know", +env.LEVEL, true);
  app.go("it"); await run(0.2); await until(() => app.now?.see); await run(3); look("garden");
  assert.equal(out.lines[0], "Pull the lever!");
  await s.goal(); await run(1); look("row");
  await s.goal();
  await until(s.asked); await run(2); look("two ramps");
  // Asked: the two ramps with their two things, and nothing else to press.
  const wheel = () => see().lanes[0].wheel.localToWorld(see().lanes[0].wheel.position.clone().set(0, 0, 0));
  assert.ok(!see().lanes[0].wheel.visible && see().stock.every((x) => !there(x.m.position)) && !there(see().lever), "only the two things");
  await s.goal({ wrong: true }); assert.equal(out.tried.at(-1)[1], false); assert.ok(out.lines.includes("Look again, slowly."));
  // His free moment: the wheel cranks, a tap rolls out the next rug, a thing is carried up.
  await run(1.5); look("his ramps");
  const before = see().notch[0], [x, y] = see().spot(wheel());
  await drag({ x, y }, { x, y: y + (before > 1 ? 130 : -130) }, 0.5); await run(1); assert.notEqual(see().notch[0], before, "the wheel cranks the ramp");
  const rug = see().rug[1], lane = see().lanes[1], board = lane.board.position;
  const plank = board.clone().set(board.x * 0.34, board.y * 0.34 + 0.05, lane.z.x), [bx, by] = see().spot(plank);
  await tap(plank); await run(1.5); assert.notEqual(see().rug[1], rug, "a tap on the board rolls out the next rug");
  const ball = see().stock[0];
  await drag(ball.m.position.clone(), () => see().lanes[1].body.position.clone(), 0.7); await run(1.5); assert.equal(see().thing[1], ball.id);
  await still(); await tap(see().lever); await until(() => see().phase !== "wait", 10); await until(() => see().phase === "wait", 60);
  // And on to the star.
  for (let i = 0; i < 6 && !app.keep.stars("gus", "lab"); i++) out.done.push(await s.goal());
  await until(() => app.keep.stars("gus", "lab") === 1, 30); await until(s.crash, 60); await run(2); look("star and new piece");
  assert.equal(app.keep.own("lab").gifts.length, 1); assert.notEqual(see().piece, "dominoes", "the new piece is put in for him");
  log("FIRST", JSON.stringify({ tried: out.tried, lines: [...new Set(out.lines)], piece: see().piece, gifts: app.keep.own("lab").gifts }));
};
