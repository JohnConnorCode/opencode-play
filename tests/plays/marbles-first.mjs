// The first visit: the first ball has two pipes and the hand shows it, then there are three: a miss, a second miss, the ball he gets right, the star, the new piece, and another star.
// Also the solver the other plays use. Prints FIRST {…} for the test to read. PICTURES=1 draws it.
export function solver({ app, run, tap, drag, wide }) {
  const w = () => app.now.w, V = (x, y, z) => w().pipes[0].group.position.clone().set(x, y, z);
  const state = () => JSON.stringify({ phase: w().phase(), busy: w().busy(), q: w().q?.word, goal: w().goal?.n, rides: w().rides.length });
  const until = async (f, most = 60) => { for (let i = 0; i < most * 20 && !f(); i++) await run(0.05); if (!f()) throw new Error("waited in vain: " + f + " | " + state()); };
  const asked = () => w().phase() === "ask" && !w().busy() && w().ball();
  const ball = () => w().ball().m.body.getWorldPosition(V(0, 0, 0)), pipe = (i) => V(w().pipes[i].group.position.x, w().lift() + 2, 1.4), mouth = (i) => V(w().pipes[i].group.position.x, w().lift() + 3.5, 1.15);
  /** The camera comes back from a ride with any touch; then the ball has stopped rolling in. */
  const look = async () => { do { if (w().focus()) await tap({ x: wide / 2, y: 6 }); await run(1.4); } while (w().focus()); };
  /** One choice: the right pipe, or another. pull: the ball is pulled there; else the pipe is touched. */
  async function choose({ wrong = false, pull = false } = {}) {
    await until(asked); await look();
    const q = w().q, right = q.letters.indexOf(q.letter), i = wrong ? (right + 1) % q.letters.length : right;
    if (pull) await drag(ball, () => mouth(i), 0.6); else await tap(pipe(i));
    await until(() => w().phase() !== "ask" || w().busy(), 5);
    return { q, i };
  }
  return {
    until, state, asked, look, choose, ball, pipe, mouth,
    /** Right answers until one more star is there. */
    async job() { const n = app.keep.stars("gus"); for (let k = 0; k < 8 && app.keep.stars("gus") === n; k++) { await choose(); await until(() => w().phase() === "gone" || asked(), 10); await until(() => asked() && !w().rides.length, 40); await run(1.2); await until(() => app.keep.stars("gus") > n || (w().goal?.n || 0) < 3, 20); } if (app.keep.stars("gus") === n) throw new Error("no star | " + state()); await until(() => w().goal?.n === 0 && !w().rides.length && asked(), 40); },
  };
}
export default async (p) => {
  const { app, stage, run, tap, drag, picture, log, env } = p, s = solver(p), w = () => app.now.w, out = { lines: [], tried: [], sounds: [] };
  // He does what the hand shows: a tap where it taps, and where it pulls, the same pull. Gives back where it went.
  const follow = async () => { const hand = app.guide.finger, from = { x: hand.x, y: hand.y }, pulls = hand.pulls; let to = from;
    if (pulls) while (app.guide.finger?.down) { to = { x: app.guide.finger.x, y: app.guide.finger.y }; await run(0.05); }
    return { from, to, pulls }; };
  const say = app.sound.say, tried = app.keep.tried, letter = app.sound.letter; app.sound.say = (x, how) => (Array.isArray(x) || out.lines.push(x), say.call(app.sound, x, how)); app.sound.letter = (l) => (out.sounds.push(l), letter.call(app.sound, l)); app.keep.tried = (t) => (out.tried.push(t), tried.call(app.keep, t));
  if (env.LEVEL) app.keep.setLevel("sound", +env.LEVEL, true);
  const look = (name) => env.PICTURES && picture(name);
  app.go("it"); await run(0.1); await s.until(() => app.now?.w && s.asked()); out.lines.length = 0; const t0 = stage.time; look("first ball");
  out.one = w().pipes.length; await s.until(() => app.guide.finger?.down, 12); out.hand = Math.round((stage.time - t0) * 10) / 10; const shown = await follow(); await (shown.pulls ? drag(shown.from, shown.to, 0.5) : tap(shown.from)); await s.until(() => w().phase() === "gone", 12);
  out.shown = out.tried.length === 1 && !!out.tried[0].helped;
  await s.until(s.asked, 30); await s.look(); look("second ball"); const pipes = w().pipes.length;
  // With a recording (VOICE=1) the question is the sound and the word, never "which one starts like".
  if (env.VOICE) { await s.look(); const from = out.sounds.length; app.guide.goal.again(); await run(3); out.asked = out.sounds.slice(from).includes(w().q.letter) && !out.lines.includes("which one starts like"); }
  const first = await s.choose({ wrong: true }); await s.until(s.asked); const n = first.q.letters[first.i];
  out.kept = w().ball().it.name === first.q.word && w().pipes.length === pipes; await run(3); out.taught = out.sounds.includes(n) && out.lines.includes(first.q.peeps[n]) && out.lines.at(-1) === first.q.word && out.lines.at(-2) === "which one starts like";
  await s.choose({ wrong: true }); await s.until(s.asked); await s.until(() => app.guide.finger?.down, 15); const [hx] = stage.spot(s.pipe(first.q.letters.indexOf(first.q.letter))), helped = await follow(); out.helped = Math.abs(helped.to.x - hx) < 20;
  const before = w().goal.n; await s.choose({ pull: true }); await s.until(() => !w().rides.length && s.asked(), 40); await run(1.5); out.held = w().goal.n === before;
  await s.job(); out.first = { stars: app.keep.stars("gus"), piece: app.keep.own("gus").marbles, has: w().mach.parts.seesaw !== undefined }; look("after the star");
  await s.job(); out.second = { stars: app.keep.stars("gus"), piece: app.keep.own("gus").marbles };
  log("FIRST", JSON.stringify(out));
};
