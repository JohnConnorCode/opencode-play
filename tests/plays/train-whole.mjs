// Levels 1 to 7, on the first word and on the one after a ride: every loose letter, the thing, Pip and the whistle handle whole, 8 points to spare.
// Upright also: little empty plank between train and letters and under them, and the word at least 1.4 times larger once it is full. Prints WHOLE.
import { solver } from "./train-first.mjs";
import { Vector3 } from "../../next/engine/three.js";
export default async (t) => {
  const { app, stage, run, edges, log, wide, high } = t, s = solver(t), bad = [], told = { gap: 0, under: 0, times: 99, letter: 999, handle: 999 };
  const upright = wide < high * 0.9;
  const inside = (name, b) => { if (b.left < 8 || b.top < 8 || b.right > wide - 8 || b.bottom > high - 8) bad.push(`${name} ${JSON.stringify([b.left, b.top, b.right, b.bottom].map(Math.round))}`); };
  // The letter itself, without its stand: how high it shows.
  const glyph = (mesh) => {
    const a = mesh.geometry.attributes.position, p = new Vector3();
    let top = Infinity, bottom = -Infinity;
    stage.scene.updateMatrixWorld(true);
    for (let i = 0; i < a.count; i++) if (a.getY(i) > 0.44 && a.getZ(i) > -0.03) { const y = stage.spot(p.fromBufferAttribute(a, i).applyMatrix4(mesh.matrixWorld))[1]; top = Math.min(top, y); bottom = Math.max(bottom, y); }
    return bottom - top;
  };
  const onTrain = () => s.see().round.trays.filter((id) => id !== null);
  const floor = (tag) => {
    const v = s.see(), loose = s.loose().map((b) => edges(v.items[b.id].root)), others = [edges(v.train.rider.group), edges(v.pip.group)];
    loose.forEach((e, i) => inside(`${tag}: loose block ${i}`, e));
    inside(`${tag}: the thing`, others[0]); inside(`${tag}: Pip`, others[1]);
    if (!upright) return;
    const rails = Math.max(...[-2.27, ...v.round.parts.map((_, i) => v.train.cars[i].x)].map((x) => stage.spot(new Vector3(x, 0.16, 0.75))[1]));
    const gap = (Math.min(...loose.map((e) => e.top)) - rails) / high, under = (high - Math.max(...[...loose, ...others].map((e) => e.bottom))) / high;
    told.gap = Math.max(told.gap, gap); told.under = Math.max(told.under, under);
    if (gap > 0.12) bad.push(`${tag}: ${Math.round(gap * 100)}% empty between train and letters`);
    if (under > 0.08) bad.push(`${tag}: ${Math.round(under * 100)}% empty under the letters`);
  };
  // No letter in a wagon stands on the engine's cab.
  const cab = () => {
    const out = [], p = new Vector3();
    stage.scene.updateMatrixWorld(true);
    s.see().train.engine.body.traverse((m) => { const a = m.geometry?.attributes.position; for (let i = 0; a && i < a.count; i++) if (a.getX(i) > 0.35) out.push(stage.spot(p.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld))); });
    return out;
  };
  const letters = (tag) => {
    const v = s.see(), c = cab();
    for (const id of onTrain()) {
      const h = glyph(v.items[id].root), e = edges(v.items[id].root);
      told.letter = Math.min(told.letter, h);
      if (h < 40 && wide >= 390 && wide < 400) bad.push(`${tag}: ${v.items[id].text} on a wagon is ${Math.round(h)} points high`);
      const on = c.filter(([x, y]) => x > e.left + 4 && x < e.right - 4 && y > e.top + 4 && y < e.bottom - 4);
      if (on.length) bad.push(`${tag}: ${v.items[id].text} stands on the engine by ${Math.round(Math.max(...on.map((q) => q[0])) - e.left)}`);
    }
  };
  const word = async (tag) => {
    await s.ready(); await run(1.8);
    floor(tag);
    const r = s.see().round, place = async () => { const i = r.trays.indexOf(null); await s.place(s.loose().find((b) => b.text === r.parts[i]).id, i); };
    while (r.trays.filter((x) => x === null).length > 1) await place();
    await run(1.2);
    const before = onTrain().map((id) => [id, glyph(s.see().items[id].root)]);
    letters(tag);
    await place(); await s.until(() => s.see().cord, 4); await run(1.6);
    const v = s.see(), grip = edges(v.handle.children[0]), [, y] = stage.spot(v.knob), w = v.cord.wide;
    grip.top = y - w * 0.25; // Its rope goes up out of the picture.
    inside(`${tag}: handle`, grip);
    told.handle = Math.min(told.handle, grip.right - grip.left);
    if (grip.right - grip.left < 96) bad.push(`${tag}: the handle is ${Math.round(grip.right - grip.left)} points wide`);
    inside(`${tag}: the thing, full`, edges(v.train.rider.group)); inside(`${tag}: Pip, full`, edges(v.pip.group));
    s.loose().forEach((b) => inside(`${tag}: loose ${b.text}, full`, edges(v.items[b.id].root)));
    onTrain().forEach((id) => inside(`${tag}: ${v.items[id].text} on the train, full`, edges(v.items[id].root)));
    letters(`${tag}, full`);
    for (const [id, h] of before) { const k = glyph(v.items[id].root) / h; if (upright) told.times = Math.min(told.times, k); if (upright && k < 1.4) bad.push(`${tag}: ${v.items[id].text} grows only ${k.toFixed(2)} times`); }
  };
  for (let level = 1; level <= 7; level++) {
    app.keep.setLevel("spell", level, true);
    app.keep.put("gus", "part", { train: 2 }); // One more word and the star is full: a ride.
    app.go("home"); await s.until(() => app.id === "home");
    app.go("it"); await word(`${level} first`);
    const r = s.see().round, from = app.keep.stars("gus");
    await s.pull(); await s.until(() => s.see().round !== r, 60);
    if (app.keep.stars("gus") === from && level === 1) bad.push("no star, no ride");
    await word(`${level} after a ride`);
  }
  log("WHOLE", JSON.stringify(told, (_, x) => (typeof x === "number" ? Math.round(x * 100) / 100 : x)), bad.length ? "NOT: " + bad.slice(0, 14).join("; ") + ` (${bad.length})` : "all");
};
