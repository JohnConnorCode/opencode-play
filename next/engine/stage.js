/* The one 3D stage of the whole app: one canvas, one camera, one sun, one clock. Places and games put their things on it and take them off again.
   It keeps 60 pictures a second by itself. Its sharpness never goes down: when a device is too slow, the scene gets simpler. First the shadows' map, then what is only there for decoration (userData.extra), then the clear coat, then every second shadow.
   Any place can be turned a little with a finger (sway): it follows, glides on and comes back. What a game says with look() stays true underneath. */
import { BufferAttribute, BufferGeometry, Color, DirectionalLight, Group, InstancedMesh, Mesh, NeutralToneMapping, PCFShadowMap, PerspectiveCamera, Scene, Vector3, WebGLRenderer, BackSide, DoubleSide, MeshDepthMaterial, WebGLRenderTarget } from "./three.js";
import { Film, Spring, clamp, mix } from "./move.js";
import { Sway } from "./glide.js";
import { air, breathe, glass, solid, unlit } from "./paint.js";
import { blank, shine } from "./shine.js";
import { Iris } from "./iris.js";

const STEPS = [{ coat: true, shade: 2048, extra: 1 }, { coat: true, shade: 1024, extra: 0.6 }, { coat: false, shade: 1024, extra: 0.25 }, { coat: false, shade: 1024, extra: 0, every: 2 }];
// Keep native phone and tablet detail. On a 1x display, supersample small edges within a 2.4 MP budget.
// The classic Races and Garage pages use the same policy in big-stage.js.
export function dots(own, wide, high) {
  const area = Math.max(1, wide * high), native = own || 1;
  if (native < 2) return Math.max(native, Math.min(1.5, Math.sqrt(2.4e6 / area)));
  return Math.min(native, Math.max(2, Math.sqrt(4.4e6 / area)));
}
const V = new Vector3(), across = new Vector3(), up = new Vector3();

export class Stage {
  /** paper: something else than a screen to draw on, for trying games without a browser (scripts/play.mjs). */
  constructor(canvas, paper = null) {
    this.canvas = canvas;
    const r = (this.renderer = paper || new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", stencil: false }));
    r.toneMapping = NeutralToneMapping;
    r.shadowMap.enabled = true;
    r.shadowMap.type = PCFShadowMap;
    this.scene = new Scene();
    this.camera = new PerspectiveCamera(30, 1, 0.3, 400);
    this.sun = new DirectionalLight("#ffffff", 3);
    this.sun.castShadow = true;
    this.sun.shadow.bias = -0.0004;
    this.sun.shadow.normalBias = 0.02;
    this.scene.add(this.sun, this.sun.target, this.camera); // The camera too: games hang things in front of it.
    this.film = new Film();
    this.steps = new Set(); // Whatever moves: (dt, time) each picture.
    this.time = 0;
    this.dim = new Spring(1, 0.8); // How bright it is, as a part of the place's own light: 0.2 is night.
    this.calm = matchMedia("(prefers-reduced-motion: reduce)").matches; // Less movement: the device says so, or the switch on the grown-ups' page.
    try { if (JSON.parse(localStorage.getItem("learn-settings"))?.moves === false) this.calm = true; } catch (_) {}
    // The camera hangs on springs: where it looks, how wide, from which side.
    this.eye = { x: new Spring(0, 0.9), y: new Spring(1, 0.9), z: new Spring(0, 0.9), w: new Spring(4, 0.8), h: new Spring(4, 0.8), yaw: new Spring(0.5, 0.9), pitch: new Spring(0.2, 0.9), jolt: new Spring(0, 5, 0.25) };
    this.room = { left: 0, right: 0, top: 0, bottom: 0 }; // What the buttons cover, in points.
    // How simple it had to be here last time. A day later it tries one step better: perhaps the device was only busy.
    const [was, when] = (localStorage.getItem("aury-look") || "").split(" "); this.quality = clamp((Number(was) || 0) - (Date.now() - (Number(when) || 0) > 864e5), 0, STEPS.length - 1);
    this.paint = { solid: solid(STEPS[this.quality].coat), glass: glass(STEPS[this.quality].coat) };
    this.pace = []; this.beats = 0;
    this.frames = 0;
    this.kept = new Map(); // What shines back in each place.
    this.sway = new Sway({ by: (s) => -1.05 / Math.min(Math.max(s.wide, 320), 760) }); // The camera goes the other way than his finger.
    this.sun.shadow.radius = 2.4; // Soft edges.
    air.uWind.value = this.calm ? 0.3 : 1;
    this.size();
    this.iris = new Iris(this); // The round gate from one place to the next.
    r.setClearColor("#f6c98f"); // The colour of the page, until the first place stands.
    if (r.isWebGLRenderer) { r.clear(); this.warm(); }
    addEventListener("resize", () => this.size());
    document.addEventListener("visibilitychange", () => (this.last = 0));
    const turn = (now) => { requestAnimationFrame(turn); this.turn(now); };
    requestAnimationFrame(turn);
  }

  size() {
    const q = STEPS[this.quality], w = innerWidth, h = innerHeight;
    const scale = dots(devicePixelRatio, w, h);
    // Resizing clears the framebuffer. A change to shadows alone should never clear the picture.
    if (w !== this.wide || h !== this.high || scale !== this.scale) {
      this.scale = scale;
      if (this.renderer.setDrawingBufferSize) this.renderer.setDrawingBufferSize(w, h, scale);
      else { this.renderer.setPixelRatio(scale); this.renderer.setSize(w, h, false); }
    }
    this.camera.aspect = w / h;
    this.wide = w; this.high = h;
    if (this.sun.shadow.mapSize.x !== q.shade) { this.sun.shadow.mapSize.set(q.shade, q.shade); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; }
  }

  /** Another place: its things, its light, its air. sky: a Sky over it (sky.js); it moves and answers by itself. round: { at: [x, z], flat: 7, r: 36 }: its land is flat that far round its middle, and further out it falls away like a ball of this size. light: { sky: [top, edge], ground, sun: [colour, power, [x, y, z]], lamps: [[[x, y, z], size, power]], fog: [colour, near, far], shade: how wide shadows reach } */
  show(place) {
    const old = this.place;
    if (old) { this.scene.remove(old.group); this.steps.delete(old.step); if (old !== place) this.free(old); }
    this.place = place;
    this.scene.add(place.group);
    if (place.step) this.steps.add(place.step);
    this.toned = null;
    const l = place.light;
    if (!this.kept.has(place)) this.kept.set(place, this.renderer.isWebGLRenderer ? shine(l) : null);
    this.scene.environment = this.kept.get(place);
    this.scene.fog = l.fogs || null; air.uHaze.value.w = 0; // A sky brings its own (sky.js).
    const { at = [0, 0], flat = 7, r = 0 } = place.round || {}; air.uRound.value.set(at[0], at[1], flat, r ? 1 / (2 * r) : 0);
    this.renderer.setClearColor(l.sky[1]);
    this.sway.home(); this.simple();
    const [c, power, from] = l.sun;
    this.sun.color.set(c); this.power = power; this.air = l.air ?? 1; this.dim.set(1); this.lamp();
    this.from = new Vector3(...from).normalize();
    this.shade(l.shade || 6);
    if (!this.warmed && this.renderer.isWebGLRenderer) { this.warmed = true; setTimeout(() => this.warm(true), 900); }
    return place;
  }
  // What he has left behind takes no room on the graphics card any more; after twenty trips to the beach a tablet would give up. Should it be shown again, it is simply sent there again.
  free(place) { const own = Object.values(this.paint); place.group.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); if (o.material && !own.includes(o.material) && !o.material.shared) o.material.dispose(); }); this.kept.get(place)?.dispose(); this.kept.delete(place); }
  /** What is only there for decoration, as much of it as this device can take: a thing marked userData.extra; of many small ones (Many) only a part. */
  simple() { const k = STEPS[this.quality].extra; this.place?.group.traverse((o) => { if (!o.userData.extra) return; if (o.thin) o.thin(k); else if (o.isInstancedMesh) { o.userData.all ??= o.count; o.count = Math.round(o.userData.all * k); } o.visible = k > 0; }); }
  // The graphics card must mix every paint once before it can use it. That takes longest of all when the page opens, so it begins here, while the rest still loads: those the first screen needs.
  // Five for the first screen: what light falls on and what throws a shade, each alone and many at once, and what has its own colour. later: flames and light seen from both sides. He does not see the first picture later because of them, nor a stop when the first one burns.
  warm(later) {
    const g = new BufferGeometry(), all = new Group();
    for (const [n, k] of [["position", 3], ["normal", 3], ["color", 3], ["look", 4]]) g.setAttribute(n, new BufferAttribute(new Float32Array(3 * k), k));
    const add = (m, many) => { const o = many ? new InstancedMesh(g, m, 1) : new Mesh(g, m); if (many) o.setColorAt(0, new Color()); all.add(o); };
    const brew = (shade) => { r.setRenderTarget(shade ? spot : null); r.compile(all, this.camera, this.scene); all.clear(); }, r = this.renderer, spot = new WebGLRenderTarget(1, 1), dark = new MeshDepthMaterial({ side: BackSide });
    if (later) { add(unlit({ side: DoubleSide })); add(unlit({ side: DoubleSide }), true); add(unlit(), true); return brew(false); }
    this.scene.environment = blank(); // Which place it will be does not matter for the paint.
    add(this.paint.solid); add(this.paint.solid, true); add(unlit()); brew(false);
    add(dark); add(dark, true); brew(true); r.setRenderTarget(null); // What draws the shadows.
    this.scene.environment = null;
  }
  /** Softly another light over the same place, as when night falls: { sun: [colour, power, [x, y, z]], air }. */
  tone({ sun: [c, power, from], air = 1 }, seconds = 1.6) {
    const me = (this.toned = {}), was = [this.sun.color.clone(), this.power, this.from.clone(), this.air], [color, to] = [new Color(c), new Vector3(...from).normalize()];
    return this.film.play(seconds, (t) => { if (this.toned !== me) return; this.sun.color.lerpColors(was[0], color, t); this.power = mix(was[1], power, t); this.from.lerpVectors(was[2], to, t).normalize(); this.air = mix(was[3], air, t); this.lamp(); }).catch(() => {});
  }
  lamp() { this.sun.intensity = this.power * this.dim.x; this.scene.environmentIntensity = this.air * this.dim.x; }
  shade(half) {
    const c = this.sun.shadow.camera;
    Object.assign(c, { left: -half, right: half, top: half, bottom: -half, near: 1, far: 70 });
    c.updateProjectionMatrix();
    this.half = half;
  }

  /** Look at something: at its middle, w wide and h high (in world size), from the side (yaw) and above (pitch). It always fits, upright or sideways, beside the buttons. now: at once. */
  look({ at, w, h, yaw, pitch }, now = false) {
    const e = this.eye, put = (s, v) => v !== undefined && (now ? s.set(v) : (s.to = v));
    if (at) { put(e.x, at[0]); put(e.y, at[1]); put(e.z, at[2]); }
    put(e.w, w); put(e.h, h); put(e.yaw, yaw); put(e.pitch, pitch);
    if (now) this.aim();
  }
  /** What look() needs so that all these boxes are whole on the screen, beside the buttons, and as big as can be: [[x, y, z, x, y, z], …] as the camera stands: x to the right, y up, z towards us. Works for every screen. */
  fit(boxes, { yaw = 0, pitch = 0, edge = 8 } = {}) {
    const r = this.room, t = Math.tan((this.camera.fov * Math.PI) / 360), h = this.high - r.top - r.bottom, ty = (t * (h - 2 * edge)) / this.high, tx = (t * this.camera.aspect * (this.wide - r.left - r.right - 2 * edge)) / this.wide, c = Math.cos(pitch), s = Math.sin(pitch);
    let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
    for (const [x0, y0, z0, x1, y1, z1] of boxes) for (const y of [y0, y1]) for (const z of [z0, z1]) { const d = z * c + y * s, b = y * c - z * s; a0 = Math.min(a0, x0 - d * tx); a1 = Math.max(a1, x1 + d * tx); b0 = Math.min(b0, b - d * ty); b1 = Math.max(b1, b + d * ty); }
    const far = Math.max((a1 - a0) / (2 * tx), (b1 - b0) / (2 * ty)), x = (a0 + a1) / 2, b = (b0 + b1) / 2, z = -b * s;
    return { at: [Math.cos(yaw) * x + Math.sin(yaw) * z, b * c, Math.cos(yaw) * z - Math.sin(yaw) * x], w: 0.1, h: (2 * far * t * h) / this.high, yaw, pitch };
  }
  jolt(power = 1) { if (!this.calm) this.eye.jolt.kick(power * 1.6); }
  aim() {
    const e = this.eye, c = this.camera, r = this.room, yaw = e.yaw.x + this.sway.yaw.x, pitch = clamp(e.pitch.x - this.sway.pitch.x, Math.min(e.pitch.x, 0.02), 1.5), w = Math.max(60, this.wide - r.left - r.right), h = Math.max(60, this.high - r.top - r.bottom), t = Math.tan((c.fov * Math.PI) / 360);
    // How far away, so that w × h fills what is free of buttons.
    const far = Math.max(e.h.x / (2 * t * (h / this.high)), e.w.x / (2 * t * c.aspect * (w / this.wide)));
    const cp = Math.cos(pitch);
    V.set(e.x.x, e.y.x + e.jolt.x * 0.05, e.z.x);
    c.position.set(V.x + Math.sin(yaw) * cp * far, V.y + Math.sin(pitch) * far, V.z + Math.cos(yaw) * cp * far);
    c.lookAt(V); air.uDeep.value = far * 0.5;
    c.setViewOffset(this.wide, this.high, (r.right - r.left) / 2, (r.bottom - r.top) / 2, this.wide, this.high);
    this.sun.target.position.copy(V);
    // Let the camera glide freely. Move only the shadow map in whole texels so edges stay still on the ground.
    const target = this.sun.target.position;
    if (this.from && this.half) {
      const texel = 2 * this.half / this.sun.shadow.mapSize.x;
      across.crossVectors(this.sun.up, this.from).normalize();
      up.crossVectors(this.from, across);
      const x = V.dot(across), y = V.dot(up);
      target.addScaledVector(across, Math.round(x / texel) * texel - x);
      target.addScaledVector(up, Math.round(y / texel) * texel - y);
    }
    this.sun.position.copy(target);
    if (this.from) this.sun.position.addScaledVector(this.from, 32);
    else this.sun.position.y += 32;
  }

  /** How far the land there is drawn below where it counts: 0 in the flat middle (paint.js does the same). */
  drop(p) {
    const { x, y: z, z: flat, w: k } = air.uRound.value; if (!k) return 0; const out = Math.hypot(p.x - x, p.z - z) - flat; if (out <= 0) return 0;
    const e = this.camera.matrixWorld.elements, c = this.camera.position, deep = -(e[8] * (p.x - c.x) + e[9] * (p.y - c.y) + e[10] * (p.z - c.z)), d = air.uDeep.value, t = clamp((deep - d) / (d * 0.5 || 1));
    return out * out * k * t * t * (3 - 2 * t);
  }
  /** A point of the world, where it is on the screen: [x, y, depth]. */
  /** Points of the screen for one unit there. */
  per(p) { const c = this.camera, e = c.matrixWorld.elements, o = c.position; return this.high / (2 * Math.tan((c.fov * Math.PI) / 360) * Math.max(1, e[8] * (o.x - p.x) + e[9] * (o.y - p.y) + e[10] * (o.z - p.z))); }
  spot(p) { V.copy(p); V.y -= this.drop(V); V.project(this.camera); return [(V.x * 0.5 + 0.5) * this.wide, (0.5 - V.y * 0.5) * this.high, V.z]; }

  turn(now) {
    if (document.hidden) return;
    const gap = this.last ? now - this.last : 16.7, dt = Math.min(gap / 1000, 0.05);
    this.last = now;
    this.time += dt;
    breathe(dt); this.film.step(dt); this.iris.step(dt);
    for (const s of this.steps) s(dt, this.time);
    for (const k in this.eye) this.eye[k].step(dt);
    this.sway.step(dt); this.place?.sky?.step(dt);
    if (!this.dim.still && this.place) { this.dim.step(dt); this.lamp(); }
    this.aim();
    const every = STEPS[this.quality].every; if (every) { this.renderer.shadowMap.autoUpdate = false; if (this.frames % every === 0) this.renderer.shadowMap.needsUpdate = true; }
    if (this.place) this.renderer.render(this.scene, this.camera);
    this.frames++;
    this.watch(gap);
  }
  // Too slow for a second and a half, not only once: one step simpler, and remembered for this device.
  watch(gap) {
    if (gap > 250) return (this.pace.length = 0);
    this.pace.push(gap);
    if (this.pace.length < 90) return;
    const mid = [...this.pace].sort((a, b) => a - b)[45];
    this.pace.length = 0;
    this.rate = 1000 / mid;
    if (++this.beats % 8 === 0) try { localStorage.setItem("aury-pace", Math.round(this.rate)); } catch (_) {} // For the grown-ups' page: how smooth it is on this device.
    if (mid > 19.5 && this.quality < STEPS.length - 1) {
      this.quality++;
      try { localStorage.setItem("aury-look", `${this.quality} ${Date.now()}`); } catch (_) {}
      const old = this.paint;
      if (!STEPS[this.quality].coat && old.solid.clearcoat) { this.paint = { solid: solid(false), glass: glass(false) }; this.scene.traverse((o) => { if (o.material === old.solid) o.material = this.paint.solid; else if (o.material === old.glass) o.material = this.paint.glass; }); }
      this.size(); this.simple();
    }
  }
}
export { Group, Vector3 };
