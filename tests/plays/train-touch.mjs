// A tap puts a block in and takes it out; after a wrong pull his hands are free at once, and a touch ends what is being shown. Prints TAPS {…} and FREE {…}.
import { solver } from "./train-first.mjs";
export default async (t) => {
  const { app, stage, run, tap, drag, log } = t, s = solver(t), heard = [];
  const letter = app.sound.letter;
  app.sound.letter = (x, o) => (heard.push(x), letter.call(app.sound, x, o));
  app.keep.setLevel("spell", 2, true); // three wagons, all three his
  app.go("home"); await s.until(() => app.id === "home");
  app.go("it"); await s.ready(); await run(1);

  /* 1. Taps. */
  const trays = () => [...s.see().round.trays], right = () => s.see().round.parts.map((p) => s.loose().find((b) => b.text === p));
  const [first, second] = right(), where = stage.spot(s.see().items[first.id].root.position);
  heard.length = 0;
  await tap(s.see().mid(first.id)); await run(0.8);
  const one = trays(), said = [...heard];
  await tap(s.see().mid(second.id)); await run(0.8);
  const two = trays();
  await tap(s.see().mid(first.id)); await run(0.9);
  const out = trays(), back = stage.spot(s.see().items[first.id].root.position);
  // A finger that slides a little while it taps.
  const [x, y] = stage.spot(s.see().mid(first.id));
  await drag({ x, y }, { x: x + 9, y: y + 8 }, 0.15); await run(0.8);
  log("TAPS", JSON.stringify({ one, two, out, slid: trays(), first: first.id, second: second.id, said, home: Math.hypot(back[0] - where[0], back[1] - where[1]) < 3 }));
  for (const id of trays()) if (id !== null) { await tap(s.see().mid(id)); await run(0.8); }

  /* 2. A wrong pull, once and twice. */
  const free = {};
  for (const miss of [1, 2]) {
    await s.fill(true); await run(0.3);
    const plain = s.see().items.map((i) => i.root.geometry), lit = () => s.see().items.filter((i, k) => i.root.geometry !== plain[k]).length;
    await s.until(() => s.see().cord, 6);
    const k = s.see().knob, p = stage.spot(k);
    await drag(k, { x: p[0], y: p[1] + 90 }, 0.4);
    const pulled = stage.time, from = s.see().phase;
    for (let i = 0; i < 100 && s.see().phase !== "play"; i++) await run(0.05);
    const after = +(stage.time - pulled).toFixed(2);
    heard.length = 0;
    let most = 0;
    for (let i = 0; i < 16; i++) { await run(0.05); most = Math.max(most, lit()); }
    const going = heard.length;
    // He touches a block while it is being shown: it comes out of its wagon at once, and the showing is over.
    const id = trays()[2];
    await tap(s.see().mid(id));
    heard.length = 0;
    await run(3);
    free[miss] = { from, after, lit: most, going, still: lit(), more: heard.length, taken: !trays().includes(id), phase: s.see().phase };
  }
  log("FREE", JSON.stringify(free));

  /* 3. Upright, with a long word the train runs across the screen: a block let go anywhere over it takes the nearest free wagon. */
  if (t.wide > t.high * 0.9) return;
  app.keep.setLevel("spell", 6, true);
  app.go("home"); await s.until(() => app.id === "home");
  app.go("it"); await s.ready(); await run(1);
  const at = (i) => stage.spot(s.see().frame(i)), n = s.see().round.parts.length, [a, b, c] = s.loose();
  const flat = Math.abs(at(n - 1)[1] - at(0)[1]), across = at(n - 1)[0] - at(0)[0];
  const to = async (id, x, y) => { await drag(s.see().mid(id), { x, y }, 0.5); await run(0.9); return trays().indexOf(id); };
  const high = await to(a.id, at(2)[0], at(2)[1] - 110), taken = await to(b.id, at(2)[0] + 4, at(2)[1]), far = stage.spot(s.see().mid(c.id))[0] < t.wide / 2 ? t.wide - 50 : 50, below = await to(c.id, far, at(4)[1] + 260);
  log("STRIP", JSON.stringify({ flat: Math.round(flat), across: Math.round(across), wide: t.wide, high, taken, below }));
};
