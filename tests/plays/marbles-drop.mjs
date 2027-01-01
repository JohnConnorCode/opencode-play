// He pulls the ball onto the big letter itself, not up to the glass above it: that is an answer too, right or wrong. Only a little way up, it rolls back and nothing is counted; and when the phone takes the finger away in the middle, neither. Prints DROP {…}.
import { solver } from "./marbles-first.mjs";
export default async (p) => {
  const { app, run, drag, hold, log } = p, s = solver(p), w = () => app.now.w, out = { right: 0, wrong: 0, back: 0, lost: 0, tried: 0 }, tried = app.keep.tried, V = (x, y, z) => w().pipes[0].group.position.clone().set(x, y, z), plate = (i) => V(w().pipes[i].group.position.x, 1.9, 1.4);
  app.keep.tried = (t) => { out.tried++; tried.call(app.keep, t); };
  app.keep.once("gus:marbles"); app.go("it"); await run(0.1); await s.until(() => app.now?.w && s.asked());
  for (let k = 0; k < 3; k++) {
    await s.until(s.asked); await s.look(); const q = w().q, right = q.letters.indexOf(q.letter), n = out.tried;
    const at = s.ball(), low = at.clone(); low.y += 0.35; await drag(s.ball, () => low, 0.4); await run(0.8); if (w().phase() === "ask" && !w().busy() && out.tried === n) out.back++;
    if (k === 0) { const f = await hold(s.ball); f.to(plate(right)); await run(0.4); await f.off("pointercancel"); await run(0.8); if (w().phase() === "ask" && !w().busy() && out.tried === n) out.lost++; }
    if (k === 1) { const i = (right + 1) % q.letters.length; await drag(s.ball, () => plate(i), 0.6); await s.until(() => out.tried > n || w().busy(), 5).catch(() => {}); if (w().busy()) out.wrong++; await s.until(s.asked); await s.look(); }
    await drag(s.ball, () => plate(right), 0.6); await s.until(() => w().phase() !== "ask" || w().busy(), 5).then(() => out.right++, () => {}); await s.until(() => w().phase() === "gone" || s.asked(), 20).catch(() => {}); await s.until(() => s.asked() && !w().rides.length, 60); await run(1);
  }
  log("DROP", JSON.stringify(out));
};
