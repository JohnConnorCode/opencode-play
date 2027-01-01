/* The moon: grey ground with craters and their rims, a black sky full of stars with the earth large in it, a landed rocket, a greenhouse under glass,
   and dust that falls slowly. Bright and clean, never gloomy. What stands still is moon-land.js; here is the sky and what moves. Front is +z.
   Only here: the springboard crater. He drives in and is thrown high (the game gives place.fling).

   Sounds (place.sing): tick (the countdown), rumble, jet, thud, whoosh, pulse, ting, servo, whirr, horn, yip, bloop, ding (a tone for each
   crystal), knock, flap, boing, chime, pop. */
import { Color, Group, Vector3 } from "../engine/three.js";
import { C, like } from "../engine/colors.js";
import { Part, ball, box, can, lathe, lump, plate, ring, star, rect } from "../engine/shape.js";
import { Spring, clamp, ease, mix } from "../engine/move.js";
import { unlit } from "../engine/paint.js";
import { outside, painted } from "./outside.js";
import { BX, BZ, CRYSTALS, DUSTY, FX, FZ, PX, PZ, RX, RZ, SX, SZ, high, land, smooth } from "./moon-land.js";

const PI = Math.PI, TAU = PI * 2;
const green = like(C.green, "#6fdd5a"), green2 = like(C.leaf, "#48b542"), white = like(C.white, "#f8f9fc"), steel = like(C.steel, "#c8d0dc"), navy = like(C.navy, "#24406e"), tyre = like(C.rubber, "#2a3346"), lit = { ...like(C.warm, "#ffd86a"), g: 1 }, glass = { ...like(C.teal, "#7fe3ff"), r: 0.05, g: 0.55 };
const eye = (p, x, y, z, r) => p.add(ball(r), C.white, [x, y, z]).add(ball(r * 0.62), C.ink, [x, y, z + r * 0.6]).add(ball(r * 0.2), C.white, [x + r * 0.22, y + r * 0.24, z + r * 1.12]);

/** A small friendly moon person, feet at 0, front to +z, about 1.4 high. */
export function person() {
  const p = new Part();
  p.add(lathe([[0, 0.12], [0.3, 0.14, 0.12], [0.24, 0.55, 0.2], [0, 0.66]]), green).add(ball(0.42), green, [0, 0.92, 0], [0, 0, 0], [1.12, 0.92, 1]);
  for (const s of [-1, 1]) {
    eye(p, s * 0.19, 1.0, 0.32, 0.15);
    p.add(ball(0.13), green2, [s * 0.16, 0.09, 0.06], [0, 0, 0], [1, 0.65, 1.3]).add(ball(0.09), green2, [s * 0.36, 0.42, 0.08], [0, 0, s * 35], [0.8, 1.7, 0.8]);
    p.add(can(0.03, 0.34, 0), green2, [s * 0.24, 1.38, 0], [0, 0, -s * 24]).add(ball(0.085), C.yellow, [s * 0.31, 1.54, 0]);
  }
  p.add(ring(0.14, 0.1, 0.03, 0.01, undefined, 0.4, -0.2), C.ink, [0, 0.84, 0.39], [90, 0, 0]);
  return p;
}

// Two painted sheets as one.
function joined(a, b) {
  const g = a.clone(), from = a.attributes.position.count;
  for (const name of Object.keys(a.attributes)) { const x = a.attributes[name].array, y = b.attributes[name].array, all = new x.constructor(x.length + y.length); all.set(x); all.set(y, x.length); g.setAttribute(name, new a.attributes[name].constructor(all, a.attributes[name].itemSize)); }
  g.setIndex([...a.index.array, ...[...b.index.array].map((i) => i + from)]);
  return g;
}

export default (stage, shapes = land()) => {
  const k = outside(stage, shapes, { high, day: null, clouds: 0, pull: 1.7, seed: 7, own: ["Rocket", "Flag"] });
  const { place, group, moving, toys, sing, near, random, between, put, many, set, spray, wake, here, kick } = k;
  const col = new Color();
  const toy = (name, at, r, act, more) => { const t = { name, at: at.isVector3 ? at : new Vector3(...at), r, tap: () => act(), push: (dir, speed) => act(dir, speed), ...more }; toys.push(t); return t; };

  // ---------- the sky: stars, some of which twinkle ----------
  const STARS = 200, stars = many(new Part().add(ball(0.8, 6), C.white).build([0, 0, 0], 0), STARS + 5, { cast: false, deaf: true, paint: unlit() }) /* The last five are the lamps of the rocket's pad. */, sky = [...Array(STARS)].map((_, i) => {
    const a = PI + (random() - 0.5) * (i < 160 ? 2.4 : TAU), e = between(-0.22, i < 160 ? 0.08 : 0.6), s = { x: Math.sin(a) * 140 * Math.cos(e), y: Math.sin(e) * 140, z: Math.cos(a) * 140 * Math.cos(e), size: random() < 0.1 ? between(0.45, 0.65) : between(0.13, 0.3) };
    stars.setColorAt(i, col.set(["#ffffff", "#ffffff", "#bfe2ff", "#ffe9a8"][i % 4]));
    set(stars, i, s.x, s.y, s.z, 0.8, i, 0.6, s.size);
    return s;
  });
  moving.push((dt, time) => { for (let i = 0; i < STARS; i += 7) { const s = sky[i]; set(stars, i, s.x, s.y, s.z, 0.8, i, 0.6, s.size * (1 + 0.7 * Math.max(0, Math.sin(time * 2.3 + i)))); } });

  // ---------- the earth: blue seas, green lands, white clouds, lit from the left, air round its edge ----------
  const R = 6, COLS = 48, ROWS = 28, sea = new Color("#1258c8"), isle = new Color("#2f9a3c"), sand = new Color("#e8d38a"), white_ = new Color("#ffffff"), air = new Color("#6fb4ff"), sun = new Vector3(-0.6, 0.45, 0.65).normalize(), n = new Vector3();
  const earth = put(painted(COLS, ROWS, (i, j) => { const a = (i / COLS) * TAU, e = (j / ROWS - 0.5) * PI; return [Math.sin(a) * Math.cos(e) * R, Math.sin(e) * R, Math.cos(a) * Math.cos(e) * R]; }, (c, p) => {
    n.fromArray(p).normalize();
    const a = Math.sin(n.x * 3.4 + 1 + Math.sin(n.y * 2.3)) * Math.sin(n.y * 4.1 + 2) + Math.sin(n.z * 3.7 + n.x * 2) * 0.6 + Math.sin(n.x * 9 + n.y * 7 + n.z * 8) * 0.2;
    const w = Math.sin(n.y * 11 + Math.sin(n.x * 4 + n.z * 3) * 2.4) * Math.sin(n.z * 5 + n.x * 4 + 1);
    c.copy(sea);
    if (a > 0.42) c.copy(isle).lerp(sand, smooth(a, 0.8, 1.2));
    c.lerp(white_, smooth(w, 0.5, 0.95) * 0.85).lerp(white_, smooth(Math.abs(n.y), 0.86, 0.95)).multiplyScalar(0.3 + 0.8 * clamp(n.dot(sun) + 0.15)).lerp(air, clamp(1 - Math.abs(n.z) * 2.6) * 0.6);
    return 1;
  }), { cast: false, paint: unlit() });
  earth.position.set(-8.4, -2, -43);
  const happy = new Spring(0, 1.6, 0.25);
  moving.push((dt) => { const s = happy.step(dt); earth.rotation.y += dt * (0.08 + Math.abs(s) * 2.5); earth.scale.setScalar(1 + s * 0.08); });
  toy("earth", earth.position, R + 0.3, () => { happy.kick(3); sing("chime", { gain: 0.7 }); }, { soft: true });

  // ---------- the greenhouse's glass, and the lamps in it that breathe ----------
  const dome = put(new Part().add(lathe([[2.36, 0], [2.18, 0.9], [1.67, 1.67], [0.9, 2.18], [0, 2.36]]), white).build([0, 0, 0], 0), { cast: false, deaf: true, paint: stage.paint.glass });
  dome.position.set(BX, high(BX, BZ) + 0.4, BZ); dome.receiveShadow = false;
  let hum = 0;
  toy("base", [BX, 1.6, BZ], 2.3, () => { if (hum > 0) return; hum = 1; kick(BX, BZ); sing("pulse", { gain: 0.6 }); spray(BX, 1.8, BZ, 14, 0.09, 0.9, null, "#8dff8a"); });
  moving.push((dt) => { hum = Math.max(0, hum - dt); dome.scale.setScalar(1 + Math.sin(hum * 12) * 0.035 * hum); });

  // ---------- the two flags, one cloth of both ----------
  const cloth = painted(18, 10, (i, j) => [FX + 0.07 + (i / 18) * 1.7, 3.2 - (j / 10) * 1.1, FZ], (c, p, i, j) => (c.set(Math.hypot((i - 7) * 0.094, (j - 5) * 0.11) < 0.34 ? "#ffcb2e" : j === 0 || j === 10 ? "#fff0d4" : "#ff6a1f"), [0.6, 0.15]));
  const pennant = painted(12, 6, (i, j) => [PX + 0.05 + (i / 12) * 0.95, 1.45 - (j / 6) * 0.55 * (1 - (i / 12) * 0.3) - (i / 12) * 0.08, PZ], (c, p, i, j) => (c.set(j === 2 || j === 3 ? "#ffcb2e" : "#2fc4b2"), [0.6, 0.2]));
  for (const g of [cloth, pennant]) g.setIndex([...g.index.array, ...g.index.array.slice().reverse()]);
  const flags = put(joined(cloth, pennant), { name: "Flag" });
  const split = cloth.attributes.position.count;
  let wave = 0, flutter = 0;
  toy("flag", [FX + 0.8, 2.6, FZ], 0.8, () => { if (wave > 2) return; wave = 3; sing("flap", { gain: 0.6 }); });
  here("pennant", PX, PZ, 0.7, () => { if (flutter > 2) return; flutter = 3; sing("flap", { gain: 0.6, rate: 1.4 }); });
  moving.push((dt, time) => {
    wave = Math.max(0, wave - dt); flutter = Math.max(0, flutter - dt);
    const a = flags.geometry.attributes.position.array, big = 0.05 + wave * 0.09, small = 0.06 + flutter * 0.07;
    for (let i = 0; i < a.length; i += 3) {
      if (i < split * 3) { const u = (a[i] - FX - 0.07) / 1.7; a[i + 2] = FZ + Math.sin(u * 8.5 - time * 9) * big * u; } else { const u = (a[i] - PX) / 0.95; a[i + 2] = PZ + Math.sin(u * 7 - time * 9) * small * u; }
    }
    flags.geometry.attributes.position.needsUpdate = true;
  });
  // ---------- the rocket ----------
  const rocket = new Group(), ship = new Group();
  {
    const q = new Part("Rocket");
    q.add(lathe([[0, 0.55], [0.5, 0.55, 0.1], [0.72, 1.5, 0.6], [0.66, 2.8, 0.5], [0, 3.2]]), white).add(lathe([[0.66, 2.8], [0.5, 3.4, 0.3], [0, 4.1]]), C.red).add(ball(0.11), lit, [0, 4.14, 0]);
    for (const y of [1.15, 2.72]) q.add(ring(y > 2 ? 0.7 : 0.69, 0.6, 0.14, 0.05), C.red, [0, y, 0]);
    q.add(ring(0.33, 0.24, 0.14, 0.05), steel, [0, 2.15, 0.68], [90, 0, 0]).add(can(0.26, 0.08, 0.03), glass, [0, 2.15, 0.68], [90, 0, 0]);
    for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 1.05, fin = plate([[0, 0, 0.08], [0.72, -0.42, 0.12], [0.68, 0.3, 0.2], [0, 1.15, 0.1]], 0.16, 0.06); q.add(fin, C.red, [Math.sin(a) * 0.5, 0.62, Math.cos(a) * 0.5], [0, (a * 180) / PI - 90, 0]); }
    q.add(lathe([[0, 0.3], [0.42, 0.3, 0.04], [0.3, 0.58, 0.04], [0, 0.58]]), steel);
    put(q.build([0, 0, 0], 0.6), { to: ship, name: "Rocket" });
  }
  const flame = (() => {
    const q = new Part().add(lathe([[0, -1.7], [0.26, -0.8, 0.3], [0.34, -0.25, 0.2], [0.24, 0.05], [0, 0.05]]), like(C.orange, "#ff7a1f")).add(lathe([[0, -1], [0.17, -0.4, 0.2], [0.18, 0.06], [0, 0.06]]), like(C.yellow, "#ffe36a"));
    const m = put(q.build([0, 0, 0], 0), { cast: false, deaf: true, paint: unlit() });
    m.position.y = 0.35; m.visible = false; ship.add(m);
    return m;
  })();
  ship.position.set(0, 0.2, 0); rocket.add(ship); rocket.position.set(RX, 0, RZ); group.add(rocket);
  const lamp = (i, on) => { set(stars, STARS + i, RX - 1 + i * 0.5, 0.48, RZ + 1.62 - (i - 2) ** 2 * 0.14, 0, 0, 0, on ? 0.26 : 0.17); stars.setColorAt(STARS + i, col.set(on ? "#7dff6a" : "#8a3a3a")); stars.instanceColor.needsUpdate = true; };
  for (let i = 0; i < 5; i++) lamp(i, false);
  let flying = -1, shining = 0;
  const rocketAt = new Vector3(RX, 2, RZ);
  const launch = () => { if (flying >= 0) return; flying = 0; shining = 0; sing("tick", { gain: 0.8 }); };
  toy("rocket", rocketAt, 1.3, launch);
  moving.push((dt, time) => {
    if (flying < 0) return;
    const was = flying;
    flying += dt;
    // Five lamps, one after the other, then fire and away.
    const count = Math.min(5, Math.floor(flying / 0.55) + 1);
    while (shining < count) { lamp(shining, true); if (shining) sing("tick", { gain: 0.8, rate: 1 + shining * 0.09 }); shining++; }
    const t = flying - 3, T = 7;
    if (t > -1.2 && was - 3 <= -1.2) sing("rumble", { gain: 0.9 });
    if (t > 0 && was - 3 <= 0) { sing("jet", { gain: 0.9 }); stage.jolt?.(0.3); }
    ship.position.x = t < 0 && t > -1.2 ? Math.sin(time * 60) * 0.05 : 0;
    flame.visible = t > -0.6 && t < T - 0.25;
    flame.scale.set(1, (t < 0 ? 0.4 : 1) + Math.sin(time * 37) * 0.18, 1);
    if (flame.visible && random() < 0.6) spray(rocket.position.x + ship.position.x, Math.max(0.4, rocket.position.y + ship.position.y), rocket.position.z, 1, 0.3, 1.2, null, "#f4f0ff");
    if (t > 0 && t < T) {
      // Up, round in a wide loop, and down on the same spot, gently at both ends.
      const k = ease.inOut(t / T), round = k * TAU, up = Math.sin(k * PI);
      rocket.position.set(RX + Math.sin(round) * 5 * up, up * 6.5, RZ - (1 - Math.cos(round)) * 1.6);
      ship.rotation.z = -Math.cos(round) * up * up * 0.9;
      ship.rotation.y = k * TAU * 2;
    } else if (t >= T) {
      flying = -1;
      rocket.position.set(RX, 0, RZ); ship.rotation.set(0, 0, 0); flame.visible = false;
      for (let i = 0; i < 5; i++) lamp(i, false);
      sing("thud", { gain: 0.8 });
      spray(RX, 0.4, RZ, 16, 0.26, 3, null, "#e6e9f4");
    }
    rocketAt.set(rocket.position.x, rocket.position.y + 2.2, rocket.position.z);
  });

  // ---------- the little buggy, driving by itself ----------
  const buggy = new Group();
  {
    const q = new Part("Car");
    q.add(box(1.25, 0.32, 1.9, 0.12, 2), C.yellow, [0, 0.62, 0]).add(box(0.85, 0.42, 0.6, 0.14, 2), white, [0, 0.95, 0.45]).add(box(0.7, 0.3, 0.06, 0.02, 1), glass, [0, 1, 0.77]);
    q.add(box(0.7, 0.12, 0.5, 0.05, 1), navy, [0, 0.84, -0.35]).add(box(0.7, 0.55, 0.12, 0.05, 1), navy, [0, 1.1, -0.62]);
    for (const s of [-1, 1]) {
      q.add(ball(0.12), lit, [s * 0.34, 0.68, 0.98]).add(box(0.34, 0.09, 0.6, 0.04, 1), C.orange, [s * 0.74, 0.82, 0.68]).add(box(0.34, 0.09, 0.6, 0.04, 1), C.orange, [s * 0.74, 0.82, -0.68]);
      for (const z of [-0.68, 0.68]) q.add(ring(0.36, 0.18, 0.28, 0.08), tyre, [s * 0.74, 0.36, z], [0, 0, 90]).add(can(0.2, 0.3, 0.04), steel, [s * 0.74, 0.36, z], [0, 0, 90]);
    }
    q.add(can(0.035, 0.9, 0), steel, [-0.45, 1.2, -0.8]).add(ball(0.1), C.red, [-0.45, 1.68, -0.8]);
    put(q.build([0, 0, 0], 0.6), { to: buggy, name: "Car" });
  }
  group.add(buggy);
  const drive = { a: 0, pace: 1, hop: new Spring(0, 2.6, 0.25), at: new Vector3(), yaw: 0, park: 0 };
  toy("buggy", drive.at, 1.2, () => { if (drive.hop.v > 1) return; drive.hop.kick(5); drive.pace = 3; sing("horn", { gain: 0.5, rate: 1.7 }); });
  moving.push((dt) => {
    drive.pace += (1 - drive.pace) * Math.min(1, dt * 0.8);
    drive.park += ((place.clear ? 1 : 0) - drive.park) * Math.min(1, dt * 1.5);
    const go = dt * 0.34 * drive.pace * (1 - drive.park);
    drive.a += go;
    const x = mix(7.1 + Math.cos(drive.a) * 1.7, 9.4, drive.park), z = mix(-2.6 + Math.sin(drive.a) * 2.4, -2.6, drive.park), y = high(x, z) + Math.abs(drive.hop.step(dt)) * 0.7;
    drive.yaw = Math.atan2(-Math.sin(drive.a) * 1.7, Math.cos(drive.a) * 2.4);
    buggy.position.set(x, y, z); buggy.rotation.y = drive.yaw;
    drive.at.set(x, y + 0.7, z);
  });

  // ---------- two moon people who peep out of craters ----------
  const people = many(person().build([0, 0, 0], 0), 2, { name: "Moon" });
  [[-7.6, 1.6], [4.7, -4.9]].forEach(([x, z], i) => {
    const who = { t: 3 + i * 3.4, up: new Spring(0, 1.5, 0.5), wave: 0, at: new Vector3(x, 0.3, z) };
    toy("moonperson", who.at, 0.9, () => { if (who.wave > 0.5) return; who.wave = 1.8; who.t = 0; who.up.to = 1; sing("yip", { gain: 0.7, rate: 1.3 + i * 0.2 }); });
    moving.push((dt, time) => {
      who.wave -= dt;
      const t = (who.t += dt) % 8, shy = near(x, z) < 2.4 && who.wave <= 0;
      const out = who.wave > 0 || (t < 3.4 && !shy);
      if (out && !who.up.to) sing("bloop", { gain: 0.25, rate: 1.4 });
      who.up.to = out ? 1 : 0;
      const k = who.up.step(dt), y = high(x, z) - 1.55 + k * 1.55 + (who.wave > 0 ? Math.abs(Math.sin(who.wave * 9)) * 0.45 : 0);
      who.at.y = y + 0.9;
      set(people, i, x, y, z, 0, (i ? -0.4 : 0.5) + Math.sin(time * 1.3 + i) * 0.35, who.wave > 0 ? Math.sin(time * 12) * 0.22 : Math.sin(time * 2 + i) * 0.05, 1.1);
    });
  });

  // ---------- crystals, a tone each ----------
  const gem = new Part();
  for (const [x, z, h, r, lean] of [[0, 0, 1.45, 0.27, 0], [0.34, 0.12, 0.9, 0.2, -22], [-0.3, 0.16, 0.75, 0.18, 26], [0.02, -0.3, 1, 0.19, 8]]) gem.add(lathe([[0, 0], [r, 0], [r, h * 0.72], [0, h]]), { ...C.white, r: 0.08, g: 0.22 }, [x, 0, z], [0, 0, lean]);
  const crystals = many(gem.build([0, 0, 0], 0), 5, { name: "Rock" });
  CRYSTALS.forEach(([x, z, colour, rate], i) => {
    const hum = new Spring(0, 3, 0.14), base = new Color(colour);
    let rest = 0, glow = 0;
    toy("crystal", [x, 0.7, z], 0.7, () => { if (rest > 0) return; rest = 0.4; glow = 1; hum.kick(7); sing("ding", { gain: 0.8, rate }); spray(x, 1.3, z, 10, 0.09, 1.6, null, colour); });
    moving.push((dt, time) => {
      rest -= dt; glow = Math.max(0, glow - dt * 0.8);
      const k = hum.step(dt);
      set(crystals, i, x, high(x, z) - 0.05, z, k * 0.04, i * 1.3, k * 0.06, 1, 1 + k * 0.12 + glow * 0.15, 1);
      crystals.setColorAt(i, col.copy(base).multiplyScalar(0.9 + 0.12 * Math.sin(time * 2 + i * 1.7) + glow * 1.6)); crystals.instanceColor.needsUpdate = true;
    });
  });

  // ---------- round stones that float off and come bouncing back ----------
  const SPOTS = [[-6.8, -2.4, 0.5], [-7.4, 6.2, 0.6], [-3.8, 7.3, 0.42], [7.8, 6.8, 0.55], [-9.4, 0, 0.45], [2.8, -10, 0.55], [3.6, -5.6, 0.36]];
  const stones = many(new Part().add(lump(1, { seg: 20, swell: 0.22, seed: 3 }), C.white).build([0, 0, 0], 0), SPOTS.length, { name: "Rock" });
  SPOTS.forEach(([x, z, r], i) => {
    const home = new Vector3(x, r * 0.8, z), s = { p: home.clone(), v: new Vector3(), turn: i, spin: 0, idle: 9, rest: 0 };
    stones.setColorAt(i, col.set(["#b9c2dc", "#e0c9a8", "#a8b6d8"][i % 3]));
    const float = (dir, speed = 3) => {
      if (s.rest > 0) return;
      s.rest = 0.7; s.idle = 0; s.spin = 1.6;
      if (dir) s.v.set(dir.x * clamp(speed, 1.5, 5) * 0.55, 2.3, dir.z * clamp(speed, 1.5, 5) * 0.55); else s.v.set(between(-0.4, 0.4), 3, between(-0.4, 0.4));
      sing("bloop", { gain: 0.6, rate: 1.3 - r });
    };
    toy("stone", s.p, r + 0.15, float);
    moving.push((dt) => {
      s.rest -= dt; s.idle += dt;
      const floor = high(s.p.x, s.p.z) + r * 0.8;
      s.v.y -= 1.9 * dt; s.p.addScaledVector(s.v, dt);
      if (s.p.y <= floor) {
        s.p.y = floor;
        if (s.v.y < -0.5) { s.v.y *= -0.66; sing("knock", { gain: 0.25, rate: 0.8 }); } else s.v.y = 0;
        s.v.x *= Math.exp(-dt * 1.6); s.v.z *= Math.exp(-dt * 1.6);
      }
      // Never out of the field; and while he reads never into the middle.
      const far = Math.hypot(s.p.x, s.p.z), in_ = Math.hypot(s.p.x, s.p.z - 0.5);
      if (far > 9.8) { s.p.x *= 9.8 / far; s.p.z *= 9.8 / far; s.v.x *= -0.5; s.v.z *= -0.5; }
      if (place.clear && in_ < 5) { s.v.x += (s.p.x / (in_ || 1)) * 8 * dt; s.v.z += ((s.p.z - 0.5) / (in_ || 1)) * 8 * dt; }
      // After a while, or when the middle has to be free, it drifts home.
      if (s.idle > (place.clear ? 0.6 : 7)) { const k = Math.min(1, dt * 1.1); s.p.x += (home.x - s.p.x) * k; s.p.z += (home.z - s.p.z) * k; }
      s.spin = Math.max(0, s.spin - dt * 0.3); s.turn += s.spin * dt;
      set(stones, i, s.p.x, s.p.y, s.p.z, s.turn, s.turn * 0.7, 0, r);
    });
  });

  // ---------- the springboard ----------
  const pad = new Group();
  {
    const q = new Part("Star").add(can(1.4, 0.16, 0.06), C.teal).add(ring(1.0, 0.72, 0.05, 0.02), C.yellow, [0, 0.085, 0]).add(plate(star(0.45, 0.22, 0.05), 0.05, 0.015), C.cream, [0, 0.1, 0], [-90, 0, 0]);
    put(q.build([0, 0, 0], 0), { to: pad, name: "Star" });
  }
  pad.position.set(SX, 0.14, SZ); group.add(pad);
  const sprung = new Spring(0, 3.4, 0.14);
  let armed = true;
  const boing = () => { sprung.kick(-9); sing("boing", { gain: 0.9, rate: 0.85 }); spray(SX, 0.4, SZ, 20, 0.13, 2.4, null, "#ffd63c"); };
  toy("springboard", [SX, 0.3, SZ], 1.0, (dir) => { if (Math.abs(sprung.v) > 2) return; boing(); if (!dir && near(SX, SZ) < 1.35) place.fling?.(); }, { soft: true }); // A tap throws him. Driving over it, once a visit (below): coming down beside it he is not thrown again.
  moving.push((dt) => {
    pad.position.y = 0.14 + sprung.step(dt) * 0.55;
    const d = near(SX, SZ);
    if (d > 2.6) armed = true;
    if (armed && d < 1.35) { // While he reads too: a word is up most of the time.
      armed = false; boing(); place.fling?.(); }
  });

  // ---------- his tracks stay ----------
  const PRINTS = 260, prints = many(new Part().add(plate(rect(0.34, 0.14, 0.068), 0.012, 0, { rim: 0, back: false }), like(C.stone, "#7d86a6"), [0, 0, 0], [-90, 0, 0]).build([0, 0, 0], 0), PRINTS, { cast: false, deaf: true });
  for (let i = 0; i < PRINTS; i++) set(prints, i, 0, -30, 0, 0, 0, 0, 0.001);
  prints.count = 1; // Only what he has left is drawn.
  let mark = 0, last = null;
  moving.push(() => {
    if (!place.he) return;
    if (place.up) return void (last = null); // In the air he leaves none.
    const { x, z } = place.he;
    if (!last) return void (last = { x, z });
    const d = Math.hypot(x - last.x, z - last.z);
    if (d < 0.3) return;
    if (d < 2.5) {
      const yaw = Math.atan2(x - last.x, z - last.z), c = Math.cos(yaw), s = Math.sin(yaw);
      for (const side of [-0.78, 0.78]) { const px = x + c * side - s * 0.9, pz = z - s * side - c * 0.9; mark++; set(prints, mark % PRINTS, px, high(px, pz) + 0.015, pz, 0, yaw, 0, 1); prints.count = Math.min(PRINTS, mark + 1); }
    }
    last = { x, z };
  });

  // ---------- in front of him ----------
  // Dust flies up out of the small craters and comes down slowly. Now and then a wisp rises by itself, and dust settles all round.
  DUSTY.forEach(([x, z, r], i) => {
    let rest = 0;
    here("dust", x, z, r, () => { if (rest > 0) return; rest = 1.6; sing("puff", { gain: 0.6, rate: 0.6 + i * 0.1 }); spray(x, 0.15, z, 22, 0.15, 1.1, null, "#eef0fb"); });
    moving.push((dt) => void (rest -= dt));
  });
  let sigh = 0, from = 0;
  moving.push((dt) => {
    if ((sigh -= dt) > 0) return;
    sigh = 0.45; const [x, z] = DUSTY[(from = (from + 1) % 3)];
    spray(x, 0.12, z, 1, 0.08, 0.3, null, "#eef0fb");
    const ax = between(-10, 10), az = between(-9, 8);
    if (!(place.clear && Math.hypot(ax, az - 0.5) < 4.5)) spray(ax, between(2.5, 4), az, 1, 0.06, 0.15, null, "#eef0fb");
  });
  wake("#d5daea", 0.11, 0.8);

  // A little rover with two big eyes: it comes after him a little way, and backs off when he comes close.
  const rover = new Group();
  {
    const q = new Part("Car");
    q.add(box(0.8, 0.26, 0.62, 0.1, 2), C.cream, [0, 0.36, 0]).add(box(0.5, 0.12, 0.44, 0.05, 1), C.orange, [0, 0.54, 0]);
    for (const e of [-1, 1]) {
      for (const z of [-0.26, 0.26]) q.add(can(0.19, 0.14, 0.05), navy, [e * 0.45, 0.19, z], [0, 0, 90]).add(can(0.07, 0.16, 0.02), C.yellow, [e * 0.45, 0.19, z], [0, 0, 90]);
      q.add(ball(0.15), C.white, [e * 0.15, 0.84, 0.2]).add(ball(0.085), navy, [e * 0.15, 0.85, 0.32]).add(ball(0.03), C.white, [e * 0.13, 0.89, 0.39]);
    }
    q.add(can(0.06, 0.3, 0.02), steel, [0, 0.68, 0.12]).add(can(0.02, 0.5, 0), steel, [-0.25, 0.85, -0.2]).add(ball(0.07), lit, [-0.25, 1.12, -0.2]);
    put(q.build([0, 0, 0], 0.5), { to: rover, name: "Car" });
    group.add(rover);
  }
  const pal = { at: new Vector3(2.8, 0.4, 5.3), to: [2.8, 5.3], yaw: -0.5, hop: new Spring(0, 2.6, 0.3), shy: false, roll: 0 };
  const greet = () => { if (pal.hop.v > 1) return; pal.hop.kick(4); sing("beep", { gain: 0.55, rate: 1.4 }); };
  toy("rover", pal.at, 0.7, greet, { soft: true, still: true });
  moving.push((dt, time) => {
    const he = place.he, at = pal.at;
    if (place.clear) pal.to = [7.8, 4.6];
    else if (he) {
      const dx = at.x - he.x, dz = at.z - he.z, d = Math.hypot(dx, dz) || 1;
      if (d < 1.9) { if (!pal.shy) greet(); pal.shy = true; pal.to = [clamp(he.x + (dx / d) * 2.6, -4.4, 4.4), clamp(he.z + (dz / d) * 2.6, 3.4, 7.6)]; }
      else { if (d > 2.6) pal.shy = false; if (d > 3.6) pal.to = [clamp(he.x + 2.1, -4.4, 4.4), clamp(he.z + 2.6, 3.4, 7.6)]; }
    }
    const dx = pal.to[0] - at.x, dz = pal.to[1] - at.z, d = Math.hypot(dx, dz), speed = Math.min(2.4, d * 1.6);
    if (d > 0.02) { at.x += (dx / d) * speed * dt; at.z += (dz / d) * speed * dt; pal.roll += speed * dt; }
    const face = speed > 0.3 ? Math.atan2(dx, dz) : he ? Math.atan2(he.x - at.x, he.z - at.z) : -0.5;
    pal.yaw += Math.atan2(Math.sin(face - pal.yaw), Math.cos(face - pal.yaw)) * Math.min(1, dt * 4);
    rover.position.set(at.x, Math.abs(pal.hop.step(dt)) * 0.7 + Math.abs(Math.sin(pal.roll * 6)) * 0.03 + Math.sin(time * 2) * 0.012, at.z);
    rover.rotation.set(0, pal.yaw + Math.sin(time * 0.9) * 0.12, 0);
  });

  const solidList = [
    { x: RX, z: RZ, r: 2 }, { x: BX, z: BZ, r: 2.7 }, { x: 11, z: -5.4, r: 1.1 }, { x: 3.8, z: -11, r: 0.7 }, { x: -10.4, z: -7.6, r: 1.2 }, { x: 1.6, z: -10.4, r: 1.2 }, { x: FX, z: FZ, r: 0.5 }, { x: PX, z: PZ, r: 0.35 },
    ...CRYSTALS.map(([x, z]) => ({ x, z, r: 0.7 })), ...[[-9.6, 4.6, 0.8], [9.4, 5.6, 0.9], [-11, -1, 1.1], [11.2, -2.2, 0.8], [-3.2, -10.4, 0.9], [4, -11, 0.7]].map(([x, z, r]) => ({ x, z, r })),
  ];
  Object.assign(place, {
    light: { sky: ["#a9bdf0", "#050919"], ground: "#c9cfe0", sun: ["#fff2dc", 3, [-0.7, 0.42, 0.45]], lamps: [[[0.15, 0.8, 0.55], 3, 1.3], [[0.9, 0.25, -0.2], 2, 1.6], [[-0.4, 0.2, -0.85], 2, 1.5]], shade: 14 },
    floor: { size: 9, high, grip: 0.65, mark: "#7d86a6", dust: "#e4e8f2" },
    air: { loop: "wind", gain: 0.06 },
    spots: { springboard: [SX, 0, SZ], rocket: [RX, 0, RZ], base: [BX, 0, BZ] },
    gate: [0.6, -6.9], gravity: 0.3, solid: solidList,
    rest: [{ x: SX, z: SZ, r: 1.3 }, ...DUSTY.map(([x, z, r]) => ({ x, z, r }))], // Nor on the springboard or in a crater.
  });
  place.step(1 / 60, 0);
  return place;
};
