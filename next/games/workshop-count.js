/* Count, to build. A cable comes down, and pop: his head hangs on it, or an arm. The card says how many bolts hold it. He takes them out of the bucket, one touch, one bolt, and pulls the lever when he thinks it is right.
   Then they are counted together, and fly to the joint. Right: the part stays, and he uses it at once. Too few: it holds for a moment and comes off again. Too many: it does not close. The bolts come back onto the card.
   What is too many he takes off himself: one touch on a bolt, and it is out. Where bolts are in already, he hears what is to be done: take some out, or put more in.
   What there is to do is said and shown one thing at a time (engine/guide.js): the number and the bolts, and once it is right the lever. While he puts in and takes out nobody speaks; when he pauses for more than three seconds he hears the number again and what to do now.
   The very first time the app does the first one itself: two bolts, then the lever.
   He counts, not the app. On the first two levels the numbers are said along with the bolts, later only after a miss. A wrong number is a miss: what lies there is counted aloud, as many holes as he needs are ringed and what is too many rattles loose.
   After the second miss the app does it, and it brings no part of the star: pulling again and again never pays (task.js).
   There are always more holes than he needs: a full rail is never the answer.
   Levels as everywhere: bring as many, how many more, take away, ten and some more, two numbers together (levels.js).
   Above twenty nobody counts single bolts: a strip holds ten, one touch, one ten. 36 is three strips and six bolts. Ten loose ones in a frame become a strip by themselves.
   Sounds: rattle (a hand in a bucket of bolts), screw (a short ratchet, higher with each bolt), unscrew, lever, lock, clank (tin on tin), pling (a small bolt on the floor). */
import { around } from "../engine/carry.js";
import { Mesh, Vector3 } from "../engine/three.js";
import { Spring, clamp, ease, mix } from "../engine/move.js";
import { Task } from "../engine/task.js";
import { ask } from "./bridge-rules.js";
import { numbers } from "../engine/words.js";
import { bolt, bucket, card, holes, rings, strip } from "./workshop-parts.js";
import { Part, can, ring } from "../engine/shape.js";
import { C, like } from "../engine/colors.js";

const PARTS = { head: [0, 0.95, 0.25], L: [0.95, 0.45, 0.35], R: [-0.95, 0.45, 0.35] }, V = new Vector3();

export default async function count(w) {
  const { app, front, robot, body, hands, goal } = w, { stage, sound, keep } = app, S = stage.paint.solid, lately = [...(keep.own(w.id).counted || [])], solid = (part) => { const m = new Mesh(part.build(), S); m.castShadow = m.receiveShadow = true; return m; };
  if (robot.whole < 1) { hands.go(1); while (robot.whole < 1) await w.wait(0.1); }
  w.view = () => (w.side() ? { see: [[-2.5, 0, -1, 2.3, w.high(6.3), 1.1], [-3.05, 4.3, 0, -1.65, 5.75, 0.3], [3.05, 0, 0.5, 9.1, 4.4, 3]], pitch: 0.18 } : { see: [[-w.broad, 0, -1, w.broad, w.high(6.25), 1.1], [-2.1, 0, 3.8, 2.15, 1.9, 7.45]], pitch: 0.32 });
  const rise = new Spring(-3, 1.5, 0.65), geo = bolt().build(), pail = solid(bucket()), rack = solid(strip()), shake = new Spring(0, 3, 0.3), beat = new Spring(0, 2.6, 0.3), made = [pail, rack];
  let q = null, plate = null, marks = null, bolts = [], all = 5, grid = holes(5), busy = true, last = 0, show = w.first("count"), his = false, loose = false, along = true, task = null, telling = null, lead = null;
  // Where things stand: the card under him, bucket and lever in front, one for each thumb.
  const spot = () => (w.side() ? { card: [6.75, 2.5, 0.9, 1.35], pail: [4.2, 0, 2.2, 1.25], rack: [6.2, 0.5, 2.2, 0.8], lever: [8.5, 0, 1.8, 1.2] } : { card: [0.68, 1.02, 4.1, 1], pail: [-1.32, 0, 6.35, 1.02], rack: [0.02, 0.42, 6.3, 0.52], lever: [1.42, 0, 6.2, 0.92] });
  w.lever.at = () => spot().lever;
  // bolts: whatever sits on the card, strips of ten first. b.v is how many it is; sum(i): how many the first i of them are together.
  const sum = (i = bolts.length) => { let n = 0; for (let j = 0; j < i; j++) n += bolts[j].v; return n; }, tens = () => bolts.filter((b) => b.v > 1).length;
  const hole = (i, z = 0.06) => { const h = grid[sum(bolts[i] ? i : bolts.length) % all], ten = bolts[i]?.v > 1; return new Vector3(ten ? h[0] + 2 * h[2] : h[0], ten ? h[1] - h[2] / 2 : h[1], z); };
  const stop = w.run((dt, time) => {
    const s = spot(), put = (m, [x, y, z, k], up = 0) => { m.position.set(x, y + up, z); m.scale.setScalar(k); };
    put(pail, s.pail, Math.min(0, rise.x * 0.6)); pail.scale.set(s.pail[3] * (1 + shake.x * 0.05), s.pail[3] * (1 - shake.x * 0.07), s.pail[3] * (1 + shake.x * 0.05)); shake.step(dt); put(rack, s.rack, Math.min(0, rise.x)); rack.visible = q?.do === "tens"; rack.rotation.x = -0.5;
    rise.step(dt); if (plate) put(plate, s.card, rise.x + (all > 60 ? 0.62 : all > 10 ? 0.45 : all > 5 ? 0.16 : 0)); if (plate) plate.scale.multiplyScalar(1 + beat.step(dt) * 0.06);
    // His parts on their cables: at 1 a part hangs beside him and sways, at 0 it sits where it belongs.
    for (const p of parts) { const k = p.k.step(dt), sway = p.sway.step(dt) + Math.sin(time * 1.3 + p.at) * 0.05; p.o.shift?.set(p.way[0] * k + sway * clamp(k), p.way[1] * k + p.lift.step(dt), p.way[2] * k); p.hang.getWorldPosition(p.rope.position); p.rope.position.y += p.top + p.up.step(dt); p.rope.visible = p.rope.position.y < 12; }
    if (loose && !busy) bolts.forEach((b, i) => { if (sum(i + 1) <= q.n) { if (b.shook) { b.shook = false; b.rotation.set(0, 0, 0); b.scale.setScalar(b.k); b.position.copy(hole(i)); } } else if (b.there && (b.shook = true)) { b.position.copy(hole(i, 0.24 + 0.06 * Math.sin(time * 9 + i))); b.rotation.set(0.22 * Math.sin(time * 13 + i * 2), 0, 0.6 * Math.sin(time * 10 + i)); b.scale.setScalar(b.k * 1.15); } });
  });
  const parts = Object.entries(PARTS).map(([name, way], at) => { const o = robot.nodes[name] || robot.nodes["swing" + name] || robot.nodes["shoulder" + name], rope = solid(new Part().add(can(0.022, 9, 0, 6), like(C.linen, "#d8c49a"), [0, 4.5, 0]).add(ring(0.1, 0.06, 0.05, 0.015, 14), C.steel, [0, 0.02, 0], [90, 0, 0])); w.place.group.add(rope); return { name, way, at, o, rope, hang: robot.nodes[name] || robot.nodes["shoulder" + name], top: name === "head" ? 1.05 : 0.3, k: new Spring(0, 1.5, 0.6), sway: new Spring(0, 0.9, 0.12), lift: new Spring(0, 1, 0.7), up: new Spring(9, 1.2, 0.8) }; });
  Object.assign(w, { plate: () => plate, pail, rack, busy: () => busy, want: () => q.n, count: () => sum(), hole: (i) => plate.localToWorld(hole(Math.max(0, bolts.findIndex((b, k) => sum(k + 1) > i)))) }); // For the tests.
  const number = () => (q.do === "sums" ? q.parts : [q.n]).flatMap(numbers), off = () => busy || !!telling, stands = (what, y) => () => front.localToWorld(V.set(...spot()[what].slice(0, 3)).setY(y)).clone();
  // The number and what is to be done: the hand shows the bucket, the strips of ten, the bolt that is too many, and only when it is right the lever. after: he has just changed something and may go on; what he then has to be told is written down as helped.
  const task_ = (after = 0) => {
    const more = q.n - sum(), what = more < 0 ? "Too many! Take some out." : !more ? "Pull the lever!" : bolts.length ? "Not enough! Put more in." : "Count the bolts!";
    lead = app.guide.do({ key: more < 0 ? "out" : more ? "in" : "lever", after, hand: after > 0, off, to: more ? undefined : w.lever.far, hop: () => { beat.kick(6); if (more > 0) { shake.kick(9); sound.play("rattle", { gain: 0.3 }); } },
      say: () => { const now = w.mine; w.mine = false; if (more && after) task.give(); return sound.say([...(now ? ["Now you!"] : []), ...(lead.missed ? [what, ...number()] : [...number(), what])]); },
      at: more < 0 ? () => plate.localToWorld(hole(bolts.length - 1)) : !more ? w.lever.knob : all > 20 && more > 9 ? stands("rack", 0.45) : stands("pail", 0.55) });
  };
  const mine = () => { his = true; task_(3.5); };
  // Those behind the i-th move to where they belong now.
  const settle = (i) => bolts.slice(i).forEach((b) => { const from = b.position.clone(); w.play(0.24, (t) => b.position.lerpVectors(from, hole(bolts.indexOf(b)), t)).catch(() => {}); });
  // What lies there, one after the other, aloud. Whatever he touches ends it.
  async function tell() { const mine = (telling = {}), t = tens(), seen = app.touch.last; try { for (const [i, b] of [...bolts].entries()) { if (telling !== mine || (!busy && app.touch.last !== seen)) return false; sound.say(numbers(all > 20 && b.v === 1 ? i + 1 - t : sum(i + 1))); w.play(0.3, (t) => { b.position.z = 0.06 + Math.sin(Math.PI * t) * 0.16; b.scale.setScalar(b.k * (1 + Math.sin(Math.PI * t) * 0.3)); }).catch(() => {}); await w.wait(b.v > 1 ? 0.62 : bolts.length > 10 ? 0.4 : 0.52); } return true; } finally { if (telling === mine) telling = null; } }
  // After the second miss the app does it: the last ones out, or the missing ones in.
  async function doIt() { while (sum() > q.n) { await w.race(bolts.at(-1).ready); await w.race(out(bolts.length - 1)); await w.wait(0.3); } while (sum() < q.n) { bring(all > 20 && q.n - sum() > 9 ? 10 : 1); await w.wait(0.55); } loose = false; }
  /** One bolt from the bucket into the next hole; n: so many at once, above twenty as one strip. */
  async function bring(n = 1, quick = false) {
    if (sum() + n > all || (task?.misses > 1 && !quick && sum() + n > q.n)) { shake.kick(4); sound.play("clunk", { gain: 0.3, rate: 1.5 }); if (sum() === q.n) w.lever.nudge(); return; }
    const from = front.localToWorld(V.set(...(n > 1 ? spot().rack : spot().pail).slice(0, 3)).setY(0.8).clone());
    if (!quick) { shake.kick(-9); sound.play("rattle", { gain: 0.5 }); }
    const ten = all > 20 && n > 1; if (ten) n = 1;
    for (let j = 0; j < n; j++) {
      const m = new Mesh(ten ? rack.geometry : geo, S), i = ten ? tens() : bolts.length, k = all > 20 ? grid[0][2] * (ten ? 2.27 : 1.86) : all > 10 ? 0.82 : 1; m.castShadow = true; m.v = ten ? 10 : 1; m.k = k; plate.add(m); bolts.splice(i, 0, m); if (ten) settle(i + 1); const at = (z) => hole(bolts.indexOf(m), z);
      const run = async () => { if (n > 1) await w.wait(j * 0.03); const a = plate.worldToLocal(from.clone()); await w.play(quick ? 0.25 : 0.42, (t) => { const b = at(0.36); m.position.lerpVectors(a, b, ease.inOut(t)); m.position.y += Math.sin(Math.PI * t) * 0.9; m.position.z += Math.sin(Math.PI * t) * 0.5; m.rotation.set((1 - t) * 5, 0, 0); m.scale.setScalar(k * mix(0.7, 1, t)); }, (t) => t); sound.play("screw", { rate: 0.9 + (i % 20) * 0.035, gain: 0.7 }); if (along && n === 1 && !quick) sound.say(numbers(sum(ten ? undefined : i + 1))); await w.play(0.22, (t) => { m.position.copy(at(mix(0.36, 0.06, t))); m.rotation.set(0, 0, ten ? 0 : -t * Math.PI * 2); }); m.there = true; if (all > 20) full(); };
      m.ready = run().catch(() => {});
    }
  }
  // Ten loose ones fill a frame: from now on they are one strip.
  function full() { const l = bolts.filter((b) => b.v === 1 && b.there); if (l.length < 10) return; const i = bolts.indexOf(l[0]), m = new Mesh(rack.geometry, S); for (const b of l) b.removeFromParent(); m.v = 10; m.k = grid[0][2] * 2.27; m.there = m.castShadow = true; m.ready = Promise.resolve(); m.scale.setScalar(m.k); plate.add(m); bolts.splice(i, 10, m); m.position.copy(hole(i)); sound.play("lock", { gain: 0.6 }); w.bits.spark(m.getWorldPosition(new Vector3()), 8); w.play(0.3, (t) => m.scale.setScalar(m.k * (1 + Math.sin(Math.PI * t) * 0.22))).catch(() => {}); }
  /** Touched in its hole it comes out again; the ones behind it move up. */
  async function out(i) { const m = bolts[i]; if (!m || !m.there) return; bolts.splice(i, 1); sound.play("unscrew", { gain: 0.6 }); await m.ready; const a = m.position.clone(); w.play(0.5, (t) => { const b = plate.worldToLocal(front.localToWorld(V.set(...(m.v > 1 ? spot().rack : spot().pail).slice(0, 3)).setY(0.7).clone())); m.position.lerpVectors(a, b, ease.inOut(t)); m.position.z += Math.sin(Math.PI * t) * 0.8; m.rotation.z = m.v > 1 ? 0 : t * 9; m.scale.setScalar(m.k * mix(1, 0.6, t)); }, (t) => t).then(() => m.removeFromParent()).catch(() => {}); settle(i); }
  const take = (i) => { out(i); mine(); if (loose && sum() <= q.n) loose = false; }; let hit = false;
  const drops = [
    app.touch.add({ at: () => front.localToWorld(V.set(...spot().pail.slice(0, 3)).setY(0.55)).clone(), off: () => busy, box: () => around(app.stage, pail, pail.getWorldPosition(new Vector3()).setY(pail.getWorldPosition(V).y + 0.55)), shape: () => pail, down: () => { bring(); mine(); } }),
    app.touch.add({ at: () => front.localToWorld(V.set(...spot().rack.slice(0, 3))).clone(), off: () => busy || q.do !== "tens", box: () => around(app.stage, rack, front.localToWorld(V.set(...spot().rack.slice(0, 3)))), shape: () => rack, down: () => { bring(all > 20 ? 10 : 10 - (bolts.length % 10)); mine(); } }),
    ...[...Array(20)].map((_, i) => app.touch.add({ at: () => plate.localToWorld(hole(i)), off: () => busy || i >= bolts.length, small: true, box: () => around(app.stage, bolts[i], plate.localToWorld(hole(i))), shape: () => bolts[i], down: () => take(i) })),
    // The card stands in front of him: a finger on it never means him. Close to a bolt it means the bolt, as beside the card.
    app.touch.add({ at: () => plate?.getWorldPosition(new Vector3()), off: () => !plate, box: () => around(app.stage, plate, plate.getWorldPosition(new Vector3())), shape: () => plate, down: (p) => { const [i, far] = busy ? [] : bolts.map((_, i) => { const s = app.stage.spot(plate.localToWorld(hole(i))); return [i, Math.hypot(s[0] - p.x, s[1] - p.y)]; }).reduce((a, b) => (b[1] < a[1] ? b : a), [0, Infinity]); hit = far < 36; if (hit) take(i); }, tap: (p) => { if (!hit) app.answer?.tap(p); } }),
  ];

  try {
    front.add(pail, rack); body.pose(); body.look(null);
    while (goal.n < 3) {
      const r = keep.rules("count"), rules = { ...r, top: r.do !== "tens" || r.top <= 20 ? Math.min(r.top, 20) : r.top > 99 ? 99 : 59 }; q = show ? { do: "bring", n: 2, item: "2" } : null; for (let i = 0; !q || (!show && lately.includes(q.n) && i < 8); i++) q = ask(rules, { last, due: i ? [] : keep.due("count"), widest: 99 }); last = q.n; let auto = false; lately.push(q.n); lately.splice(0, lately.length - (rules.top > 5 ? 4 : 2)); keep.put(w.id, "counted", [...lately]); loose = false; task = new Task(app, { game: "workshop", skill: "count", item: q.item }); along = r.level < 3; w.q = q; const most = Math.max(q.n, q.has || 0); all = most > 49 ? 100 : most > 20 ? 60 : most > 9 ? 20 : most > 4 ? 10 : 5; grid = holes(all);
      // A cable comes down, and pop: this part hangs on it.
      const part = parts[goal.n], joint = () => part.o.getWorldPosition(new Vector3()); if (show) sound.say("Watch me!"); part.o.shift = new Vector3(); part.up.to = 0; await w.wait(0.55); sound.play("pop", { rate: 0.9 + part.at * 0.12 }); part.k.to = 1; part.sway.kick(part.at ? 0.8 : 0.3); w.bits.spark(joint(), 10); body.squat.kick(1.2); if (part.name !== "head") body.look(joint); else body.look(() => plate ? plate.getWorldPosition(new Vector3()) : front.localToWorld(new Vector3(0, 0, 4)));
      plate = solid(card(q.do === "sums" ? q.parts.join("+") : String(q.n), all)); front.add(plate); rise.x = -3.4; rise.to = 0; bolts = [];
      await w.wait(0.9); if (q.has) for (let i = 0; i < q.has; i++) bring(1, true);
      const told = show && sound.say("Count the bolts!"); w.lever.come(); await w.wait(0.4); busy = false; if (!show) task_();
      if (show) (async () => { await w.race(told); if (!his) sound.say(number()); await w.wait(1.2); for (let i = 1; i <= 2; i++) { if (his || busy) return; bring(); sound.say(numbers(i)); await w.wait(1); } if (!his && !busy) w.lever.show(); })().catch(() => {});
      for (;;) {
        const pulled = w.lever.pull(); if (auto) w.lever.show(); await pulled; if (!bolts.length) { shake.kick(9); sound.play("rattle", { gain: 0.5 }); task_(); continue; }
        busy = true; telling = null; await w.race(Promise.all(bolts.map((b) => b.ready))); sound.play("lever");
        // Counted together, bolt by bolt.
        const n = sum(), right = n === q.n, third = right && !auto && (show && !his ? true : task.hit()); if (third && (his || !show)) goal.won(); await tell(); if (all > 20) { await w.wait(0.2); await w.race(sound.say(numbers(n))); } await w.wait(0.25);
        // To the joint, all of them.
        const there = () => plate.worldToLocal(joint()), from = bolts.map((b) => b.position.clone());
        part.k.stiff = 1.9; part.k.to = right ? 0 : n > q.n ? 0.3 : 0.02; await Promise.all(bolts.map(async (b, i) => { await w.wait(i * 0.04); await w.play(0.5, (t) => { b.position.lerpVectors(from[i], there(), ease.inOut(t)); b.position.y += Math.sin(Math.PI * t) * 0.7; b.rotation.y = t * 7; b.scale.setScalar(b.k * mix(1, 0.45, t)); }, (t) => t); sound.play("screw", { rate: 1.1 + i * 0.03, gain: 0.4 }); }));
        if (right) {
          lead?.done(); await w.wait(0.3); part.k.set(0); sound.play("lock"); stage.jolt(0.9); w.bits.spark(joint(), 14); part.up.to = 9; for (const b of bolts) b.removeFromParent(); body.squat.kick(1.4);
          await w.wait(0.35); if (third) await w.third(joint(), show && !his); else goal.swing.kick(0.4); if (show) { show = false; w.learnt("count"); } body.look(null); w.lever.go(); rise.to = -3.6; marks?.geometry.dispose(); marks?.removeFromParent(); marks = null;
          await w.race(body.act({ head: "nod", L: "wave", R: "clap" }[part.name])); part.o.shift = null; break;
        }
        // It does not hold.
        const missed = task.miss(); await w.wait(n > q.n ? 0.15 : 0.75); sound.play("clank"); part.k.stiff = 1.5; part.k.to = 1; part.sway.kick(n > q.n ? 2.6 : 1.8); stage.jolt(0.5); body.squat.kick(1);
        await Promise.all(bolts.map(async (b, i) => { const a = b.position.clone(); await w.wait(i * 0.03); sound.play("pling", { rate: 0.9 + i * 0.06, gain: 0.3 }); await w.play(0.55, (t) => { b.position.lerpVectors(a, hole(i), ease.inOut(t)); b.position.y += Math.sin(Math.PI * t) * 1.1; b.rotation.y = t * 9; b.scale.setScalar(b.k * mix(0.45, 1, t)); }, (t) => t); b.position.copy(hole(i)); b.rotation.set(0, 0, 0); }));
        along = true; if (!marks) { marks = solid(rings(q.n, all)); marks.castShadow = false; plate.add(marks); } loose = n > q.n; // As many holes ringed as he needs; what is too many rattles.
        if (missed > 1) { await w.race(sound.say(n > q.n ? "Too many!" : "Not enough!")); await doIt(); auto = true; continue; }
        busy = false; task_(); lead.wrong(); // Said and shown at once.
      }
      busy = true; await w.wait(0.4); plate.geometry.dispose(); plate.removeFromParent(); plate = null;
    }
  } finally { lead?.done(); stop(); drops.forEach((f) => f()); for (const p of parts) { p.o.shift = null; p.rope.removeFromParent(); p.rope.geometry.dispose(); } for (const m of [...made, plate, marks]) if (m) { m.removeFromParent(); m.geometry.dispose(); } geo.dispose(); w.lever.at = null; body.look(null); }
}
