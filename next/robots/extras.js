/* What he has won for a robot, on that robot, wherever it is: golden stars, the siren, paint, the jet pack, rocket hands and the star stickers.
   Each robot's file says what can be won for it (gifts), its own two colours (coat) and where things sit on it (wear: { hat, siren, spots }); what is not said there is as on Gus.
   const x = extras(app, robot);   x.wear()              puts on whatever keep.own(robot.spec.id) says, at once and quietly
   x.where(i)   where star i belongs, in the world        x.stars()   as many as he has: three on his chest, then stickers
   await x.siren()   x.paint(n)   await x.flight(body, bits)   await x.fist(body, bits, "L")   x.put(hat)   x.off()   x.close()     The hat is only borrowed: it goes back into the box when the job is over.
   own: { stars: [jobs], more: how many stars after those, gifts: ["siren", "paint", "jet", "fist", "gold"], coat: which paint } */
import { AdditiveBlending, BufferAttribute, Color, CylinderGeometry, DoubleSide, Group, Mesh, Quaternion, Vector3 } from "../engine/three.js";
import { Part, ball, can, lathe, plate, star, taper, box } from "../engine/shape.js";
import { Spring, clamp, ease, mix } from "../engine/move.js";
import { ACTS } from "../engine/body.js";
import { chest } from "../engine/goal.js";
import { PAINT } from "./gus.js";
import { unlit } from "../engine/paint.js";

export const GIFTS = ["siren", "paint", "jet", "fist", "gold"];
// Body, darker body, and whether it is metal. The last one is gold: only for who has won it.
export const COATS = [[PAINT.orange.c, PAINT.deep.c], ["#1e74e6", "#1557b5"], ["#25a84a", "#178036"], ["#df2540", "#b01730"], ["#8b4fe6", "#6a35bd"], ["#ff62a4", "#dd4284"], ["#ffc526", "#f0a314", true]];
// Where a star sticks: the part, the point and the way it looks, as he stands there as a truck, and how big: as big as there is room. Left and right in turn.
export const SPOTS = [
  ["head", [0, 2.196, 1.175], [0, 0.31, 0.95], 1.15],
  ...[["shoulder", [0.297, 1.806, -0.772], [0, 0.06, -1]], ["knee", [0.32, 0.142, -1.1], [0, -1, 0]], ["body", [0.99, 1.12, 0.75], [1, 0, 0], 1.75], ["elbow", [0.923, 1.42, -0.37], [1, 0, 0], 1.25], ["hip", [0.32, 0.407, -0.347], [0, -1, 0]], ["body", [0.72, 2.103, 0.95], [0, 1, 0], 1.45]].flatMap(([n, [x, y, z], [a, b, c], k]) => [1, -1].map((s) => [n === "body" ? n : n + (s > 0 ? "L" : "R"), [x * s, y, z], [a * s, b, c], k])),
];
const BLUE = { c: "#1c4fd6", r: 0.12 }, LIGHT = { c: "#6fc0ff", r: 0.2, g: 1 }, STEEL = PAINT.steel, WHITE = { c: "#ffffff", r: 0.5 }, GOLD = { c: "#ffc21a", r: 0.3, g: 0.12 }, GLOW = unlit({ transparent: true, blending: AdditiveBlending, depthWrite: false, side: DoubleSide, forceSinglePass: true }), FIRE = { c: "#ffab2e", r: 0.5, g: 1 }, HEART = { c: "#fff3c4", r: 0.5, g: 1 };

export function extras(app, robot) {
  const { stage, sound, keep, film } = app, S = stage.paint.solid, on = {}, solid = (part, node, from) => { const m = new Mesh(part.build(from ? robot.spec.nodes[node].from : undefined), S); m.castShadow = true; robot.nodes[node].add(m); return m; };
  const { id, wear: W0 = {} } = robot.spec, SPOT = W0.spots || SPOTS, colours = COATS.map((c, i) => (i ? c : robot.spec.coat || c)), LAMPS = W0.siren || [1, -1].map((s) => ({ node: "body", at: [s * 0.72, 2.16, 0.5] }));
  let own = keep.own(id), stuck = [], coat = 0, jets = null, singing = null, hat = null;

  // ---------- the siren: two blue lamps on the roof of the cab, to be seen as truck and as robot, with a beam each that goes round ----------
  // Bright at the lamp, nothing left at its far end.
  const ray = () => { const g = new CylinderGeometry(0.08, 1.05, 4.6, 20, 1, true).translate(0, -2.3, 0).rotateX(-Math.PI / 2), p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.set([0.09, 0.3, 0.95].map((v) => v * 0.75 * (1 - Math.min(1, Math.abs(p.getZ(i)) / 4.6))), i * 3); g.setAttribute("color", new BufferAttribute(c, 3)); return g; };
  const lamps = () => { on.lamps ||= LAMPS.map(({ node, at }) => { const lamp = solid(new Part().add(can(0.21, 0.07, 0.02, 24), STEEL, at).add(lathe([[0.18, 0], [0.18, 0.19, 0.09], [0, 0.32]], 24), BLUE, [at[0], at[1] + 0.03, at[2]]), node, true), light = solid(new Part().add(ball(0.27, 16), LIGHT, [at[0], at[1] + 0.17, at[2]]), node, true), from = robot.spec.nodes[node].from, beam = new Mesh(ray(), GLOW); beam.position.set(at[0] - from[0], at[1] + 0.17 - from[1], at[2] - from[2]); beam.visible = false; beam.renderOrder = 5; robot.nodes[node].add(beam); lamp.beam = beam; light.visible = light.castShadow = false; lamp.light = light; return lamp; }); return on.lamps; };
  async function siren(seconds = 3) {
    const mine = (singing = {}), l = lamps(); sound.play("siren", { gain: 0.6 }); // One after the other, twice a second: never quicker, for the sake of his eyes.
    await film.play(seconds, (t) => { if (singing !== mine) return; const k = Math.floor(t * seconds * 4) % 2; l.forEach((x, i) => { x.light.visible = i === k; x.beam.visible = t < 1; x.beam.rotation.y = (i ? 1 : -1) * t * seconds * 6 + i * Math.PI; }); }, (t) => t);
    if (singing === mine) for (const x of l) x.light.visible = x.beam.visible = false;
  }

  // ---------- paint: every orange point of him gets the new colour ----------
  const C = new Color(), near = (a, i, c) => Math.abs(a[i] - c.r) + Math.abs(a[i + 1] - c.g) + Math.abs(a[i + 2] - c.b) < 0.004, base = colours[0].map((c) => new Color(c));
  const meshes = () => Object.values(robot.nodes).map((o) => o.body).filter(Boolean);
  const found = new Map(); // Which points are orange, of every shape; found once, before the first coat.
  function coatOne(m, n) {
    const col = m.geometry.attributes.color, l = m.geometry.attributes.look, a = col.array; if (!found.has(col)) found.set(col, { now: 0, map: base.map((c) => { const list = []; for (let i = 0; i < a.length; i += 3) if (near(a, i, c)) list.push(i); return list; }) });
    const f = found.get(col), map = f.map; if (f.now === n) return false; f.now = n;
    map.forEach((list, k) => { C.set(colours[n][k]); for (const i of list) { a[i] = C.r; a[i + 1] = C.g; a[i + 2] = C.b; } });
    if (l && (COATS[n][2] || f.metal)) { f.metal = COATS[n][2]; map.forEach((list, k) => { for (const i of list) { const j = (i / 3) * 4; l.array[j] = f.metal ? 0.22 : (k ? PAINT.deep : PAINT.orange).r; l.array[j + 1] = f.metal ? 0.6 : 0; l.array[j + 2] = f.metal ? 0.16 : 0; } }); l.needsUpdate = true; }
    col.needsUpdate = true; return map[0].length + map[1].length > 0;
  }
  /** Piece by piece, from his feet to his head. */
  async function paint(n, { slow = true, bits } = {}) {
    coat = n; keep.put(id, "coat", n); const list = meshes(), y = (m) => m.getWorldPosition(new Vector3()).y; if (slow) list.sort((a, b) => y(a) - y(b));
    for (const m of list) if (coatOne(m, n) && slow) { if (coat !== n) return; const at = m.getWorldPosition(new Vector3()); bits?.spark(at, 3, { color: COATS[n][0], fast: 2.4 }); await film.wait(0.045); }
  }

  // ---------- the jet pack: two rockets and two wings, folded behind him until he stands ----------
  const flame = () => new Mesh(new Part().add(lathe([[0, -1], [0.13, -0.35, 0.1], [0.12, 0]].reverse(), 16), FIRE).add(lathe([[0, -0.6], [0.07, -0.25, 0.05], [0.07, 0]].reverse(), 12), HEART, [0, 0, 0.02]).build([0, 0, 0], 0), S);
  function pack() {
    if (jets) return jets;
    const side = (s, list) => (s > 0 ? list : list.map(([x, y, r]) => [-x, y, r]).reverse()), g = new Group(), from = robot.spec.nodes.body.from, wing = (s) => new Part().add(plate(side(s, [[0, -0.42, 0.05], [1.5, -0.62, 0.08], [2.25, -0.5, 0.1], [2.1, -0.18, 0.1], [0.5, 0.42, 0.12], [0, 0.42, 0.05]]), 0.1, 0.035), PAINT.cream).add(plate(side(s, [[1.72, -0.6, 0.06], [2.14, -0.49, 0.07], [2.02, -0.2, 0.07], [1.62, -0.05, 0.04]]), 0.125, 0.035), PAINT.red).add(plate(side(s, [[0.35, -0.4, 0.03], [1.5, -0.52, 0.03], [1.5, -0.42, 0.03], [0.35, -0.28, 0.03]]), 0.12, 0.02), PAINT.navy).add(plate(star(0.2, 0.09, 0.02), 0.13, 0.02), PAINT.red, [s * 0.95, -0.02, 0]);
    const tubes = new Part(); for (const s of [-1, 1]) tubes.add(lathe([[0, 0], [0.13, 0, 0.02], [0.19, 0.12, 0.05], [0.19, 1.15, 0.06], [0.12, 1.42, 0.1], [0, 1.6, 0.05]], 26), PAINT.cream, [s * 0.42, 0.95, -0.2]).add(lathe([[0.192, 1.12], [0.2, 1.14], [0.125, 1.43, 0.1], [0, 1.62, 0.05]], 26), PAINT.red, [s * 0.42, 0.95, -0.2]).add(lathe([[0.1, 0], [0.12, 0, 0.02], [0.17, -0.2, 0.02], [0.14, -0.2], [0.09, -0.02]], 24), PAINT.iron, [s * 0.42, 0.97, -0.2]).add(can(0.2, 0.09, 0.02, 26), PAINT.navy, [s * 0.42, 1.35, -0.2]);
    tubes.add(box(0.8, 0.5, 0.16, 0.05), PAINT.navy, [0, 1.5, -0.04]);
    const m = new Mesh(tubes.build(from), S); m.castShadow = true; g.add(m);
    const wings = [1, -1].map((s) => { const w = new Mesh(wing(s).build(), S); w.castShadow = true; w.position.set(s * 0.55, 1.62 - from[1], -0.24 - from[2]); g.add(w); return w; });
    const flames = [1, -1].map((s) => { const f = flame(); f.position.set(s * 0.42, 0.77 - from[1], -0.2 - from[2]); f.visible = false; g.add(f); return f; });
    robot.nodes.body.add(g); return (jets = { g, wings, flames, power: 0, out: new Spring(0, 1.8, 0.45), spread: new Spring(1, 1.6, 0.5) });
  }
  ACTS.fly = async (go, b) => {
    const mine = b.run, r = b.r, j = pack(), bits = b.bits, FLY = { armL: [-14, 58, 0, 6], armR: [-14, 58, 0, 6], legL: [-18, 6, 24], legR: [-26, 6, 38], head: [0, -22], lean: [20, 0] }, puff = () => { const p = j.flames[Math.random() < 0.5 ? 0 : 1].getWorldPosition(new Vector3()); p.y = Math.max(0.1, p.y - 0.7); bits?.puff(p, 2, { color: "#ffffff", size: 0.3, wide: 0.5, up: -0.6 }); };
    const roar = sound.loop("jet", { gain: 0 });
    try {
      b.pose({ squat: 0.75, lean: [8, 0], armL: [-30, 20, 0, 30], armR: [-30, 20, 0, 30], head: [0, 12] });
      await film.play(0.75, (t) => { j.power = t * 0.7; roar.set({ gain: 0.3 * t, rate: 0.8 + t * 0.2 }); if (Math.random() < 0.4) puff(); }, (t) => t);
      await go(0.01, FLY, { stiff: 0.9 }); const turn = r.whirl;
      await film.play(4.6, (t) => {
        if (b.run !== mine) return;
        const up = ease.inOut(clamp(t * 4.2)), down = ease.inOut(clamp((t - 0.8) / 0.2)), a = clamp((t - 0.14) / 0.68) * Math.PI * 2, wide = Math.sin(clamp((t - 0.1) / 0.76) * Math.PI);
        b.aloft = Math.max(0.05, (up - down) * 2.1 + wide * Math.sin(a * 2) * 0.25); r.shove.x = Math.sin(a) * clamp(stage.wide / stage.high, 0.5, 1.35) * wide; r.shove.z = (Math.cos(a) - 1) * 0.55 * wide; r.whirl = turn + ease.inOut(clamp((t - 0.12) / 0.7)) * Math.PI * 2;
        b.lean[1].to = -0.32 * wide * Math.cos(a); j.power = down > 0.9 ? 0.5 : 1; roar.set({ gain: 0.34, rate: 1 + 0.12 * Math.sin(a) }); if (Math.random() < 0.5) puff();
        if (t > 0.8) b.lean[0].to = -0.05;
      }, (t) => t);
      if (b.run === mine) b.pose({ squat: 0.4, armL: [10, 40, 0, 20], armR: [10, 40, 0, 20], legL: [6, 6, 10], legR: [6, 6, 10] });
    } finally { roar.stop(); j.power = 0; if (b.run === mine) { b.aloft = null; r.whirl = r.shove.x = r.shove.z = 0; } }
    await go(0.45, { squat: 0.3 });
  };

  // ---------- rocket hands: a hand shoots out of the arm, flies once round him and locks in again ----------
  ACTS.fist = async (go, b, L = "L") => {
    const r = b.r, o = r.nodes["hand" + L], arm = o.parent, s = L === "L" ? 1 : -1, bits = b.bits, W = new Vector3(), D = new Vector3(), last = new Vector3(), q = new Quaternion(), Q = new Quaternion(), none = new Quaternion(), UP = new Vector3(0, 1, 0);
    await go(0.55, { squat: 0.3, lean: [5, 0], ["arm" + L]: [84, 8, 0, 6], ["arm" + (s > 0 ? "R" : "L")]: [-24, 34, -50, 82], legL: [0, 10], legR: [0, 10], head: [s * 6, 2] }, { stiff: 1.3 });
    const seat = o.position.clone().sub((o.shift ||= new Vector3())), fire = flame(), roar = sound.loop("jet", { gain: 0.26, rate: 1.3 }), mine = b.run; o.add(fire); b.wide = 0.45;
    sound.play("whoosh"); stage.jolt(0.5); b.squat.kick(2.4); b.lean[0].kick(-1.6); b.look(() => o.getWorldPosition(W)); last.copy(o.getWorldPosition(W));
    try {
      await film.play(2.3, (t) => {
        if (b.run !== mine) return;
        // Round his own middle, from where the hand sits and back to it: a little higher on the way.
        const c = r.group.worldToLocal(arm.localToWorld(W.copy(seat))), far = Math.hypot(c.x, c.z), a = Math.atan2(c.x, c.z) + s * Math.PI * 2 * ease.inOut(t), k = Math.sin(Math.PI * t), R = mix(far, 2.15, Math.sqrt(Math.max(0, k)));
        r.group.localToWorld(W.set(Math.sin(a) * R, c.y + 1.15 * k + 0.22 * Math.sin(t * Math.PI * 4) * k, Math.cos(a) * R)); D.copy(W).sub(last); last.copy(W); o.shift.copy(arm.worldToLocal(W)).sub(seat);
        if (D.lengthSq() > 1e-6) { arm.getWorldQuaternion(q).invert(); Q.setFromUnitVectors(UP, D.normalize()); o.pose.copy(none).slerp(q.multiply(Q), clamp(Math.min(t, 1 - t) * 9)); }
        o.scale.setScalar(1 + 0.9 * Math.min(1, k * 1.6)); fire.scale.set(1.7, 1.1 + Math.random() * 0.6, 1.7); roar.set({ rate: 1.25 + 0.2 * k }); if (bits && Math.random() < 0.35) bits.puff(o.localToWorld(new Vector3(0, -0.6, 0)), 1, { color: "#ffffff", size: 0.24, wide: 0.2, up: 0.2 });
      }, (t) => t);
    } finally { roar.stop(); fire.removeFromParent(); fire.geometry.dispose(); o.shift.set(0, 0, 0); o.scale.setScalar(1); o.pose.identity(); b.wide = 0; b.look(null); }
    sound.play("lock"); stage.jolt(0.6); b.squat.kick(1.8); await go(0.25, { ["arm" + L]: [70, 10, 0, 20], squat: 0.2 }); await go(0.5, { ["arm" + L]: [30, 92, 90, 100], squat: 0.1, head: [s * 20, -4], grip: [0, 0] });
  };

  // ---------- the stars after the third: stickers all over him ----------
  const sticker = new Part().add(plate(star(0.185, 0.115, 0.05), 0.014, 0.005, { back: false }), WHITE).add(plate(star(0.142, 0.08, 0.03), 0.014, 0.005, { back: false }), GOLD, [0, 0, 0.012]);
  const local = (node, at) => { const from = robot.spec.nodes[node].from; return new Vector3(at[0] - from[0], at[1] - from[1], at[2] - from[2]); };
  function stickAt(i) { const [node, at, out, k = 1] = SPOT[i], m = new Mesh(sticker.build(), S); m.scale.setScalar(k); m.position.copy(local(node, at)); m.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), new Vector3(...out).normalize()); robot.nodes[node].add(m); return m; }
  /** As many as he has. */
  function stars() { const n = keep.stars(id); chest(robot, Math.min(3, n), S); while (stuck.length < Math.min(n - 3, SPOT.length)) stuck.push(stickAt(stuck.length)); }
  /** Where star i belongs, counted from 0. When he is full of stars: his chest. */
  function where(i) { const [node, at] = i < 3 ? [robot.spec.stars.node, robot.spec.stars.at[i]] : SPOT[i - 3] || [robot.spec.stars.node, robot.spec.stars.at[1]]; return robot.nodes[node].localToWorld(local(node, at)); }

  // ---------- a hat, for as long as the job lasts ----------
  const HAT = W0.hat ? local("head", W0.hat) : new Vector3(0, 1.02, 0);
  function put(g) { hat = g; robot.nodes.head.add(g); g.position.copy(HAT); g.rotation.set(0, 0, 0); g.scale.setScalar(1.15); }
  function off() { const g = hat; hat = null; return g; }

  const step = (dt) => {
    if (!jets) return; const j = jets; j.out.to = robot.whole > 0.97 ? 1 : 0; j.spread.to = j.power > 0.8 ? 0.08 : 1; const k = clamp(j.out.step(dt), 0, 1.25); j.g.visible = k > 0.02; j.g.scale.set(1, 1, Math.max(0.02, Math.min(1, k * 2.5))); // At rest his wings stand up behind his shoulders.
    const open = j.spread.step(dt); j.wings.forEach((w, i) => { const s = i ? -1 : 1; w.rotation.z = s * mix(1.35, open, k); w.rotation.y = s * 0.2; });
    for (const f of j.flames) { f.visible = j.power > 0.03; f.scale.set(0.9 + Math.random() * 0.3, j.power * (0.85 + Math.random() * 0.5), 0.9 + Math.random() * 0.3); }
  };
  stage.steps.add(step);
  return {
    get own() { return own; }, /** Where his hat sits, in the world. */ crown: () => robot.nodes.head.localToWorld(HAT.clone()), lamps, siren, /** Where lamp i sits, in the world. */ lamp: (i) => robot.nodes[LAMPS[i].node].localToWorld(local(LAMPS[i].node, LAMPS[i].at)).add(new Vector3(0, 0.17, 0)), paint, pack, stars, where, put, off, get coat() { return coat; }, get hat() { return hat; },
    flight: (body, bits) => { body.bits = bits; return body.act("fly"); }, fist: (body, bits, L = "L") => { body.bits = bits; return body.act("fist", L); },
    wear() { stage.steps.add(step); own = keep.own(id); stars(); if (own.gifts.includes("siren")) lamps(); if (own.gifts.includes("jet")) pack(); if (own.coat) paint(own.coat, { slow: false }); },
    close() { stage.steps.delete(step); singing = null; },
  };
}
