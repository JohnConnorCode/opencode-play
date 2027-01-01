// The first visit: one sentence, every planet with its own act and back, the Moon, a landing, then questions until the star and the show. Prints FIRST {…}.
export function flyer({ app, stage, run, tap, drag, log, wide, high }) {
  const g = () => app.now, see = () => g().see();
  const until = async (f, most = 40) => { for (let i = 0; i < most * 20 && !f(); i++) await run(0.05); if (!f()) throw new Error("waited in vain: " + f + " " + (app.now?.see ? JSON.stringify([see().mode, see().focus, see().question?.item]) : app.id)); };
  const at = (id) => { const p = see().spot(id); return { x: p[0], y: p[1] }; };
  const inside = (p) => p.x > 8 && p.y > 8 && p.x < wide - 8 && p.y < high - 24;
  const calm = () => until(() => !g().w.busy && see().mode !== "fly" && see().mode !== "compare", 90);
  const sky = async () => { for (const [x, y] of [[wide * 0.5, high * 0.04], [wide * 0.05, high * 0.3], [wide * 0.95, high * 0.5], [wide * 0.5, high * 0.96]]) if (!app.touch.find(x, y)) return void (await tap({ x, y })); throw new Error("no free sky"); };
  const go = async (id) => { await calm(); const p = at(id); if (!inside(p)) throw new Error(id + " is off the screen: " + p.x.toFixed(0) + "," + p.y.toFixed(0)); await tap(p); await until(() => see().mode === "near" && see().focus === id, 15); await run(0.6); };
  const back = async () => { await calm(); await sky(); await until(() => see().mode === "far", 15); await run(0.8); };
  const size = (tag) => { const d = app.now.w.stage.renderer && app.now.w.stage.scene; let tris = 0, draws = 0; d.traverseVisible((o) => { if (!o.isMesh || !(o.layers.mask & 1) || !o.geometry.index) return; const n = o.isInstancedMesh ? o.count : 1; if (!n) return; draws++; tris += (o.geometry.index.count / 3) * n; }); log("SIZE", tag, draws, "draws", Math.round(tris / 1000) + "k"); if (draws > 60 || tris > 200e3) throw new Error("too much to draw: " + tag + " " + draws + " " + tris); };
  return { see, until, at, inside, calm, sky, go, back, size };
}
export default async (t) => {
  const { app, stage, run, tap, drag, log } = t, s = flyer(t), said = [], tried = [];
  const say = app.sound.say, keep = app.keep.tried;
  app.sound.say = (x, o) => (said.push(x), say.call(app.sound, x, o));
  app.keep.tried = (x) => (tried.push(x), keep(x));
  // He hears the one sentence and is in front of all of them.
  await s.until(() => said.includes("Touch a planet!"), 20); await s.calm(); await run(1);
  if (s.see().mode !== "far") throw new Error("not in front of all of them");
  s.size("far");
  // Far: every planet can be hit, and dragging turns them all.
  const w = app.now.w, before = w.spin.x;
  await drag({ x: t.wide * 0.3, y: t.high * 0.93 }, { x: t.wide * 0.6, y: t.high * 0.93 }, 0.3); await run(1.5);
  if (Math.abs(w.spin.x - before) < 0.2) throw new Error("they did not turn");
  for (const id of ["mercury", "venus", "earth", "mars", "jupiter", "saturn", "uranus", "neptune"]) {
    await s.go(id); s.size(id);
    const p = s.at(id); await tap(p); await run(1.2); s.size(id + " touched");
    await drag(p, { x: p.x + 90, y: p.y + 20 }, 0.3); await run(0.8);
    if (s.see().focus !== id || s.see().mode !== "near") throw new Error("turning it left it: " + id);
    await s.back();
  }
  // The Moon: by way of the Earth; then down with the rocket, and up again.
  await s.go("earth"); await s.until(() => s.inside(s.at("moon")), 25); await tap(s.at("moon")); await s.until(() => s.see().mode === "near" && s.see().focus === "moon", 15); await run(0.8);
  await tap(s.see().rocket); await s.until(() => s.see().mode === "land", 5); await run(5); s.size("on the Moon");
  await s.until(() => !w.busy, 40); s.size("landed"); await tap({ x: t.wide * 0.7, y: t.high * 0.8 }); await run(1);
  await s.sky(); await s.until(() => s.see().mode === "near", 10); await s.back();
  // The star on the sky: the Sun jumps him back.
  await tap(s.at("sun")); await run(2);
  // Questions, after free play: all right ones but one at each level, until the show.
  let stars = app.keep.stars("gus"), asked = [];
  for (const level of [1, 2, 3, 4, 1]) {
    app.keep.setLevel("know", level, true); await s.calm();
    await s.until(() => s.see().question, 30); await s.calm(); await run(1.2);
    const q = s.see().question; asked.push(q.kind + ":" + q.item); s.size("question " + level);
    for (const id of q.choices) if (!s.inside(s.at(id))) throw new Error("a choice is off the screen: " + id);
    if (asked.length === 2) { const no = q.choices.find((x) => x !== q.right); await tap(s.at(no)); await run(5); await s.calm(); if (!s.see().question) throw new Error("a miss took the question away"); }
    const before = tried.length; await tap(s.at(q.right)); await run(2); if (tried.length !== before + 1) throw new Error("his answer was not taken: " + q.item + " " + q.right);
    await s.until(() => !s.see().question && !w.busy, 90); await run(1);
    if (s.see().mode === "near") await s.back();
    if (app.keep.stars("gus") > stars) break;
  }
  await s.calm(); await run(3);
  const gifts = app.keep.own("planets").gifts;
  s.size("after the star");
  log("FIRST", JSON.stringify({ asked, stars: app.keep.stars("gus"), gifts, tried: tried.map((x) => ({ right: x.right, helped: x.helped })), mode: s.see().mode }));
  if (app.keep.stars("gus") !== stars + 1 || gifts.length !== 1) throw new Error("no star after the questions");
  // He says before what will happen: a race and a jump, until both have been.
  const kinds = new Set();
  for (let i = 0; i < 14 && kinds.size < 2; i++) {
    app.keep.setLevel("know", 4, true); await s.calm(); await s.until(() => s.see().question, 30); await s.calm(); await run(1.2);
    const q = s.see().question; kinds.add(q.kind); const before = tried.length; await tap(s.at(i % 3 === 1 ? q.choices.find((x) => x !== q.right) : q.right)); await run(3); if (tried.length !== before + 1) throw new Error("his answer was not taken: " + q.item); s.size(q.item);
    await s.until(() => !s.see().question && !w.busy && s.see().mode !== "fly", 120); await run(1); if (s.see().mode === "near") await s.back();
  }
  // A question put away comes back with what he had missed.
  app.keep.setLevel("know", 1, true); await s.until(() => s.see().question, 30); await run(1); const first = s.see().question.item; await s.sky(); await run(1.5);
  if (s.see().question) throw new Error("the sky did not put it away"); await s.until(() => s.see().question, 30); if (s.see().question.item !== first) throw new Error("another question came: " + s.see().question.item);
  // Onto one another: the great one and its little Earths.
  await s.sky(); await run(2); await drag(s.at("earth"), s.at("jupiter"), 0.6); await s.until(() => s.see().mode === "compare", 5); await run(5); s.size("side by side");
  await s.until(() => s.see().mode === "far", 40); await run(1.5);
  for (const n of ["Little Earths in a row.", "Eleven"]) if (!said.includes(n)) throw new Error("not counted: " + n);
  // The Sun is an answer like the others.
  await s.calm(); await s.sky(); await run(1.5); w.asking.kept = null; app.keep.setLevel("know", 2, true);
  const random = Math.random; Math.random = () => 0.68; await s.until(() => s.see().question, 30); Math.random = random; await s.calm(); await run(1.2);
  if (s.see().question.right !== "sun") throw new Error("not the Sun question: " + s.see().question.item);
  const n = tried.length; await tap(s.at("sun")); await run(3); if (tried.length !== n + 1) throw new Error("the Sun was not taken"); await s.until(() => !s.see().question && !w.busy && s.see().mode !== "fly", 90); if (s.see().mode === "near") await s.back();
  log("AFTER", JSON.stringify({ kinds: [...kinds], stars: app.keep.stars("gus"), gifts: app.keep.own("planets").gifts }));
};
