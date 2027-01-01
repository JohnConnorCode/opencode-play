/* Read, to help. Something happens to the robot: it rains on him, he is too hot, oil lies on the floor. Boxes come, each with a printed word. He finds the one that helps and gives it to him.
   He cannot read yet, so nothing here has to be read: the first boxes hop and say their words while their letters light up, then he is asked for the thing by name ("Find the fan!"). He hears it, sees which box said it, and in time knows the print.
   First match the spoken word to an object. Later find it in print.
   The box he chose stands before the robot, its letters light up one after the other, it says its word and opens. The right thing does its big work.
   The wrong one is tried too: it hops onto his head, he looks up at it, shakes his head, and it hops down onto its own box and stays there. Nothing is taken away. Then he is asked again, and the right box hops; after the second miss the hand shows it. He still brings it himself, and the third of the star waits for the next question (task.js).
   What he is told, and when, is the guide's work (engine/guide.js). */
import { Mesh, Vector3 } from "../engine/three.js";
import { Carry } from "../engine/carry.js";
import { Spring, ease, mix } from "../engine/move.js";
import { Task } from "../engine/task.js";
import { make } from "../engine/thing.js";
import { ask, sounds } from "../engine/words.js";
import { wide } from "../engine/print.js";
import { D, H, chest, cover, high, mark } from "./workshop-parts.js";
import { NEEDS, NOT } from "./workshop-needs.js";

export default async function read(w) {
  const { app, front, robot, body, goal } = w, { stage, sound, keep } = app, S = stage.paint.solid, own = keep.own(w.id), had = [...(own.needs || [])]; // Not again what he just had, not even in the next job.
  let busy = true, choose = null, trying = null, show = w.first("read"), task = null, line = "", lead = null;
  const starter = show || (own.part?.read && !own.count?.read && had[0] === "hat");
  // Reuse the two tools. First he sees them, then he has to remember which word goes with which job.
  const lesson = [["hat", "cat"], ["fan", "mop"], ["mop", "fan"]];
  const pictures = () => show || (keep.rules("read").level === 1 && goal.n < 2);
  const hand = new Vector3(0, 1.0, 2.35), P = (...a) => new Vector3(...a); // In front of his chest, between his two hands.
  // From the moment a box can be seen, a touch on it is his answer: one touched while another is on its way is taken next.
  let next = null;
  const tray = new Carry(app, { up: front, toward: hand, sound: "wood", tap: (it) => tray.lay(it, slot), drop: (it, s) => { if (!s) return; if (it.tried) { tray.home(it); return void tell(it); } const f = choose; if (f) { choose = null; busy = true; return f(it); } if (it !== trying) next = it; tray.home(it); } }), slot = tray.slot({ name: "hands", at: [hand.x, hand.y, hand.z], wide: 1.6 });
  // Upright in a row in front of him; on a phone held sideways in a row beside him.
  const place = (i, n) => (w.side() ? { at: [2.95 + i * 2.42, 0, 1.3], scale: 1.72 } : { at: [(i - (n - 1) / 2) * (n > 2 ? 1.42 : 1.75), 0, 3.2], scale: n > 2 ? 1.13 : 1.3 });
  // Always whole on the screen: him, the row of boxes and what sits on them, the star, and what goes on over his head.
  const sky = [-1.1, 6 + w.more, -0.3, 1.6, 7.15 + w.more, 0.7], top = new Spring(0, 1.4, 1);
  w.view = () => (w.side() ? { see: [[-w.broad, 0, -1, w.broad, 5.4 + w.more, 2.85], sky, [-3.05, 4.3, 0, -1.65, 5.75, 0.3], [2, 0, 0.5, 2.95 + ((w.q?.all.length || 2) - 1) * 2.42 + 1.02, 1.4 + top.x * 1.4, 2.25]], pitch: 0.12 } : { see: [[-w.broad, 0, -1, w.broad, 5.4 + w.more, 1.2], sky, [0.95, 4.8, 0, 2.05, 5.9, 0.2], [-2.12, 0, 2.6, 2.12, 1.05 + top.x * 0.6, 3.8]], pitch: 0.16 });
  const stop = w.run((dt) => {
    top.to = tray.items.some((it) => (it.tried || it.picture) && !it.gone) ? 1 : 0; top.step(dt); tray.step(dt);
    // No picture ever lies on a word: while one box is away from the row, nothing sits on top of the others (it would stand in front of the one that travels).
    const away = tray.items.filter((x) => !x.gone && (x.held || Math.hypot(x.mesh.position.x - x.home.x, x.mesh.position.z - x.home.z) > 0.25));
    tray.items.forEach((it) => { if ((it.tried || it.picture) && !it.gone) it.thing.group.visible = !away.some((x) => x !== it); });
    tray.items.forEach((it) => { if (it.gone) return; const p = place(it.i, it.n); it.home.set(...p.at); it.scale = it.slot ? mix(it.scale, 1.3, Math.min(1, dt * 6)) : mix(it.scale, p.scale, Math.min(1, dt * 6)); it.lid.rotation.x = -it.open.step(dt); const m = it.mark; m.position.x = it.mx.step(dt); m.scale.x = Math.max(0.01, it.mw.step(dt)); m.visible = it.mw.x > 0.03; });
  });
  // From the first letter to the last, with its sound where one is recorded: the word stays his to put together.
  async function sweep(it, soft) { // soft: only until he has taken one.
    const run = (it.run = {}); let x = -wide(it.name, it.em) / 2;
    for (const s of sounds(it.name)) { const l = wide(s, it.em), own = sound.has(s); it.mx.to = x + l / 2; if (it.mw.x < 0.03) it.mx.set(it.mx.to); it.mw.to = l + 0.03; if (own) sound.letter(s); x += l; await w.wait(own ? 0.55 : 0.24); if (it.run !== run) return; if (soft && busy) break; }
    it.mw.to = 0;
  }
  // What sits on its box says its name again and does what it can.
  const tell = (it) => { sound.say(it.name); tray.hop(it, 1.6); w.play(it.thing.spec.long || 2, (k) => it.thing.spec.act?.(it.thing.parts, k), (k) => k).catch(() => {}); };
  const box = (name, i, n, thing, em) => {
    const m = new Mesh(chest(name, em).build(), S), lid = new Mesh(cover().build(), S), light = new Mesh(mark().build(), S), p = place(i, n);
    m.castShadow = m.receiveShadow = lid.castShadow = true; lid.position.set(0, H + 0.01, -D / 2 - 0.01); light.position.set(0, H / 2, D / 2 + 0.052); light.scale.set(0.01, 1, 1); m.add(lid, light);
    thing.group.visible = false; thing.group.position.y = 0.1; thing.group.scale.setScalar(0.7); m.add(thing.group);
    const it = tray.add({ name, mesh: m, home: p.at, high: H / 2, scale: p.scale });
    Object.assign(it, { i, n, lid, mark: light, thing, open: new Spring(0, 2.4, 0.45), mx: new Spring(0, 4, 0.8), mw: new Spring(0, 5, 0.8) });
    if (pictures()) { it.picture = true; thing.group.visible = true; thing.group.position.y = H + 0.1; }
    it.em = em; it.y.x = 8 + i * 1.6; it.y.v = -4; it.land = true;
    return it;
  };
  const gone = async (it, keepIt) => { it.gone = true; const m = it.mesh, y = m.position.y, k = m.scale.x; await w.play(0.3, (t) => { m.scale.setScalar(k * (1 - ease.in(t))); m.position.y = y + t * 0.3; }); w.bits.puff(front.localToWorld(P(m.position.x, y + 0.3, m.position.z)), 5); tray.drop(it); for (const o of [m, it.lid, it.mark]) o.geometry.dispose(); if (!keepIt) it.thing.free(); };

  w.tray = tray; w.busy = () => busy;
  try {
    if (robot.whole < 1) { w.hands.go(1); while (robot.whole < 1) await w.wait(0.1); } // He needs his hands for this.
    while (goal.n < 3) {
      const pair = starter && lesson[goal.n];
      const q = pair ? { right: pair[0], all: Math.random() < 0.5 ? pair : [...pair].reverse() } : ask(pictures() ? { ...keep.rules("read"), of: 2 } : keep.rules("read"), { may: Object.keys(NEEDS), not: NOT, skip: had, keep }), things = Object.fromEntries(await Promise.all(q.all.map(async (x) => [x, await make(x, S)])));
      if (w.over) return;
      had.push(q.right); had.splice(0, had.length - 5); keep.put(w.id, "needs", [...had]); w.q = q; task = new Task(app, { game: "workshop", skill: "read", item: q.right }); line = (q.right === "fan" && w.lines.hot) || NEEDS[q.right].line;
      const need = NEEDS[q.right].start(w, things[q.right]); let right = false; w.need = need;
      w.wait(0.5).then(() => sound.say(line)).catch(() => {});
      await w.wait(1.3);
      next = trying = null;
      const em = Math.min(...q.all.map(high)); q.all.forEach((x, i) => box(x, i, q.all.length, things[x], em)); // One size of print for all of them.
      const first = new Promise((yes) => (choose = yes)); await w.wait(0.9); if (choose) busy = false;
      lead = app.guide.find({ key: "read", say: `Find the ${q.right}!`, right: q.all.indexOf(q.right), off: () => busy, gave: () => task.give(),
        among: tray.items.map((it) => ({ say: it.picture ? it.name : undefined, at: () => it.mesh.localToWorld(P(0, H / 2, D / 2)), hop: () => { if (it.gone || busy) return; tray.hop(it, 2.4); sound.play("wood", { gain: 0.3 }); sweep(it, true).catch(() => {}); } })) });
      let answer = first;
      while (!right) {
        const it = await w.race(answer || new Promise((yes) => { const it = next; next = null; if (it && !(it.tried || it.picture) && !it.gone) { busy = true; tray.lay(it, slot, true); yes(it); } else choose = yes; }));
        task.pick(); answer = null;
        if (it.picture) { task.give(); it.picture = false; it.thing.group.visible = false; it.thing.group.position.y = 0.1; } trying = it;
        need.pause?.(true); body.stop(); body.pose({ head: [0, 12], squat: 0.1 }); const mid = () => it.mesh.localToWorld(P(0, H / 2, 0)); body.carry(mid, 0.62 * 1.3); body.look(mid);
        await w.wait(0.62); await sweep(it); await w.wait(0.12);
        right = it.name === q.right; if (right) lead.done(); const g = it.thing.group;
        it.open.to = 1.9; sound.play("creak", { gain: 0.5 }); g.visible = true; sound.say(it.name); await w.play(0.36, (t) => { g.position.y = mix(0.1, H + 0.06, t); g.scale.setScalar(mix(0.7, 0.8, t)); }, ease.out);
        if (right) {
          const third = task.hit(); if (third) goal.won(); await w.wait(0.15);
          for (const o of [...tray.items]) if (o !== it && !o.gone) gone(o);
          front.attach(g); body.carry(null); body.look(() => g.getWorldPosition(P())); gone({ ...it, thing: { free() {} } }); it.gone = true;
          const from = await NEEDS[q.right].fix(w, it.thing, need);
          body.look(null); if (third) await w.third(from || g.getWorldPosition(P())); else goal.swing.kick(0.4); if (show) { show = false; w.learnt("read"); }
          if (goal.n < 3) { body.act(["cheer", "dance", "muscles"][goal.n % 3]); await w.wait(1.2); }
          if (!NEEDS[q.right].stays) { const k = g.scale.x; await w.play(0.3, (t) => g.scale.setScalar(k * (1 - t) + 0.001), ease.in); it.thing.free(); }
        } else {
          // Tried, and no help at all: it sits on his head for a moment, and then on its own box.
          const n = task.miss(); front.attach(g); body.carry(null); it.open.to = 0; tray.home(it); body.look(() => g.getWorldPosition(P())); sound.play("boing", { gain: 0.45 });
          await w.fly(g, () => w.crown(), { size: 0.95, seconds: 0.42, high: 0.7 }); body.squat.kick(1.3); sound.play("plop", { gain: 0.5 }); body.look(null); body.act("no");
          await w.play(0.85, (t) => { const p = front.worldToLocal(w.crown()); g.position.copy(p); g.rotation.z = Math.sin(t * Math.PI * 5) * 0.22 * (1 - t); }, (t) => t);
          sound.play("boing", { gain: 0.4, rate: 0.85 }); await w.fly(g, () => it.mesh.localToWorld(P(0, H + 0.1, 0)), { size: 0.62 * it.scale, seconds: 0.45, high: 0.5 }); it.mesh.attach(g); g.position.set(0, H + 0.1, 0); g.rotation.set(0, 0, 0); it.tried = true; tray.hop(it, 1.2); need.pause?.(false);
          next = null; /* A box touched before he saw this is no answer to the help. */ await w.wait(0.15);
          trying = null; busy = false; if (n) lead.wrong();
        }
      }
      for (const it of tray.items) if (!it.gone) gone(it);
      tray.items = tray.items.filter((it) => !it.gone); busy = true; task = null;
      await w.wait(0.4);
    }
  } finally { lead?.done(); stop(); tray.close(); }
}
