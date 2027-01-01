/* The roller coaster: a matching game for the ear. A passenger sits in the train (a cat). Three things wait on the platform; he hears them and gets into the free seat
   the one that belongs to the cat: the same first sound, a rhyme, the same last sound, by the level of "ear". No word is ever written. The rule is spoken every time
   ("Which one rhymes with … cat?"); each of the three says its name;
   a tap names a thing and steps it forward, a second tap or a pull seats it; then he hears the two names side by side. The hand, and help when he is quiet: engine/guide.js.
   After three pairs he pulls the golden lever and rides them round. The star makes the coaster grow by one piece for good, lowered into place by a crane.
   Sounds used: wheee, chain, roll, wind, ratchet, lock, click, wood, boing, bell, flap, puff, tap, splash, whoosh, brake, toot, yip, lever, clunk, thud, crane, sparks, tada, pop, hiss. */
import { Box3, Group, Matrix4, Mesh, Object3D, Vector3 } from "../engine/three.js";
import { Bits } from "../engine/bits.js";
import { Carry, around } from "../engine/carry.js";
import { C, like } from "../engine/colors.js";
import { OPENING, askEar } from "../engine/ears.js";
import { Goal } from "../engine/goal.js";
import { Many } from "../engine/many.js";
import { Spring, clamp, ease, mix } from "../engine/move.js";
import { Pip } from "../engine/pip.js";
import { Part, ball, brick } from "../engine/shape.js";
import { Halo } from "../engine/fly.js";
import { Task } from "../engine/task.js";
import { make } from "../engine/thing.js";
import { BAR, CARS, G, GAP, PIECES, PIVOT, SEAT, WHEELS, aheadRails, baked, bakedBut, bar, car, coat, layout, nose, piece, ride, wheel } from "./coaster-track.js";
import { ahead, crane, high, lever, world } from "./coaster-world.js";

const M = new Matrix4(), N = new Matrix4(), X = new Vector3(), Y = new Vector3(), Z = new Vector3(), V = (...a) => new Vector3(...a), SINK = 4.2; // How far the station goes down into the ground when the view opens.

/* The ride's camera: mostly on the rail ahead of the train, looking back at them, rolling two thirds of the way; three times near and beside. It always glides. */
const UP = new Vector3(0, 1, 0), FRONT = new Vector3(0, 0, 1), FOV = 30, turned = (a) => Math.atan2(Math.sin(a), Math.cos(a)), pose = () => ({ p: new Vector3(), t: new Vector3(), u: new Vector3(0, 1, 0), fov: FOV });
// Where each picture from beside is taken from, and how high the camera swings on the way.
const BOW = { lift: 6, loop: 5, splash: 3 }, SIDES = { lift: V(-0.25, 0.06, -1).normalize(), liftTall: V(-0.75, 0.06, -1).normalize(), loop: V(0.14, 0.03, 1).normalize(), splash: V(-0.74, 0.2, 0.65).normalize() };
function rideCamera({ stage, root, nodes, station, track }) {
  const c = stage.camera, A = pose(), B = pose(), now = pose(), mid = V(), right = V(), eye = pose().p;
  const drops = new Many(new Part().add(ball(1, 8), like(C.foam, { r: 0.05, m: 0.3, g: 0.1 })).build(), stage.paint.solid, 14); // Drops at the edges.
  drops.frustumCulled = false; drops.visible = false; root.add(drops);
  let shot = "home", from = "home", k = 1, open = 0, wider = 0, bump = 0, shaken = false, wet = 9, peak = 0;
  function place(name, out, r) {
    const tr = track(), a = stage.wide / stage.high, tall = a < 1, T = Math.tan((FOV * Math.PI) / 360);
    out.u.copy(UP); out.fov = FOV;
    if (name === "home") { // Where the station is looked at from.
      c.fov = FOV; const v = station(), h = Math.max(60, stage.high - stage.room.top - stage.room.bottom), far = v.h / (2 * T * (h / stage.high)), cp = Math.cos(v.pitch);
      out.t.set(...v.at); out.p.set(Math.sin(v.yaw) * cp, Math.sin(v.pitch), Math.cos(v.yaw) * cp).multiplyScalar(far).add(out.t);
    } else if (name === "chase") { // On the rail, a car and a half ahead, looking back.
      const up = tr.ranges.lift[1], top = clamp(1.5 - Math.abs(r.s - 1.6 - up) / 4); // Over the top, Pip in the middle.
      const wide = clamp((a - 0.6) / 1.5), f = tr.frame(r.s + CARS[0] + 1.2 + mix(3.8, 2.4, wide)), g = tr.frame(r.s + mix(0.9, -0.3, wide) + 1.1 * top);
      out.p.copy(f.p).addScaledVector(f.u, clamp(3 - 0.7 * (f.p.y - g.p.y), 1.5, 3)).addScaledVector(right.copy(f.z).lerp(FRONT, open), mix(2.3, 3.2, wide) + 3 * open); // Over Pip, seats side; further out where Pip would fill the picture.
      out.t.copy(g.p).addScaledVector(g.u, 0.9);
      out.u.multiplyScalar(1 / 3).addScaledVector(g.u, 2 / 3).normalize();
      out.fov = mix(37, 28, wide) + wider;
    } else { // Beside it, near.
      const d = SIDES[name === "lift" && tall ? "liftTall" : name]; right.crossVectors(UP, d).normalize();
      let lo = 1e9, hi = -1e9, low = 1e9, top = -1e9, back = 0;
      for (const o of nodes) { const x = o.position.dot(right); lo = Math.min(lo, x); hi = Math.max(hi, x); low = Math.min(low, o.position.y); top = Math.max(top, o.position.y); back += o.position.dot(d) / 4; }
      mid.copy(right).multiplyScalar((lo + hi) / 2).addScaledVector(d, back); mid.y = (low + top) / 2; // Its middle.
      const far = clamp((Math.max(hi - lo + 2.6, 7) * (tall ? name === "lift" ? 0.96 : 0.82 : 1.25)) / (2 * T * a), name === "splash" ? 9.5 : 11, name === "loop" && !tall ? 15 : 32), [from_, to] = tr.ranges.loop;
      out.t.copy(mid).y += 0.7;
      if (name === "loop" && r.s - 1.6 < to) out.t.y = mix(out.t.y, (tr.frame(mix(from_, to, 0.5)).p.y + tr.frame(from_).p.y) / 2 + 0.5, tall ? 0.7 : 0.25); // The whole loop.
      out.p.copy(out.t).addScaledVector(d, far); out.p.y = Math.max(out.p.y, high(out.p.x, out.p.z) + 1.1);
    }
    return out;
  }
  const want = (r) => { const R = track().ranges, s = r.s - 1.6, at = (n, a, b) => s > R[n][0] + a && s < R[n][1] + b; return r.end - r.s < 3.6 ? "home" : at("lift", 1.5, -4.2) ? "lift" : s > R.loop[0] - 2.8 && s < R.corkscrew[1] - 3 ? "loop" : at("splash", -6.5, 9) ? "splash" : "chase"; };
  return {
    shot: () => shot,
    home: () => shot === "home" && k >= 1,
    /** Where the camera is, as seen from a car: for those who turn to it. */
    look: (o, v) => o.worldToLocal(v.copy(c.position)),
    follow(dt, r) {
      const R = track().ranges, s = r.s - 1.6, next = want(r);
      if (next !== shot) { from = k < 0.5 ? from : shot; shot = next; k = 0; if (next === "splash" && track().has("splash")) wet = 0; }
      k = Math.min(1, k + dt / 0.6);
      open += ((track().has("loop2") && s > R.loop2[0] - 6 && s < R.loop2[1] - 6 ? 1 : 0) - open) * Math.min(1, dt * 6); // Second loop: in front of the legs.
      peak += ((s > R.lift[1] - 3.5 && s < R.top[1] - 1 ? 1 : 0) - peak) * Math.min(1, dt * 3); // At the top: a wide look at all of it,
      wider += ((s > R.lift[1] && s < R.drop[1] + 4 ? 8 : 0) + 6 * peak - wider) * Math.min(1, dt * 4); // and the drop keeps the view open.
      if (!shaken && s > R.drop[1] - 1.5) { shaken = true; bump = 0.4; }
      bump = Math.max(0, bump - dt);
      const e = ease.inOut(k), arc = Math.sin(Math.PI * e);
      place(from, A, r); place(shot, B, r);
      now.p.lerpVectors(A.p, B.p, e); now.t.lerpVectors(A.t, B.t, e); now.u.lerpVectors(A.u, B.u, e).normalize(); now.fov = mix(A.fov, B.fov, e);
      now.p.y += arc * (BOW[from] || 0 || BOW[shot] || 1.5); // Over the rails on the way, never through them.
      const jolt = Math.sin(bump * 22) * bump * 0.2; now.p.y += jolt + peak * 1.2; now.t.y += jolt;
      this.put(now);
      const under = shot === "splash" && track().has("splash");
      wet += dt; drops.visible = under && wet > 0.45 && wet < 2;
      if (drops.visible) {
        M.identity().lookAt(now.p, now.t, now.u); const h = Math.tan((now.fov * Math.PI) / 360), w = h * (stage.wide / stage.high);
        for (let i = 0; i < 14; i++) { const t = wet - 0.45 - (i % 5) * 0.07, big = t < 0 ? 0 : Math.min(1, t * 9) * clamp(1.5 - wet * 0.75) * (0.009 + (i % 3) * 0.006) * Math.min(1, h / w + 0.4) * (w / h) ** 0.4;
          const x = (i % 2 ? 1 : -1) * w * (0.93 - ((i * 7) % 5) * 0.035), y = h * ((((i * 37) % 14) / 14) * 1.7 - 0.85) - t * t * 0.03;
          drops.setMatrixAt(i, N.makeScale(big, big * 1.4, big * 0.5).setPosition(x, y, -1).premultiply(M)); }
        drops.position.copy(now.p); drops.instanceMatrix.needsUpdate = true;
      }
    },
    put({ p, t, u, fov }) {
      const h = Math.max(60, stage.high - stage.room.top - stage.room.bottom), far = eye.subVectors(p, t).length();
      c.up.copy(u); c.fov = fov;
      stage.look({ at: [t.x, t.y, t.z], w: 0.001, h: (far * 2 * Math.tan((fov * Math.PI) / 360) * h) / stage.high, yaw: Math.atan2(eye.x, eye.z), pitch: Math.asin(clamp(eye.y / far, -1, 1)) }, true);
    },
    /** The view as it always is. */
    end() { c.up.copy(UP); c.fov = FOV; c.updateProjectionMatrix(); shot = from = "home"; k = 1; open = wider = bump = 0; shaken = false; wet = 9; peak = 0; drops.visible = false; },
  };
}

export default {
  id: "coaster", skills: ["ear"],
  ahead: (how, { keep }) => Promise.all([ahead(), aheadRails(keep.own("gus").coaster || 0)]),
  async open(app) {
    const { stage, touch, sound, keep, film } = app, S = stage.paint.solid, own = keep.own("gus"), side = () => stage.wide > stage.high * 1.1;
    // The fair and the rail are made beside the page.
    const [place, first] = await Promise.all([world(stage), baked(own.coaster || 0)]), root = place.group;
    stage.show(place);
    const bits = new Bits(stage), off = [], runs = new Set(), loops = new Set(), w = {};
    let over = false, busy = true, asked = 0, phase = "come", mode = "station", tray = null, q = null, run = null, held = false, nudge = 0, turn = 0, roll = 0, mine = 0, lead = null, telling = false;
    // What waited when he left never goes on.
    const on = async (p) => { const v = await p; if (over) throw Object.assign(new Error("gone"), { left: true }); return v; };
    let shouted = 1, rate = 1, goOn = null, hurried = null; // After the train is back a touch brings him on: everything that is shown runs fast.
    const play = (s, f, c = ease.inOut) => on(new Promise((done) => { let t = 0; const tick = (dt) => { t = Math.min(1, t + (dt * rate) / s); f?.(c(t)); if (t >= 1) { runs.delete(tick); done(); } }; runs.add(tick); }));
    let talk = 0; // Counts what was said, so that a sentence in two pieces stops when something else is said.
    const voice = { say: (line, how) => (talk++, sound.say(line, how)) }, wait = (s) => play(s), say = (line, how) => on(voice.say(line, how));
    const solid = (part, to = root, shade) => { const m = new Mesh(part.build(undefined, shade), S); m.castShadow = m.receiveShadow = true; to.add(m); return m; };
    const drop = (m) => { m.removeFromParent(); m.geometry.dispose(); };

    // ---------- the rail and the train ----------
    const laid = (s) => { const m = new Mesh(s.rails, S); m.castShadow = m.receiveShadow = true; root.add(m); return m; };
    let n = own.coaster || 0, track = layout(n), rails = laid(first), at = track.home;
    const nodes = CARS.map(() => { const o = new Object3D(); root.add(o); return o; }), give = CARS.map(() => new Spring(0, 2.6, 0.3)), bars = [0, 1, 2].map(() => new Spring(BAR.open, 2.2, 0.55));
    const rows = (part, k, cast = true) => { const m = new Many(part.build(), S, k); m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; root.add(m); return m; };
    const bodies = rows(car(), 3), arms = rows(bar(), 3, false), wheels = rows(wheel(), 16, false);
    solid(nose(), nodes[0]);
    const links = 90, chain = rows(new Part("Track").add(brick(0.2, 0.08, 0.16), like(C.iron, { r: 0.35, m: 0.8 })), links, false);
    const fr = track.frame(0), f0 = track.frame(0), f1 = track.frame(0);
    function drawChain(move = 0) {
      const [a] = track.ranges.rise, b = track.ranges.lift[1], step = (b - a) / links;
      for (let i = 0; i < links; i++) { track.frame(a + i * step + (move % step), fr); N.makeBasis(fr.t, fr.u, fr.z).setPosition(X.copy(fr.p).addScaledVector(fr.u, -0.19)); chain.setMatrixAt(i, N); }
      chain.instanceMatrix.needsUpdate = true;
    }
    drawChain();
    function drawTrain() {
      nodes.forEach((o, i) => {
        const s = at + CARS[i]; track.frame(s - 0.8, f0); track.frame(s + 0.8, f1); track.frame(s, fr);
        X.subVectors(f1.p, f0.p).normalize(); Y.copy(fr.u).addScaledVector(X, -X.dot(fr.u)).normalize(); Z.crossVectors(X, Y);
        o.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z)); o.position.copy(fr.p).multiplyScalar(2).add(f0.p).add(f1.p).multiplyScalar(0.25).addScaledVector(Y, give[i].x); o.updateMatrix();
        WHEELS.forEach(([x, y, z], k) => wheels.setMatrixAt(i * 4 + k, N.makeRotationZ(-roll).setPosition(x, y - give[i].x, z).premultiply(o.matrix)));
        if (i) { bodies.setMatrixAt(i - 1, o.matrix); arms.setMatrixAt(i - 1, N.makeRotationX(bars[i - 1].x).setPosition(...PIVOT).premultiply(o.matrix)); }
      });
      for (const m of [bodies, arms, wheels]) m.instanceMatrix.needsUpdate = true;
    }
    const move = (to) => { roll += (to - at) / 0.15; at = to; };
    drawTrain();
    const pip = new Pip(app, { up: nodes[0], at: [0, 0.47, 0.05], yaw: 0.25, size: 1.25 });
    if (own.stars.includes("coaster")) pip.star();

    // ---------- things ----------
    /* A thing of a word, turned so that it is known at once, and of the size of a seat. */
    const made = new Set(); // Who is still on the way when he leaves is let go too.
    async function toy(word) {
      const it = await make(word, S); if (over) { it.free(); return on(new Promise(() => {})); } made.add(it); const g = it.group, mesh = new Group(); g.rotation.y = (-(it.spec.view?.[0] ?? 20) * Math.PI) / 180; mesh.add(g); mesh.updateMatrixWorld(true);
      const box = new Box3().setFromObject(mesh), size = box.getSize(V()), k = Math.min(1.16 / size.x, 1.12 / size.y, 1.25 / size.z);
      g.scale.setScalar(k); g.position.set((-(box.min.x + box.max.x) / 2) * k, -box.min.y * k, (-(box.min.z + box.max.z) / 2) * k);
      const big = Math.min(1.55, 1.32 / (size.x * k));
      return { word, it, mesh, high: size.y * k, big, front: clamp(Math.min(1.52 / (size.x * k * big), 1.6 / (size.y * k * big)), 1.16, 1.24) };
    }
    const act = (o) => { if (o.it.spec.sound) sound.play(o.it.spec.sound, { gain: 0.45 }); o.acting++; film.play(o.it.spec.long || 2, (t) => o.it.spec.act?.(o.it.parts, t), (t) => t).then(() => o.acting--); };
    const hop = (o, high = 0.45) => { const y = o.mesh.position.y; return film.play(0.45, (t) => (o.mesh.position.y = y + Math.sin(Math.PI * t) * high), (t) => t); };
    // Who sits in the train: { word, it, mesh, seat: 0 left | 1 right, car, y, lean }.
    let riders = [];
    const sit = (o, c, seat) => { nodes[c].add(o.mesh); o.mesh.position.set((seat ? 1 : -1) * SEAT.x, SEAT.y, 0.04); o.mesh.rotation.set(0, 0, 0); o.mesh.scale.setScalar(1); const r = Object.assign(o, { car: c, seat, up: new Spring(0, 1.8, 0.4), lean: new Spring(0, 1.4, 0.4), face: new Spring(0, 1.2, 0.8), peek: new Spring(0, 1.6, 0.7), busy: false, acting: 0 }); riders.push(r); return r; };
    const passenger = (c) => riders.find((r) => r.car === c && !r.seat);
    const spotOf = (o, y = 0.5) => o.mesh.localToWorld(V(0, y, 0));

    // ---------- the star ----------
    let goal = null;
    const hang = () => { goal = w.goal = new Goal(app, { up: root, at: [0, 0, 0], size: 0.9, bits, of: ["gus", "coaster"] }); goal.group.traverse((o) => o.isMesh && !o.userData.name && (o.userData.name = "Star")); layStar(); };
    const layStar = () => { const [x, y, z, k] = !side() ? [1.35, 4.85, -0.4, 1.15] : stage.wide / stage.high > 1.7 ? [5.1, 3.2, 0, 1.15] : [3.6, 4.3, 0, 1.05]; goal.group.position.x = x; goal.at0 = y; goal.group.position.z = z; goal.group.scale.setScalar(k); };
    hang();

    // ---------- the camera ----------
    const station = () => stage.fit(side() ? [[-3.3, -0.35, 2.4, 3.3, 1.7, 3.3], [-1.45, 1.1, -0.6, 3.1, 2.75, 0.7], stage.wide / stage.high > 1.7 ? [4.4, 2.6, -0.2, 5.8, 3.9, 0.2] : [2.9, 3.7, -0.2, 4.3, 4.9, 0.2]] : [[-2.22, -0.8, 2.8, 2.22, 1.7, 3.3], [-1.3, 1.1, -0.6, 2.1, 2.75, 0.7], [0.7, 4.2, -0.6, 2.05, 5.55, -0.3], [-1, 6, -1, 1, 6.6, -1]], { pitch: 0.22 });
    stage.look(station(), true);
    const cam = rideCamera({ stage, root, nodes, station, track: () => track });

    // ---------- what is on the platform ----------
    const home = (i) => (side() ? [(i - 1) * 2.45, 0.02, 2.85] : [(i - 1) * 1.55, 0.02, 3.0]);
    const slotAt = [SEAT.x, 1 + SEAT.y, 0.04];
    let seat = null, choose = null;
    /* The one he has tapped stands in front, a little bigger, and leans toward the free seat twice, which lights up. */
    let front = null, leaning = 9, lit = 0, leftover = null;
    const spot = (it) => { const [x, y, z] = home(it.i); return it === front ? [side() ? x : x * 0.9, y, z + (side() ? 0.12 : 0.62)] : [x, y, z]; };
    const stand = (it) => { const old = front; front = it; leaning = 9; for (const x of [old, it]) if (x && !x.gone && !x.slot && !x.held) { x.home.set(...spot(x)); tray.send(x, x.home); } };
    const lean = () => { leaning = 0; sound.play("tap", { gain: 0.2, rate: 1.4 }); };
    const seatIt = (it) => { tray.lay(it, seat); it.y.kick(7); sound.play("boing", { gain: 0.35 }); };
    const halo = new Halo(app, root, { r: 0.72, paint: like(C.gold, { g: 0.9 }) }); // The kit's ring of light, stood up behind the free seat.
    halo.at([slotAt[0], slotAt[1] + 0.6, slotAt[2] - 0.42]).mesh.rotation.x = Math.PI / 2;
    /* The rule, every time: how to choose, a breath, and the passenger's name, while it hops and the seat beside it glows. open: he may choose once the beginning is said. */
    async function rule(p, open) {
      lit = 4; const begin = voice.say(OPENING.lines[q.do]), my = talk;
      await Promise.race([begin, wait(2.5)]); if (over) return false;
      open?.(); if (talk !== my) return false;
      await wait(0.15); if (talk !== my) return false;
      hop(p); act(p); lit = 1.8; give[p.car].kick(-0.8); await say(p.word);
      return talk === my + 1;
    }
    // The first time three stand there: the rule, and then each of them hops and says its name. He need not wait for them.
    async function tell(p, items, open) {
      telling = true;
      if (await rule(p, open)) for (let i = 0, my = talk; i < items.length; i++) { await wait(0.15); if (talk !== my || busy || front) break; tray.hop(items[i], 2.4); await on(sound.say(items[i].name)); }
      telling = false;
    }
    // Why: the two names side by side, slowly.
    async function why(p, it) { hop(p); act(p); await say(p.word, { slow: true }); await wait(0.15); act(it.o); it.y.kick(3); await say(it.name, { slow: true }); await wait(0.1); }
    const gone = (e) => { if (!e.left) throw e; };
    function platform(things, car) {
      tray = new Carry(app, { up: root, toward: V(...slotAt), off: () => busy, sound: "wood", 
        pick: (it) => { touched(); nudge = -3; it.again = front === it; act(it.o); if (it.again) return; if (front) stand(null); it.said = voice.say(it.name); },
        tap: (it) => { if (it.again) return seatIt(it); stand(it); it.said?.then(() => front === it && !busy && lean()); }, // After its name.
        drop: (it, s) => {
          if (!s) { // Pulled a good way toward the seat is enough; less is like a tap.
            const h = home(it.i), far = (x, y, z) => Math.hypot(x - slotAt[0], y - slotAt[1], z - slotAt[2]);
            if (!busy && far(it.x.x, it.y.x, it.z.x) < 0.65 * far(...h)) return seatIt(it);
            stand(it); return it.said?.then(() => front === it && !busy && lean());
          }
          front = null; if (busy) return tray.home(it); busy = true; choose?.(it);
        } });
      seat = tray.slot({ name: "seat", at: slotAt, wide: 1.1 });
      w.tray = tray;
      return things.map((o, i) => { const it = tray.add({ name: o.word, mesh: o.mesh, home: home(i), high: o.high / 2, scale: o.big }); it.o = o; it.i = i; it.coming = true; return it; });
    }
    // They come onto the platform: one hops, one rolls in, one waddles.
    async function arrive(items) {
      sound.play("steps", { gain: 0.4 });
      await play(0.75, (t) => items.forEach((it, i) => {
        const k = ease.out(clamp(t * 1.25 - i * 0.12)), h = home(it.i), from = h[0] + 7.5 + i; it.x.set(mix(from, h[0], k)); it.z.set(h[2]);
        it.y.set(h[1] + (i === 0 ? Math.abs(Math.sin(k * Math.PI * 4)) * 0.6 * (1 - k * 0.7) : i === 2 ? Math.abs(Math.sin(k * Math.PI * 7)) * 0.16 * (1 - k) : 0));
        it.a.set(i === 1 ? (1 - k) * Math.PI * 4 : i === 2 ? Math.sin(k * Math.PI * 7) * 0.25 * (1 - k) : 0);
      }), (t) => t);
      for (const it of items) { it.coming = false; it.a.set(0); }
    }
    // The ones not chosen hop off again.
    async function leave(items) {
      for (const it of items) it.gone = true;
      const from = items.map((it) => it.mesh.position.clone());
      await play(0.6, (t) => items.forEach((it, i) => { const m = it.mesh, s = from[i].x < 0 ? -1 : 1; m.position.set(from[i].x + s * t * 5, from[i].y + Math.abs(Math.sin(t * Math.PI * 3)) * 0.4, from[i].z); m.scale.setScalar(items[i].o.big * (1 - ease.in(t)) + 0.001); }), (t) => t);
      for (const { o } of items) { o.it.free(); made.delete(o.it); }
    }

    // ---------- touch ----------
    const hurry = () => { if ((phase === "back" || phase === "star" || phase === "crane") && rate === 1) { rate = 6; hurried?.(); } };
    const touched = () => { mine++; hurry(); };
    const near = (p, r) => { const a = stage.spot(p), b = stage.spot(p.clone().addScaledVector(stage.camera.up, r)); return Math.hypot(a[0] - b[0], a[1] - b[1]); };
    // The one who asks is the only thing in his seat: where nothing else is, the whole of his box is him, also over his head.
    for (const c of [1, 2, 3]) off.push(touch.add({ at: () => passenger(c) && spotOf(passenger(c), 0.55), off: () => busy || !passenger(c), box: () => around(stage, passenger(c)?.mesh, spotOf(passenger(c), 0.55)), shape: () => passenger(c).mesh, whole: true, first: true, down: () => { touched(); const p = passenger(c); hop(p); act(p); give[c].kick(-1); if (phase === "ask" && c === w.k + 1) rule(p).catch(gone); else voice.say(p.word); } }));
    for (const c of [1, 2, 3]) off.push(touch.add({ at: () => { const r = riders.find((x) => x.car === c && x.seat); return r && spotOf(r, 0.55); }, off: () => busy, box: () => { const r = riders.find((x) => x.car === c && x.seat); return around(stage, r?.mesh, r && spotOf(r, 0.55)); }, shape: () => riders.find((x) => x.car === c && x.seat).mesh, down: () => { const r = riders.find((x) => x.car === c && x.seat); touched(); hop(r); act(r); voice.say(r.word); } }));
    off.push(touch.add({ at: () => nodes[0].localToWorld(V(1.2, 0.5, 0.6)), off: () => mode !== "station", reach: () => near(nodes[0].position, 0.7), down: () => { touched(); sound.play("toot", { gain: 0.5 }); give[0].kick(-1.6); pip.laugh(); } }));
    // On the ride the thing he touches does its own act; Pip's car whistles (Pip laughs by themselves).
    for (const c of [1, 2, 3]) for (const seat of [0, 1]) { const who = () => riders.find((x) => x.car === c && x.seat === seat); off.push(touch.add({ at: () => who() && spotOf(who(), 0.55), off: () => mode !== "ride", box: () => around(stage, who()?.mesh, who() && spotOf(who(), 0.55)), shape: () => who().mesh, first: true, down: () => { const r = who(); r.up.kick(3); act(r); bits.spark(spotOf(r, 1), 5); } })); }
    off.push(touch.add({ at: () => nodes[0].localToWorld(V(1.2, 0.4, 0)), off: () => mode !== "ride", reach: () => near(nodes[0].position, 0.5), down: () => { sound.play("toot", { gain: 0.6 }); give[0].kick(-1.6); } }));
    // Add the rest of the fair as the gate opens. A fast exit must leave no toys on the next screen.
    const all = film.wait(0.01).then(async () => {
      if (over) return;
      await place.finish();
      if (over) return;
      for (const t of place.toys) off.push(touch.add({ at: t.at, off: () => mode === "ride", reach: () => near(t.at(), 0.45), down: () => { touched(); t.tap(); sound.play(t.sound, { gain: 0.45, rate: t.rate || 1 }); bits.spark(t.at(), 4); if (!sound.talking) sound.say(t.name); } })); // On the ride every touch is hurrah.
    });
    all.catch((error) => { if (!over) console.warn("Coaster scenery could not open", error); });
    // Anywhere else: a sparkle. On the ride: hurrah, a little quicker, and a resting finger throws sparks.
    // (The ride is never over sooner than eight seconds.)
    touch.rest = { down: (p) => { held = true; touched(); if (mode === "ride") { if (run && !run.quick && run.time > 2) { run.quick = true; run.pace *= clamp((run.seconds - 2) / 6.3, 1, 1.45); } shout(); pip.hop(2.5); for (const r of riders) r.up.kick(1.6); return sound.play("sparks", { gain: 0.5 }); } const d = stage.camera.getWorldDirection(V()), q2 = p.across(stage.camera.position.clone().addScaledVector(d, 14)); bits.spark(q2, 7); sound.play("tap", { gain: 0.35, rate: 1.1 + Math.random() * 0.3 }); }, up: () => (held = false) };

    // ---------- the lever ----------
    const lev = lever(S), pull = new Spring(-0.55, 2, 0.45);
    let pulled = null, sunk = new Spring(-3, 1.3, 0.7), pulling = false;
    lev.group.visible = false; root.add(lev.group);
    const go = () => { if (phase !== "lever" || busy) return; busy = true; lead?.done(); pull.to = 0.85; sound.play("lever"); pulled?.(); };
    const far = (from) => clamp(stage.high - from - 10, 30, 90); // How far he pulls: as far as there is screen under the knob.
    off.push(touch.add({ at: () => lev.knob(), off: () => phase !== "lever" || busy, box: () => around(stage, lev.group, lev.knob()), shape: () => lev.group, first: true, down: () => { touched(); pulling = true; sound.play("click", { gain: 0.5 }); }, move: (p) => { pull.to = clamp(-0.55 + (p.y - p.from[1]) / far(p.from[1]), -0.55, 0.85); if (pull.to > 0.3) go(); }, up: () => { pulling = false; if (!busy) pull.to = -0.55; }, tap: () => go() }));

    // ---------- every picture ----------
    let felt = 1;
    const last = nodes.map((o) => ({ p: o.position.clone(), v: V(), a: V() }));
    const step = (dt, time) => {
      if (mode === "station") { stage.look(station()); if (goal) layStar(); } // The screen may be turned at any time.
      if (goal) goal.group.visible = mode !== "ride";
      for (const s of [...give, ...bars, pull, sunk]) s.step(dt);
      for (const f of runs) f(dt, time);
      drawTrain();
      place.train.copy(nodes[1].position);
      if (tray) {
        for (const it of tray.items) { if (it.gone) continue; if (!it.coming) { it.home.set(...spot(it)); it.scale = mix(it.scale, it.slot ? 1 : it.o.big * (it === front ? (side() ? 1.17 : it.o.front) : 1), Math.min(1, dt * 9)); } }
        tray.step(dt);
        if (front && !front.gone && !front.slot && !front.held && !busy) {
          const u = (leaning += dt) / 0.6, k = u < 2 ? Math.sin(Math.PI * (u % 1)) ** 2 : 0, m = front.mesh; // Twice.
          X.set(...slotAt).sub(m.position); const flat = Math.hypot(X.x, X.z) || 1; m.position.addScaledVector(X, 0.3 * k); m.rotation.x += (X.z / flat) * 0.55 * k; m.rotation.z -= (X.x / flat) * 0.55 * k;
        }
        // What waits slides a little toward the seat, one after the other.
        if (!busy && !front && phase === "ask" && (nudge += dt) > 1.7) { nudge = 0; const list = tray.items.filter((it) => !it.gone && !it.held && !it.slot), it = list[turn++ % Math.max(1, list.length)]; if (it) { it.z.kick(-3.2); it.y.kick(2); } }
      }
      lit = Math.max(0, lit - dt); halo.show(mode === "station" && phase === "ask" && (lit > 0 || (!!front && leaning < 1.2))).step(dt);
      lev.group.visible = sunk.x > -2.8; lev.group.position.set(0, sunk.x, side() ? 3.5 : 3.6); lev.group.scale.setScalar(side() ? 1 : 1.15);
      lev.arm.rotation.x = pull.x;
      // The passengers lift, sink and lean with the rail.
      const k = Math.max(dt, 1e-3);
      for (const [i, o] of nodes.entries()) { const l = last[i]; X.subVectors(o.position, l.p).divideScalar(k); Y.subVectors(X, l.v).divideScalar(k); if (Y.lengthSq() > 900) Y.set(0, 0, 0); l.a.lerp(Y, Math.min(1, dt * 7)); l.v.copy(X); l.p.copy(o.position); }
      for (const r of riders) {
        const o = nodes[r.car], l = last[r.car], riding = mode === "ride";
        Y.set(0, 1, 0).applyQuaternion(o.quaternion); X.set(1, 0, 0).applyQuaternion(o.quaternion); Z.copy(l.a); Z.y += G;
        const up = riding ? Z.dot(Y) / G : 1;
        r.up.to = riding ? clamp((0.75 - up) * 0.35, 0, 0.34) : 0; r.lean.to = riding ? clamp((-Z.dot(X) / G) * 0.2, -0.3, 0.3) : 0; if (riding) cam.look(o, X); // They look at whoever looks at them.
        r.face.to = r.face.x + turned((riding ? Math.atan2(X.x, X.z) : 0) - r.face.x); r.peek.to = riding && cam.shot() === "lift" ? 0.34 * Math.sign(X.z) : 0; // On the way up they look down.
        const peek = r.peek.step(dt);
        if (r.busy) continue;
        const y = r.up.step(dt), x = (r.seat ? 1 : -1) * SEAT.x;
        r.mesh.position.set(x, SEAT.y + y, 0.04); r.mesh.rotation.set(peek, r.face.step(dt), r.lean.step(dt));
        if (riding && !r.acting && (up < 0.6 || held || run?.v > 8)) r.it.spec.act?.(r.it.parts, 0.035 + 0.03 * Math.sin(time * 9 + r.car * 2 + r.seat)); // Ears and tails fly, but nobody leaves his seat.
      }
    };
    stage.steps.add(step);

    // ---------- a round ----------
    async function round() {
      const had = [...(own.coasterHad || [])], used = [], qs = [];
      for (let k = 0; k < 3; k++) { let c; for (let i = 0; i < 20; i++) { c = askEar(keep.rules("ear"), { keep, skip: [...used, ...(i < 10 ? had : [])] }); if (![c.with, ...c.all].some((x) => used.includes(x))) break; } qs.push(c); used.push(c.with, ...c.all); }
      keep.put("gus", "coasterHad", qs.flatMap((c) => [c.with, c.right]));
      const fetch = (c) => Promise.all(c.all.map(toy));
      let next = fetch(qs[0]), pulledOn = null;
      // The new passengers drop into their seats.
      const people = await on(Promise.all(qs.map((c) => toy(c.with))));
      people.forEach((o, k) => { const r = sit(o, k + 1, 0); r.busy = true; film.play(0.55 + k * 0.15, (t) => { o.mesh.position.y = SEAT.y + 4 * (1 - ease.drop(t)); }, (t) => t).then(() => { r.busy = false; give[k + 1].kick(-1.4); sound.play("thud", { gain: 0.25 }); }); });
      for (let k = 0; k < 3; k++) {
        q = w.q = qs[k]; w.k = k; phase = "come";
        const things = await on(next), task = new Task(app, { game: "coaster", skill: "ear", item: q.item }), show = !keep.data.seen["gus:coaster"], p = passenger(k + 1);
        if (k < 2) next = fetch(qs[k + 1]);
        const items = platform(things, k + 1);
        await arrive(items); await pulledOn; rate = 1; front = null; // The train comes on while they do.
        const count = mine, his = () => mine !== count;
        let opened; const heard = new Promise((yes) => (opened = yes));
        const picked = () => new Promise((yes) => (choose = yes)), open = () => { if (phase !== "ask") return; busy = false; nudge = -1; opened(); };
        let chosen = picked(), auto = false;
        phase = "ask"; (show ? rule(p, open) : tell(p, items, open)).catch(gone);
        lead = app.guide.find({ key: "coaster", say: () => rule(p, open).catch(gone), due: false, right: items.findIndex((x) => x.name === q.right), off: () => phase !== "ask" || telling || (show && !his()), gave: () => task.give(),
          among: items.map((it) => ({ say: it.name, at: () => it.mesh.localToWorld(V(0, it.o.high / 2, 0)), hop: () => { if (!it.gone && !busy) tray.hop(it, 2.4); } })) });
        // The first time the app does what he will do: the right one steps out, leans, and gets in.
        if (show) (async () => { await heard; await wait(0.15); if (his() || busy) return; const it = items.find((x) => x.name === q.right); stand(it); act(it.o); await wait(0.15); lean(); await wait(0.55); if (his() || busy) return; auto = true; front = null; tray.lay(it, seat); for (const s of [it.x, it.y, it.z]) s.stiff = 2; it.y.kick(5); })().catch(gone);
        for (;;) {
          const it = await on(chosen); task.pick(); busy = true; phase = "judge"; lit = 0;
          await wait(auto ? 0.2 : 0.4); give[k + 1].kick(-2.2); sound.play("wood", { gain: 0.6 });
          await wait(0.15);
          if (it.name === q.right) {
            lead.done(); const third = auto ? true : task.hit(); if (third && !auto) goal.won();
            bars[k].to = BAR.down; await wait(0.2); sound.play("lock"); sound.play("click", { gain: 0.5 }); give[k + 1].kick(-3); bits.spark(V(0, 2.1, 0.8), 12);
            await why(p, it);
            it.gone = true; tray.items = tray.items.filter((x) => x !== it); const mate = sit(it.o, k + 1, 1); mate.busy = true;
            hop(p, 0.3); await play(0.45, (t) => (mate.mesh.position.y = SEAT.y + Math.sin(Math.PI * t) * 0.3)); mate.busy = false;
            if (third && goal.n < 3) { const flown = on(goal.add(spotOf(mate))); if (auto) flown.catch(gone); else await flown; } else sound.play("tada", { gain: 0.4 });
            break;
          }
          if (!auto) task.miss();
          bars[k].to = BAR.half; sound.play("boing", { gain: 0.6, rate: 0.85 }); await wait(0.45); bars[k].to = BAR.open; bars[k].kick(-4); give[k + 1].kick(1.5);
          await why(p, it); tray.home(it); it.y.kick(8); await wait(0.35);
          phase = "ask"; chosen = picked();
          lead.wrong(); // The rule again, and the right one hops; after the second miss the hand goes to it.
        }
        if (show) { keep.once("gus:coaster"); if (auto && !his()) voice.say("Now you!"); }
        const t0 = (leftover = tray); tray = w.tray = null; leave(t0.items.filter((x) => !x.gone)).then(() => t0.close()).catch(gone);
        if (k < 2) { pulledOn = ratchet(); pulledOn.catch(gone); }
        await wait(0.25);
      }
    }
    // The chain takes the train one car further.
    async function ratchet() {
      const from = at, loop = sound.loop("chain", { gain: 0.35 }); loops.add(loop);
      let click = 0;
      await play(1.2, (t) => { move(from + GAP * ease.inOut(t)); drawChain(at); if (t * 5 > click) { click++; sound.play("ratchet", { gain: 0.45 }); } }, (t) => t);
      loop.stop(); loops.delete(loop); for (const g of give) g.kick(-0.7); sound.play("clunk", { gain: 0.4 });
    }

    // ---------- the ride ----------
    // Shouts: a little higher or lower each time, never twice the same.
    const shout = () => { let how; do how = 0.94 + Math.random() * 0.14; while (Math.abs(how - shouted) < 0.03); sound.play("wheee", { gain: 0.8, rate: (shouted = how) }); };
    async function theRide() {
      sunk.to = 0; phase = "lever"; nudge = 0; sound.play("lift", { gain: 0.5 }); await wait(0.6); busy = false;
      lead = app.guide.do({ say: "Pull the golden lever!", at: () => lev.knob(), to: () => { const [x, y] = stage.spot(lev.knob()); return [x, y + far(y)]; }, off: () => phase !== "lever" || busy });
      await on(new Promise((yes) => (pulled = yes)));
      phase = "ride"; mode = "ride"; pull.to = 0.85;
      voice.say("Here we go!"); pip.hands(2.6);
      film.wait(0.45).then(() => (sunk.to = -3));
      film.play(0.9, (t) => (place.wall.position.y = -SINK * t));
      const r = (run = ride(track, at)); r.time = 0;
      const rolling = sound.loop("roll", { gain: 0.05 }), climbing = sound.loop("chain", { gain: 0.3 }), wind = sound.loop("wind", { gain: 0 }); loops.add(rolling).add(climbing).add(wind);
      const marks = [], mark = (name, f, k = 0.3) => { const [a, b] = track.ranges[name]; marks.push([mix(a, b, k), f]); };
      mark("drop", shout, 0.25); mark("bank", shout, 0.4); mark("hop", () => sound.play("boing", { gain: 0.4, rate: 1.3 }));
      if (track.has("loop")) mark("loop", () => { shout(); sound.play("whoosh"); }, 0.2);
      if (track.has("tunnel")) mark("tunnel", () => sound.play("whoosh", { rate: 0.7 }), 0.05);
      if (track.has("corkscrew")) mark("corkscrew", shout, 0.3);
      if (track.has("loop2")) mark("loop2", () => { shout(); sound.play("whoosh"); }, 0.2);
      if (track.has("jump")) mark("jump", shout, 0.4);
      let tick = 0, spark = 0, cheer = 0, braked = false, going = true;
      const [sa, sb] = track.ranges.splash, [ta, tb] = track.ranges.tunnel, gp = track.frame(0);
      let done;
      const drive = (dt) => {
        r.time += dt;
        if (going && r.time > 0.35) going = r.step(dt); // The camera is on its way first.
        move(r.s);
        const s = r.s - 1.6, v = r.v, still = r.chain && r.still > 0 && r.still < 0.5;
        rolling.set({ gain: still ? 0 : clamp(v / 9) * 0.55, rate: 0.6 + v / 11 }); wind.set({ gain: clamp((v - 5) / 9) * 0.6, rate: 0.8 + v / 30 });
        if (r.chain && s < track.top) { drawChain(at); if ((tick += dt * v) > 0.8) { tick = 0; sound.play("ratchet", { gain: 0.45 }); } } else climbing.set({ gain: 0 });
        if (still) climbing.set({ gain: 0 });
        while (marks.length && s > marks[0][0]) marks.shift()[1]();
        if (track.has("splash") && r.s > sa && r.s - 5.5 < sb) for (const c of CARS) { const p = track.frame(r.s + c, gp).p; if (p.y < 0.8 && Math.random() < dt * 9) { bits.puff(p.clone().setY(0.45), 5, { color: "#d9f6ff", size: 0.26, wide: 2.4, up: 2.6 }); bits.spark(p.clone().setY(0.5), 4, { color: "#8fe4ff", fast: 4.5, size: 0.08 }); sound.play("splash", { gain: 0.5 }); } }
        if (!braked && r.end - r.s < 8) { braked = true; sound.play("brake", { gain: 0.6 }); sound.play("hiss", { gain: 0.3 }); }
        if (held) { if ((spark -= dt) < 0) { spark = 0.05; const c = nodes[Math.floor(Math.random() * 4)]; bits.spark(c.localToWorld(V(-0.8, 0.02, 0.56)), 4, { color: "#ffb52a" }); } if ((cheer -= dt) < 0) { cheer = 1.4; shout(); pip.hop(2); } }
        if (track.has("tunnel") && r.s > ta && r.s - 7 < tb && Math.random() < dt * 30) bits.spark(track.frame(clamp(r.s - Math.random() * 6, ta, tb), gp).p.clone().add(V(0, 1.2 + Math.random() * 0.9, (Math.random() - 0.5) * 2)), 3, { color: ["#ffd45a", "#ff8a3c", "#4fe0d0", "#ff8fc4"][Math.floor(Math.random() * 4)], fast: 2, size: 0.1 }); // Sparks in the tunnel.
        if (v > 10 && Math.random() < dt * 12) bits.spark(nodes[Math.floor(Math.random() * 4)].localToWorld(V(-0.9, 1.1 + Math.random() * 0.6, Math.random() - 0.5)), 1, { color: Math.random() < 0.5 ? "#8fd45a" : "#ffd45a", fast: 1.2, size: 0.09 }); // Leaves in the wind.
        pip.hands(v > 7 && !r.chain ? 2.7 : 0.5); cam.look(nodes[0], X); pip.turn.to = pip.turn.x + turned(Math.atan2(X.x, X.z) - pip.turn.x);
        if (stage.calm) stage.look(stage.fit([[-15, 0, -13, 13, 13, 1]], { pitch: stage.wide < stage.high ? 0.52 : 0.4 }));
        else cam.follow(dt, r);
        if (!going && (stage.calm || cam.home())) { runs.delete(drive); done(); }
      };
      await on(new Promise((yes) => { done = yes; runs.add(drive); }));
      cam.end(); wind.stop(); pip.hands(0.25); pip.turn.to = pip.turn.x + turned(0.25 - pip.turn.x);
      move(track.home); run = null; for (const r2 of riders) r2.it.spec.act?.(r2.it.parts, 0); rolling.stop(); climbing.stop(); loops.clear(); drawChain(); for (const g of give) g.kick(-1.5); sound.play("clunk");
      mode = "station"; phase = "back"; pip.hands(0.25); rate = 1; hurried = null; goOn = new Promise((yes) => (hurried = yes));
      play(0.6, (t) => (place.wall.position.y = -SINK * (1 - t))).catch(() => {});
      await wait(0.15);
    }

    // ---------- the star, and the new piece ----------
    async function star() {
      mode = "station"; phase = "star"; voice.say("A star!"); pip.look(() => goal.where());
      await wait(0.6); keep.star("gus", "coaster"); keep.put("gus", "coaster", n + 1); await Promise.race([on(goal.give(() => pip.where())), goOn]); pip.look(null); pip.star();
      sound.play("tada"); bits.paper(V(1.5, 3.2, 0.6), 40); goal.leave();
      await Promise.race([on(pip.cheer()), goOn]); goal.close(); goal = w.goal = null;
    }
    // Out they hop, and wave with a jump.
    async function alight() {
      const out = riders; riders = []; // At once: the next ones may be on their way down already.
      for (const b of bars) b.to = BAR.open;
      sound.play("lock", { rate: 1.2 }); await wait(0.35);
      const from = out.map((r) => r.mesh.position.clone());
      sound.play("pop", { gain: 0.5 });
      await play(0.7, (t) => out.forEach((r, i) => { const k = clamp(t * 1.3 - i * 0.05); r.mesh.position.set(from[i].x, from[i].y + Math.sin(Math.PI * k * 0.8) * 2.2, from[i].z - k * 2.4); r.mesh.scale.setScalar(1 - ease.in(k) + 0.001); }), (t) => t);
      for (const r of out) { r.it.free(); made.delete(r.it); }
    }
    async function grow() {
      const name = PIECES[n];
      n++; track = layout(n); phase = mode = "crane";
      const down = play(0.6, (t) => (place.wall.position.y = -SINK * t));
      const old = rails;
      if (!name) { // New colours: the rail changes its paint with a run of sparks.
        const along = (t) => stage.look(stage.fit([stage.wide < stage.high ? [mix(-12, 0, t), 0, -9, mix(0, 12, t), 11, 0] : [-13, 0, -12, 12, 12, 0]], { pitch: 0.3 }));
        along(0); await on(down); await wait(0.5);
        rails = laid(await on(baked(n))); drop(old); drawChain(); sound.play("sparks"); voice.say("New colours!");
        await play(2, (t) => { along(t); const p = track.frame(t * track.long).p; bits.spark(p, 3, { color: coat(n) }); }, (t) => t);
        await wait(0.6);
      } else {
        rails = laid(await on(bakedBut(n, name))); drop(old); drawChain();
        const m = solid(piece(track, name), root, 0); m.geometry.computeBoundingBox();
        const b = m.geometry.boundingBox, c = b.getCenter(V()), mast = V(c.x + (c.x > 0 ? -1 : 1) * (b.max.x - b.min.x) * 0.5 + (c.x > 0 ? -1.6 : 1.6), 0, c.z - 2.6), reach = Math.hypot(c.x - mast.x, c.z - mast.z), top = b.max.y + 3.4;
        const k = crane(S, reach, top), aim = Math.atan2(-(c.z - mast.z), c.x - mast.x); k.group.position.copy(mast); root.add(k.group); k.head.rotation.y = aim;
        m.position.y = 3; k.hang(top - b.max.y - 3);
        stage.look(stage.fit([[Math.min(b.min.x, mast.x) - 0.3, 0, mast.z, Math.max(b.max.x, mast.x) + 0.3, top + 1.6, b.max.z]], { pitch: 0.24 }));
        await on(down); const wind = sound.loop("crane", { gain: 0.4 }); loops.add(wind);
        await play(2.2, (t) => { const y = 3 * (1 - ease.inOut(t)), sw = Math.sin(t * 9) * 0.07 * (1 - t); m.position.set(sw * 2, y, 0); k.hang(top - b.max.y - y, sw * 0.4); }, (t) => t);
        wind.stop(); loops.delete(wind); m.position.set(0, 0, 0);
        sound.play("clunk"); sound.play("lock"); stage.jolt(1.2); for (let i = 0; i < 5; i++) bits.puff(V(mix(b.min.x, b.max.x, i / 4), 0.2, c.z), 6); bits.spark(V(c.x, b.max.y, c.z), 24); voice.say("A new piece!");
        await play(0.5, (t) => k.hang((top - b.max.y) * (1 - 0.8 * t))); await wait(0.5);
        await play(0.8, (t) => { k.head.rotation.y = aim + t * 1.9; k.group.position.y = -ease.in(t) * (top + 3); }, (t) => t);
        k.group.removeFromParent(); k.group.traverse((o) => o.geometry?.dispose());
        const all = await on(baked(n)), two = rails; rails = laid(all); drop(two); drop(m);
      }
      mode = "station"; await play(0.6, (t) => (place.wall.position.y = -SINK * (1 - t)));
    }

    async function game() {
      if (goal.n > 2) { goOn = new Promise((yes) => (hurried = yes)); await wait(0.8); await star(); await grow(); hang(); } // He went home with a full star: it comes down, and is given first.
      for (;;) {
        await round();
        await theRide();
        // Without a star the next ones come while these hop out.
        if (goal.n < 3) { alight().catch((e) => { if (!e.left) throw e; }); continue; }
        await star(); await alight(); await grow(); hang();
      }
    }
    sound.ready("chain", "ratchet", "lock", "boing", "wood", "click", "clunk", "roll", "lever", "brake", "splash", "whoosh", "yip", "tada");
    game().catch((e) => { if (!e.left) throw e; });

    Object.assign(w, { halo: halo.mesh, busy: () => busy, phase: () => phase, riders: () => riders, knob: () => lev.knob(), at: () => at, track: () => track, run: () => run, shot: () => cam.shot(), nodes, pip, rails: () => rails, train: [bodies, arms, wheels] });
    return {
      w, all,
      close() {
        over = true; lead?.done(); cam.end(); stage.steps.delete(step); runs.clear(); off.forEach((f) => f()); for (const l of loops) l.stop(); tray?.close(); leftover?.close(); goal?.close(); pip.close(); bits.close(); made.forEach((it) => it.free());
      },
    };
  },
};
