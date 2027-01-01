/* He moves exactly what he touches (next/engine/touch.js), in every game with separate things, upright and sideways, at the start of play, without a screen:
   a finger on the middle of what is drawn of a thing finds that one and not its neighbour; 16 points beside its drawn edge, on empty ground, finds nothing;
   a pull that begins on a thing leaves the camera where it is; a pull at the empty background moves the camera.
   node --test tests/next-exact.mjs     ONLY="ship house": just these. */
import { execFile } from "node:child_process";
import test from "node:test";
import assert from "node:assert/strict";

const GAMES = ["house", "ship", "plane", "theatre", "bridge", "train", "way", "coaster", "marbles", "workshop", "planets", "body", "lab"], SIZES = ["390x664", "844x340"];
const [id, size] = process.argv.slice(2);
if (GAMES.includes(id)) await one(id, ...size.split("x").map(Number));
else {
  const only = process.env.ONLY?.split(" ");
  for (const g of GAMES) if (!only || only.includes(g)) for (const s of SIZES)
    test(`${g} at ${s}`, () => new Promise((done, no) => execFile(process.execPath, ["--max-old-space-size=200", import.meta.filename, g, s], { maxBuffer: 1 << 24 }, (e, out, err) => {
      try { const line = out.split("\n").find((l) => l.startsWith("{")); assert.ok(line, String(err).slice(0, 900)); const r = JSON.parse(line); assert.deepEqual(r.bad, []); assert.ok(r.things > 0, "nothing to touch was looked at"); done(); } catch (x) { no(x); }
    })));
}

async function one(id, wide, high) {
  const { open } = await import("./stand.mjs");
  (await import("./plays/hands.mjs")).dice(+process.env.SEED || 4); // The same words and throws every time.
  const s = await open({ first: id, only: [], wide, high, settle: false, ...(id === "workshop" && { how: { who: "gus" } }) }), { app, stage, run } = s, touch = app.touch, bad = [];
  await run(14);
  // A game that still comes in hears a tap anywhere as "go on": give him that tap, and the start of play.
  for (let i = 0; i < 3 && [...touch.things].some((t) => !t.off?.() && t.reach?.() > 2000); i++) { await s.tap(wide / 2, high * 0.9); await run(8); }
  stage.scene.updateMatrixWorld(true); stage.camera.updateMatrixWorld(true);
  const inside = (x, y) => x > 2 && y > 2 && x < wide - 2 && y < high - 2;
  const here = () => { const list = []; for (const t of touch.things) { if (t.off?.()) continue; const p = t.at(); if (!p) continue; const c = stage.spot(p); if (c[2] > 1 || !inside(c[0], c[1])) continue; const b = t.box?.(), r = t.reach?.() ?? 0; if (r > 2000) continue; const o = t.shape?.(); list.push({ t, c, o, half: b || [r, r], name: `${[...touch.things].indexOf(t)}@${Math.round(c[0])},${Math.round(c[1])}` }); } return list; };
  const depth = (a, x, y) => (a.o ? touch.meets(a.o, x, y) : null);
  for (let i = 0; i < 10 && here().length < 3; i++) await run(5); // A first visit shows him how before his things answer.
  stage.scene.updateMatrixWorld(true); stage.camera.updateMatrixWorld(true);
  const all = here();
  const name = (t) => all.find((b) => b.t === t)?.name ?? (t ? `another at ${t.at() ? stage.spot(t.at()).slice(0, 2).map(Math.round) : "?"}: ${String(t.tap || t.down).slice(0, 60)}` : "nothing");
  let things = 0;
  for (const a of all) {
    const [cx, cy] = a.c, [hx, hy] = a.half; let mid = [cx, cy], drawn = null;
    if (a.o) {
      const step = Math.max(3, Math.min(hx, hy) / 6); drawn = [];
      for (let y = cy - hy; y <= cy + hy; y += step) for (let x = cx - hx; x <= cx + hx; x += step) if (inside(x, y) && depth(a, x, y) !== null) drawn.push([x, y]);
      if (!drawn.length) continue;
      const m = drawn.reduce((q, p) => [q[0] + p[0] / drawn.length, q[1] + p[1] / drawn.length], [0, 0]);
      mid = drawn.reduce((q, p) => (Math.hypot(p[0] - m[0], p[1] - m[1]) < Math.hypot(q[0] - m[0], q[1] - m[1]) ? p : q));
      if (depth(a, ...m) === null && touch.rings(a.o, ...m) !== null && !touch.find(...m)) bad.push(`the hole of ${a.name} at ${m.map(Math.round)} lets his finger through`); // The middle of an o is the o.
    }
    things++; a.mid = mid;
    const got = touch.find(...mid);
    if (got !== a.t) {
      const w = all.find((b) => b.t === got), mine = depth(a, ...mid), theirs = w && (depth(w, ...mid) ?? (w.o ? touch.rings(w.o, ...mid, 28) : null));
      if (!(theirs != null && (mine === null || theirs <= mine + 0.01))) bad.push(`middle of ${a.name} finds ${name(got)}`); // Really hidden behind it: that one is meant.
    }
    // 16 points beside its edge, where nothing else is near.
    const far = (x, y) => all.every((b) => b === a || (Math.abs(x - b.c[0]) > b.half[0] + 16 || Math.abs(y - b.c[1]) > b.half[1] + 16));
    const beside = drawn && !a.t.whole ? [[0, -1], [0, 1], [1, -1], [1, 1]].map(([k, d]) => { const p = drawn.reduce((q, p) => (p[k] * d > q[k] * d ? p : q)).slice(); for (let i = 0; i < 80 && depth(a, p[0] + (k ? 0 : d), p[1] + (k ? d : 0)) !== null; i++) p[k] += d; p[k] += d * 16; return depth(a, ...p) === null && [4, 8, 11].every((r) => Array.from({ length: 16 }, (_, i) => i * Math.PI / 8).every((w) => depth(a, p[0] + r * Math.cos(w), p[1] + r * Math.sin(w)) === null)) ? p : null; }) : [[cx - hx - 16, cy], [cx + hx + 16, cy], [cx, cy - hy - 16], [cx, cy + hy + 16]];
    for (const p of beside) if (p && inside(...p) && far(...p) && all.some((b) => b.t === touch.find(...p))) bad.push(`16 beside ${a.name} at ${Math.round(p[0])},${Math.round(p[1])} finds ${name(touch.find(...p))}`);
  }
  const still = () => Math.abs(stage.sway.yaw.x - stage.sway.yaw.home) + Math.abs(stage.sway.pitch.x - stage.sway.pitch.home);
  const pull = async (from) => { stage.sway.home(); const f = await s.press(...from); for (let i = 1; i <= 8; i++) await f.move(from[0] + i * 9, from[1] + i * 3); const out = { moved: still(), took: touch.held?.thing }; await f.cancel(); await run(2.5); return out; };
  // Nothing of the game under it: the background.
  let empty = null;
  for (let y = high * 0.9; y > high * 0.1 && !empty; y -= 24) for (let x = 30; x < wide - 90; x += 40) if (!touch.find(x, y)) { empty = [x, y]; break; }
  if (empty && !touch.turns) { const r = await pull(empty); if (!(r.moved > 0.005)) bad.push(`a pull at the empty background at ${empty.map(Math.round)} does not move the view`); if (r.took && r.took !== touch.rest && r.took.at) bad.push("a pull at the empty background takes a thing"); }
  let tried = 0;
  for (const a of all) {
    if (!a.mid || tried >= 8 || a.t.off?.() || touch.find(...a.mid) !== a.t) continue;
    tried++; const r = await pull(a.mid); if (r.moved > 0.005) bad.push(`a pull at ${a.name} moves the view (${r.moved.toFixed(3)})`);
  }
  // No least size: on a screen half as large everything is drawn smaller, and what his finger finds goes with it (a little button may stay).
  const size = (t) => { const b = t.box?.(), p = t.at?.(); return p ? Math.min(...(b || [t.reach?.() ?? 0])) : 0; }, plain = [...touch.things].filter((t) => !t.off?.() && !t.shape && !t.small && size(t) > 3 && size(t) < 2000).map((t) => [t, size(t)]);
  await s.resize(Math.round(wide / 2), Math.round(high / 2)); await run(5);
  for (const [t, was] of plain) { const now = touch.things.has(t) && !t.off?.() ? size(t) : 0; if (now > was * 0.85) bad.unshift(`a size that does not shrink with the picture: ${Math.round(was)} then ${Math.round(now)}: ${String(t.tap || t.down).slice(0, 60)}`); }
  console.log(JSON.stringify({ things, pulled: tried, bad: bad.slice(0, 12) }));
  process.exit(0);
}
