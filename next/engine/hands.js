/* His hands on a robot. He moves exactly what he touches, found by what is drawn under his finger, with 10 points around it:
   - a folded part follows his finger along its true way, heavy where it is heavy, clicks where it clicks; from a third on it finishes by itself, before that it springs back. A tap does the whole pull.
   - an arm, a leg, the head of the robot stay where he puts them.
   - his body turns him, one to one: he stands still when the finger does, and runs out slowly only when he was let go in a swing. While his legs are folded, a pull up or down on the body unfolds them.
   Nothing beside him belongs to him: there the background is touched. What he stands on may turn him as well: turn(true), swipe(dx) …, turn(false).
   all: whatever he pulls, the rest of him comes along: never half a robot (outside, where there is no lever).
   job: a job is going on, and he moves what he touches as ever: his body turns him, arms, legs and head follow the finger. Only what the job itself opens and closes comes a little way and springs back, and a tap folds nothing.
   feel (in the robot's own file, by pull): { out: which way on the screen when in doubt, far: how much of the screen a whole pull takes, heavy: [[from, to, how heavy]], clicks: [where it clicks], stuck: how long it resists before it jumps out by itself, end: [sound, loud, jolt] } */
import { Matrix4, Quaternion, Raycaster, Vector3 } from "./three.js";
import { Spring, clamp } from "./move.js";
import { wave } from "./paint.js";

const NEAR = [[0, 0], ...Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4) * 10, Math.sin(i * Math.PI / 4) * 10])], SCHEDULE = { legs: [0, 0.6], armL: [0.3, 0.84], armR: [0.38, 0.9], head: [0.8, 1] }, FEEL = { far: 0.32, heavy: [], clicks: [], stuck: 0, end: ["clunk", 0.8, 0.5] }, V = new Vector3(), W = new Vector3(), Q = new Quaternion(), DOWN = new Vector3(0, -1, 0);
export class Hands {
  /** on: { pull(name, done), whole(robot?), tap(node), turned() }. Everything may be missing. */
  constructor(app, robot, body, on = {}) {
    Object.assign(this, { app, r: robot, b: body, on });
    const spec = robot.spec;
    this.p = Object.fromEntries(spec.pulls.map((n) => [n, { ...FEEL, ...spec.feel?.[n], name: n, want: 0, v: 0, held: false, goal: null, peek: new Spring(0, 1.7, 0.32), give: new Spring(0, 5.2, 0.2) }]));
    this.yaw = robot.group.rotation.y; this.spin = 0; this.to = null; this.still = 0; this.off = false; this.all = false; this.job = false; this.way = this.yaw; this.was = 0; this.drops = []; this.quiet = 9; this.loud = 0;
    this.limbs = spec.grips.filter((g) => g.limb); this.moved = 0; this.turning = false; this.names = new Map(Object.entries(robot.nodes).map(([n, o]) => [o, n]));
    // What he took hold of: at, a point of the part o. h: what it unfolds. g: the arm, leg or head it is.
    const at = new Vector3(), out = new Vector3(), here = () => o.localToWorld(out.copy(at)), tall = spec.size[2]; let mode = "", o = null, h = null, g = null, saw = null;
    this.drops.push(app.touch.add({
      at: () => robot.group.localToWorld(out.set(0, tall * 0.4, 0)), shape: () => robot.group, off: () => this.off,
      reach: () => { const { stage } = app, m = robot.group.localToWorld(out.set(0, tall * 0.4, 0)), a = stage.spot(m), b = stage.spot(m.addScaledVector(stage.camera.up, 1)); return tall * 0.95 * Math.hypot(a[0] - b[0], a[1] - b[1]); },
      down: (p) => {
        robot.rest?.(false); // While he only drives he is one welded piece, whose parts no finger finds.
        const on = this.touched(p.x, p.y); this.still = this.spin = 0; mode = ""; if (this.to !== null) { this.to = null; this.on.turned?.(); } /* Under the finger he stands still, also while he runs out or comes back. */ if (!on) return;
        o = on.o; at.copy(on.at); ({ h = null, g = null } = this.does(on.n)); mode = h ? "pull" : g ? "limb" : "body"; saw = this.job ? body.seen : null; body.look(here);
        if (h) this.grab(h, g, at.clone(), o, p); else if (g) this.take(g, p, here().clone()); else { this.turn(true); this.app.sound.play("grab", { gain: 0.25 }); } // Heard at once, also in the middle of what he does.
        this.on.down?.(g || {});
      },
      move: (p) => {
        this.still = 0;
        if (mode === "body") { // The first bit of the way says what he means.
          const x = Math.abs(p.x - p.from[0]), y = Math.abs(p.y - p.from[1]), legs = this.p[spec.stand]; if (Math.max(x, y) < 6) return;
          if (y > x * 1.3 && legs && !legs.held && robot.t[spec.stand] < 0.02) { mode = "pull"; h = legs; this.turn(false); this.grab(h, null, at.clone(), o, { x: p.from[0], y: p.from[1] }); }
          else { mode = "turn"; return this.swipe(p.x - p.from[0]); }
        }
        if (mode === "pull") this.draw(h, p); else if (mode === "limb") this.reach(g, p); else if (mode === "turn") this.swipe(p.dx);
      },
      up: (p) => { if (mode === "pull") this.let(h, Math.hypot(p.x - p.from[0], p.y - p.from[1]) < 14); else if (mode === "limb") this.leave(g); this.turn(false); if (body.seen === here) body.look(saw); mode = ""; },
      tap: () => { if (this.job) return void this.on.tap?.(g || {}); if (mode === "pull" || !mode) return; if (robot.whole < 1) return this.go(1); if (g) this.relax(g); this.on.tap?.(g || {}); },
    }));
  }
  /** The part of him under this point of the screen, or within 10 points of it: { n: its name, o: itself, at: the point of it, in its own measure }. */
  touched(x, y) {
    for (const [a, b] of NEAR) for (const hit of this.under(x + a, y + b)) { let o = hit.object, drawn = true; for (let k = o; k && k !== this.r.group; k = k.parent) if (!k.visible) drawn = false; if (!drawn) continue; while (o && !this.names.has(o)) o = o.parent; if (o) return { n: this.names.get(o), o, at: o.worldToLocal(hit.point.clone()) }; }
    return null;
  }
  /** What this part does when he pulls it: {h} it unfolds, {g} it is posed, or nothing: it belongs to his body. */
  does(n) {
    const specs = this.r.spec.nodes, chain = []; for (let k = n; k; k = specs[k].up) chain.push(k);
    for (const k of chain) { const by = specs[k].moves?.map((m) => m.by).find((b) => this.p[b] && this.r.t[b] < 0.98); if (by) return { h: this.p[by] }; }
    for (const k of chain) { const g = this.limbs.find((g) => g.node === k); if (g) return { g }; }
    const side = /[LR]$/.exec(n)?.[0]; if (!specs[n].wheel) for (const k of chain) for (const m of specs[k].moves || []) { const g = this.limbs.find((g) => g.pull === m.by && (g.limb === "head" || g.limb.slice(-1) === side)); if (g) return { g }; } // A shoulder belongs to its arm, a hip to its leg.
    return {};
  }
  close() { this.drops.forEach((f) => f()); }

  // ---------- folded parts ----------
  grab(h, g, at, o, p) {
    const r = this.r, keep = r.t[h.name], way = [];
    // The true way of this very point, from folded to unfolded, as he stands now.
    for (let i = 0; i <= 20; i++) { r.t[h.name] = i / 20; r.shape(); way.push(r.group.worldToLocal(o.localToWorld(new Vector3().copy(at)))); }
    r.t[h.name] = keep; r.shape();
    const s = this.app.stage.spot(this.r.group.localToWorld(V.copy(way[Math.round(keep * 20)])));
    Object.assign(h, { way, held: true, goal: null, want: keep, first: h.scrub ? 0 : keep /* What the hand only shows him is still folded: his pull unfolds it. */, from: [p.x, p.y], grip: [s[0] - p.x, s[1] - p.y], scrub: false });
    this.app.sound.play("grab", { gain: 0.35 });
    h.hum ||= this.app.sound.loop("servo", { gain: 0 });
  }
  draw(h, p) {
    const s = this.app.stage, dx = p.x - h.from[0], dy = p.y - h.from[1], far = h.far * Math.min(s.wide, s.high * 1.1), pts = h.way.map((v) => s.spot(this.r.group.localToWorld(V.copy(v)))), fx = p.x + h.grip[0], fy = p.y + h.grip[1];
    // Nearest point of the way, not farther off than a piece at a time: so it goes round the bend with him.
    let near = 1e9, at = h.want;
    for (let i = 0; i < 20; i++) { const [ax, ay] = pts[i], bx = pts[i + 1][0] - ax, by = pts[i + 1][1] - ay, t = clamp(((fx - ax) * bx + (fy - ay) * by) / (bx * bx + by * by || 1)), k = (i + t) / 20, d = Math.hypot(ax + bx * t - fx, ay + by * t - fy) + Math.abs(k - h.want) * far * 0.35; if (d < near) { near = d; at = k; } }
    // And the simple way, for small hands: the direction it goes at large, or just away.
    const a = pts[0], b = pts[20], lx = b[0] - a[0], ly = b[1] - a[1], L = Math.hypot(lx, ly), out = h.out || [lx / (L || 1), ly / (L || 1)], sign = h.first > 0.5 ? -1 : 1, large = (dx * out[0] + dy * out[1]) / far, away = (sign * Math.hypot(dx, dy) * 0.62) / far;
    h.want = clamp(sign > 0 ? Math.max(at, h.first + large, h.first + away) : Math.min(at, h.first + large, h.first + away)); if (this.job) h.want = h.due ? Math.max(0.75, h.want) : Math.min(0.25, h.want);
  }
  let(h, tapped) { h.held = false; const from = h.first; h.goal = tapped ? (from > 0.5 ? 0 : 1) : from > 0.5 ? (this.r.t[h.name] < 0.68 ? 0 : 1) : this.r.t[h.name] > 0.32 || h.sprung ? 1 : 0; h.sprung = false; if (this.all) this.go(h.goal); }
  /** Fold or unfold by itself, all or one: goal 0 or 1. Several start one after the other. */
  go(goal, names = Object.keys(this.p), gap = 0.16) { const list = goal ? names : [...names].reverse(); let i = 0; list.forEach((n) => { const h = this.p[n]; h.due = goal; if (h.scrub) h.held = h.scrub = false; if (this.r.t[n] === goal && !h.held) { h.goal = null; h.hum?.stop(); h.hum = null; return; } h.wait = i++ * gap; h.goal = goal; h.hum ||= this.app.sound.loop("servo", { gain: 0 }); }); if (!goal) this.b.free(); }
  /** All of him at once, back and forth, as far as the big lever stands: at 0 a vehicle, at 1 a robot. let go: scrub(null, goal). */
  scrub(at, goal) {
    if (at === null) { for (const h of Object.values(this.p)) if (h.scrub) Object.assign(h, { held: false, scrub: false, goal, wait: 0 }); return; }
    if (at < 0.98) this.b.free();
    for (const h of Object.values(this.p)) { const [a, b] = SCHEDULE[h.name] || [0, 1], to = clamp((at - a) / (b - a)); if (!h.scrub && Math.abs(this.r.t[h.name] - to) < 0.004) continue; Object.assign(h, { held: true, scrub: true, goal: null, first: 1, want: to }); h.hum ||= this.app.sound.loop("servo", { gain: 0 }); }
  }
  /** Is anything on its way, by his hand or by itself? */
  get busy() { return Object.values(this.p).some((h) => (h.held && !h.scrub) || h.goal !== null); }
  /** "You can take this": it comes out a little and springs back. */
  peek(name) { const h = this.p[name]; if (h && !h.held && h.goal === null && this.r.t[name] < 0.02) { h.peek.kick(name === "legs" ? 1.15 : 1.5); this.app.sound.play("creak", { gain: 0.4 }); } }

  pull(h, dt) {
    const r = this.r, x = r.t[h.name], heavy = h.heavy.reduce((k, [a, b, w]) => (x >= a && x <= b ? w : k), 1);
    if (h.held) {
      let to = h.want;
      if (h.stuck && !h.scrub && x < 0.06 && h.first < 0.5) { if (to < h.stuck || this.job) to = this.eager ? to * 0.45 : Math.min(0.05, to * 0.3); else { h.sprung = true; h.goal = 1; } }
      if (!h.scrub) for (const c of h.clicks) if (Math.abs(to - c) < 0.055) to = c; // It wants to rest where it clicks.
      if (h.goal !== null) to = h.goal;
      const w = (Math.PI * 2 * (h.goal !== null ? 2.6 : 3.4)) / heavy, n = 2;
      for (let i = 0; i < n; i++) { h.v += (w * w * (to - r.t[h.name]) - 2 * w * h.v) * (dt / n); r.t[h.name] = clamp(r.t[h.name] + h.v * (dt / n)); }
      if (r.t[h.name] >= 0.995 && h.goal === 1) this.end(h, 1);
      else if (h.scrub && h.want === Math.round(h.want) && Math.abs(r.t[h.name] - h.want) < 0.004) { h.held = h.scrub = false; this.end(h, h.want); }
    } else if (h.goal !== null) {
      if ((h.wait = (h.wait || 0) - dt) > 0) return;
      const left = h.goal - x, top = 2.5 / heavy, want = clamp(left * 9, -top, top) + Math.sign(left) * 0.22; // A motor: quick, and slower where it is heavy.
      h.v += clamp(want - h.v, -11 * dt, 11 * dt); r.t[h.name] = clamp(x + h.v * dt);
      if (Math.abs(h.goal - r.t[h.name]) < 0.004 || (h.goal ? r.t[h.name] >= 1 : r.t[h.name] <= 0)) this.end(h, h.goal);
    } else h.v = 0;
    const now = r.t[h.name];
    for (const c of h.clicks) if ((x < c && now >= c) || (x > c && now <= c)) { this.app.sound.play("click", { gain: 0.7, rate: 0.92 + c * 0.25 }); h.v *= 0.72; if (h.name === r.spec.stand) this.b.squat.kick(0.5); }
    h.hum?.set({ gain: clamp(Math.abs(h.v) * 0.3, 0, 0.34), rate: clamp(0.72 + Math.abs(h.v) * 0.38 - (heavy - 1) * 0.12, 0.55, 1.5) });
  }
  end(h, goal) {
    const r = this.r, hit = Math.abs(h.v), [sound, loud, jolt] = h.end;
    r.t[h.name] = goal; h.v = 0; h.goal = null; h.want = goal; h.hum?.stop(); h.hum = null;
    if (hit > 0.05 || goal) { this.app.sound.play(goal ? sound : "clunk", { gain: goal ? loud : loud * 0.7, rate: goal ? 1 : 1.08 }); this.app.stage.jolt(goal ? jolt : jolt * 0.6); }
    if (h.name === r.spec.stand) this.b.squat.kick(goal ? 2.4 : 0); else if (goal) this.b.squat.kick(0.8);
    if (goal) { h.give.kick(clamp(hit, 0.3, 1.6) * 0.9); const g = r.spec.grips.find((g) => g.pull === h.name && r.nodes[g.node]); if (g && hit > 0.05) this.app.bits?.spark(r.nodes[g.node].getWorldPosition(new Vector3()), 7, { fast: 2.6, size: 0.045 }); } // It locks: sparks at the hinge, and what is heavy swings on a little.
    this.on.pull?.(h.name, goal);
    const all = Object.values(r.t), whole = all.every((t) => t === 1) ? 1 : all.every((t) => t === 0) ? 0 : null;
    if (whole !== null && whole !== this.was) { this.was = whole; if (whole) wave(r.group.getWorldPosition(new Vector3()), r.spec.size?.[2] || 5); this.on.whole?.(whole); }
  }

  // ---------- a drag that starts on him (eager) ----------
  // It takes the nearest part that can still go, within 60 points of the finger, and that part follows at once. Where all are out, or beside him, a drag turns him.
  /** What of him is under this point of the screen, nearest first. */
  under(x, y) { const s = this.app.stage, ray = new Raycaster(); ray.setFromCamera({ x: (x / s.wide) * 2 - 1, y: 1 - (y / s.high) * 2 }, s.camera); return ray.intersectObject(this.r.group, true); }
  /** A touch begins. True if it is on him and he is not whole yet. */
  start(p) { this.loose = this.r.whole < 1 && this.under(p.x, p.y).length ? { x: p.x, y: p.y, h: null, none: false } : null; return !!this.loose; }
  follow(p) {
    const l = this.loose; if (!l || l.none) return;
    if (!l.h) {
      if (Math.hypot(p.x - l.x, p.y - l.y) < 5) return;
      const next = this.near(l.x, l.y); if (!next) { l.none = true; return void this.on.stuck?.(); }
      l.h = next.h; this.grab(next.h, null, next.at, next.o, { x: l.x, y: l.y });
    }
    this.draw(l.h, p);
  }
  done(p) { const l = this.loose; this.loose = null; if (l?.h) this.let(l.h, Math.hypot(p.x - l.x, p.y - l.y) < 14); }
  /** The part under this point of the screen if it is still folded, else the nearest one that is: { h, o: its node, at: the point of it, in the node's own measure }. */
  near(x, y, far = 60) {
    const s = this.app.stage, c = s.camera, m = new Matrix4(), v = new Vector3(), specs = this.r.spec.nodes, can = (n) => this.p[n] && !this.p[n].held && this.r.t[n] < 0.98;
    // What pulls a node: its own hinge, or the one it sits on.
    const by = (n) => { while (n && !specs[n].moves?.length) n = specs[n].up; return n && specs[n].moves.map((q) => q.by).find(can); }, nodes = Object.entries(this.r.nodes);
    const hit = this.under(x, y)[0], [name, on] = (hit && nodes.find(([, o]) => o.body === hit.object)) || [];
    if (by(name)) return { h: this.p[by(name)], o: on, at: on.worldToLocal(hit.point.clone()) };
    let best = null, least = far;
    for (const [n, o] of nodes) {
      const pull = by(n); if (!pull || !o.body) continue;
      const e = m.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse).multiply(o.body.matrixWorld).elements, at = o.body.geometry.attributes.position.array;
      for (let i = 0; i < at.length; i += 12) {
        const a = at[i], b = at[i + 1], d = at[i + 2], w = e[3] * a + e[7] * b + e[11] * d + e[15];
        const k = Math.hypot(((e[0] * a + e[4] * b + e[8] * d + e[12]) / w + 1) * 0.5 * s.wide - x, (1 - (e[1] * a + e[5] * b + e[9] * d + e[13]) / w) * 0.5 * s.high - y);
        if (k < least) { least = k; best = { h: this.p[pull], o, i }; }
      }
    }
    if (!best) return null;
    best.o.body.updateMatrix();
    return { h: best.h, o: best.o, at: v.fromArray(best.o.body.geometry.attributes.position.array, best.i).applyMatrix4(best.o.body.matrix) };
  }

  // ---------- arms, legs, head ----------
  joint(n) { return this.r.group.worldToLocal(this.r.nodes[n].getWorldPosition(new Vector3())); }
  take(g, p, at) {
    if (!this.job) this.b.stop(); this.b.his = g.limb;
    const L = g.node.slice(-1), end = g.limb === "head" ? null : (g.limb.startsWith("arm") ? "hand" : "foot") + L;
    this.hold = { grip: at.clone(), from: this.r.group.worldToLocal(p.across(at)), end: end ? this.joint(end) : null };
    this.app.sound.play("grab", { gain: 0.3 });
    if (end) this.reach(g, p);
  }
  reach(g, p) {
    const r = this.r, L = g.node.slice(-1), to = r.group.worldToLocal(p.across(this.hold.grip));
    if (this.hold.end) to.sub(this.hold.from).add(this.hold.end); // Hand or foot goes as far as his finger went, whatever he took hold of.
    if (g.limb === "head") { const n = this.joint("head"); n.y += 0.4; V.copy(to).sub(n); return this.b.hold("head", Q.setFromAxisAngle(W.set(0, 1, 0), clamp(V.x * 1.5, -1.25, 1.25)).multiply(new Quaternion().setFromAxisAngle(W.set(1, 0, 0), clamp(-V.y * 1.1, -0.5, 0.55))), 3.4); }
    this.b.reach(g.limb, to);
    if (g.limb.startsWith("arm")) this.b.grip[L === "L" ? 0 : 1].to = 0.55;
  }
  leave(g) { this.b.his = null; this.app.sound.play("click", { gain: 0.4 }); if (g.limb?.startsWith("arm")) this.b.grip[g.node.endsWith("L") ? 0 : 1].to = 0; }
  // One tap on a posed part: it lets go and swings back.
  relax(g) { const L = g.node.slice(-1); for (const n of g.limb === "head" ? ["head"] : g.limb.startsWith("arm") ? ["shoulder" + L, "elbow" + L] : ["hip" + L, "knee" + L, "foot" + L]) if (this.b.j[n]) this.b.j[n].kept = false; if (!g.limb.startsWith("arm") && g.limb !== "head") this.b.lean[1].to = 0; this.b.pose(this.job ? this.b.last : {}); }

  // ---------- turning ----------
  /** His finger is on what turns, or leaves it. */
  turn(on) { if (on === this.turning) return; this.turning = on; this.moved = 0; if (on) this.spin = 0; else if (Math.abs(this.spin) < 0.6) this.spin = 0; }
  swipe(dx) { this.on.turned?.(); const k = (dx / Math.min(this.app.stage.wide, 620)) * 4.4; this.to = null; this.yaw += k; if (this.turning) return void (this.moved += k); this.spin = clamp(this.spin * 0.5 + (k / 0.016) * 0.5, -9, 9); this.pushed = 0.05; }
  /** way: how the game wants him to stand, where he comes back to when his hand has gone. */
  face(yaw) { const t = Math.PI * 2; this.way = yaw; this.to = this.yaw + ((((yaw - this.yaw) % t) + t * 1.5) % t) - Math.PI; }

  step(dt, time) {
    for (const h of Object.values(this.p)) {
      this.pull(h, dt); this.r.give[h.name] = clamp(h.give.step(dt), -0.05, 0.05);
      const k = h.peek.step(dt); h.show = !h.held && h.goal === null && this.r.t[h.name] === 0 ? clamp(k, 0, 0.3) : 0;
    }
    if (this.turning) { const now = clamp(this.moved / Math.max(dt, 1e-3), -9, 9); this.moved = 0; this.spin += (now - this.spin) * (1 - Math.exp(-dt * 22)); }
    else if ((this.pushed = (this.pushed || 0) - dt) < 0) { this.spin *= Math.exp(-dt * 2.1); this.yaw += this.spin * dt; if (this.to !== null && Math.abs(this.spin) < 0.05) this.yaw += (this.to - this.yaw) * Math.min(1, dt * 2.6); }
    const g = this.r.group, before = g.rotation.y; g.rotation.y = this.yaw;
    // The turntable ticks six times a second at most, each tick softer than the last until it has been quiet for a moment.
    const teeth = Math.PI / 12; this.quiet += dt; if (Math.floor(before / teeth) !== Math.floor(this.yaw / teeth) && Math.abs(this.yaw - before) > dt * 0.6 && this.quiet >= 1 / 6) { const loud = clamp(Math.abs(this.yaw - before) / dt / 9, 0.12, 0.5); this.loud = this.quiet > 1 ? loud : Math.min(loud, this.loud * 0.85); this.quiet = 0; this.app.sound.play("ratchet", { gain: this.loud }); }
    this.still += dt;
    // The peeks lie on top of the pulls only for this picture.
    const t = this.r.t, keep = { ...t }; for (const h of Object.values(this.p)) if (h.show) t[h.name] = h.show;
    this.r.shape(); Object.assign(t, keep);
  }
}
