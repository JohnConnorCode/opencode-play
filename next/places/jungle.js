/* The jungle: giant leaves and lianas, a waterfall into its pool, stepping stones to a temple half grown over, a volcano, a hollow log, and his dinosaurs.
   What stands still is jungle-land.js; here is what moves and what he plays with. Front is +z. */
import { Color, Group, Matrix4, Quaternion, Vector3 } from "../engine/three.js";
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, lathe, sheet } from "../engine/shape.js";
import { Spring, clamp, ease, mix } from "../engine/move.js";
import { cloud } from "../engine/life.js";
import { byHour } from "../engine/sky.js";
import { outside } from "./outside.js";
import { BLOOMS, BX, BZ, DRUMS, FALL, LX, LZ, MX, MZ, NX, NZ, PR, PUDDLES, PX, PZ, TOP, TX, TZ, VX, VZ, WX, WZ, eye, high, land, smooth } from "./jungle-land.js";

const PI = Math.PI, TAU = PI * 2;
const teal = like(C.teal, "#2fae9a"), tealD = like(C.deepteal, "#1d8578"), belly = like(C.cream, "#ffe7a6"), spot = like(C.orange, "#ffa62e"), run = like(C.green, "#7fc832"), runD = like(C.leaf, "#4c9a2a"), snakeC = like(C.yellow, "#e6c31e"), twig = like(C.earth, "#4a2c18");

/** A newly hatched dinosaur, its feet at 0, front to +z, about 1.1 high. */
export function baby() {
  const p = new Part();
  p.add(ball(0.34), run, [0, 0.42, -0.04], [-12, 0, 0], [0.95, 0.95, 1.1]).add(ball(0.26), belly, [0, 0.38, 0.12], [0, 0, 0], [0.9, 1, 0.9]);
  p.add(ball(0.3), run, [0, 0.82, 0.18], [0, 0, 0], [1, 0.9, 1]).add(ball(0.19), run, [0, 0.75, 0.42], [0, 0, 0], [1.1, 0.75, 1]);
  for (const s of [-1, 1]) { eye(p, s * 0.14, 0.93, 0.38, 0.095); p.add(ball(0.12), runD, [s * 0.2, 0.09, 0.08], [0, s * 15, 0], [0.9, 0.7, 1.4]).add(ball(0.07), runD, [s * 0.3, 0.45, 0.2], [0, 0, s * 40], [0.8, 1.5, 0.8]).add(ball(0.025), C.ink, [s * 0.07, 0.8, 0.6]); }
  p.add(lathe([[0, 0], [0.19, 0], [0, 0.55]]), run, [0, 0.36, -0.3], [-105, 0, 0]);
  for (const [y, z, r] of [[1.11, 0.12, 0.09], [0.92, -0.12, 0.1], [0.68, -0.34, 0.09]]) p.add(ball(r), spot, [0, y, z], [-30, 0, 0], [0.45, 1.2, 1]);
  return p;
}

export default (stage, shapes = land()) => {
  const k = outside(stage, shapes, { high, day: byHour(16), clouds: 0, own: ["Drum", "Nest", "Dinosaur"], seed: 5 });
  const { place, group, moving, toys, sing, near, between, random, put, many, set, spray, wake, here, flock, kick } = k;
  const M = new Matrix4(), Q = new Quaternion(), S = new Vector3(), col = new Color();
  const toy = (name, at, r, act, more) => { const t = { name, at: at.isVector3 ? at : new Vector3(...at), r, tap: () => act(), push: (dir, speed) => act(dir, speed), ...more }; toys.push(t); return t; };
  const burst = (x, y, z, n, colour, size = 0.14, speed = 2) => spray(x, y, z, n, size, speed, null, colour);

  // ---------- the sky: two clouds that drift, and the volcano's smoke ----------
  const puffs = many(cloud({ seed: 3, wide: 3.4 }).build([0, 0, 0], 0.4), 5, { cast: false, name: "Cloud" });
  let smoke = 0;
  moving.push((dt, time) => {
    smoke = Math.max(0, smoke - dt * 0.5);
    for (let i = 0; i < 2; i++) set(puffs, i, ((i * 17 + 5 + time * (0.12 + i * 0.03)) % 36) - 18, 5 + i, -21 - i * 3);
    for (let i = 0; i < 3; i++) { const t = (time * 0.09 + i / 3) % 1, s = (0.25 + t * 0.55) * (1 + smoke * 0.5) * clamp((1 - t) * 3) * clamp(t * 6); set(puffs, 2 + i, VX + t * t * 5 + Math.sin(i * 3 + time * 0.4) * 0.3, TOP + 0.3 + t * 3.4, VZ, 0, i, 0, s + 0.001); }
  });
  // Sun in shafts through the leaves.
  const rays = new Part();
  for (const [x, z, lean] of [[-9.6, -6.4, -17], [9.8, -7.4, 15], [-3.6, -13.4, -10]]) rays.add(can(1.0, 11, 0, undefined, 0.2), { ...like(C.yellow, "#fff0a0"), g: 0.5 }, [x + lean * 0.09, 5.2, z], [0, 0, lean]);
  const shafts = put(rays.build([0, 0, 0], 0), { cast: false, deaf: true, paint: stage.paint.glass });
  shafts.receiveShadow = false;
  moving.push((dt, time) => void (shafts.position.x = Math.sin(time * 0.23) * 0.35));
  // Butterflies: big bright ones over the flowers, and a few high up in the light.
  const fly = new Part("Butterfly").add(ball(0.06), C.ink, [0, 0, 0], [0, 0, 0], [1, 1, 3.4]);
  for (const side of [-1, 1]) fly.add(ball(0.3), C.white, [side * 0.26, 0.02, 0.08], [0, side * 25, 0], [1, 0.1, 0.72]).add(ball(0.2), C.white, [side * 0.18, 0, -0.17], [0, side * -30, 0], [1, 0.1, 0.8]);
  flock(fly, 7, (i, t) => { const [x, z, y] = [[-9.6, 2.9, 1.7], [6.5, 8.6, 1.6], [3.8, -10.4, 2], [-6, 8.3, 1.5], [9.8, 1.6, 1.8], [-3, -11, 4.6], [4, -13, 5.4]][i], a = t * (0.5 + i * 0.07) + i; return [x + Math.sin(a) * 1.3, y + Math.sin(t * 1.9 + i * 2) * 0.5, z + Math.cos(a * 1.3) * 1.1, a + PI / 2, Math.sin(t * 11 + i) * 0.3]; }, 1.1);
  const wings = group.children[group.children.length - 1];
  ["#ff5a8a", "#ffb52e", "#4fc3ff", "#b46cff", "#ffe23c", "#ff7a3a", "#5ee8b0"].forEach((c, i) => wings.setColorAt(i, col.set(c)));
  // ---------- the drums, and what they wake ----------
  let beat = 0, erupting = 0, fire = 0;
  const hit = DRUMS.map(() => -99);
  function erupt() { erupting = 6.5; smoke = 2; hit.fill(-99); sing("rumble", { gain: 1 }); sing("boom", { gain: 0.8, rate: 0.8 }); stage.jolt?.(0.5); }
  DRUMS.forEach(([x, z, r, rate], i) => {
    let rest = 0;
    toy("drum", [x, r, z], r, () => {
      if (rest > 0) return;
      rest = 0.28; kick(x, z, 1.4); hit[i] = beat; sing("drum", { gain: 0.9, rate });
      burst(x, r * 1.35, z, 7, "#ffd23c", 0.09, 1.5);
      if (erupting <= 0 && hit.every((t) => beat - t < 25)) erupt();
    });
    moving.push((dt) => void (rest -= dt));
  });
  moving.push((dt) => {
    beat += dt;
    if (erupting <= 0) return;
    erupting -= dt; fire -= dt; smoke = 2;
    if (fire > 0) return;
    fire = 0.09;
    for (let i = 0; i < 2; i++) burst(VX + between(-0.6, 0.6), TOP + between(0, 2), VZ + 1, 1, random() < 0.5 ? "#ff5a14" : "#ffb52e", 0.4, 4);
    // Petals come down over the whole place; while he reads, only round the edge.
    const x = between(-11, 11), z = between(-10, 8);
    if (!(place.clear && Math.hypot(x, z - 0.5) < 4.5)) burst(x, between(6, 8), z, 1, ["#ffd23c", "#ff8e1f", "#ff5a3c", "#fff0a8"][(random() * 4) | 0], 0.16, 0.4);
  });
  toy("volcano", [VX, 3, VZ + 6], 3, () => { sing("rumble", { gain: 0.5, rate: 1.2 }); smoke = 1.5; burst(VX, TOP + 0.4, VZ + 1, 10, "#ffb52e", 0.35, 3); }, { soft: true });

  // ---------- eggs, and who comes out ----------
  const eggShape = new Part("Egg").add(lathe([[0, 0], [0.34, 0.08, 0.3], [0.43, 0.44, 0.4], [0.27, 0.86, 0.3], [0, 1.02]]), C.cream);
  for (const [a, y, r, s] of [[0.2, 0.62, 0.36, 0.11], [1.9, 0.34, 0.4, 0.09], [-1.3, 0.46, 0.42, 0.13], [3.3, 0.66, 0.34, 0.1]]) eggShape.add(ball(s), spot, [Math.sin(a) * r, y, Math.cos(a) * r], [0, (a * 180) / PI, 0], [1, 1.2, 0.35]);
  const crackShape = new Part();
  for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; crackShape.add(box(0.045, 0.26, 0.03, 0.014, 1), C.ink, [Math.sin(a) * 0.43, 0.52, Math.cos(a) * 0.43], [0, (a * 180) / PI, i % 2 ? 50 : -50]); }
  const eggs = many(eggShape.build([0, 0, 0], 0), 3, { name: "Egg" }), cracks = many(crackShape.build([0, 0, 0], 0), 3, { cast: false, name: "Egg" });
  // The little ones: the three out of the eggs, and the one that runs beside him. Only who is there is drawn.
  const babies = many(baby().build([0, 0, 0], 0), 4, { name: "Dinosaur" });
  const nest = [[-0.58, 0.12], [0.56, 0.2], [0, -0.48]].map(([dx, dz], i) => {
    const x = NX + dx, z = NZ + dz, rock = new Spring(0, 2.2, 0.13), grow = new Spring(1, 2.4, 0.3), e = { state: 0, rest: 0, away: false, t: 0, is: null };
    toy("egg", [x, 0.6, z], 0.55, () => {
      if (e.rest > 0 || e.state === 3) return;
      e.rest = 1.1; e.state++; rock.kick(9);
      if (e.state === 1) sing("knock", { gain: 0.6, rate: 1.3 });
      else if (e.state === 2) sing("crack", { gain: 0.8 });
      else { sing("crack", { gain: 0.9, rate: 0.8 }); sing("peep", { gain: 0.9, rate: 1.2 }); e.t = 0; burst(x, 0.7, z, 12, "#fff0c9", 0.15, 2.5); }
    });
    moving.push((dt, time) => {
      e.rest -= dt; e.t += dt;
      const s = rock.step(dt), g = grow.step(dt);
      if (e.state === 2 && rock.still && time % 2 < dt) rock.kick(2.5); // Somebody in there wants out.
      // Once he has been away, a new egg lies there when he comes back.
      if (e.state === 3 && near(NX, NZ) > 8) e.away = true;
      if (e.away && near(NX, NZ) < 6) { e.away = false; e.state = 0; grow.set(0); grow.to = 1; sing("pop", { gain: 0.5 }); }
      const size = e.state === 3 ? 0.001 : Math.max(0.001, g);
      set(eggs, i, x, 0.14, z, s * 0.05, i * 2.1, s * 0.09, size);
      set(cracks, i, x, 0.14, z, s * 0.05, i * 2.1, s * 0.09, e.state === 2 ? size : 0.001);
      if (e.state !== 3) return void (e.is = null);
      // Out, a jump, and then round and round the nest.
      const out = ease.out(clamp(e.t / 0.7)), a = i * 2.1 + Math.max(0, e.t - 1.2) * (1.1 + i * 0.2), R = 1.5 + 0.15 * i;
      const bx = mix(x, NX + Math.sin(a) * R, smooth(e.t, 0.8, 2.2)), bz = mix(z, NZ + Math.cos(a) * R * 0.8, smooth(e.t, 0.8, 2.2)), hop = e.t < 0.7 ? Math.sin(out * PI) * 0.9 : Math.abs(Math.sin(e.t * 9 + i)) * 0.16;
      e.is = [bx, 0.14 * (1 - smooth(e.t, 0.8, 2)) + hop, bz, 0, e.t < 1.2 ? 0 : a + PI / 2, Math.sin(e.t * 9) * 0.1, 0.95 * (0.4 + 0.6 * out)];
    });
    return e;
  });
  moving.push(() => { cracks.visible = nest.some((e) => e.state === 2); let n = 1; for (const e of nest) if (e.is) set(babies, n++, ...e.is); babies.count = n; });

  // ---------- the long-neck, asleep at the edge ----------
  const head = new Group(), lids = new Group();
  {
    const q = new Part("Dinosaur");
    q.add(ball(0.66), teal, [0, 0, 0], [0, 0, 0], [1, 0.92, 1.05]).add(ball(0.5), teal, [0, -0.1, 0.56], [0, 0, 0], [1.1, 0.8, 1.15]).add(ball(0.44), belly, [0, -0.27, 0.52], [0, 0, 0], [1.05, 0.5, 1.2]);
    for (const s of [-1, 1]) q.add(ball(0.045), tealD, [s * 0.15, 0.08, 1.12]).add(ball(0.21), C.ink, [s * 0.33, 0.24, 0.6], [0, s * 30, -s * 30], [1, 0.22, 0.5]).add(ball(0.19), spot, [s * 0.44, -0.12, 0.45], [0, s * 40, 0], [1, 0.7, 0.3]).add(ball(0.13), tealD, [s * 0.3, 0.56, -0.12], [0, 0, -s * 20], [0.7, 1.5, 0.7]);
    put(q.build([0, 0, 0], 0.4), { to: head, name: "Dinosaur" });
    put(eye(new Part(), 0, 0, 0, 0.2).build([0, 0, 0], 0), { to: lids, name: "Dinosaur", cast: false });
  }
  lids.position.set(0.33, 0.22, 0.6); lids.rotation.y = 0.5; lids.scale.y = 0.001; head.add(lids); group.add(head);
  const neck = many(new Part().add(lathe([[0.9, -0.3], [1, 0.12], [0.97, 0.9], [0.86, 1.34]]), teal).build([0, 0, 0], 0), 8, { name: "Dinosaur" }), bone = [...Array(9)].map(() => new Vector3()), way = new Vector3(), UP = new Vector3(0, 1, 0);
  const shoulder = new Vector3(BX - 1.7, 1.55, BZ + 0.3), rest = new Vector3(5.5, 0.62, 1.9), up = new Vector3(5.6, 4.3, 0.8), at = rest.clone(), mid = new Vector3(), aim = new Vector3(), tongueAt = new Vector3();
  const tongue = put(new Part().add(box(0.34, 0.11, 1.5, 0.05, 1), C.pink).build([0, 0, 0], 0), { deaf: true });
  tongue.visible = false;
  let awake = 0, yaw = -1.1, licked = 0, lick = 0;
  const rouse = () => { if (awake > 3) return; awake = 4.5; sing("dino", { gain: 0.8 }); };
  toy("longneck", at, 0.9, rouse);
  toy("longneck", [BX - 0.3, 1.4, BZ], 1.7, () => { kick(BX, BZ); rouse(); });
  moving.push((dt, time) => {
    awake -= dt; licked -= dt; lick -= dt;
    // When he comes near, it looks, stretches over and licks him.
    const close = !place.clear && near(rest.x, rest.z) < 3.4;
    if (close && licked < 0) { licked = 9; awake = Math.max(awake, 3.2); lick = 2.2; sing("dino", { gain: 0.5, rate: 1.2 }); }
    let want = awake > 0 ? up : rest;
    if (lick > 0 && place.he) {
      aim.set(place.he.x, 1.7, place.he.z).sub(shoulder); const d = aim.length(); aim.setLength(Math.min(d - 1.6, 5.2)).add(shoulder); want = aim;
      if (lick < 1.3 && lick + dt >= 1.3) sing("slurp", { gain: 0.9 });
    }
    at.lerp(want, Math.min(1, dt * 2.6));
    const sleeping = awake <= 0 && at.distanceTo(rest) < 0.6, breath = Math.sin(time * 1.5);
    if (sleeping && breath > 0.99 && Math.sin((time - dt) * 1.5) <= 0.99 && near(rest.x, rest.z) < 9) sing("snore", { gain: 0.22, rate: 0.8 });
    const face = lick > 0 && place.he ? Math.atan2(place.he.x - at.x, place.he.z - at.z) : awake > 0 ? -0.35 : -0.6;
    yaw += Math.atan2(Math.sin(face - yaw), Math.cos(face - yaw)) * Math.min(1, dt * 4);
    head.position.copy(at); head.position.y += sleeping ? breath * 0.03 : Math.sin(time * 2.4) * 0.06;
    head.rotation.set(0, yaw, sleeping ? 0.14 : 0);
    lids.scale.y += ((awake > 0 ? 1 : 0.001) - lids.scale.y) * Math.min(1, dt * 9); lids.visible = lids.scale.y > 0.05;
    mid.addVectors(shoulder, head.position).multiplyScalar(0.5); mid.y = Math.max(shoulder.y, head.position.y) + mix(1.1, 0.2, clamp((head.position.y - 1) / 3));
    bone.forEach((b, i) => { const t = i / 8; b.copy(shoulder).multiplyScalar((1 - t) * (1 - t)).addScaledVector(mid, 2 * t * (1 - t)).addScaledVector(head.position, t * t); });
    for (let i = 0; i < 8; i++) {
      const r = mix(0.8, 0.42, i / 8), long = way.subVectors(bone[i + 1], bone[i]).length();
      neck.setMatrixAt(i, M.compose(bone[i], Q.setFromUnitVectors(UP, way.divideScalar(long || 1)), S.set(r, long, r)));
    }
    neck.instanceMatrix.needsUpdate = true;
    tongue.visible = lick > 0 && lick < 1.35;
    if (tongue.visible) { const s = Math.sin((lick / 1.35) * PI); tongueAt.set(0, -0.3, 0.9 + s * 0.7).applyEuler(head.rotation).add(head.position); tongue.position.copy(tongueAt); tongue.rotation.set(0.25, yaw, 0); tongue.scale.set(1, 1, Math.max(0.05, s)); }
  });

  // ---------- the triceratops ----------
  let calm = 0;
  toy("triceratops", [TX + 0.6, 1.2, TZ + 0.2], 1.5, () => {
    if (calm > 0) return;
    calm = 1.4; kick(TX, TZ, 1.3); sing("dino", { gain: 0.7, rate: 0.7 }); burst(TX + 2.2, 0.4, TZ + 0.7, 8, "#f3d9a6", 0.12, 1.4);
  });
  moving.push((dt) => void (calm -= dt));

  // ---------- the runner: a small quick one that goes beside him for a while ----------
  const home = new Vector3(-9.2, 0, -3.4), quick = { at: home.clone(), yaw: 1.4, follow: 0, step: 0, rest: 6, hop: new Spring(0, 2.4, 0.3), there: new Vector3(-9.2, 1.2, -3.4) };
  const call = () => { if (quick.follow > 0 || place.clear) return quick.hop.kick(5), sing("yip", { gain: 0.6, rate: 1.2 }); quick.follow = 9; quick.hop.kick(6); sing("yip", { gain: 0.8 }); };
  toy("runner", quick.there, 0.8, call);
  moving.push((dt, time) => {
    quick.follow -= dt; quick.rest -= dt;
    if (place.clear) quick.follow = 0;
    else if (quick.follow <= 0 && quick.rest < 0 && near(quick.at.x, quick.at.z) < 4) call();
    let tx = home.x, tz = home.z;
    if (quick.follow > 0 && place.he) {
      // Beside him, on the side it came from.
      const dx = quick.at.x - place.he.x, dz = quick.at.z - place.he.z, d = Math.hypot(dx, dz) || 1;
      tx = clamp(place.he.x + (dx / d) * 2.7, -9, 9); tz = clamp(place.he.z + (dz / d) * 2.7, -5, 7); quick.rest = 8;
    }
    const dx = tx - quick.at.x, dz = tz - quick.at.z, d = Math.hypot(dx, dz), speed = Math.min(7.5, d * 3);
    if (d > 0.06) { quick.at.x += (dx / d) * speed * dt; quick.at.z += (dz / d) * speed * dt; quick.step += speed * dt * 3.2; }
    const face = speed > 0.6 ? Math.atan2(dx, dz) : quick.follow > 0 && place.he ? Math.atan2(place.he.x - quick.at.x, place.he.z - quick.at.z) : 1.4 + Math.sin(time * 0.5) * 0.5;
    quick.yaw += Math.atan2(Math.sin(face - quick.yaw), Math.cos(face - quick.yaw)) * Math.min(1, dt * 8);
    const hop = Math.abs(quick.hop.step(dt)) * 0.8 + (speed > 0.6 ? Math.abs(Math.sin(quick.step)) * 0.4 : Math.abs(Math.sin(time * 2)) * 0.06);
    set(babies, 0, quick.at.x, hop, quick.at.z, speed > 3 ? 0.16 : 0, quick.yaw, speed > 0.6 ? Math.sin(quick.step) * 0.12 : 0, 1.7);
    quick.there.set(quick.at.x, 1.2, quick.at.z);
  });

  // ---------- when he drives in ----------
  let muddy = 0, inMud = 0, wet = 0, through = 0, stride = 0, drip = 0;
  const last = new Vector3();
  const splat = () => { if (inMud > 0) return; inMud = 1.2; sing("splosh", { gain: 0.9 }); burst(MX, 0.15, MZ, 24, "#6b3f1f", 0.2, 2.6); };
  const splash = () => { if (wet > 0) return; wet = 1.2; sing("splash", { gain: 0.8 }); burst(PX, 0.2, PZ, 24, "#d6f6ff", 0.16, 2.4); };
  toy("mud", [MX, 0.2, MZ], 1.1, splat, { soft: true });
  toy("pool", [PX + 0.4, 0.2, PZ + 0.5], 1.5, splash, { soft: true });
  toy("waterfall", [WX + 0.3, 2.2, WZ + 1.3], 1.2, splash, { soft: true });
  wake("#c98d50", 0.08, 0.8);
  moving.push((dt) => {
    inMud -= dt; wet -= dt; through -= dt; muddy -= dt;
    if ((drip -= dt) < 0) { drip = 0.09; burst(FALL[0] + 0.3 + between(-0.8, 0.8), 0.2, FALL[1] + 0.9, 1, "#eafcff", 0.09, 0.8); }
    if (!place.he) return;
    const x = place.he.x, z = place.he.z, went = Math.hypot(x - last.x, z - last.z);
    if (went > 0.05 && Math.hypot(x - MX, z - MZ) < 2) { splat(); muddy = 4; }
    if (went > 0.05 && Math.hypot(x - PX, z - PZ) < PR + 0.6) splash();
    if (went > 0.05 && Math.hypot(x - LX, z - LZ) < 1.5 && through < 0) { through = 3; kick(LX, LZ); sing("knock", { gain: 0.7, rate: 0.6 }); for (let i = 0; i < 6; i++) burst(LX + between(-1.4, 1.4), 3, LZ + between(-1.4, 1.4), 2, "#7fbe3a", 0.16, 0.6); }
    // Mud on his wheels: brown prints for a while after the hole.
    stride += went;
    if (muddy > 0 && stride > 0.4 && went > 0.01) { stride = 0; const sx = (z - last.z) / went, sz = (last.x - x) / went; for (const s of [-0.8, 0.8]) burst(x + sx * s, 0.03, z + sz * s, 1, "#5a3319", 0.2 * clamp(muddy / 3, 0.35, 1), 0); }
    last.set(x, 0, z);
  });

  // ---------- in front of him ----------
  // Puddles.
  PUDDLES.forEach(([x, z, r], i) => {
    let rest = 0;
    here("puddle", x, z, r, () => { if (rest > 0) return; rest = 1; sing("splash", { gain: 0.6, rate: 1.25 + i * 0.12 }); burst(x, 0.1, z, 14, "#bfeaff", 0.1, 1.6); });
    moving.push((dt) => void (rest -= dt));
  });
  // Big flowers that fold shut when he comes near, and open again when he has gone.
  const PETALS = 7;
  const petal = (turn) => sheet(8, 10, (u, v) => { const a = turn ? 1 - u : u, w = Math.sin(PI * Math.min(1, v * 0.85 + 0.08)) * 0.3; return [(a - 0.5) * 2 * w, 0.06 * Math.min(1, Math.abs(u - 0.5) * 5) + v * v * 0.1, v * 0.9]; }); // Seen from above and from below.
  const petals = many(new Part().add(petal(false), C.white).add(petal(true), C.white).build([0, 0, 0], 0), PETALS * BLOOMS.length, { cast: false, name: "Plant" });
  BLOOMS.forEach(([x, z, size, colour], n) => {
    for (let i = 0; i < PETALS; i++) petals.setColorAt(n * PETALS + i, col.set(colour));
    const shut = new Spring(0, 1.5, 0.45);
    let tapped = 0, was = false;
    const t = toy("bigflower", [x, 0.4, z], 0.6 * size, () => { tapped = 2; }, { soft: true, still: true });
    moving.push((dt, time) => {
      tapped -= dt;
      const d = near(x, z), want = !place.clear && (tapped > 0 || d < 2.3 || (was && d < 3));
      if (want !== was) { was = want; sing(want ? "pop" : "pling", { gain: 0.45, rate: 0.7 + n * 0.2 }); }
      t.at.set(place.clear ? 60 : x, 0.4, place.clear ? 60 : z);
      shut.to = want ? 1 : 0;
      const q = shut.step(dt);
      for (let i = 0; i < PETALS; i++) set(petals, n * PETALS + i, x, 0.1, z, -mix(0.2, 1.42, q) - Math.sin(time * 1.4 + i + n * 2) * 0.05, (i / PETALS) * TAU + n, 0, size);
    });
  });
  // A small snake, curled up; it lifts its head to look at him. All of it is one soft ball, many times: rings, head, eyes and tongue.
  const SEGMENTS = 14, coil = many(new Part().add(ball(1, 16), C.white).build([0, 0, 0], 0), SEGMENTS + 6, { name: "Snake" });
  // Head, eyes, the dark in them, tongue: where on the head, how big, what colour.
  const FACE = [[0, 0, 0.05, 0.24, 0.19, 0.29, "#e6c31e"], [-0.12, 0.13, 0.18, 0.085, 0.085, 0.085, "#ffffff"], [0.12, 0.13, 0.18, 0.085, 0.085, 0.085, "#ffffff"], [-0.12, 0.135, 0.24, 0.048, 0.048, 0.048, "#17202c"], [0.12, 0.135, 0.24, 0.048, 0.048, 0.048, "#17202c"], [0, -0.04, 0.36, 0.02, 0.01, 0.12, "#e8402c"]];
  const snake = { at: new Vector3(2.3, 0.3, 6), lift: new Spring(0, 1.6, 0.4), up: 0, was: false, face: 0.3 };
  for (let i = 0; i < SEGMENTS; i++) coil.setColorAt(i, col.set(i % 3 === 1 ? "#c4894a" : "#e6c31e"));
  FACE.forEach((f, i) => coil.setColorAt(SEGMENTS + i, col.set(f[6])));
  toy("snake", snake.at, 0.7, () => { snake.up = 2.5; }, { soft: true, still: true });
  moving.push((dt, time) => {
    snake.up -= dt;
    const goal = place.clear ? [7.6, 4.6] : [2.3, 6], s = Math.min(1, dt * 1.8);
    snake.at.x += (goal[0] - snake.at.x) * s; snake.at.z += (goal[1] - snake.at.z) * s;
    const look = !place.clear && (snake.up > 0 || near(snake.at.x, snake.at.z) < 2.8);
    if (look !== snake.was) { snake.was = look; if (look) sing("hiss", { gain: 0.45, rate: 1.1 }); }
    snake.lift.to = look ? 1 : 0;
    const raised = snake.lift.step(dt), { x, z } = snake.at, sway = Math.sin(time * 1.6) * 0.12;
    for (let i = 0; i < SEGMENTS; i++) {
      // The first nine lie in a ring, the rest rise out of it toward the head.
      const a = i * 0.52 + Math.sin(time * 1.1 - i * 0.5) * 0.05, rise = Math.max(0, i - 8) / 5, r = 0.08 + Math.min(i, 8) * 0.012;
      const cx = x + Math.cos(a) * 0.48 * (1 - rise * 0.8), cz = z + Math.sin(a) * 0.4 * (1 - rise * 0.8);
      set(coil, i, cx + sway * rise, r + rise * (0.12 + raised * 0.85), cz + rise * 0.22, 0, 0, 0, r);
    }
    const face = look && place.he ? Math.atan2(place.he.x - x, place.he.z - z) : 0.3 + Math.sin(time * 0.6) * 0.5;
    snake.face += Math.atan2(Math.sin(face - snake.face), Math.cos(face - snake.face)) * Math.min(1, dt * 7);
    const hy = 0.42 + raised * 0.95 + Math.sin(time * 2.1) * 0.02, hz = z + 0.36, sin = Math.sin(snake.face), cos = Math.cos(snake.face);
    FACE.forEach(([px, py, pz, sx, sy, sz], i) => set(coil, SEGMENTS + i, x + sway + px * cos + pz * sin, hy + py, hz + pz * cos - px * sin, 0, snake.face, 0, sx, sy, sz));
  });

  const solidList = [
    { x: BX - 0.3, z: BZ, r: 2.6 }, { x: 5.5, z: 1.9, r: 1 }, { x: TX, z: TZ, r: 2.2 }, { x: LX - 0.3, z: LZ - 1, r: 2.1 }, { x: LX + 0.3, z: LZ + 1, r: 2.1 },
    { x: WX, z: WZ, r: 2.8 }, { x: PX, z: PZ, r: PR }, { x: NX, z: NZ, r: 1.5 }, ...DRUMS.map(([x, z, r]) => ({ x, z, r: r + 0.15 })),
    { x: -10.6, z: 2.6, r: 1 }, { x: 9.6, z: -10.6, r: 1.1 }, ...[[-7.8, 6.2], [8.6, 6.9]].map(([x, z]) => ({ x, z, r: 0.9 })),
  ];
  Object.assign(place, {
    light: { sky: ["#5aa6cc", "#ffc98a"], ground: "#8a6a36", sun: ["#ffc67a", 3, [-0.62, 0.46, 0.56]], lamps: [[[0.2, 0.8, 0.55], 3, 1.2], [[0.9, 0.25, -0.3], 2, 2], [[-0.5, 0.3, -0.8], 2, 1.6]], shade: 14 },
    floor: { size: 9, high, grip: 0.85, mark: "#4a2c18", dust: "#d9a96a" },
    air: { loop: "birds", gain: 0.16 },
    spots: { drums: [5.6, 0, -3], nest: [-3.6, 0, -2.6], mud: [MX, 0, MZ], trunk: [LX, 0, LZ] },
    gate: [0.6, -6.9], solid: solidList,
  });
  place.step(1 / 60, 0);
  return place;
};
