/* What the four places outside share (games/drive.js): the kit's land stood up, its sky and clouds, many small shapes that move, sand and snow that fly,
   birds in the air, and what gives way when the truck runs into it. A place says only what is its own.
     const k = outside(stage, shapes, { high, day })      shapes: what the place's land() made
     k.place (finish it with Object.assign) k.moving k.toys k.put k.many k.set k.spray k.here k.flock k.wake k.kick k.sing k.near k.between k.random
     own: names the place gives toys of its own. */
import { BufferAttribute, BufferGeometry, Color, Euler, Group, Matrix4, Mesh, Quaternion, Vector3 } from "../engine/three.js";
import { clamp } from "../engine/move.js";
import { Part, ball, tube } from "../engine/shape.js";
import { C } from "../engine/colors.js";
import { Many } from "../engine/many.js";
import { stand } from "../engine/scenery.js";
import { Sky } from "../engine/sky.js";
import { cloud } from "../engine/life.js";

const M = new Matrix4(), Q = new Quaternion(), E = new Euler(), S = new Vector3(), V = new Vector3(), TINT = new Color();
// What is heard when the truck runs into a thing; wood where nothing is said here.
const BUMP = { Rock: "knock", Palm: "rustle", Tree: "rustle", Grass: "rustle", Plant: "rustle", Flower: "rustle", Bush: "rustle", Shell: "shell", Star: "pop", Snow: "puff", Snowman: "squeak", Lamp: "ding", Umbrella: "flap", Rug: "flap", Mushroom: "boing", Egg: "knock" };

/** A sheet of points in rows and columns, coloured point by point, for what moves or lies flat: at(i, j) → [x, y, z], paint(colour, p, i, j) → how rough, or [rough, glow]. */
export function painted(cols, rows, at, paint, flip = false) {
  const n = (cols + 1) * (rows + 1), pos = new Float32Array(n * 3), col = new Float32Array(n * 3), look = new Float32Array(n * 4), idx = [], c = new Color();
  for (let j = 0, k = 0; j <= rows; j++) for (let i = 0; i <= cols; i++, k++) { const p = at(i, j), [rough, glow = 0] = [paint(c, p, i, j)].flat(); pos.set(p, k * 3); c.toArray(col, k * 3); look.set([rough, 0, glow, 1], k * 4); }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const a = j * (cols + 1) + i, b = a + 1, d = a + cols + 1, e = d + 1; idx.push(...(flip ? [a, b, d, b, e, d] : [a, d, b, b, d, e])); }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(pos, 3)); g.setAttribute("color", new BufferAttribute(col, 3)); g.setAttribute("look", new BufferAttribute(look, 4)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}
/** A round stick from one point to another. */
export const stick = (part, a, b, r, paint, sides = 12) => part.add(tube([a, b], r, r, { sides, smooth: 1 }), paint);
/** Every part of a creature of life.js in one piece, as it stands. */
export const still = (kind, how, name = kind.name) => { const p = new Part(name); for (const node of Object.values(kind.spec(how).nodes)) if (node.part) p.join(node.part); return p; };

export function outside(stage, shapes, { high = () => 0, day, from = -17, to = -2, sun = [0.12, 0.17], clouds = 3, pull = 11, seed = 11, own = [] }) {
  const group = new Group(), solid = stage.paint.solid, moving = [], toys = [];
  let n = seed; const random = () => (n = (n * 16807) % 2147483647) / 2147483647, between = (a, b) => a + (b - a) * random();
  const place = { group, toys, clear: false, gravity: 1, round: { at: [0, -1], flat: 10, r: 40 }, step(dt, time) { for (const f of moving) f(dt, time); } };
  const sing = (name, how) => place.sing?.(name, how), near = (x, z) => (place.he ? Math.hypot(place.he.x - x, place.he.z - z) : 99);
  const named = (m, name, deaf) => { if (name) m.userData.name = name; if (deaf) m.userData.deaf = true; return m; };
  const put = (geometry, { cast = true, to = group, name, deaf, paint = solid } = {}) => { const m = new Mesh(geometry, paint); m.castShadow = cast; m.receiveShadow = true; to.add(m); return named(m, name, deaf); };
  const many = (geometry, count, { cast = true, name, deaf, paint = solid } = {}) => { const m = new Many(geometry, paint, count); m.castShadow = cast; m.receiveShadow = !deaf; m.frustumCulled = false; group.add(m); return named(m, name, deaf); };
  const set = (mesh, i, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => { mesh.setMatrixAt(i, M.compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, "YXZ")), S.set(sx, sy, sz))); mesh.instanceMatrix.needsUpdate = true; };
  stand(stage, shapes, group);

  if (stage.camera && day) { // Without a day the place hangs its own sky.
    place.sky = new Sky(stage, group, day, { from, to, sun });
    let was = stage.wide / stage.high; moving.push(() => { if (was !== stage.wide / stage.high) { was = stage.wide / stage.high; place.sky.place(); } });
  }
  if (clouds) { // All of them one shape, drifting.
    const m = many(cloud({ seed: 3, wide: 3.4 }).build([0, 0, 0], 0.4), clouds, { cast: false, name: "Cloud" }); m.receiveShadow = false;
    moving.push((dt, time) => { for (let i = 0; i < clouds; i++) set(m, i, ((i * (36 / clouds) + 5 + time * (0.12 + i * 0.03)) % 36) - 18, 4.6 + ((i * 0.618) % 1) * 1.8, -21 - (i % 2) * 3, 0, 0, 0, 0.8 + (i % 3) * 0.2); });
  }

  // ---------- what flies up and settles: sand, snow, drops, dust ----------
  const GRAINS = 72, grains = many(new Part().add(ball(1, 8), C.white).build([0, 0, 0], 0), GRAINS, { cast: false, deaf: true }), flying = [...Array(GRAINS)].map(() => ({ p: new Vector3(), v: new Vector3(), size: 0, life: 0 }));
  grains.visible = false;
  let next = 0, up = 0; for (let i = 0; i < GRAINS; i++) set(grains, i, 0, -9, 0, 0, 0, 0, 0.001);
  /** dir: which way most of it goes, or null. */
  function spray(x, y, z, count, size, speed, dir, colour = "#edc47e") {
    for (let i = 0; i < count; i++) {
      const k = (next = (next + 1) % GRAINS), g = flying[k], a = random() * Math.PI * 2;
      grains.setColorAt(k, TINT.set(colour)); grains.instanceColor.needsUpdate = true;
      g.p.set(x + Math.cos(a) * 0.2, y + between(-0.15, 0.3), z + Math.sin(a) * 0.2);
      g.v.set(Math.cos(a) * speed * between(0.3, 1), between(0.6, 2.4) * Math.min(1.4, 0.4 + speed * 0.6), Math.sin(a) * speed * between(0.3, 1)); if (dir) g.v.addScaledVector(dir, speed * 0.8);
      g.size = size * between(0.5, 1.4); g.life = between(1.4, 3.4) * (pull < 5 ? 1.8 : 1); up = Math.max(up, g.life); grains.visible = true;
    }
  }
  moving.push((dt) => { grains.visible = (up -= dt) > 0; }, (dt) => flying.forEach((g, i) => {
    if (g.life <= 0) return;
    g.life -= dt; const low = high(g.p.x, g.p.z) + g.size * 0.35;
    g.v.y -= pull * dt; if (pull < 5) g.v.multiplyScalar(Math.exp(-dt * 0.5)); g.p.addScaledVector(g.v, dt);
    if (g.p.y < low) { g.p.y = low; g.v.set(0, 0, 0); }
    const s = g.life <= 0 ? 0.001 : g.size * Math.min(1, g.life);
    set(grains, i, g.p.x, g.p.y, g.p.z, i, i * 2, 0, s * 0.85, s * 0.65, s * 0.75); // Small round clods.
  }));
  /** The ground gives way under his wheels: as he drives, it flies up behind them. */
  const wake = (colour, size = 0.09, speed = 0.9) => {
    const was = new Vector3(1e9, 0, 0); let due = 0;
    moving.push((dt) => {
      const he = place.he; if (!he) return; const dx = he.x - was.x, dz = he.z - was.z, d = Math.hypot(dx, dz); was.copy(he);
      if (!(d > 1.6 * dt && d < 0.5) || he.y > high(he.x, he.z) + 0.6 || (due -= dt) > 0) return; due = 0.08;
      for (const s of [-0.75, 0.75]) spray(he.x - (dx / d) * 1.7 + (dz / d) * s, high(he.x, he.z) + 0.12, he.z - (dz / d) * 1.7 - (dx / d) * s, 1, size, speed, null, colour);
    });
  };

  /** Flat things: they answer when he drives onto them or a finger touches them. While he reads they rest and are no toy. */
  const here = (name, x, z, r, act) => {
    const t = { name, at: new Vector3(x, 0.1, z), r, soft: true, still: true, tap: act, push: act }; toys.push(t);
    let on = false;
    moving.push(() => { t.at.set(place.clear ? 60 : x, 0.1, place.clear ? 60 : z); const d = near(x, z); if (!on && d < r + 0.5) { on = true; if (!place.clear) act(); } else if (d > r + 1.1) on = false; });
    return t;
  };

  /** Birds or butterflies in the air, all in one draw: one shape with its wings spread. at(i, time) → [x, y, z, heading, flap]. */
  const flock = (part, count, at, size = 1) => {
    const m = many(part.build([0, 0, 0], 0), count, { name: part.name, cast: false });
    const fly = (dt, time) => { for (let i = 0; i < count; i++) { const [x, y, z, yaw, flap] = at(i, time); set(m, i, x, y, z, 0, yaw, 0, size * (1 - Math.abs(flap) * 0.45), size * (1 + flap * 1.6), size); } };
    moving.push(fly); fly(0, 0);
  };

  // What stands about, and where. What is near the field gives way when the truck runs into it, as it does under his finger (engine/answer.js does the moving).
  const g = shapes.what, mesh = group.userData.what, things = (g?.things || []).filter((t) => t.name).map((t) => {
    const p = g.attributes.position.array, min = new Vector3(1e9, 1e9, 1e9), max = new Vector3(-1e9, -1e9, -1e9);
    for (let i = t.from * 3; i < t.to * 3; i += 3) { V.set(p[i], p[i + 1], p[i + 2]); min.min(V); max.max(V); }
    return { key: g.uuid + t.from, o: mesh, name: t.name, how: t.how, from: t.from, to: t.to, box: { min, max }, x: (min.x + max.x) / 2, z: (min.z + max.z) / 2 };
  });
  /** Set the thing that stands nearest to there swinging. */
  const kick = (x, z, force = 1) => { let best = null, near = 1e9; for (const t of things) { const d = Math.hypot(t.x - x, t.z - z); if (d < near) { near = d; best = t; } } if (best) place.answer?.kick(best, force); };
  for (const t of things) {
    const { min, max } = t.box, wide = Math.max(max.x - min.x, max.z - min.z), far = Math.hypot(t.x, t.z - 0.5);
    if (own.includes(t.name) || far < 4.8 || far > 11 || wide > 5 || wide < 0.5 || min.y > 2 || (Math.abs(t.x - 1) < 3 && t.z < -1 && t.z > -7.5)) continue; // Not pebbles, and nothing before the gate.
    toys.push({ name: t.name, at: new Vector3(t.x, Math.max(0.2, min.y + 0.5), t.z), r: clamp(wide / 2, 0.35, 1.3), still: true, soft: max.y - min.y < 0.7, tap() {}, push: () => { sing(BUMP[t.name] || "wood", { gain: 0.4 }); place.answer?.kick(t, 0.8); } });
  }

  return { place, group, moving, toys, sing, near, random, between, put, many, set, spray, wake, here, flock, kick };
}
