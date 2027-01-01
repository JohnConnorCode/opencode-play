// What a child meets in the first minutes, for one robot (WHO): which part he can pull, what a half pull and a moved leg do, half a vehicle that nobody touches, and turning. Prints KIND {…}.
export default async ({ app, stage, run, tap, hold, drag, picture, shot, log, env, wide, high }) => {
  const who = env.WHO || "gus"; for (const n of ["count", "read", "spell"]) app.keep.once("gus:" + n); app.keep.put("gus", "done", 1); app.keep.star("gus", "read"); const lines = [], say = app.sound.say; app.sound.say = (x, o) => (lines.push(x), say.call(app.sound, x, o)); await app.go("workshop", who === "gus" ? {} : { who });
  const g = app.now, { robot, hands, body, w } = g, V = robot.group.position.constructor, pulls = robot.spec.pulls, out = { bad: [], finish: 0 }, bad = (x) => out.bad.push(x), strip = [], look = () => env.PICTURES && strip.push(shot());
  const state = () => pulls.map((n) => +robot.t[n].toFixed(2)).join(" "), rest = () => pulls.every((n) => robot.t[n] === 0 || robot.t[n] === 1), whole = () => pulls.every((n) => robot.t[n] === 1), flat = () => pulls.every((n) => robot.t[n] === 0);
  const until = async (what, f, most = 15) => { for (let i = 0; i < most * 20; i++) { if (f()) return i / 20; await run(0.05); } bad(what + " " + state()); return most; };
  const at = (grip) => { const local = new V(...grip.at).sub(new V(...robot.spec.nodes[grip.node].from)); return () => robot.nodes[grip.node].localToWorld(local.clone()); }, screen = (p) => { const [x, y] = stage.spot(p); return { x, y }; };
  const fold = async () => { hands.go(0); await until("he does not fold", flat); await run(1); };
  // What there is to do: one thing at a time, said and shown by the hand (engine/guide.js): the big lever. And every part can be pulled by itself, with a tap on it.
  const grip = (n) => robot.spec.grips.find((x) => x.pull === n && x.only !== "robot") || robot.spec.grips.find((x) => x.pull === n);
  await run(3.4); if (!lines.includes("Pull the lever!")) bad("he comes in, and after 3.4 s nothing tells him what there is to do: " + lines); if (!app.guide.goal) bad("no hand shows it"); await run(4); look();
  await fold();
  for (const n of pulls) { await tap(screen(at(grip(n))())); await until(`a tap on it does not pull ${n}`, () => robot.t[n] === 1, 3); await fold(); }
  // Let go halfway: in half a second it is at its nearer end.
  // Where it is drawn free of the others, in the middle of what is seen of it; null: the others hide it as he stands now.
  const seen = (n) => { const on = []; for (let y = high * 0.1; y < high * 0.8; y += 9) for (let x = 6; x < wide; x += 9) { const t = hands.touched(x, y), h = t && hands.does(t.n).h; if (h?.name === n) on.push({ x, y }); } if (on.length < 3) return null; const mx = on.reduce((a, p) => a + p.x, 0) / on.length, my = on.reduce((a, p) => a + p.y, 0) / on.length; return on.sort((a, b) => Math.hypot(a.x - mx, a.y - my) - Math.hypot(b.x - mx, b.y - my))[0]; };
  const pulled = async (n, k) => { // His finger takes this part and pulls it away from him, so far that it stands at about k; there it rests.
    const from = seen(n); if (!from) return null; const h = hands.p[n], long = (k * h.far * Math.min(wide, high * 1.1)) / 0.62, m = screen(robot.group.localToWorld(new V(0, 1.4, 0))), out_ = h.out || [Math.sign(from.x - m.x) || 1, 0], to = { x: from.x + out_[0] * long, y: from.y + out_[1] * long };
    const finger = await hold(from); for (let i = 1; i <= 10; i++) { finger.to({ x: from.x + ((to.x - from.x) * i) / 10, y: from.y + ((to.y - from.y) * i) / 10 }); await run(0.05); } await run(0.4); return finger;
  }, half = async () => { part = pulls.find((n) => n !== "legs" && seen(n)); await (await pulled(part, 0.8)).off(); await run(0.8); }; let part = "", took_ = 0; // A tap unfolds all of him; a pull only the part he has.
  for (const n of pulls) for (const k of [0.12, 0.75]) {
    const finger = await pulled(n, k); if (!finger) continue; const was = robot.t[n], near = was > 0.5 ? 1 : 0; took_++; if (k > 0.5 && was < 0.5) bad(`${n} does not follow the finger: ${was.toFixed(2)}`); if (pulls.some((m) => m !== n && robot.t[m] > 0.3)) bad(`a pull on ${n} moves another part ` + state()); await finger.off(); await run(0.7);
    if (robot.t[n] !== 0 && robot.t[n] !== 1) bad(`${n} let go at ${was.toFixed(2)} is still at ${robot.t[n].toFixed(2)} after half a second`); else if (n !== "head" && robot.t[n] !== near) bad(`${n} let go at ${was.toFixed(2)} ran to the far end`);
    await fold();
  }
  if (took_ < 4) bad("only " + took_ / 2 + " parts can be taken");
  // The hand shows the lever and half unfolds him: the part he pulls just then comes, and the others go back.
  await fold(); await until("the hand never shows the lever again", () => app.guide.finger?.pulls && robot.t.armL + robot.t.armR + robot.t.legs > 0.25, 40); await half(); if (robot.t[part] !== 1 || whole()) bad(`pulled while the hand shows the lever, ${part} does not come ` + state());
  // Half a vehicle waits for him; only after twelve seconds does he finish himself, one part after the other with a click each.
  const clicks = [], play = app.sound.play; app.sound.play = (x, o) => (x === "click" && clicks.push(stage.time), play.call(app.sound, x, o));
  // The big lever goes on the way he was going: a half-made robot never turns back into the truck.
  await fold(); await half(); if (robot.t[part] !== 1 || whole()) bad(`one pull on ${part} does not make half a robot ` + state()); await tap(screen(w.lever.knob())); await until("the lever does not finish a half-made robot", whole, 6); await run(3);
  await fold(); await half(); await run(2); if (robot.t[part] !== 1) bad(part + " is not where the pull left it"); look();
  await tap({ x: 4, y: 4 }); const from = stage.time;
  while (stage.time - from < 11.8) { await run(0.1); if (pulls.some((n) => n !== part && robot.t[n] > 0.35)) { bad(`a part goes by itself after ${(stage.time - from).toFixed(1)} s`); break; } }
  let together = 0; clicks.length = 0; const watch = () => (together = Math.max(together, pulls.filter((n) => robot.t[n] > 0.02 && robot.t[n] < 0.98).length)); stage.steps.add(watch);
  const took = await until("he never finishes", whole, 8); stage.steps.delete(watch); out.finish = +took.toFixed(2); if (took > 6) bad(`finishing takes ${took} s`); if (together > 1) bad("several parts go at once"); if (clicks.length < 3) bad("no click for each part: " + clicks.length); look();
  // Made whole, nothing is left to pull: a drag that starts on him, on no arm or leg, turns him. Left alone he faces him again.
  await run(3); let on = null; for (let y = 0.3; y < 0.65 && !on; y += 0.02) for (let x = 0.35; x < 0.66; x += 0.03) { const t = hands.touched(wide * x, high * y), does = t && hands.does(t.n); if (t && !does.h && !does.g) { on = { x: wide * x, y: high * y }; break; } }
  if (on) { await until("he never rests", () => !body.busy, 8); await tap(on); await run(0.3); if (!body.busy) bad(`a touch on the whole robot at ${Math.round(on.x)},${Math.round(on.y)} is not answered`); await until("he never rests", () => !body.busy, 8); }
  const chest = robot.spec.grips.find((x) => !x.limb && x.only !== "truck"), stood = hands.yaw, away = () => Math.abs(Math.atan2(Math.sin(hands.yaw - stood), Math.cos(hands.yaw - stood)));
  for (const [what, p] of [["on his body", on], ["on his chest", chest && screen(at(chest)())]]) { if (!p) continue; out.turns = (out.turns || 0) + 1; await drag(p, { x: p.x + wide * 0.25, y: p.y }, 0.4); await run(0.3); if (away() < 0.5) bad(`a drag ${what} does not turn the whole robot (${away().toFixed(2)})`); await run(7); if (away() > 0.2) bad(`turned by a drag ${what} he stays turned away (${away().toFixed(2)})`); }
  // Turned away from him, he comes round again after three quiet seconds; and the turntable never rattles.
  const home = hands.yaw, off = () => Math.abs(Math.atan2(Math.sin(hands.yaw - home), Math.cos(hands.yaw - home))), ticks = [], loud = []; app.sound.play = (x, o) => (x === "ratchet" && (ticks.push(stage.time), loud.push(o.gain)), play.call(app.sound, x, o));
  // Beside him the room turns, and he stays as he stands. On his body it is he who turns.
  let room = 0; const sways = () => (room = Math.max(room, Math.abs(stage.sway.yaw.x))); stage.steps.add(sways); await drag({ x: 8, y: high * 0.62 }, { x: wide * 0.3, y: high * 0.62 }, 0.4); stage.steps.delete(sways); if (room < 0.05) bad("a swipe beside him does not turn the room"); if (off() > 0.02) bad(`a swipe beside him turns him (${off().toFixed(2)})`); await run(2);
  const body_ = on || screen(at(chest)()); await drag(body_, { x: body_.x + wide * 0.3, y: body_.y }, 0.4); await run(1); const turned = off(); if (turned < 0.5) bad("a swipe on his body does not turn him"); await run(7); if (off() > 0.2) bad(`he stays turned away (${off().toFixed(2)})`);
  if (ticks.some((t, i) => i > 5 && t - ticks[i - 6] < 0.99)) bad(`more than six ticks of the turntable in a second (${ticks.length})`);
  if (!ticks.length || loud.some((g, i) => i && ticks[i] - ticks[i - 1] < 1 && g >= loud[i - 1])) bad("the ticks of the turntable do not grow softer: " + loud.map((g) => g.toFixed(2)));
  // An arm, a leg, the head that he moved goes back when he lets go.
  hands.go(1); await until("he does not stand", whole); await run(6);
  for (const limb of ["legL", "legR", "armL", "armR", "head"]) {
    const x = robot.spec.grips.filter((x) => x.limb === limb).at(-1); if (!x) continue; const p = screen(at(x)()), was = at(x)(), finger = await hold(p);
    for (let i = 1; i <= 8; i++) { finger.to({ x: p.x + i * 9 * (limb.endsWith("L") ? 1 : -1), y: p.y - i * 14 }); await run(0.05); } await run(0.3); const far = at(x)().distanceTo(was); await finger.off(); await run(0.6); const left = at(x)().distanceTo(was);
    if (limb !== "head" && far < 0.4) bad(`${limb} can not be moved (${far.toFixed(2)})`); if (left > (limb === "head" ? 0.45 : 0.3)) bad(`${limb} stays where he left it (${left.toFixed(2)})`);
    if (Object.values(body.j).some((j) => j.kept)) bad(limb + " is still held");
  }
  if (env.PICTURES) picture("kind", strip); log("KIND", JSON.stringify(out));
};
