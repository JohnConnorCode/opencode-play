/* The cargo ship: he hears a word, stands one container for each sound on the ship with the harbour crane and pulls the horn. The word sails.
   What he spells waits at the top of the picture on its own stand; a tap on it says the word again. He never waits for the crane: it hurries when
   he is faster. After a miss the word is sounded out over the containers and the wrong one hops back. Should he go away, ship and word wait for him.

   Sounds it plays that are not in next/sounds yet:
   gull      one bright, friendly seagull cry, under a second.
   All others are there already (a soft knock stands for a letter until it is recorded). */
import { around } from "../engine/carry.js";
import { Color, Group, Vector3 } from "../engine/three.js";
import { Sky } from "../engine/sky.js";
import { Halo } from "../engine/fly.js";
import { Spring, clamp, ease, mix } from "../engine/move.js";
import { Bits } from "../engine/bits.js";
import { Goal } from "../engine/goal.js";
import { Pip } from "../engine/pip.js";
import { Task } from "../engine/task.js";
import * as R from "./spell-train-rules.js";
import * as S from "./ship-rules.js";
import * as W from "./ship-world.js";

const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z), { QUAY } = S, { CH, CW, CD, DECK, PIVOT, BEAM } = W;
const SAIL = 4.6, FOV = Math.tan((15 * Math.PI) / 180); // Seconds out to sea; the camera's half angle.

export default {
  id: "ship",
  skills: ["spell"],
  ahead: () => W.ahead(),
  async open(app) {
    const { stage, touch, sound, keep, film } = app, offs = [];
    W.paints(stage);
    let nth = keep.own("gus").harbour || 0, when = S.visit(nth).time;
    const day = W.TIMES[when], root = new Group(), bits = new Bits(stage), shapes = await W.land();
    const quay = W.mesh(shapes.quay), town = W.mesh(shapes.far), far = W.lighthouse(shapes.rock), crane2 = W.farCrane(), girderAt = new Group(), legsAt = new Group(), dockAt = new Group(), trolley = W.trolley(), horn = W.horn(), rim = W.glow(), gulls = W.gulls(3), whale = W.whale(), dolphins = W.dolphins(), clouds = W.clouds(), buoys = W.buoys(9), wavers = W.wavers(), ring = W.lifering(), starAt = new Group(), bigRing = W.pullRing(), lamps = W.glows(10);
    town.castShadow = false;
    starAt.userData.name = "Star";
    root.add(quay, town, far.group, crane2.mesh, girderAt, legsAt, dockAt, trolley.car, trolley.ropes, trolley.magnet, horn.root, rim, gulls.group, whale, dolphins.mesh, clouds.mesh, buoys.mesh, wavers.group, ring, starAt, bigRing, lamps.mesh);
    rim.visible = whale.visible = dolphins.mesh.visible = buoys.mesh.visible = wavers.group.visible = false;
    const sky = new Sky(stage, root, day, { from: -16, to: 8 });
    stage.show({ group: root, light: { ...day.light, shade: 9 }, round: { at: [0, 1], flat: 8, r: 17 }, sky });
    far.beam.visible = when === 2;

    let closed = false, phase = "come", round = null, task = null, ves = null, fleet = [], items = [], passenger = null, goal = null, guest = null, show = keep.once("ship:first"), touched = false, ppu = 60, seen = "", now = 0, breathe = 0, gleam = 0;
    // shows: which reward is running; since: when he pulled right; left: when she set out; hint, knocking: which help is running; due: the horn is to be pulled; feasting: the star is on its way.
    let shows = 0, since = Infinity, left = 0, hint = 0, knocking = 0, due = false, feasting = false, flush = null;
    // ringUp: the ring is down, since fullAt; pipping: Pip is on his way to pull it; missed: after a wrong pull, the places still empty glow; met: what waits on its stand has been named.
    let ringUp = false, fullAt = 0, pipping = null, walking = false, nowYou = false, missed = null, met = false, rings = [0, 0, 100];
    let lay = { upright: false, legs: 4, hx: 1, mx: 2, row: 3.6, clear: 2.2, arm: DECK + 2.6, high: 0, spot: [0, 0, 100, 100], star: [0, 0, 30] };
    const used = [], wait = (s) => film.wait(s), say = (slow) => round && sound.say(round.word, slow && { slow: true });
    const colour = (hex) => new Color(hex), { camQ, pin, people, free, leap, waiting, inside, perch, board } = W.holder(app, bits, () => ({ now, spot: lay.spot, seen }));
    let skyAt = 0;
    const pip = new Pip(app, { up: root, at: [3, QUAY, 3], yaw: -0.3, size: 0.85 });
    const air = sound.loop("waves", { gain: 0.18 }), motor = sound.loop("whirr", { gain: 0, rate: 0.8 });
    const newGoal = () => (goal = new Goal(app, { up: starAt, at: [0, 0, 0], bits, rod: 1.6, of: ["gus", "ship"] })); // A short rod: it swings and stays in the picture.
    newGoal();
    /* What he has on the ship, kept at every step: he may go away in the middle. */
    const save = () => keep.put("gus", "cargo", round && phase !== "show" && phase !== "leave" ? { nth, level: keep.level("spell"), round, misses: task.misses } : null);

    // ---------- the crane: a trolley on springs, the load a true pendulum under it ----------
    const cr = { x: new Spring(-2, 3.4, 1), z: new Spring(0, 3.4, 1), L: new Spring(0.55, 3.2, 0.8), a: 0, b: 0, wa: 0, wb: 0, px: -2, pz: 0, vx: 0, vz: 0, load: null, job: null };
    const queue = []; // Containers he has touched and that wait for the hook.
    const lift = new Spring(0, 1.7, 0.9); // The beam goes up out of the way.
    const down = () => V(-Math.sin(cr.a), -Math.cos(cr.a) * Math.cos(cr.b), -Math.cos(cr.a) * Math.sin(cr.b));
    const hung = () => down().multiplyScalar(Math.max(0.3, cr.L.x) + 0.1 + CH).add(V(cr.x.x, PIVOT + lift.x, cr.z.x)); // Where the foot of a container on the magnet is.
    const rope = (bottom) => clamp(PIVOT + lift.x - 0.1 - CH - bottom, 0.3, 12);
    const atRest = () => { cr.L.to = lay.high > 1 ? 0.5 : 0.5 + lay.high * 0.55; cr.x.to = -0.45; cr.z.to = 0; };
    const busy = (it) => (cr.job?.it === it && !cr.job.drag) || queue.some((q) => q.it === it);
    const attach = (it) => { cr.load = it; it.mode = "crane"; it.blend.copy(it.mesh.position).sub(hung()); sound.play("clack", { gain: 0.8 }); it.size.to = 1.03; };
    /* The crane is to take a container onto the ship (at) or back to its place (null). It is on its way at once, even if it has to wait its turn. */
    function request(it, at, slow = 1) {
      return new Promise((done) => {
        if (cr.load !== it) { it.mode = "queue"; it.from = it.mesh.position.clone(); it.asked = now; }
        queue.push({ it, at, slow, done });
      });
    }
    /* Whatever waits for the crane goes on by itself, as on a second hook: his finger needs this one. */
    function release() {
      const jobs = [cr.job, ...queue.splice(0)].filter((j) => j && !j.drag);
      if (cr.job && !cr.job.drag) cr.job = null;
      for (const j of jobs) { if (cr.load === j.it) cr.load = null; hop(j.it, j.at, true).then(j.done); }
    }
    function work(dt) {
      if (!cr.job && queue.length) { const j = (cr.job = queue.shift()); Object.assign(j, { t: 0, got: cr.load === j.it, x: cr.x.x, z: cr.z.x, L: cr.L.x, from: hung() }); }
      // Those still waiting float a little: they are coming.
      for (const q of queue) q.it.mesh.position.set(q.it.from.x, q.it.from.y + 0.3 * ease.out(clamp((now - q.it.asked) * 7)) + Math.sin(now * 9) * 0.04, q.it.from.z);
      const j = cr.job;
      if (!j || j.drag) return;
      const fast = (1 + 1.5 * queue.length) / j.slow; // The more wait, the quicker.
      if (!j.got) {
        j.t += (dt * fast) / 0.08;
        const k = ease.inOut(clamp(j.t)), p = j.it.mesh.position;
        cr.x.set(mix(j.x, p.x, k)); cr.z.set(mix(j.z, p.z, k)); cr.L.set(mix(j.L, rope(p.y), k));
        if (j.t >= 1) { attach(j.it); j.got = true; j.t = 0; j.from = hung(); }
        return;
      }
      j.t += (dt * fast) / 0.54;
      const t = clamp(j.t), to = seat(j.it, j.at), from = j.from, high = Math.max(from.y, to.y, lay.clear) + 0.15, k = ease.inOut(clamp((t - 0.1) / 0.72)), y = t < 0.3 ? mix(from.y, high, ease.inOut(t / 0.3)) : t < 0.66 ? high : mix(high, to.y, ease.inOut((t - 0.66) / 0.34)), calm = clamp((t - 0.7) / 0.3);
      cr.x.set(mix(from.x, to.x, k)); cr.z.set(mix(from.z, to.z, k)); cr.L.set(rope(y));
      cr.a *= 1 - calm; cr.b *= 1 - calm; cr.wa *= 1 - calm; cr.wb *= 1 - calm;
      if (j.t >= 1) { cr.job = null; land(j.it, j.at); j.done(); if (!queue.length) atRest(); }
    }
    function crane(dt) {
      work(dt);
      cr.x.step(dt); cr.z.step(dt); cr.L.step(dt); lift.step(dt);
      const L = Math.max(0.5, cr.L.x), vx = (cr.x.x - cr.px) / dt, vz = (cr.z.x - cr.pz) / dt, ax = clamp((vx - cr.vx) / dt, -20, 20), az = clamp((vz - cr.vz) / dt, -20, 20);
      Object.assign(cr, { px: cr.x.x, pz: cr.z.x, vx, vz });
      for (let i = 0, h = dt / 4; i < 4; i++) {
        cr.wa += ((ax / L) * Math.cos(cr.a) - (16 / L) * Math.sin(cr.a) - 2.4 * cr.wa) * h; cr.a = clamp(cr.a + cr.wa * h, -0.32, 0.32);
        cr.wb += ((az / L) * Math.cos(cr.b) - (16 / L) * Math.sin(cr.b) - 2.8 * cr.wb) * h; cr.b = clamp(cr.b + cr.wb * h, -0.26, 0.26);
      }
      const breeze = cr.load ? 0 : Math.sin(now * 1.3) * 0.025;
      girderAt.position.y = lift.x; legsAt.scale.y = (BEAM + lift.x) / BEAM;
      trolley.set(cr.x.x, lift.x, down().multiplyScalar(Math.max(0.3, cr.L.x)).add(V(cr.x.x, PIVOT + lift.x, cr.z.x)), cr.b, -cr.a + breeze);
      // Far above the picture there is nothing to draw.
      trolley.magnet.visible = trolley.ropes.visible = stage.spot(trolley.magnet.position)[1] > -90;
      trolley.car.visible = stage.spot(trolley.car.position)[1] > -90;
      motor.set({ gain: Math.min(0.22, Math.hypot(vx, vz) * 0.035), rate: 0.8 + Math.min(0.5, Math.hypot(vx, vz) * 0.05) });
      if (cr.load) { const it = cr.load; it.blend.multiplyScalar(Math.exp(-dt * 14)); it.mesh.position.copy(hung()).add(it.blend); it.mesh.rotation.set(cr.b, Math.sin(now * 1.7) * 0.07 + clamp(vx * 0.03, -0.15, 0.15), -cr.a); }
    }

    // ---------- containers ----------
    const frameAt = (ship, i, out = V()) => out.set(ship.spots[i].x, ship.spots[i].y, ship.spots[i].z).applyMatrix4(ship.group.matrixWorld);
    const seat = (it, at = it.at, out = V()) => (at ? frameAt(at.ves, at.i, out) : out.copy(it.home));
    function land(it, at, quiet) {
      if (cr.load === it) cr.load = null;
      it.at = at; it.mode = "seat"; it.size.to = 1; it.quiet = now + 0.3; // A second tap right away is the same tap.
      it.blend.copy(it.mesh.position).sub(seat(it));
      if (quiet) return;
      it.y.kick(1.8); // It touches, gives, and settles.
      if (at) { sound.play("thud", { gain: 0.9, rate: 0.8 }); sound.play("clank", { gain: 0.35, rate: 0.7 }); at.ves.dip.kick(-0.75); at.ves.rock.kick(at.ves.spots[at.i].x * -0.025); at.ves.shut[at.i] = 1; bits.spark(seat(it).add(V(0, 0.15, 0.45)), 5); stage.jolt(0.2); sound.letter(it.text); }
      else sound.play("wood-down", { gain: 0.7 });
    }
    /* A container that moves by itself: a hop in an arc. */
    async function hop(it, at, loud) {
      it.at = at; it.mode = "free";
      const from = it.mesh.position.clone(), turn = (it.turn = (it.turn || 0) + 1);
      await film.play(0.45, (t) => { if (it.turn !== turn || it.mode !== "free") return; it.mesh.position.lerpVectors(from, seat(it), t); it.mesh.position.y += Math.sin(Math.PI * t) * 1.1; it.mesh.rotation.set(0, 0, Math.sin(Math.PI * t) * 0.3); });
      if (it.turn === turn && it.mode === "free") land(it, at, !loud);
    }

    /* The finger's way lies on a slope from where the containers stand up to the deck, so that up on the screen is up and back. */
    const slope = V(), foot = V();
    function aim(p) {
      foot.set(0, 1.45, lay.row); slope.set(1, 0, 0).cross(V(0, 1.3, -lay.row)).normalize();
      const q = p.on(foot, slope);
      if (!q) return;
      const z = clamp(q.z, -0.4, lay.row + 0.9), x = clamp(q.x, -lay.legs + 0.7, lay.legs - 0.7), floor = z > 1.3 ? (dockAt.visible ? 2.25 : 1.65) : x < ves.a + 1.7 ? Math.max(3.1, lay.clear) : lay.clear + 0.05;
      cr.x.to = x; cr.z.to = z; cr.L.to = rope(Math.max(floor, q.y - CH / 2 + 0.2));
    }
    function target(finger) {
      // Where his finger is, or where the container is on its way to: whichever is nearer to a frame.
      const c = stage.spot(V(cr.x.to, PIVOT + lift.x - 0.1 - cr.L.to - CH / 2, cr.z.to)), f = [finger.x, finger.y];
      let best = null, near = Math.max(64, ppu * 1.1);
      const free = [];
      round.parts.forEach((_, i) => {
        const id = round.trays[i];
        if (id !== null && round.blocks[id].fixed) return;
        if (id === null) free.push(i);
        const t = stage.spot(frameAt(ves, i).add(V(0, CH / 2, 0))), d = Math.min(Math.hypot(f[0] - t[0], f[1] - t[1]), Math.hypot(c[0] - t[0], c[1] - t[1]));
        if (d < near) { near = d; best = i; }
      });
      // Let go anywhere over the ship: the nearest free frame along it.
      if (best === null && cr.z.to < 1.2) for (const i of free) if (best === null || Math.abs(ves.spots[i].x - cr.x.to) < Math.abs(ves.spots[best].x - cr.x.to)) best = i;
      return best;
    }
    function move(it, tray, byCrane) {
      const moved = R.put(round, it.data.id, tray);
      for (const m of moved) {
        const b = items[m.id], at = m.to === null ? null : { ves, i: m.to };
        if (at === null && b.at) b.at.ves.shut[b.at.i] = 0;
        if (b === it) byCrane(at); else hop(b, at);
      }
      save();
    }
    let held = null;
    const usable = () => phase === "play" || phase === "demo";
    const take = () => { touched = true; hint++; knocking++; flush?.(); glowOn(null); if (phase === "demo") { release(); phase = "play"; } };
    function item(data) {
      const mesh = W.container(data.text, W.BOXES[(data.id + nth * 2) % W.BOXES.length]);
      root.add(mesh);
      const it = { data, text: data.text, mesh, home: V(), at: null, mode: "seat", blend: V(), size: new Spring(1, 3.4, 0.5), y: new Spring(0, 3.2, 0.3), wig: new Spring(0, 2.4, 0.16), nod: new Spring(0, 2.6, 0.22), gone: false, buoy: 0, quiet: 0 };
      const mid = () => mesh.position.clone().add(V(0, CH / 2, 0.3));
      it.off = touch.add({
        at: mid, first: true, box: () => around(stage, mesh, mid()), shape: () => mesh, off: () => !usable() || it.gone || data.fixed || busy(it) || now < it.quiet,
        down: () => {
          if (it.wrong) return take(); // Still standing there, not yet hopped: it goes at once, with the others.
          take(); it.wig.kick(1.2); it.y.kick(2.2); sound.play("grab", { gain: 0.45 });
          if (it.mode === "free") { it.turn = (it.turn || 0) + 1; it.buoy = 0; it.blend.copy(mesh.position).sub(seat(it)); it.mode = "seat"; } // Fished out by his finger.
          held = { it, moved: false };
        },
        move: (p) => {
          if (held?.it !== it) return;
          if (!held.moved) {
            if (Math.hypot(p.x - p.from[0], p.y - p.from[1]) < 12) return;
            held.moved = true; release(); cr.job = { it, at: it.at, drag: true }; attach(it);
          }
          aim(p);
        },
        up: (p, sure) => {
          if (held?.it !== it) return;
          const h = held; held = null;
          if (!h.moved) { // A short touch: the crane brings it by itself, up to the next free frame, or home again.
            if (!sure) return;
            const tray = it.at ? null : round.trays.indexOf(null);
            if (tray === -1) return it.wig.kick(3);
            return move(it, tray, (at) => request(it, at));
          }
          if (cr.job?.it !== it) return;
          cr.job = null;
          const tray = sure ? target(p) : null;
          if (tray === null && !it.at) return request(it, null, 0.8);
          move(it, tray, (at) => request(it, at, 0.8));
        },
      });
      return it;
    }

    // ---------- the horn: pulled down, or only tapped; the ship herself when she is full ----------
    const out = new Spring(0, 1.6, 0.6), pull = new Spring(0, 3.2, 0.3);
    let tug = null;
    const tip = () => { const a = (1 - out.x) * (Math.PI / 2), al = lay.mx - lay.hx; return V(lay.mx - Math.cos(a) * al, lay.arm, -0.45 - Math.sin(a) * al); };
    const knob = () => horn.handle.position.clone().add(horn.root.position).add(V(0, -0.45, 0));
    const onItsWay = () => !!cr.job || queue.length > 0 || items.some((it) => it.at && it.mode === "free");
    const ready = () => phase === "play" && S.full(round) && !onItsWay() && !held;
    const toot = (rate = 0.6) => { sound.play("horn", { rate, gain: 0.8 }); if (ves) bits.puff(ves.group.localToWorld(ves.funnel.clone()), 7, { color: W.PAINT.white, size: 0.3, wide: 0.6, up: 1.6 }); };
    function yank() { due = false; pull.to = 1; toot(); judge(); wait(0.3).then(() => (pull.to = 0)); }
    /* Tapped: pulled as soon as the last container stands. With room still left she only rattles and shows where. */
    function tapped() {
      take(); pull.kick(9); sound.play("chain");
      if (S.full(round)) due = true;
      else ask();
    }
    /* What is still missing: the empty places blink and the word is said again. */
    const empties = () => round.trays.flatMap((id, i) => (id === null ? [i] : []));
    let winks = null;
    const blink = (trays) => (winks = { from: now, trays });
    function ask() { sound.play("rattle", { gain: 0.5 }); blink(empties()); say(); }
    for (let i = 0; i < 6; i++) offs.push(touch.add({
      at: () => (round && ves && i < round.parts.length ? frameAt(ves, i).add(V(0, 0.3, 0.1)) : null), box: () => [(ppu * CW) / 2, (ppu * CH) / 2],
      off: () => phase !== "play" || round?.trays[i] !== null, tap: () => { take(); ask(); },
    }));
    const come = new Spring(0, 2.4, 0.65), LESS = 0.55;
    /* Where the ring hangs: in the lower half, under the letters on the ship, at least 96 points across, and as near the middle as the letters still waiting on the quay leave it room. */
    function ringPlace() {
      const low = Math.max(...ves.spots.map((_, i) => stage.spot(frameAt(ves, i).add(V(0, 0, 0.36)))[1])), H = stage.high;
      const d = clamp(Math.min(Math.min(stage.wide, H) * 0.28, (H - low - 10) / 1.4), 97, 170), y = Math.min(Math.max(H * 0.73, low + d * 0.7 + 6), H - d * 0.7 - 3);
      const half = stage.wide / 2, edge = d * 0.72 + 4, r = d * 0.52 + 2, top = low + d * 0.7 + 6, end = H - d * 0.7 - 3, corner = (it, x, high) => stage.spot(it.home.clone().add(V((x * CW * LESS) / 2, high * CH * LESS, CD / 2))), waits = items.filter((it) => !it.at && !it.gone).map((it) => [corner(it, -1, 1), corner(it, 1, 0)]);
      // Nearest to the middle first; a little higher or lower counts twice as far.
      let best = null, far = 1e9;
      for (let dx = edge - half; dx <= half - edge; dx += 6) for (let at = Math.min(y, top); at <= end; at += 6) { const way = Math.hypot(dx, (at - y) * 2); if (way < far && waits.every(([a, b]) => half + dx + r < a[0] || half + dx - r > b[0] || at + r < a[1] || at - r > b[1])) { far = way; best = [half + dx, at, d]; } }
      if (best) return best;
      return [half, y, d];
    }
    const halo = new Halo(app, bigRing, { r: 0.66, thick: 0.05 }).at([0, 0, -0.1]);
    halo.mesh.rotation.x = Math.PI / 2;
    function dangle(dt) {
      const up = !!round && !!ves && (phase === "play" || phase === "demo") && S.full(round) && !held?.moved;
      if (up !== ringUp) {
        ringUp = up; come.to = up ? 1 : 0;
        for (const it of items) if (!it.at && !it.gone) it.size.to = up ? LESS : 1; // What is left over makes itself small.
        if (up) { fullAt = now; sound.play("ratchet", { gain: 0.6 }); pull.kick(4); if (phase === "play" && S.wanted(round).length) sound.say("Pull the horn!"); }
      }
      come.step(dt);
      if (!up) come.set(Math.max(0, come.x - dt * 7)); // It is gone at once, where it hung: in front of nothing on its way.
      const k = clamp(come.x, 0, 1.15);
      bigRing.visible = k > 0.04;
      horn.handle.visible = horn.rope.visible = !bigRing.visible;
      if (!bigRing.visible) return;
      rings = ringPlace();
      const [x, y, d] = rings, from = stage.spot(knob()), along = up ? Math.min(1, k) : 1, ppw = pin(bigRing, mix(from[0], x, along), mix(from[1], y, along) + pull.x * d * 0.18, 0.45);
      bigRing.quaternion.copy(camQ); bigRing.rotateZ(Math.sin(now * 2.6) * 0.08 + pull.v * 0.008);
      bigRing.scale.setScalar((mix(up ? 0.3 : 0, 1, k) * d * (1 + 0.04 * Math.sin(now * 6))) / ppw);
      if (ringUp && phase === "play" && (gleam -= dt) < 0) { gleam = 1.1; bits.spark(bigRing.position, 5, { size: 0.03, fast: 2 }); }
      // Nobody pulls it: Pip does it. Where the word is not right yet the hand shows nothing, and he does it soon.
      if (ringUp && phase === "play" && !pipping && !walking && !tug && !held && !due && now - Math.max(fullAt, touch.last) > (S.wanted(round).length ? 3.4 : 12)) pipPulls(() => (due = true));
    }
    /* Pip rolls under the ring, hops up to it and pulls. then: what the pull does. */
    async function pipPulls(then) {
      const mine = (pipping = { at: touch.last }), still = () => pipping === mine && ringUp && touch.last === mine.at && !closed;
      const [x, y, d] = ringPlace(), cam = stage.camera, ahead = V(((x + d * 0.8) / stage.wide) * 2 - 1, 1 - ((y + d * 0.45) / stage.high) * 2, 0.5).unproject(cam).sub(cam.position);
      const under = cam.position.clone().addScaledVector(ahead, (QUAY - cam.position.y) / ahead.y);
      walking = true;
      pip.look(bigRing.position);
      await pip.go([under.x, QUAY, under.z], { fast: 8 });
      if (still()) { pip.hands(2.6); pip.hop(3.6); await wait(0.25); }
      if (still()) { pull.kick(9); sound.play("chain"); then(); }
      else if (phase === "demo") phase = "play"; // He touched something meanwhile: the showing is over, the ring is his.
      if (pipping === mine) pipping = null;
      await wait(0.5);
      pip.hands(0.25); pip.look(null);
      await pip.go([lay.px, QUAY, lay.pz], { fast: 6 });
      walking = false;
    }
    offs.push(touch.add({
      at: () => bigRing.position, reach: () => rings[2] / 2, first: true, off: () => phase !== "play" || !ringUp,
      down: () => { take(); tug = { ring: true }; pull.to = 0.35; sound.play("chain"); },
      move: (p) => tug && (pull.to = clamp((p.y - p.from[1]) / 60, 0.35, 1)),
      up: (_, sure) => { tug = null; pull.to = 0; if (sure) tapped(); },
    }));
    // With the ring down there is no handle up here: only the horn itself, clear of the containers.
    const hornBox = () => [V((ringUp ? lay.mx - 0.05 : Math.min(tip().x, lay.mx)) - 0.45, (ringUp ? lay.arm : Math.min(knob().y, lay.arm - 0.6)) - 0.4, -0.45), V(lay.mx + 0.35, lay.arm + 0.45, -0.45)];
    offs.push(touch.add({
      at: () => { const [a, b] = hornBox(); return a.add(b).multiplyScalar(0.5); }, box: () => { const [a, b] = hornBox().map((p) => stage.spot(p)); return [Math.abs(b[0] - a[0]) / 2, Math.abs(b[1] - a[1]) / 2]; }, shape: () => horn.root,
      first: true, off: () => phase !== "play",
      down: () => { take(); tug = { got: false }; pull.to = 0.15; sound.play("chain"); },
      move: (p) => { if (!tug || tug.ring) return; const k = clamp((p.y - p.from[1]) / Math.max(36, ppu * 0.6)); pull.to = Math.max(0.15, k); if (k > 0.6 && !tug.got && ready()) { tug.got = true; toot(); } },
      up: (p, sure) => {
        const t = tug; tug = null; pull.to = 0;
        if (!t) return;
        if (t.got && sure && ready()) judge();
        else if (sure && !t.got) tapped();
        else { pull.kick(3.5); sound.play("chain", { rate: 1.3 }); }
      },
    }));
    offs.push(touch.add({
      at: () => ves?.group.localToWorld(V((ves.a + ves.b) / 2, 0.45, 0.8)), box: () => { const a = stage.spot(ves.group.localToWorld(V(ves.a, -0.1, 0.8))), b = stage.spot(ves.group.localToWorld(V(ves.b, DECK, 0.8))); return [Math.abs(b[0] - a[0]) / 2, Math.abs(b[1] - a[1]) / 2]; }, shape: () => ves.group,
      off: () => phase !== "play" || !S.full(round), tap: () => { ves.rock.kick(0.2); tapped(); },
    }));

    // ---------- where everything stands, for this screen and this word ----------
    function layout(atOnce) {
      seen = stage.wide + " " + stage.high;
      const upright = stage.wide < stage.high * 0.9, phone = stage.wide < stage.high * 0.62;
      const loose = items.filter((x) => !x.given), homes = S.homes(loose.length, { upright, phone });
      loose.forEach((it, i) => it.home.set(homes[i].x, homes[i].y, homes[i].z));
      const half = Math.max(...homes.map((h) => Math.abs(h.x))) + 0.56, two = homes.some((h) => h.y > QUAY), ends = ves.reach;
      const hx = clamp(ends - 0.6, 0.4, 1.6), mx = phone ? Math.min(2.25, Math.max(ends + 0.15, hx + 0.9)) : Math.max(ends + 0.5, hx + 1), legs = upright ? (phone ? 3.28 : Math.max(3.9, ends + 1.9)) : Math.max(half + 2.2, ends + 2.5);
      // Pip stands beside the containers, or on a phone with four in a row, below them.
      const front = homes.filter((h) => h.z === Math.max(...homes.map((x) => x.z))), wide = half > 1.8;
      const px = upright ? (phone ? (wide ? 1.5 : 1.98) : half + 0.7) : half + (half > 3.5 ? 0.9 : 1.25), pz = upright ? front[0].z + (!phone ? 1.2 : wide ? 1.9 : 0.25) : 3.1;
      lay = { ...lay, upright, phone, legs, hx, mx, homes, row: two ? (homes[0].z + homes.at(-1).z) / 2 : homes[0].z, clear: Math.max(...ves.spots.map((s) => s.y)) + CH + 0.12, arm: DECK + 2.6, high: upright ? 6 : 0, px, pz };
      horn.root.position.set(mx, 0, 0); horn.arm.position.set(0, lay.arm, -0.45);
      const mast = horn.root.children[0]; mast.position.set(0, DECK, -0.45); mast.scale.y = (lay.arm - DECK) / 2.6; horn.beam.scale.x = mx - hx;
      dockAt.clear(); dockAt.visible = two;
      if (two) { const back = homes.filter((h) => h.y > QUAY), m = W.dock(Math.max(...back.map((h) => Math.abs(h.x))) + 0.56); m.position.z = back[0].z; dockAt.add(m); }
      if (legsAt.userData.half !== legs) { for (const g of [legsAt, girderAt]) { g.children.forEach((m) => m.geometry.dispose()); g.clear(); } legsAt.add(W.legs(legs)); girderAt.add(W.girder(legs)); legsAt.userData.half = legs; }
      lift.to = lay.high;
      pip.group.position.set(px, QUAY, pz); pip.turn.to = -0.3;
      lay.crowd = { x: phone ? -0.45 : 0, z: two ? front[0].z + 0.25 : phone ? 4.3 : 3.9 };
      far.group.position.set(upright ? (phone ? -2.3 : -3.4) : Math.max(half, ends) + 2.6, 0, upright ? -8.7 : -6.8);
      ring.position.set(upright ? legs - 0.55 : legs + 0.9, QUAY, upright ? 6.3 : 3.2);
      view(atOnce);
    }
    /* The camera holds everything he reads or touches, and stays still from the first letter to the ship's leaving.
       At the top it leaves free what the star and the waiting thing need: nothing of the harbour ever lies before or under them. */
    function view(atOnce) {
      const boxes = ves.spots.map((s) => [s.x - 0.54, s.y - 0.1, s.z - 0.36, s.x + 0.54, s.y + CH + 0.05, s.z + 0.36]);
      for (const it of items) if (!it.given) boxes.push([it.home.x - 0.51, it.home.y, it.home.z - 0.36, it.home.x + 0.51, it.home.y + CH + 0.05, it.home.z + 0.36]);
      boxes.push([lay.hx - 0.35, lay.arm - 0.9, -0.5, lay.phone ? lay.mx : lay.mx + 0.3, lay.arm + (lay.phone ? 0.05 : 0.45), -0.4]);
      const list = [...boxes, [lay.px - 0.4, QUAY, lay.pz - 0.2, lay.px + 0.4, QUAY + 1.1, lay.pz + 0.2]];
      if (!lay.upright) list.push([-0.5, BEAM - 0.25, -0.2, 0.5, BEAM + 0.45, 0], [ves.a, 0, -0.5, ves.b, 1.3, 0.5]);
      const W0 = stage.wide, H0 = stage.high, small = Math.min(W0, H0), tall = clamp(small * 0.32, 100, 190), R0 = clamp(small * 0.085, 28, 44);
      // The thing: right of the Home button. Upright in the middle, sideways at the left. The star: the right-hand corner.
      const width = lay.upright ? W0 - (W0 < 350 ? 160 : 176) : Math.min(tall * 1.9, W0 * 0.3), x0 = lay.upright ? (W0 - width) / 2 : 96;
      lay.spot = [x0, 10, width, tall];
      lay.star = [W0 - R0 - 12, R0 + 18, R0];
      const pitch = lay.upright ? (lay.phone ? 0.52 : 0.46) : 0.33, c = Math.cos(pitch), s = Math.sin(pitch), side = lay.phone ? 0 : 4;
      let top = 6, look;
      for (let n = 0; n < 5; n++) {
        stage.room = { left: side, right: side, top, bottom: 24 };
        look = stage.fit(list, { pitch, edge: lay.phone ? 0.5 : 5 });
        const v = list.flatMap(([, y0, z0, , y1, z1]) => [y0 * c - z0 * s, y1 * c - z1 * s, y0 * c - z1 * s, y1 * c - z0 * s]);
        // What is left over on a tall screen goes to the sky, so that the containers stay low, near his fingers.
        look.at[1] += Math.max(0, (look.h - (Math.max(...v) - Math.min(...v))) / 2 - 1.05) / c;
        const dist = look.h / ((2 * FOV * (H0 - top - 24)) / H0), F = H0 / (2 * FOV), ey = look.at[1] + dist * s, ez = look.at[2] + dist * c;
        const screen = (x, y, z) => { const dy = y - ey, dz = z - ez, depth = -dy * s - dz * c; return [W0 / 2 + (F * (x - look.at[0])) / depth, H0 / 2 - (F * (dy * c - dz * s)) / depth + (top - 24) / 2]; };
        let short = 0;
        for (const [a, , z0, b, y1, z1] of boxes) {
          const p = [screen(a, y1, z0), screen(b, y1, z0), screen(a, y1, z1), screen(b, y1, z1)], l = Math.min(...p.map((q) => q[0])), r = Math.max(...p.map((q) => q[0])), t = Math.min(...p.map((q) => q[1]));
          if (r > x0 - 4 && l < x0 + width + 4) short = Math.max(short, tall + 40 - t);
          if (r > lay.star[0] - R0 - 4) short = Math.max(short, lay.star[1] + R0 + 4 - t);
        }
        if (short < 1) break;
        top += short * 1.15;
      }
      stage.look(look, atOnce);
      skyAt = atOnce ? 0 : now + 1.4;
      if (atOnce) hang();
      const F = H0 / (2 * FOV), dist = look.h / ((2 * FOV * (H0 - stage.room.top - 24)) / H0);
      ppu = F / dist || ppu;
    }

    // ---------- one ship for one word ----------
    const hang = () => { const up = stage.wide < stage.high; sky.place(up ? [0.18, 0.13] : [0.52, 0.1]); clouds.hang(stage.camera, up ? 1 : 0.7); };
    async function weather(t) {
      if (t === when) return;
      when = t;
      const next = W.TIMES[t].light, from = stage.sun.color.clone(), to = new Color(next.sun[0]), power = stage.power, dir = stage.from.clone(), end = V(...next.sun[2]).normalize();
      sky.to(W.TIMES[t]);
      far.beam.visible = t === 2;
      await film.play(1.2, (k) => { stage.sun.color.copy(from).lerp(to, k); stage.power = mix(power, next.sun[1], k); stage.from.lerpVectors(dir, end, k).normalize(); stage.lamp(); });
    }

    /* how: "first" (he has just come in), "next" (after a reward), "quick" (he touched: it is his at once). */
    async function next(how, built) {
      phase = "come"; missed = null; met = false; pipping = null; winks = null;
      let kept = how === "first" && !show ? keep.own("gus").cargo : null;
      if (kept && (kept.nth !== nth || kept.level !== keep.level("spell") || !kept.round?.blocks)) kept = null; // Somebody changed the level: then a new word.
      const vis = S.visit(nth), example = show, rules = example ? S.EXAMPLE : keep.rules("spell"), word = kept ? kept.round.word : S.nextWord(rules, { keep, used, nth });
      used.push(word); used.splice(0, used.length - 4);
      const person = await people(word);
      if (closed) return;
      if (kept) { // The same word, and what was right is still on board.
        round = JSON.parse(JSON.stringify(kept.round));
        round.trays = round.trays.map((id, i) => (id !== null && (round.blocks[id].fixed || R.fits(round, i)) ? id : null));
      } else { round = R.makeRound(word, rules); round.loose = round.blocks.filter((b) => !b.fixed).length; }
      task = new Task(app, { game: "ship", skill: "spell", item: word });
      task.misses = kept?.misses || 0;
      const v = W.ship(vis.shape, S.spots(round.parts.length), W.SHIPS[vis.colour], vis.time === 2), ship = Object.assign(v, { x: 0, z: 0, yaw: 0, out: 0, dip: new Spring(0, 2.2, 0.22), rock: new Spring(0, 1.1, 0.14), shut: Array(v.n).fill(0), locked: Array(v.n).fill(0), k: [], sailing: 0, smoke: 0 });
      ship.moor = W.moorings(ship.a, ship.b);
      ves = ship; fleet.push(ship); root.add(ship.group, ship.moor); ship.moor.visible = false;
      if (guest) free(guest);
      guest = W.guest(vis.guest); guest.userData.kind = vis.guest; root.add(guest);
      items = round.blocks.map(item);
      round.trays.forEach((id, i) => { if (id === null) return; const it = items[id]; it.given = id >= round.loose; it.at = { ves: ship, i }; ship.shut[i] = 1; ship.locked[i] = !it.given && round.blocks[id].fixed ? 1 : 0; });
      passenger = person; root.add(person.group);
      weather(vis.time);
      layout(how === "first");
      atRest();
      if (how === "first") { lift.set(lift.to); cr.x.set(cr.x.to); cr.z.set(cr.z.to); cr.L.set(cr.L.to); cr.px = cr.x.x; cr.pz = cr.z.x; }
      save();
      built?.();
      // The ship comes in from the left, the containers come down onto the quay, the thing pops up on its stand.
      const start = kept ? -0.01 : how === "quick" ? -5 : -(ship.b - ship.a) - 5, high = how === "quick" || kept ? 0.6 : 9, fall = how === "quick" || kept ? 0.2 : 0.4; // From above the picture.
      ship.x = start;
      items.forEach((it, i) => {
        if (it.at) return;
        it.mode = "free"; it.turn = 1; it.mesh.position.copy(it.home).y += high; it.mesh.visible = high < 1;
        const late = how === "quick" || kept ? 0 : (how === "next" ? 0.25 : 0.05) + i * 0.05;
        film.play(late + fall, (_, raw) => { if (it.mode !== "free" || it.turn !== 1) return; const k = clamp((raw * (late + fall) - late) / fall); it.mesh.position.set(it.home.x, it.home.y + high * (1 - ease.in(k)), it.home.z); it.mesh.visible = k > 0 || high < 1; }, (t) => t).then(() => { if (it.mode !== "free" || it.turn !== 1) return; it.mode = "seat"; it.y.kick(-2.2); sound.play("clunk", { gain: 0.45, rate: 0.9 + i * 0.04 }); bits.puff(it.home.clone().setY(it.home.y + 0.1), 4, { size: 0.18, up: 0.3 }); });
      });
      person.grow = 0.01;
      film.play(0.35, (t) => (person.grow = Math.max(0.01, t)), ease.back);
      if (!kept) toot(0.7);
      if (how === "quick") { phase = "play"; since = Infinity; }
      await new Promise((done) => (ship.arrive = { from: start, long: how === "quick" ? 0.35 : kept ? 0.1 : how === "first" ? 1.3 : 0.8, t: 0, done }));
      ship.rock.kick(0.12); sound.play("splosh", { gain: 0.5 });
      ship.tie = true; // The ropes go ashore when she has the quay to herself.
      if (ves !== ship) return;
      if (phase === "come") phase = "play";
      since = Infinity;
      leap(passenger);
      sound.play(person.spec.sound, { gain: 0.6 });
      if (goal.n >= 3 && !feasting) feast();
      await wait(kept ? 0.1 : 0.25);
      if (ves !== ship || phase === "show" || phase === "leave") return;
      if (nowYou) { nowYou = false; sound.say("Now you!"); await wait(0.9); if (ves !== ship || phase === "show" || phase === "leave") return; }
      met = "new";
      if (show) { say(); demo(); }
    }
    /* The very first ship: the crane loads it, the ring comes down and Pip pulls it. The next word is his. A touch ends the showing: it is his then. */
    async function demo() {
      await wait(0.9);
      if (touched || phase !== "play") return;
      phase = "demo"; watched = touch.last;
      sound.say("Watch me!");
      await wait(1.2);
      if (phase !== "demo") return;
      task.give();
      for (const w of S.wanted(round)) {
        if (phase !== "demo") return;
        move(items[w.id], w.tray, (at) => request(items[w.id], at, 1.5));
        await wait(1);
      }
      while (phase === "demo" && onItsWay()) await wait(0.1);
      await wait(0.6);
      if (phase !== "demo") return;
      pipPulls(() => { if (phase === "demo") { nowYou = true; judge(); } });
    }

    // ---------- he pulled the horn ----------
    function judge() {
      const got = R.pull(round);
      if (!got) return;
      phase = "go"; touched = true; hint++; knocking++; due = false; pipping = null; missed = null; ves.rock.kick(0.55);
      if (got.right) return right();
      wrong(got);
    }
    const glowOn = (it) => { rim.userData.on = it; rim.visible = !!it; };
    const glowFrame = (i) => glowOn({ frame: i });

    /* Not right: the word is sounded out over the containers from left to right. What belongs nods and is locked, what does not hops into the
       water and comes back in a ring. His hands are free all the while: if he reaches for something, the rest goes at once. */
    async function wrong(got) {
      const misses = task.miss(), ship = ves, turn = ++hint, row = ship.spots.map((_, i) => items.find((x) => x.at?.ves === ship && x.at.i === i));
      S.lock(round, got.lamps);
      save();
      const bad = row.filter((it, i) => it && !got.lamps[i]);
      for (const it of bad) it.wrong = true;
      const hopOff = (it) => it.wrong && splashBack(it, bad.indexOf(it));
      flush = () => { flush = null; bad.forEach(hopOff); };
      missed = { at: now, right: got.lamps.map((ok, i) => (ok ? row[i] : null)) };
      wait(0.5).then(() => { if (ves === ship && phase === "go") phase = "play"; });
      // Short enough that the last one is home again within two seconds, however long the word is.
      for (let i = 0; i < round.parts.length; i++) {
        await wait(i ? Math.min(0.3, 0.9 / (round.parts.length - 1)) : 0.08);
        if (hint !== turn || ves !== ship) break;
        const it = row[i];
        glowFrame(i); sound.letter(round.parts[i]);
        if (!it) continue;
        if (got.lamps[i]) { ship.locked[i] = 1; it.nod.kick(5); it.size.x = 1.1; sound.play("lock", { rate: 1 + i * 0.08 }); }
        else hopOff(it);
      }
      if (ves !== ship) return;
      got.lamps.forEach((ok, i) => ok && row[i] && (ship.locked[i] = 1));
      flush?.(); glowOn(null);
      if (hint !== turn) return;
      await wait(0.5);
      if (hint !== turn || ves !== ship || phase !== "play") return;
      say(true);
      if (misses < 2) return;
      lead?.wrong(); // Twice now: the hand shows the one that comes next.
    }
    /* The golden rims that stay: after a wrong pull the right ones for a moment and the empty places until they are filled. */
    function shine(time) {
      const list = [], beat = 1 + Math.sin(time * 7) * 0.035, fore = V(0, 0, 0.3);
      if (ves && round && (phase === "play" || phase === "go")) {
        if (winks && time - winks.from < 1.8) { // On, off, on, off, on.
          if ((time - winks.from) % 0.7 < 0.45) for (const i of winks.trays) if (round.trays[i] === null) list.push({ at: frameAt(ves, i).add(fore), turn: null, size: beat });
        } else if (missed) {
          round.trays.forEach((id, i) => { if (id === null) list.push({ at: frameAt(ves, i).add(fore), turn: null, size: beat }); });
          if (time - missed.at < 1.8) for (const it of missed.right) if (it) list.push({ at: it.mesh.position.clone().add(fore), turn: it.mesh.rotation, size: beat });
        }
      }
      lamps.show(list);
    }
    async function splashBack(it, k) {
      const turn = (it.turn = (it.turn || 0) + 1), mine = () => it.turn === turn && !closed;
      const i = it.at.i, from = it.mesh.position.clone(), to = V(clamp(from.x * 1.08 + (k % 2 ? 0.14 : -0.14), -lay.legs, lay.legs), -0.3, 1.55), spin = k % 2 ? 1 : -1;
      it.wrong = false; it.at.ves.shut[i] = 0; it.at = null; it.mode = "free";
      sound.play("slide", { gain: 0.5 });
      // Over the front of the ship, tumbling.
      await film.play(0.3, (t) => { if (!mine()) return; it.mesh.position.set(mix(from.x, to.x, t), mix(from.y, to.y, t * t) + Math.sin(Math.PI * t) * 0.6, mix(from.z, to.z, ease.out(t))); it.mesh.rotation.set(t * Math.PI * 2, 0, spin * Math.sin(Math.PI * t) * 0.4); }, (t) => t);
      if (!mine()) return;
      sound.play("splash", { gain: 0.8, rate: 0.9 + k * 0.1 });
      for (let j = 0; j < 14; j++) bits.add({ kind: "drop", p: to.clone().add(V(Math.cos(j) * 0.5, 0.5, Math.sin(j) * 0.3)), v: V(Math.cos(j * 2.4) * 1.6, 2.6 + (j % 3), Math.sin(j * 2.4)), life: 0.7, pull: 11, big: 0.07, c: colour(j % 3 ? W.PAINT.sky : W.PAINT.white) });
      if (!k) pip.wonder();
      // It ducks under and pops up with a ring round it.
      await film.play(0.18, (t) => { if (!mine()) return; it.mesh.position.y = to.y - Math.sin(Math.PI * t) * 0.35; it.buoy = ease.back(clamp(t * 1.6)); it.mesh.rotation.set(0, 0, Math.sin(t * 9) * 0.12 * (1 - t)); }, (t) => t);
      if (!mine()) return;
      sound.play("whoosh", { gain: 0.4, rate: 1.2 });
      const wet = it.mesh.position.clone();
      await film.play(0.34, (t) => { if (!mine()) return; it.mesh.position.lerpVectors(wet, it.home, ease.inOut(t)); it.mesh.position.y += Math.sin(Math.PI * t) * 1.7; it.mesh.rotation.set(0, 0, Math.sin(Math.PI * 2 * t) * 0.14); it.buoy = 1 - clamp((t - 0.7) / 0.3); }, (t) => t);
      if (!mine()) return;
      it.mode = "seat"; it.buoy = 0; it.blend.set(0, 0, 0); it.y.kick(-1.8); sound.play("wood-down", { gain: 0.6 }); bits.puff(it.home.clone().setY(it.home.y + 0.1), 5, { size: 0.16, up: 0.4 });
    }

    let cheering = 0;
    async function right() {
      const demo = nowYou, third = demo || task.hit(), ship = ves, person = passenger, row = round.trays.map((id) => items[id]), id = ++shows, on = () => id === shows && !closed;
      show = false; phase = "show"; since = now; glowOn(null);
      save(); // Done: the next time there is a new word.
      pip.cheer(); toot(0.75); cheering = 1;
      lift.to = Math.max(lay.high, 3); cr.x.to = -lay.legs + 0.8; // The crane goes up and away: nothing stands before the word or what it names.
      // The letters nobody needed go; friends run onto the quay; the thing flies down.
      for (const it of items) if (!it.at) { it.gone = true; it.turn = (it.turn || 0) + 1; it.buoy = 0; it.mode = "free"; film.play(0.25, (t) => it.size.set(1 - t), ease.in).then(() => { it.mesh.visible = false; }); bits.puff(it.mesh.position.clone().setY(it.mesh.position.y + 0.3), 5, { size: 0.22 }); }
      const aboard = board(person, ship);
      if (third) feast(frameAt(ship, 0).set(0, lay.clear + 0.6, 0.4), demo); // Counted at once: a touch may send her off before the show is over.
      // The letters light up from left to right, each with its sound, then the whole word.
      for (const [i, it] of row.entries()) {
        await wait(i ? 0.12 : 0.05); if (!on()) return;
        ship.locked[i] = 1; glowOn(it); it.y.kick(3); it.size.x = 1.14; sound.play("ding", { rate: 1 + i * 0.11, gain: 0.6 }); sound.letter(it.text); bits.spark(it.mesh.position.clone().add(V(0, CH, 0.4)), 6);
      }
      await wait(0.2); if (!on()) return;
      glowOn(null); say(); row.forEach((it) => it.y.kick(3.5));
      await aboard; if (!on()) return;
      sound.play(person.spec.sound); person.act(1.1);
      await wait(Math.max(0, since + 2 - now)); if (!on()) return;
      leave(ship);
      while (fleet.includes(ship)) { await wait(0.1); if (!on()) return; }
      next("next");
    }
    /* He touched while she sails away: she is over the horizon at once and the next ship is his. */
    function skip() {
      sound.play("splosh", { gain: 0.3 }); // Heard at once, whichever it does.
      if (phase === "come") { if (ves.arrive) ves.arrive.long = 0.12; phase = "play"; since = Infinity; return; }
      shows++; glowOn(null); since = Infinity;
      ves.hurry = true;
      next("quick");
    }
    offs.push(touch.add({ at: () => V(0, 1, 0), reach: () => 1e5, first: true, off: () => !(phase === "come" && since < Infinity), down: skip })); // The next one is on its way in: any touch hurries her.
    /* The full star: it flies down to Pip, while the harbour goes on. */
    async function feast(from, demo) {
      feasting = true;
      if (from) await goal.add(from, demo);
      if (!closed && goal.n >= 3) {
        const g = goal;
        keep.star("gus", "ship");
        sound.say("A star!");
        await g.give(() => pip.where());
        pip.star(); g.close(); newGoal();
        sound.play("chime"); sound.play("paper");
        bits.paper(pip.where(), 30); if (Cheer.wild()) { bits.paper(V(-1.5, 3, 1), 24); bits.paper(V(1.5, 3, 1), 24); }
        pip.cheer();
      }
      feasting = false;
    }
    /* Ropes off, the horn, the screw churns, and away she goes: out to sea, smaller and smaller, with friends beside her. */
    function leave(ship) {
      phase = "leave"; left = now;
      const kind = S.visit(nth).end;
      nth++; keep.put("gus", "harbour", nth);
      for (const it of items) { it.off(); it.gone = true; }
      // A touch on her, or on anything aboard, sends her off at once. Anywhere else does what is there, and left alone she sails out by herself.
      // Her hull goes on under the sea, where he sees only water: of her, what is above it (from the foam up to the funnel) counts.
      for (const o of [ship.group, passenger.group, ...items.map((it) => it.mesh)]) {
        const at = () => { const p = o.getWorldPosition(V()); if (o === ship.group) p.y += 1.2; return p; };
        const box = () => { const [w, h] = around(stage, o, at()); return [w, o === ship.group ? Math.min(h, stage.per(at()) * 1.3) : h]; };
        offs.push(touch.add({ at, first: true, box, shape: () => o, off: () => ves !== ship || phase !== "leave" || now - left <= 2 || !o.parent, down: skip }));
      }
      ship.sailing = 0.01; ship.cargo = items; ship.person = passenger;
      film.play(0.25, (t) => { ship.moor.scale.y = 1 - t * 0.999; if (t === 1) ship.moor.visible = false; });
      if (guest) { free(guest); guest = null; } // The water is hers.
      toot(0.55); sound.play("bubbles", { gain: 0.8 }); wait(1.6).then(() => { if (ves === ship) toot(0.5); });
      friends(kind, ship);
    }
    const gone = (ship) => { fleet = fleet.filter((x) => x !== ship); free(ship.group); free(ship.moor); for (const it of ship.cargo) free(it.mesh); free(ship.person.group); };
    let gullsGo = null, flip = [0, 0, 0];
    async function friends(kind, ship) {
      if (kind === "gulls") { gullsGo = { ship, t: 0 }; sound.play("gull"); await wait(0.6); sound.play("gull", { rate: 1.2 }); await wait(2.6); gullsGo = null; return; }
      if (kind === "whale") {
        whale.visible = true;
        const x = -1.2;
        await film.play(0.4, (t) => whale.position.set(x, mix(-1.1, 0.35, t), 1.45), ease.out);
        sound.play("spray"); sound.play("whoosh", { gain: 0.5 });
        for (let i = 0; i < 8; i++) { for (let j = 0; j < 6; j++) bits.add({ kind: "drop", p: V(x + 0.3, 1.15, 1.45), v: V(Math.sin(j * 2.1 + i) * 0.8, 3.4 + (j % 3) * 0.6, Math.cos(j * 2.1) * 0.5), life: 0.8, pull: 7, big: 0.075, c: colour(W.PAINT.foam) }); await wait(0.11); }
        await film.play(0.5, (t) => { whale.position.y = mix(0.35, -1.6, t); whale.rotation.z = -t * 0.5; }, ease.in);
        whale.visible = false; whale.rotation.z = 0;
        return;
      }
      dolphins.mesh.visible = true;
      for (let k = 0; k < 3; k++) {
        sound.play("splash", { gain: 0.35, rate: 1.3 });
        await film.play(0.85, (t) => { for (const i of [0, 1]) { const u = clamp(t * 1.2 - i * 0.2); dolphins.set(i, -2.2 + i * 1.4 + k * 0.8 + u * 2, -0.7 + Math.sin(Math.PI * u) * (1.9 - i * 0.4), 1.5 + i * 0.3 - k * 0.9, 1, Math.cos(Math.PI * u) * 0.9); } }, (t) => t);
        bits.puff(V(-0.2 + k * 0.8, 0.1, 1.6 - k * 0.9), 6, { color: W.PAINT.foam, size: 0.2, up: 1 });
      }
      dolphins.mesh.visible = false;
    }

    // ---------- things that answer a touch ----------
    // As big as it is drawn: a radius in the world, or the thing itself.
    const toy = (at, tap, size = 0.5) => offs.push(touch.add({ at, ...(typeof size === "number" ? { reach: () => { const p = at(); return p ? stage.per(p) * size : 0; } } : { box: () => around(stage, size(), at()), shape: size }), tap }));
    const wobble = (o, how = 0.3) => film.play(0.6, (t) => (o.rotation.z = Math.sin(t * 19) * how * (1 - t)), (t) => t);
    let flash = 0, asked = 0;
    /* What waits on its stand: a tap and he hears the word again, as often as he likes. Every third time its sounds knock in the empty places. */
    async function knocks() {
      const turn = ++knocking;
      await wait(0.8);
      for (let i = 0; i < round.parts.length; i++) {
        if (turn !== knocking) return;
        if (round.trays[i] !== null) continue;
        glowFrame(i); sound.play("knock");
        await wait(0.45);
      }
      if (turn === knocking) glowOn(null);
    }
    function hear() {
      const p = passenger;
      say(); leap(passenger); p.act(Math.min(1.6, p.spec.long || 1.6)); sound.play(p.spec.sound, { gain: 0.3 });
      bits.spark(p.middle, 6);
      if (++asked % 3 === 0 && (phase === "play" || phase === "demo")) knocks();
    }
    offs.push(touch.add({ at: () => passenger?.middle, box: () => [(passenger.rect[2] - passenger.rect[0]) / 2, (passenger.rect[3] - passenger.rect[1]) / 2], shape: () => passenger.group, first: true, off: () => !passenger || passenger.boarding, down: hear }));
    toy(() => passenger?.boarding ? passenger.group.position.clone().add(V(0, 0.6, 0)) : null, () => { sound.play(passenger.spec.sound); say(); passenger.act(1.2); }, () => passenger.group);
    toy(() => far.group.position.clone().setY(2.2), () => { flash = 1; sound.play("bell", { gain: 0.6 }); }, () => far.group);
    toy(() => guest?.position.clone().add(V(0, 0.5, 0)), () => { sound.play("toot", { gain: 0.5, rate: guest.userData.kind === "sub" ? 0.7 : 1.3 }); wobble(guest, 0.2); }, () => guest);
    for (const i of [0, 1, 2]) toy(() => gullAt[i], () => { flip[i] = 1; sound.play("gull"); }, 0.45);
    toy(() => ves?.group.localToWorld(ves.funnel.clone()), () => { toot(1.1); ves.rock.kick(0.15); }, 0.45);
    toy(() => ves?.group.localToWorld(V(ves.a + 0.8, DECK + 0.6, 0.4)), () => { sound.play("horn", { rate: 1.2, gain: 0.4 }); ves.rock.kick(0.2); ves.dip.kick(-0.4); }, 0.45);
    toy(() => ring.position.clone().setY(1.2), () => { sound.play("boing"); wobble(ring); }, () => ring);
    for (const s of [-1, 1]) toy(() => V(s * lay.legs, 2.2, 2.5), () => { sound.play("clank", { rate: 1.1, gain: 0.5 }); }, () => legsAt);
    // Where nothing of the game is, the harbour itself answers (answer.js); a touch there only ends the showing.
    touch.rest = { down: () => { touched = true; if (phase === "demo") { release(); phase = "play"; } } };
    /* What he should do now, by voice and hand (engine/guide.js): build the word, then pull the ring. The first try is his: the hand shows the container that comes next when he is quiet or has pulled wrong twice, and then the word is not all his. */
    let lead = null, telling = "", watched = 0;
    const nextOne = () => { const w = S.wanted(round), one = w.find((x) => x.tray === round.trays.indexOf(null)) || w[0]; return one ? items[one.id] : items.find((it) => it.at && !it.data.fixed && !R.fits(round, it.at.i)); };
    function guide() {
      if (phase === "demo" && touch.last !== watched) take(); // Whatever he touches while the app shows it: now it is his.
      const want = phase !== "play" || !met || (show && !touched) ? "" : !S.full(round) ? "build" : ringUp && !S.wanted(round).length ? "pull" : "";
      if (want === telling) return;
      lead?.done(); lead = null; telling = want;
      if (want === "pull") lead = app.guide.do({ say: "Pull the horn!", at: () => bigRing.position, after: 0.6, off: () => !!pipping || come.x < 0.9 });
      const fresh = met === "new"; if (want === "build") met = true; // The word is said at once when a ship has come, also one he has left half full.
      if (want === "build") lead = app.guide.do({
        say: ["build", round.word], key: "ship:build", after: fresh ? 0 : 0.3, due: fresh || !task.misses, show: false, off: () => !!cr.job || queue.length > 0,
        hop: () => { if (!lead.n && !lead.missed) return; const it = nextOne(); if (!it) return; it.y.kick(2.4); sound.letter(it.text); },
        at: () => { task.give(); const it = nextOne(); return it ? it.mesh.position.clone().add(V(0, CH / 2, 0.3)) : bigRing.position; },
      });
    }

    /* The three who wave: all of each in the picture, to the left of Pip, smaller where there is less room. */
    function crowd(time) {
      const { x, z } = lay.crowd, a = stage.spot(V(0, QUAY + 0.7, z))[0], per = stage.spot(V(1, QUAY + 0.7, z))[0] - a;
      const left = 10, right = Math.min(stage.wide - 10, stage.spot(V(lay.px - 0.4, QUAY + 0.5, lay.pz))[0]), k = Math.min(1, (right - left) / (4.3 * per));
      wavers.group.position.set(clamp(x, (left - a) / per + 2.15 * k, (right - a) / per - 2.15 * k), QUAY + Math.abs(Math.sin(time * 7)) * 0.12, z);
      wavers.group.scale.setScalar(k * Math.max(0.01, ease.back(cheering)));
      wavers.step(time);
    }
    // ---------- every picture ----------
    const gullAt = [V(), V(), V()], Q = V();
    const step = (dt, time) => {
      now = time;
      if (seen !== stage.wide + " " + stage.high && round) layout(true);
      for (const s of [...fleet]) {
        const rough = s.sailing ? 1 : 0, a = s.arrive;
        if (rough) { // Out to sea: she turns her bow to the horizon and gathers way; at the end she slips over it.
          const h = dt * (s.hurry ? 12 : 1);
          s.sailing = Math.min(1, s.sailing + dt * 2); s.out += h;
          s.yaw = 1.35 * ease.inOut(clamp(s.out / 2.2));
          const v = 0.5 + 2.7 * ease.in(clamp(s.out / 3.5));
          s.x += Math.cos(s.yaw) * v * h; s.z -= Math.sin(s.yaw) * v * h;
          if (s.out >= SAIL) { gone(s); continue; }
        } else if (a) {
          if (fleet.some((o) => o.hurry)) { s.group.visible = false; continue; } // Not before the other one is away.
          s.group.visible = true;
          a.t += dt;
          const k = clamp(a.t / a.long);
          s.x = a.from * (1 - ease.inOut(k));
          if (k >= 1) { s.x = 0; s.arrive = null; a.done(); }
        }
        if (s.tie && fleet.length === 1) { s.tie = false; s.moor.visible = true; film.play(0.25, (t) => s.sailing || (s.moor.scale.y = 0.05 + 0.95 * t)); }
        s.dip.step(dt); s.rock.step(dt);
        s.flag.rotation.y = Math.sin(time * (rough ? 9 : 4)) * 0.2;
        s.group.position.set(s.x, Math.sin(time * 1.25) * 0.018 + s.dip.x * 0.11 + rough * Math.abs(Math.sin(time * 4)) * 0.07 * s.sailing - Math.max(0, s.out - SAIL + 0.9) * 2.4, s.z);
        s.group.rotation.set(s.rock.x * 0.14 + Math.sin(time * 0.9) * 0.008, s.yaw, rough * Math.sin(time * 3.3) * 0.03 * s.sailing);
        s.group.updateMatrixWorld(true);
        for (let i = 0; i < s.n; i++) { const want = s.locked[i] ? 1 : s.shut[i] ? 0.82 : 0, was = s.k[i] ?? -1; if (Math.abs(want - was) > 0.001) { s.k[i] = was < 0 ? want : was + clamp(want - was, -dt * 6, dt * 6); s.lock(i, s.k[i]); } }
        if (rough && Math.random() < dt * 22) bits.puff(s.group.localToWorld(V(s.a - 0.1, 0.12, (Math.random() - 0.5) * 1.2)), 1, { color: W.PAINT.foam, size: 0.17, up: 0.3, wide: 0.7 });
        s.smoke -= dt;
        if (s.smoke < 0 && s.smokes) { s.smoke = rough ? 0.22 : 1.5; bits.add({ kind: "puff", p: s.group.localToWorld(s.funnel.clone()), v: V(-0.25, 0.7, 0), life: 1.9, big: rough ? 0.3 : 0.17, c: colour(W.PAINT.white) }); }
      }
      for (const s of fleet) if (s.rider) { s.rider.group.position.copy(s.rider.on).applyMatrix4(s.group.matrixWorld); s.rider.group.quaternion.copy(s.group.quaternion); s.rider.turns.position.y = s.rider.hop * s.rider.big; if (s.out < 1.5) { s.rider.turns.scale.setScalar(s.rider.big); inside(s.rider); } }
      if (passenger && !passenger.boarding) waiting(passenger);
      const R0 = lay.star[2], ppw = pin(starAt, lay.star[0], lay.star[1]);
      starAt.quaternion.copy(camQ); starAt.scale.setScalar(R0 / 0.6 / ppw);
      let wet = false;
      for (let i = 0; i < 9; i++) { const it = items[i]; if (it?.buoy) { wet = true; buoys.set(i, it.mesh.position.x, it.mesh.position.y + 0.07, it.mesh.position.z, it.buoy); } else buoys.set(i, 0, -9, 0, 0); }
      buoys.mesh.visible = wet;
      for (const it of fleet.flatMap((s) => (s.cargo === items ? [] : s.cargo || [])).concat(items)) {
        it.size.step(dt); it.y.step(dt); it.wig.step(dt); it.nod.step(dt);
        it.mesh.scale.setScalar(it.size.x);
        if (it.mode !== "seat") continue;
        it.blend.multiplyScalar(Math.exp(-dt * 16));
        seat(it, it.at, it.mesh.position).add(it.blend);
        it.mesh.position.y += Math.max(0, it.y.x * 0.12);
        const g = it.at?.ves.group;
        it.mesh.rotation.set((g ? g.rotation.x : 0) + it.nod.x * 0.3, g ? g.rotation.y : it.wig.x * 0.12, (g ? g.rotation.z : 0) + it.wig.x * 0.05);
        if (!g) it.mesh.position.x += it.wig.x * 0.035;
      }
      crane(dt);
      dangle(dt);
      guide();
      shine(time);
      // A tap that came while the last container was still on its way.
      if (due) { if (ready()) yank(); else if (phase !== "play" || !S.full(round)) due = false; }
      // The friends on the quay: up with a bounce, down again when the ship has gone.
      cheering = phase === "show" || phase === "leave" ? Math.min(1, cheering + dt * 3) : Math.max(0, cheering - dt * 5);
      wavers.group.visible = cheering > 0;
      if (cheering > 0) crowd(time);
      // The horn swings out when every frame has its container and sways.
      const full = !!round && S.full(round) && !onItsWay() && (phase === "play" || phase === "go");
      out.to = full ? 1 : 0; out.step(dt); pull.step(dt);
      const t = tip(), len = mix(0.2, 0.55, clamp(out.x)) + pull.x * 0.45, sway = full ? Math.sin(time * 3.1) : Math.sin(time * 2) * 0.2;
      horn.arm.rotation.y = -(1 - out.x) * (Math.PI / 2);
      horn.rope.position.set(t.x - lay.mx, t.y, t.z); horn.rope.scale.y = Math.max(0.05, len); horn.rope.rotation.z = sway * 0.16;
      horn.handle.position.set(t.x - lay.mx + Math.sin(sway * 0.16) * len, t.y - len, t.z);
      horn.handle.rotation.z = sway * 0.22 + pull.v * 0.02;
      horn.handle.scale.setScalar(mix(0.6, 1, clamp(out.x)));
      if (rim.visible && rim.userData.on) {
        const on = rim.userData.on;
        if (on.mesh) { rim.position.copy(on.mesh.position); rim.rotation.copy(on.mesh.rotation); } else { frameAt(ves, on.frame, rim.position); rim.rotation.set(0, 0, 0); }
        rim.scale.setScalar(1 + Math.sin(time * 8) * 0.035); rim.position.z += 0.3;
      }
      // Something on the quay is always a little restless.
      if (phase === "play" && (breathe += dt) > 3.4) { breathe = 0; const loose = items.filter((x) => !x.at && x.mode === "seat"); if (loose.length) loose[Math.floor(Math.random() * loose.length)].wig.kick(2.2); else if (full) pull.kick(2); }
      if (skyAt && time > skyAt) { skyAt = 0; hang(); }
      crane2.step(time); clouds.step(time); halo.show(ringUp).step(dt);
      flash = Math.max(0, flash - dt);
      far.beam.rotation.y = time * 0.7;
      far.lamp.scale.setScalar(1 + Math.sin(flash * 20) * 0.5 * flash);
      for (let i = 0; i < 3; i++) {
        const a = time * (0.34 + i * 0.05) + i * 2.3;
        flip[i] = Math.max(0, flip[i] - dt * 1.3);
        const at = gullAt[i].set(Math.sin(a) * (3.6 + i) - 0.5, 3 + i * 0.45 + Math.sin(a * 2.3) * 0.3 + Math.sin(flip[i] * Math.PI) * 1.2, -5.4 + Math.cos(a) * 1.6 - i * 0.4);
        const yaw = gullsGo ? 0 : Math.atan2(Math.sin(a) * 1.6, Math.cos(a) * (3.6 + i));
        if (gullsGo) { const s = gullsGo.ship; Q.set(s.x * 0.8 - 2 + i * 1.6 + Math.sin(time * 2 + i) * 0.4, 2.55 + i * 0.3 + Math.sin(time * 3 + i) * 0.25, s.z + 1.5 - i * 0.4); gullsGo.t = Math.min(1, gullsGo.t + dt * 1.2); at.lerp(Q, gullsGo.t); }
        gulls.set(i, at, yaw, Math.sin(time * (gullsGo ? 13 : 7) + i * 2) * 0.55 - 0.1, 1 + flip[i] * 0.3 + (gullsGo ? gullsGo.t * 0.8 : 0));
      }
      if (guest) {
        const kind = guest.userData.kind;
        if (kind === "tug") guest.position.set(((time * 0.35 + 4) % 18) - 9, Math.sin(time * 1.3) * 0.05, -4.2);
        else if (kind === "sub") guest.position.set((lay.upright ? -0.9 : (ves?.a ?? -2) - 1.8) + Math.sin(time * 0.12) * 0.7, -0.55 + clamp(Math.sin(time * 0.45) * 2 + 1.1) * 0.6, -6.2);
        else guest.position.set(((time * 0.22 + 6) % 20) - 10, Math.sin(time * 1.1 + 2) * 0.04, -5.2);
      }
    };
    stage.steps.add(step);
    await new Promise((built) => next("first", built));

    return {
      /* What stands there now, for the plays in tests/plays. */
      see: () => ({ phase, round, items, goal, ship: ves, passenger, held, fleet, root, rim, starAt, star: lay.star, spot: lay.spot, queue: queue.length + (cr.job ? 1 : 0), mid: (id) => items[id].mesh.position.clone().add(V(0, CH / 2, 0.36)), knob: knob(), ring: bigRing, ringUp, ringSize: rings[2], wavers: wavers.group, lamps: lamps.mesh, bell: V(lay.mx, lay.arm, -0.45), hull: ves.group.localToWorld(V((ves.a + ves.b) / 2, 0.45, 0.8)), frame: (i) => frameAt(ves, i).add(V(0, CH / 2, 0)), pip }),
      close() {
        closed = true;
        stage.steps.delete(step);
        offs.forEach((f) => f());
        for (const it of items) it.off();
        air.stop(); motor.stop();
        pip.close(); goal.close(); bits.close(); // Everything else is freed with the place (stage.free).
      },
    };
  },
};
