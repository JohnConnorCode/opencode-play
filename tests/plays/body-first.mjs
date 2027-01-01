// The first visit: it shows the zip once, he opens the doll, tries parts, feeds it, lays the bones and finds his way to a star. Prints FIRST {…}. LEVEL=3 starts higher up.
export default async (t) => {
  const { app, run, tap, drag, log, env, stage, picture } = t, see = () => app.now.see(), said = [], tried = [];
  const say = app.sound.say, kept = app.keep.tried;
  app.sound.say = (line, how) => { said.push(line); return say.call(app.sound, line, how); };
  app.keep.tried = (x) => { tried.push(x.right); return kept.call(app.keep, x); };
  if (env.LEVEL) app.keep.setLevel("know", Number(env.LEVEL));
  const until = async (f, most = 40) => { for (let i = 0; i < most * 10 && !f(); i++) await run(0.1); if (!f()) throw new Error("waited in vain: " + f + " " + JSON.stringify({ ...see(), at: 0, slot: 0 })); };
  const must = (ok, what) => { if (!ok) throw new Error("NO: " + what); };
  // A place beside everything: there is always one near an edge.
  const beside = () => { for (let y = 0.25; y < 0.95; y += 0.05) for (const x of [12, t.wide - 12]) if (!app.touch.find(x, t.high * y)) return { x, y: t.high * y }; throw new Error("NO: nowhere to tap beside"); };
  await run(8); await picture?.("shut");
  must(see().zip < 0.1 && said.includes("Pull the zip!"), "says what to do and keeps the doll shut");
  await drag(see().at("zip"), see().at("heart")); await run(2); await picture?.("open");
  must(see().zip > 0.95, "he opens it: " + see().zip);
  // Each big part, then at once what lies behind it (it comes out for a while); the eyes while the head is near.
  const parts = ["heart", "nerves", "lungs", "bones", "muscles", "stomach", "spleen", "pancreas", "liver", "intestines", "kidneys", "bladder", "brain", "eyes"], names = [];
  for (const k of parts) {
    // The head is out of this near picture: a tap beside, then a tap on its head.
    if (k === "brain") { await tap(beside()); await run(1.5); await tap(see().head()); await run(1.5); must(see().view === "head", "to the head: " + see().view); }
    const before = said.length;
    await tap(see().at(k)); await run(2.6);
    must(said.length > before, k + " says its name (" + see().view + ")");
    names.push(k + "=" + said.slice(before)[0]);
  }
  for (let i = 0; i < 2 && see().view !== "all"; i++) { await tap(beside()); await run(1.5); }
  must(see().view === "all", "a tap beside leads all the way back");
  log("PARTS", names.join(" "));
  // A part taken out slips back.
  await tap(see().tummy()); await run(2.5);
  const from = see().at("heart"); await drag(from, { x: from.x + 130, y: from.y - 40 }); await run(2);
  must(Math.hypot(see().at("heart").x - from.x, see().at("heart").y - from.y) < 8, "the heart slips back");
  await tap(beside()); await run(1.5); must(see().view === "all", "back to the whole doll");
  // The apple goes all the way, then the water.
  for (const k of ["apple", "carrot", "water"]) {
    await drag(see().at(k), see().at("mouth")); await run(1); must(see().busy > 0, k + " is eaten: " + JSON.stringify([see().view, see().adv, see().q, see().at(k)])); if (k === "apple") { await run(3); await picture?.("eating"); }
    await until(() => !see().busy, 30); await run(2);
  }
  // The six bones.
  await tap(see().at("bone")); await run(2); must(see().view === "bones", "to the slate"); await picture?.("slate");
  for (const k of ["skull", "ribs", "hips", "arm", "leg", "foot"]) { const was = see().bones; await drag(see().at(k), see().slot(k)); await run(0.8); if (see().bones === was) log("MISSED", k, JSON.stringify([see().at(k), see().slot(k)])); }
  must(see().bones === 6, "six bones lie: " + see().bones);
  await run(3); await until(() => !see().busy, 20); for (let i = 0; i < 2 && see().view !== "all"; i++) { await tap(beside()); await run(2); } must(see().view === "all", "back from the slate: " + see().view);
  // Finds, until a star: a wrong one first, then the right one.
  let finds = 0, first = 0;
  const solve = async () => {
    // Between the finds something is to be done, and he does it.
    for (let i = 0; i < 120 && !see().q; i++) {
      const a = see().busy ? null : see().adv;
      if (a === "feed") await drag(see().at("apple"), see().at("mouth"));
      if (a === "run") await tap(see().foot());
      if (a === "blow") await tap(see().tummy());
      if (a === "lift") { const h = see().hand(); await drag(h, { x: h.x, y: h.y - 260 }); }
      if (a === "bones") for (const k of ["skull", "ribs", "hips", "arm", "leg", "foot"]) { await drag(see().at(k), see().slot(k)); await run(0.8); }
      await run(1);
    }
    await until(() => see().q, 5); const q = see().q; await run(1.5); if (!first++) await picture?.("question");
    if (q.back) await drag(see().at(q.back), see().slotOf(q.back));
    else if (q.try) { await drag(see().at("flag"), see().at(q.answer)); await run(1.5); if (see().flag !== q.answer) log("FLAG", see().flag, JSON.stringify([see().at("flag"), see().at(q.answer)])); if (q.try === "apple" || q.try === "carrot" || q.try === "water") await drag(see().at(q.try), see().at("mouth")); else if (q.try === "air") await tap(see().at("lungs")); else if (q.try === "run") await tap(see().foot()); else { const h = see().hand(); await drag(h, { x: h.x, y: h.y - 260 }); } }
    else await tap(see().at(q.answer));
    await run(1); await until(() => !see().q && !see().busy, 40); finds++;
    log("FIND", q.level, q.back ? "back " + q.back : q.try ? q.try + " > " + q.answer : q.answer);
  };
  while (finds < 3) await solve();
  await run(9); await picture?.("star");
  must(see().stars === 1 && see().gifts === 1, "a star and a gift: " + see().stars + " " + see().gifts);
  log("FIRST", JSON.stringify({ finds, stars: see().stars, gifts: see().gifts, right: tried.filter(Boolean).length, wrong: tried.filter((x) => !x).length, silent: [...new Set(said)].length, seconds: Math.round(stage.time) }));
};
