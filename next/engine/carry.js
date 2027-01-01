/* Things he picks up, carries and puts somewhere: letter blocks, boxes, batteries. They come up to his finger with weight, hang after it, tip when he is fast, and fall into the nearest free place, or swing back home.
   const tray = new Carry(app, { up: group, toward: Vector3, drop(item, slot), pick(item), tap(item) });
   tray.add({ name, mesh, home: [x, y, z], reach, turn })   mesh stands on its own bottom.   tray.slot({ name, at: [x, y, z], turn, wide, low })   low: what hangs so far below a place belongs to it as well, such as the letter under a glass.
   Only what is drawn of a thing can be taken (shape, by itself its mesh), and it stays under his finger where he took it.
   When the phone takes the touch away in the middle of it (a call, a second hand), it goes back to where it was: never an answer.
   While off() is true nothing can be taken, but whatever he touches still hops and knocks: never a dead thing.
   item.slot is where it lies, or null. tray.send(item, slot or null) moves it by itself. tray.step(dt) once each picture. */
import { Box3, Vector3 } from "./three.js";
import { Spring, clamp } from "./move.js";

const V = new Vector3(), W = new Vector3(), B = new Box3();
/** How far something drawn reaches from a point of it, in points of the screen: [to the side, up and down]. For touch.add: box beside shape, so that only what is drawn counts. */
export function around(stage, mesh, at) {
  const half = [1, 1]; if (!mesh || !at) return half;
  mesh.updateWorldMatrix(true, true); B.setFromObject(mesh); if (B.isEmpty()) return half;
  const [x, y] = stage.spot(at);
  for (let k = 0; k < 8; k++) { const c = stage.spot(V.set(k & 1 ? B.max.x : B.min.x, k & 2 ? B.max.y : B.min.y, k & 4 ? B.max.z : B.min.z)); half[0] = Math.max(half[0], Math.abs(c[0] - x)); half[1] = Math.max(half[1], Math.abs(c[1] - y)); }
  return half;
}
export class Carry {
  constructor(app, { up, toward = new Vector3(), drop, pick, tap, off, sound = "wood" }) { Object.assign(this, { app, up, toward, onDrop: drop, onPick: pick, onTap: tap, off, sound }); this.items = []; this.slots = []; this.drops = []; }
  add({ name, mesh, home, turn = 0, high = 0.5, rest = 0, scale = 1, shape }) {
    const p = (v, stiff = 3, calm = 0.62) => new Spring(v, stiff, calm), h = new Vector3(...home), it = { name, mesh, home: h, turn, high, scale, slot: null, held: false, x: p(h.x), y: p(h.y), z: p(h.z), a: p(turn), size: p(1, 3.4, 0.5), rx: p(0, 2.4, 0.4), rz: p(0, 2.4, 0.4), rest };
    this.up.add(mesh); this.items.push(it);
    const { stage, touch, sound } = this.app, mid = () => V.set(it.x.x, it.y.x + it.high * it.scale, it.z.x).applyMatrix4(this.up.matrixWorld).clone();
    this.drops.push(touch.add({
      at: mid, off: () => it.gone || it.fixed, shape: () => (shape ? shape(it) : it.mesh),
      box: () => around(stage, it.mesh, mid()),
      down: (p) => { if (this.off?.() || it.rest > 0) { it.y.kick(1.3); sound.play("tap", { gain: 0.35 }); return; } it.held = true; it.moved = 0; it.was = it.slot; if (it.slot) it.slot.item = null; it.slot = null; it.off = null; this.lift(it, p); sound.play("grab", { gain: 0.35 }); it.size.to = 1.08; this.onPick?.(it); },
      move: (p) => { if (!it.held) return; it.moved = Math.max(it.moved, Math.hypot(p.x - p.from[0], p.y - p.from[1])); /* How far, not how much it shook: a trembling tap is a tap. */ this.lift(it, p); },
      up: (p, his) => { if (!it.held) return; it.held = false; it.size.to = 1; if (his === false) { if (it.was) this.lay(it, it.was, true); else this.home(it); return; } const tapped = it.moved < 14; if (tapped) { if (it.was) this.lay(it, it.was, true); else this.home(it); this.onTap?.(it); return; } const s = this.near(it); if (s) this.lay(it, s); else { this.home(it); this.onDrop?.(it, null); } },
    }));
    return it;
  }
  slot(s) { const o = { item: null, turn: 0, wide: 0.9, ...s, at: new Vector3(...s.at) }; this.slots.push(o); return o; }
  // Up and down on the screen is also near and far: the way of the finger lies on a slope from where the things stand to where they belong.
  lift(it, p) { const up = this.up, high = it.high * it.scale, right = W.set(1, 0, 0).applyQuaternion(this.app.stage.camera.quaternion), way = V.copy(this.toward).sub(it.home); if (way.length() < 0.2) way.set(0, 1, 0); const n = right.clone().cross(way.transformDirection(up.matrixWorld)).normalize(), q = p.on(up.localToWorld(new Vector3().copy(it.home).setY(it.home.y + high)), n); if (!q) return; up.worldToLocal(q); q.y -= high; const o = (it.off ||= new Vector3(it.x.x, it.y.x, it.z.x).sub(q)); it.x.to = q.x + o.x; it.y.to = Math.max(it.home.y + 0.12, q.y + o.y + 0.24); it.z.to = q.z + o.z; for (const s of [it.x, it.y, it.z]) s.stiff = 4.6; }
  near(it) { let best = null, d = 1e9; for (const s of this.slots) { if (s.off || (s.item && s.item !== it && !s.swap)) continue; const under = s.at.y - it.y.to, k = under > 0 && under < s.low ? Math.abs(it.x.to - s.at.x) : Math.hypot(it.x.to - s.at.x, under * 0.7, it.z.to - s.at.z); if (k < s.wide + 0.5 && k < d) { d = k; best = s; } } return best; }
  lay(it, s, quiet) { const old = s.item; if (old && old !== it) this.home(old); if (it.slot && it.slot !== s) it.slot.item = null; s.item = it; it.slot = s; this.send(it, s.at, s.turn); it.land = !quiet; if (!quiet) this.onDrop?.(it, s); }
  home(it) { if (it.slot) { it.slot.item = null; it.slot = null; } this.send(it, it.home, it.turn); it.land = true; }
  send(it, at, turn = 0) { it.x.to = at.x; it.y.to = at.y; it.z.to = at.z; it.a.to = turn; for (const s of [it.x, it.y, it.z]) s.stiff = 3; }
  /** It hops: 2 is about a tenth of a unit high, 5 a fifth, 8 a third. */
  hop(it, v = 2) { it.y.kick(v * 2.5); it.rz.kick((it.home.x > 0 ? -1 : 1) * v * 0.6); }
  step(dt) {
    for (const it of this.items) {
      if (it.gone) continue;
      it.rest = Math.max(0, it.rest - dt);
      const x = it.x.step(dt), y = it.y.step(dt), z = it.z.step(dt), floor = it.slot ? it.slot.at.y : it.home.y, m = it.mesh;
      it.rz.to = clamp(-it.x.v * 0.06, -0.5, 0.5); it.rx.to = clamp(it.z.v * 0.05, -0.4, 0.4);
      const down = !it.held && y <= floor; if (down) { if (it.land && it.y.v < -0.4) { this.app.sound.play(this.sound, { gain: clamp(-it.y.v / 6, 0.25, 0.9) }); it.land = false; it.slot?.hit?.(-it.y.v); } it.y.x = floor; if (it.y.v < 0) it.y.v *= -0.22; }
      m.position.set(x, Math.max(y, it.held ? -9 : floor), z); m.rotation.set(it.rx.step(dt), it.a.step(dt), it.rz.step(dt)); m.scale.setScalar(it.size.step(dt) * it.scale);
    }
  }
  /** A pause for all of them, so that touching everything never pays. */
  rest(seconds) { for (const it of this.items) it.rest = seconds; }
  drop(it) { it.gone = true; it.mesh.removeFromParent(); if (it.slot) it.slot.item = null; }
  close() { this.drops.forEach((f) => f()); for (const it of this.items) it.mesh.removeFromParent(); this.items = []; }
}
