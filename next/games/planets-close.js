/* When he is there: the planet fills the screen, he turns it with his finger, and where he taps it, it does its own thing. On Mars his finger drives the rover instead, and Mars turns under it.
   On the Moon and on Mars the rocket can set down (tap it): he steps out, jumps slowly, leaves footprints and plants his flag. And what his stars left there for good. */
import { Group, Matrix4, Mesh, Quaternion, Vector3 } from "../engine/three.js";
import { bake } from "../engine/forge.js";
import "../engine/pull.js";
import { Many } from "../engine/many.js";
import { C } from "../engine/colors.js";
import { Body } from "../engine/body.js";
import { Spring, clamp, ease, mix } from "../engine/move.js";
import { around } from "../engine/carry.js";
import { GIFTS } from "./planets-rules.js";
import { BANDS, land, lonlat } from "./planets-world.js";

const HERE = new URL("./planets-world.js", import.meta.url).href;
const { sin, cos, PI, max, min, hypot, sqrt, abs } = Math, TAU = PI * 2;
const V = new Vector3(), W = new Vector3(), U = new Vector3(), Q = new Quaternion(), M = new Matrix4(), S3 = new Vector3(), UP = new Vector3(0, 1, 0), STILL = new Quaternion();
const fib = (i, n) => { const y = 1 - (2 * i + 1) / n, k = sqrt(1 - y * y), a = i * 2.39996; return new Vector3(cos(a) * k, y, sin(a) * k); };
/* Put down on the ball at n, standing on it. */
const stood = (o, n, out, size, turn = 0) => { o.position.copy(n).multiplyScalar(out); o.quaternion.setFromUnitVectors(UP, n).multiply(Q.setFromAxisAngle(UP, turn)); o.scale.setScalar(size); return o; };
const set = (many, i, n, out, size, turn = 0) => { Q.setFromUnitVectors(UP, n); if (turn) Q.multiply(new Quaternion().setFromAxisAngle(UP, turn)); many.setMatrixAt(i, M.compose(U.copy(n).multiplyScalar(out), Q, S3.setScalar(size))); many.instanceMatrix.needsUpdate = true; };

export class Close {
  constructor(w) {
    Object.assign(this, { w, fine: new Map(), made: new Map(), time: 0, landed: null, gifts: [] });
    const { app, shapes, byId, moon, mesh } = w, { touch, stage } = app;
    // Jupiter's storm is always there, seen from far as well. Its parent makes it wider than high; inside that it turns.
    const j = byId.jupiter, eye = new Group(), turns = new Group(); j.on.add(eye); eye.add(turns); eye.quaternion.setFromUnitVectors(W.set(0, 0, 1), V.set(sin(0.5) * cos(-0.38), sin(-0.38), cos(0.5) * cos(-0.38))); eye.scale.set(1.3, 0.82, 1);
    this.storm = { turns, fast: new Spring(0.5, 0.5, 1) }; mesh(shapes.storm, app.stage.paint.solid, turns, { name: "Jupiter" });
    this.bands = [...Array(BANDS)].map(() => 0);
    for (const b of [...w.bodies, moon]) {
      let went = 0;
      touch.add({
        first: b === moon, at: () => b.holder.position,
        // Only what is drawn of it: a ball is its drawn radius; Saturn counts by its true shape, for the rings.
        reach: () => b.holder.scale.x * stage.per(b.holder.position), box: () => (b.id === "saturn" ? around(stage, b.tilt, b.holder.position) : null), shape: () => (b.id === "saturn" ? b.tilt : null),
        off: () => w.mode === "land" || (!this.hears(b) && !(b === moon && w.asking.has(b))) || (b === moon && w.mode === "near" && !w.inside(moon.holder.position)), // In a question the Moon stands in the row like the others.
        down() { went = 0; b.turn.grab(); b.tip.grab(); },
        move: (p) => { went = max(went, hypot(p.x - p.from[0], p.y - p.from[1])); if (w.mode !== "near" || b.id === "mars" /* there a pull drives the rover */ || (w.focus !== b && !(b === moon && w.focus === byId.earth)) || went < 9) return; const k = 3.2 / max(stage.wide, 360); b.turn.drag(p.dx * k * 2); b.tip.drag(p.dy * k); },
        up: () => { b.turn.free(); b.tip.free(); },
        tap: (p) => { if (w.busy && w.mode !== "land") return; if (w.asking.has(b)) return void w.asking.choose(b); if (w.asking.open) return void w.asking.close(); if (w.mode === "near" && b === moon && w.focus !== moon) return void w.visit(moon); this.touchAt(b, p); },
      });
    }
    // At Mars the rover is the one thing he drives: a finger anywhere (engine/pull.js). A finger on the rocket takes the rocket.
    this.pull = Pull.on(stage.canvas, { off: () => !this.drives() });
    byId.mars.follow = new Quaternion();
    this.gifts = w.app.keep.own("planets").gifts.slice();
    for (const g of GIFTS) if (this.gifts.includes(g.id)) this.plant(g);
  }
  /** May his finger drive the rover now? Two fingers that both move mean near and far. */
  drives() { const w = this.w; return !!this.car && w.mode === "near" && w.focus === w.byId.mars && !w.busy && !w.gone && !w.asking.open && !w.rocket.held && !w.app.touch.pair; }
  /** The rover goes the way his finger goes, and Mars turns under it, so that it stays before his eyes and he can see all of Mars. */
  drive(dt) {
    const { w } = this, { stage, sound } = w.app, car = this.car, b = w.byId.mars, f = this.pull.step(dt), here = w.mode === "near" && w.focus === b;
    if (f.held && !this.driven && here) { sound.play("servo", { gain: 0.5 }); sound.play("engine", { gain: 0.25 }); }
    this.driven = f.held;
    if (!here) return void b.follow.slerp(STILL, min(1, dt * 2));
    car.n ||= this.where(b, null).n;
    const going = f.go > 0 && this.drives();
    if (!going && !car.to) return;
    b.holder.updateMatrixWorld(true);
    const right = V.setFromMatrixColumn(stage.camera.matrixWorld, 0), up = W.setFromMatrixColumn(stage.camera.matrixWorld, 1), turned = b.on.getWorldQuaternion(Q), back = turned.clone().invert(), out = U.copy(car.n).applyQuaternion(turned);
    if (going) {
      car.to = null; car.wave = 9;
      const way = S3.copy(right).multiplyScalar(f.dir[0]).addScaledVector(up, -f.dir[1]); way.addScaledVector(out, -way.dot(out));
      if (way.lengthSq() > 1e-6) { way.normalize(); const axis = new Vector3().crossVectors(out, way).normalize(); car.n.applyAxisAngle(axis.applyQuaternion(back), dt * 0.9 * f.go); car.head.copy(way).applyQuaternion(back); out.copy(car.n).applyQuaternion(turned); }
    }
    // In front, and a little low: there he sees it from behind and above.
    const front = stage.camera.getWorldDirection(S3).negate().multiplyScalar(cos(0.35)).addScaledVector(up, -sin(0.35)).normalize();
    b.follow.premultiply(new Quaternion().setFromUnitVectors(out.normalize(), front).slerp(STILL, Math.exp(-dt * 3)));
  }

  /** Which ball answers his finger now. */
  hears(b) { const w = this.w; if (w.mode === "near") return w.focus === b || (b === w.moon && w.focus === w.byId.earth); return w.mode === "land" && w.focus === b; }

  /** What stays after a star: a flag, footprints, a satellite. */
  plant({ on, what }, grow = false) {
    const { w } = this, b = w.byId[on], S = w.app.stage.paint.solid;
    const at = V.set(what === "flag" ? 0.34 : -0.12, what === "flag" ? 0.62 : 0.55, 0.72).normalize().clone();
    let o;
    if (what === "flag") { o = stood(w.mesh(w.shapes.flag, S, b.on, { name: "Flag" }), at, 0.995, 0.36); if (grow) w.app.film.play(0.7, (t) => o.scale.setScalar(0.36 * t), ease.back); }
    else if (what === "steps") { o = new Many(w.shapes.print, S, 7); o.userData.name = "Footprint"; o.frustumCulled = false; b.on.add(o); for (let i = 0; i < 7; i++) { const n = W.set(-0.5 + i * 0.13, 0.4 + i * 0.03, 0.8 + (i % 2) * 0.04).normalize(); set(o, i, n.clone(), 1.004, 0.085, 1.2); } }
    else { const holder = new Group(); b.holder.add(holder); const s = w.mesh(w.shapes.satellite, S, holder, { name: "Satellite" }); s.scale.setScalar(0.36); o = holder; this.sats ||= []; this.sats.push({ o: s, angle: this.sats.length * 2.2, b }); if (grow) w.app.film.play(0.9, (t) => s.scale.setScalar(0.36 * t), ease.back); }
    return o;
  }

  /** The fine ball, fetched while the rocket is on its way. */
  prepare(b) {
    const { w } = this, S = w.app.stage.paint.solid, mine = (this.wanted = {});
    if (b.id === "mars") this.rover(b);
    if (this.fine.has(b.id)) return;
    bake(HERE, "near", b.id).then((got) => {
      if (w.gone || (w.focus !== b) || this.fine.has(b.id)) return Object.values(got).forEach((g) => g.dispose?.());
      const made = { shapes: got, parts: [] }; this.fine.set(b.id, made);
      if (b.id === "jupiter") { made.parts = [...Array(BANDS)].map((_, i) => w.mesh(got["b" + i], S, b.on, { name: "Jupiter" })); b.mesh.visible = false; }
      else b.mesh.geometry = got.ball;
      if (b.id === "venus") { const puffs = new Many(got.puff, S, 230); puffs.userData.name = "Cloud"; puffs.frustumCulled = false; b.on.add(puffs); made.parts.push(puffs); this.puffs = { puffs, at: [...Array(230)].map((_, i) => fib(i, 230)), part: null }; this.cover(); }
    }).catch(() => {});
    if (b.id === "saturn") {
      const ice = new Many(w.shapes.pebble, S, 260); ice.userData.name = "Ring"; ice.frustumCulled = false; b.tilt.add(ice);
      this.ice = { ice, list: [...Array(260)].map((_, i) => { const k = (i * 0.7548776) % 1, wide = k < 0.62; return { r: wide ? 1.32 + (k / 0.62) * 0.44 : 1.9 + ((k - 0.62) / 0.38) * 0.33, a: i * 2.39996, y: 0, v: 0, size: 0.018 + ((i * 0.618) % 1) * 0.026 }; }) };
    }
  }
  /** He has left: the fine shapes are given back, the far ones stand again. */
  leave(b) {
    const made = this.fine.get(b.id); this.fine.delete(b.id); b.turn.set(0); b.tip.set(0); b.roll = 0;
    if (made) { b.mesh.geometry = b.low; b.mesh.visible = true; for (const m of made.parts) { m.removeFromParent(); m.dispose?.(); } for (const g of Object.values(made.shapes)) g.dispose?.(); }
    if (b.id === "venus") this.puffs = null;
    if (b.id === "saturn" && this.ice) { this.ice.ice.removeFromParent(); this.ice.ice.dispose(); this.ice = null; }
  }
  cover(part = 0) {
    const p = this.puffs; if (!p) return;
    for (let i = 0; i < p.at.length; i++) {
      const d = p.at[i];
      W.copy(d);
      if (p.part && part > 0) { const near = d.dot(p.part); if (near > 0.72) { V.copy(d).addScaledVector(p.part, -near); if (V.lengthSq() < 1e-4) V.set(1, 0, 0); W.addScaledVector(V.normalize(), ((near - 0.72) / 0.28) ** 0.5 * 0.75 * part).normalize(); } }
      set(p.puffs, i, W, 1.022, 0.17 + (i % 5) * 0.012, i);
    }
  }
  rover(b) {
    const { w } = this, S = w.app.stage.paint.solid;
    if (this.car) return;
    const car = new Group(), body = new Group(); b.on.add(car); car.add(body); w.mesh(w.shapes.rover, S, body, { name: "Rover" }); const arm = w.mesh(w.shapes.arm, S, body, { name: "Rover" }); arm.position.set(-0.18, 0.5, 0.3);
    this.car = { car, arm, n: null, to: null, head: new Vector3(1, 0, 0), wave: 9 };
  }
  /** The point of the ball under his finger (or its middle front), as seen from the ball: a direction of length one. */
  where(b, p) {
    const c = this.w.app.stage.camera, mid = b.holder.position, r = b.holder.scale.x;
    const out = c.getWorldDirection(new Vector3()).negate();
    let q = p ? p.across(mid).sub(mid) : new Vector3(-0.25, 0.1, 0).applyQuaternion(c.quaternion).multiplyScalar(r);
    const off = q.length(); if (off >= r) q.multiplyScalar(0.96 / off * r);
    q.addScaledVector(out, sqrt(max(0, r * r - q.lengthSq()))).add(mid);
    b.holder.updateMatrixWorld(true);
    return { world: q, n: b.on.worldToLocal(q.clone()).normalize() };
  }

  /** He touches it there. */
  touchAt(b, p) {
    const { w } = this, { sound, bits, film } = w.app, at = this.where(b, p), r = b.holder.scale.x, id = b.id;
    b.press.kick(0.6);
    const dust = (color, n = 10) => bits.puff(at.world, n, { color, size: r * 0.07, wide: r * 1.1, up: r * 0.6 });
    if (id === "mercury" || id === "moon") { // Dust, and a small crater on the very spot.
      const c = this.made.get(id) || this.made.set(id, { many: Object.assign(new Many(w.shapes.crater, w.app.stage.paint.solid, 8), { frustumCulled: false }), n: 0 }).get(id);
      if (!c.many.parent) { c.many.userData.name = "Rock"; c.many.count = 0; b.on.add(c.many); }
      const i = c.n++ % 8, n = at.n; c.many.count = min(8, c.n); sound.play("crunch", { gain: 0.8 }); dust(C.stone.c); film.play(0.35, (t) => set(c.many, i, n, 0.996, 0.001 + 0.1 * t), ease.back);
    } else if (id === "venus") {
      if (!this.puffs) return void sound.play("whoosh", { gain: 0.4 });
      sound.play("whoosh", { gain: 0.7 }); sound.play("wind", { gain: 0.4 }); this.puffs.part = at.n; this.puffs.t = 0;
    } else if (id === "earth") {
      const [lon, lat] = lonlat(at.n.x, at.n.y, at.n.z);
      if (land(lon, lat)) { sound.play("flap", { gain: 0.8 }); sound.play("gull", { gain: 0.5 }); this.fly(b, at.n); } else { sound.play("splash", { gain: 0.8 }); bits.puff(at.world, 9, { color: C.foam.c, size: r * 0.06, wide: r * 0.8, up: r * 1.1 }); bits.spark(at.world, 10, { color: C.sky.c, size: r * 0.02, fast: r * 2 }); }
    } else if (id === "mars") {
      this.rover(b); const car = this.car; this.pull.finger.go = 0; car.to = at.n; car.wave = 9; car.n ||= this.where(b, null).n; sound.play("servo", { gain: 0.6 }); sound.play("engine", { gain: 0.25 }); dust(C.canvas.c, 6);
    } else if (id === "jupiter") {
      sound.play("rumble", { gain: 0.7 }); sound.play("whirr", { gain: 0.5 }); this.storm.fast.kick(22); for (let i = 0; i < BANDS; i++) this.bands[i] += (i % 2 ? 1 : -1) * (1.1 + (i % 3) * 0.5);
    } else if (id === "saturn") {
      const ice = this.ice; if (!ice) return;
      b.tilt.updateMatrixWorld(true); const q = b.tilt.worldToLocal(at.world.clone()), a = Math.atan2(q.x, q.z);
      for (const s of ice.list) { const off = abs((((s.a - a) % TAU) + PI * 3) % TAU - PI); if (off < 1.3) s.v = max(s.v, (1 - off / 1.3) * (1.6 + s.size * 20)); }
      [1, 1.26, 1.5].forEach((rate, i) => film.wait(i * 0.16).then(() => sound.play("ding", { rate, gain: 0.55 })));
    } else if (id === "uranus") {
      if (this.rolling) return; this.rolling = true; sound.play("roll", { gain: 0.8 }); film.play(2.2, (t) => (b.roll = -TAU * ease.inOut(t)), (t) => t).then(() => { b.roll = 0; this.rolling = false; sound.play("thud", { gain: 0.4 }); });
    } else if (id === "neptune") {
      sound.play("wind", { gain: 0.9 }); const to = w.rocket.middle;
      for (let i = 0; i < 4; i++) film.wait(i * 0.12).then(() => bits.puff(V.copy(at.world).lerp(to, 0.15 + i * 0.2).clone(), 4, { color: C.foam.c, size: r * 0.04, wide: r * 0.5, up: 0 }));
      film.wait(0.3).then(() => { w.rocket.jump[0].kick(560); w.rocket.jump[1].kick(120); w.rocket.roll.kick(9); sound.play("wheee", { gain: 0.5 }); });
    }
  }
  /* Five birds fly up from there, round, and are gone over the edge. */
  fly(b, n) {
    const { w } = this;
    if (!this.birds) { this.birds = { many: Object.assign(new Many(w.shapes.bird, w.app.stage.paint.solid, 5), { frustumCulled: false }) }; this.birds.many.userData.name = "Bird"; }
    const x = V.set(0, 1, 0).cross(n).normalize().clone(); if (!x.lengthSq()) x.set(1, 0, 0);
    Object.assign(this.birds, { n, x, z: new Vector3().crossVectors(x, n), t: 0 }); b.on.add(this.birds.many);
  }
  /** Left alone near a planet: it does its own thing once more, by itself. */
  stir() { const w = this.w, b = w.focus; if (!b) return; b.press.kick(1.4); b.turn.v += 0.6; if (b === w.sun) w.hot(); else this.touchAt(b, null); }
  /** Left alone down there: he jumps. */
  hop() { const man = this.landed?.man; if (!man) return; man.body.jump(7); this.w.app.sound.play("boing", { gain: 0.5 }); }

  // ---------- down on the Moon or on Mars ----------
  /** star: the show when a star is full; it ends by itself. */
  async land(b, { star = false } = {}) {
    const { w } = this, { app, stage, moon, byId, him, rocket, shapes } = w, { sound, film, bits, touch, keep } = app, S = stage.paint.solid;
    if (this.landed || w.gone || w.focus !== b) return false;
    w.hint?.done();
    const R = w.radius(b) * 5, tall = stage.high > stage.wide, h = R * (tall ? 1.25 : 0.82), unit = min(h, (h * stage.wide) / stage.high * 1.5), c = b.holder.position, group = new Group();
    const from = { at: w.cam.at.clone(), h: w.cam.h, pitch: w.cam.pitch, yaw: w.cam.yaw };
    const L = (this.landed = { b, R, h, unit, group, k: 0, star, from, man: null, walk: null, rocket: new Vector3(), up: new Spring(1, 0.7, 1), body: null, prints: 0, token: {} }), on = () => this.landed === L && !w.gone;
    w.mode = "land"; w.busy = true; w.group.add(group);
    const top = (L.top = (x, z, out = new Vector3()) => out.set(c.x + x, c.y + sqrt(max(0.01, R * R - x * x - z * z)), c.z + z));
    /* Craters and stones round where he walks. */
    const red = b.id === "mars", holes = new Many(shapes.crater, S, red ? 5 : 12), stones = new Many(red ? shapes.marsrock : shapes.moonrock, S, 26);
    holes.userData.name = stones.userData.name = "Rock"; holes.frustumCulled = stones.frustumCulled = false; group.add(holes, stones);
    const around = (i, n) => { const a = i * 2.39996, d = 0.16 + sqrt((i + 1) / n) * 0.5; let x = cos(a) * d * R, z = sin(a) * d * R * 0.8; if (abs(z) < unit * 0.09) z -= unit * 0.2; return [x, z]; };
    const lay = () => { for (const [many, n, size] of [[holes, holes.count, 0.075], [stones, stones.count, 0.02]]) for (let i = 0; i < n; i++) { const [x, z] = around(i + (many === stones ? 3 : 0), n + 3); top(x, z, V); W.copy(V).sub(c).normalize(); Q.setFromUnitVectors(UP, W); many.setMatrixAt(i, M.compose(V, Q, S3.setScalar(max(0.001, R * size * (0.5 + ((i * 0.618) % 1)) * L.k)))); } holes.instanceMatrix.needsUpdate = stones.instanceMatrix.needsUpdate = true; };
    L.lay = lay;
    const feet = new Many(shapes.print, S, 24); feet.userData.name = "Footprint"; feet.frustumCulled = false; feet.count = 0; group.add(feet);
    if (b === moon) { const e = byId.earth, spot = new Vector3(); e.pull.to = () => w.anchor(stage.wide * 0.2, stage.high * 0.26, w.depth() * 1.5, spot); e.pull.size = () => w.units(min(stage.wide, stage.high) * 0.1, w.depth() * 1.5); e.pull.k.to = 1; }
    const robotThing = touch.add({ first: true, at: () => (L.man ? L.man.chest : c), box: () => { const tall = rocket.tall * L.man.size * stage.per(L.man.chest); return [tall * 0.34, tall * 0.5]; }, move() {}, // As tall and wide as he stands there.
      off: () => !on() || !L.man || L.walk, tap: () => { L.man.body.jump(7); sound.play("boing", { gain: 0.6 }); sound.say("Jump"); } });
    L.drop = robotThing;
    stage.tone({ sun: ["#fff0d8", 3.0, [-0.55, 0.7, 0.45]], air: 0.95 }, 1.2);
    sound.play("roar", { gain: 0.4 }); if (star) w.say("Let us land!"); // Tapped by him, he has just heard it.
    await film.play(1.8, (k) => { L.k = ease.inOut(k); });
    if (!on()) return false;
    await film.wait(0.55); if (!on()) return false;
    sound.play("thump", { gain: 0.8 }); bits.puff(L.rocket.clone(), 12, { color: red ? C.canvas.c : C.stone.c, size: unit * 0.035, wide: unit * 0.2, up: unit * 0.05 });
    // He steps out.
    w.still.rest(false); const size = (unit * 0.24) / rocket.tall, man = { body: new Body(him, film), size, x: -unit * 0.14, z: unit * 0.02, hop: 0, chest: new Vector3() };
    man.body.heavy = red ? 0.45 : 0.22; man.body.landed = (hard) => { if (hard > 1) { sound.play("thud", { gain: 0.35, rate: 0.8 }); bits.puff(top(man.x, man.z).clone(), 7, { color: red ? C.canvas.c : C.stone.c, size: unit * 0.02, wide: unit * 0.12, up: unit * 0.02 }); } };
    group.add(him.group); him.group.scale.setScalar(size); him.group.rotation.set(0, 0, 0); man.body.pose(); L.man = man; sound.play("pop");
    // A few slow steps, and each leaves its print.
    const walk = (x) => new Promise((done) => (L.walk = { to: x, foot: 0, next: 0, done }));
    him.group.rotation.y = 1.2; await walk(unit * 0.08); if (!on()) return false; him.group.rotation.y = 0;
    L.feet = feet;
    for (let i = 0; i < 2 && on(); i++) { man.body.jump(7); sound.play("boing", { gain: 0.45, rate: red ? 1 : 0.8 }); await film.wait(red ? 1.25 : 1.7); }
    if (!on()) return false;
    // His flag.
    const pole = w.mesh(shapes.flag, S, group, { name: "Flag" }), fx = man.x + unit * 0.14; top(fx, -unit * 0.02, pole.position); man.body.act("wave");
    sound.play("thump", { gain: 0.7, rate: 1.3 }); await film.play(0.8, (t) => pole.scale.setScalar(max(0.001, unit * 0.16 * t)), ease.back); if (!on()) return false; sound.say("Flag");
    await film.wait(1.1); if (!on()) return false;
    man.body.act("cheer");
    if (star) {
      await film.wait(1); if (!on()) return false;
      await w.goal.give(() => man.chest, unit * 0.04); if (!on()) return false;
      w.crown(); man.body.jump(7); await film.wait(2.2); if (on()) await this.leaveLand();
    } else w.busy = false;
    return true;
  }
  /** A tap on the ground there: dust, and he looks. */
  ground(p) {
    const L = this.landed; if (!L) return; const { sound, bits } = this.w.app, q = p.across(L.top(0, 0));
    sound.play("crunch", { gain: 0.6 }); bits.puff(q, 8, { color: C.stone.c, size: L.unit * 0.022, wide: L.unit * 0.14, up: L.unit * 0.04 }); L.man?.body.look(q.clone());
  }
  async leaveLand() {
    const L = this.landed; if (!L || L.leaving) return; L.leaving = true;
    const { w } = this, { stage, film, sound } = w.app, b = L.b; this.landed = null; L.drop();
    L.walk?.done(); w.busy = true;
    if (L.man) { L.man.body.stop(); w.him.group.removeFromParent(); w.seat(); w.him.shape(); w.still.rest(true); }
    if (b === w.moon) w.byId.earth.pull.k.to = 0;
    sound.play("whoosh", { gain: 0.6 });
    stage.tone({ sun: ["#fff0d8", 3.1, w.sunny(w.cam.yaw)], air: 0.95 }, 1);
    this.rising = L;
    await film.play(1.3, (t) => { L.k = 1 - ease.inOut(t); }, (t) => t);
    this.rising = null; L.group.removeFromParent(); L.group.traverse((o) => o.isInstancedMesh && o.dispose());
    w.mode = "near"; w.cam.at.copy(b.holder.position); w.cam.h = L.from.h; w.cam.pitch = L.from.pitch; w.busy = false;
  }
  /** Where the rocket is while it is down there (called from the game's rocket step). */
  rocket(dt, time) {
    const L = this.landed || this.rising; if (!L) return; const { w } = this, r = w.rocket, size = L.unit * 0.17, k = L.k, down = 1 - ease.out(clamp(k * 1.15 - 0.1));
    L.top(-L.unit * 0.26, -L.unit * 0.02, L.rocket);
    V.copy(L.rocket); V.y += size * 0.3 + down * L.h * 0.55;
    r.group.position.lerp(V, clamp(k * 2)); r.group.scale.setScalar(mix(r.group.scale.x, size, clamp(k * 2))); r.group.quaternion.identity(); r.inside.position.set(0, 0.06, 0); r.inside.rotation.y = 0.2; r.points = w.app.stage.per(r.group.position) * size * 2; r.middle.copy(r.group.position);
    w.blaze(k < 0.99 ? 0.3 + down * 0.9 : 0.04, time);
  }

  step(dt, time) {
    const { w } = this, { stage } = w.app; this.time = time;
    for (let i = 0; i < BANDS; i++) this.bands[i] *= Math.exp(-dt * 0.8);
    const jup = this.fine.get("jupiter"); if (jup) jup.parts.forEach((m, i) => (m.rotation.y += this.bands[i] * dt));
    const fast = this.storm.fast; fast.to = 0.5; fast.step(dt); this.storm.turns.rotation.z -= fast.x * dt;
    if (this.puffs?.part) { const p = this.puffs; p.t += dt; const k = p.t < 0.6 ? ease.out(p.t / 0.6) : p.t < 2.4 ? 1 : max(0, 1 - ease.inOut(clamp((p.t - 2.4) / 1.4))); this.cover(k); if (p.t > 3.8) p.part = null; }
    if (this.ice) {
      const { ice, list } = this.ice;
      for (let i = 0; i < list.length; i++) { const s = list[i]; s.a += (dt * 0.22) / s.r; if (s.y || s.v) { s.v += (-9 * s.y - 1.9 * s.v) * dt; s.y += s.v * dt; if (abs(s.y) < 0.002 && abs(s.v) < 0.01) s.y = s.v = 0; } Q.setFromAxisAngle(S3.set(0.5, 0.8, 0.3).normalize(), i + time * 0.5); ice.setMatrixAt(i, M.compose(V.set(sin(s.a) * s.r, s.y, cos(s.a) * s.r), Q, S3.setScalar(s.size * (1 + min(1, abs(s.y) * 3))))); }
      ice.instanceMatrix.needsUpdate = true;
    }
    const car = this.car;
    if (car) this.drive(dt);
    if (car) {
      car.car.visible = w.focus === w.byId.mars && w.mode !== "land";
      if (car.car.visible) {
        car.n ||= this.where(w.byId.mars, null).n; let driving = false;
        if (car.to) { const left = car.n.angleTo(car.to); if (left > 0.03) { driving = true; W.crossVectors(car.n, car.to); if (W.lengthSq() < 1e-6) W.set(1, 0, 0); Q.setFromAxisAngle(W.normalize(), min(left, dt * 0.75)); car.n.applyQuaternion(Q); car.head.crossVectors(W, car.n).normalize(); } else { car.to = null; car.wave = 0; w.app.sound.play("beep", { gain: 0.6 }); } }
        driving ||= this.driven && this.drives();
        const f = car.head.addScaledVector(car.n, -car.head.dot(car.n)).normalize(); V.crossVectors(car.n, f); M.makeBasis(V, car.n, f); car.car.quaternion.setFromRotationMatrix(M); car.car.position.copy(car.n).multiplyScalar(1.0); car.car.scale.setScalar(0.19);
        car.car.children[0].position.y = driving ? abs(sin(time * 17)) * 0.04 : 0; car.wave += dt; car.arm.rotation.z = car.wave < 2 ? sin(car.wave * 10) * 0.6 : 0; car.arm.rotation.x = car.wave < 2 ? -0.35 : 0.7;
      }
    }
    const birds = this.birds;
    if (birds?.many.parent) {
      birds.t += dt; const t = birds.t / 3.2;
      for (let i = 0; i < 5; i++) { const a = t * 5 + i * 1.25, out = 0.08 + t * 0.34 + i * 0.012, lift = 1.02 + sin(PI * clamp(t)) * 0.32 + (i % 2) * 0.05; V.copy(birds.n).multiplyScalar(lift).addScaledVector(birds.x, cos(a) * out).addScaledVector(birds.z, sin(a) * out); W.copy(birds.x).multiplyScalar(-sin(a)).addScaledVector(birds.z, cos(a)).normalize(); U.copy(V).normalize(); S3.crossVectors(U, W).normalize(); M.makeBasis(S3, U, W.crossVectors(S3, U)); Q.setFromRotationMatrix(M); const size = 0.1 * (t > 0.85 ? max(0.001, (1 - t) / 0.15) : min(1, t * 6 + 0.001)); birds.many.setMatrixAt(i, M.compose(V, Q, S3.set(size * (1 + sin(time * 22 + i) * 0.25), size, size))); }
      birds.many.instanceMatrix.needsUpdate = true; if (t >= 1) birds.many.removeFromParent();
    }
    for (const s of this.sats || []) { s.angle += dt * 0.55; s.o.position.set(sin(s.angle) * 1.55, 0.45 + sin(s.angle) * 0.3, cos(s.angle) * 1.55); s.o.rotation.y = s.angle; }
    // Down there: the ball grows under him until he can stand on it, and the camera goes with it.
    const L = this.landed || this.rising;
    if (!L) return;
    const { b, R, h, k } = L, r = w.radius(b);
    b.holder.scale.setScalar(mix(r, R, k)); L.lay();
    V.set(b.holder.position.x, b.holder.position.y + R + h * 0.13, b.holder.position.z);
    w.cam.at.lerpVectors(L.from.at, V, ease.inOut(clamp(k * 1.0))); w.cam.h = L.from.h * (h / L.from.h) ** k; w.cam.pitch = mix(L.from.pitch, 0.17, k);
    const man = L.man;
    if (man && !L.leaving) {
      const walk = L.walk;
      if (walk) {
        const step = min(abs(walk.to - man.x), dt * L.unit * 0.12) * Math.sign(walk.to - man.x); man.x += step;
        if ((walk.next -= dt) <= 0) { walk.next = 0.42; walk.foot = 1 - walk.foot; const l = walk.foot, front = [34, 0, 40], back = [-16, 0, 14]; man.body.pose({ legL: l ? front : back, legR: l ? back : front, armL: l ? [-20, 8, 0, 20] : [30, 8, 0, 30], armR: l ? [30, 8, 0, 30] : [-20, 8, 0, 20] });
          if (L.prints < 24) { L.top(man.x, man.z + (l ? 1 : -1) * L.unit * 0.014, V); Q.setFromUnitVectors(UP, W.copy(V).sub(b.holder.position).normalize()).multiply(new Quaternion().setFromAxisAngle(UP, PI / 2)); const feet = L.group.children.find((o) => o.userData.name === "Footprint"); feet.setMatrixAt(L.prints, M.compose(V, Q, S3.setScalar(L.unit * 0.045))); feet.count = ++L.prints; feet.instanceMatrix.needsUpdate = true; w.app.sound.play("step", { gain: 0.35 }); } }
        if (abs(walk.to - man.x) < 1e-3) { L.walk = null; man.body.pose(); walk.done(); }
      }
      L.top(man.x, man.z, w.him.group.position); man.body.step(dt, time); w.him.shape();
      man.chest.copy(w.him.group.position); man.chest.y += w.rocket.tall * man.size * 0.45 + man.body.air * man.size;
    }
  }
  stop() { if (this.w.app.stage.canvas.removeEventListener) this.pull.close(); this.landed?.walk?.done(); this.landed = null; this.rising = null; for (const [id] of this.fine) this.leave(this.w.byId[id]); this.puffs = null; }
}
