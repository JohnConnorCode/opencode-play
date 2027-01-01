/* The beach: warm dunes, the sea with waves that run up the sand, a pier with a boat, a lighthouse on its rocks, huts, palms and gulls (the land: beach-land.js).
   Front is +z, the sea is at -z. The game sets place.he to where the robot stands, and place.clear while he reads.
   Sounds (place.sing): waves (loop), crumble, shell, bump, scurry, creak, splash, splosh, bell, horn. */
import { Color, Euler, Group, Matrix4, Quaternion, Vector3 } from "../engine/three.js";
import { Spring, clamp, ease, mix, ramp } from "../engine/move.js";
import { Part, ball, box, can, lathe, plate, ring, taper } from "../engine/shape.js";
import { C, like } from "../engine/colors.js";
import { boat as boatShape } from "../engine/town.js";
import { byHour } from "../engine/sky.js";
import { outside, painted, stick } from "./outside.js";
import { SEA, high, land, shore, smooth } from "./beach-land.js";

const PI = Math.PI, TAU = PI * 2;

export default (stage, shapes = land()) => {
  const { place, group, moving, toys, put, many, set, sing, spray, wake, near, random, between, here, flock } = outside(stage, shapes, { high, day: byHour(12) });
  const M = new Matrix4(), Q = new Quaternion(), white = new Color("#ffffff");
  const swell = (t) => SEA + 0.06 * Math.sin(t * 1.6);
  let tide = 0;
  // ---------- the waves: a tongue of water that runs up the sand, white at its edge, and slides back ----------
  const WIDE = 90, ROWS = [[-0.35, "#2fc6cc"], [0.55, "#7fe0dc"], [0.82, "#d8fbf4"], [1, "#ffffff"]];
  const sheet = painted(WIDE, 3, (i, j) => [(i / WIDE) * 30 - 15, 0, j], (c, p, i, j) => (c.set(ROWS[j][1]), 0.15), true);
  const tongue = put(sheet, { cast: false, name: "Water" }), verts = sheet.attributes.position.array;
  tongue.frustumCulled = false;
  moving.push((dt, time) => {
    tide = Math.max(0, tide - dt * 0.35);
    for (let i = 0; i <= WIDE; i++) {
      const x = (i / WIDE) * 30 - 15, from = shore(x), long = 1.15 + 0.85 * Math.sin(time * 0.9 + Math.sin(x * 0.23) * 1.4) + 0.16 * Math.sin(x * 1.7 + time * 1.3) + tide;
      for (let j = 0; j < 4; j++) { const z = from + (ROWS[j][0] < 0 ? ROWS[j][0] : ROWS[j][0] * long), o = (j * (WIDE + 1) + i) * 3; verts[o + 2] = z; verts[o + 1] = Math.max(SEA + 0.05, high(x, z) + 0.035) + (j === 2 ? 0.04 : 0); }
    }
    sheet.attributes.position.needsUpdate = true;
  });
  // ---------- gulls over the water, round and round ----------
  const gull = new Part("Seagull").add(ball(0.2), C.white, [0, 0, 0], [0, 0, 0], [0.9, 0.8, 2]).add(ball(0.13), C.white, [0, 0.1, 0.36]).add(lathe([[0, 0], [0.05, 0], [0, 0.18]]), C.orange, [0, 0.08, 0.45], [90, 0, 0]);
  for (const s of [-1, 1]) gull.add(plate([[0, -0.14, 0.04], [0.75, -0.02, 0.2], [0.7, 0.08, 0.08], [0, 0.16, 0.04]], 0.05, 0.015, { rim: 1, steps: 2 }), C.white, [s * 0.08, 0.04, 0], [90, 0, 0], [s, 1, 1]).add(ball(0.09), C.dark, [s * 0.76, 0.04, 0], [0, 0, 0], [1.3, 0.3, 0.8]);
  flock(gull, 3, (i, t) => { const a = t * (0.22 + i * 0.03) + i * 2.1, r = 3.4 + i * 1.3; return [2 + Math.sin(a) * r * 1.6, 3.6 + i * 0.5 + Math.sin(t * 0.9 + i) * 0.3, -13 + Math.cos(a) * r * 0.6, Math.atan2(Math.cos(a) * 1.6, -Math.sin(a) * 0.6), Math.sin(t * 7 + i) * 0.3 * Math.max(0, Math.sin(t * 0.7 + i * 2))]; }, 1.9);

  const flat = (dir, to = new Vector3()) => (to.set(dir?.x || 0, 0, dir?.z || 0).lengthSq() ? to.normalize() : to.set(0, 0, -1));
  // Sandcastles. Every tower is a few pieces of sand that tumble down and later stand up again.
  const sand = like(C.sand, "#eec27c"), sand2 = like(C.sand, "#dfae68"), door = like(C.wood, "#8d6238");
  const drum = new Part().add(lathe([[0, 0], [1, 0, 0.09], [0.86, 1, 0.07], [0, 1]], undefined, 1, 1), sand).add(plate([[-0.17, 0, 0.02], [0.17, 0, 0.02], [0.17, 0.3, 0.15], [-0.17, 0.3, 0.15]], 0.08, 0, { rim: 0, steps: 2, back: false }), door, [0, 0.12, 0.9], [-7, 0, 0]);
  const crown = new Part().add(lathe([[0, 0], [1.08, 0, 0.08], [1.08, 0.34, 0.08], [0, 0.34]], undefined, 1, 1), sand).add(can(0.72, 0.1, 0), sand2, [0, 0.36, 0]);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; crown.add(taper(box(0.46, 0.36, 0.28, 0.09, 2), 0.36, 0.82, 0.8), sand, [Math.sin(a) * 0.9, 0.48, Math.cos(a) * 0.9], [0, (a * 180) / PI, 0]); }
  crown.add(can(0.035, 2.3, 0.012), C.dark, [0, 1.45, 0]).add(plate([[0, -0.19, 0.02], [0.62, 0, 0.02], [0, 0.19, 0.02]], 0.035, 0.012, { rim: 1, steps: 1 }), C.white, [0.02, 2.38, 0]);
  // Two castles: [x, z, [[dx, dz, radius, height, spire?]], walls between these towers].
  const castles = [
    [-6.15, -1.6, [[-1.15, -0.85, 0.42, 1.05], [1.15, -0.85, 0.42, 1.05], [0, -0.15, 0.62, 1.75, true], [-1.15, 0.85, 0.42, 0.85], [1.15, 0.85, 0.42, 0.85]], [[0, 1], [0, 3], [1, 4], [3, 4]]],
    [6.3, -1.2, [[-0.55, 0.15, 0.4, 0.8], [0.35, -0.35, 0.5, 1.3, true], [1.05, 0.35, 0.36, 0.65]], [[0, 1], [1, 2]]],
  ];
  const pieces = [[], []]; // drum (towers, walls and heaps), crown (with its flag)
  const towers = [];
  const piece = (kind, x, y, z, turn, sx, sy, sz) => { const q = { i: pieces[kind].length, kind, home: new Vector3(x, y, z), p: new Vector3(x, y, z), v: new Vector3(), turn, rest: new Euler(0, turn, 0), size: [sx, sy, sz], spin: new Vector3(), tilt: new Vector3(0, turn, 0), k: 1, m: 1, q: null }; pieces[kind].push(q); return q; };
  castles.forEach(([cx, cz, list, walls], castle) => {
    const made = list.map(([dx, dz, r, h]) => {
      const x = cx + dx, z = cz + dz, t = { castle, x, z, r, h, down: 0, back: 0, own: [] };
      t.heap = piece(0, x, -0.02, z, between(0, 6), r * 1.9, r * 0.55, r * 1.9);
      t.own.push(piece(0, x, 0, z, between(-0.3, 0.3), r, h * 0.55, r), piece(0, x, h * 0.55, z, between(-0.3, 0.3), r * 0.84, h * 0.45, r * 0.84), piece(1, x, h, z, between(0, 1), r * 0.82, r * 0.82, r * 0.82));
      towers.push(t);
      return t;
    });
    for (const [a, b] of walls) {
      const A = made[a], B = made[b], d = Math.hypot(B.x - A.x, B.z - A.z);
      const w = piece(0, (A.x + B.x) / 2, 0, (A.z + B.z) / 2, Math.atan2(A.z - B.z, B.x - A.x), (d - 0.4) / 2, 0.42, 0.2); w.wall = true; (A.h < B.h ? A : B).own.push(w);
    }
  });
  const mound = piece(0, 0, -0.03, 0, 0, 1.25, 0.2, 1.25); // Over the crab when it has dug in.
  const sandMeshes = [drum, crown].map((p, k) => many(p.build([0, 0, 0], 0.8), pieces[k].length, { name: "Beach" }));
  const lay = (q) => set(sandMeshes[q.kind], q.i, q.p.x, q.p.y, q.p.z, q.tilt.x, q.tilt.y, q.tilt.z, q.size[0] * q.m, q.size[1] * q.m * q.k, q.size[2] * q.m);
  mound.m = 0.001;
  for (const t of towers) t.heap.m = 0.001; // Each tower has a heap of loose sand waiting under it.
  pieces.flat().forEach(lay);
  const quiet = [0, 0];
  function crumble(t, dir) {
    quiet[t.castle] = 0;
    if (t.down === 1) { if (!dir) { spray(t.x, 0.3, t.z, 6, 0.1, 1); sing("crumble", { gain: 0.35, rate: 1.4 }); } return; }
    t.down = 1; t.back = 0;
    const d = dir ? flat(dir) : new Vector3(between(-0.5, 0.5), 0, between(0, 1)).normalize();
    t.own.forEach((q, n) => {
      const out = q.wall || n === 0 ? 0.35 : 1;
      q.v.set(d.x * between(0.8, 2.2) * out + between(-0.7, 0.7), n === 0 ? 0 : between(0.6, 2.2) * out, d.z * between(0.8, 2.2) * out + between(-0.7, 0.7));
      q.spin.set(between(-4, 4) * out, between(-3, 3) * out, between(-4, 4) * out);
      q.wait = n * 0.05;
    });
    spray(t.x, t.h * 0.6, t.z, 14, 0.13, 1.6, d);
    sing("crumble", { gain: 0.8, rate: between(0.9, 1.15) });
  }
  moving.push((dt) => {
    quiet[0] += dt; quiet[1] += dt;
    for (const t of towers) {
      if (!t.down) continue;
      if (t.down === 1 && quiet[t.castle] > 9 && !(place.he && Math.hypot(place.he.x - t.x, place.he.z - t.z) <= 4)) { t.down = 2; t.back = 0; for (const q of t.own) q.q = { from: q.p.clone(), tilt: q.tilt.clone(), k: q.k, m: q.m }; }
      if (t.down === 1) {
        t.own.forEach((q) => {
          if ((q.wait -= dt) > 0) return;
          // The foot of a tower sinks into its own heap, a wall slumps; what was on top falls and breaks small.
          const foot = q.kind === 0 && !q.wall && q.home.y === 0, low = q.wall || foot ? -0.02 : 0.04, soft = Math.min(1, dt * 6);
          q.k += ((q.wall ? 0.3 : foot ? 0.2 : 1) - q.k) * soft;
          q.m += ((foot ? 0.001 : q.kind === 1 || q.kind === 0 ? 0.58 : 1) - q.m) * soft;
          if (q.p.y <= low && q.v.y <= 0) { q.p.y = low; q.v.set(0, 0, 0); return; }
          q.v.y -= 12 * dt; q.p.addScaledVector(q.v, dt); q.tilt.addScaledVector(q.spin, dt);
          lay(q);
          if (q.p.y <= low) { q.p.y = low; q.v.set(0, 0, 0); spray(q.p.x, 0.15, q.p.z, 3, 0.1, 0.8); }
        });
        t.own.forEach(lay);
        t.heap.m += (1 - t.heap.m) * Math.min(1, dt * 5); lay(t.heap);
      } else {
        t.back += dt;
        let done = true;
        t.own.forEach((q, n) => {
          const k = ease.inOut(clamp((t.back - (q.wall ? 0 : n * 0.7)) / 1.6));
          if (k < 1) done = false;
          q.p.lerpVectors(q.q.from, q.home, k); q.p.y += Math.sin(k * PI) * (q.home.y > 0 ? 0.35 : 0);
          q.tilt.set(q.q.tilt.x * (1 - k), mix(q.q.tilt.y, q.turn, k), q.q.tilt.z * (1 - k)); q.k = mix(q.q.k, 1, ease.back(k)); q.m = mix(q.q.m, 1, k);
          lay(q);
        });
        t.heap.m = Math.max(0.001, 1 - ramp(t.back, 0.3, 1.8)); lay(t.heap);
        if (done) t.down = 0;
      }
    }
  });
  for (const t of towers) toys.push({ name: "castle", at: new Vector3(t.x, t.h * 0.5, t.z), r: Math.max(0.75, t.r * 1.5), push: (dir) => crumble(t, dir), tap: () => crumble(t) });

  // The big ball: it rolls, hops, bounces and comes back out of the sea.
  const R = 0.65;
  {
    const half = [...Array(15)].map((_, i) => { const a = -PI / 2 + (i / 14) * PI; return [Math.max(0, Math.cos(a) * R), Math.sin(a) * R]; }), p = new Part();
    const skin = [C.red, C.white, C.yellow, C.white, C.teal, C.white];
    for (let i = 0; i < 6; i++) {
      const g = lathe(half, 6, 1 / 6), q = g.attributes.normal, at = g.attributes.position;
      for (let v = 0; v < at.count; v++) q.setXYZ(v, at.getX(v) / R, at.getY(v) / R, at.getZ(v) / R);
      g.solid = null; p.add(g, skin[i], [0, 0, 0], [0, i * 60, 0]);
    }
    for (const s of [-1, 1]) p.add(lathe([[0, 0], [0.24, 0, 0.01], [0.15, 0.04, 0.02], [0, 0.05]]), C.navy, [0, s * (R - 0.035), 0], [s < 0 ? 180 : 0, 0, 0]);
    var beachBall = put(p.build([0, 0, 0], 0), { name: "Ball" });
  }
  const at = new Vector3(7.2, R, 1), ballHome = at.clone(), vel = new Vector3(), axis = new Vector3();
  let hit = 0, wetBall = false;
  beachBall.position.copy(at); beachBall.rotation.set(0.6, 0.3, 0.5);
  toys.push({
    name: "ball", at, r: R,
    push(dir, speed = 3) {
      if (hit > 0) return;
      hit = 0.3;
      if (place.clear) return void (vel.y = 4, sing("bump", { gain: 0.5 }));
      const d = flat(dir), s = clamp(speed, 1.5, 7);
      vel.x = d.x * s * 1.25; vel.z = d.z * s * 1.25; vel.y = Math.max(vel.y, 1.2 + s * 0.6);
      sing("bump", { gain: clamp(0.4 + s * 0.1), rate: between(0.95, 1.05) });
    },
    tap() { vel.y = 6.5; if (!place.clear) { vel.x += between(-1.2, 1.2); vel.z += between(-1.2, 1.2); } sing("bump", { gain: 0.8, rate: 1.15 }); },
  });
  moving.push((dt, time) => {
    hit -= dt;
    const inSea = at.z < shore(at.x), low = (inSea ? Math.max(high(at.x, at.z), swell(time) - R * 0.6) : high(at.x, at.z)) + R;
    vel.y -= 13 * dt; at.addScaledVector(vel, dt);
    // While he reads it goes home.
    if (place.clear) { const k = Math.min(1, dt * 2.5); at.x += (ballHome.x - at.x) * k; at.z += (ballHome.z - at.z) * k; vel.x *= 1 - k; vel.z *= 1 - k; }
    if (at.y <= low) {
      at.y = low;
      if (vel.y < -1.6) { sing("bump", { gain: clamp(-vel.y / 9), rate: 0.9 }); spray(at.x, low - R + 0.1, at.z, 4, 0.07, 0.9); vel.y *= -0.66; } else vel.y = 0;
      const drag = Math.exp(-dt * (inSea ? 2 : 1.1));
      vel.x *= drag; vel.z *= drag;
    }
    if (inSea) { vel.z += 3 * dt; if (!wetBall) { wetBall = true; sing("splash", { gain: 0.45, rate: 1.3 }); } } else wetBall = false;
    // It never leaves the playing field for good, and it knocks over what it meets.
    const far = Math.hypot(at.x, at.z);
    if (far > 9.3) { const nx = at.x / far, nz = at.z / far, v = vel.x * nx + vel.z * nz; if (v > 0) { vel.x -= 1.7 * v * nx; vel.z -= 1.7 * v * nz; } at.x = nx * 9.3; at.z = nz * 9.3; }
    const going = Math.hypot(vel.x, vel.z);
    if (going > 1.2) for (const t of towers) if (t.down !== 1 && at.y < t.h + R && Math.hypot(at.x - t.x, at.z - t.z) < R + t.r) { crumble(t, vel); vel.x *= 0.75; vel.z *= 0.75; }
    if (going > 0.02) beachBall.quaternion.premultiply(Q.setFromAxisAngle(axis.set(vel.z, 0, -vel.x).divideScalar(going), (going * dt) / R));
    beachBall.position.copy(at);
  });

  // Seven shells, seven notes going up from left to right.
  const fan = painted(30, 5, (i, j) => {
    const a = (i / 30 - 0.5) * 3.7, t = j / 5, rim = 1 + 0.06 * Math.abs(Math.cos(a * 6.5)), d = t * rim;
    return [Math.sin(a) * d * 0.62, 0.02 + Math.sin(Math.min(1, t * 1.02) * PI * 0.82) * 0.36 * (1 - 0.3 * Math.abs(a) / 1.85) + Math.abs(Math.cos(a * 6.5)) * 0.07 * t * (1 - t * 0.6), 0.34 - Math.cos(a) * d * 0.68];
  }, (c, p, i, j) => { c.setScalar(j === 5 ? 1 : 0.5 + 0.5 * Math.abs(Math.cos((i / 30 - 0.5) * 3.7 * 6.5))).lerp(white, j < 2 ? 0.35 : 0); return 0.3; }, true);
  const spots = [[-7.4, 0.4], [-7, 3.8], [-5.6, 5.4], [-3.8, 6.6], [3.8, 6.6], [5.4, 5.2], [6.6, 3.6]], hues = ["#ff7a5c", "#ffab3d", "#ffd84a", "#7fd6a6", "#3fc9d6", "#7fb4ff", "#ff8f8f"], notes = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2, 9 / 4];
  const shells = many(fan, spots.length, { name: "Shell" }), tint = new Color(), tinted = hues.map((h) => new Color(h));
  spots.forEach(([x, z], i) => {
    const s = { x, z, size: 0.8 - i * 0.035, turn: between(-0.8, 0.8), up: new Spring(0, 2.4, 0.22), ring: 0, rest: 0 };
    shells.setColorAt(i, tinted[i]);
    const ringIt = () => {
      if (s.rest > 0) return;
      s.rest = 0.5; s.ring = 1; s.up.kick(9);
      sing("shell", { gain: 0.5, rate: notes[i] });
    };
    toys.push({ name: "shell", at: new Vector3(x, 0.25, z), r: 0.45, push: ringIt, tap: ringIt });
    s.lay = (dt, time) => {
      s.rest -= dt; s.ring = Math.max(0, s.ring - dt * 1.2);
      // Now and then one of them stirs by itself, to be found.
      if (s.up.still && Math.floor(time / 3.5) % spots.length === i && time % 3.5 < dt) s.up.kick(2.4);
      const y = s.up.step(dt);
      set(shells, i, s.x, 0.07 + Math.abs(y) * 0.8, s.z, 0.26 - y * 0.5, s.turn + Math.sin(s.ring * 14) * s.ring * 0.35, 0, s.size * (1 + y * 0.18));
      shells.setColorAt(i, tint.copy(tinted[i]).lerp(white, s.ring * s.ring * 0.7)); shells.instanceColor.needsUpdate = true;
    };
    s.lay(0, 1);
    moving.push(s.lay);
  });

  // The crab: it runs away sideways, digs in, peeps out, comes up again.
  const coral = like(C.red, "#ee4b34"), light2 = like(C.orange, "#ff8a5c");
  const crab = new Group(), K = 0.72; // How big the crab is.
  {
    const p = new Part();
    p.add(ball(0.5), coral, [0, 0.45, 0], [0, 0, 0], [1.25, 0.7, 0.92]);
    p.add(ball(0.4), light2, [0, 0.36, 0.14], [0, 0, 0], [1.25, 0.55, 0.9]);
    for (const [x, z, r] of [[-0.3, -0.12, 0.08], [0.22, -0.22, 0.1], [0.33, 0.08, 0.06]]) p.add(ball(r), light2, [x, 0.45 + 0.35 * Math.sqrt(Math.max(0, 1 - (x / 0.625) ** 2 - (z / 0.46) ** 2)) - r * 0.6, z]);
    for (const s of [-1, 1]) {
      stick(p, [s * 0.2, 0.7, 0.22], [s * 0.26, 1.02, 0.3], 0.055, coral);
      p.add(ball(0.15), C.white, [s * 0.27, 1.1, 0.32]); p.add(ball(0.078), C.ink, [s * 0.27, 1.11, 0.44]); p.add(ball(0.026), C.lamp, [s * 0.27 + 0.03, 1.14, 0.51]);
    }
    p.add(ring(0.15, 0.115, 0.05, 0.012, undefined, 0.34, -0.17), C.ink, [0, 0.52, 0.34], [90, 0, 0]);
    for (const s of [-1, 1]) {
      stick(p, [s * 0.48, 0.42, 0.22], [s * 0.78, 0.56, 0.3], 0.085, coral);
      p.add(ball(0.21), coral, [s * 0.9, 0.7, 0.32], [0, 0, s * 40], [1.1, 0.85, 0.7]).add(plate([[-0.1, 0, 0.05], [0.13, -0.02, 0.05], [0.09, 0.34, 0.02]], 0.12, 0.04, { rim: 1, steps: 2 }), coral, [s * 1.02, 0.8, 0.32], [0, 0, -s * 14], [s, 1, 1]);
      for (let i = 0; i < 3; i++) { const z = 0.1 - i * 0.24; stick(p, [s * 0.48, 0.34, z], [s * 0.78, 0.48, z + (i - 1) * -0.08], 0.062, coral); stick(p, [s * 0.78, 0.48, z + (i - 1) * -0.08], [s * 0.96, 0.04, z + (i - 1) * -0.12], 0.048, light2); }
    }
    put(p.build([0, 0, 0], 0.6), { to: crab, name: "Crab" });
    crab.scale.setScalar(K);
    group.add(crab);
  }
  const home = new Vector3(-6.2, 0, 2), den = new Vector3(-2.6, 0, 4.1), c = { at: den.clone().setY(0.45), pos: den.clone(), from: new Vector3(), to: new Vector3(), state: "idle", t: 0, deep: 0, walk: 0 };
  function scare(dir) {
    if (c.state === "run" || c.state === "dig") return;
    if (c.state === "hid" || c.state === "peep") { c.state = "hid"; c.t = 0; return; }
    const d = dir ? flat(dir) : new Vector3(0, 0, 1);
    // Sideways, away from the middle where he stands, unless that would take it out of sight.
    const side = new Vector3(-d.z, 0, d.x);
    if (Math.abs(side.x) < 0.3) side.set(1, 0, 0);
    side.normalize();
    if (side.x * c.pos.x < 0) side.negate();
    if (Math.abs(c.pos.x + side.x * 2.4) > 7.4) side.negate();
    c.from.copy(c.pos); c.to.copy(c.pos).addScaledVector(side, 2.4);
    c.to.x = clamp(c.to.x, -7.4, 7.4); c.to.z = clamp(c.to.z + 0.3, 0.8, 6.8);
    c.state = "run"; c.t = 0;
    sing("scurry", { gain: 0.8, rate: 1 });
  }
  toys.push({ name: "crab", at: c.at, r: 0.8, push: scare, tap: () => scare() });
  moving.push((dt, time) => {
    c.t += dt;
    if (place.clear && c.state !== "run" && Math.hypot(c.pos.x, c.pos.z - 0.5) < 5) { c.from.copy(c.pos); c.to.copy(home); c.state = "run"; c.t = 0; sing("scurry", { gain: 0.4 }); }
    let go = 0, lift = 0.25 + Math.max(0, Math.sin(time * 2.1)) ** 6 * 0.55, look = 0;
    if (c.state === "idle") { // A few steps to one side and back, and a wave.
      const k = Math.sin(time * 0.9);
      go = smooth(Math.abs(Math.cos(time * 0.9)), 0.3, 0.8);
      c.pos.x += Math.cos(time * 0.9) * 0.22 * go * dt * (Math.abs(k) < 1 ? 1 : 0);
      // He comes near: away it goes, sideways. When all is quiet it walks back to its place.
      if (!place.clear && c.t > 0.8 && near(c.pos.x, c.pos.z) < 2.3) scare(new Vector3(c.pos.x - place.he.x, 0, c.pos.z - place.he.z));
      const to = place.clear ? home : den, far = c.pos.distanceTo(to);
      if (c.t > 2 && far > 0.4 && near(to.x, to.z) > 2.8) { c.pos.lerp(to, Math.min(1, (dt * 1.3) / far)); go = 1; }
      c.deep += -c.deep * Math.min(1, dt * 6);
    } else if (c.state === "run") {
      const k = clamp(c.t / 0.75);
      c.pos.lerpVectors(c.from, c.to, ease.out(k)); go = 1; lift = 0.7;
      if (k >= 1) { c.state = "dig"; c.t = 0; sing("scurry", { gain: 0.5, rate: 0.75 }); }
    } else if (c.state === "dig") {
      c.deep = ease.inOut(clamp(c.t / 0.8)) * 1.3; go = 1 - clamp(c.t / 0.8); look = Math.sin(c.t * 34) * 0.14 * go;
      if (random() < dt * 30) spray(c.pos.x, 0.1, c.pos.z, 1, 0.09, 1.1);
      if (c.t > 0.8) { c.state = "hid"; c.t = 0; spray(c.pos.x, 0.05, c.pos.z, 12, 0.14, 0.5); }
    } else if (c.state === "hid") {
      c.deep += (1.3 - c.deep) * Math.min(1, dt * 8);
      if (c.t > 2.4) { c.state = "peep"; c.t = 0; sing("scurry", { gain: 0.35, rate: 1.6 }); }
    } else if (c.state === "peep") { // Only the eyes, looking round.
      c.deep = mix(1.3, 0.78, ease.back(clamp(c.t / 0.5))); look = Math.sin(c.t * 2.6) * 0.6;
      if (c.t > 2.6) { c.state = "up"; c.t = 0; }
    } else { c.deep = 0.78 * (1 - ease.back(clamp(c.t / 0.7))); if (c.t > 0.7) c.state = "idle"; }
    c.walk += dt * (go > 0.01 ? 22 * go : 0);
    const y = -c.deep * 0.95 * K + Math.abs(Math.sin(c.walk * 0.5)) * 0.06 * go;
    crab.position.set(c.pos.x, y, c.pos.z); crab.rotation.y = look;
    c.at.set(c.pos.x, 0.45, c.pos.z);
    mound.m = mix(mound.m, c.deep > 0.5 ? 1 : 0.001, Math.min(1, dt * 7));
    mound.p.set(c.pos.x, -0.03, c.pos.z); lay(mound);
    crab.rotation.z = (lift - 0.4) * 0.14 + Math.sin(c.walk) * 0.08 * go; // It waves by rocking; it scuttles.
  });

  // The boat that is stuck. Every good shove moves it a bit toward the water; afloat, it rings; later the tide brings it home.
  const boat = new Group();
  {
    // A tub of the kit, lying across, and a bell in a little frame on its deck.
    put(boatShape({ color: "teal", sail: false, size: 1.7 }).build([0, 0, 0], 0.5), { to: boat }).rotation.y = PI / 2;
    const p = new Part("Bell").add(lathe([[0, -0.34], [0.27, -0.36, 0.025], [0.25, -0.3, 0.03], [0.17, -0.18, 0.1], [0.13, -0.02, 0.1], [0, 0.02]]), C.brass, [0.63, 1.56, 0]).add(ball(0.065), C.ink, [0.63, 1.18, 0]);
    for (const x of [0.28, 0.98]) stick(p, [x, 0, 0], [x, 1.72, 0], 0.06, C.dark);
    stick(p, [0.2, 1.72, 0], [1.06, 1.72, 0], 0.075, C.dark);
    put(p.build([0, 0.3, 0], 0.4), { to: boat });
    boat.rotation.order = "YXZ";
    group.add(boat);
  }
  const way = { from: new Vector3(4.4, 0, -4.9), to: new Vector3(5, 0, -11.2) };
  const b = { p: new Spring(0, 0.75, 0.85), roll: new Spring(0, 1.3, 0.16), steps: 0, rest: 0, float: 0, t: 0, rings: 0, home: false, at: new Vector3() };
  function ringBell() { b.roll.kick(0.7); sing("bell", { gain: 0.9, rate: 1 }); }
  function shove(dir, speed = 3) {
    if (b.rest > 0) return;
    b.rest = 0.75;
    if (b.float) { b.roll.kick(speed > 0 ? 1.6 : 1); ringBell(); return; }
    if (b.home) b.steps = Math.floor(b.p.x * 4); // Caught on its way home: it goes on from where it is.
    b.home = false;
    b.steps = Math.min(4, b.steps + 1); b.p.to = b.steps / 4;
    b.roll.kick(1.1);
    sing("creak", { gain: 0.8, rate: 0.95 + b.steps * 0.04 });
    spray(b.at.x, 0.15, b.at.z + 0.6, 9, 0.11, 0.9);
  }
  toys.push({
    name: "boat", at: b.at, r: 1.55,
    push: shove,
    // A finger alone cannot shift it: it rocks, creaks and leans toward the water.
    tap() { if (b.float) return shove(null, 1); b.roll.kick(-1.4); b.p.kick(0.16); sing("creak", { gain: 0.4, rate: 1.2 }); },
  });
  moving.push((dt, time) => {
    b.rest -= dt;
    if (b.home) { b.p.to = Math.max(0, b.p.to - dt / 5); tide = Math.min(1, tide + dt * 0.6); if (b.p.to === 0 && b.p.x < 0.03) b.home = false; } else tide = Math.max(0, tide - dt * 0.35);
    const k = b.p.step(dt), afloat = smooth(k, 0.55, 0.85);
    if (!b.float && !b.home && b.steps === 4 && k > 0.93) { b.float = 1; b.t = 0; b.rings = 0; b.roll.kick(2.4); sing("splash", { gain: 1, rate: 0.9 }); for (let i = 0; i < 2; i++) spray(b.at.x + i - 0.5, 0.1, b.at.z + 0.7, 8, 0.08, 1.8); }
    if (b.float) {
      b.t += dt;
      if (b.rings < 3 && b.t > 0.5 + b.rings * 0.7) { b.rings++; ringBell(); }
      if (b.t > 14) { b.float = 0; b.steps = 0; b.home = true; sing("creak", { gain: 0.35, rate: 0.8 }); }
    }
    const x = mix(way.from.x, way.to.x, k), z = mix(way.from.z, way.to.z, k), y = mix(high(x, z) - 0.07, swell(time) - 0.3, afloat);
    boat.position.set(x, y + 0.3, z);
    const lean = (1 - smooth(k, 0.1, 0.8)) * 0.2; // Stuck, it lies on its side.
    boat.rotation.set(lean + b.roll.step(dt) * 0.14 + Math.sin(time * 1.6) * 0.075 * afloat, 0.2 + k * 0.12, Math.sin(time * 1.1) * 0.04 * afloat + 0.015);
    b.at.set(x, y + 0.6, z);
    // While it lies stuck, it stirs now and then by itself.
    if (!b.float && !b.home && b.steps < 4 && time % 7 < dt && time > 1) b.roll.kick(-0.9);
  });

  // ---------- in front of him: wet sand that splashes, and a fish in the pool ----------
  const PX = 1.4, PZ = 4.2;
  [[-2.4, 3.9], [-4.2, 3.6], [3.9, 5.1]].forEach(([x, z], i) => {
    let rest = 0;
    here("wetsand", x, z, 0.8, () => { if (rest > 0) return; rest = 1.2; tide = 0.7; sing("splash", { gain: 0.45, rate: 1.4 + i * 0.15 }); spray(x, 0.1, z, 14, 0.07, 1.6, null, "#dff6ff"); });
    moving.push((dt) => void (rest -= dt));
  });
  const fish = put(new Part("Fish").add(ball(0.17), C.orange, [0, 0, 0], [0, 0, 0], [0.75, 0.75, 1.5]).add(plate([[-0.14, -0.12, 0.02], [0, 0.04, 0.02], [0.14, -0.12, 0.02]], 0.05, 0.02, { rim: 1 }), C.yellow, [0, 0, -0.3], [90, 0, 0]).add(ball(0.045), C.white, [0.1, 0.07, 0.15]).add(ball(0.045), C.white, [-0.1, 0.07, 0.15]).add(ball(0.025), C.ink, [0.125, 0.08, 0.17]).add(ball(0.025), C.ink, [-0.125, 0.08, 0.17]).build([0, 0, 0], 0));
  fish.rotation.order = "YXZ"; fish.scale.setScalar(1.15);
  let leap = 0, round = 0;
  here("pool", PX, PZ, 0.95, () => { if (leap > 0) return; leap = 1; sing("splosh", { gain: 0.8, rate: 1.2 }); spray(PX, 0.15, PZ, 18, 0.08, 2, null, "#bfeeff"); });
  moving.push((dt, time) => {
    round += dt * 1.1;
    const was = leap;
    leap = Math.max(0, leap - dt * 0.9);
    if (was > 0 && !leap) spray(PX + Math.sin(round) * 0.55, 0.1, PZ + Math.cos(round) * 0.45, 8, 0.06, 1.1, null, "#bfeeff");
    fish.position.set(PX + Math.sin(round) * 0.55, 0.08 + Math.sin(PI * leap) * 1.3 + Math.sin(time * 3) * 0.015, PZ + Math.cos(round) * 0.45);
    fish.rotation.set(-Math.sin(TAU * leap) * 1.1, round + PI / 2 + Math.sin(time * 7) * 0.2, 0);
    fish.visible = leap > 0;
  });
  wake("#edc47e");

  Object.assign(place, {
    light: {
      sky: ["#5fb4f0", "#d9efee"], ground: "#e2b777", sun: ["#ffeccb", 2.9, [-0.55, 0.72, 0.52]],
      lamps: [[[-0.6, 0.55, 0.6], 3.2, 3.2], [[0.85, 0.35, -0.25], 2.4, 2.4], [[0.1, 1, 0.15], 4.5, 1.3], [[0.6, 0.15, 0.8], 2, 1.2]],
      shade: 13,
    },
    floor: { size: 9, high, grip: 0.8, mark: "#8d6440", dust: "#ecca8c" },
    air: { loop: "waves", gain: 0.2 },
    gate: [0, -6.9],
    // Where a standing robot must not be: castles, palms, the umbrella, the pier, the rocks.
    solid: [
      { x: -6.15, z: -1.6, r: 1.65 }, { x: 6.5, z: -1.2, r: 1.3 }, { x: -10.2, z: -3.6, r: 0.8 }, { x: 10.8, z: -3.2, r: 0.8 }, { x: -8.4, z: -7, r: 0.8 }, { x: 8.2, z: -7.2, r: 0.8 },
      { x: -8.7, z: 0.3, r: 1.5 }, { x: -5.6, z: -7.6, r: 1.4 }, { x: -5.6, z: -9.2, r: 1.3 }, { x: -7.6, z: -8.6, r: 1 }, { x: 9.2, z: -9.6, r: 1.3 },
    ],
    rest: [{ x: PX, z: PZ, r: 1.2 }], // Nor in the pool.
    spots: { start: [0, 0, 0], castle: [-6, 0, 0.6], ball: [7.2, 0, 1], crab: [-2.6, 0, 4.1], boat: [4.4, 0, -3.4], shells: [-5.6, 0, 5.4], pier: [-5.6, 0.6, -7] },
  });
  place.step(0, 0);
  return place;
};
