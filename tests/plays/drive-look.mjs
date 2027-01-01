/* At one screen size, in one place (PLACE): nothing he can choose, nor the picture in the gate, is behind the sign or its star (SEEDS layouts); a touch on any part of the sign is no driving and lights the letters; a touch on the ground beside a
   thing is just driving, a pull that takes the truck into it is an answer; and the thing comes onto the truck the place's own way. ONLY=sign stops after the first check. PICTURES=1: pictures of the way, wrong and right. Prints LOOK {…}. */
import { Vector3 } from "../../next/engine/three.js";

export default async ({ app, run, tap, hold, drag, shot, picture, env, log, wide: W, high: H }) => {
  const bad = [], out = { bad, place: env.PLACE || "beach", sounds: [] }, s = app.stage, heard = [], play = app.sound.play, tried = app.keep.tried, tries = [];
  app.sound.play = (n, o) => (heard.push(n), play.call(app.sound, n, o));
  if (env.SLOW) { const turn = s.turn.bind(s); s.turn = (n) => { const t = performance.now(); turn(n); const k = performance.now() - t; if (k > 7) log("SLOW", k.toFixed(1), "at", s.time.toFixed(2)); }; } app.keep.tried = (t) => (tries.push(t), tried.call(app.keep, t));
  const until = async (what, f, most = 25) => { for (let i = 0; i < most * 20; i++) { if (f()) return true; await run(0.05); } bad.push("never: " + what); return false; };
  app.keep.put("gus", "done", 1); app.keep.once("gus:fetch"); if (env.LEVEL) app.keep.setLevel("read", +env.LEVEL, true);
  let d; const up = async () => { await app.go("home"); await app.go(env.GAME || "drive", { place: out.place }); d = app.now.d; await until("the things", () => d.things.length && !d.busy()); await run(3); };
  const free = () => d.things.filter((t) => !t.gone && !t.on);
  const points = (o) => { const list = []; o.traverse((m) => { let seen = m.visible; for (let p = m.parent; p; p = p.parent) seen &&= p.visible; if (!m.isMesh || !seen) return; const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i += 3) list.push(new Vector3().fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld)); }); return list; };
  const box = (list) => { const r = [1e9, 1e9, -1e9, -1e9]; for (const p of list) { const [x, y, z] = s.spot(p); if (z > 1) continue; r[0] = Math.min(r[0], x); r[1] = Math.min(r[1], y); r[2] = Math.max(r[2], x); r[3] = Math.max(r[3], y); } return r; };
  const meet = (a, b) => a[0] < b[2] - 2 && a[2] > b[0] + 2 && a[1] < b[3] - 2 && a[3] > b[1] + 2 && b[2] > 0 && b[0] < W && b[3] > 0 && b[1] < H;
  for (let n = 0; n < +(env.SEEDS || 3); n++) {
    await up(); s.scene.updateMatrixWorld(true); s.camera.updateMatrixWorld(true);
    const sign = [box(points(d.board.board)), box(points(d.board.word)), box(points(d.board.goal.body).filter((p) => s.spot(p)[1] > 0))], g = app.now.door.group, gate = box(Array.from({ length: 24 }, (_, i) => new Vector3(g.position.x + Math.cos(i * 0.262) * 1.9, g.position.y + 1.93 + Math.sin(i * 0.262) * 1.9, g.position.z - 0.2)));
    for (const [what, r] of [["the gate", gate], ...free().map((t) => [t.word, box(points(t.thing.group))])]) for (const q of sign) if (meet(q, r)) { bad.push(`layout ${n}: ${what} ${r.map(Math.round)} behind the sign ${q.map(Math.round)} of ${W}×${H}`); break; }
    for (const t of free()) { const r = box(points(t.thing.group)); if (r[0] < -4 || r[2] > W + 4 || r[1] < 0 || r[3] > H + 4) bad.push(`layout ${n}: ${t.word} not whole: ${r.map(Math.round)} of ${W}×${H}`); }
    if (env.PICTURES && !n) out.first = picture(`${out.place}-${W}x${H}`);
  }
  if (env.ONLY === "sign") return log("LOOK", JSON.stringify(out));

  // The sign: the wooden board, its ropes and the star.
  const mid = box(points(d.board.goal.body).filter((p) => s.spot(p)[1] > 0)), wood = box(points(d.board.board));
  for (const [what, x, y] of [["the star", (mid[0] + mid[2]) / 2, (mid[1] + mid[3]) / 2], ["a rope", (wood[0] + wood[2]) / 2, 6], ["the board's corner", wood[0] + 6, wood[3] - 6]]) {
    d.board.run = {}; d.board.mw.to = 0; const was = app.now.drive.way.goal; await tap({ x, y }); await run(0.25); if (app.now.drive.way.goal !== was) bad.push("a touch on " + what + " drives"); if (!(d.board.mw.to > 0)) bad.push("a touch on " + what + " lights no letter"); await run(2.6);
  }
  // Beside a wrong thing: just driving. It stays where it is. (A point where the finger meets nothing else: neither he nor the gate.)
  const wrong = () => free().find((t) => t.word !== d.q.right), t = wrong(), he = () => app.now.robot.group.position;
  const clear = (from, at) => [...Array(20).keys()].every((i) => { const q = s.spot(from.clone().lerp(at, i / 20).setY(0.6)), o = d.under?.({ x: q[0], y: q[1] }); return !o || o === w_; }); // A swipe over another thing would answer that one.
  const open_ = (at, r, ok = () => true) => { const a0 = Math.atan2(he().z - at.z, he().x - at.x); for (const k of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9, 2.6, -2.6, 3.14]) { const p = new Vector3(at.x + Math.cos(a0 + k) * r, 0, at.z + Math.sin(a0 + k) * r), sp = s.spot(p); if (sp[0] > 8 && sp[0] < W - 8 && sp[1] > d.board.high && sp[1] < H - 8 && !app.touch.find(sp[0], sp[1]) && ok(p)) return p; } return null; };
  const beside = [0.4, 1.2, 2.2].map((k) => open_(t.at, t.half + k)).find(Boolean) /* Just off it: the things are big now. */,  before = he().distanceTo(t.at); if (!beside) bad.push("no free ground beside " + t.word); else { await tap(beside); let near = before; for (let q = 0; q < 20; q++) { await run(0.25); near = Math.min(near, he().distanceTo(t.at)); } /* If he would hide it there, he rolls out again. */ if (before > 3 && !(near < before - 0.4)) bad.push("he does not drive beside it"); if (tries.length || t.on || d.busy()) bad.push("a touch on the ground beside a thing was taken as an answer"); }
  // A drag that ends on it: that is an answer, and what holds it gives way.
  const startFor = (x) => { w_ = x; return [1, 2, 3, 0.4].map((k) => open_(x.at, x.half + k, (p) => clear(p, x.at))).find(Boolean); }; let w_;
  const lane = (x) => Math.min(...free().filter((t) => t !== x).map((t) => { const a = he(), dx = x.at.x - a.x, dz = x.at.z - a.z, k = Math.max(0, Math.min(1, ((t.at.x - a.x) * dx + (t.at.z - a.z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(a.x + dx * k - t.at.x, a.z + dz * k - t.at.z); })); // How free his way there is: he takes along what he meets first.
  const w = free().filter((t) => t.word !== d.q.right).sort((a, b) => lane(b) - lane(a)).find((x) => startFor(x)) || wrong(), say = app.sound.say; let said = ""; app.sound.say = (x, o) => (w.line === x && (said = x), say.call(app.sound, x, o));
  const film = []; const eye = async (seconds, every) => { for (let i = 0; i < seconds / every; i++) { if (env.PICTURES) film.push(shot()); await run(every); } };
  heard.length = 0; await run(1); const start = startFor(w); if (!start) bad.push("no ground to pull him from onto a thing"); // He pulls toward it and keeps his finger there until he is at it.
  { const from = { x: W * 0.5, y: H * 0.7 }; let at = { ...from }; const f = await hold(from); for (let i = 0; i < 80 && !tries.length; i++) { const [x, y] = s.spot(w.at.clone().setY(he().y)), [a, b] = s.spot(he()), l = Math.hypot(x - a, y - b) || 1; if (i < 30 || i % 4 === 0) at = { x: Math.max(12, Math.min(W - 12, at.x + ((x - a) / l) * 5)), y: Math.max(12, Math.min(H - 12, at.y + ((y - b) / l) * 5)) }; f.to(at); await run(0.1); } await f.off(); }
  await until("a pull into it is an answer", () => tries.length > 0, 14); await until("he may go on", () => !d.busy(), 20); out.wrong = [...heard]; if (!said) bad.push("the wrong one does not say its name");
  if (w.thing.group.parent !== w.hold.seat) bad.push("the wrong one is not back where it was");
  // The right one, with pictures.
  await run(1.5); const r = free().find((x) => x.word === d.q.right); heard.length = 0; await tap(() => r.group.position.clone().setY(r.group.position.y + r.hold.mid));
  await until("he arrives", () => heard.includes("boing") || heard.some((n) => ["crumble", "crack", "creak", "pop"].includes(n)), 16); await eye(2.1, 0.3); await until("on the truck", () => r.on, 10); out.sounds = heard.filter((n) => ["crumble", "crack", "icicle", "creak", "slide", "pop", "chime", "bubble"].includes(n));
  if (env.PICTURES) out.way = picture(`${out.place}-way-${W}x${H}`, film);
  log("LOOK", JSON.stringify(out));
};
