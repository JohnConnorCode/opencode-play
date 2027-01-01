/* The ice: a blue frozen lake with cracks one looks into, snow dunes, an igloo with a warm light, a ship frozen in, penguins, a seal in its hole
   and northern lights in the sky (the land: ice-land.js). Front is +z. The game sets place.he to where the robot stands, place.clear while he reads.
   Sounds (place.sing): wind (loop), clack, slide, peep, puff, icicle, shatter, splash, seal, clap, crack, chime. */
import { Color, Euler, Group, Matrix4, Quaternion, Vector3 } from "../engine/three.js";
import { Spring, clamp, ease, mix } from "../engine/move.js";
import { Part, ball, box, lathe, lump, plate, ring, rect } from "../engine/shape.js";
import { C, like } from "../engine/colors.js";
import { penguin } from "./penguin.js";
import { outside, painted, stick } from "./outside.js";
import { ARCH, CRACKS, HALF, HOLES, IGLOO, LAMP, SPOTS, SPRING, high, land, shore, smooth } from "./ice-land.js";

const PI = Math.PI, TAU = PI * 2, UP = new Vector3(0, 1, 0), ICE = "#8fdcff", WET = "#3f9fd0";
const P = {
  snow2: like(C.snow, "#d6ecfc"), ice: { ...like(C.white, "#7fd0ee"), r: 0.08, g: 0.1 }, ice2: { ...like(C.white, "#55b4e4"), r: 0.08, g: 0.1 }, frost: { ...like(C.white, "#c8efff"), r: 0.3, g: 0.12 }, icicle: { ...like(C.white, "#bdeeff"), r: 0.05, g: 0.12 },
  down: like(C.linen, "#9db4cc"), seal: { ...like(C.rubber, "#6a5148"), r: 0.3 }, seal2: like(C.cream, "#fdf0da"), spot: { ...like(C.rubber, "#4a3732"), r: 0.3 },
};
const DUSK = { name: "evening", night: true, sky: ["#0a1650", "#1f3f86", "#3f8fbf", "#c4ecee"] };

export default (stage, shapes = land()) => {
  const { place, group, moving, toys, put, many, set, sing, spray, wake, near, random, between, here } = outside(stage, shapes, { high, day: DUSK, clouds: 0, pull: 8, seed: 23 });
  const M = new Matrix4(), Q = new Quaternion(), E = new Euler(), S = new Vector3(), V = new Vector3();
  const turned = (mesh, i, p, q, s = 1) => { mesh.setMatrixAt(i, M.compose(p, q, S.set(s, s, s))); mesh.instanceMatrix.needsUpdate = true; };
  const flat = (dir) => { const v = new Vector3(dir?.x || 0, 0, dir?.z || 0); return v.lengthSq() ? v.normalize() : v.set(0, 0, 1); };
  // What a snowball bursts against and a block bounces off: the igloo, the arch's legs, the lamp, two firs.
  const obstacles = [[IGLOO[0], IGLOO[1], 2.85], [LAMP[0], LAMP[1], 0.45], [-12.6, 3.2, 1.2], [12.8, 2.4, 1.2]], icicleAt = [];
  {
    const cos = Math.cos(ARCH.turn), sin = Math.sin(ARCH.turn), on = (x, y, z) => new Vector3(ARCH.x + x * cos + z * sin, y, ARCH.z - x * sin + z * cos);
    for (const s of [-1, 1]) { const at = on(s * HALF, 0, 0); obstacles.push([at.x, at.z, 0.65]); }
    for (let i = 0; i < 6; i++) { const x = -1.9 + i * 0.76; icicleAt.push(on(x, SPRING + Math.sqrt((HALF - 0.36) ** 2 - x * x) + 0.04, 0.15)); }
  }

  // ---------- northern lights: rays of green and violet that move slowly ----------
  {
    const WIDE = 64, HUES = ["#59ffc0", "#35d6c8", "#8f6bff"], rays = painted(WIDE, 2, () => [0, 0, 0], (c, p, i, j) => { c.set(HUES[j]).multiplyScalar(i % 2 ? 1 : 0.55); return [1, j === 2 ? 0.45 : 0.85]; });
    const curtain = put(rays, { cast: false, name: "Light" }), v = rays.attributes.position.array;
    curtain.frustumCulled = false; curtain.receiveShadow = false;
    const wave = (dt, time) => {
      for (let i = 0; i <= WIDE; i++) {
        const x = -22 + (i * 44) / WIDE, base = 5.4 + Math.sin(x * 0.23 + time * 0.35) * 0.8 + Math.sin(x * 0.61 - time * 0.5) * 0.3, long = 1.1 + 1.7 * Math.abs(Math.sin(i * 2.4 + Math.sin(time * 0.4 + i * 0.2))) * (i % 2);
        for (let j = 0; j < 3; j++) { const o = (j * (WIDE + 1) + i) * 3; v[o] = x + j * 0.25; v[o + 1] = base + (j === 0 ? 0 : j === 1 ? long * 0.45 : long); v[o + 2] = -23 + 2.4 * Math.sin(x * 0.19 + time * 0.22) - j * 0.2; }
      }
      rays.attributes.position.needsUpdate = true;
    };
    moving.push(wave); wave(0, 0);
  }

  // Stays on the lake: bounces off its snowy edge and off whatever stands in the way. Gives back how hard it hit something.
  function keepIn(p, v, r, hard) {
    let hit = 0;
    const bounce = (nx, nz, push) => { p.x += nx * push; p.z += nz * push; const into = -(v.x * nx + v.z * nz); if (into > 0) { v.x += 1.6 * into * nx; v.z += 1.6 * into * nz; } return into; };
    const far = Math.hypot(p.x, p.z), edge = shore(Math.atan2(p.x, p.z)) - r - 0.25;
    if (far > edge) hit = bounce(-p.x / far, -p.z / far, far - edge);
    if (place.clear) { const dz = p.z - 0.5, d = Math.hypot(p.x, dz) || 1, gap = 4.6 + r - d; if (gap > 0) hit = Math.max(hit, bounce(p.x / d, dz / d, Math.min(gap, 0.2))); }
    if (hard) for (const [x, z, size] of obstacles) { const dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz), gap = size + r - d; if (gap > 0 && d > 0.01) hit = Math.max(hit, bounce(dx / d, dz / d, gap)); }
    return hit;
  }

  // Ten blocks of ice in a pile.
  const SIDE = 0.92, PILE = [-6.8, 0.3];
  const cube = new Part("Ice").add(box(SIDE, SIDE, SIDE, 0.14, 1), P.ice2);
  const pane = plate(rect(0.6, 0.6, 0.16), 0.02, 0.008, { rim: 1, back: false });
  for (const [at, turn] of [[[0, 0, 1], [0, 0, 0]], [[0, 0, -1], [0, 180, 0]], [[1, 0, 0], [0, 90, 0]], [[-1, 0, 0], [0, -90, 0]], [[0, 1, 0], [-90, 0, 0]], [[0, -1, 0], [90, 0, 0]]]) {
    cube.add(pane, P.ice, at.map((v) => v * (SIDE / 2)), turn);
    cube.add(ball(1, 12), P.frost, at.map((v, i) => v * (SIDE / 2 + 0.014) + (v ? 0 : i === 1 ? 0.15 : -0.13)), [0, 0, 0], at.map((v) => (v ? 0.01 : 0.055))); // A glint.
  }
  const blocks = [];
  [4, 3, 2, 1].forEach((n, row) => { for (let i = 0; i < n; i++) { const home = new Vector3(PILE[0] + (i - (n - 1) / 2) * (SIDE + 0.03), SIDE / 2 + row * SIDE, PILE[1]); blocks.push({ home, p: home.clone(), v: new Vector3(), w: new Vector3(), q: new Quaternion(), from: new Vector3(), was: new Quaternion(), state: "home", t: 0, rest: 0, held: false }); } });
  const cubes = many(cube.build([0, 0, 0], 0.4), blocks.length, { name: "Box" });
  blocks.forEach((b, i) => turned(cubes, i, b.p, b.q));
  let still = 0;
  function kick(b, dir, speed) {
    still = 0;
    if (b.rest > 0 || b.held) return;
    const d = flat(dir), s = clamp(speed ?? 2, 1.2, 6);
    if (b.state === "home") {
      // The pile comes down as one: the bottom blocks shoot far over the ice, the top ones drop and tumble.
      blocks.forEach((o) => {
        if (o.state !== "home") return;
        const row = Math.round((o.home.y - SIDE / 2) / SIDE), near = 1 - clamp(o.p.distanceTo(b.p) / 4), k = s * (0.55 + near * 0.7) * (1 - row * 0.12);
        o.state = "loose"; o.rest = 0.3;
        o.v.set(d.x * k + between(-1.3, 1.3), row ? between(0.3, 1.6) : 0, d.z * k + between(-1.3, 1.3));
        o.w.set(row ? between(-4, 4) : 0, between(-3.5, 3.5), row ? between(-4, 4) : 0);
      });
    } else {
      b.state = "loose"; b.rest = 0.3;
      b.v.set(d.x * s * 1.3, 0, d.z * s * 1.3); b.w.set(0, between(-4, 4), 0);
    }
    sing("clack", { gain: clamp(0.4 + s * 0.12), rate: between(0.9, 1.1) });
  }
  blocks.forEach((b) => toys.push({ name: "block", at: b.p, r: 0.6, push: (dir, speed) => kick(b, dir, speed), tap: () => kick(b, null, 2.2) }));
  const axes = [new Vector3(1, 0, 0), new Vector3(0, 1, 0), new Vector3(0, 0, 1)], lean = new Vector3(), upright = new Quaternion();
  moving.push((dt) => {
    still += dt;
    const he = place.he;
    // All lie quiet and he is far from the pile: they hop back, the bottom row first.
    // While he reads they do not wait.
    if ((place.clear ? still > 0.8 : still > 7 && !(he && Math.hypot(he.x - PILE[0], he.z - PILE[1]) < 5)) && blocks.some((b) => b.state === "loose") && blocks.every((b) => !b.held)) {
      let n = 0;
      for (const b of blocks) if (b.state !== "home") { b.state = "back"; b.t = -0.3 * n++; b.from.copy(b.p); b.was.copy(b.q); }
    }
    blocks.forEach((b, i) => {
      b.rest -= dt;
      if (b.held || b.state === "home") return;
      if (b.state === "back") {
        b.t += dt;
        const k = ease.inOut(clamp(b.t / 0.8));
        if (b.t <= 0) return;
        b.p.lerpVectors(b.from, b.home, k); b.p.y += Math.sin(k * PI) * 1.6;
        b.q.copy(b.was).slerp(upright.identity(), k);
        if (b.t >= 0.8) { b.state = "home"; b.p.copy(b.home); b.v.set(0, 0, 0); sing("clack", { gain: 0.25, rate: 1.25 }); }
        return turned(cubes, i, b.p, b.q);
      }
      b.v.y -= 14 * dt; b.p.addScaledVector(b.v, dt);
      if (b.p.y <= SIDE / 2) {
        b.p.y = SIDE / 2;
        if (b.thrown) { b.thrown = false; b.v.x *= 0.3; b.v.z *= 0.3; }
        if (b.v.y < -2.5) { sing("clack", { gain: clamp(-b.v.y / 9), rate: between(0.85, 1.2) }); spray(b.p.x, 0.1, b.p.z, 4, 0.06, 1, null, ICE); b.v.y *= -0.25; } else b.v.y = 0;
        // Ice: it goes on sliding and spinning for a long time.
        const drag = Math.exp(-dt * 0.72);
        b.v.x *= drag; b.v.z *= drag; b.w.y *= Math.exp(-dt * 0.45); b.w.x *= Math.exp(-dt * 9); b.w.z *= Math.exp(-dt * 9);
        // Whichever face is nearest to down ends flat on the ice.
        let best = 0;
        for (const a of axes) { V.copy(a).applyQuaternion(b.q); if (Math.abs(V.y) > Math.abs(best)) { best = V.y; lean.copy(V); } }
        b.q.premultiply(upright.identity().slerp(Q.setFromUnitVectors(lean.multiplyScalar(Math.sign(best)), UP), Math.min(1, dt * 9)));
      }
      const turn = b.w.length();
      if (turn > 0.05) b.q.premultiply(Q.setFromAxisAngle(V.copy(b.w).divideScalar(turn), turn * dt)).normalize();
      if (b.p.y < 2 && keepIn(b.p, b.v, SIDE * 0.55, true) > 2) sing("clack", { gain: 0.5 });
      turned(cubes, i, b.p, b.q);
    });
    // Blocks that meet push each other on.
    for (let i = 0; i < blocks.length; i++) for (let j = i + 1; j < blocks.length; j++) {
      const a = blocks[i], b = blocks[j];
      if ((a.state !== "loose" && b.state !== "loose") || a.held || b.held || a.state === "back" || b.state === "back" || Math.abs(a.p.y - b.p.y) > SIDE * 0.8) continue;
      const dx = b.p.x - a.p.x, dz = b.p.z - a.p.z, d = Math.hypot(dx, dz), gap = SIDE * 1.06 - d;
      if (gap <= 0 || d < 0.01) continue;
      const nx = dx / d, nz = dz / d, meet = (a.v.x - b.v.x) * nx + (a.v.z - b.v.z) * nz;
      // One that slides into the standing pile brings it down.
      if (a.state === "home" || b.state === "home") { const [standing, coming] = a.state === "home" ? [a, b] : [b, a]; standing.rest = 0; if (coming.v.lengthSq() > 1) kick(standing, coming.v, coming.v.length()); continue; }
      a.p.x -= (nx * gap) / 2; a.p.z -= (nz * gap) / 2; b.p.x += (nx * gap) / 2; b.p.z += (nz * gap) / 2;
      if (meet > 0) { a.v.x -= meet * 0.85 * nx; a.v.z -= meet * 0.85 * nz; b.v.x += meet * 0.85 * nx; b.v.z += meet * 0.85 * nz; if (meet > 1.5) sing("clack", { gain: clamp(meet / 6), rate: 1.15 }); }
    }
  });

  // Five penguins in a row.
  const bird = penguin();
  const five = [...Array(4)].map((_, i) => { const slot = new Vector3(5.9 + i * 0.25, 0, -3.6 + i * 1.5); return { slot, p: slot.clone(), v: new Vector3(), at: slot.clone().setY(1), yaw: -0.75, lie: 0, state: "line", t: 0, wait: 0, hop: new Spring(0, 2.6, 0.25) }; });
  const bodies = many(bird.body, 4, { name: "Penguin" }), flippers = many(bird.flipper, 8, { name: "Penguin", cast: false });
  let chain = [];
  function bump(a, dir, speed) {
    if (a.state === "slide") return;
    if (place.clear) return a.hop.kick(3), sing("peep", { gain: 0.6, rate: 1.2 });
    const d = flat(dir);
    a.state = "slide"; a.t = 0; a.v.copy(d).multiplyScalar(clamp((speed ?? 3) * 1.4, 3, 7)); a.yaw = Math.atan2(d.x, d.z); a.hop.kick(3);
    sing("slide", { gain: 0.7 });
    // The others come after it, the nearest first.
    chain = [a, ...five.filter((o) => o !== a).sort((x, y) => x.p.distanceTo(a.p) - y.p.distanceTo(a.p))];
    chain.forEach((o, n) => { if (n) { o.state = "follow"; o.t = 0; o.wait = 0.35 + n * 0.3; } });
  }
  five.forEach((a) => toys.push({ name: "penguin", at: a.at, r: 0.9, push: (dir, speed) => bump(a, dir, speed), tap: () => bump(a, new Vector3(between(-1, -0.3), 0, between(-0.2, 0.8)), 2.6) }));
  function waddle(a, x, z, dt, speed) {
    const dx = x - a.p.x, dz = z - a.p.z, d = Math.hypot(dx, dz);
    if (d < 0.06) return false;
    const step = Math.min(d, speed * dt);
    a.p.x += (dx / d) * step; a.p.z += (dz / d) * step;
    const want = Math.atan2(dx, dz);
    a.yaw += Math.atan2(Math.sin(want - a.yaw), Math.cos(want - a.yaw)) * Math.min(1, dt * 7);
    return true;
  }
  moving.push((dt, time) => five.forEach((a, i) => {
    a.t += dt;
    if (place.clear && a.state !== "line" && a.state !== "home") { a.state = "home"; a.t = 0; }
    let rock = 0, flap = 0.14 + Math.max(0, Math.sin(time * 1.7 + i * 2.6)) ** 10 * 0.8;
    if (a.state === "slide") {
      a.p.addScaledVector(a.v, dt); a.v.multiplyScalar(Math.exp(-dt * 0.75));
      keepIn(a.p, a.v, 0.8, true);
      if (a.v.lengthSq() > 0.5) a.yaw = Math.atan2(a.v.x, a.v.z);
      a.lie += (1 - a.lie) * Math.min(1, dt * 12); flap = 1.25;
      if (random() < dt * a.v.length() * 3) spray(a.p.x - a.v.x * 0.12, 0.08, a.p.z - a.v.z * 0.12, 1, 0.05, 0.5, null);
      if (a.v.length() < 0.35 && a.t > 0.6) { a.state = "up"; a.t = 0; sing("peep", { gain: 0.6, rate: 1.1 }); }
    } else {
      a.lie += -a.lie * Math.min(1, dt * 6);
      if (a.state === "up" && a.t > 2.2) five.forEach((o) => { if (o.state === "up" || o.state === "follow") { o.state = "home"; o.t = 0; } });
      if (a.state === "follow" && a.t > a.wait) {
        if (!a.said) { a.said = true; sing("peep", { gain: 0.35, rate: 1 + i * 0.08 }); }
        const lead = chain[chain.indexOf(a) - 1], back = 1.45;
        if (lead && a.p.distanceTo(lead.p) > back && waddle(a, lead.p.x - Math.sin(lead.yaw) * back, lead.p.z - Math.cos(lead.yaw) * back, dt, 2.1)) rock = 1;
      }
      const aside = place.clear ? 3 : 0; // While he reads the line stands further off: nothing stands before the things.
      if (a.state === "line" && waddle(a, a.slot.x + aside, a.slot.z, dt, 2.6)) rock = 1;
      if (a.state === "home") {
        a.said = false;
        if (waddle(a, a.slot.x + aside, a.slot.z, dt, place.clear ? 3.4 : 1.8)) rock = 1;
        else { a.state = "line"; sing("peep", { gain: 0.25, rate: 0.9 + i * 0.1 }); }
      }
      if (a.state === "line") a.yaw += Math.atan2(Math.sin(-0.75 - a.yaw), Math.cos(-0.75 - a.yaw)) * Math.min(1, dt * 5);
    }
    // In the line each has its own ways: one looks about, one flaps, one dozes, one hops, one turns right round.
    let turn = 0, nod = 0;
    if (a.state === "line") {
      const now = (time + i * 1.9) % 9;
      if (i === 0) turn = Math.sin(time * 0.9) * 0.7;
      else if (i === 1 && now < 1.6) flap = 0.5 + Math.abs(Math.sin(now * 12)) * 0.9;
      else if (i === 2) nod = Math.max(0, Math.sin(time * 0.55)) * 0.3;
      else if (i === 3 && (now % 0.45) < dt && now < 0.9) a.hop.kick(3);
      else if (i === 4 && now < 1.5) turn = ease.inOut(now / 1.5) * TAU;
    }
    const hop = Math.max(0, a.hop.step(dt)), sway = rock * Math.sin(time * 11 + i) * 0.22 + a.hop.x * 0.06, y = hop * 0.7 + rock * Math.abs(Math.sin(time * 11 + i)) * 0.07 + a.lie * 0.6;
    const tip = a.lie * 1.5 + nod, yaw = a.yaw + turn, fx = Math.sin(yaw), fz = Math.cos(yaw), back = a.lie * 0.9;
    set(bodies, i, a.p.x - fx * back, y, a.p.z - fz * back, tip, yaw, sway, 1.5);
    a.at.set(a.p.x, 1 - a.lie * 0.3, a.p.z);
    // Flippers hang from the shoulders and lean out, wherever the body leans.
    M.compose(V.set(a.p.x - fx * back, y, a.p.z - fz * back), Q.setFromEuler(E.set(tip, yaw, sway, "YXZ")), S.set(1.5, 1.5, 1.5));
    const frame = M.clone();
    for (const s of [-1, 1]) { flippers.setMatrixAt(i * 2 + (s > 0 ? 1 : 0), M.compose(V.set(s * 0.4, 0.82, 0), Q.setFromEuler(E.set(0, 0, s * (flap + rock * 0.25), "YXZ")), S.set(1, 1, 1)).premultiply(frame)); }
    flippers.instanceMatrix.needsUpdate = true;
  }));

  // The snowball: it grows while it rolls, and bursts against anything hard.
  const BIG = 0.46, ballHome = new Vector3(6.4, 0.3, 4.4);
  // The ball and the drifts are one shape: the first four lie as drifts, the fifth rolls.
  const snows = many(new Part().add(lump(1, { seg: 22, swell: 0.16, seed: 7 }), C.snow).add(lump(0.45, { seg: 14, swell: 0.3, seed: 2, flat: 0.7 }), P.snow2, [0.68, 0.3, 0.25]).build([0, 0, 0], 0.3), 5, { name: "Snow" });
  const snowball = new Group(), rolled = () => { snows.setMatrixAt(4, M.compose(snowball.position, snowball.quaternion, S.copy(snowball.scale).multiplyScalar(snowball.visible ? BIG : 0.001))); snows.instanceMatrix.needsUpdate = true; };
  const ball0 = { p: ballHome.clone(), v: new Vector3(), r: 0.3, gone: 0, rest: 0, held: false, shown: 1 };
  function roll(dir, speed) {
    if (ball0.rest > 0 || ball0.held || ball0.gone > 0) return;
    const d = flat(dir), s = clamp(speed ?? 2.5, 1, 6);
    ball0.rest = 0.25;
    ball0.v.x = d.x * s * 1.25; ball0.v.z = d.z * s * 1.25;
    sing("puff", { gain: 0.25, rate: 1.4 });
  }
  toys.push({ name: "snowball", at: ball0.p, r: 0.7, push: roll, tap: () => { if (ball0.p.y < ball0.r + 0.05) ball0.v.y = 3.5; roll(null, 2); } });
  function burst() {
    spray(ball0.p.x, ball0.p.y, ball0.p.z, 30, 0.13, 2.8, null, "#ffffff");
    sing("puff", { gain: 1 });
    ball0.gone = 2.5; ball0.v.set(0, 0, 0);
  }
  const axis = new Vector3();
  moving.push((dt, time) => {
    const b = ball0;
    b.rest -= dt;
    if (place.clear && b.gone <= 0 && !b.held && Math.hypot(b.p.x, b.p.z - 0.5) < 5) burst(); // It comes back at its own place.
    if (b.gone > 0) {
      snowball.visible = false;
      if ((b.gone -= dt) <= 0) { b.p.copy(ballHome); b.r = 0.3; b.shown = 0; }
      return;
    }
    snowball.visible = true;
    b.shown = Math.min(1, b.shown + dt * 1.5);
    if (!b.held) {
      b.v.y -= 12 * dt; b.p.addScaledVector(b.v, dt);
      if (b.p.y <= b.r) { b.p.y = b.r; if (b.thrown) { b.thrown = false; b.v.x *= 0.3; b.v.z *= 0.3; } if (b.v.y < -2) { spray(b.p.x, 0.1, b.p.z, 6, 0.07, 1, null, "#ffffff"); b.v.y *= -0.3; } else b.v.y = 0; const drag = Math.exp(-dt * 0.6); b.v.x *= drag; b.v.z *= drag; }
      const going = Math.hypot(b.v.x, b.v.z);
      if (going > 0.02) {
        b.r = Math.min(BIG, b.r + going * dt * 0.035);
        snowball.quaternion.premultiply(Q.setFromAxisAngle(axis.set(b.v.z, 0, -b.v.x).divideScalar(going), (going * dt) / b.r));
      }
      // Ice blocks, the arch, the igloo, the lamp, the trees: hard enough.
      let hit = keepIn(b.p, b.v, b.r, true);
      for (const o of blocks) if (!o.held && o.p.y < 1) { const dx = b.p.x - o.p.x, dz = b.p.z - o.p.z, d = Math.hypot(dx, dz); if (d < b.r + SIDE * 0.55 && d > 0.01) { const into = -(b.v.x * dx + b.v.z * dz) / d; if (into > 0) { hit = Math.max(hit, into); b.v.x += (1.6 * into * dx) / d; b.v.z += (1.6 * into * dz) / d; } } }
      if (hit > 1.3 && b.r > 0.36) burst(); // Still small, it only bounces.
    }
    const wiggle = !b.held && b.v.lengthSq() < 0.01 ? Math.sin(time * 16) * Math.max(0, Math.sin(time * 0.9)) ** 12 * 0.05 : 0;
    snowball.position.set(b.p.x + wiggle, b.p.y, b.p.z);
    snowball.scale.setScalar((b.r / BIG) * ease.back(b.shown));
  });

  // Icicles under the arch: each rings its own note; every third ring of one brings it down, and a new one grows.
  const spike = new Part().add(lathe([[0, -1], [0.035, -0.86], [0.085, -0.56], [0.08, -0.5], [0.14, -0.2], [0.13, -0.15], [0.19, 0, 0.04], [0, 0.04]]), P.icicle).build([0, 0, 0], 0);
  const six = icicleAt.map((top, i) => ({ top, long: 1.45 - i * 0.11, y: top.y, v: 0, rings: 0, grown: 1, fallen: false, rest: 0, flash: 0, swing: new Spring(0, 2.2, 0.08), at: top.clone() }));
  const icicles = many(spike, 6, { cast: false, name: "Ice" }), bright = new Color(), dim = new Color(), notes = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2];
  six.forEach((s, i) => {
    const ringIt = () => {
      if (s.rest > 0 || s.fallen || s.grown < 1) return;
      s.rest = 0.45; s.flash = 1; s.swing.kick(i % 2 ? 4 : -4);
      sing("icicle", { gain: 0.8, rate: notes[i] });
      if (++s.rings >= 3) { s.fallen = true; s.rings = 0; s.v = 0; }
    };
    toys.push({ name: "icicle", at: s.at, r: 0.36, push: ringIt, tap: ringIt });
  });
  moving.push((dt, time) => six.forEach((s, i) => {
    s.rest -= dt; s.flash = Math.max(0, s.flash - dt * 1.6);
    if (s.fallen) {
      s.v -= 13 * dt; s.y += s.v * dt;
      if (s.y - s.long < 0.02) { spray(s.top.x, 0.3, s.top.z, 14, 0.09, 1.6, null, ICE); sing("shatter", { gain: 0.8, rate: notes[i] }); s.fallen = false; s.y = s.top.y; s.grown = -0.25; }
    } else if (s.grown < 1) s.grown = Math.min(1, s.grown + dt * 0.3);
    if (!s.swing.still || time % 9 < dt * 1.5) { if (s.swing.still && Math.floor(time / 9) % 6 === i) s.swing.kick(1.5); s.swing.step(dt); }
    const g = Math.max(0.001, s.grown);
    set(icicles, i, s.top.x, s.y, s.top.z, 0, ARCH.turn, s.swing.x * 0.09, mix(0.5, 1, g), s.long * g, mix(0.5, 1, g));
    s.at.set(s.top.x, s.y - s.long * 0.45, s.top.z);
    icicles.setColorAt(i, bright.set("#c4e4f4").lerp(dim.set("#ffffff"), s.flash)); icicles.instanceColor.needsUpdate = true;
  }));

  // The seal in its hole.
  let [HX, HZ] = HOLES[0], which = 0;
  const ripple = put(new Part().add(ring(0.66, 0.6, 0.012, 0), { ...like(C.white, "#6fc3e0"), r: 0.2, g: 0.12 }).build([0, 0, 0], 0), { cast: false, name: "Water" });
  const seal = new Group();
  {
    const p = new Part();
    p.add(lathe([[0, -0.4], [0.62, -0.2, 0.3], [0.66, 0.35, 0.4], [0.42, 0.95, 0.4], [0.3, 1.25, 0.2], [0, 1.3]]), P.seal);
    p.add(ball(0.46), P.seal2, [0, 0.38, 0.25], [0, 0, 0], [0.95, 1.4, 0.9]);
    p.add(ball(0.43), P.seal, [0, 1.38, 0.06], [-14, 0, 0], [1, 0.95, 1]);
    for (const s of [-1, 1]) {
      p.add(ball(0.19), P.seal2, [s * 0.13, 1.3, 0.43], [0, 0, 0], [1, 0.82, 0.9]);
      p.add(ball(0.155), C.white, [s * 0.21, 1.57, 0.34]).add(ball(0.12), C.ink, [s * 0.215, 1.565, 0.43]).add(ball(0.045), C.lamp, [s * 0.175, 1.615, 0.535]);
      for (let i = 0; i < 3; i++) stick(p, [s * 0.2, 1.3 + i * 0.05 - 0.04, 0.57], [s * 0.7, 1.17 + i * 0.16, 0.54], 0.017, C.white);
    }
    p.add(ball(0.09), C.ink, [0, 1.41, 0.6], [0, 0, 0], [1.3, 0.85, 0.8]);
    for (const [x, y, z, r] of [[0.22, 1.75, 0.02, 0.08], [-0.12, 1.77, 0.1, 0.05], [-0.42, 0.9, 0.12, 0.09], [0.48, 0.55, 0.3, 0.07], [-0.5, 0.45, 0.32, 0.06]]) p.add(ball(r), P.spot, [x, y, z]);
    put(p.build([0, 0, 0], 0.5), { to: seal, name: "Seal", cast: false });
    seal.scale.setScalar(1.25);
    group.add(seal);
  }
  const paddles = many(new Part().add(plate([[-0.09, 0, 0.07], [0.09, 0, 0.07], [0.22, -0.55, 0.16], [0.0, -0.66, 0.12], [-0.2, -0.52, 0.14]], 0.11, 0.045, { rim: 1, steps: 2 }), P.seal).build([0, 0, 0], 0), 2, { name: "Seal", cast: false });
  const sl = { state: "under", t: 0, y: -2.4, cool: 1.5, got: null, claps: 0, at: new Vector3(HX, 0.5, HZ) };
  const nose = () => V.set(HX + Math.sin(seal.rotation.y) * 0.62 + Math.sin(seal.rotation.z) * -1.8, sl.y + 1.9, HZ + Math.cos(seal.rotation.y) * 0.62);
  function peek() {
    if (sl.state !== "under") return;
    // Each time out of another hole; while he reads, only out of the one at the edge.
    if (sl.y < -2.5) {
      which = place.clear ? 0 : (which + 1) % 3;
      if (!place.clear && place.he && Math.hypot(place.he.x - HOLES[which][0], place.he.z - HOLES[which][1]) < 2.8) which = (which + 1) % 3;
      [HX, HZ] = HOLES[which]; sl.at.set(HX, 0.5, HZ);
    }
    sl.state = "peek"; sl.t = 0; sing("splash", { gain: 0.3, rate: 1.4 }); spray(HX, 0.1, HZ, 6, 0.06, 1.1, null, WET); }
  toys.push({ name: "seal", at: sl.at, r: 1.4, push: peek, tap: peek });
  const from = new Vector3(), goal = new Vector3();
  moving.push((dt, time) => {
    sl.t += dt; sl.cool -= dt;
    // Anything that comes to the edge of the hole is caught.
    if ((sl.state === "under" || sl.state === "peek") && sl.cool <= 0) {
      // Only what is moving: a block that was left lying there is not fetched again and again.
      const near = (o) => Math.hypot(o.p.x - HX, o.p.z - HZ) < 2 && o.v.x * o.v.x + o.v.z * o.v.z > 0.2;
      const what = ball0.gone <= 0 && near(ball0) ? ball0 : blocks.find((b) => b.state === "loose" && near(b));
      if (what) { sl.got = what; what.held = true; from.copy(what.p); sl.state = "catch"; sl.t = 0; sing("splash", { gain: 1 }); spray(HX, 0.2, HZ, 22, 0.09, 2, null, WET); }
    }
    let want = -2.8, turn = 0.15, tilt = 0, clap = 0;
    const got = sl.got, size = got === ball0 ? ball0.r : SIDE / 2;
    if (sl.state === "under") {
      // Now and then it looks up by itself.
      // He comes close to the hole: up it looks from another one.
      if (!place.clear && place.he && sl.cool <= 0 && Math.hypot(place.he.x - HX, place.he.z - HZ) < 2.6) { peek(); sl.cool = 3.5; sing("seal", { gain: 0.5, rate: 1.3 }); }
      if (time % 13 > 12.98 - dt && sl.cool <= 0) peek();
    } else if (sl.state === "peek") { want = -0.75; turn = Math.sin(sl.t * 2.4) * 0.7; if (sl.t > 2.6) { sl.state = "under"; spray(HX, 0.1, HZ, 4, 0.05, 0.8, null, WET); } }
    else if (sl.state === "catch") { want = 0.05; turn = 0; if (sl.t > 0.75) { sl.state = "balance"; sl.t = 0; sing("seal", { gain: 0.5, rate: 1.15 }); } }
    else if (sl.state === "balance") { want = 0.12; tilt = Math.sin(sl.t * 5.5) * 0.09 * (1 - sl.t / 2.6); turn = Math.sin(sl.t * 2.2) * 0.12; if (sl.t > 2) { sl.state = "throw"; sl.t = 0; } }
    else if (sl.state === "throw") {
      want = sl.t < 0.18 ? -0.2 : 0.35;
      if (sl.t > 0.25 && got) {
        // Back onto the ice between him and the middle.
        if (place.clear) goal.set(between(-7.5, -6), size, between(-1.5, 0)); else goal.set(between(-1.2, 0.8), size, between(0.2, 2.2));
        const T = 0.9, g = got === ball0 ? 12 : 14;
        got.v.set((goal.x - got.p.x) / T, (goal.y - got.p.y) / T + (g * T) / 2, (goal.z - got.p.z) / T);
        got.held = false; got.rest = 0.6; got.thrown = true;
        if (got !== ball0) { got.w.set(between(-5, 5), between(-4, 4), between(-5, 5)); still = 0; }
        sl.got = null; sl.cool = 4.5; sing("seal", { gain: 0.9 });
      }
      if (sl.t > 0.7) { sl.state = "clap"; sl.t = 0; sl.claps = 0; }
    } else {
      want = 0.15; turn = Math.sin(sl.t * 3) * 0.2;
      clap = Math.abs(Math.sin(sl.t * PI * 3));
      if (sl.claps < 4 && sl.t * 3 > sl.claps + 0.95) { sl.claps++; sing("clap", { gain: 0.7, rate: 1.1 }); }
      if (sl.t > 1.6) { sl.state = "under"; sing("splash", { gain: 0.5, rate: 1.2 }); spray(HX, 0.15, HZ, 12, 0.08, 1.4, null, WET); }
    }
    sl.y += (want - sl.y) * Math.min(1, dt * (want > sl.y ? 11 : 7));
    seal.position.set(HX, sl.y, HZ); seal.rotation.set(0, turn, tilt);
    seal.visible = sl.y > -1.9; paddles.visible = seal.visible && sl.y > -0.6;
    if (sl.got) {
      const g = sl.got, top = nose(), k = sl.state === "catch" ? ease.inOut(clamp((sl.t - 0.2) / 0.55)) : 1;
      top.y += size + 0.02;
      g.p.lerpVectors(from, top, k); g.p.y += Math.sin(k * PI) * 1.3;
      if (sl.state === "throw") g.p.y -= Math.sin(clamp(sl.t / 0.25) * PI) * 0.25;
      if (g !== ball0) { g.state = "loose"; g.q.setFromEuler(E.set(Math.sin(sl.t * 5) * 0.12, turn + sl.t * 0.8, tilt * 2)); turned(cubes, blocks.indexOf(g), g.p, g.q); } else snowball.position.copy(g.p);
    }
    for (const s of [-1, 1]) {
      // Flippers at its sides; they meet in front to clap.
      const out = clap ? mix(1.05, -0.3, clap) : 0.55 + Math.sin(time * 2 + s) * 0.08, a = turn, x = s * 0.65, z = clap ? 0.62 : 0.25;
      set(paddles, s > 0 ? 1 : 0, HX + x * Math.cos(a) + z * Math.sin(a), sl.y + 0.85, HZ - x * Math.sin(a) + z * Math.cos(a), clap ? -0.5 : -0.1, a, s * out, seal.visible && sl.y > -0.6 ? 1.25 : 0.001);
    }
    sl.at.set(HX, Math.max(0.3, sl.y + 1), HZ);
    const k = (time * 0.45) % 1;
    ripple.position.set(HX, 0.03, HZ); ripple.scale.set(0.35 + k * 1.15, 1, 0.35 + k * 1.15); ripple.visible = k < 0.9 && sl.state !== "under";
  });

  // ---------- in front of him ----------
  CRACKS.forEach(([x, z], i) => {
    let rest = 0;
    here("crack", x, z, 0.8, () => { if (rest > 0) return; rest = 1.2; sing("crack", { gain: 0.45, rate: 1.3 + i * 0.25 }); spray(x, 0.05, z, 9, 0.05, 1.4, null, ICE); });
    moving.push((dt) => void (rest -= dt));
  });
  // Blue spots that shine up out of the ice, and flare when he runs over them.
  SPOTS.forEach(([x, z, k], i) => {
    let rest = 0;
    here("spot", x, z, k + 0.2, () => { if (rest > 0) return; rest = 0.8; sing("chime", { gain: 0.5, rate: 0.9 + i * 0.12 }); spray(x, 0.1, z, 10, 0.05, 1, null, ICE); });
    moving.push((dt) => void (rest -= dt));
  });
  // Soft drifts: he drives through one and the snow flies, and slowly it gathers again.
  const DRIFTS = [[1.2, 3.5, 0.65], [-0.6, 6.2, 0.85], [4.5, 3.6, 0.65], [-4.6, 5.8, 0.9]];
  DRIFTS.forEach(([x, z, k], i) => {
    let full = 1;
    here("drift", x, z, k, () => { if (full < 0.8) return; full = 0.12; sing("puff", { gain: 0.6, rate: 0.9 + i * 0.1 }); spray(x, 0.2, z, 34, 0.13, 2.4, null, "#ffffff"); });
    moving.push((dt, time) => { full = Math.min(1, full + dt * 0.18); set(snows, i, x, 0, z, 0, i * 1.9, 0, k * (1.15 - full * 0.15), k * 0.55 * full * (1 + 0.03 * Math.sin(time * 1.3 + i)), k * (1.15 - full * 0.15)); });
  });
  // Three small penguins. When he comes, down on their bellies and away; when he has gone, home again.
  const down = new Part();
  down.add(ball(0.3), P.down, [0, 0.36, 0], [0, 0, 0], [1, 1.15, 0.95]).add(ball(0.2), C.white, [0, 0.32, 0.14], [0, 0, 0], [0.95, 1.15, 0.85]).add(ball(0.24), C.ink, [0, 0.8, 0.02]).add(ball(0.17), C.white, [0, 0.77, 0.12], [0, 0, 0], [1.1, 0.9, 0.75]).add(lathe([[0, 0], [0.065, 0], [0, 0.14]]), C.orange, [0, 0.74, 0.24], [90, 0, 0]);
  for (const e of [-1, 1]) down.add(ball(0.075), C.white, [e * 0.095, 0.85, 0.215]).add(ball(0.048), C.ink, [e * 0.095, 0.85, 0.275]).add(ball(0.018), C.lamp, [e * 0.08, 0.87, 0.32]).add(ball(0.1), C.orange, [e * 0.13, 0.04, 0.1], [0, 0, 0], [0.8, 0.45, 1.3]).add(ball(0.13), P.down, [e * 0.3, 0.4, 0], [0, 0, e * 20], [0.35, 1.2, 0.7]);
  const small = many(down.build([0, 0, 0], 0), 3, { name: "Penguin" });
  [[-0.9, 4.5], [0.9, 5.4], [-3.7, 4.2]].forEach(([x, z], i) => {
    const c = { at: new Vector3(x, 0.4, z), v: new Vector3(), lie: 0, yaw: 0, face: 0, sliding: 0 };
    const off = (dir) => {
      if (c.sliding > 0) return;
      const a = place.he ? c.at.x - place.he.x : 0, b = place.he ? c.at.z - place.he.z : 0, side = a || dir?.x || (i - 1) || 1, d = Math.hypot(a, b) || 1;
      c.v.set(Math.sign(side) * 3.6, 0, (b / d) * 1.8 + 0.4); c.sliding = 1.4; sing("slide", { gain: 0.5, rate: 1.3 + i * 0.15 });
    };
    toys.push({ name: "babypenguin", at: c.at, r: 0.5, soft: true, still: true, push: off, tap: off });
    moving.push((dt, time) => {
      const home = place.clear ? [-7.4, 2.6 + i * 1.3] : [x, z];
      if (!place.clear && near(c.at.x, c.at.z) < 1.9) off();
      if (c.sliding > 0) {
        c.sliding -= dt;
        c.at.x = clamp(c.at.x + c.v.x * dt, -6, 6); c.at.z = clamp(c.at.z + c.v.z * dt, 1.5, 8.5); c.v.multiplyScalar(Math.exp(-dt * 1.6));
        c.yaw = Math.atan2(c.v.x, c.v.z);
        if (c.sliding <= 0) sing("peep", { gain: 0.5, rate: 1.5 + i * 0.1 });
      }
      // Home it waddles when the way is clear.
      const dx = home[0] - c.at.x, dz = home[1] - c.at.z, d = Math.hypot(dx, dz), walk = c.sliding <= 0 && d > 0.05 && (place.clear || near(home[0], home[1]) > 2.6);
      if (walk) { const go = Math.min(d, dt * (place.clear ? 2.6 : 1.1)); c.at.x += (dx / d) * go; c.at.z += (dz / d) * go; c.yaw = Math.atan2(dx, dz); }
      c.lie += ((c.sliding > 0.25 ? 1 : 0) - c.lie) * Math.min(1, dt * 9);
      const want = c.sliding > 0 || walk ? c.yaw : Math.sin(time * 0.8 + i * 2) * 0.7;
      c.face += Math.atan2(Math.sin(want - c.face), Math.cos(want - c.face)) * Math.min(1, dt * 9); // It turns, it never flips.
      const face = c.face, sway = walk ? Math.sin(time * 10 + i) * 0.2 : Math.sin(time * 1.6 + i * 2) * 0.05, back = c.lie * 0.45;
      set(small, i, c.at.x - Math.sin(face) * back, c.lie * 0.26, c.at.z - Math.cos(face) * back, c.lie * 1.45, face, sway, 1);
    });
  });

  moving.push(rolled);
  wake("#ffffff");

  Object.assign(place, {
    light: {
      sky: ["#7cc0f0", "#dff2fd"], ground: "#c4e2fa", sun: ["#ffe2b4", 2.7, [-0.66, 0.42, 0.55]],
      lamps: [[[0.25, 0.75, 0.62], 4, 1.1], [[-0.85, 0.16, -0.5], 2.2, 1.6], [[0.9, 0.3, 0.3], 2.2, 1.2], [[0.45, 0.12, -0.9], 1.2, 1.2]],
      shade: 13,
    },
    floor: { size: 9, high, grip: 0.25, mark: "#bfe6ff", dust: "#f2fbff" },
    air: { loop: "wind", gain: 0.14 },
    gate: [1.4, -6.9],
    rest: [...HOLES.map(([x, z]) => ({ x, z, r: 1.3 })), { x: PILE[0], z: PILE[1], r: 1.8 }], // Where the truck never comes to stand: the holes and the heap.
    // Where a standing robot must not be: the arch with what is under it, the igloo and its door, the lamp, the snowman, the sled, the firs.
    solid: [
      ...[-1, -0.5, 0, 0.5, 1].map((k) => ({ x: ARCH.x + Math.cos(ARCH.turn) * k * HALF, z: ARCH.z - Math.sin(ARCH.turn) * k * HALF, r: 1.1 })),
      { x: IGLOO[0], z: IGLOO[1], r: 3 }, { x: IGLOO[0] - 1.8, z: IGLOO[1] + 2.4, r: 1.4 }, { x: LAMP[0], z: LAMP[1], r: 0.7 },
      { x: -9.4, z: -7.4, r: 1.2 }, { x: 9.3, z: 6.2, r: 1.3 }, { x: -12.6, z: 3.2, r: 1.5 }, { x: 12.8, z: 2.4, r: 1.5 },
    ],
    spots: { start: [0, 0, 0], blocks: [PILE[0], 0, PILE[1] + 2], penguins: [5.7, 0, -0.7], snowball: [ballHome.x, 0, ballHome.z], arch: [ARCH.x, 0, ARCH.z], hole: [HX, 0, HZ] },
  });
  place.step(0, 0);
  return place;
};
