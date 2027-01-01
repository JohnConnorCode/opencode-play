/* Spell, to transform. The robot stands there as a truck. A word is said: hop. He puts its letters into the frames, and with each right one the next piece of the robot unfolds; when the word is whole he does what it says.
   The word is heard, never shown. A touch on the frames or on him says it again. A letter that does not belong rattles in its frame and springs back out, and the piece only twitches.
   While one letter is missing it is the first one; when he has done that a few times, the first, the last and the middle one in turn.
   The very first time only one letter is missing and only that one lies there; it goes in by itself.
   Help is the guide's work (engine/guide.js): after one that did not fit the word comes again, slowly, and the right letter hops; after two the hand shows it, he still puts it in himself, and the third of the star waits for the next word (task.js). When he is quiet, the word comes again and the hand shows the right one. Each letter says its sound first, as soon as a person has recorded them.
   Sounds: fit (a block slides into steel), pulse (current runs along the cable), boing, snore, shovel, whoosh, guitar, skid, steps. */
import { Mesh, Vector3 } from "../engine/three.js";
import { Carry } from "../engine/carry.js";
import { Spring, ease, mix } from "../engine/move.js";
import { Task } from "../engine/task.js";
import { ACTS, REAL, ask, pool, sounds } from "../engine/words.js";
import { B, COLORS, SLOT, block, bulb, hose, rail, slings } from "./workshop-parts.js";

const PIECES = { 1: [["legs", "armL", "armR", "head"]], 2: [["legs"], ["armL", "armR", "head"]], 3: [["legs"], ["armL", "armR"], ["head"]], 4: [["legs"], ["armL"], ["armR"], ["head"]] };
const ALIKE = ["bdpqg", "mnuhr", "iljt", "coea", "vwy", "sz", "ck"], EASY = [..."satpinmdgockeurhbflvwz"], WITH = { hop: "boing", jump: "boing", nap: "snore", dig: "shovel", zip: "whoosh", spin: "whoosh", clap: "clap", rock: "guitar", stop: "skid", run: "steps", tip: "creak", kick: "whoosh" };

export default async function spell(w) {
  const { app, front, robot, body, hands, goal } = w, { stage, sound, keep } = app, S = stage.paint.solid, own = keep.own(w.id), had = [...(own.spelt || [])], late = had.length > 2, yaw = front.rotation.y, solid = (part) => { const m = new Mesh(part.build(), S); m.castShadow = m.receiveShadow = true; return m; };
  let busy = true, laid = [], placed = null, now = null, task = null, show = w.first("spell"), his = false, said = false, lead = null, among = [];
  const tray = new Carry(app, { up: front, toward: new Vector3(0, 0.2, 4.2), off: () => busy, sound: "wood", pick: (it) => { his = true; sound.letter(it.name); }, tap: (it) => { const s = tray.slots.find((x) => !x.item && !x.off); if (s) tray.lay(it, s); }, drop: (it, s) => { if (s) { laid.push([it, s]); placed?.(); } } });
  // Upright: truck, frames and letters one below the other on the floor. A phone held sideways: frames and letters beside him.
  const size = (n) => (w.side() ? Math.min(1.45, 6 / (n * SLOT)) : Math.min(1, 4.1 / (n * SLOT)));
  const slotAt = (i, n) => { const k = size(n); return w.side() ? [2.5 + ((n * SLOT) / 2 + (i - (n - 1) / 2) * SLOT) * k, 1.95 + 0.2 * k, 0.9 + 0.1 * k] : [(i - (n - 1) / 2) * SLOT * k, 0.2 * k, 4.15 + 0.1 * k]; };
  const homeAt = (i, n) => { if (w.side()) { const k = Math.min(1.4, 6.2 / (n * 1.06)); return { at: [2.5 + (0.53 + i * 1.06) * k, 0, 2.3], k }; } const k = Math.min(1.08, 4.3 / (n * 1.05)); return { at: [(i - (n - 1) / 2) * 1.05 * k, 0, 6.2], k }; };
  w.view = () => (w.side() ? { see: [[-1.9, 0, -1, 1.9, w.high(5.5), 1.2], [-3.05, 4.3, 0, -1.65, 5.75, 0.3], [2.3, 0, 0.2, 8.8, 3.95, 2.9]], pitch: 0.16 } : { see: [[-w.broad, 0, -1, w.broad, w.high(5.4), 1.2], [0.95, 4.8, 0, 2.05, 5.9, 0.2], [-2.18, 0, 3.7, 2.18, 1.3, 6.85]], pitch: 0.35 });
  const stop = w.run((dt) => {
    if (now) { const n = now.units.length, k = size(n), m = now.rail; m.position.set(w.side() ? 2.5 + ((n * SLOT) / 2) * k : 0, (w.side() ? 1.95 : 0) + now.rise.step(dt), w.side() ? 0.9 : 4.15); m.scale.setScalar(k); now.cable.visible = !(now.ropes.visible = w.side()); tray.slots.forEach((s, i) => { s.at.set(...slotAt(i, n)); s.at.y += now.rise.x; if (s.item) { s.item.home.copy(s.at); if (s.item.fixed) tray.send(s.item, s.at); } }); tray.toward.copy(tray.slots[Math.floor(n / 2)].at); }
    for (const it of tray.items) { if (it.gone) continue; if (!it.fixed) { const h = homeAt(it.i, it.n); it.home.set(...h.at); it.k = h.k; } it.scale = mix(it.scale, it.slot ? size(now.units.length) : it.k, Math.min(1, dt * 9)); it.high = B / 2; }
    tray.step(dt);
  });
  const again = (slow) => { body.squat.kick(1.5); robot.whole < 0.02 && hands.b.lean[0].kick(0.8); return sound.say(now.word, { slow }); }, empty = () => tray.slots.find((x) => !x.item && !x.off), wanted = () => { const e = empty(); return e && tray.items.find((x) => !x.fixed && !x.gone && !x.slot && x.name === e.want); };
  // The letters that lie there, and which one comes next. due: said at once, not only when he is quiet.
  const task_ = (due) => {
    among = tray.items.filter((x) => !x.fixed && !x.gone && !x.slot); const right = among.indexOf(wanted()); if (right < 0) return;
    lead = app.guide.find({ key: "letters", due, right, off: () => busy || laid.length > 0, say: () => again(lead.missed > 0 || lead.n > 0), gave: () => { task.give(); if (sound.has(among[right].name)) sound.letter(among[right].name); },
      among: among.map((x) => ({ at: () => x.mesh.localToWorld(new Vector3(0, B / 2, 0.3)), hop: () => tray.hop(x, 2.4), say: sound.has(x.name) && (() => sound.letter(x.name)) })) });
  };
  w.tapped = () => again(); // A tap on him says the word again.
  const corner = (x, y) => stage.spot(now.rail.localToWorld(new Vector3(x, y, 0.2))), frames = app.touch.add({ at: () => now?.rail.localToWorld(new Vector3(0, 0.55, 0.2)), off: () => busy || !now, box: () => { const h = (now.units.length * SLOT) / 2 + 0.1, a = corner(-h, 0), b = corner(h, 1.2); return [Math.abs(b[0] - a[0]) / 2, Math.abs(b[1] - a[1]) / 2]; }, down: () => { sound.play("tap", { gain: 0.4 }); again(); } });

  w.tray = tray; w.busy = () => busy;
  try {
    while (goal.n < 3) {
      const rules = show ? { ...keep.rules("spell"), size: 3, pairs: false, gaps: 1, extra: 1 } : keep.rules("spell"), known = await sound.knows(pool(ACTS, rules)), words = known.length > 2 ? known : await sound.knows([...ACTS[3], ...ACTS[4]]), word = show && words.includes("hop") ? "hop" : ask({ ...rules, of: 1 }, { only: words, skip: had, keep, skill: "spell" }).right, units = sounds(word), need = Math.min(rules.gaps, units.length), open = need === 1 ? [late ? [0, units.length - 1, 1][goal.n % 3] : 0] : units.map((_, i) => i).slice(0, need); // Which letters are missing.
      had.push(word); had.splice(0, had.length - 5); keep.put(w.id, "spelt", [...had]); task = new Task(app, { game: "workshop", skill: "spell", item: word, most: need > 1 ? 3 : 2 }); // A word of several letters: the first slip is not written down.
      const first = show && sound.say("Watch me!"); hands.face(yaw - 0.77);
      if (robot.whole > 0) { hands.go(0); while (robot.whole > 0) await w.wait(0.1); sound.play("horn", { gain: 0.5 }); }
      if (first) await w.race(first); // Heard to the end, also where he is a truck already.
      // The frames rise out of the floor; what is given stands in them already.
      const lamps = [], bar = solid(rail(units.length)), ropes = new Mesh(slings((units.length * SLOT) / 2).build(), S), line = [[0, 0.07, 3.75], [0.05, 0.07, 3.4], [-0.2, 0.07, 3.05], [-0.55, 0.07, 2.8], [-0.8, 0.07, 2.4], [-0.75, 0.07, 1.9], [-0.5, 0.07, 1.3]], cable = solid(hose(line)), ball = solid(bulb());
      bar.add(ropes); now = w.now = { word, units, rail: bar, cable, ropes, rise: new Spring(-2.6, 1.6, 0.6) }; now.rise.to = 0; front.add(bar, cable, ball); ball.visible = false; cable.scale.set(1, 1, 0.01); w.play(0.5, (t) => (cable.scale.z = Math.max(0.01, ease.out(t))));
      const other = (x) => (open.some((i) => REAL.has(units.map((u, k) => (k === i ? x : u)).join(""))) ? 1 : 0), extra = [...EASY].filter((x) => !word.includes(x) && !ALIKE.some((g) => g.includes(x) && [...word].some((c) => g.includes(c)))).sort(() => Math.random() - 0.5).sort((a, b) => other(a) - other(b)).slice(0, rules.extra), loose = [...open.map((i) => units[i]), ...extra].map((x) => [x, Math.random()]).sort((a, b) => a[1] - b[1]).map((x) => x[0]);
      units.forEach((u, i) => { const s = tray.slot({ name: "frame", want: u, i, at: slotAt(i, units.length), wide: 0.5 }); if (!open.includes(i)) { const it = tray.add({ name: u, mesh: solid(block(u, COLORS[(i + 2) % COLORS.length])), home: slotAt(i, units.length), high: B / 2 }); it.fixed = true; it.k = size(units.length); s.item = it; it.slot = s; s.off = true; } });
      // What is said fits what he sees: said for the first word, and again as soon as it changes.
      const told = (show || !said) && sound.say("Listen, then build the word!"); said = true; await w.wait(0.7); if (!show) { if (told) await w.race(told); again(); } await w.wait(0.5);
      laid = []; // From the moment a letter can be seen, it can be put.
      loose.forEach((u, i) => { const h = homeAt(i, loose.length), it = tray.add({ name: u, mesh: solid(block(u, COLORS[i % COLORS.length])), home: h.at, high: B / 2, scale: h.k }); Object.assign(it, { i, n: loose.length, k: h.k }); it.y.x = 6 + i; it.y.v = -4; it.land = true; });
      let done = 0; busy = false; await w.wait(0.7); if (!his || !show) { const now = w.mine; w.yours(); if (now) await w.wait(0.7); } if (!show && !done) task_(!app.guide.shown.has("letters"));
      if (show) (async () => { await w.race(told); if (!his) again(); await w.wait(1.5); if (his || busy) return; const s = tray.slots.find((x) => !x.item), it = tray.items.find((x) => !x.fixed && x.name === s.want); tray.lay(it, s); for (const p of [it.x, it.y, it.z]) p.stiff = 1.7; })().catch(() => {});
      const pieces = PIECES[Math.min(4, need)];
      const lamp = (i) => { const m = solid(bulb()); m.position.set((i - (units.length - 1) / 2) * SLOT, 0.31 + B, -0.36); m.castShadow = false; bar.add(m); lamps.push(m); };
      units.forEach((_, i) => { if (!open.includes(i)) lamp(i); });
      while (done < need) {
        if (!laid.length) await w.race(new Promise((yes) => (placed = yes))); // Two hands can lay two letters at once: one after the other.
        const [it, s] = laid.shift(); if (it.slot !== s) continue;
        if (it.name === s.want) {
          it.fixed = true; s.off = true; const step = done++; lamp(s.i); sound.play("fit"); stage.jolt(0.25); w.bits.spark(front.localToWorld(s.at.clone().add(new Vector3(0, 0.9, 0.3))), 8);
          // The current runs to him, and a piece of him opens.
          (async () => { sound.play("pulse"); ball.visible = !w.side(); if (!w.side()) await w.play(0.4, (t) => { const k = t * (line.length - 1), i = Math.min(line.length - 2, Math.floor(k)); ball.position.set(...line[i].map((v, e) => mix(v, line[i + 1][e], k - i))); ball.position.y += 0.1; }, (t) => t); ball.visible = false; const list = pieces[step - Math.max(0, need - 4)]; if (step === 0) hands.face(yaw - 0.2); if (list) hands.go(1, list); else body.squat.kick(2); })().catch(() => {});
          if (done < need) task_(false); else lead?.done();
        } else {
          task.miss(); sound.play("rattle", { gain: 0.35 }); it.rz.kick(9); now.rise.kick(-0.8); const left = hands.p.legs && Object.keys(robot.t).find((n) => robot.t[n] === 0); if (left) hands.peek(left);
          await w.wait(0.34); sound.play("boing", { gain: 0.45, rate: 1.2 }); tray.home(it); tray.hop(it, 5); await w.wait(0.45); if (laid.length) continue; if (!lead) task_(false); lead?.wrong(among.indexOf(it));
        }
      }
      busy = true; const third = show && !his ? true : task.hit() && task.misses < 2; if (third && (his || !show)) goal.won(); // Two that did not fit: no part of the star.
      while (robot.whole < 1) await w.wait(0.05);
      await w.wait(0.35); await w.race(sound.say(word)); if (WITH[word]) sound.play(WITH[word]);
      if (word === "dig") for (const s of [0.4, 1.06, 1.72]) w.play(s, null).then(() => w.bits.puff(front.localToWorld(new Vector3(0.3, 0.2, 1.7)), 7, { color: "#b98a56", up: 2.2 })).catch(() => {});
      await w.race(body.act(word));
      if (third) await w.third(bar.localToWorld(new Vector3(0, 1.4, 0)), show && !his); else goal.swing.kick(0.4); if (show) { show = false; w.learnt("spell"); }
      // Letters and frames go, the next word comes.
      now.rise.to = -3.4; for (const it of tray.items) if (!it.fixed) { it.gone = true; const m = it.mesh, k = m.scale.x; w.play(0.25, (t) => m.scale.setScalar(k * (1 - t) + 0.001)).then(() => m.removeFromParent()).catch(() => {}); }
      await w.wait(0.55); for (const it of [...tray.items]) { tray.drop(it); it.mesh.geometry.dispose(); } tray.items = []; tray.slots = []; for (const m of [bar, cable, ball]) { m.removeFromParent(); m.traverse((o) => o.geometry?.dispose()); } now = null;
    }
  } finally { lead?.done(); stop(); frames(); tray.close(); if (now) for (const m of [now.rail, now.cable]) m.removeFromParent(); }
}
