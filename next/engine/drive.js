/* The truck drives the way he pulls (engine/pull.js), or to the place he tapped.
   Pulled, the game helps: it goes that way at once, its nose swings round after it (tighter than a true truck, never backing and filling), it glides along the edge of the field and round solid things, and near what he is after it is eased onto it.
   Sent to a place it is a true truck: the front wheels steer and the back ones follow, so it needs room to turn and backs up when a place is too near beside it. It leans in bends and slides where the ground is smooth.
   Way is the driving alone, without a screen. Drive puts it on a robot and a place: wheels, engine, dust, tracks, and everything he can run into.
     const drive = new Drive(app, robot, { place, bits, free: () => robot.whole === 0 });   drive.go(point)   drive.pull(x, z, go)   drive.stop()   drive.step(dt, time)   drive.close()
   place.floor: { size, high(x, z), grip, mark }, place.toys: [{ at, r, push(dir, speed) }]. The game calls step before hands.step. */
import { BufferAttribute, BufferGeometry, Mesh, Quaternion, Vector3, Color } from "./three.js";
import { Part, ring } from "./shape.js";
import { C, like } from "./colors.js";
import { Spring, clamp, ease } from "./move.js";
import { unlit } from "./paint.js";

const turned = (a) => Math.atan2(Math.sin(a), Math.cos(a)), FAST = 5.2, ROOM = 0.9;
const BACK = -1.04, NOSE = 1.75, BASE = 2.27, LOCK = 0.78, TOP = 6.2, ROUND = BASE / Math.tan(LOCK), UP = new Vector3(0, 1, 0), V = new Vector3(), Q = new Quaternion();
export class Way {
  constructor({ x = 0, z = 0, yaw = 0, size = 9, grip = 1 } = {}) { Object.assign(this, { x, z, yaw, size, grip, fence: null, hand: null, solid: [], help: null, vx: 0, vz: 0, ax: 0, az: 0, edge: 1, round: 1, held: 0, ghost: 0, v: 0, side: 0, steer: 0, goal: null, rear: false, back: 5.5, wall: 0, since: 0, push: 0, bend: 0, tight: ROUND * (1 + 0.45 * (1 - grip)) }); }
  /** Where the point is for him: ahead (f) and to his left (s), from the middle between his back wheels. */
  seen(g) { const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw), dx = g.x - this.x - sin * BACK, dz = g.z - this.z - cos * BACK; return { f: dx * sin + dz * cos, s: dx * cos - dz * sin }; }
  to(x, z) { const d = Math.hypot(x, z), most = this.size - 0.9, k = d > most ? most / d : 1; this.goal = { x: x * k, z: z * k }; this.since = 0; this.hand = null; this.direct = false; }
  /** A tap close by: straight there, as if pulled. A true truck would back and fill first, and he sees only that it does not come. */
  near(most = 3) { const g = this.goal; if (!g || Math.hypot(g.x - this.x, g.z - this.z) > most) return; const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw); Object.assign(this, { direct: true, since: 0 /* Also one who was on his way a while, or was held: from here he has his time. */, vx: sin * this.v, vz: cos * this.v, ax: (g.x - this.x), az: (g.z - this.z), from: null, rear: false }); }
  /** He pulls: this way on the ground (x, z, one long), and how much, 0 … 1. 0 lets go: it rolls out. */
  pull(x, z, go) {
    if (!(go > 0.01)) return void (this.hand = null);
    if (!this.hand) { const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw); this.vx = sin * this.v + cos * this.side; this.vz = cos * this.v - sin * this.side; this.ax = x; this.az = z; this.from = null; }
    this.hand = { x, z, go }; this.goal = null; this.rear = false;
  }
  steered(dt) {
    const { go } = this.hand, soft = 1 - Math.exp(-dt * 18);
    // A trembling hand does not make it zigzag.
    this.ax += (this.hand.x - this.ax) * soft; this.az += (this.hand.z - this.az) * soft; let l = Math.hypot(this.ax, this.az), hx = l > 0.05 ? this.ax / l : this.hand.x, hz = l > 0.05 ? this.az / l : this.hand.z, speed = FAST * go * go; // Let go, it soon rolls to rest.
    const t = this.help; if (t) { const dx = t.x - this.x, dz = t.z - this.z, d = Math.hypot(dx, dz); if (d < t.r && d > 0.2 && (hx * dx + hz * dz) / d > 0.45) { hx += (dx / d - hx) * 0.45; hz += (dz / d - hz) * 0.45; l = Math.hypot(hx, hz); hx /= l; hz /= l; } }
    // What he pulls into, it goes along: the edge of the field and whatever is solid. walls: the way out of each.
    this.ghost -= dt; const walls = [], R = this.size + 0.3, d = Math.hypot(this.x, this.z);
    if (d > R - 0.15) walls.push([-this.x / d, -this.z / d]);
    if (this.ghost <= 0) for (const s of this.solid) { const dx = this.x - s.x, dz = this.z - s.z, k = Math.hypot(dx, dz); if (k < s.r + ROOM && k > 0.01) walls.push([dx / k, dz / k]); }
    // The edge of the picture is an edge like the field's.
    for (const [nx, nz, at] of this.fence || []) if (nx * this.x + nz * this.z - at < 0.1) walls.push([nx, nz]);
    for (const [i, [nx, nz]] of walls.entries()) { // The edge and each solid thing keep their own side, or the two would push him to and fro.
      const side = i || d <= R - 0.15 ? "round" : "edge", into = hx * nx + hz * nz; if (into >= 0) continue; let tx = -nz, tz = nx; const s = hx * tx + hz * tz;
      if (s * this[side] < -0.5) this[side] = -this[side]; // It keeps to the side it took, until he clearly means the other one.
      tx *= this[side]; tz *= this[side]; hx = tx; hz = tz; speed *= Math.max(0.6, Math.abs(s));
    }
    const k = 1 - Math.exp(-dt * (7 + 3 * this.grip)); this.vx += (hx * speed - this.vx) * k; this.vz += (hz * speed - this.vz) * k;
    for (const [nx, nz] of walls) { const into = this.vx * nx + this.vz * nz; if (into < 0) { this.vx -= nx * into; this.vz -= nz * into; } }
    // Caught in a corner: over it he goes, rather than stand there while he pulls.
    if (!this.from || go < 0.6 || Math.hypot(this.x - this.from[0], this.z - this.from[1]) > 1) { this.from = [this.x, this.z]; this.held = 0; } else if ((this.held += dt) > 0.6) { this.held = 0; this.ghost = 1.2; }
    const diff = turned(Math.atan2(hx, hz) - this.yaw), w = clamp(diff * 14, -12, 12); this.yaw += w * dt;
    let x = this.x + this.vx * dt, z = this.z + this.vz * dt; const far = Math.hypot(x, z), most = Math.max(R, d); if (far > most) { x *= most / far; z *= most / far; } this.x = x; this.z = z;
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw), was = this.v; this.v = this.vx * sin + this.vz * cos; this.side = (this.vx * cos - this.vz * sin) * (1 - this.grip); this.steer = clamp(diff, -LOCK, LOCK); this.bend = w * 0.4; this.push = clamp((this.v - was) / dt, -10, 10);
  }
  step(dt) {
    this.move(dt); if (this.fence && dt > 0) this.inside(dt);
  }
  /** fence: [[nx, nz, at] …], he is inside where nx x + nz z is at least at: what the camera shows. Whatever takes him or sends him outside, he comes softly back. */
  inside(dt) {
    for (const [nx, nz, at] of this.fence) {
      const g = this.goal, over = at - (nx * this.x + nz * this.z); if (g) { const by = at - (nx * g.x + nz * g.z); if (by > 0) { g.x += nx * by; g.z += nz * by; } }
      if (over <= 0) continue; const k = Math.min(over, (2 + 9 * over) * dt), into = this.vx * nx + this.vz * nz; this.x += nx * k; this.z += nz * k; if (into < 0) { this.vx -= nx * into; this.vz -= nz * into; }
      if (!this.hand && (Math.sin(this.yaw) * nx + Math.cos(this.yaw) * nz) * this.v < 0) this.v *= Math.exp(-dt * 9);
    }
  }
  move(dt) {
    if (this.hand) return void (dt > 0 && this.steered(dt));
    if (this.direct && this.goal && dt > 0) {
      const g = this.goal, dx = g.x - this.x, dz = g.z - this.z, d = Math.hypot(dx, dz);
      if (d < 0.3 || (this.since += dt) > 4) { this.goal = null; this.direct = false; this.arrived = true; this.v *= 0.5; return; }
      this.hand = { x: dx / d, z: dz / d, go: Math.min(0.85, 0.4 + d / 5) }; this.steered(dt); this.hand = null; return;
    }
    let want = 0, turn = 0; const g = this.goal; this.since += dt;
    if (g) {
      const { f, s } = this.seen(g), d = Math.hypot(f, s), inside = (k) => (Math.abs(s) - this.tight) ** 2 + f * f < (this.tight * k) ** 2, straight = f < 0 && Math.abs(s) < -f * 0.5 && d < this.back;
      // Too near beside him: no bend is tight enough, so he backs away first until one is. Straight behind him and near: he just backs up to it.
      // At the edge of the field he does the same: back, with the nose coming round.
      this.wall -= dt; const was = this.rear; this.rear = this.wall > 0 || straight || inside(was ? 1.1 : 0.97) || (this.since > 5 && f < 0 && d < 7);
      const there = f > -0.3 && f < NOSE - BACK && Math.abs(s) < 0.9;
      if (there || this.since > 14) { this.goal = null; this.rear = false; this.arrived = true; }
      else if (this.rear && (straight || (this.since > 5 && this.wall <= 0 && f < 0))) { turn = Math.atan((BASE * 2 * s) / (d * d)); want = -Math.max(0.6, Math.min(3, Math.sqrt(2 * 4 * d))); }
      else if (this.rear) { turn = -Math.sign(s || 1) * LOCK; want = -2.8; }
      else { turn = f < 0 ? Math.sign(s || 1) * LOCK : Math.atan((BASE * 2 * s) / (d * d)); want = Math.min(TOP * (1 - 0.42 * Math.min(1, Math.abs(turn) / LOCK)), Math.sqrt(2 * 5 * Math.max(0.1, d - (NOSE - BACK) * 0.7))); }
    }
    this.steer += clamp(clamp(turn, -LOCK, LOCK) - this.steer, -3.4 * dt, 3.4 * dt);
    const hold = 0.45 + 0.55 * this.grip, a = clamp((want - this.v) * 5, -10 * hold, (Math.abs(want) > Math.abs(this.v) ? 5.5 : 10) * hold); this.push = a; this.v += a * dt; if (!g && Math.abs(this.v) < 0.03) this.v = 0;
    // Round the back axle; what the tyres do not hold carries on straight.
    const w = (this.v / BASE) * Math.tan(this.steer), slip = 1 - this.grip; this.bend = w; this.side = (this.side - this.v * w * dt * slip) * Math.exp(-dt * (1.4 + 13 * this.grip * this.grip));
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw); let bx = this.x + sin * BACK + (sin * this.v + cos * this.side) * dt, bz = this.z + cos * BACK + (cos * this.v - sin * this.side) * dt; this.yaw += w * dt;
    let x = bx - Math.sin(this.yaw) * BACK, z = bz - Math.cos(this.yaw) * BACK; const d = Math.hypot(x, z), most = this.size + 0.6;
    if (d > most) { x *= most / d; z *= most / d; this.side = 0; if (this.v > 0) this.wall = 1.1; else this.wall = 0; this.v *= Math.exp(-dt * 9); }
    this.x = x; this.z = z;
  }
}

const LONG = 220; // So many pieces of track lie behind him before the oldest ones are gone.
export class Drive {
  constructor(app, robot, { place, bits, free = () => true, on = {} }) {
    Object.assign(this, { app, r: robot, place, bits, free, on }); const { stage } = app, g = robot.group, f = place.floor;
    this.way = new Way({ x: g.position.x, z: g.position.z, yaw: g.rotation.y, size: f.size, grip: f.grip ?? 1 }); this.hit = new Map(); this.nose = new Spring(0, 1.7, 0.4); this.lean = new Spring(0, 1.5, 0.45); this.bump = new Spring(0, 3, 0.3); this.dust = 0; this.run = 0;
    // Where he pointed: a ring that lies on the ground until he is there.
    this.flag = new Mesh(new Part().add(ring(0.62, 0.42, 0.05, 0.02), { ...like(C.yellow, "#ffd23c"), r: 0.4, g: 0.12 }).build([0, 0, 0], 0), stage.paint.solid); this.flag.visible = false; this.flag.userData.deaf = true; this.shown = new Spring(0, 2.6, 0.5); place.group.add(this.flag);
    // Two tracks, one mesh: a ribbon that goes round and round in its own memory.
    const n = LONG * 2 * 4, geo = new BufferGeometry(), index = []; this.at = new Float32Array(n * 3); for (let i = 0; i < LONG * 2; i++) index.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 2, i * 4 + 1, i * 4 + 3);
    geo.setAttribute("position", new BufferAttribute(this.at, 3)); geo.setAttribute("normal", new BufferAttribute(new Float32Array(n * 3), 3)); const mark = new Color(f.mark || "#5b4a36").toArray(); geo.setAttribute("color", new BufferAttribute(new Float32Array(n * 3).map((_, i) => mark[i % 3]), 3)); geo.setIndex(index); this.track = new Mesh(geo, unlit({ transparent: true, opacity: 0.34, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); this.track.frustumCulled = false; this.track.renderOrder = 1; place.group.add(this.track); this.piece = 0; this.last = null;
  }
  get speed() { return this.way.v; }
  get going() { return !!this.way.goal || !!this.way.hand || Math.abs(this.way.v) > 0.2; }
  /** There, please. */
  go(p, quiet) {
    if (!this.free()) return; const w = this.way, still = !this.going; w.to(p.x, p.z); const g = w.goal; this.flag.position.set(g.x, this.place.floor.high(g.x, g.z) + 0.06, g.z); this.shown.to = 1; if (!quiet) this.shown.kick(3);
    if (still) { this.app.sound.play("puff", { gain: 0.5 }); this.nose.kick(-1.2); }
  }
  /** This way, while his finger pulls (and a little after): a direction on the ground, and how much. */
  pull(x, z, go) {
    if (!this.free()) return; const still = !this.going; this.way.solid = this.walls ? [...(this.place.solid || []), ...this.walls()] : this.place.solid || []; this.way.pull(x, z, go); this.shown.to = 0;
    if (still && this.way.hand) { this.app.sound.play("puff", { gain: 0.5 }); this.nose.kick(-1.2); }
  }
  stop() { this.way.goal = null; this.way.rear = false; this.way.hand = null; }
  /** On the spot, the short way round: while he unfolds he turns to whoever plays with him. */
  turn(yaw, dt) { const w = this.way, t = Math.PI * 2, d = ((((yaw - w.yaw) % t) + t * 1.5) % t) - Math.PI; w.yaw += d * Math.min(1, dt * 2.6); this.last = null; }
  /** He was put somewhere else. */
  put(x, z, yaw) { Object.assign(this.way, { x, z, yaw, v: 0, side: 0, goal: null, rear: false, hand: null, direct: false }); this.last = null; }
  step(dt, time) {
    const w = this.way, r = this.r, f = this.place.floor, { sound } = this.app; if (!this.free() && (w.goal || w.v || w.hand)) { this.stop(); w.v *= Math.exp(-dt * 9); if (Math.abs(w.v) < 0.05) w.v = 0; }
    for (let i = 0; i < 2; i++) w.step(dt / 2); if (w.arrived) { w.arrived = false; this.on.there?.(); } if (!w.goal) this.shown.to = 0;
    const k = this.shown.step(dt); this.flag.visible = k > 0.02; this.flag.scale.setScalar(Math.max(0.02, k) * (1 + 0.09 * Math.sin(time * 6)));
    // On the ground, as it lies under his wheels.
    const g = r.group, sin = Math.sin(w.yaw), cos = Math.cos(w.yaw), high = (a, b) => f.high(w.x + sin * a + cos * b, w.z + cos * a - sin * b), fr = high(1.23, 0), ba = high(BACK, 0), le = high(0, 0.78), ri = high(0, -0.78);
    g.position.set(w.x, (fr + ba) / 2, w.z); this.nose.to = clamp(-w.push * 0.012, -0.06, 0.07); this.lean.to = clamp(w.v * w.bend * 0.011, -0.1, 0.1); g.rotation.order = "YXZ"; g.rotation.x = -Math.atan2(fr - ba, BASE) + this.nose.step(dt) + this.bump.step(dt) * 0.05; g.rotation.z = Math.atan2(le - ri, 1.56) + this.lean.step(dt);
    // Wheels.
    if (r.whole < 0.02) { for (const n in r.nodes) if (r.spec.nodes[n].wheel) { r.nodes[n].spin += (w.v * dt) / 0.4; if (r.spec.nodes[n].steer) r.nodes[n].pose.setFromAxisAngle(UP, w.steer); } } else for (const n in r.nodes) if (r.spec.nodes[n].steer) r.nodes[n].pose.identity();
    // The engine: it answers when he starts, sings when he is fast, and goes quiet a while after he has stopped.
    this.run = this.going ? 1.6 : this.run - dt; if (this.run > 0 && !this.hum) this.hum = sound.loop("engine", { gain: 0 }); if (this.run <= 0 && this.hum) { this.hum.stop(); this.hum = null; }
    const fast = Math.min(1, Math.abs(w.v) / TOP); this.hum?.set({ gain: Math.min(1, this.run) * (0.1 + 0.2 * fast), rate: 0.78 + 0.75 * fast + 0.12 * clamp(w.push / 6, 0, 1) });
    if (w.rear && w.v < -0.4) { if ((this.beep = (this.beep || 0) - dt) < 0) { this.beep = 0.62; sound.play("beep", { gain: 0.3 }); } } else this.beep = 0;
    // Dust, spray, and sliding.
    const slide = Math.abs(w.side); this.dust -= dt * (0.4 + Math.abs(w.push) * 0.35 + slide * 3) * (Math.abs(w.v) > 0.8 ? 1 : 0);
    if (this.dust < 0) { this.dust = 0.32; const s = Math.random() < 0.5 ? 0.77 : -0.77; this.bits?.puff(V.set(w.x + sin * -1.9 + cos * s, g.position.y + 0.12, w.z + cos * -1.9 - sin * s).clone(), 2, { color: f.dust || "#ecd9b4", size: 0.13 + fast * 0.1, wide: 0.6, up: 0.6 }); }
    if (slide > 0.9 && !(this.skid > 0)) { this.skid = 0.8; sound.play("skid", { gain: clamp(slide * 0.16, 0.15, 0.4), rate: 1.1 }); } this.skid -= dt;
    this.marks(sin, cos); this.touching(dt, sin, cos);
  }
  marks(sin, cos) {
    const w = this.way, x = w.x + sin * -1.5, z = w.z + cos * -1.5, f = this.place.floor; if (!this.last) return void (this.last = { x, z, sin, cos }); if (Math.hypot(x - this.last.x, z - this.last.z) < 0.16) return;
    const L = this.last, put = (i, a, b, s, c, o) => { const px = a + c * o, pz = b - s * o; this.at.set([px, f.high(px, pz) + 0.02, pz], i * 3); };
    for (const [n, m] of [[0, 0.78], [1, -0.78]]) { const i = (this.piece * 2 + n) * 4; put(i, L.x, L.z, L.sin, L.cos, m - 0.13); put(i + 1, L.x, L.z, L.sin, L.cos, m + 0.13); put(i + 2, x, z, sin, cos, m - 0.13); put(i + 3, x, z, sin, cos, m + 0.13); }
    this.piece = (this.piece + 1) % LONG; this.last = { x, z, sin, cos }; this.track.geometry.attributes.position.needsUpdate = true;
  }
  /** Whatever stands in his way gets a push, in the direction he drives. */
  touching(dt, sin, cos) {
    const w = this.way, fast = Math.max(Math.abs(w.v), Math.abs(w.side)); if (fast < 0.35) return;
    for (const t of this.place.toys) {
      const again = (this.hit.get(t) || 0) - dt; this.hit.set(t, again); if (again > 0) continue; const dx = t.at.x - w.x, dz = t.at.z - w.z, f = clamp(dx * sin + dz * cos, -1.6, 1.35), nx = dx - sin * f, nz = dz - cos * f, d = Math.hypot(nx, nz); if (d > t.r + 0.82 || (t.at.y - this.r.group.position.y) > 2.4) continue;
      const go = Math.sign(w.v) || 1; V.set(nx / (d || 1) + sin * go * 0.9, 0, nz / (d || 1) + cos * go * 0.9).normalize(); if (V.x * sin * go + V.z * cos * go < -0.2) continue; // He drives away from it.
      this.hit.set(t, 0.45); t.push?.(V.clone(), fast); this.on.hit?.(t, fast); if (!t.soft) { this.bump.kick(clamp(fast * 0.5, 0.6, 2.4)); w.v *= 0.86; }
    }
  }
  close() { this.hum?.stop(); this.flag.removeFromParent(); this.flag.geometry.dispose(); this.track.removeFromParent(); this.track.geometry.dispose(); this.track.material.dispose(); }
}
