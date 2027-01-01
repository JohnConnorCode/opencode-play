/* The globe and everything on it: the continents, those who live on them, clouds, town lights that come on at night, a ship, a plane, and the presents his stars have left.
   All of it turns with one group; what stands on the far side is not drawn. */
import { Group, Matrix4, Mesh, Quaternion, Vector3 } from "../engine/three.js";
import { Spring, clamp, ease } from "../engine/move.js";
import { Many } from "../engine/many.js";
import { HIGH, LANDS, R, RAD, apart, lonLat, vec } from "./earth-geo.js";
import { ANIMALS, FLAGS, MOUNTAINS, PRESENTS, THINGS, TOWNS, TREES, sunlight } from "./earth-rules.js";

const PI = Math.PI, TAU = PI * 2, LEAN = 40 * RAD, M = new Matrix4(), Q = new Quaternion(), S = new Vector3(), N = new Vector3(), U = new Vector3(), F = new Vector3(), X = new Vector3();
const any = (a, b) => a + Math.random() * (b - a), arc = (k) => Math.sin(PI * clamp(k));

// On its feet as on a picture map: its head to the north, leaning out towards who looks.
export function standing(o, at, r, lean = LEAN) {
  const [lon, lat] = at, a = lon * RAD, b = lat * RAD;
  N.fromArray(vec(lon, lat)); X.set(-Math.sin(b) * Math.sin(a), Math.cos(b), -Math.sin(b) * Math.cos(a)); // North.
  U.copy(X).multiplyScalar(Math.cos(lean)).addScaledVector(N, Math.sin(lean)); F.copy(N).multiplyScalar(Math.cos(lean)).addScaledVector(X, -Math.sin(lean));
  o.quaternion.setFromRotationMatrix(M.makeBasis(S.crossVectors(U, F), U, F)); o.position.copy(N).multiplyScalar(r);
  return o;
}
// Lying along a way over the ball: its front to where it goes, its back to the sky.
const along = (o, at, to) => { U.copy(at).normalize(); F.copy(to).sub(at); F.addScaledVector(U, -F.dot(U)).normalize(); o.quaternion.setFromRotationMatrix(M.makeBasis(S.crossVectors(U, F), U, F)); o.position.copy(at); };

// What each does when touched: first what it really does, then something silly. [seconds, (body, k from 0 to 1, tall)].
const hops = (n, h) => [n * 0.42, (b, k, tall) => { b.position.y = Math.abs(Math.sin(k * n * PI)) * h * tall; b.scale.set(1, 1 + 0.12 * Math.sin(k * n * TAU), 1); b.rotation.x = 0.12 * Math.sin(k * n * TAU); }];
const spin = [1.1, (b, k, tall) => { b.rotation.y = ease.inOut(k) * TAU * 2; b.position.y = arc(k) * tall * 0.5; }];
const flip = [1.0, (b, k, tall) => { const a = ease.inOut(k) * TAU; b.rotation.x = -a; b.position.set(0, arc(k) * tall * 0.9 + (tall / 2) * (1 - Math.cos(a)), (tall / 2) * Math.sin(a)); }];
const roll = [1.2, (b, k, tall) => { b.rotation.z = ease.inOut(k) * TAU; b.position.set((tall / 2) * Math.sin(ease.inOut(k) * TAU), (tall / 2) * (1 - Math.cos(ease.inOut(k) * TAU)), 0); }];
const sneeze = [1.3, (b, k, tall) => { const in_ = arc(k / 0.55), out = arc((k - 0.55) / 0.3); b.scale.set(1 + out * 0.1, 1 + in_ * 0.16 - out * 0.25, 1); b.rotation.x = -in_ * 0.3 + out * 0.5; b.position.set(0, out * tall * 0.25, -out * tall * 0.2); }];
const stretch = [1.6, (b, k) => { const u = arc(k); b.scale.set(1 - u * 0.16, 1 + u * 0.45, 1 - u * 0.16); b.rotation.z = Math.sin(k * TAU * 2) * u * 0.08; }];
const roar = [1.3, (b, k) => { const u = arc(k); b.scale.setScalar(1 + u * 0.3); b.rotation.x = -u * 0.25; b.rotation.z = Math.sin(k * 60) * u * 0.07; }];
const chew = [1.6, (b, k) => { const u = arc(k); b.rotation.x = u * 0.2 + Math.sin(k * TAU * 6) * u * 0.14; b.scale.y = 1 - Math.abs(Math.sin(k * TAU * 6)) * u * 0.05; }];
const fly = [2.2, (b, k, tall) => { const u = arc(k); b.position.set(Math.sin(k * TAU) * tall * 0.7 * u, u * tall * 1.4, (1 - Math.cos(k * TAU)) * tall * 0.3); b.rotation.set(u * 0.2, k * TAU, Math.sin(k * TAU * 5) * 0.2 * u); }];
const slide = [1.9, (b, k, tall) => { const u = clamp(arc(k) * 1.8); b.rotation.x = u * 1.35; b.position.set(0, u * tall * 0.16, Math.sin(k * TAU) * tall * 0.8); }];
const pounce = [1.2, (b, k, tall) => { const low = arc(k / 0.3), up = arc((k - 0.28) / 0.55); b.scale.y = 1 - low * 0.25; b.position.set(0, up * tall * 0.7, up * tall * 0.5); b.rotation.x = up * 0.4; }];
const spray = [1.6, (b, k) => { const u = arc(k); b.rotation.x = -u * 0.3; b.scale.set(1 + u * 0.08, 1 + u * 0.08, 1 + u * 0.08); }];
const clap = [1.4, (b, k, tall) => { const u = arc(k); b.rotation.z = Math.sin(k * TAU * 5) * u * 0.25; b.position.y = Math.abs(Math.sin(k * TAU * 5)) * u * tall * 0.12; }];
const leap = [1.5, (b, k) => { b.position.y = arc(k) * 0.6; b.rotation.x = (k - 0.5) * 2.4 * arc(k); b.position.z = (k - 0.5) * 0.3 * arc(k); }];
const ACTS = {
  bison: [chew, sneeze], bear: [stretch, spin], eagle: [fly, flip], llama: [chew, sneeze], toucan: [fly, spin], elephant: [spray, flip], giraffe: [stretch, spin], lion: [roar, flip], fox: [pounce, spin],
  reindeer: [chew, flip], panda: [chew, roll], tiger: [pounce, roll], kangaroo: [hops(3, 0.6), flip], penguin: [slide, spin], seal: [clap, roll], whale: [spray, roll], dolphin: [leap, spin],
  pyramid: [hops(1, 0.25), spin], tower: [stretch, clap], wall: [clap, hops(2, 0.2)], statue: [spin, hops(2, 0.2)], volcano: [roar, sneeze], redrock: [hops(1, 0.3), roll], lighthouse: [spin, stretch],
  flag: [spin, clap], satellite: [spin, flip], balloon: [fly, spin], rainbow: [stretch, hops(2, 0.3)], rocket: [[2.2, (b, k) => { b.position.y = arc(k) ** 0.7 * 1.3; b.rotation.y = k * TAU; }], flip], submarine: [[2, (b, k) => { b.position.y = -arc(k) * 0.3; b.rotation.x = Math.sin(k * TAU) * 0.3; }], roll],
};
const NOISE = { pyramid: ["knock", 0.7], tower: ["ting", 1], wall: ["bump", 0.8], statue: ["ting", 1.3], volcano: ["rumble", 1], redrock: ["thud", 1], lighthouse: ["beep", 0.8], Flag: ["flap", 1] };
const GIFTS = { satellite: [20, 40], balloon: [-28, 38], rainbow: [-42, -6], rocket: [-81, 28], submarine: [-116, -28] };
const NAMES = { satellite: "Satellite", balloon: "Balloon", rainbow: "Rainbow", rocket: "Rocket", submarine: "Submarine" };

export class Sphere {
  constructor(app, { G, F: made, group, own }) {
    const paint = app.stage.paint.solid, root = (this.root = new Group()); Object.assign(this, { app, made, own, seen: "" }); group.add(root);
    const solid = (g, up, cast = false) => { const m = new Mesh(g, paint); m.castShadow = cast; m.receiveShadow = true; up.add(m); return m; };
    this.lands = {}; this.meshes = new Set();
    for (const l of LANDS) { const holder = new Group(), m = solid(G[l.id], holder, true); m.userData.land = l.id; root.add(holder); this.meshes.add(m); this.lands[l.id] = { holder, lift: new Spring(1, 2.6, 0.3) }; }
    this.sea = solid(G.sea, root); this.ice = solid(G.ice, root); this.meshes.add(this.sea).add(this.ice);
    // The mountains and the trees: many of one shape, and each answers by itself (answer.js).
    const many = (name, list, size) => { const m = new Many(made[name], paint, list.length), o = new Mesh(); list.forEach((p, i) => { standing(o, p, R + HIGH * 0.94, 34 * RAD); const k = size(p, i); o.scale.setScalar(k); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.userData.name = name[0].toUpperCase() + name.slice(1); m.frustumCulled = false; m.receiveShadow = true; root.add(m); return m; };
    this.mountains = many("mountain", MOUNTAINS, (_, i) => 0.85 + (i % 4) * 0.13);
    const groves = TREES.flatMap(([x, y, jungle], i) => [[x, y, jungle], [x + 3.2 / Math.cos(y * RAD), y + (i % 2 ? 1.6 : -1.6), jungle]]);
    this.trees = many("tree", groves, (_, i) => 0.85 + (i % 3) * 0.14);
    groves.forEach(([, , jungle], i) => this.trees.setColorAt(i, jungle ? this.tint(1.5, 1.45, 0.7) : this.tint(1, 1, 1)));

    // Those who live there, and what stands there.
    this.all = [];
    const one = (id, kind, name, at, tall, sound, extra = {}) => {
      const holder = new Group(), body = new Group(), mesh = solid(made[extra.shape || id], body, true); holder.add(body); root.add(holder); mesh.userData.deaf = true; // Touched in earth.js.
      const x = { id, kind, name, at, tall, sound, holder, body, mesh, shown: true, turns: 0, run: null, asleep: false, breath: any(0, 9), ...extra };
      x.where = () => holder.localToWorld(new Vector3(0, extra.middle ? 0 : tall * 0.5, 0));
      x.near = () => N.copy(holder.position).normalize().applyQuaternion(root.quaternion).z;
      x.act = (soft) => this.act(x, soft); x.shake = () => (x.run = { t: 0, long: 1, f: (b, k) => (b.rotation.z = Math.sin(k * 28) * 0.3 * (1 - k)) });
      this.all.push(x); return x;
    };
    for (const a of ANIMALS) { const sea = !a.land, x = one(a.id, "animal", a.name, a.at, a.tall, a.sound, { land: a.land, sea, middle: sea, leaps: any(2, 6) }); standing(x.holder, a.at, sea ? R + (a.id === "whale" ? 0.1 : 0.02) : R + HIGH * 0.92, sea ? 20 * RAD : LEAN); if (sea) x.mesh.rotation.y = -1.15; else x.mesh.rotation.y = a.at[0] % 2 ? 0.25 : -0.25; }
    for (const t of THINGS) standing(one(t.id, "thing", t.name, t.at, t.id === "tower" || t.id === "statue" ? 0.56 : 0.36, NOISE[t.id], { land: t.land }).holder, t.at, R + HIGH * 0.9);

    // His presents, hidden until a star brings them.
    this.gifts = {};
    for (const what of PRESENTS) {
      const flag = what.startsWith("flag "), land = flag ? what.slice(5) : null, at = flag ? FLAGS[land] : GIFTS[what], i = PRESENTS.indexOf(what);
      const x = one(flag ? "flag" : what, "gift", flag ? "Flag" : NAMES[what], at, 0.5, flag ? NOISE.Flag : ["star", 1.2], { shape: flag ? (i % 4 ? "flag2" : "flag") : what, land, middle: !flag, what });
      x.id = "gift " + what; x.acts = ACTS[flag ? "flag" : what];
      standing(x.holder, at, what === "satellite" ? R + 0.95 : what === "balloon" ? R + 0.62 : what === "rainbow" ? R + 0.14 : what === "submarine" ? R + 0.06 : R + HIGH * 0.9 + (what === "rocket" ? 0.28 : 0));
      x.holder.visible = x.shown = false; this.gifts[what] = x;
    }
    for (const what of own.gifts) this.present(what);

    // Clouds that sail over it all and throw soft shadows.
    this.sail = new Group(); root.add(this.sail);
    const where = [[-160, 32], [-112, 12], [-70, 52], [-32, -38], [-10, 28], [28, 36], [52, -18], [88, 8], [122, -48], [160, 22], [8, -52]], o = new Mesh();
    this.clouds = new Many(made.cloud, paint, where.length); where.forEach((p, i) => { standing(o, p, R + 0.55, 70 * RAD); o.scale.setScalar(0.85 + (i % 3) * 0.2); o.updateMatrix(); this.clouds.setMatrixAt(i, o.matrix); });
    this.clouds.castShadow = true; this.clouds.frustumCulled = false; this.clouds.userData.name = "Cloud"; this.sail.add(this.clouds);
    this.lights = new Many(made.light, paint, TOWNS.length); this.lights.frustumCulled = false; this.lights.userData.deaf = true; root.add(this.lights);

    // A ship that sails to and fro, a plane that flies round, a fish that jumps when the sea is touched.
    const mover = (id, name, sound, shape) => { const x = one(id, "mover", name, [0, 0], 0.4, sound, { shape, middle: true }); x.acts = [id === "ship" ? clap : roll, id === "ship" ? hops(2, 0.3) : [1.6, (b, k) => (b.rotation.x = -ease.inOut(k) * TAU)]]; return x; };
    this.ship = mover("ship", "Ship", ["toot", 1], "ship"); this.plane = mover("plane", "Plane", ["jet", 1], "plane");
    this.fish = solid(made.fish, root); this.fish.visible = false; this.fish.userData.deaf = true; this.jump = null;
    this.kin = [0, 1, 2].map((i) => { const holder = new Group(), m = solid(made.penguin, holder, true); holder.visible = false; m.userData.deaf = true; root.add(holder); return { holder, m, k: new Spring(0, 2, 0.45), i }; });
    this.time = 0;
  }
  tint(r, g, b) { const c = this.tintColor || (this.tintColor = this.trees.material.color.clone()); return c.setRGB(r, g, b).clone(); }
  act(x, soft) {
    const acts = x.acts || ACTS[x.id], [long, f] = soft ? [1.2, hops(2, 0.18)[1]] : acts[x.turns++ % acts.length];
    x.run = { t: 0, long: soft ? 0.9 : long, f };
    if (soft) return;
    const { sound, bits } = this.app; if (x.sound) sound.play(x.sound[0], { rate: x.sound[1], gain: 0.6 });
    if (f === spray[1]) bits.puff(x.holder.localToWorld(new Vector3(0, x.tall * 0.8, 0.1)), 12, { color: "#dff6ff", size: 0.11, wide: 0.9, up: 2 });
    if (x.id === "volcano") { bits.spark(x.where(), 16, { color: "#ff7a1f", size: 0.07 }); bits.puff(x.holder.localToWorld(new Vector3(0, 0.34, 0)), 8, { color: "#8d8d97", size: 0.16, wide: 0.6, up: 1.6 }); }
    if (x.id === "lighthouse") bits.spark(x.holder.localToWorld(new Vector3(0, 0.42, 0)), 14, { color: "#ffef9a", size: 0.07 });
  }
  present(what, fresh) {
    const x = this.gifts[what]; if (!x) return;
    x.holder.visible = x.shown = true;
    if (fresh) { this.act(x); this.app.bits.spark(x.where(), 20, { size: 0.08 }); }
  }
  presentAt(what) { return this.gifts[what].at; }
  presentSpot(what) { return this.gifts[what].holder.getWorldPosition(new Vector3()); }

  ground(o) { return this.meshes.has(o); }
  small(o) { return o === this.mountains || o === this.trees; }
  turn(tilt, yaw) { this.root.rotation.set(tilt, yaw, 0); this.root.updateMatrixWorld(); }
  lonLat(p) { return lonLat(this.root.worldToLocal(U.copy(p)).toArray()); }
  /** A place of the globe as it is turned now, in the world. */
  point(at, r) { return this.root.localToWorld(new Vector3(...vec(at[0], at[1], r))); }
  lift(land) { this.lands[land]?.lift.kick(0.42); }
  /** Those who live there look up and wave, one after the other. */
  wake(land) { let i = 0; for (const x of this.all) if (x.land === land && x.shown) { x.woken = 7; x.run = { t: -0.18 * i++, long: 1.2, f: hops(2, 0.35)[1] }; } }
  splash(at) {
    const { sound, bits } = this.app; sound.play("splash", { gain: 0.6 });
    bits.puff(this.point(at, R + 0.05), 9, { color: "#dff6ff", size: 0.13, wide: 1.1, up: 0.8 });
    this.jump = { at, t: 0, way: Math.random() < 0.5 ? -1 : 1 };
    const whale = this.all.find((x) => x.id === "whale"); if (apart(at, whale.at) < 34) this.act(whale);
  }
  smoke() {
    const v = this.all.find((x) => x.id === "volcano");
    if (v.holder.visible && v.near() > 0.25) this.app.bits.puff(v.holder.localToWorld(new Vector3(0, 0.32, 0)), 1, { color: "#c9c9d2", size: 0.12, wide: 0.15, up: 0.5 });
  }
  /** The lost one is home: little ones of its own kind come to it. */
  family(id, at) {
    const a = id && ANIMALS.find((x) => x.id === id);
    for (const k of this.kin) {
      if (!a) { k.k.to = 0; continue; }
      k.m.geometry = this.made[id]; const dx = [-9, 9, 1][k.i] / Math.max(0.3, Math.cos(at[1] * RAD)), dy = [-3, -4, -9][k.i];
      standing(k.holder, [at[0] + dx, at[1] + dy], R + HIGH * 0.92); k.k.set(0).to = k.i === 2 ? 0.75 : 0.5; k.holder.visible = true;
    }
  }
  /** The plate of one continent, seen from the front, small enough for the bubble. */
  badge(icon, id) {
    const g = this.lands[id].holder.children[0].geometry, L = LANDS.find((l) => l.id === id), c = vec(L.at[0], L.at[1], R), p = g.attributes.position;
    let far = 0.2; for (let i = 0; i < p.count; i += 3) far = Math.max(far, Math.hypot(p.getX(i) - c[0], p.getY(i) - c[1], p.getZ(i) - c[2]));
    const k = 0.56 / far; icon.geometry = g; icon.rotation.set(L.at[1] * RAD, -L.at[0] * RAD, 0); icon.scale.setScalar(k); icon.position.set(0, 0, 0.14 - R * k); icon.userData.badge = true;
  }

  step(dt, time, sun) {
    this.time += dt; const t = this.time, light = sunlight(sun), q = this.root.quaternion, dark = (v) => N.fromArray(v).applyQuaternion(q).dot(S.fromArray(light));
    for (const id in this.lands) { const l = this.lands[id]; l.holder.scale.setScalar(l.lift.step(dt)); }
    this.sail.rotation.y = t * 0.028;
    // The ship and the plane.
    const lon = -20 + Math.sin(t * 0.1) * 11, east = Math.cos(t * 0.1) > 0;
    standing(this.ship.holder, [lon, -27], R + 0.07, 30 * RAD); this.ship.at = [lon, -27]; this.ship.mesh.rotation.y += ((east ? 1 : -1) - this.ship.mesh.rotation.y) * Math.min(1, dt * 2); this.ship.mesh.rotation.z = Math.sin(t * 1.7) * 0.07;
    const way = (u) => new Vector3(Math.sin(u) * (R + 0.66), 0, Math.cos(u) * (R + 0.66)).applyAxisAngle(U.set(0.55, 0, 0.83), 0.62);
    along(this.plane.holder, way(t * 0.2), way(t * 0.2 + 0.05)); this.plane.at = lonLat(this.plane.holder.position.toArray()); this.plane.mesh.rotation.z = Math.sin(t * 0.8) * 0.12;
    for (const x of this.all) {
      const b = x.body; b.position.set(0, 0, 0); b.rotation.set(0, 0, 0); b.scale.setScalar(1);
      if (x.what === "satellite") { standing(x.holder, [x.at[0] + t * 9, Math.sin(t * 0.3) * 35], R + 0.95, 70 * RAD); x.mesh.rotation.y = t * 0.5; }
      const front = N.copy(x.holder.position).normalize().applyQuaternion(q).z; x.holder.visible = x.shown && front > -0.22;
      if (!x.holder.visible) { x.run = null; continue; }
      // At night whoever lives there sleeps.
      x.woken = Math.max(0, (x.woken || 0) - dt);
      const sleeps = x.kind === "animal" && !x.woken && !x.run && dark(vec(...x.at)) < -0.08; x.asleep = sleeps;
      const breathe = Math.sin(t * (sleeps ? 1.4 : 2.3) + x.breath);
      if (sleeps) { b.scale.set(1.05, 0.8 + breathe * 0.04, 1.05); b.rotation.z = 0.2; if (Math.floor((t + x.breath) / 2.4) !== Math.floor((t + x.breath - dt) / 2.4) && front > 0.4) this.app.bits.puff(x.holder.localToWorld(new Vector3(x.tall * 0.3, x.tall * 0.95, 0.1)), 1, { color: "#ffffff", size: 0.09, wide: 0.2, up: 0.7 }); }
      else if (x.kind === "animal") { b.scale.y = 1 + breathe * 0.025; b.rotation.z = Math.sin(t * 0.9 + x.breath) * 0.04; if (x.sea) b.position.y = breathe * 0.03; }
      else if (x.what === "balloon" || x.what === "submarine" || x.id === "ship") b.position.y = breathe * 0.03;
      if (x.run && (x.run.t += dt) >= 0) { const k = x.run.t / x.run.long; if (k >= 1) x.run = null; else x.run.f(b, k, x.tall); }
      // The dolphin and the whale come up by themselves.
      if (x.sea && !x.run && !sleeps && (x.leaps -= dt) < 0) { x.leaps = any(5, 10); if (x.id === "dolphin") x.run = { t: 0, long: leap[0], f: leap[1] }; else if (front > 0.3) this.app.bits.puff(x.holder.localToWorld(new Vector3(0, 0.25, 0)), 5, { color: "#eaf8ff", size: 0.09, wide: 0.3, up: 1.5 }); }
    }
    for (const k of this.kin) if (k.holder.visible) { const s = k.k.step(dt); k.holder.scale.setScalar(Math.max(0.001, s)); k.m.position.y = Math.abs(Math.sin(t * 5 + k.i * 2)) * 0.07; if (!k.k.to && s < 0.03) k.holder.visible = false; }
    if (this.jump) {
      const j = this.jump; j.t += dt; const k = j.t / 1.1;
      if (k >= 1) { this.app.bits.puff(this.point([j.at[0] + j.way * 6, j.at[1]], R + 0.04), 6, { color: "#dff6ff", size: 0.1, wide: 0.9 }); this.fish.visible = false; this.jump = null; } else {
        const at = (u) => new Vector3(...vec(j.at[0] + j.way * 6 * u, j.at[1], R - 0.1 + Math.sin(PI * clamp(u)) * 0.75)), here = at(k), next = at(k + 0.04);
        this.fish.position.copy(here); this.fish.lookAt(this.root.localToWorld(next)); this.fish.visible = true;
      }
    }
    // Town lights: only where it is dark.
    const now = light.map((v) => v.toFixed(2)) + " " + q.x.toFixed(3) + q.y.toFixed(3);
    if (now !== this.seen) {
      this.seen = now; const o = (this.probe ||= new Mesh());
      TOWNS.forEach((p, i) => { standing(o, p, R + 0.19, 80 * RAD); o.scale.setScalar(clamp(-dark(vec(...p)) * 6) * (1 + (i % 3) * 0.2)); o.updateMatrix(); this.lights.setMatrixAt(i, o.matrix); });
      this.lights.instanceMatrix.needsUpdate = true;
    }
  }
  close() { this.root.removeFromParent(); }
}
