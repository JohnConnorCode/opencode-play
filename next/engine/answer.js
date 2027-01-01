/* Whatever he touches answers, even if no game thought of it: it moves the way it is made and sounds like what it is made of, and if it has a name, it is said.
   A game puts its own things into touch.js; this one is asked for everything else: a tree, a fence post, a cloud, the water, the ground.
     tree(), cloud(), fence() … (nature.js, life.js) know their names already; new Part("Crane") gives a whole part one
     Part.thing({ name: "Tree", how: "sway" }, () => { …add… })   pieces that belong together move together (shape.js)
     mesh.userData.name = "Lamp"                                  a mesh of its own; on a group: every piece in it that has no name itself (a robot, a machine)
   how: sway (stands on its foot), hop, press (gives way a little and comes back), swing (hangs from its top). Without it the height decides. */
import { Color, Matrix4, Quaternion, Ray, Raycaster, Sphere, Vector2, Vector3 } from "./three.js";
import { Spring } from "./move.js";
import { SURFACE, air, poke } from "./paint.js";

const M = new Matrix4(), T = new Matrix4(), V = new Vector3(), W = new Vector3(), Q = new Quaternion(), ONE = new Vector3(1, 1, 1), AXIS = new Vector3(), BIG = 7;
const SOUND = { 0: ["tack", 0.45], [SURFACE.wood]: ["wood", 0.45], [SURFACE.woody]: ["wood", 0.45], [SURFACE.woodz]: ["wood", 0.45], [SURFACE.leaf]: ["rustle", 0.6], [SURFACE.sand]: ["knock", 0.35], [SURFACE.cloth]: ["flap", 0.4], [SURFACE.water]: ["splash", 0.4], [SURFACE.brushed]: ["clank", 0.3], [SURFACE.gas]: ["whoosh", 0.3], [SURFACE.crust]: ["knock", 0.4], metal: ["clink", 0.4] };
/* A finger must be answered at once. Large shapes (the land, all trees in one) are looked at in pieces of 64 triangles, each with a ball round it: only those the finger's line goes through are tried. */
const PIECE = 192, LINE = new Ray(), BACK = new Matrix4(), MADE = new WeakMap();
function pieces(g) {
  let all = MADE.get(g); if (all) return all; MADE.set(g, (all = [])); const ix = g.index.array, p = g.attributes.position;
  for (let from = 0; from < ix.length; from += PIECE) {
    const n = Math.min(PIECE, ix.length - from), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = from; i < from + n; i++) for (let k = 0; k < 3; k++) { const v = p.getComponent(ix[i], k); if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; }
    all.push({ from, n, ball: new Sphere(new Vector3(...lo.map((v, k) => (v + hi[k]) / 2)), Math.hypot(...lo.map((v, k) => hi[k] - v)) / 2) });
  }
  return all;
}
/** The nearest thing of the list on this line, as Raycaster.intersectObjects(list, false)[0] gives it. */
export function first(ray, list) {
  const hits = [];
  for (const o of list) {
    const g = o.geometry, all = g.index?.count || 0; if (o.isInstancedMesh || o.isSkinnedMesh || all < 3000) { o.raycast(ray, hits); continue; }
    const { start, count } = g.drawRange, end = Math.min(all, start + count); LINE.copy(ray.ray).applyMatrix4(BACK.copy(o.matrixWorld).invert());
    for (const p of pieces(g)) { const from = Math.max(start, p.from), to = Math.min(end, p.from + p.n); if (from >= to || !LINE.intersectsSphere(p.ball)) continue; g.setDrawRange(from, to - from); o.raycast(ray, hits); }
    g.setDrawRange(start, count);
  }
  return hits.reduce((a, b) => (a && a.distance <= b.distance ? a : b), null);
}
export class Answer {
  constructor(app) { this.app = app; this.now = new Map(); this.ray = new Raycaster(); this.tick = (dt) => this.step(dt); app.stage.steps.add(this.tick); }
  /** What of the place is under this point of the screen: { point, object, what, color, box… } or null for the open sky. only: (mesh) → whether it counts, all others are looked through. */
  under(x, y, only) {
    const { stage } = this.app, root = stage.place?.group; if (!root) return null;
    this.ray.setFromCamera(new Vector2((x / stage.wide) * 2 - 1, 1 - (y / stage.high) * 2), stage.camera);
    const list = []; root.traverseVisible((o) => { if (o.isMesh && o.geometry?.attributes.look && !o.material.transparent && !o.userData.deaf && (!only || only(o))) list.push(o); });
    // The land is drawn round, but stands flat: the finger's line is lifted by as much as the land sinks there (stage.drop).
    let hit = null; const up = this.ray.ray.origin, y0 = up.y; for (let k = 0, by = 0; k < 4; k++) { hit = first(this.ray, list); if (!hit) break; const d = stage.drop(hit.point); if (Math.abs(d - by) < 0.03) break; by = d; up.y = y0 + d; }
    if (!hit) return null;
    const g = hit.object.geometry, at = hit.face.a, look = g.attributes.look, col = g.attributes.color, y_ = look.getY(at), what = Math.floor(y_ * 0.5 + 0.01);
    return { point: hit.point, object: hit.object, id: hit.instanceId, at, what, metal: y_ - 2 * what > 0.5, color: new Color(col.getX(at), col.getY(at), col.getZ(at)) };
  }
  /** He touched here and no game took it. bits: what flies. */
  tap(p) {
    const { stage, sound, bits: fly } = this.app, hit = this.under(p.x, p.y);
    if (!hit && this.sunny(p)) return null;
    if (!hit) { fly?.spark(p.across(stage.camera.position.clone().add(stage.camera.getWorldDirection(V).multiplyScalar(14))), 8, { size: 0.07 }); sound.play("chime", { gain: 0.25, rate: 1.1 + Math.random() * 0.3 }); return null; }
    const [name, gain] = SOUND[hit.metal && !hit.what ? "metal" : hit.what]; sound.play(name, { gain, rate: 0.92 + Math.random() * 0.18 });
    const thing = this.thing(hit), wide = thing && Math.max(thing.box.max.x - thing.box.min.x, thing.box.max.z - thing.box.min.z);
    if (hit.what === SURFACE.water || hit.what === SURFACE.leaf || !thing || wide > BIG) poke(hit.point);
    if (thing && wide <= BIG) this.kick(thing);
    else if (hit.what !== SURFACE.water) fly?.puff(hit.point.clone(), 5, { size: 0.16, wide: 0.9, color: hit.color.clone().lerp(WHITE, 0.35) });
    this.call(thing?.name || ((!thing || wide > BIG) && floor(hit)));
    return thing;
  }
  /** The sun or the moon of the place (stage.show({ sky })): it laughs. */
  sunny(p) { const { stage, sound } = this.app, sky = stage.place?.sky, orb = sky?.sun; if (!orb) return false; orb.getWorldPosition(V).project(stage.camera); if (V.z > 1 || Math.hypot(((V.x + 1) / 2) * stage.wide - p.x, ((1 - V.y) / 2) * stage.high - p.y) > sky.reach + 10) return false; sky.laugh(); sound.play("giggle", { gain: 0.7 }); this.call(sky.day.night ? "Moon" : "Sun"); return true; }
  /** Its name. It never cuts off what the game is just telling him, and is not said again at every tap. */
  call(name) { const { sound, stage } = this.app; if (!name || sound.talking || (name === this.said && stage.time - this.when < 3)) return; this.said = name; this.when = stage.time; sound.say(name); }
  /** The thing this point belongs to: pieces of a merged mesh, one of many, or a mesh by itself. */
  thing({ object: o, id, at, what }) {
    const g = o.geometry;
    if (id !== undefined && o.isInstancedMesh) { g.boundingBox || g.computeBoundingBox(); return { key: o.uuid + id, o, id, what, box: g.boundingBox, ...called(o) }; }
    const one = g.things?.find((t) => at >= t.from && at < t.to);
    if (one) { if (!one.box) one.box = around(g, one.from, one.to); return { key: g.uuid + one.from, o, ...one, name: one.name || called(o).name, what }; }
    const mine = called(o); if (g.things && !mine.name) return null; // Part of the ground. A thing with a name keeps it, also where only some of its pieces have their own.
    g.boundingBox || g.computeBoundingBox(); return { key: o.uuid, o, what, box: g.boundingBox, ...mine };
  }
  kick(t, force = 1) {
    let n = this.now.get(t.key);
    if (!n) {
      const { min, max } = t.box, high = max.y - min.y, wide = Math.max(max.x - min.x, max.z - min.z);
      n = { ...t, how: t.how || (high > wide * 1.15 ? "sway" : "hop"), k: new Spring(0, high > 2.5 ? 1.7 : 2.6, 0.13), mid: new Vector3((min.x + max.x) / 2, 0, (min.z + max.z) / 2), side: Math.random() < 0.5 ? -1 : 1 };
      n.mid.y = n.how === "swing" ? max.y : n.how === "press" ? (min.y + max.y) / 2 : min.y;
      if (t.from !== undefined) { const a = t.o.geometry.attributes; n.first = { p: a.position.array.slice(t.from * 3, t.to * 3), n: a.normal.array.slice(t.from * 3, t.to * 3) }; }
      else if (t.id !== undefined) n.first = new Matrix4().fromArray(t.o.instanceMatrix.array, t.id * 16);
      else { const o = t.o; n.was = o.onBeforeRender; n.after = o.onAfterRender; o.onBeforeRender = (...a) => { n.was.apply(o, a); (n.true ||= new Matrix4()).copy(o.matrixWorld); o.matrixWorld.multiply(n.m || T.identity()); }; o.onAfterRender = (...a) => { o.matrixWorld.copy(n.true); n.after.apply(o, a); }; }
      this.now.set(t.key, n);
    }
    n.k.kick(force * 4.6 * n.side);
    return n;
  }
  step(dt) {
    if (!this.now.size) return;
    for (const [key, n] of this.now) {
      let k = n.k.step(dt); const done = Math.abs(n.k.x) < 0.004 && Math.abs(n.k.v) < 0.04; if (done) k = 0;
      Q.identity(); W.set(0, 0, 0); V.copy(ONE);
      if (n.how === "hop") { W.y = Math.abs(k) * 0.55; V.set(1 - k * 0.12, 1 + k * 0.2, 1 - k * 0.12); } else if (n.how === "press") V.setScalar(1 - Math.abs(k) * 0.22); else Q.setFromAxisAngle(AXIS.set(0.35, 0, 1).normalize(), k * (n.how === "swing" ? 0.42 : 0.2));
      M.compose(W, Q, V); T.makeTranslation(n.mid.x, n.mid.y, n.mid.z).multiply(M).multiply(M.makeTranslation(-n.mid.x, -n.mid.y, -n.mid.z)); M.copy(T);
      if (n.from !== undefined) {
        const a = n.o.geometry.attributes, pos = a.position.array, nor = a.normal.array, { p, n: q } = n.first;
        for (let i = 0, o = n.from * 3; i < p.length; i += 3, o += 3) { V.set(p[i], p[i + 1], p[i + 2]).applyMatrix4(M); pos[o] = V.x; pos[o + 1] = V.y; pos[o + 2] = V.z; V.set(q[i], q[i + 1], q[i + 2]).applyQuaternion(Q); nor[o] = V.x; nor[o + 1] = V.y; nor[o + 2] = V.z; }
        for (const x of [a.position, a.normal]) { x.addUpdateRange(n.from * 3, (n.to - n.from) * 3); x.needsUpdate = true; }
      } else if (n.id !== undefined) { n.o.setMatrixAt(n.id, T.multiplyMatrices(n.first, M)); n.o.instanceMatrix.needsUpdate = true; }
      else (n.m ||= new Matrix4()).copy(M);
      if (done) { if (n.was) { n.o.onBeforeRender = n.was; n.o.onAfterRender = n.after; } this.now.delete(key); }
    }
  }
  /** He goes away in the middle of it: everything stands as it was made. */
  clear() { for (const n of this.now.values()) if (n.was) { n.o.onBeforeRender = n.was; n.o.onAfterRender = n.after; } else if (n.from !== undefined) { const a = n.o.geometry.attributes; a.position.array.set(n.first.p, n.from * 3); a.normal.array.set(n.first.n, n.from * 3); } this.now.clear(); air.uPoke.value.w = 9; }
}
const WHITE = new Color(1, 1, 1);
const called = (o) => { let name = o.userData.name || o.geometry.userData.name; for (let p = o.parent; p && !name; p = p.parent) name = p.userData.name; return { name, how: o.userData.how || o.geometry.userData.how }; };
/** What the ground is called there. */
const floor = (hit) => (hit.what === SURFACE.water ? "Water" : Math.min(hit.color.r, hit.color.g, hit.color.b) > 0.6 ? (hit.what === SURFACE.leaf || hit.what === SURFACE.sand ? "Snow" : null) : { [SURFACE.leaf]: "Grass", [SURFACE.sand]: "Sand" }[hit.what]);
const around = (g, from, to) => { const p = g.attributes.position.array, min = new Vector3(1e9, 1e9, 1e9), max = new Vector3(-1e9, -1e9, -1e9); for (let i = from * 3; i < to * 3; i += 3) { V.set(p[i], p[i + 1], p[i + 2]); min.min(V); max.max(V); } return { min, max }; };
