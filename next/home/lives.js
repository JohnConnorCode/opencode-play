/* What lives on his world: birds that fly from lantern to lantern, fish that jump, a whale, butterflies, rabbits, clouds that drift behind the tree, falling snow in winter, fireflies in a warm night. And his friends on the beach: the things of the last nine words he has learned; animals until he has some.
     const lives = new Lives(app, world, zone)      zone(object, tap): this can be touched (home.js)
     lives.step(dt, time, yaw, spin)     lives.splash(point)  he touched the water: the fish there jump */
import { Group, Mesh, Vector3 } from "../engine/three.js";
import { clamp, ease } from "../engine/move.js";
import { Rig } from "../engine/rig.js";
import { LIVING, cloud } from "../engine/life.js";
import { Drift } from "../engine/sky.js";
import { make } from "../engine/thing.js";
import { POND, STEP, high, sea, stand } from "./world.js";

const { sin, cos, PI, abs } = Math, TAU = PI * 2, any = (a, b) => a + Math.random() * (b - a), turned = (a) => a - TAU * Math.round(a / TAU), V = new Vector3();
const FIRST = ["dog", "pig", "cat", "frog", "hen", "fox", "bug", "crab", "duck"];
/** The last nine words he learned, the newest first. */
export const friendsOf = (data) => {
  const seen = Object.entries(data.items || {}).filter(([id, i]) => /^(read|spell):[a-z]+$/.test(id) && (i.days || i.a)).sort((a, b) => (b[1].last || 0) - (a[1].last || 0)).map(([id]) => id.split(":")[1]);
  return [...new Set([...seen, ...FIRST])];
};
export class Lives {
  constructor(app, world, zone, { winter, night }) {
    Object.assign(this, { app, world, zone, all: [], birds: [], fish: [], clouds: [], friends: [] }); const add = (kind, r, a, size, o) => this.add(kind, r, a, size, o);
    for (let i = 0; i < 3; i++) this.birds.push(Object.assign(add("bird", 0, 0, 0.82, { color: i }), { wait: any(1, 5), perch: -1 }));
    this.birds.forEach((b) => this.sit(b, this.free(b)));
    for (let i = 0; i < 4; i++) this.fish.push(Object.assign(add("fish", 15.75 + (i % 2) * 0.5, i * STEP * 3 + 0.2, 0.95, { y: "sea", color: i }), { wait: any(2, 7) }));
    add("whale", 17, STEP * 1.6, 0.82, { y: "sea" });
    if (!winter && !night) for (let i = 0; i < 4; i++) add(i === 3 ? "bee" : "butterfly", 7.7 + (i % 2) * 0.5, (i * 3 + 0.62) * STEP, 1.15, { y: 0.75, color: i });
    for (let i = 0; i < 2; i++) Object.assign(add("rabbit", 7.3, (i + 5.5) * STEP, 0.85), { wait: any(3, 6), home: (i + 5.5) * STEP, hops: true });
    if (!winter) [[0.15, 0.95], [-0.5, 0.55]].forEach(([x, size], i) => { const d = add("duck", POND.r + 0.1 + i * 0.35, POND.a + x / POND.r, size, { y: "lake" }); d.rig.group.rotation.y = POND.a + 0.6 - i; });
    for (let i = 0; i < 6; i++) { const m = new Mesh(cloud({ seed: i, wide: 2.3 + (i % 3) * 0.5 }).build([0, 0, 0], 0.5), app.stage.paint.solid), o = new Group(); m.castShadow = true; o.add(m); world.group.add(o); const c = { o, m, x: i * 5 - 14, y: 9.3 + (i % 3) * 1.25, z: -4.5 - (i % 2) * 3, hop: 9, big: 1 }; zone(o, () => this.rain(c)); this.clouds.push(c); }
    if (winter || night) this.drift = new Drift(app.stage, world.group, winter ? "snow" : "fireflies", winter ? { x: [-13, 13], y: [-0.5, 12.5], z: [-5, 23] } : { x: [-9, 9], y: [1.9, 3.6], z: [4, 13], n: 30 });
    this.come();
  }
  add(kind, r, a, size, { y = 0, ...o } = {}) {
    const { app, world } = this, rig = new Rig(LIVING[kind].spec(o), app.stage.paint), it = { kind, rig, a, r, seen: true }; if (y === "sea" || y === "lake") rig.group.traverse((m) => { m.castShadow = false; }); // On the water nobody misses it.
    rig.group.scale.setScalar(size); if (y === "sea" || y === "lake") rig.group.position.set(sin(a) * r, y === "lake" ? POND.y : sea(r) + 0.03, cos(a) * r), (rig.group.rotation.y = a + (kind === "whale" ? 1.2 : 0)); else if (r) stand(rig.group, r, a, { y, up: 0.6 }); world.turning.add(rig.group);
    const out = (at) => world.turning.localToWorld(new Vector3(...at)), near = () => (it.seen || it.live?.flying) && !app.film.off; // A bird that flies out of sight is heard as long as it is seen.
    it.live = LIVING[kind].live(rig, { calm: app.stage.calm, play: (n, h = {}) => near() && app.sound.play(n, { ...h, gain: (h.gain ?? 1) * (it.loud || 0.3) }), puff: (at, n, h) => near() && app.bits.puff(out(at), n, h), spark: (at, n, h) => near() && app.bits.spark(out(at), n, h) });
    this.zone(rig.group, () => { it.loud = 1; it.live.touch(); it.wait = 0.5; app.sound.say(kind); }); this.all.push(it); return it;
  }
  // ---------- birds ----------
  free(b) { const taken = new Set(this.birds.map((x) => x.perch)), list = this.world.perches.map((_, i) => i).filter((i) => !taken.has(i)); return list.sort((i, j) => this.far(b, i) - this.far(b, j))[Math.floor(Math.random() * Math.min(3, list.length))]; }
  far(b, i) { const p = this.world.perches[i], a = Math.atan2(p.x, p.z), front = abs(turned(a + (this.yaw || 0))); return front + (b.perch < 0 ? any(0, 2) : 0); }
  sit(b, i) { b.perch = i; b.rig.group.position.copy(this.world.perches[i]); b.rig.group.rotation.y = Math.atan2(b.rig.group.position.x, b.rig.group.position.z); b.a = b.rig.group.rotation.y; }
  away(b) { const i = this.free(b), from = this.world.perches[b.perch], to = this.world.perches[i]; b.perch = i; b.wait = any(5, 10); b.live.fly(from.clone(), to.clone(), 0.9 + from.distanceTo(to) * 0.11); b.a = Math.atan2(to.x, to.z); }
  splash(p) { this.world.turning.worldToLocal(V.copy(p)); const [f] = this.fish.filter((f) => f.seen).sort((a, b) => a.rig.group.position.distanceTo(V) - b.rig.group.position.distanceTo(V)); if (f) { f.loud = 1; f.wait = any(3, 6); f.live.jump(); } }
  rain(c) { const { app } = this; if (c.hop < 1) return; c.hop = 0; app.sound.say("Cloud"); app.sound.play("pop", { gain: 0.4, rate: 0.7 }); app.sound.play("rain", { gain: 0.3 }); const p = c.o.position; for (let i = 0; i < 14; i++) app.film.wait(0.12 + i * 0.06).then(() => app.bits.drop(new Vector3(p.x + any(-0.9, 0.9), p.y - 0.2, p.z + any(-0.4, 0.4)), high(Math.hypot(p.x, p.z)))); }
  // ---------- friends ----------
  async come() {
    const { app, world } = this;
    for (const word of friendsOf(app.keep.data)) {
      if (this.friends.length === 9 || this.gone) return; const f = await make(word, app.stage.paint.solid, { one: true }).catch(() => null); if (!f) continue; if (this.gone) return f.free();
      const a = (this.friends.length * 4 % 12 + Math.floor(this.friends.length / 3) + 0.24) * STEP, box = f.spec.high || 1.5, up = new Group(); stand(up, 13.95, a, { up: 0.15 }); up.scale.setScalar(Math.min(0.9, 1.25 / box)); up.add(f.group); world.turning.add(up);
      const it = { ...f, up, a, age: 0, busy: false }; this.friends.push(it);
      this.zone(up, () => { it.age = 0.001; app.sound.play("boing", { gain: 0.35 }); app.sound.play("swish", { gain: 0.25 }); app.sound.say(word); if (!it.busy) { it.busy = true; it.act(app.film).then(() => (it.busy = false)); } });
    }
  }
  step(dt, time, yaw, spin) {
    this.drift?.step(dt);
    this.yaw = yaw; const poor = this.app.stage.quality > 2, wide = 1.5;
    for (const it of this.all) {
      it.seen = abs(turned(it.a + yaw)) < wide && !(poor && it.kind !== "fish"); it.rig.group.visible = it.seen || !!it.live.flying; it.loud = Math.max(0.25, (it.loud || 0) - dt * 0.5); if (!it.rig.group.visible) continue;
      it.live.step(dt, 1); if (it.wait === undefined || (it.wait -= dt) > 0) continue;
      if (it.kind === "bird") { if (!it.live.flying) this.away(it); } else if (it.kind === "fish") { it.wait = any(4, 10); it.live.jump(); }
      else if (it.hops) { it.wait = any(1.6, 5); it.live.hop?.(0.35); it.to = it.home + any(-0.09, 0.09); }
    }
    for (const it of this.all) if (it.to !== undefined && it.rig.group.visible) { const g = it.rig.group; it.a += clamp(it.to - it.a, -dt * 0.22, dt * 0.22); g.position.set(sin(it.a) * it.r, high(it.r), cos(it.a) * it.r); }
    if (abs(spin) > 2.4) for (const b of this.birds) if (b.seen && !b.live.flying) this.away(b); // Turned fast, they fly up.
    for (const c of this.clouds) { // They drift by behind the hill, a little with the land.
      c.x += dt * 0.16 * c.big + spin * dt * 1.5; if (c.x > 15) c.x -= 30; if (c.x < -15) c.x += 30; c.hop += dt; const k = c.hop < 0.9 ? sin((c.hop / 0.9) * PI) : 0, edge = clamp((15 - abs(c.x)) / 2.5);
      c.o.position.set(c.x, c.y + sin(time * 0.4 + c.z) * 0.14 - k * 0.3, c.z); c.o.scale.set(edge * (1 + k * 0.2), edge * (1 - k * 0.16), edge * (1 + k * 0.2)); c.o.visible = edge > 0.02;
    }
    // The friends bob where they stand; touched, they jump and spin once round.
    for (const f of this.friends) {
      f.up.visible = abs(turned(f.a + yaw)) < 1.35; if (!f.up.visible) continue; const g = f.group;
      if (f.age > 0 && f.age < 0.9) { f.age += dt; const t = Math.min(1, f.age / 0.9), k = sin(t * PI); g.position.y = k * 0.75; g.rotation.y = ease.inOut(t) * TAU; g.scale.set(1 - k * 0.08, 1 + k * 0.12, 1 - k * 0.08); }
      else { f.age = 0; const b = this.app.stage.calm ? 0 : sin(time * 2.1 + f.a * 5); g.position.y = Math.max(0, b) * 0.07; g.rotation.y = b * 0.05; g.scale.set(1 - b * 0.012, 1 + b * 0.02, 1 - b * 0.012); }
    }
  }
  close() { this.gone = true; }
}
