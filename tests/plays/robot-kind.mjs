// What a child meets in the first minutes, for one robot (WHO): which part he can pull, what a half pull and a moved leg do, and half a vehicle that nobody touches. Prints KIND {…}.
export default async ({ app, stage, run, tap, hold, picture, shot, log, env }) => {
  const who = env.WHO || "gus"; for (const n of ["count", "read", "spell"]) app.keep.once("gus:" + n); app.keep.put("gus", "done", 1); app.keep.star("gus", "read"); await app.go("workshop", who === "gus" ? {} : { who });
  const g = app.now, { robot, hands, body, w } = g, V = robot.group.position.constructor, pulls = robot.spec.pulls, out = { bad: [], hints: [], finish: 0 }, bad = (x) => out.bad.push(x), strip = [], look = () => env.PICTURES && strip.push(shot());
  const state = () => pulls.map((n) => +robot.t[n].toFixed(2)).join(" "), rest = () => pulls.every((n) => robot.t[n] === 0 || robot.t[n] === 1), whole = () => pulls.every((n) => robot.t[n] === 1), flat = () => pulls.every((n) => robot.t[n] === 0);
  const until = async (what, f, most = 15) => { for (let i = 0; i < most * 20; i++) { if (f()) return i / 20; await run(0.05); } bad(what + " " + state()); return most; };
  const at = (grip) => { const local = new V(...grip.at).sub(new V(...robot.spec.nodes[grip.node].from)); return () => robot.nodes[grip.node].localToWorld(local.clone()); }, screen = (p) => { const [x, y] = stage.spot(p); return { x, y }; };
  const fold = async () => { hands.go(0); await until("he does not fold", flat); await run(1); };
  // Which part: after four quiet seconds one wiggles in a ring of light, then the next; a tap in the ring pulls it.
  const ring = () => g.place.group.children.find((m) => m.renderOrder === 10), peek = hands.peek.bind(hands); let named = null; hands.peek = (n) => ((named = n), peek(n));
  await run(3.4); if (ring()) bad("the ring is there before four quiet seconds"); await until("no ring after four quiet seconds", ring, 2);
  for (let i = 0; i < 3 && ring(); i++) { out.hints.push(named); await run(0.3); look(); await until("the ring stays", () => !ring(), 5); await until("no next ring", ring, 6); }
  await fold();
  for (const n of pulls) {
    await until("no ring for " + n, () => ring() && named === n, 40); const p = ring()?.position.clone(); if (!p) continue;
    await tap(screen(p)); await until(`a tap in the ring does not pull ${n}`, () => robot.t[n] === 1, 3); await fold();
  }
  // Let go halfway: in half a second it is at its nearer end.
  for (const n of pulls) for (const k of [0.3, 0.7]) {
    const grip = robot.spec.grips.find((x) => x.pull === n && x.only !== "robot"), from = screen(at(grip)()), keep = robot.t[n]; robot.t[n] = k; robot.shape(); const to = screen(at(grip)()); robot.t[n] = keep; robot.shape();
    const far = Math.hypot(to.x - from.x, to.y - from.y); if (far < 24) { to.x = from.x + (far ? ((to.x - from.x) * 24) / far : 0); to.y = from.y + (far ? ((to.y - from.y) * 24) / far : -24); } // A drag, not a tap.
    const finger = await hold(from); for (let i = 1; i <= 8; i++) { finger.to({ x: from.x + ((to.x - from.x) * i) / 8, y: from.y + ((to.y - from.y) * i) / 8 }); await run(0.05); } await run(0.4);
    const was = robot.t[n], near = was > 0.5 ? 1 : 0; await finger.off(); await run(0.5);
    if (robot.t[n] !== 0 && robot.t[n] !== 1) bad(`${n} let go at ${was.toFixed(2)} is still at ${robot.t[n].toFixed(2)} after half a second`); else if (n !== "head" && robot.t[n] !== near) bad(`${n} let go at ${was.toFixed(2)} ran to the far end`);
    await fold();
  }
  // Half a vehicle that nobody touches finishes himself, and every touch starts the three seconds again.
  const grip = (n) => robot.spec.grips.find((x) => x.pull === n);
  await fold(); await tap(screen(at(grip("armL"))())); await run(2); if (robot.t.armL !== 1) bad("armL is not where the tap sent it"); look();
  await tap({ x: 4, y: 4 }); await run(2.6); if (whole()) bad("he did not wait three seconds after a touch");
  await until("he does not finish himself", () => pulls.some((n) => n !== "armL" && robot.t[n] !== 0), 1);
  const took = await until("he never finishes", whole, 6); out.finish = +took.toFixed(2); if (took > 2.5) bad(`finishing takes ${took} s`); look();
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
