/* What makes a robot alive: every joint hangs on a spring, he breathes, blinks, looks where the finger is, bends his knees when he lands.
   body.pose({ armL: [forward, out, twist, bend], legL: [forward, out, bend], head: [turn, nod, tilt], squat: 0…1, lean: [front, side], grip: [left, right] })   degrees; what is not named goes back to rest
   body.act("cheer")   one of ACTS, on the stage's clock; a new one ends the old one. body.busy says if one runs
   body.look(point) looks at a point of the world, body.look(null) no more. body.hold("shoulderL", q) and body.free(): for his hand (hands.js) */
import { Quaternion, Vector3 } from "./three.js";
import { Spring, clamp } from "./move.js";

const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1), RAD = Math.PI / 180, q = new Quaternion(), a = new Quaternion(), d = new Quaternion(), v = new Vector3(), w = new Vector3();
const about = (axis, deg) => new Quaternion().setFromAxisAngle(axis, deg * RAD);
const JOINTS = ["shoulderL", "shoulderR", "elbowL", "elbowR", "hipL", "hipR", "kneeL", "kneeR", "footL", "footR", "head"], SPEED = { shoulderL: 2.3, shoulderR: 2.3, elbowL: 2.8, elbowR: 2.8, head: 2.2 };

export class Body {
  constructor(robot, film) {
    this.r = robot; this.film = film;
    this.j = Object.fromEntries(JOINTS.filter((n) => robot.nodes[n]).map((n) => [n, { q: new Quaternion(), w: new Vector3(), goal: new Quaternion(), stiff: SPEED[n] || 3, calm: 0.62, kept: false }]));
    this.squat = new Spring(0, 2.6, 0.42); this.lean = [new Spring(0, 2, 0.6), new Spring(0, 2, 0.6)]; this.grip = [new Spring(0, 4, 0.7), new Spring(0, 4, 0.7)];
    this.up = 0; this.air = 0; this.lid = 1; this.next = 2; this.seen = null; this.gaze = [new Spring(0, 2.4, 0.8), new Spring(0, 2.4, 0.8)]; this.face = [new Spring(0, 1.5, 0.8), new Spring(0, 1.5, 0.8)];
    this.awake = 1; this.breath = Math.random() * 6; this.busy = false; this.run = null;
  }
  /** One whole pose. Joints that he put somewhere himself (kept) stay there, unless all is said. */
  pose(p = {}, { stiff = 1, calm = 0.62, all = false } = {}) {
    this.last = p;
    const set = (n, r) => { const j = this.j[n]; if (!j || (j.kept && !all)) return; j.kept = false; j.goal.copy(r); j.stiff = (SPEED[n] || 3) * stiff; j.calm = calm; };
    for (const [L, s] of [["L", 1], ["R", -1]]) {
      const [f = 0, o = 0, t = 0, b = 0] = p["arm" + L] || [6, 4, 0, 12], [lf = 0, lo = 0, lb = 0, ft] = p["leg" + L] || [];
      set("shoulder" + L, about(Z, o * s).multiply(about(X, -f)).multiply(about(Y, t * s))); set("elbow" + L, about(X, -b));
      set("hip" + L, about(Z, lo * s).multiply(about(X, -lf))); set("knee" + L, about(X, lb)); set("foot" + L, about(X, ft ?? lf - lb));
    }
    const [turn = 0, nod = 0, tilt = 0] = p.head || []; this.nod = p.head ? about(Y, turn).multiply(about(X, nod)).multiply(about(Z, tilt)) : null;
    this.squat.to = p.squat || 0; this.lean[0].to = (p.lean?.[0] || 0) * RAD; this.lean[1].to = (p.lean?.[1] || 0) * RAD; this.grip[0].to = p.grip?.[0] ?? 0; this.grip[1].to = p.grip?.[1] ?? 0;
  }
  hold(n, r, stiff = 5) { const j = this.j[n]; if (j) { j.goal.copy(r); j.kept = true; j.stiff = stiff; j.calm = 0.8; } }
  free() { for (const j of Object.values(this.j)) j.kept = false; this.pose(); }
  look(point) { this.seen = point; }
  joint(n) { return this.r.group.worldToLocal(this.r.nodes[n].getWorldPosition(new Vector3())); }
  /** Hand or foot to a point of his own space (limb: armL, armR, legL, legR): two bones, so shoulder and elbow can only turn one way. Elbows go out and back, knees to the front. */
  reach(limb, to, stiff = 4) {
    const r = this.r, L = limb.slice(-1), s = L === "L" ? 1 : -1, arm = limb.startsWith("arm"), [A, B, C] = arm ? ["shoulder", "elbow", "hand"] : ["hip", "knee", "foot"], m = (n) => r.nodes[n + L].mid, a0 = m(A), b0 = m(B), c0 = m(C), one = a0.distanceTo(b0), two = b0.distanceTo(c0), root = a0.clone().setY(a0.y - (r.nodes.body.mid.y - this.joint("body").y)), loose = arm && (r.nodes["swing" + L] || r.nodes[A + L]).shift; if (loose) root.add(loose); // An arm that hangs on a cable beside him.
    to = to.clone();
    // Arms go round his chest, never through it. A foot never goes into the ground, and never behind him.
    if (arm) { if (Math.abs(to.x) < 1.15 && to.z < 0.95) to.z = 0.95 + (1.15 - Math.abs(to.x)) * 0.25; to.x = clamp(to.x * s, -0.75, 4) * s; } else { to.y = Math.max(0.3, to.y); to.x = clamp(to.x * s, 0.12, 1.5) * s; to.z = Math.max(-0.5, to.z + (to.y > 0.5 ? 0.3 : 0)); }
    const d = to.clone().sub(root), l = clamp(d.length(), Math.abs(one - two) + 0.18, one + two - 0.012); d.normalize();
    const bend = arm ? new Vector3(0.75 * s, -0.35, -0.9) : new Vector3(0.12 * s, 0.25, 1), k = (one * one + l * l - two * two) / (2 * one * l), side = bend.addScaledVector(d, -bend.dot(d)).normalize(), mid = d.clone().multiplyScalar(one * k).addScaledVector(side, one * Math.sqrt(Math.max(0, 1 - k * k))), tip = d.clone().multiplyScalar(l);
    const u0 = b0.clone().sub(a0).normalize(), f0 = c0.clone().sub(b0).normalize(), R = new Quaternion().setFromUnitVectors(u0, mid.clone().normalize()), f1 = tip.sub(mid).normalize().applyQuaternion(R.clone().invert()), F = new Quaternion().setFromUnitVectors(f0, f1);
    this.hold(A + L, R, stiff); this.hold(B + L, F, stiff * 1.1);
    if (!arm) { this.hold("foot" + L, R.multiply(F).invert(), stiff); this.lean[1].to = -s * clamp((to.y - 0.3) * 0.09, 0, 0.09); }
  }
  /** Both hands around something: at() is its middle in the world, half how far it goes to each side. null: he lets go. */
  carry(at, half = 0.6) { this.load = at && { at, half }; if (!at) { for (const n of ["shoulderL", "shoulderR", "elbowL", "elbowR"]) if (this.j[n]) this.j[n].kept = false; this.pose(); } }
  /** Off the ground. He comes down by himself; landed(speed) tells how hard. */
  /** On the moon (heavy 0.3) he goes higher and comes down slowly. */
  jump(speed = 5) { this.up = speed * (this.heavy ?? 1) ** 0.25; this.air = Math.max(this.air, 0.001); }

  step(dt, time) {
    const r = this.r, still = r.whole < 0.02;
    if (this.load) for (const [L, s] of [["L", 1], ["R", -1]]) { if (this.his === "arm" + L) continue; /* This arm his finger has. */ const to = r.group.worldToLocal(v.copy(this.load.at())).clone(); to.x += s * (this.load.half + 0.16); to.z -= 0.12; this.reach("arm" + L, to, 3.2); this.grip[s > 0 ? 0 : 1].to = 0.35; }
    for (const [n, j] of Object.entries(this.j)) {
      if (n === "head") continue;
      this.turn(j, j.goal, dt);
      r.turn(n, j.q);
    }
    // The knees: springs under him, on top of whatever the legs do.
    const legs = r.t[r.spec.stand] > 0.98, s = clamp(this.squat.step(dt) + (legs ? 0.018 + Math.sin(time * 1.9 + this.breath) * 0.012 : 0), -0.12, 1.25) * (legs ? 44 : 0);
    if (legs) for (const L of ["L", "R"]) for (const [n, k] of [["hip", -1], ["knee", 2], ["foot", -1]]) { const j = this.j[n + L]; if (j) r.turn(n + L, q.copy(j.q).multiply(a.setFromAxisAngle(X, s * k * RAD))); }
    const kick = Math.sin(time * 1.9 + this.breath + 0.6) * 1.1 * RAD; // Breathing goes into his arms a little later than into his knees.
    for (const [L, d] of [["L", 1], ["R", -1]]) if (this.j["shoulder" + L] && r.t["arm" + L] > 0.98) r.turn("shoulder" + L, q.copy(this.j["shoulder" + L].q).premultiply(a.setFromAxisAngle(Z, kick * d)));
    // His hands: fingers and thumb close around something.
    for (const [i, L] of ["L", "R"].entries()) { const g = this.grip[i].step(dt), d = i ? -1 : 1; if (r.nodes["fingers" + L]) { r.turn("fingers" + L, a.setFromAxisAngle(Z, -g * 46 * d * RAD)); r.turn("thumb" + L, a.setFromAxisAngle(Z, g * 30 * d * RAD)); } }
    // In the air, and down again.
    if (this.aloft != null) { this.air = this.aloft; this.up = 0; } // He flies: something else says how high.
    else if (this.air > 0) { this.up -= 15 * (this.heavy ?? 1) * dt; this.air += this.up * dt; if (this.air <= 0) { const hard = -this.up; this.air = 0; this.up = 0; this.squat.kick(hard * 1.1); this.landed?.(hard); } }
    r.air = Math.max(0, this.air);
    r.tilt.x = this.lean[0].step(dt); r.tilt.z = this.lean[1].step(dt);
    // His head and his eyes: where the finger is, or where something happens. In the truck he can only turn it a little.
    const h = r.nodes.head, jh = this.j.head, room = r.t.head > 0.9 ? 1 : 0.3;
    let y = 0, p = 0;
    if (this.seen) { v.copy(typeof this.seen === "function" ? this.seen() : this.seen); r.group.worldToLocal(v); h.getWorldPosition(w); r.group.worldToLocal(w); v.sub(w); y = Math.atan2(v.x, Math.max(0.2, v.z)); p = -Math.atan2(v.y, Math.max(0.6, Math.hypot(v.x, v.z))); }
    const fy = this.face[0], fp = this.face[1]; fy.to = clamp(y, -1, 1) * 0.72 * room; fp.to = clamp(p, -0.5, 0.6) * 0.7 * room; fy.step(dt); fp.step(dt);
    if (jh) { if (jh.kept) this.turn(jh, jh.goal, dt); else { q.setFromAxisAngle(Y, fy.x).multiply(a.setFromAxisAngle(X, fp.x)); if (this.nod) q.multiply(this.nod); this.turn(jh, q, dt); } r.turn("head", jh.q); }
    this.gaze[0].to = clamp(y - fy.x, -0.6, 0.6) * 0.07; this.gaze[1].to = clamp(-(p - fp.x), -0.5, 0.5) * 0.06;
    const gx = this.gaze[0].step(dt), gy = this.gaze[1].step(dt);
    if ((this.next -= dt) < 0) { this.next = Math.random() < 0.2 ? 0.28 : 1.6 + Math.random() * 3.4; this.shut = 0.13; }
    r.spec.idle?.(r, this, dt, time); // A tail, wings, a jaw: whatever only this robot has.
    this.shut = Math.max(0, (this.shut || 0) - dt); this.lid += ((this.shut > 0 ? 0.08 : this.awake) - this.lid) * Math.min(1, dt * 34);
    for (const n of ["eyeL", "eyeR"]) { const o = r.nodes[n]; if (o) { (o.shift ||= new Vector3()).set(gx, gy, 0); o.scale.y = Math.max(0.05, this.lid); } }
    return still;
  }
  // A spring for turning: no gimbals, no jumps, it takes the short way.
  turn(j, goal, dt) {
    d.copy(j.q).invert().premultiply(goal); if (d.w < 0) d.set(-d.x, -d.y, -d.z, -d.w); // Not q: the goal may be q itself.
    const l = Math.hypot(d.x, d.y, d.z), ang = 2 * Math.atan2(l, d.w), k = j.stiff * Math.PI * 2; v.set(d.x, d.y, d.z).multiplyScalar(l > 1e-7 ? ang / l : 0);
    const n = Math.max(1, Math.ceil(dt * k * 2.5)), h = dt / n; // Steps small enough that even the stiffest joint is slowed, never stopped.
    for (let i = 0; i < n; i++) { j.w.addScaledVector(v, k * k * h).multiplyScalar(Math.max(0, 1 - 2 * j.calm * k * h)); const s = j.w.length() * h; if (s > 1e-7) { w.copy(j.w).normalize(); j.q.premultiply(a.setFromAxisAngle(w, s)).normalize(); v.addScaledVector(j.w, -h); } }
  }

  /** Something he does. Every one ends standing still. Returns when it is over: true, or false when something else came in between. */
  async act(name, how) {
    const run = (this.run = {}), f = this.film, on = () => this.run === run, go = async (seconds, p, o) => { if (!on()) throw run; this.pose(p, o); await f.wait(seconds); if (!on()) throw run; };
    this.busy = true;
    try { await ACTS[name](go, this, how); if (!on()) return false; this.pose(); this.busy = false; return true; } catch (e) { if (e !== run) throw e; this.awake = 1; this.r.whirl = this.r.shove.x = 0; return false; }
  }
  stop() { this.run = null; this.busy = false; this.aloft = null; this.awake = 1; this.r.whirl = this.r.shove.x = 0; this.pose(); }
}

/* The acts. go(seconds, pose): takes this pose and stays that long. Every one starts with a small movement the other way. */
const UP = [-10, 158, 0, 14], HIPS = [-24, 34, -50, 82], BACK = [-36, 14, 0, 34];
export const HOLD = [40, 0, 24, 58];
export const ACTS = {
  async cheer(go, b) { await go(0.26, { squat: 0.62, armL: BACK, armR: BACK, head: [0, 14] }, { stiff: 1.3 }); b.jump(5.2); await go(0.5, { armL: UP, armR: UP, head: [0, -16], legL: [4, 8], legR: [4, 8] }, { stiff: 1.5 }); await go(0.34, { armL: [0, 140, 0, 30], armR: [0, 140, 0, 30], head: [0, -8] }); await go(0.3, { armL: UP, armR: [-10, 120, 0, 40], head: [10, -8, 6] }); await go(0.4, { armR: UP, armL: [-10, 120, 0, 40], head: [-10, -8, -6] }); },
  async wave(go) { await go(0.22, { squat: 0.12, head: [0, 4] }); const w = (o) => ({ armL: [18, o, 0, 26], armR: HIPS, head: [12, -4, 8], lean: [0, 2.5] }); await go(0.34, w(140)); for (let i = 0; i < 3; i++) { await go(0.17, w(122)); await go(0.17, w(154)); } },
  async nod(go) { for (let i = 0; i < 2; i++) { await go(0.17, { head: [0, 20], squat: 0.1 }); await go(0.2, { head: [0, -6] }); } },
  async muscles(go) { await go(0.24, { squat: 0.3, armL: BACK, armR: BACK }); await go(0.75, { armL: [0, 92, 0, 0], armR: [0, 92, 0, 0], legL: [0, 12], legR: [0, 12], head: [0, -4] }, { stiff: 1.4 }); await go(0.3, { armL: [0, 92, 90, 100], armR: [0, 92, 90, 100], legL: [0, 12], legR: [0, 12], squat: 0.2, head: [-24, 0] }, { stiff: 1.4 }); await go(0.7, { armL: [0, 100, 90, 118], armR: [0, 84, 90, 88], legL: [0, 12], legR: [0, 12], head: [24, 0] }); },
  async dance(go) { for (let i = 0; i < 3; i++) { await go(0.26, { squat: 0.34, armL: [40, 30, 0, 80], armR: [-20, 30, 0, 60], head: [14, 0, 8], lean: [0, 4], legR: [0, 10] }); await go(0.26, { squat: 0.02, armL: [10, 60, 0, 60], armR: [10, 60, 0, 60] }); await go(0.26, { squat: 0.34, armR: [40, 30, 0, 80], armL: [-20, 30, 0, 60], head: [-14, 0, -8], lean: [0, -4], legL: [0, 10] }); await go(0.22, { squat: 0.02, armL: [10, 60, 0, 60], armR: [10, 60, 0, 60] }); } },
  async hand(go, b) { await go(0.6, { armL: [48, 10, -20, 74], head: [22, 16] }); await go(0.3, { armL: [48, 10, 30, 74], head: [22, 16], grip: [1, 0] }); await go(0.3, { armL: [48, 10, 30, 74], head: [22, 16] }); await go(0.4, { armL: [48, 10, -20, 74], head: [22, 16], grip: [1, 0] }); await go(0.4, { armL: [48, 10, 0, 60], head: [0, -6] }); },
  // What he can read and spell: the robot does what the word says.
  async hop(go, b) { for (let i = 0; i < 3; i++) { await go(0.2, { squat: 0.55, armL: BACK, armR: BACK }, { stiff: 1.5 }); b.jump(4.1); await go(0.56, { armL: [10, 62, 0, 40], armR: [10, 62, 0, 40], legL: [22, 4, 44], legR: [22, 4, 44], head: [0, -8] }, { stiff: 1.6 }); } },
  async jump(go, b) { await go(0.42, { squat: 0.95, armL: BACK, armR: BACK, head: [0, 18], lean: [6, 0] }, { stiff: 1.1 }); b.jump(8); await go(0.95, { armL: UP, armR: UP, legL: [14, 12, 20], legR: [14, 12, 20], head: [0, -18] }, { stiff: 1.6 }); await go(0.5, { squat: 0.5, armL: [30, 30, 0, 40], armR: [30, 30, 0, 40] }); },
  async nap(go, b) { await go(0.5, { armL: [10, 120, 0, 60], armR: HIPS, head: [0, -20], lean: [-4, 0] }, { stiff: 0.6 }); b.awake = 0.05; await go(1, { squat: 1.05, armL: [16, 8, 0, 30], armR: [16, 8, 0, 30], head: [0, 26, 14], lean: [7, 0] }, { stiff: 0.45 }); for (let i = 0; i < 2; i++) { await go(0.62, { squat: 0.92, armL: [14, 10, 0, 28], armR: [14, 10, 0, 28], head: [0, 20, 14], lean: [5, 0] }, { stiff: 0.45 }); await go(0.62, { squat: 1.08, armL: [16, 8, 0, 30], armR: [16, 8, 0, 30], head: [0, 28, 15], lean: [8, 0] }, { stiff: 0.45 }); } b.awake = 1; await go(0.35, { armL: [20, 60, 0, 50], armR: [20, 60, 0, 50], head: [18, -10] }, { stiff: 1.8 }); },
  async dig(go) { for (let i = 0; i < 3; i++) { await go(0.32, { squat: 0.75, lean: [18, 0], armL: [30, 4, -20, 20], armR: [44, 4, -20, 34], head: [0, 16] }, { stiff: 1.3 }); await go(0.34, { squat: 0.2, lean: [-3, 5], armL: [74, 20, -10, 40], armR: [84, 26, -10, 30], head: [-20, -4] }, { stiff: 1.4 }); } },
  async tip(go) { await go(0.6, { lean: [0, 15], armL: [0, 84, 0, 8], armR: [0, 40, 0, 20], legL: [0, 26], head: [0, 0, 12] }, { stiff: 0.8, calm: 0.4 }); await go(0.55, { lean: [0, 19], armL: [0, 120, 0, 8], armR: [0, 20, 0, 20], legL: [0, 38], head: [0, 0, 16] }, { stiff: 0.8, calm: 0.4 }); await go(0.5, { lean: [0, -13], armL: [0, 30, 0, 10], armR: [0, 96, 0, 8], legR: [0, 26], head: [0, 0, -10] }, { calm: 0.4 }); },
  async run(go, b) { await go(0.2, { squat: 0.4, lean: [5, 0], armL: BACK, armR: [40, 6, 0, 90] }); for (let i = 0; i < 12; i++) { const l = i % 2, front = [52, 0, 66], back = [-20, 0, 34], f = [46, 6, 0, 96], r = [-40, 8, 0, 80]; b.squat.kick(1.6); await go(0.15, { squat: 0.12, lean: [9, l ? 1.5 : -1.5], legL: l ? front : back, legR: l ? back : front, armL: l ? r : f, armR: l ? f : r, head: [0, -4] }, { stiff: 2.1 }); } },
  async zip(go, b) { const r = b.r, slide = (x, s) => b.film.play(s, ((from) => (t) => (r.shove.x = from + (x - from) * t))(r.shove.x)); await go(0.4, { squat: 0.7, lean: [4, -8], armL: BACK, armR: BACK }); for (const x of [1.5, -1.5, 1.1, 0]) { const way = Math.sign(x - r.shove.x); b.pose({ squat: 0.35, lean: [0, -16 * way], armL: way > 0 ? [0, 14] : [0, 80], armR: way > 0 ? [0, 80] : [0, 14], head: [26 * way, 0] }, { stiff: 2 }); await slide(x, 0.24); await go(0.1, { squat: 0.5, lean: [0, 12 * way] }, { stiff: 2 }); } r.shove.x = 0; },
  async spin(go, b) { const r = b.r; await go(0.32, { squat: 0.5, armL: [40, -6, 0, 60], armR: [-30, 40, 0, 60], head: [-20, 0] }); b.pose({ armL: [0, 88], armR: [0, 88], legR: [30, 6, 74], head: [0, -6] }, { stiff: 1.8 }); await b.film.play(1.5, (t) => (r.whirl = (1 - (1 - t) ** 2.2) * Math.PI * 6)); r.whirl = 0; await go(0.4, { squat: 0.3, lean: [0, 6], armL: [0, 40, 0, 20], armR: [0, 40, 0, 20], head: [0, 6, 10] }); await go(0.3, { lean: [0, -5], armL: [0, 30, 0, 20], armR: [0, 30, 0, 20], head: [0, 6, -8] }); },
  async stop(go, b) { for (let i = 0; i < 5; i++) { const l = i % 2; b.squat.kick(1.4); await go(0.15, { squat: 0.12, lean: [8, 0], legL: l ? [48, 0, 62] : [-18, 0, 30], legR: l ? [-18, 0, 30] : [48, 0, 62], armL: l ? [-36, 8, 0, 80] : [44, 6, 0, 94], armR: l ? [44, 6, 0, 94] : [-36, 8, 0, 80] }, { stiff: 2.1 }); } b.squat.kick(3); await go(1.15, { squat: 0.24, lean: [-6, 0], armL: [90, 0, 0, 2], armR: HIPS, legL: [16, 4, 6], head: [0, 4] }, { stiff: 2, calm: 0.5 }); },
  async clap(go) { for (let i = 0; i < 5; i++) { await go(0.15, { squat: 0.05, armL: [62, 26, 0, 46], armR: [62, 26, 0, 46], head: [0, -4] }, { stiff: 1.9 }); await go(0.15, { squat: 0.2, armL: [66, -16, 0, 50], armR: [66, -16, 0, 50], head: [0, 4] }, { stiff: 2.2 }); } },
  async kick(go) { await go(0.42, { lean: [5, -3], legR: [-34, 4, 58], armL: [50, 20, 0, 40], armR: [-40, 20, 0, 30], head: [0, 12] }); await go(0.5, { lean: [-9, -3], legR: [78, 4, 6], armL: [-30, 34, 0, 30], armR: [40, 40, 0, 30], head: [0, -6] }, { stiff: 2.1, calm: 0.5 }); await go(0.3, { squat: 0.3 }); },
  async rock(go) { for (let i = 0; i < 5; i++) { const d = i % 2; await go(0.18, { squat: 0.4, legL: [0, 14], legR: [0, 14], armL: [30, 60, -30, 84], armR: [36, 2, 30, 84], head: [d ? 10 : -10, 24], lean: [4, d ? 3 : -3] }, { stiff: 1.8 }); await go(0.18, { squat: 0.12, legL: [0, 14], legR: [0, 14], armL: [30, 60, -30, 84], armR: [24, 2, 30, 62], head: [d ? 10 : -10, -10], lean: [-3, 0] }, { stiff: 1.8 }); } await go(0.7, { armL: [30, 60, -30, 84], armR: UP, squat: 0.3, legL: [0, 16], legR: [0, 16], head: [0, -20] }, { stiff: 1.5 }); },
  // Both hands out in front: he takes something, looks at it.
  async take(go, b, how = 1.2) { await go(how, { squat: 0.12, armL: HOLD, armR: HOLD, head: [0, 14] }); },
  // Not this one: he shakes his head, twice, and lifts his hands a little.
  async no(go) { for (let i = 0; i < 4; i++) await go(0.17, { head: [i % 2 ? 20 : -20, 6], armL: [20, 26, 30, 50], armR: [20, 26, 30, 50], squat: 0.1 }, { stiff: 1.5 }); },
  async shrug(go) { await go(0.34, { armL: [24, 40, 60, 92], armR: [24, 40, 60, 92], head: [0, 2, 14], squat: 0.12 }); await go(0.4, { armL: [24, 34, 60, 84], armR: [24, 34, 60, 84], head: [0, 2, -10], squat: 0.05 }); },
  async shiver(go) { for (let i = 0; i < 7; i++) await go(0.075, { head: [i % 2 ? 7 : -7, 6], squat: 0.18, armL: [30, 6, 0, 96], armR: [30, 6, 0, 96], lean: [0, i % 2 ? 1.6 : -1.6] }, { stiff: 2.2 }); },
};
