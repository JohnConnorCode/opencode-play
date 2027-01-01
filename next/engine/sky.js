/* The sky over every place: colours by the clock, a round sun with a face that laughs when he touches it, at night a moon and stars.
     const day = byHour(new Date().getHours())      day.light goes to stage.show, day.name is morning, noon, late or evening
     const sky = new Sky(stage, group, day, { from: -36, to: 2, sun: [0.8, 0.1] })    from, to: between which heights (degrees, 0 is level) its colours change; sun: where on the screen, null for a sky without sun or moon (out in space, where there is no air either); haze: how much of the air lies over what is far away
     sky.step(dt)  sky.laugh()  sky.sun (its place)  sky.place() after the camera or the screen has changed
     sky.to(other)     softly another day: the colours change, the sun goes down and the moon comes up with its stars, or the other way round. What it needs for that is made beforehand with { both: true } or sky.need(other), else there and then
     new Drift(stage, group, "snow" | "fireflies", { x: [-13, 13], y: [0, 12], z: [-5, 22], n: 120 })     snow that falls softly, or lights that wander over the grass on a warm night; step(dt)
     sky.hold(x, y)  his finger has the sun and pulls it there on the screen (0 … 1)     sky.let()  it swings back to its place */
import { AdditiveBlending, Color, Group, Matrix4, Mesh, Quaternion, Vector3 } from "./three.js";
import { Spring, clamp, ease, mix } from "./move.js";
import { air, unlit } from "./paint.js";
import { Part, ball, lathe, plate, sheet, star, tinted, tube } from "./shape.js";
import { Many } from "./many.js";
import { C, like } from "./colors.js";

const DAYS = {
  morning: { sky: ["#3f9fee", "#8fd0f8", "#dff3fb", "#fff1d6"], ground: "#8a9a58", sun: ["#ffe3bd", 2.8, [-0.62, 0.72, 0.6]], lamps: [[[-5, 6, 4], 3.5, 2.6], [[6, 4, -3], 2.5, 1.7]] },
  noon: { sky: ["#2f95e6", "#7cc8f7", "#cdecfb", "#f4fbf6"], ground: "#8aa050", sun: ["#fff3df", 3.0, [0.42, 0.95, 0.6]], lamps: [[[-5, 6, 4], 3.5, 2.6], [[6, 4, -3], 2.5, 1.7]] },
  late: { sky: ["#7f7fd8", "#e48fb4", "#ffab7a", "#ffd98f"], ground: "#9a8445", sun: ["#ffb562", 3.3, [0.8, 0.52, 0.5]], lamps: [[[-5, 6, 4], 3.5, 2.1], [[6, 4, -3], 2.5, 1.5]] },
  evening: { sky: ["#070d30", "#15276b", "#33509f", "#6f7fc4"], ground: "#3d5a6e", sun: ["#c3d0ff", 2.2, [-0.5, 0.8, 0.6]], lamps: [[[3, 4, 5], 2, 1.4], [[-6, 3, 2], 2, 0.8]] },
};
/** hour: 0 … 24, with parts of it. */
export function byHour(hour) {
  const h = ((hour % 24) + 24) % 24, name = h >= 5.5 && h < 11 ? "morning" : h >= 11 && h < 16 ? "noon" : h >= 16 && h < 19.5 ? "late" : "evening", d = DAYS[name];
  return { name, night: name === "evening", sky: d.sky, light: { sky: [d.sky[0], name === "late" ? d.sky[2] : name === "evening" ? d.sky[2] : "#fef1d0"], ground: d.ground, sun: d.sun, lamps: d.lamps, shade: 14, air: name === "evening" ? 0.95 : 1 } };
}

// Bright, own colour, rim, glow.
const SUN = ["#fff6b8", "#ffd63f", "#ffa81c", "#ffe08a"], LATE = ["#ffeab0", "#ffb648", "#f5822a", "#ffb070"], MOON = ["#fffdf0", "#ffeec4", "#cdb583", "#8fa6ff"];
const FLAKE = new Matrix4(), FAR = 170, RAD = Math.PI / 180, V = new Vector3(), A = new Color(), B = new Color(), K = [0, 0.3, 0.62, 1];
export class Sky {
  constructor(stage, group, day, { from = -36, to = 2, sun = [0.8, 0.1], big = 3.1, both = false, haze = sun ? 0.5 : 0 } = {}) {
    Object.assign(this, { stage, day, big, at: sun, from, top: to, t: 0, fun: 9, late: day.night ? 1 : 0, change: 1, haze, root: new Group(), pulled: new Vector3(), back: new Spring(0, 1.1, 0.3) }); this.mist = new Color(day.sky[2]); this.paint = unlit();
    const { root } = this;
    // Close rings where the colours change, wide ones elsewhere. u runs the other way round: he is inside.
    const rows = [-90, -65, ...[...Array(27)].map((_, i) => from - 3 + ((to - from + 6) * i) / 26), Math.max(to + 20, 40), 90], dome = sheet(48, rows.length - 1, (u, v) => { const j = clamp(v) * (rows.length - 1), i = Math.min(rows.length - 2, Math.floor(j)), e = mix(rows[i], rows[i + 1], j - i) * RAD, a = -u * Math.PI * 2; return [-Math.sin(a) * Math.cos(e) * FAR, Math.sin(e) * FAR, -Math.cos(a) * Math.cos(e) * FAR]; });
    this.dome = this.mesh(new Part().add(dome, { c: "#ffffff" }), root); this.colors(day, this.dome.geometry.attributes.color.array);
    this.need(day); if (both) { this.need({ ...day, night: true }); this.need({ ...day, night: false }); }
    group.add(root); this.place();
  }
  /** The sun, or the moon with its stars, for this day: made once. */
  need(day) {
    const { root, from, top: to } = this; if (this.at) { if (day.night) this.moon ||= this.orb(true, root); else this.day1 ||= this.orb(false, root); this.hang(); } if (!day.night || this.stars) return;
    const n = 90, m = (this.stars = new Many(new Part().add(plate(star(0.5, 0.2, 0.05), 0.04, 0, { steps: 1, rim: 0, back: false }), { c: "#fff6d4" }).build([0, 0, 0], 0), this.paint, n)), M = new Matrix4(), Q = new Quaternion(), S = new Vector3(), Z = new Vector3(0, 0, 1);
    for (let i = 0; i < n; i++) { const e = (mix(from + (to - from) * 0.45, to + 14, (i * 0.7548776) % 1)) * RAD, a = i * 2.39996; V.set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)); Q.setFromUnitVectors(Z, S.copy(V).negate()); M.compose(V.multiplyScalar(FAR * 0.94), Q, S.setScalar(0.7 + ((i * 0.618) % 1) * 1.3)); m.setMatrixAt(i, M); }
    m.frustumCulled = false; m.userData.deaf = true; root.add(m); m.visible = false;
  }
  /** The one that is up: its place is where he can touch it. */
  get sun() { return this.day.night ? this.moon : this.day1; }
  /** How far it is drawn around its middle, in points of the screen: with its rays, without its glow. So large it is for his finger. */
  get reach() { return this.stage.per(this.sun.getWorldPosition(V)) * this.big * (this.day.night ? 1.15 : 1.8); }
  // From the haze at the bottom up to the deep blue.
  colors(day, out = new Float32Array(this.dome.geometry.attributes.color.array.length)) {
    const p = this.dome.geometry.attributes.position.array, col = day.sky.map((c) => new Color(c)).reverse();
    for (let o = 0; o < p.length; o += 3) { const k = clamp((Math.asin(clamp(p[o + 1] / FAR, -1, 1)) / RAD - this.from) / (this.top - this.from)), i = k < K[1] ? 0 : k < K[2] ? 1 : 2; A.copy(col[i]).lerp(B.copy(col[i + 1]), ease.inOut((k - K[i]) / (K[i + 1] - K[i]))); out[o] = A.r; out[o + 1] = A.g; out[o + 2] = A.b; }
    return out;
  }
  /* A soft ball with its own light painted on, so that it is round wherever the lamps of a place stand: bright toward the upper left, deep at its rim, and a glow around it. */
  orb(night, root) {
    const orb = new Group(), tones = (night ? MOON : this.day.name === "late" ? LATE : SUN).map((c) => new Color(c)), glow = tones[3], c = { c: "#ffffff" }, body = new Part(); root.add(orb);
    const flat = (x, y, r) => [-Math.atan2(y, Math.sqrt(r * r - x * x - y * y)) / RAD, Math.asin(x / r) / RAD, 0]; // Lying on the ball there.
    const lit = (g, lean = 1) => tinted(g, (x, y, z, nx, ny, nz) => { const k = clamp(nz * (0.84 - lean * 0.22) + lean * (ny * 0.3 - nx * 0.24) + 0.06); A.copy(tones[2]).lerp(tones[1], ease.inOut(clamp(k * 1.7))).lerp(tones[0], ease.inOut(clamp(k * 1.7 - 0.75))); return [A.r, A.g, A.b]; });
    body.add(lit(ball(1.15, 48)), c);
    if (night) for (const [x, y, r] of [[-0.42, 0.42, 0.24], [0.62, 0.36, 0.15], [0.66, -0.42, 0.22], [-0.66, -0.36, 0.13], [0.06, 0.82, 0.12]]) { const z = Math.sqrt(1.15 ** 2 - x * x - y * y); body.add(tinted(ball(1, 24), (_, v) => { A.copy(tones[2]).lerp(tones[1], clamp(0.62 - v * 0.42)); return [A.r, A.g, A.b]; }), c, [x * 0.985, y * 0.985, z * 0.985], flat(x, y, 1.15), [r, r, 0.035]); }
    this.mesh(body, orb);
    if (!night) { const rays = new Part(); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, long = i % 2 ? 0.42 : 0.62; rays.add(lit(lathe([[0, 0], [0.15, 0, 0.1], [0.085, long, 0.075], [0, long]], 10, 1, 2), 0), c, [Math.sin(a) * 1.34, Math.cos(a) * 1.34, 0], [0, 0, -a / RAD]); } orb.rays = this.mesh(rays, orb); }
    // The glow: laid over the sky, brightest behind the ball, gone where it ends.
    const wide = night ? 3.1 : 4.4, halo = this.mesh(new Part().add(sheet(40, 8, (u, v) => { const a = -u * Math.PI * 2, r = wide * v; return [Math.sin(a) * r, -Math.cos(a) * r, -0.4]; }, (x, y, z, u, v) => { const k = ((night ? 0.34 : 0.56) * (1 - v) ** 2) ** 2.2; return [glow.r * k, glow.g * k, glow.b * k]; }), c), orb, (this.light ||= unlit({ blending: AdditiveBlending, transparent: true, depthWrite: false })));
    halo.renderOrder = -1; orb.halo = halo;
    // He knows it by its face: two eyes, a smile, warm cheeks. When it laughs, the face grows with it.
    const ink = { c: night ? "#6b5a3c" : "#7a3d0c" }, cheek = { c: night ? "#f3cf9e" : "#ff9d3c" }, face = new Part(), on = (x, y, k = 1.155) => [x, y, Math.sqrt(k * k - x * x - y * y)];
    for (const s of [-1, 1]) face.add(tube([on(s * 0.5, 0.1), on(s * 0.42, 0.27), on(s * 0.31, 0.32), on(s * 0.2, 0.27), on(s * 0.12, 0.1)], 0.052, 0.052, { sides: 8, smooth: 3 }), ink).add(ball(1, 18), cheek, on(s * 0.64, -0.14, 1.14), flat(s * 0.64, -0.14, 1.14), [0.15, 0.115, 0.03]);
    face.add(tube([on(-0.36, -0.2), on(-0.22, -0.37), on(0, -0.44), on(0.22, -0.37), on(0.36, -0.2)], 0.056, 0.056, { sides: 8, smooth: 3 }), ink);
    orb.face = this.mesh(face, orb); return orb;
  }
  mesh(part, up, paint = this.paint) { const m = new Mesh(part.build([0, 0, 0], 0), paint); m.frustumCulled = false; m.userData.deaf = true; up.add(m); return m; }
  /** Sun and moon to their corner of the screen, whatever the screen is like; what is down hides behind the land. */
  place(at = this.at) {
    const c = this.stage.camera; this.at = at; c.updateMatrixWorld(true); this.root.position.copy(c.position); if (!at) return; this.there(at, (this.spot ||= new Vector3())); this.hang();
  }
  there([x, y], out) { const c = this.stage.camera; return out.set(x * 2 - 1, 1 - y * 2, 0.5).unproject(c).sub(c.position).normalize().multiplyScalar(90); }
  hold(x, y) { this.there([x, y], this.pulled).sub(this.spot); this.back.set(1); this.hang(); }
  let() { this.back.to = 0; }
  hang() { if (!this.spot) return; const k = ease.inOut(this.late); this.root.updateMatrixWorld(true); for (const [orb, down] of [[this.day1, k], [this.moon, 1 - k]]) if (orb) { orb.visible = down < 0.99; orb.position.copy(this.spot).addScaledVector(this.pulled, this.back.x); orb.position.y -= down * 62; orb.lookAt(this.stage.camera.position); } }
  to(day) { if (day === this.day) return; this.need(day); const a = this.dome.geometry.attributes.color; this.was = a.array.slice(); this.want = this.colors(day); this.change = 0; this.day = day; }
  laugh() { this.fun = 0; }
  step(dt) {
    this.t += dt; this.fun += dt; const c = this.stage.camera.position, k = this.fun < 1.4 ? Math.sin((this.fun / 1.4) * Math.PI) : 0, orb = this.sun;
    this.root.position.copy(c); // It is always as far away as before.
    this.mist.lerp(A.set(this.day.sky[2]), Math.min(1, dt * 2.5)); air.uHaze.value.set(this.mist.r, this.mist.g, this.mist.b, this.haze);
    if (!this.back.still) { this.back.step(dt); this.hang(); }
    if (this.change < 1) {
      this.change = Math.min(1, this.change + dt / 1.6); const a = this.dome.geometry.attributes.color, { was, want } = this, e = ease.inOut(this.change); for (let i = 0; i < want.length; i++) a.array[i] = was[i] + (want[i] - was[i]) * e; a.needsUpdate = true;
    }
    const late = this.day.night ? 1 : 0; if (this.late !== late) { this.late = clamp(this.late + (Math.sign(late - this.late) * dt) / 1.8); this.hang(); }
    if (this.stars) { this.stars.count = Math.round(90 * this.late * clamp((this.t - 1.2) / 1.4)); this.stars.visible = this.stars.count > 0; } // They come out one by one, a moment after he is there: by then the card has their paint ready (stage.warm).
    if (!orb) return;
    orb.scale.setScalar(this.big * (1 + Math.sin(this.t * 1.3) * 0.02 + k * 0.28 + Math.abs(Math.sin(this.fun * 13)) * k * 0.07));
    orb.face.scale.set(1 + k * 0.16, 1 + k * 0.24, 1); if (orb.rays) orb.rays.rotation.z = -this.t * 0.16 - (this.fun < 1.4 ? ease.inOut(this.fun / 1.4) * Math.PI : 0);
  }
}
export class Drift extends Many {
  constructor(stage, group, kind, { x, y, z, n = 120 }) {
    const snow = kind === "snow", glow = like(C.lamp, "#ffe98a"); super(new Part().add(ball(1, 8), snow ? C.snow : glow).build([0, 0, 0], 0), snow ? stage.paint.solid : unlit(), n);
    Object.assign(this, { stage, snow, all: n, y, t: 0, frustumCulled: false }); this.userData = { deaf: true, extra: true }; group.add(this);
    this.list = [...Array(n)].map((_, i) => { const k = (m) => (i * m + 0.37) % 1; return { x: mix(...x, k(0.7548777)), y: k(0.5698403), z: mix(...z, k(0.3819661)), s: i * 2.4, fast: 0.55 + k(0.618) * 0.5, big: (snow ? 0.034 : 0.05) * (0.7 + k(0.4142) * 0.7) }; }); this.step(0);
  }
  /** On a slow device there are fewer (stage.simple). */
  thin(k) { this.count = Math.round(this.all * k); }
  step(dt) {
    this.visible = !this.stage.calm; if (!this.visible) return; this.t += dt; const { t, snow, y: [low, top] } = this;
    for (let i = 0; i < this.count; i++) {
      const f = this.list[i], v = snow ? (((f.y - (t * f.fast) / (top - low)) % 1) + 1) % 1 : f.y, k = f.big * (snow ? clamp(v * 9) * clamp((1 - v) * 7) : Math.max(0, Math.sin(t * 1.4 + f.s * 3)) ** 2);
      FLAKE.makeScale(k, k, k).setPosition(f.x + Math.sin(t * 0.7 + f.s) * 0.6, mix(low, top, v) + (snow ? 0 : Math.sin(t * 0.9 + f.s) * 0.3), f.z + Math.cos(t * 0.5 + f.s) * 0.5); this.setMatrixAt(i, FLAKE);
    }
    this.instanceMatrix.needsUpdate = true;
  }
}
