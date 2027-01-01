/* The marble run: a matching game for the first sound. A glass ball rolls down with a thing in it (a goat); he pulls it into the pipe with the letter the word begins with,
   and it takes the long way through the machine into the glass basket. A pipe with another letter burps the ball back and shows what begins with its letter.
   What he is asked, and when, is the guide's work (engine/guide.js): until the letter has a recording he hears "which one starts like" and the word, after that the sound itself.
   The first ball has two pipes. If he waits, the hand carries the ball to the matching sound.
   Three balls make a star; each star lowers one more piece into the machine, sends all its balls round again and brings another hour of the day.
   Sounds used: ding, knock, boing, slurp, pop, puff, plop, clink, rattle, chain, ratchet, clack, pling, bell, creak, clunk, whoosh, sparkle, flutter, ting, whirr, roll, peep, toot, tada. */
import { Box3, Group, Mesh, Vector3 } from "../engine/three.js";
import { Bits } from "../engine/bits.js";
import { Carry } from "../engine/carry.js";
import { Goal } from "../engine/goal.js";
import { clamp, ease, mix } from "../engine/move.js";
import { Pip } from "../engine/pip.js";
import { Part, can, ring } from "../engine/shape.js";
import { C } from "../engine/colors.js";
import { Task } from "../engine/task.js";
import { make } from "../engine/thing.js";
import { begins } from "../engine/words.js";
import { thing as model } from "../things/index.js";
import { ask, poolOf } from "./marbles-rules.js";
import { CUP, PIECES, PZ, R, RR, layout, machine, building, marbles, pipe, route } from "./marbles-run.js";
import { early, garden } from "./marbles-world.js";

const V = (...a) => new Vector3(...a), SMALL = RR / R, IN = 0.55, MOUTH = 2.8;
const HELD = [[-0.5, 0], [0.5, 0], [0, 0.2], [-0.62, 0.3], [0.62, 0.3]], IN_BASKET = 0.62; // Where the balls lie in the basket, down inside its rim, and how big.

// Where a thing's own best side is not the one it is known by in a ball: from which side, how far from above, and how much it leans (a top that spins).
const KNOWN = { sub: [88, 8], top: [20, -9, 0.32], lid: [30, 30], jet: [80, 16] };

export default {
  id: "marbles", skills: ["sound"],
  // The garden is made, and the things of the letters he is at are fetched, while he is still at home.
  ahead: (how, { keep }) => Promise.all([early(), ...poolOf(keep.rules("sound")).flatMap(begins).map(model)]).catch(() => {}),
  async open(app) {
    const { stage, touch, sound, keep, film } = app, S = stage.paint.solid, own = keep.own("gus");
    const lying = () => stage.wide > stage.high * 1.1, sing = (name, how) => sound.play(name, how), bits = new Bits(stage);
    let n = own.marbles || 0;
    const world = await garden(stage, bits, sing, n), root = world.group;
    stage.show(world); world.hour(n, true);
    const balls = marbles(stage), rides = [], basket = [], pipes = [], off = [], things = new Set(), w = {};
    let over = false, busy = true, phase = "come", cur = null, q = null, tray = null, choose = null, focus = null, lead = null, talkAfter = 0, nudge = 0, pending = 0, chain = Promise.resolve(), goal = null, stroked = null, whole = true, lift = 0, dropped = 0, talk = null, size = "";
    let show = !keep.data.seen["gus:marbles"];
    // Nothing is said over something else: whoever speaks next waits for the last word to end (never more than a few seconds, should the sound not answer).
    const say = (x) => { const p = sound.say(x), mine = (talk = Promise.race([p, film.wait(Array.isArray(x) ? 4 : 2.5)]).then(() => { if (talk === mine) talk = null; })); return p; };
    const free = async () => { while (talk) await on(talk); };
    // What waited when he left never goes on.
    const on = async (p) => { const v = await p; if (over) throw Object.assign(new Error("gone"), { left: true }); return v; };
    const wait = (s) => on(film.wait(s)), play = (s, f, c) => on(film.play(s, f, c)), quiet = (e) => { if (!e.left) throw e; };
    const near = (p, r) => { const a = stage.spot(p), b = stage.spot(p.clone().addScaledVector(stage.camera.up, r)); return Math.hypot(a[0] - b[0], a[1] - b[1]); };

    // ---------- the machine, the pipes, Pip and the star ----------
    let L = layout(lying(), n), mach = null, touches = [];
    /* A wheel turns with his finger round its middle and rolls out; a tap on it does what it always did. */
    const wheel = (t) => {
      let angle = null;
      const turn = (p) => {
        if (angle !== null && Math.hypot(p.x - p.from[0], p.y - p.from[1]) < 9) return; // A small slip is still a tap.
        const [x, y] = stage.spot(t.at()), a = Math.hypot(p.x - x, p.y - y) < 8 ? null : Math.atan2(y - p.y, p.x - x);
        if (a !== null && angle !== null) t.turn(Math.atan2(Math.sin(a - angle), Math.cos(a - angle)));
        angle = a;
      };
      return { down: (p) => { angle = null; turn(p); t.tap(); if (t.say) app.answer?.call(t.say); }, move: turn, up: () => t.free() };
    };
    const build = (fresh, made = machine(stage, root, L, fresh, sing, bits)) => {
      mach?.close(); touches.forEach((f) => f());
      mach = w.mach = made; root.add(made.group);
      touches = [...mach.toys(), ...world.toys()].map((t) => { const it = { at: t.at, reach: () => near(t.at(), t.r), bar: t.bar, ring: t.tap, angle: t.angle, ...(t.turn ? wheel(t) : { down: () => { stroked = it; t.tap(); }, move: (p) => stroke(p) }) }; touch.add(it); return () => touch.drop(it); });
    };
    const stroke = (p) => { let best = null, d = 10; for (const t of touch.things) if (t.bar) { const s = stage.spot(t.at()), k = Math.hypot(s[0] - p.x, s[1] - p.y) - t.reach(); if (k < d) { d = k; best = t; } } if (best && best !== stroked) best.ring(); stroked = best; };
    const gap = (k) => (L.wide ? (k === 3 ? 2.5 : 2) : k === 3 ? 1.95 : 1.56), pipeX = (i, k = pipes.length) => (i - (k - 1) / 2) * gap(k), mouth = () => MOUTH + lift, slotAt = (i) => [pipeX(i), mouth(), PZ + 0.15];
    function setPipes(letters) {
      while (pipes.length < letters.length) {
        const p = pipe(stage, root), i = pipes.length; pipes.push(p); p.flip.x = 0.05;
        // The whole tower counts, letter and funnel, as wide as it is drawn.
        const box = () => { const x = p.group.position.x, a = stage.spot(V(x, lift + 1.2, PZ + 0.4)), b = stage.spot(V(x, lift + 3.6, PZ + 0.4)), unit = stage.spot(V(x + 1, lift + 1.2, PZ + 0.4))[0] - a[0]; return [Math.min(gap(pipes.length) / 2, 0.82) * unit, Math.abs(b[1] - a[1]) / 2]; };
        const press = () => {
          p.swing.kick(1.6); p.gulp.kick(1.2);
          if (busy || !cur || !tray || focus?.ride) return void sing("knock", { gain: 0.5 }); // While he still watches the last ball he cannot see the new one: this touch brings him back to it.
          const slot = tray.slots[i]; sing("boing", { gain: 0.45, rate: 1.2 }); tray.lay(cur.it, slot); cur.it.y.kick(8); };
        Object.assign(p, { box, press, mid: () => V(p.group.position.x, lift + 2.4, PZ + 0.4) });
        p.off = touch.add({ at: p.mid, box, shape: () => p.group, down: press }); // Where the tower is drawn it answers; where he sees a toy beside it, the toy.
      }
      while (pipes.length > letters.length) { const p = pipes.pop(); p.off(); p.close(); }
      pipes.forEach((p, i) => { p.group.position.set(pipeX(i), 0, PZ); p.write(letters[i]); p.light(false); });
      seat();
    }
    // A ledge for Pip beside the pipes.
    const ledge = new Mesh(new Part("Table").add(can(0.6, 0.18, 0.07), C.cream, [0, -0.1, 0]).add(ring(0.62, 0.5, 0.08, 0.03), C.orange, [0, -0.2, 0]).add(can(0.11, 5.4, 0.03), C.navy, [0, -2.9, 0]).build(), S);
    ledge.castShadow = true; root.add(ledge);
    const pip = new Pip(app, { up: root, at: [0, 0, 0], yaw: 0.2, size: 1.15 });
    if (own.stars.includes("marbles")) pip.star();
    const layPip = () => { const [x, y, z] = L.wide ? [-4.75, 1.15, 0.2] : [-2.3, 3.75 + lift, -0.9]; pip.group.position.set(x, y, z); ledge.position.set(x, y, z); };
    const layStar = () => { if (!goal) return; const [x, y, z, k] = L.wide ? [5.62, 4.05, 0.3, 1.02] : [2.4, 4.4 + lift, 0.3, 1]; goal.group.position.x = x; goal.at0 = y; goal.group.position.z = z; goal.group.scale.setScalar(k); };
    const hang = () => { goal = w.goal = new Goal(app, { up: root, at: [0, 0, 0], bits, of: ["gus", "marbles"] }); layStar(); };
    off.push(touch.add({ at: () => goal?.where(), reach: () => near(goal.where(), 0.6), down: () => { goal.swing.kick(0.7); sing("ting", { gain: 0.5 }); } }));

    // ---------- the camera ----------
    const rest = () => {
      const hw = pipeX(pipes.length - 1) + 0.8, front = [[-0.9, -0.17, 2.5, 0.9, 1.55, 3.9], [-hw, 0.9 + lift, 0.9, hw, 3.45 + lift, 1.4]];
      return stage.fit(L.wide ? [...front, [-6.3, 2.6, -2.2, 6.35, L.top + 0.2, -1.7], [4, 0.2, -0.6, 6.4, 2, 0.4]] : [...front, [-3.3, 3.3, -2.2, 3.3, L.top + 0.6, -1.7]], { pitch: 0.22 });
    };
    /* Where the ball waits for him, seen as the camera stands at rest: low in the middle, 128 points across or more (108 on the smallest phone), so that he can name what is in it.
       The pipes stand as much higher as it takes for every letter to be whole above it. */
    const probe = stage.camera.clone(), waits = V(...CUP);
    let big = 1;
    function seat() {
      if (!pipes.length) return;
      const { wide, high, room: r } = stage, need = Math.min(wide, high) < 360 ? 108 : 128;
      lift = 0;
      for (let k = 0; k < 4; k++) {
        const v = rest(), t = Math.tan((probe.fov * Math.PI) / 360), w0 = Math.max(60, wide - r.left - r.right), h0 = Math.max(60, high - r.top - r.bottom);
        const far = Math.max(v.h / (2 * t * (h0 / high)), v.w / (2 * t * (wide / high) * (w0 / wide))), focal = high / (2 * t);
        probe.aspect = wide / high; probe.position.set(v.at[0], v.at[1] + Math.sin(v.pitch) * far, v.at[2] + Math.cos(v.pitch) * far); probe.lookAt(...v.at);
        probe.setViewOffset(wide, high, (r.right - r.left) / 2, (r.bottom - r.top) / 2, wide, high); probe.updateMatrixWorld();
        const ahead = probe.getWorldDirection(V()), px = (p) => (1 - p.clone().project(probe).y) * (high / 2), across = (p, rad) => (2 * rad * focal) / p.clone().sub(probe.position).dot(ahead);
        waits.set(...CUP); big = 1;
        if (across(V(CUP[0], R, CUP[2]), R) < need) {
          const dir = V((r.left - r.right) / wide, 1 - (2 * (high - r.bottom - 31 - need / 2)) / high, 0.5).unproject(probe).sub(probe.position).normalize(), a = (need / 2 / focal) * dir.dot(ahead), s = probe.position.y / (a - dir.y);
          waits.copy(probe.position).addScaledVector(dir, s).setY(0); big = (a * s) / R;
        }
        const mid = V(waits.x, R * big, waits.z), over = px(V(0, lift + 1.1, PZ + 0.44)) - (px(mid) - across(mid, R * big) / 2 - 5);
        if (over <= 0.5) break;
        lift += over / (px(V(0, lift + 1.1, PZ + 0.44)) - px(V(0, lift + 2.1, PZ + 0.44)));
      }
      for (const p of pipes) p.raise(lift);
      layPip(); layStar(); // Upright they stand above the funnels.
      world.cup.position.copy(waits); world.cup.scale.setScalar(big);
      if (tray) {
        tray.toward.set(0, mouth(), PZ);
        // Carried up past the foot of the letters, it is meant for that pipe.
        tray.slots.forEach((s, i) => { s.at.set(...slotAt(i)); s.low = mouth() - 0.7 - R * (big - 1); });
        const { it } = cur; it.home.copy(waits); if (!it.held && !it.slot) tray.home(it);
      }
    }
    function camera(dt) {
      if (focus && (touch.last !== focus.from || (focus.until !== undefined && stage.time > focus.until))) focus = null;
      if (!focus || stage.calm) return stage.look(rest());
      if (!focus.ride) return stage.look({ at: [focus.at.x, focus.at.y + 0.2, focus.at.z], w: 5.4, h: 5.4, yaw: 0, pitch: 0.14 });
      // Close to the ball, and a little ahead of it, so that he sees where it goes next; never up into the empty sky. (.35 s is how far the camera lags.)
      const { route: way, t } = focus.ride, p = way.at(t + 0.35), next = way.at(t + 1), [ax, ay, wide, high] = L.wide ? [1, 0.6, 4.4, 3.2] : [0.5, 0.8, 3.3, 3.6];
      stage.look({ at: [p.x + clamp(next.x - p.x, -ax, ax), Math.min(p.y + clamp(next.y - p.y, -ay, ay), L.top - 0.7), p.z], w: wide, h: high, yaw: 0, pitch: 0.2 });
      // Round a bend the camera lags behind: it is pushed along, so that the ball is never cut off.
      const ball = focus.ride.b.m.body.getWorldPosition(V()), [sx, sy] = stage.spot(ball), unit = Math.abs(stage.spot(ball.clone().setX(ball.x + 1))[0] - sx), edge = 0.54 * unit;
      stage.eye.x.x += (sx - clamp(sx, edge, stage.wide - edge)) / unit;
      stage.eye.y.x -= (sy - clamp(sy, edge, stage.high - edge)) / unit;
    }

    // ---------- things and balls ----------
    /* The thing of a word, turned so that it is known at once, small enough for the ball; its middle at 0. */
    async function toy(name) {
      const it = await make(name, S); if (over) { it.free(); throw Object.assign(new Error("gone"), { left: true }); }
      // Its best side to the front, and tipped towards him as far as it is best seen from above (the camera itself looks down by 13 degrees).
      const [yaw, tip, lean = 0] = KNOWN[name] || it.spec.view || [20, 14], g = new Group(), mesh = new Group(); it.group.rotation.y = (-yaw * Math.PI) / 180; g.add(it.group); g.rotation.set((clamp(tip - 13, -30, 24) * Math.PI) / 180, 0, lean); mesh.add(g); mesh.updateMatrixWorld(true);
      const b = new Box3().setFromObject(mesh, true), size = b.getSize(V()), mid = b.getCenter(V()), k = Math.min(1.22 / size.x, 1.22 / size.y, 1.5 / size.z);
      g.scale.setScalar(k); g.position.copy(mid).multiplyScalar(-k);
      const thing = { it, mesh, high: size.y * k }; things.add(thing); return thing;
    }
    const gone = (thing) => { if (!thing) return; things.delete(thing); thing.it.free(); thing.mesh.removeFromParent(); };
    const act = (thing) => { if (thing.it.spec.sound) sing(thing.it.spec.sound, { gain: 0.4 }); film.play(thing.it.spec.long || 2, (t) => thing.it.spec.act?.(thing.it.parts, t), (t) => t); };
    const remove = (b) => { gone(b.thing); b.m.group.removeFromParent(); };

    // ---------- the ride ----------
    function ride(b, x, { third = false, finale = false } = {}) {
      const r = { b, x, third, finale, t: 0, i: 0, route: route(L, x, lift), last: null }; rides.push(r); b.m.inner.visible = true;
      return r;
    }
    const spotIn = (k) => V(L.basket.x + HELD[k][0], L.basket.y + 0.1 + HELD[k][1], L.basket.z + [0, 0, 0.24, -0.4, -0.4][k]);
    async function land(r) {
      const g = r.b.m.group, from = g.position.clone(); mach.parts.basket.hit();
      if (!r.finale) {
        if (basket.length >= HELD.length) remove(basket.shift());
        basket.push(r.b);
        const k = basket.length - 1, k0 = g.scale.x;
        await play(0.45, (t) => { if (basket[k] !== r.b) return; const to = spotIn(k); g.position.lerpVectors(from, to, ease.out(t)); g.position.y = mix(from.y, to.y, ease.drop(t)); g.scale.setScalar(mix(k0, IN_BASKET, t)); r.b.m.face(); }, (t) => t);
        sing("plop", { gain: 0.5 }); bits.spark(g.position.clone().setY(g.position.y + 0.5), 8);
        r.b.still = true;
        if (r.third) chain = chain.then(reward).catch(quiet);
      } else { sing("pop", { gain: 0.4 }); bits.spark(from.clone().setY(from.y + 0.3), 14); await play(0.3, (t) => g.scale.setScalar(SMALL * (1 - t) + 0.001)); remove(r.b); }
    }
    function moveRides(dt) {
      for (const r of [...rides]) {
        r.t += dt;
        const p = r.route.at(r.t), g = r.b.m.group, k = mix(IN, SMALL, clamp(r.t * 3));
        if (r.last && Math.hypot(p.x - r.last.x, p.z - r.last.z) > 0.002) r.b.m.roll(p.x - r.last.x, p.z - r.last.z);
        r.last = (r.last || V()).copy(p);
        g.scale.setScalar(k); g.position.set(p.x, p.y - R * k, p.z); g.rotation.set(0, 0, 0); r.b.m.face();
        mach.carry(p);
        while (r.i < r.route.marks.length && r.route.marks[r.i].t <= r.t) mach.fire(r.route.marks[r.i++]);
        if (r.t >= r.route.total) { rides.splice(rides.indexOf(r), 1); if (focus?.ride === r) focus.until = stage.time + 0.6; land(r).catch(quiet); }
      }
    }

    // ---------- the star, and the new piece ----------
    async function reward() {
      pending = Math.max(0, pending - 1);
      const last = basket.at(-1);
      if (goal && goal.n < 3) await on(goal.add(last ? last.m.body.getWorldPosition(V()) : V(0, 4, 0)));
      if (goal?.n >= 3) await star();
    }
    async function star() {
      focus = null; talkAfter = stage.time + 4; await free(); say("A star!"); pip.look(() => goal?.where() || null);
      await wait(0.5); keep.star("gus", "marbles"); n++; keep.put("gus", "marbles", n);
      const g = goal; await on(g.give(() => pip.where())); pip.look(watch); pip.star(); sing("tada"); bits.paper(V(0, 4.5, 0.8), 40); pip.cheer().catch(quiet); g.leave();
      film.wait(0.8).then(() => g.close()); goal = w.goal = null;
      const held = basket.splice(0), grown = grow();
      // All balls of this star go through the whole machine once more, one after the other.
      for (const [i, b] of held.entries()) (async () => {
        b.still = false; await wait(i * 0.8);
        const m = b.m.group, from = m.position.clone(), x = pipeX(i % pipes.length);
        sing("boing", { gain: 0.4, rate: 1 + i * 0.15 });
        await play(0.5, (t) => { m.position.set(mix(from.x, x, t), mix(from.y, mouth(), t) + Math.sin(Math.PI * t) * 1.2, mix(from.z, PZ, t)); m.scale.setScalar(mix(IN_BASKET, IN, t)); b.m.face(); }, (t) => t);
        pipes[i % pipes.length].gulp.kick(-3); ride(b, x, { finale: true });
      })().catch(quiet);
      await grown; await wait(0.6); world.hour(n); hang();
    }
    async function grow() {
      const name = PIECES[n - 1];
      // Built beside the stage, a little in every picture, and then changed for the old one.
      const mine = (L = layout(lying(), n)), steps = building(stage, new Group(), mine, name, sing, bits); let s;
      while (!(s = steps.next()).done) await wait(0.01);
      if (L === mine) build(name, s.value); else build(name); // The screen was turned meanwhile.
      if (!name) { // All pieces are there: the rails change their paint in a run of sparks.
        await free(); say("New colours!"); sing("sparkle");
        for (const [a, b, c, d] of L.rows) { for (let i = 0; i <= 5; i++) bits.spark(V(mix(a, c, i / 5), mix(b, d, i / 5) - 0.4, -1.6), 6, { color: L.coat }); await wait(0.25); }
        return;
      }
      const piece = mach.parts[name], g = piece.group, at = piece.at;
      const rope = new Mesh(new Part("Rope").add(can(0.035, 1, 0, 6), C.navy, [0, 0.5, 0]).build(), S); rope.position.copy(at); root.add(rope);
      whole = true; focus = { at: at.clone(), from: touch.last }; free().then(() => say("A new piece!")).catch(quiet); sing("chain", { gain: 0.45 });
      try {
        await play(1.6, (t) => { const y = 5 * (1 - ease.inOut(t)), x = Math.sin(t * 9) * 0.12 * (1 - t); g.position.set(x, y, 0); rope.position.set(at.x + x, at.y + y, at.z); rope.scale.y = 9; }, (t) => t);
        g.position.set(0, 0, 0); sing("clunk"); stage.jolt(1); bits.puff(at.clone(), 10, { wide: 2 }); bits.spark(at.clone(), 20);
        piece.hit?.(0);
        await play(0.4, (t) => { rope.position.y = at.y + t * 5; rope.scale.y = 9 * (1 - t) + 0.01; }, (t) => t);
      } finally { rope.removeFromParent(); rope.geometry.dispose(); }
      if (focus && !focus.ride) focus.until = stage.time + 0.5;
    }

    // ---------- one ball ----------
    async function arrive() {
      const thing = await toy(q.word), m = balls.make(root); m.inner.add(thing.mesh);
      const t = (tray = w.tray = new Carry(app, { up: root, toward: V(0, mouth(), PZ), off: () => busy, sound: "clink",
        pick: (it) => { nudge = -4; if (!talk && stage.time > talkAfter) say(it.name); act(thing); },
        // Only tapped: it says its word, hops towards the letters, and one funnel after the other opens wide: in there it goes.
        tap: (it) => { t.send(it, V(it.home.x, 0.8, it.home.z - 1)); film.wait(0.3).then(() => !over && !busy && !it.held && !it.slot && !it.gone && t.home(it)); pipes.forEach((p, i) => film.wait(0.2 + 0.28 * i).then(() => { if (over) return; p.open(); sing("pop", { gain: 0.25, rate: 1 + 0.12 * i }); })); },
        drop: (it, s) => { if (!s) return; if (busy) return t.home(it); busy = true; dropped = stage.time; it.size.to = 0.86; choose?.(s.i); } })); // Laid on a funnel it is small enough to sit down in the rim.
      pipes.forEach((_, i) => t.slot({ name: "pipe", i, at: slotAt(i), wide: pipes.length > 3 ? 0.3 : 0.5, low: mouth() - 0.7 - R * (big - 1) })); // The glass and the letter under it are one place.
      const it = t.add({ name: q.word, mesh: m.group, home: waits.toArray(), high: R });
      it.size.x = it.size.to = big; m.group.scale.setScalar(big);
      it.x.set(waits.x - 4.6); it.x.to = waits.x; it.x.stiff = 1.25; m.group.position.set(it.x.x, 0, waits.z);
      sing("roll", { gain: 0.4, rate: 1.2 });
      cur = w.cur = { m, thing, it, last: m.group.position.clone() };
      return cur;
    }
    const hop = () => { if (cur) { cur.it.y.kick(6); act(cur.thing); } };
    // The question: the thing in the ball and the sound it begins with. No recording of the sound yet: the sound is asked for by the word, which he can hear.
    const wanted = async () => { const now = q; await free(); if (q !== now || phase !== "ask") return; hop(); if (!sound.has(q.letter)) return say(["which one starts like", q.word]); await letterSound(q.letter); return say(q.word); };
    const letterSound = (l) => { const mine = (talk = Promise.race([sound.letter(l), film.wait(1.5)]).then(() => { if (talk === mine) talk = null; })); return on(mine); };

    async function peep(p, name) {
      const thing = await toy(name), g = new Group(); g.userData.name = name; g.add(thing.mesh); root.add(g);
      const x = p.group.position.x;
      const show = (k) => { g.position.set(x, mouth() + 0.2 + k * 0.85, PZ + 0.3); g.scale.setScalar(0.2 + 0.8 * clamp(k)); };
      sing("peep", { gain: 0.4 }); show(0);
      try { await play(0.25, (t) => show(ease.back(t)), (t) => t); act(thing); await free(); say(name); await wait(0.75); await play(0.2, (t) => show(1 - t)); } finally { gone(thing); g.removeFromParent(); }
    }

    async function nextBall() {
      const had = own.marblesHad || [];
      q = w.q = ask(keep.rules("sound"), { due: keep.due("sound"), had });
      // Even the first marble has a real choice. Keep the matching letter and one contrast.
      if (show) {
        const other = q.letters.find(l => l !== q.letter);
        q.letters = q.letters.filter(l => l === q.letter || l === other);
      }
      keep.put("gus", "marblesHad", [...had, q.letter, q.word].slice(-8));
      const first = !pipes.length;
      setPipes(q.letters);
      if (first) stage.look(rest(), true); // Fit the first real question without building a throwaway set of letters.
      const task = new Task(app, { game: "marbles", skill: "sound", item: q.letter });
      await arrive();
      return task;
    }
    async function question(task) {
      let chosen = new Promise((yes) => (choose = yes));
      busy = false; phase = "ask"; nudge = -1.5;
      const right = q.letters.indexOf(q.letter), off = () => busy || !!focus, hops = (p) => { p.swing.kick(2.2); sing("knock", { gain: 0.3 }); };
      // Each demonstration starts on the marble, even when several funnels are open.
      lead = app.guide.find({ key: "marbles", say: wanted, right, off, wait: show ? 4 : 7, gave: () => task.give(),
        among: pipes.map((p, i) => ({ at: () => cur.m.body.getWorldPosition(V()), to: () => V(...slotAt(i)), hop: () => hops(p) })) });
      for (;;) {
        const i = await on(chosen); task.pick(); const p = pipes[i], b = cur, it = b.it, right = q.letters[i] === q.letter;
        busy = true; phase = "judge";
        await wait(0.3);
        if (right) {
          lead.done();
          const third = task.hit(); if (third) pending++;
          p.light(true); p.swing.kick(1.8); sing("ding"); bits.spark(V(p.group.position.x, 2.5 + lift, PZ + 0.8), 14);
          await free(); await letterSound(q.letter); say(q.word); act(b.thing); await wait(0.3);
          sing("slurp", { gain: 0.6 }); p.gulp.kick(-4);
          const t = tray; t.items = []; tray = w.tray = null; it.gone = true;
          const g = b.m.group, from = g.position.clone(), was = g.scale.x;
          await play(0.22, (k) => { g.position.set(mix(from.x, p.group.position.x, k), mix(from.y, mouth() - R * IN, k), mix(from.z, PZ, k)); g.scale.setScalar(mix(was, IN, k)); b.m.face(); }, ease.in);
          t.close(); cur = w.cur = null;
          const r = ride(b, p.group.position.x, { third }); sing("whoosh", { gain: 0.35 }); bits.spark(V(p.group.position.x, mouth() + 0.5, PZ), 8);
          if (!stage.calm) focus = { ride: r, from: touch.last, until: whole ? undefined : dropped + 4.2 }; whole = false; // The whole way only the first time and with a new piece; else he is back with the next ball within five seconds, while this one still rolls and rings.
          film.wait(0.5).then(() => p.light(false));
          phase = "gone";
          if (show) { show = false; keep.once("gus:marbles"); }
          return;
        }
        task.miss();
        sing("slurp", { gain: 0.6 }); p.gulp.kick(-5);
        const g = b.m.group, y = g.position.y;
        it.size.to = 0.7; await play(0.22, (k) => (it.y.x = it.y.to = mix(y, mouth() - 0.6, k)));
        sing("pop", { gain: 0.6 }); sing("puff", { gain: 0.5 }); bits.puff(V(p.group.position.x, 3.5 + lift, PZ + 0.4), 9, { up: 1.8 }); p.gulp.kick(6);
        it.size.to = big; tray.home(it); it.y.kick(9); await wait(0.3);
        p.light(true); p.swing.kick(2.2); await free(); await letterSound(q.letters[i]); await peep(p, q.peeps[q.letters[i]]); p.light(false);
        busy = false; phase = "ask"; nudge = -1; lead.wrong(i); chosen = new Promise((yes) => (choose = yes));
      }
    }

    // ---------- touch anywhere ----------
    touch.rest = { down: (p) => { stroked = null; const d = stage.camera.getWorldDirection(V()); bits.spark(p.across(stage.camera.position.clone().addScaledVector(d, 16)), 9); sing(focus?.ride ? "bell" : "ding", { gain: 0.35, rate: 0.9 + Math.random() * 0.3 }); stroke(p); },
      move: (p) => { stroke(p); if (Math.hypot(p.x - p.from[0], p.y - p.from[1]) > 9) stage.sway.drag(p.dx, p.dy, stage); } }; // A pull at nothing turns the view, and it rings what it crosses.

    // ---------- every picture ----------
    const step = (dt) => {
      const now = `${stage.wide} ${stage.high} ${Object.values(stage.room)}`;
      if (size !== now) { // The screen is another: turned, or only its size.
        size = now; if (L.wide !== lying()) { L = layout(lying(), n); build(); layPip(); layStar(); pipes.forEach((p, i) => (p.group.position.x = pipeX(i))); }
        seat(); for (const r of rides) { const k = r.t / r.route.total; r.route = route(L, r.x, lift); r.t = k * r.route.total; r.i = r.route.marks.filter((m) => m.t <= r.t).length; r.last = null; }
      }
      mach.step(dt);
      moveRides(dt);
      camera(dt);
      if (cur && tray) {
        const { it, m, last } = cur;
        // Big while it waits; carried, it is as small as what goes into a funnel.
        if (!busy) it.size.to = it.held && it.moved > 14 ? Math.min(big, 1.05) : big;
        it.high = R * it.size.x;
        if (!busy && !it.held && (nudge += dt) > 2.4) { nudge = 0; it.y.kick(2.4); it.z.kick(-2.4); }
        tray.step(dt);
        m.roll(m.group.position.x - last.x, m.group.position.z - last.z); last.copy(m.group.position);
      }
      if (cur) cur.m.face();
      const shake = mach.parts.basket.shake.x;
      basket.forEach((b, k) => { if (b.still) { const at = spotIn(k); b.m.group.position.set(at.x + shake * 0.12, at.y + Math.abs(shake) * (0.04 + 0.03 * k), at.z); b.m.roll(shake * 0.02); } b.m.face(); });
      // The funnels turn a little to a ball that comes near.
      for (const p of pipes) { p.step(dt); let lean = 0; if (cur?.it.held) { const g = cur.m.group.position, dx = g.x - p.group.position.x, d = Math.hypot(dx, g.y - mouth()); lean = clamp(-dx * 0.3, -0.35, 0.35) * clamp(1.6 - d / 2); } p.head.rotation.z += (lean - p.head.rotation.z) * Math.min(1, dt * 8); }
    };

    build(); layPip(); hang();
    const watch = () => rides.at(-1)?.b.m.group.position.clone() || null;
    pip.look(watch);
    stage.steps.add(step);
    async function game(task) {
      if (goal.n >= 3) chain = chain.then(star).catch(quiet);
      for (;;) {
        await question(task);
        await wait(0.15);
        task = await nextBall();
      }
    }
    sound.ready("clink", "ding", "slurp", "pop", "puff", "plop", "chain", "clack", "pling", "bell", "boing", "knock", "roll", "peep");
    game(await nextBall()).catch(quiet);
    const all = world.plant();
    all.catch((error) => { if (!over) console.warn("Marbles garden could not open", error); });

    Object.assign(w, { toy, lift: () => lift, big: () => big, busy: () => busy, phase: () => phase, pipes, rides, basket, focus: () => focus, layout: () => L, pip, ball: () => cur });
    return {
      w, all,
      close() {
        over = true; stage.steps.delete(step); stage.steps.delete(world.step); off.forEach((f) => f()); touches.forEach((f) => f()); for (const p of pipes) { p.off(); p.close(); }
        if (pending) keep.put("gus", "part", { ...own.part, marbles: Math.min(3, (own.part?.marbles || 0) + pending) }); // A third that is still on its way is his already. Counted from what is written down: a star that is just being given is over.
        tray?.close(); for (const t of things) t.it.free(); mach.close(); goal?.close(); pip.close(); bits.close(); ledge.geometry.dispose(); balls.free(); touch.rest = null;
      },
    };
  },
};
