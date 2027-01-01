// He pulls at everything at once: taps and drags all over, on every view, for a long while. Nothing may fail, and afterwards it still does what it should. SEED=n.
export default async (t) => {
  const { app, run, tap, drag, hold, log, env, wide, high } = t, see = () => app.now.see();
  let seed = Number(env.SEED) || 11; const rng = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const names = ["zip", "heart", "brain", "lungs", "stomach", "liver", "kidneys", "bladder", "intestines", "eyes", "apple", "carrot", "water", "bone", "mouth", "skull", "leg"];
  const spot = () => { if (rng() < 0.6) { const p = see().at(names[Math.floor(rng() * names.length)]); if (p.x > 0 && p.x < wide && p.y > 90 && p.y < high) return p; } return { x: rng() * wide, y: 90 + rng() * (high - 90) }; };
  if (env.LEVEL) app.keep.setLevel("know", Number(env.LEVEL));
  await run(2); const views = {};
  for (let i = 0; i < 420; i++) {
    const k = rng();
    if (k < 0.55) await tap(spot());
    else if (k < 0.92) await drag(spot(), spot());
    else if (k < 0.96) { const h = await hold(spot()); await run(rng()); await h.off("pointercancel"); /* The system takes the finger away. */ }
    else await run(3 + rng() * 6);
    await run(rng() * 0.3); views[see().view] = (views[see().view] || 0) + 1;
  }
  await run(20);
  for (let i = 0; i < 4 && see().view !== "all"; i++) { await tap({ x: 12, y: high * 0.6 }); await run(1.5); }
  if (see().zip < 0.5) { await tap(see().at("zip")); await run(2); }
  const end = see();
  if (end.view !== "all" || end.zip < 0.9 || end.busy) throw new Error("NO: " + JSON.stringify({ view: end.view, zip: end.zip, busy: end.busy }));
  for (const k of ["apple", "carrot", "water"]) { const p = end.at(k); if (!(p.x > 0 && p.x < wide && p.y < high)) throw new Error("NO: the " + k + " is lost " + JSON.stringify(p)); }
  log("STORM", JSON.stringify({ seed: env.SEED || 11, views, stars: end.stars, bones: end.bones, gifts: end.gifts }));
};
