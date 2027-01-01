/* Planets: the big boiling Sun near him, the eight planets and their names big round it, and every world says who it is. A little round rocket with his robot in its window hangs in front.
   A tap on a planet and they fly there; a tap on the rocket flies past all of them and counts. there it answers where he touches it (planets-close.js). After free play comes a friendly question (planets-ask.js).
   Sizes roughly keep their order and distances are far from true: each must be big enough to touch. PLANETS-LIST.md says what was taken over from the old page. */
import { AdditiveBlending, Box3, Group, Matrix4, Mesh, Quaternion, Vector3 } from "../engine/three.js";
import { bake, prebake } from "../engine/forge.js";
import { Sky, byHour } from "../engine/sky.js";
import { shade, unlit } from "../engine/paint.js";
import { C, like } from "../engine/colors.js";
import { word } from "../engine/print.js";
import { Many } from "../engine/many.js";
import { Glide } from "../engine/glide.js";
import { Spring, clamp, ease, mix } from "../engine/move.js";
import { around } from "../engine/carry.js";
import { Robot } from "../engine/robot.js";
import { Rest } from "../engine/weld.js";
import { Goal, chest } from "../engine/goal.js";
import { idle } from "../engine/task.js";
import { robot } from "../robots/all.js";
import { PLANETS, earths, nameOf } from "./planets-rules.js";
import { MILKY, ORBITS } from "./planets-world.js";
import { Close } from "./planets-close.js";
import { Asking } from "./planets-ask.js";

const HERE = new URL("./planets-world.js", import.meta.url).href;
const { sin, cos, PI, max, min, hypot, atan2, exp, abs } = Math, TAU = PI * 2;
const V = new Vector3(), W = new Vector3(), U = new Vector3(), Q = new Quaternion(), M = new Matrix4(), S3 = new Vector3(), UP = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1), X = new Vector3(1, 0, 0);
/* Each planet as it is shown: how big from far, where on its way it starts, how its axis leans, how fast it turns, and the colour of its air. */
const LOOK = {
  mercury: { r: 0.37, from: 1.9, lean: 0.02, day: 0.1 },
  venus: { r: 0.53, from: -0.95, lean: 0.05, day: -0.07, air: C.warm.c },
  earth: { r: 0.56, from: 0.5, lean: 0.41, day: 0.22, air: C.sky.c },
  mars: { r: 0.44, from: -1.85, lean: 0.44, day: 0.2, air: C.canvas.c },
  jupiter: { r: 1.18, from: 2.45, lean: 0.05, day: 0.14, air: C.plaster.c },
  saturn: { r: 1.0, from: -2.35, lean: 0.46, day: 0.13, air: C.plaster.c },
  uranus: { r: 0.8, from: 1.15, lean: 1.71, day: -0.16, air: C.mint.c },
  neptune: { r: 0.78, from: -0.2, lean: 0.49, day: 0.16, air: C.blue.c },
};
/* What each world says, as itself. */
const GREET = {
  sun: "I am the Sun! I am a big, hot star!", mercury: "I am Mercury! I am the smallest planet!", venus: "I am Venus! I am the hottest planet!", earth: "I am the Earth! You live on me!",
  mars: "I am Mars! I am the red planet!", jupiter: "I am Jupiter! I am the biggest planet!", saturn: "I am Saturn! Look at my rings!", uranus: "I am Uranus! I roll on my side!",
  neptune: "I am Neptune! I am blue and very windy!", moon: "I am the Moon! I go around the Earth!",
};
/* How big each is in front of all of them: half as wide, in points of a phone held upright. */
const PTS = { mercury: 29, venus: 34, earth: 36, mars: 31, jupiter: 49, saturn: 28, uranus: 42, neptune: 40 };
const ORDER = ["sun", ...PLANETS.map((p) => p.id)];
const SUN = 2.05, COUNT = ["One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];
const NIGHT = { name: "space", night: true, sky: ["#02040f", "#060b24", "#0b1338", "#142150"] };

export default {
  id: "planets",
  skills: ["know"],
  ahead: (how, { keep }) => Promise.all([prebake(HERE, "far"), robot(keep, how.who)]).catch(() => {}),
  async open(app, how = {}) {
    const { stage, touch, sound, keep, film, bits } = app, S = stage.paint.solid;
    const [shapes, file] = await Promise.all([bake(HERE, "far"), robot(keep, how.who)]);
    const who = keep.own("gus").who || "gus", group = new Group(), sys = new Group(), hud = new Group(); group.add(sys, hud);
    const flat = unlit(), add = unlit({ transparent: true, blending: AdditiveBlending, depthWrite: false }), dim = shade(), line = unlit({ transparent: true, depthWrite: false, opacity: 0.5 });
    const mesh = (geometry, paint, up, { name, deaf } = {}) => { const m = new Mesh(geometry, paint); if (name) m.userData.name = name; if (deaf) m.userData.deaf = true; up.add(m); return m; };

    // ---------- the night ----------
    const day = { ...byHour(22).light, sun: ["#fff0d8", 3.0, [-0.45, 0.55, 0.7]], air: 0.95, shade: 8 };
    const sky = new Sky(stage, group, NIGHT, { from: -75, to: 40, sun: null });
    { // The milky way: a pale band across the dome.
      const g = sky.dome.geometry, p = g.attributes.position.array, c = g.attributes.color.array;
      for (let o = 0; o < p.length; o += 3) { const l = hypot(p[o], p[o + 1], p[o + 2]), d = (p[o] * MILKY[0] + p[o + 1] * MILKY[1] + p[o + 2] * MILKY[2]) / l, k = exp(-((d / 0.2) ** 2)) * (0.75 + 0.25 * sin(p[o] * 0.09) * sin(p[o + 2] * 0.07 + 2)); c[o] += k * 0.07; c[o + 1] += k * 0.065; c[o + 2] += k * 0.11; }
      g.attributes.color.needsUpdate = true;
    }
    const stars = [[1, 150], [0.82, 120], [0.55, 90]].map(([near, far], i) => { const m = mesh(shapes["stars" + i], flat, group, { deaf: true }); m.scale.setScalar(far); m.frustumCulled = false; return { m, near }; });

    // ---------- the Sun ----------
    const saved = keep.own("gus").planets || {};
    const sun = { id: "sun", name: "Sun", r: SUN, home: new Vector3(), moons: [], tip: new Glide({ min: -0.6, max: 0.6, back: 2.5 }), holder: new Group(), flare: new Spring(0, 1.3, 0.55), press: new Spring(1, 3, 0.4), turn: new Glide(), pull: { k: new Spring(0, 1.1, 0.85), to: null, size: null } };
    sys.add(sun.holder);
    sun.mesh = mesh(shapes.sun, flat, sun.holder, { name: "Sun" });
    sun.glow = mesh(shapes.glow, add, sun.holder, { deaf: true });
    const boil = new Many(shapes.grain, flat, 90); boil.userData.name = "Sun"; boil.frustumCulled = false; sun.holder.add(boil);
    const spots = [...Array(90)].map((_, i) => { const y = 1 - (2 * i + 1) / 90, k = Math.sqrt(1 - y * y), a = i * 2.39996; return { at: new Vector3(cos(a) * k, y, sin(a) * k), phase: (i * 2.7) % TAU, big: 0.07 + ((i * 0.618) % 1) * 0.11 }; });

    // ---------- the planets ----------
    const orbits = mesh(shapes.orbits, line, sys, { deaf: true });
    const bodies = PLANETS.map((p, i) => {
      const look = LOOK[p.id], b = { ...p, ...look, i, a: ORBITS[i], holder: new Group(), tilt: new Group(), spin: new Group(), press: new Spring(1, 3, 0.4), pull: { k: new Spring(0, 1.1, 0.85), to: null, size: null }, turn: new Glide({ slow: 1.4 }), tip: new Glide({ min: -0.6, max: 0.6, back: 2.5 }), on: new Group(), roll: 0, moons: [], home: new Vector3() };
      b.tilt.rotation.z = look.lean; sys.add(b.holder); b.holder.add(b.tilt); b.tilt.add(b.spin); b.spin.add(b.on); // on: what turns under his finger.
      b.mesh = mesh(shapes[p.id], S, b.on, { name: p.name }); b.low = b.mesh.geometry;
      b.night = mesh(shapes.night, dim, b.holder, { deaf: true });
      if (look.air) b.rim = mesh(shapes.rim, unlit({ transparent: true, blending: AdditiveBlending, depthWrite: false, color: look.air }), b.holder, { deaf: true });
      if (p.id === "saturn") { b.tilt.rotation.set(0.34, 0, 0.25); b.ring = mesh(shapes.ring, S, b.tilt, { name: "Saturn" }); }
      b.leans = b.tilt.quaternion.clone();
      return b;
    });
    const byId = Object.fromEntries(bodies.map((b) => [b.id, b]));
    // Our Moon: a world of its own that stays with the Earth.
    const moon = { id: "moon", name: "Moon", d: 0.27, r: 0.19, moons: [], day: 0.05, i: -1, holder: new Group(), tilt: new Group(), spin: new Group(), press: new Spring(1, 3, 0.4), pull: { k: new Spring(0, 1.1, 0.85), to: null, size: null }, turn: new Glide({ slow: 1.4 }), tip: new Glide({ min: -0.6, max: 0.6, back: 2.5 }), on: new Group(), roll: 0, leans: new Quaternion(), angle: 0.9, home: new Vector3() };
    moon.holder.add(moon.tilt); moon.tilt.add(moon.spin); moon.spin.add(moon.on); sys.add(moon.holder); moon.mesh = mesh(shapes.moon, S, moon.on, { name: "Moon" }); moon.low = moon.mesh.geometry; moon.night = mesh(shapes.night, dim, moon.holder, { deaf: true }); moon.night.visible = false; byId.moon = moon; byId.sun = sun;
    // The other moons that are drawn: small stones round Mars, Jupiter and Saturn. They are seen when he is near.
    for (const b of [byId.mars, byId.jupiter, byId.saturn]) b.moons = [...Array(b.id === "mars" ? 2 : b.id === "jupiter" ? 4 : 1)].map((_, i) => { const m = mesh(shapes.pebble, S, b.holder, { name: "Moon" }); m.visible = false; return { m, out: (b.id === "saturn" ? 2.7 : 1.5) + i * 0.34, size: b.id === "mars" ? 0.09 - i * 0.02 : 0.1 + ((i * 7) % 3) * 0.02, angle: i * 2.1 + 1, fast: 0.5 - i * 0.08 }; });

    // ---------- the belt and the comet ----------
    const belt = new Many(shapes.stone, S, 150); belt.userData.name = "Rock"; belt.frustumCulled = false; sys.add(belt);
    const stones = [...Array(150)].map((_, i) => ({ a: 8.55 + ((i * 0.7548) % 1) * 1.05, at: i * 2.39996, y: (((i * 0.569) % 1) - 0.5) * 0.35, size: 0.05 + ((i * 0.381) % 1) ** 3 * 0.13 }));
    const comet = { holder: new Group(), t: 0.9 }; sys.add(comet.holder); comet.head = mesh(shapes.comet, flat, comet.holder, { name: "Comet" }); comet.head.scale.setScalar(0.36); comet.tail = mesh(shapes.tail, add, comet.holder, { deaf: true });

    // ---------- Pluto, the little one far outside ----------
    const pluto = { holder: new Group(), press: new Spring(1, 3, 0.4), turn: new Glide({ slow: 1.4 }) }; group.add(pluto.holder); pluto.mesh = mesh(shapes.pluto, S, pluto.holder, { name: "Pluto" });

    // ---------- the rocket, with him in the window ----------
    const rocket = { group: new Group(), inside: new Group(), jump: [new Spring(0, 1.4, 0.45), new Spring(0, 1.4, 0.45)], roll: new Spring(0, 1.2, 0.35), fire: 0, fly: null, hidden: 0, held: null };
    rocket.group.userData.name = "Rocket"; group.add(rocket.group); rocket.group.add(rocket.inside);
    const shell = new Group(); rocket.inside.add(shell); // What his finger finds: the body and the dome he sits under.
    mesh(shapes.rocket, S, shell, { name: "Rocket" }); mesh(shapes.glass, stage.paint.glass, shell, { deaf: true });
    const flame = mesh(shapes.flame, flat, rocket.inside, { deaf: true }); flame.position.y = -0.02;
    const him = new Robot(file.default, stage.paint); for (const p of file.default.pulls) him.t[p] = 1; him.shape();
    { him.group.updateMatrixWorld(true); const box = new Box3().setFromObject(him.group), tall = box.max.y - box.min.y, wide = max(-box.min.x, box.max.x); rocket.size = min(1.35 / tall, 0.56 / wide); rocket.tall = tall; }
    const blaze = (fire, time) => flame.scale.set(1, fire * (1 + sin(time * 31) * 0.14 + sin(time * 47) * 0.1), 1);
    const seat = () => { rocket.inside.add(him.group); him.group.scale.setScalar(rocket.size); him.group.position.set(0, 1.76 - rocket.tall * rocket.size, 0); him.group.rotation.set(0, 0, 0); him.group.updateMatrixWorld(true); };
    seat(); him.shape(); const still = new Rest(him.group, S); still.rest(true);
    chest(him, keep.stars(who, "planets"), S);

    // ---------- where everything is ----------
    const w = { app, stage, shapes, group, sys, hud, flat, add, mesh, who, blaze, bodies, byId, sun, moon, rocket, him, still, seat, mode: "far", focus: null, busy: false, gone: false, away: 0, zoom: new Spring(1, 1.6, 1), swing: new Spring(0, 1.1, 0.8), t: saved.t || 0, spin: new Glide({ x: saved.spin || 0, slow: 1.1, top: 7 }), peek: new Glide({ min: -1.2, max: 1.2, back: 1.4 }), lift: new Glide({ min: -0.25, max: 0.45, back: 1.4 }), tip: new Glide({ min: -0.16, max: 0.22, back: 1.6 }), deep: new Spring(1.4, 0.8), view: null, cam: { at: new Vector3(), h: 30, yaw: 0, pitch: 0.7 }, shape: "", arrows: null, touring: null, greeting: null };
    const say = (w.say = (text) => (w.lines.has(text) ? sound.say(text) : Promise.resolve(false)));
    w.lines = new Set(await sound.knows([...Object.values(GREET), "Touch a planet!", "Let's fly past all of them!", "Hot!", "Find Mercury!", "Find Venus!", "Find Earth!", "Find Mars!", "Find Jupiter!", "Find Saturn!", "Find Uranus!", "Find Neptune!", "Which one has rings?", "Which one is red?", "Which one is biggest?", "Which one has stripes?", "Which one is blue?", "Which one is hottest?", "Where do we live?", "Which one is smallest?", "Which one has one moon?", "Which one has two moons?", "Who comes after Earth?", "Who comes after Mars?", "Who comes after Jupiter?", "Who comes after Saturn?", "Who comes after Uranus?", "Who goes round first?", "Where does he jump highest?", "Where does he jump lowest?", "Let us land!", "Little Earths in a row.", "Pluto. A dwarf planet."]));

    /** A point of the screen, so far from the camera. */
    const anchor = (w.anchor = (x, y, far, out = new Vector3()) => { const c = stage.camera; out.set((x / stage.wide) * 2 - 1, 1 - (y / stage.high) * 2, 0.5).unproject(c).sub(c.position); const d = c.getWorldDirection(W); return out.multiplyScalar(far / out.dot(d)).add(c.position); });
    w.depth = () => stage.camera.position.distanceTo(w.cam.at);
    /** How many units there are for so many points of the screen, that far away. */
    w.units = (points, far) => (points * 2 * Math.tan((stage.camera.fov * PI) / 360) * far) / stage.high;

    /* In front of all of them the planets go round the Sun on short ovals that fill this screen, each at its own place on the way, so none covers another.
       Worked out in points of the screen and then laid into the flat they go in: what is seen is as planned, and the near ones are truly nearer. */
    const lay = { a: 1, b: 1, cx: 0, cy: 0, k: 1, sun: 78, far: 30, focal: 1000, sin: 1, cos: 0, way: new Float32Array(121) };
    function layout() {
      const wide = stage.wide, high = stage.high, tall = high > wide * 1.05, pitch = tall ? 0.95 : 0.8;
      lay.k = clamp(min(wide, high) / 390, 0.4, 1.7);
      lay.sun = tall ? min(wide * 0.2, high * 0.125) : high * 0.205;
      lay.a = tall ? wide / 2 - 44 * lay.k : min(wide * 0.36, high * 0.95);
      lay.b = tall ? high * 0.32 : high / 2 - 48 * lay.k;
      lay.cx = wide / 2; lay.cy = tall ? high * 0.505 : high * 0.52;
      stage.room = { left: 0, right: 0, top: max(0, 2 * (lay.cy - high / 2)), bottom: max(0, 2 * (high / 2 - lay.cy)) };
      const free = high - stage.room.top - stage.room.bottom;
      lay.focal = high / (2 * Math.tan((stage.camera.fov * PI) / 360)); lay.far = (lay.focal * SUN) / lay.sun; lay.sin = sin(pitch); lay.cos = cos(pitch);
      for (let i = 1; i <= 120; i++) { const t = ((i - 0.5) / 120) * TAU; lay.way[i] = lay.way[i - 1] + hypot(cos(t) * lay.a, sin(t) * lay.b); }
      w.view = { at: [0, 0, 0], h: (free * SUN) / lay.sun, pitch };
      ovals();
    }
    /** The angle so far round the oval (0 … 1), evenly by the length of the way, from the top, clockwise. */
    function along(u) { const want = (((u % 1) + 1) % 1) * lay.way[120]; let i = 1; while (i < 120 && lay.way[i] < want) i++; return ((i - 1 + (want - lay.way[i - 1]) / (lay.way[i] - lay.way[i - 1] || 1)) / 120) * TAU; }
    /** The place in the flat of the ways that is seen so many points right of the Sun and below it. */
    const flatAt = (x, y, out) => { const z = (y * lay.far) / (lay.focal * lay.sin + y * lay.cos); return out.set((x * (lay.far - z * lay.cos)) / lay.focal, 0, z); };
    /** How many units are so many points, there. */
    const at = (points, p) => (points * (lay.far - p.z * lay.cos)) / lay.focal;
    w.slot = (u, f, out = new Vector3()) => { const t = along(u); return flatAt(sin(t) * lay.a * f, -cos(t) * lay.b * f, out); };
    const nest = (i) => 0.86 + (0.14 * i) / 7;
    /* The bright ways themselves, laid the same way. */
    function ovals() {
      const p = shapes.orbits.attributes.position, was = (shapes.orbits.userData.was ||= p.array.slice());
      for (let i = 0; i < p.count; i++) {
        const x = was[i * 3], z = was[i * 3 + 2], r = hypot(x, z); let j = 0; for (let n = 1; n < 8; n++) if (abs(r - ORBITS[n]) < abs(r - ORBITS[j])) j = n;
        const t = atan2(x, z), wide = (r - ORBITS[j]) * 24, f = nest(j);
        flatAt(sin(t) * (lay.a * f + wide), -cos(t) * (lay.b * f + wide), V); p.setXYZ(i, V.x, V.y, V.z);
      }
      p.needsUpdate = true; shapes.orbits.computeBoundingSphere();
    }
    const farView = () => ({ at: () => V.fromArray(w.view.at), h: w.view.h, yaw: 0, pitch: w.view.pitch });
    const radius = (b) => (b === sun ? SUN : b.far);
    w.radius = radius;
    const nearView = (b) => {
      const r = radius(b) * (b.id === "saturn" ? 1.75 : b.id === "uranus" ? 1.12 : 1), wide = stage.wide, high = stage.high, free = high - stage.room.top - stage.room.bottom, p = b.home; // Its own place on its way, also when it stands in a row just now.
      return { at: () => V.copy(b.holder.position), h: (free * 2 * r) / (0.72 * min(wide, high * 0.82)), yaw: b === sun ? 0 : atan2(-p.x, -p.z) + 0.85, pitch: 0.14 };
    };

    /** The light where he is near a world: from the side on which he sees the Sun, and always over his shoulder too, wherever he came from. So it is mostly bright, with a dark edge away from the Sun. (Straight from the Sun it came from behind: Jupiter and Saturn were dark.) */
    w.sunny = (yaw) => { const s = stage.high > stage.wide ? 0.28 : 0.5; return [sin(yaw) * 0.75 + cos(yaw) * s, 0.6, cos(yaw) * 0.75 - sin(yaw) * s]; };

    /** The camera flies, unbroken, and the rocket with it. to: a planet to be near, or null for the whole sky. */
    async function fly(b, { seconds = 1.3, quiet = false } = {}) {
      if (w.mode === "fly" || w.gone) return false;
      if (w.mode === "land") await w.close.leaveLand();
      if (w.mode === "compare") w.endSide();
      if (w.asking.open) w.asking.close();
      w.hint?.done();
      const was = w.focus, from = { at: w.cam.at.clone(), h: w.cam.h, yaw: w.cam.yaw, pitch: w.cam.pitch }, to = b ? nearView(b) : (layout(), farView()), a0 = w.away;
      w.mode = "fly"; if (b) w.focus = b; const turn = ((((to.yaw - from.yaw) % TAU) + PI * 3) % TAU) - PI;
      if (b && b !== sun) w.close.prepare(b); if (was && was !== b) w.close.leave(was);
      w.zoom.to = 1; w.greeting = null;
      if (!quiet) { sound.play("whoosh", { gain: 0.5 }); rocket.roll.kick(1.5); }
      rocket.fly = { to: b || was, k: 0 };
      stage.tone({ sun: ["#fff0d8", 3.1, b ? w.sunny(to.yaw) : [-0.45, 0.55, 0.7]], air: 0.95 }, seconds);
      await film.play(stage.calm ? 0.01 : seconds, (k) => {
        const e = ease.inOut(k), h = from.h * (to.h / from.h) ** e, along = abs(from.h - to.h) < 0.01 ? e : (from.h - h) / (from.h - to.h);
        w.cam.h = h; w.cam.at.lerpVectors(from.at, to.at(), along); w.cam.yaw = from.yaw + turn * e; w.cam.pitch = mix(from.pitch, to.pitch, e);
        w.away = b ? max(a0, ease.inOut(clamp(k * 1.5))) : a0 * (1 - ease.inOut(clamp(k * 1.5 - 0.4))); rocket.fly.k = k;
      }, (t) => t);
      rocket.fly = null; w.mode = b ? "near" : "far"; if (!b) { w.focus = null; w.cam.yaw = 0; teach(); }
      return true;
    }
    w.fly = fly;
    /* Back from a world for the first time: a planet can be pulled onto another. The hand shows it, until he has seen it or done it. */
    let dragged = false;
    function teach() {
      if (dragged || app.guide.shown.has("planets:drag")) return;
      w.hint = app.guide.do({ say: "Pull the Earth to Jupiter!", key: "planets:drag", after: 1.2, at: () => byId.earth.holder.position, to: () => byId.jupiter.holder.position, off: () => w.mode !== "far" || w.busy || w.asking.open });
    }
    /* At a world: two big arrows to the one before and the one after, and the small Sun at the top back to all of them. */
    function arrows(on) {
      if (on && !w.arrows) w.arrows = [app.ui.button({ icon: "M15 5l-7 7 7 7", label: "Before", place: "left", on: () => next(-1) }), app.ui.button({ icon: "M9 5l7 7-7 7", label: "Next", place: "right", on: () => next(1) })];
      if (!on && w.arrows) { for (const b of w.arrows) b.remove(); w.arrows = null; }
    }
    function next(by) {
      w.touring = null; if (w.busy || w.mode !== "near") return;
      const i = w.focus === moon ? (by > 0 ? 3 : 4) : ORDER.indexOf(w.focus.id);
      sound.play("tap", { gain: 0.5 }); visit(byId[ORDER[(i + by + ORDER.length) % ORDER.length]]);
    }
    function goBack() { w.touring = null; if (w.busy || w.mode === "fly") return; if (w.mode === "land") return void w.close.leaveLand(); if (w.mode === "near") fly(null); }

    /* He comes to a world: it turns to him, says who it is, and does its own thing. */
    async function visit(b) { w.touring = null; if (await fly(b)) greet(b); }
    async function greet(b) {
      if (w.gone || w.focus !== b || w.mode !== "near") return;
      const token = (w.greeting = {}), on = () => w.greeting === token && w.focus === b && w.mode === "near" && !w.gone;
      const said = w.lines.has(GREET[b.id]) ? say(GREET[b.id]) : sound.say(b.name);
      b.press.kick(1.6);
      film.play(1.2, (t) => { if (!b.turn.held) b.turn.x = TAU * ease.inOut(t); }, (t) => t).then(() => { if (!b.turn.held) b.turn.set(0); });
      film.wait(0.6).then(() => {
        if (!on()) return;
        rejoice(b);
        if (b === sun) flare(); else w.close.touchAt(b, null);
      });
      await said;
      // Where he can set down, a voice says so and the hand shows the rocket: without that he would never find it.
      if (on() && (b === moon || b.id === "mars")) w.hint = app.guide.do({ say: () => say("Let us land!"), key: "planets:land", hand: true, at: () => rocket.middle, off: () => w.mode !== "near" || w.focus !== b || w.busy || w.asking.open });
    }
    w.visit = visit; w.greet = greet;
    /** The world itself is glad: it sparkles and its moons jump. */
    function rejoice(b) {
      const r = radius(b) * (b === sun ? 1.1 : 1.2); b.dance = 1;
      for (let i = 0; i < 3; i++) bits.spark(V.set(sin(i * 2.1 + 0.5), cos(i * 2.1 + 0.5), 0.5).multiplyScalar(r).applyQuaternion(stage.camera.quaternion).add(b.holder.position), 6, { color: C.amber.c, fast: r * 1.6, size: r * 0.04 });
      if (b === byId.earth) moon.press.kick(4);
    }
    w.rejoice = (b) => { rejoice(b); film.play(1.1, (t) => (rocket.loop = t)).then(() => (rocket.loop = 0)); };

    /* The tour: past all of them in their order, counted, and any touch stops it. */
    async function tour() {
      const token = (w.touring = {}), seen = touch.last, on = () => w.touring === token && touch.last === seen && !w.gone;
      rocket.roll.kick(5); sound.play("whirr", { gain: 0.6 });
      await say("Let's fly past all of them!"); await film.wait(0.5);
      for (const [i, b] of bodies.entries()) {
        if (!on() || !(await fly(b, { seconds: 1.2 })) || !on()) return;
        b.press.kick(2); await sound.say(COUNT[i]); await film.wait(0.15); if (!on()) return;
        rejoice(b); await sound.say(b.name); await film.wait(0.9);
      }
      if (!on()) return;
      await fly(null); if (on()) w.say("Touch a planet!");
    }
    w.tour = tour;

    // ---------- his finger ----------
    /* Only what is well inside the picture and not on its way somewhere can be touched: what he reaches for is what he gets. */
    const inside = (w.inside = (v) => { const s = stage.spot(v); return s[0] >= 36 && s[1] >= 36 && s[0] <= stage.wide - 36 && s[1] <= stage.high - 36; });
    const moving = (b) => (b.pull.k.x > 0.04 && b.pull.k.x < 0.96) || (w.mode === "far" && !w.asking.open && w.away > 0.1);
    // A pull at empty sky moves only the view: from far the whole system comes round, at a world he looks round it and the world stays still.
    const turner = {
      get fast() { return w.mode === "far" && abs(w.spin.v) > 1.2; },
      grab() { (w.focus ? w.peek : w.spin).grab(); (w.focus ? w.lift : w.tip).grab(); },
      drag(dx, dy) { const k = 2.6 / max(stage.wide, 360); if (w.focus === byId.mars && w.mode === "near") return; if (w.focus) { w.peek.drag(-dx * k); w.lift.drag(dy * k * 0.5); } else { w.spin.drag(dx * k); w.tip.drag(dy * k * 0.35); } },
      free() { for (const g of [w.spin, w.tip, w.peek, w.lift]) g.free(); },
    };
    touch.turns = turner;
    // Seen from far: a tap flies there; pulled, the planet comes along on his finger.
    const spotOf = (o) => stage.spot(o.holder.position);
    for (const b of bodies) {
      let carried = null;
      touch.add({
        at: () => b.holder.position, // As big as it is drawn: a ball is its radius; Saturn counts by its true shape, for the rings.
        reach: () => b.holder.scale.x * stage.per(b.holder.position), box: () => (b.id === "saturn" ? around(stage, b.tilt, b.holder.position) : null), shape: () => (b.id === "saturn" ? b.tilt : null),
        off: () => !(w.mode === "far" || w.asking.has(b)) || (w.mode === "far" && b.shown < 0.3) || moving(b) || !inside(b.holder.position),
        down() { carried = null; b.turn.grab(); b.press.kick(2.2); sound.play("tick", { gain: 0.5 }); },
        move(p) { if (w.busy || w.asking.open || (!carried && hypot(p.x - p.from[0], p.y - p.from[1]) < 14)) return; if (!carried) { carried = new Vector3(); sound.play("pop", { gain: 0.6 }); b.pull.far = stage.camera.position.distanceTo(b.holder.position); b.pull.size = () => radius(b) * 1.2; const held = carried; b.pull.to = () => held; b.pull.k.to = 1; } anchor(p.x, p.y, b.pull.far, carried); b.turn.drag(p.dx * 0.012); },
        up(p, lifted) {
          b.turn.free();
          if (!carried) return; carried = null; b.pull.k.to = 0;
          if (!lifted) return;
          // Onto the one that lies under his finger, as big as it is drawn; where two are near, the nearer edge.
          const off = (o) => hypot(p.x - spotOf(o)[0], p.y - spotOf(o)[1]) - o.holder.scale.x * stage.per(o.holder.position), other = bodies.filter((o) => o !== b && o.shown > 0.3 && off(o) < 10).sort((m, n) => off(m) - off(n))[0];
          if (other) side(b, other); else sound.play("slide", { gain: 0.5 });
        },
        tap() {
          if (w.busy) return;
          if (w.asking.has(b)) return void w.asking.choose(b);
          if (w.asking.hints(b)) { b.press.kick(3); return void sound.say(b.name); }
          if (w.asking.open) w.asking.close();
          visit(b);
        },
      });
    }
    // Pulled, the Sun turns under his finger, and only the Sun.
    touch.add({ at: () => sun.holder.position, reach: () => sun.holder.scale.x * SUN * stage.per(sun.holder.position), down: () => { sun.turn.grab(); sun.tip.grab(); }, move: (p) => { sun.turn.drag(p.dx * 0.012); sun.tip.drag(p.dy * 0.006); }, up: () => { sun.turn.free(); sun.tip.free(); }, off: () => moving(sun) || !(w.asking.has(sun) || w.asking.hints(sun) || (w.mode === "far" && w.away < 0.5) || (w.mode === "near" && w.focus === sun)), tap: () => { if (w.busy) return; if (w.asking.has(sun)) return void w.asking.choose(sun); if (w.asking.hints(sun)) { sun.press.kick(3); return void sound.say("Sun"); } if (w.mode === "near") return void hot(); if (w.asking.open) w.asking.close(); sound.play("sizzle", { gain: 0.6 }); visit(sun); } });
    function flare() {
      sun.flare.kick(7); sound.play("sizzle", { gain: 0.8 }); film.wait(0.25).then(() => sound.play("whoosh", { gain: 0.6 }));
      for (let i = 0; i < 3; i++) bits.spark(V.set(sin(i * 2.1), cos(i * 2.1), 0.4).multiplyScalar(SUN * 1.1).applyQuaternion(stage.camera.quaternion).add(sun.holder.position), 9, { color: C.amber.c, fast: 5, size: 0.14 });
    }
    function hot() {
      flare(); rocket.jump[0].kick(420); rocket.jump[1].kick(260); rocket.roll.kick(4); (w.lines.has("Hot!") ? say("Hot!") : sound.say("Sun"));
    }
    w.hot = hot;
    touch.add({ at: () => pluto.holder.position, reach: () => pluto.holder.scale.x * stage.per(pluto.holder.position), off: () => !pluto.holder.visible || w.mode !== "far" || w.away > 0.1, down: () => pluto.turn.grab(), move: (p) => pluto.turn.drag(p.dx * 0.02), up: () => pluto.turn.free(),
      tap() { pluto.press.kick(4); pluto.turn.v += 7; sound.play("sparkle", { gain: 0.7 }); bits.spark(pluto.holder.position.clone(), 10, { color: C.foam.c, size: w.units(3, w.depth()) }); (w.lines.has("Pluto. A dwarf planet.") ? say("Pluto. A dwarf planet.") : sound.say("Pluto")); } });
    touch.add({ at: () => comet.holder.position, reach: () => comet.holder.scale.x * 0.36 * stage.per(comet.holder.position), move() {}, off: () => w.mode !== "far" || w.away > 0.1 || !inside(comet.holder.position) || stage.spot(comet.holder.position).every((v, i) => i === 2 || v < 130) || [...bodies, sun, { holder: rocket.group }].some((o) => { const a = stage.spot(o.holder.position), c = stage.spot(comet.holder.position); return hypot(a[0] - c[0], a[1] - c[1]) < 100; }), tap: () => { sound.play("sparkle"); bits.spark(comet.holder.position.clone(), 14, { color: C.glow.c }); sound.say("Comet"); } });
    /* The world he lets the rocket go on: as big as it is drawn and 10 points around it, the nearer edge where two are near. Only what a tap would fly to. */
    const under = (p) => {
      if (w.asking.open || (w.mode !== "far" && w.mode !== "near")) return null;
      const gap = (o) => { const [x, y] = spotOf(o); if (o.id !== "saturn") return hypot(p.x - x, p.y - y) - o.holder.scale.x * stage.per(o.holder.position); const [a, b] = around(stage, o.tilt, o.holder.position); return max(abs(p.x - x) - a, abs(p.y - y) - b); };
      return (w.mode === "far" ? [...bodies, sun] : w.focus === byId.earth ? [moon] : []).filter((o) => o.shown > 0.3 && gap(o) <= 10).sort((a, b) => gap(a) - gap(b))[0] || null;
    };
    let pulled = false;
    touch.add({
      at: () => rocket.middle || (rocket.middle = new Vector3()), box: () => around(stage, shell, rocket.middle), shape: () => shell, off: () => w.mode === "fly" || w.mode === "land" || !inside(rocket.middle),
      // Pulled, it comes along on his finger: only the rocket. Let go on a world it flies there, anywhere else it springs home.
      down: () => { rocket.held = true; pulled = false; },
      move: (p) => { if (w.busy || (!pulled && hypot(p.x - p.from[0], p.y - p.from[1]) < 14)) return; pulled = true; rocket.jump[0].to = p.x - p.from[0]; rocket.jump[1].to = p.y - p.from[1]; },
      up: (p, lifted) => { rocket.held = false; rocket.jump[0].to = rocket.jump[1].to = 0; const o = pulled && lifted && !w.busy && under(p); pulled = false; if (!o) return; sound.play("whirr", { gain: 0.6 }); visit(o); },
      tap() {
        if (w.busy) return;
        if (w.mode === "near" && (w.focus === moon || w.focus?.id === "mars")) return void w.close.land(w.focus);
        rocket.jump[1].kick(-260); bits.spark(rocket.middle.clone(), 8, { size: 0.05 });
        if (w.mode === "far" && !w.asking.open) return void tour();
        sound.play("whirr", { gain: 0.6 }); rocket.roll.kick(5); sound.say("Rocket");
      },
    });
    /* The small Sun at the top: back to all of them. */
    const home = new Group(); group.add(home); home.visible = false;
    mesh(shapes.sun, flat, home, { name: "Sun" }); mesh(shapes.glow, add, home, { deaf: true }).scale.setScalar(0.8);
    touch.add({ first: true, small: true, at: () => home.position, reach: () => home.scale.x * stage.per(home.position), off: () => !home.visible || w.mode === "fly", tap: () => { sound.play("tap", { gain: 0.6 }); goBack(); } });
    // Down on the Moon or Mars, low is the ground he stands on and high is the sky.
    // A tap beside the planet flies back. From far, the sky itself answers (answer.js).
    touch.rest = { tap: (p) => { if (w.busy) return true; if (w.asking.open) { if (w.asking.near(p)) w.asking.again(1), w.asking.tell(); else { w.asking.close(); sound.play("whoosh", { gain: 0.4 }); } return true; } if (w.mode === "near") { sound.play("tap", { gain: 0.5 }); fly(null); return true; } if (w.mode === "land") { if (p.y > stage.high * 0.5) w.close.ground(p); else { sound.play("tap", { gain: 0.5 }); w.close.leaveLand(); } return true; } if (w.mode === "compare") { w.endSide?.(); return true; } return stony(p); } };
    // Stone and cloud are two surfaces for which answer.js has no sound yet: those answer here. (Gone once it knows them.)
    function stony(p) {
      const hit = app.answer.under(p.x, p.y); if (!hit || hit.what < 9) return false;
      const thing = app.answer.thing(hit); sound.play("knock", { gain: 0.5, rate: 0.9 + Math.random() * 0.3 }); bits.puff(hit.point.clone(), 5, { color: C.stone.c, size: w.units(6, w.depth()), wide: w.units(30, w.depth()), up: w.units(20, w.depth()) }); app.answer.call(thing?.name);
      return true;
    }

    // ---------- side by side ----------
    /* Both as they are in truth, one beside the other; for a great one, little Earths roll into a row in front of it and are counted. */
    const little = new Many(shapes.earth, S, 12); little.userData.name = "Earth"; little.frustumCulled = false; little.count = 0; group.add(little);
    async function side(a, b) {
      if (w.mode !== "far" || w.gone) return;
      dragged = true; w.hint?.done();
      const [big, small] = a.d >= b.d ? [a, b] : [b, a], n = big.d >= 3 ? earths(big.id) : 0, token = {}; w.mode = "compare"; w.side = token; const on = () => w.side === token && !w.gone;
      w.endSide = () => { if (!on()) return; w.side = null; w.mode = "far"; little.count = 0; for (const o of [a, b]) o.pull.k.to = 0; film.play(0.6, (t) => (w.away = 1 - t)); };
      sound.play("sparkle", { gain: 0.6 }); film.play(0.7, (t) => (w.away = max(w.away, t)));
      const depth = () => w.depth() * 0.8, layoutSide = () => { const wide = stage.wide, high = stage.high, tall = high > wide, r = min(wide * (tall ? 0.34 : 0.22), high * (tall ? 0.2 : 0.34)); return { r, big: tall ? [wide * 0.5, high * 0.38] : [wide * 0.6, high * 0.45], small: tall ? [wide * 0.5, high * 0.38 + r * (big.id === "saturn" ? 1.3 : 1) + max(36, (r * small.d) / big.d) + 26] : [wide * 0.6 - r * (big.id === "saturn" ? 2.3 : 1) - max(30, (r * small.d) / big.d) - 40, high * 0.45] }; };
      const place = new Vector3(), place2 = new Vector3();
      big.pull.to = () => anchor(...layoutSide().big, depth(), place); big.pull.size = () => w.units(layoutSide().r, depth()); big.pull.k.to = 1;
      small.pull.to = () => anchor(...layoutSide().small, depth(), place2); small.pull.size = () => w.units(max(3, (layoutSide().r * small.d) / big.d), depth()); small.pull.k.to = 1;
      w.row = { n, shown: 0, at: [], layout: layoutSide, big, depth };
      sound.say(big.name); await film.wait(1.5); if (!on()) return;
      if (n) {
        say("Little Earths in a row."); await film.wait(0.4);
        for (let i = 0; i < n && on(); i++) { w.row.shown = i + 1; w.row.at[i] = 0; sound.play("plop", { rate: 0.9 + i * 0.04, gain: 0.6 }); film.play(0.45, (t) => (w.row.at[i] = t)); sound.say(COUNT[i]); await film.wait(0.62); }
        await film.wait(2.4);
      } else await film.wait(2.6);
      if (on()) w.endSide();
    }

    // ---------- their names, big, under each ----------
    const bright = like(C.cream, { g: 0.7, r: 0.6 }), dark = like(C.ink, { r: 1 });
    pluto.name = "Pluto";
    for (const b of [...bodies, sun, moon, pluto]) { const g = word(b.name, { high: 1, paint: b === sun ? C.ink : bright, thick: 0.12, round: 0.012 }); if (b !== sun) g.join(word(b.name, { high: 1, paint: dark, thick: 0.02, round: -0.07 }), [0, 0, -0.1]); /* A dark edge: read before rings and on bright worlds too. */ b.tag = mesh(g.build([0, 0, 0], 0), S, group, { name: b.name }); b.tag.visible = false; }
    function names() {
      const d = w.depth() * 0.45, k = lay.k, high = 30 * min(k, 1.35), cam = stage.camera;
      { const t = pluto.tag, p = pluto.holder.position, d2 = w.depth() * 0.45; t.visible = pluto.holder.visible && w.away < 0.15; if (t.visible) { const s = stage.spot(p); anchor(s[0], s[1] + pluto.holder.scale.x * stage.per(p) + 12, d2, t.position); t.quaternion.copy(cam.quaternion); t.scale.setScalar(w.units(18, d2)); } }
      for (const b of [...bodies, sun, moon]) {
        const shown = w.asking.open || w.mode === "compare" || w.mode === "land" ? false : w.mode === "far" ? b !== moon && w.away < 0.15 : w.mode === "near" && w.focus === b;
        b.tag.visible = shown; if (!shown) continue;
        const s = stage.spot(b.holder.position), r = (b === sun ? SUN : 1) * b.holder.scale.x * stage.per(b.holder.position), size = w.mode === "near" ? high * 1.5 : high, half = b.name.length * size * 0.27;
        const y = b === sun ? s[1] + r * 0.45 : min(stage.high - 22, s[1] + r * (b.id === "saturn" && w.mode === "near" ? 1.35 : 1) + size * 0.55);
        anchor(clamp(s[0], half + 4, stage.wide - half - 4), y, d, b.tag.position); b.tag.quaternion.copy(cam.quaternion); b.tag.scale.setScalar(w.units(size, d));
      }
    }

    // ---------- each picture ----------
    w.close = new Close(w);
    (w.aim = () => (w.goal = new Goal(app, { up: hud, at: [0, 0, 0], size: 1, bits, of: [who, "planets"] })))(); hud.userData.name = "Star";
    w.crown = () => chest(him, keep.stars(who, "planets"), S);
    w.asking = new Asking(w);
    function step(dt, time) {
      const shape = stage.wide + " " + stage.high, frozen = w.mode !== "far" || w.asking.open;
      if (w.shape !== shape) { w.shape = shape; layout(); if (w.mode === "near" || w.mode === "land") { const to = nearView(w.focus); w.cam.h = to.h; } }
      w.spin.step(dt); w.tip.step(dt); w.peek.step(dt); w.lift.step(dt);
      if (!frozen && !stage.calm) w.t += dt;
      // The camera.
      if (w.mode === "far" || w.mode === "compare") { const k = min(1, dt * 4), v = w.view; w.cam.at.lerp(V.fromArray(v.at), k); w.cam.h = mix(w.cam.h, v.h, k); w.cam.yaw = mix(w.cam.yaw, 0, k); w.cam.pitch = mix(w.cam.pitch, v.pitch + w.tip.x, k); }
      else if (w.mode === "near") w.cam.at.copy(w.focus.holder.position);
      // While it turns, the eye swings a little after it, and settles again: it has weight.
      w.swing.to = w.mode === "far" ? clamp(-w.spin.v * 0.04, -0.05, 0.05) : w.mode === "near" ? clamp(-w.focus.turn.v * 0.04, -0.12, 0.12) : 0;
      const close = w.mode === "near" || w.mode === "land";
      stage.look({ at: w.cam.at.toArray(), w: 0.1, h: w.cam.h / w.zoom.step(dt), yaw: w.cam.yaw + w.swing.step(dt) + (close ? w.peek.x : 0), pitch: w.cam.pitch + (close ? w.lift.x : 0) }, true); stage.camera.updateMatrixWorld(true);
      const cam = stage.camera;
      for (const s of stars) { s.m.position.copy(cam.position).multiplyScalar(s.near); s.m.rotation.y = time * 0.002 * (2 - s.near) + w.spin.x * 0.06; }
      sky.step(dt);

      // The Sun.
      const rest = 1 - w.away, flare = sun.flare.step(dt), big = SUN;
      { const k = clamp(sun.pull.k.step(dt)), on = sun.pull.to && k > 0.001; if (!on && sun.pull.k.to === 0) sun.pull.to = null;
        sun.shown = w.focus === sun ? 1 : max(rest, k); sun.turn.step(dt); sun.tip.step(dt); sun.holder.position.set(0, 0, 0); if (on) sun.holder.position.lerp(sun.pull.to(), k);
        sun.holder.scale.setScalar(max(0.001, (on ? mix(1, sun.pull.size() / big, k) : 1) * ease.inOut(clamp(sun.shown)) * sun.press.step(dt))); }
      sun.holder.visible = sun.shown > 0.01;
      sun.mesh.scale.setScalar(big * (1 + flare * 0.08)); sun.rolled = (sun.rolled || 0) + dt * 0.06; sun.mesh.rotation.y = sun.rolled + sun.turn.x; sun.mesh.rotation.x = sun.tip.x;
      sun.glow.quaternion.copy(cam.quaternion); sun.glow.rotateZ(time * 0.04); sun.glow.scale.setScalar(big * (1 + sin(time * 1.3) * 0.025 + flare * 0.5));
      for (let i = 0; i < spots.length; i++) { const s = spots[i], k = 0.5 + 0.5 * sin(time * 1.1 + s.phase); Q.setFromAxisAngle(UP, time * 0.06); V.copy(s.at).applyQuaternion(Q).multiplyScalar(big * (0.975 + k * 0.03 + flare * 0.1 * (i % 9 === 0 ? 4 : 1))); M.compose(V, Q, S3.setScalar(s.big * (0.45 + k * 0.75) * (w.focus === sun ? 0.6 : 1))); boil.setMatrixAt(i, M); }
      boil.instanceMatrix.needsUpdate = true;

      // The planets on their ways.
      line.opacity = 0.5 * rest * rest; orbits.visible = rest > 0.02;
      for (const b of bodies) {
        const k = clamp(b.pull.k.step(dt)), t = along(1 / 16 + b.i / 8 + w.spin.x / TAU + w.t * 0.004), f = nest(b.i), round = w.t * (1.3 - b.i * 0.12), pts = PTS[b.id] * lay.k;
        // Each goes its own little round, the inner ones faster; and none leaves the screen.
        const out = pts * (b.id === "saturn" ? 2.2 : 1) + 3, x = clamp(sin(t) * lay.a * f + cos(round) * 5, out - lay.cx, stage.wide - lay.cx - out);
        flatAt(x, -cos(t) * lay.b * f + sin(round) * 5, V); b.home.copy(V); b.far = at(pts, V);
        if (b.pull.to && k > 0.001) V.lerp(b.pull.to(), k); else if (k <= 0.001 && b.pull.k.to === 0) b.pull.to = null;
        b.holder.position.copy(V);
        b.shown = w.focus === b ? 1 : max(rest, k);
        place(b, dt, time, b.pull.to && k > 0.001 ? mix(radius(b), b.pull.size(), k) : radius(b));
      }
      // Our Moon goes round the Earth.
      { const e = byId.earth, k = clamp(moon.pull.k.step(dt)); if (w.mode !== "fly" && w.focus !== moon && !w.asking.open) moon.angle += dt * 0.32;
        // Round the Earth as he sees it, so that it never hides behind. At the Earth it keeps to where there is room: over it on a phone held upright, beside it sideways; never on the rocket or a button.
        moon.far = e.far * 0.29; const out = max(radius(e), e.holder.scale.x), upright = stage.high > stage.wide;
        let x = sin(moon.angle) * 1.3, y = cos(moon.angle) * 1.15;
        if (w.focus === e) { const k = sin(moon.angle); x = upright ? sin(k * 1.25) * 1.1 : -1.5 - 0.1 * cos(moon.angle); y = upright ? cos(k * 1.25) * 1.25 : k * 0.65; }
        V.setFromMatrixColumn(cam.matrixWorld, 0).multiplyScalar(x * out); W.setFromMatrixColumn(cam.matrixWorld, 1).multiplyScalar(y * out); V.add(W).add(e.holder.position);
        if (w.focus === moon) V.copy(moon.home); else moon.home.copy(V);
        if (moon.pull.to && k > 0.001) V.lerp(moon.pull.to(), k); else if (k <= 0.001 && moon.pull.k.to === 0) moon.pull.to = null;
        moon.holder.position.copy(V); moon.shown = w.focus === moon || w.focus === e || (w.asking.q?.kind === "moons" && e.pull.k.x > 0.4) ? 1 : max(e.shown * (1 - e.pull.k.x), k);
        place(moon, dt, time, moon.pull.to && k > 0.001 ? mix(radius(moon), moon.pull.size(), k) : radius(moon)); }
      // The row of little Earths.
      if (w.row && w.mode === "compare") {
        const { n, big: b, at, layout: l, depth, shown } = w.row, d = l(), one = d.r / b.d, far = depth() - w.units(d.r, depth()) * 1.25; little.count = shown;
        for (let i = 0; i < shown; i++) { const t = ease.out(at[i] ?? 0), x = d.big[0] - d.r + one * (2 * i + 1) * (b.d / n), from = d.big[0] - d.r - 60; anchor(mix(from, x, t), d.big[1], far, V); Q.setFromAxisAngle(Z, (1 - t) * 6); M.compose(V, Q, S3.setScalar(w.units(one * (b.d / n), far) * 0.96)); little.setMatrixAt(i, M); }
        little.instanceMatrix.needsUpdate = true;
      } else little.count = 0;

      // The belt and the comet.
      belt.visible = rest > 0.02;
      if (belt.visible) { for (let i = 0; i < stones.length; i++) { const s = stones[i], u = s.at / TAU + w.t * 0.002 + w.spin.x / TAU; w.slot(u, nest(3.5) + (s.a - 9) * 0.03, V); Q.setFromAxisAngle(S3.set(0.6, 0.8, 0), u * 20 + i); M.compose(V, Q, S3.setScalar(at(s.size * 16 * lay.k, V) * rest)); belt.setMatrixAt(i, M); } belt.instanceMatrix.needsUpdate = true; }
      comet.t += dt * (stage.calm ? 0.02 : 0.085); comet.holder.visible = rest > 0.02;
      { const u = comet.t; flatAt(cos(u) * stage.wide * 0.8, sin(u) * lay.b * 1.25, comet.holder.position); comet.holder.position.y = 1; comet.holder.scale.setScalar(max(0.001, rest));
        // Its tail always points away from the Sun, and is turned flat to him.
        const out = V.copy(comet.holder.position).normalize(), eye = W.copy(cam.position).sub(comet.holder.position).normalize(), side = S3.crossVectors(eye, out).normalize(), face = eye.crossVectors(out, side).normalize();
        M.makeBasis(out, side, face); comet.tail.quaternion.setFromRotationMatrix(M); }

      // Pluto keeps to the lower left, outside all the ways.
      { const d = w.depth() * 0.9, tall = stage.high > stage.wide; pluto.holder.visible = rest > 0.02 && w.mode !== "land"; pluto.turn.step(dt); anchor(tall ? stage.wide * 0.14 : 46, stage.high - (tall ? 62 : 58) + (stage.calm ? 0 : sin(time * 0.8) * 4), d, pluto.holder.position); pluto.holder.scale.setScalar(max(0.001, w.units(14 * lay.k, d) * pluto.press.step(dt) * rest)); pluto.mesh.rotation.y = stage.calm ? 0 : sin(time * 0.5) * 0.5 + pluto.turn.x; }

      rocketStep(dt, time);
      arrows((w.mode === "near" || (w.mode === "fly" && !!w.arrows && !!w.focus)) && !w.busy);
      // The small Sun at the top.
      home.visible = w.mode === "near" || w.mode === "land";
      if (home.visible) { const d = w.depth() * 0.5; anchor(stage.wide * (stage.high > stage.wide ? 0.5 : 0.7), stage.high > stage.wide ? 58 : 50, d, home.position); home.quaternion.copy(cam.quaternion); home.scale.setScalar(w.units(28, d) * (1 + sin(time * 2) * 0.04)); }
      names();
      // The star he works for hangs in the corner.
      { const d = w.depth() * 0.55, size = clamp(min(stage.wide, stage.high) * 0.1, 46, 80), at = stage.wide > stage.high ? [stage.wide - size * 0.9, size * 1.15] : [stage.wide - size * 0.85, size * 1.3]; anchor(at[0], at[1], d, hud.position); hud.quaternion.copy(cam.quaternion); hud.scale.setScalar(w.units(size, d) / 1.15); }
      w.close.step(dt, time); w.asking.step(dt, time);
    }
    function place(b, dt, time, r) {
      const k = b.press.step(dt);
      b.holder.visible = b.shown > 0.01; if (!b.holder.visible) return;
      b.holder.scale.setScalar(max(0.001, r * ease.inOut(clamp(b.shown)) * k));
      b.turn.step(dt); b.tip.step(dt);
      if (!stage.calm && w.mode !== "land") b.spin.rotation.y += b.day * dt * (w.focus === b ? 0.35 : 1);
      b.on.rotation.y = b.turn.x;
      // What his finger tips, tips towards him: about the camera's level. (roll: Uranus, rolling like a ball.)
      b.tilt.quaternion.copy(b.leans).premultiply(Q.setFromAxisAngle(S3.setFromMatrixColumn(stage.camera.matrixWorld, 0), b.tip.x));
      if (b.follow) b.tilt.quaternion.premultiply(b.follow); // Mars turns under the rover he drives.
      if (b.roll) b.tilt.quaternion.premultiply(Q.setFromAxisAngle(S3.setFromMatrixColumn(stage.camera.matrixWorld, 2), b.roll));
      b.night.quaternion.setFromUnitVectors(Z, stage.from); // The dark side looks away from the light.
      b.dance = max(0, (b.dance || 0) - dt * 0.5);
      b.night.visible = w.focus === b && w.mode !== "land";
      if (b.rim) { b.rim.quaternion.copy(stage.camera.quaternion); b.rim.visible = !(w.mode === "land" && w.focus === b); }
      const moons = w.focus === b || b.pull.k.x > 0.4;
      for (const m of b.moons) { m.m.visible = moons; if (!moons) continue; m.angle += dt * m.fast; m.angle += dt * b.dance * 5; m.m.position.set(sin(m.angle) * m.out, sin(m.angle) * 0.14 + Math.abs(sin(time * 9 + m.out * 5)) * b.dance * 0.5, cos(m.angle) * m.out); m.m.scale.setScalar(m.size * (1 + b.dance * 0.6)); m.m.rotation.y += dt; }
    }
    function rocketStep(dt, time) {
      const wide = stage.wide, high = stage.high, tall = high > wide, size = clamp(min(wide, high) * 0.27, 100, 190), r = rocket, at = w.mode !== "far" && !!w.focus;
      // In front of all of them it waits at the lower right; at a world the arrows are there, and it steps between them.
      let x = tall && at ? wide * 0.5 : wide - size * (at ? 1.45 : 0.68) /* Leaning, its fin needs that much. */, y = tall || !at ? high - size * 0.6 - 20 : high * 0.6, big = size, lean = 0.2;
      if (w.mode === "land") return w.close.rocket(dt, time);
      const jx = r.jump[0].step(dt), jy = r.jump[1].step(dt); x = clamp(x + jx, size * 0.4, wide - size * 0.4); y = clamp(y + jy, size * 0.6, high - size * 0.5);
      let fire = 0.12;
      if (r.fly) { // It turns its nose to where it goes, fires, and flies there in a curve.
        const k = r.fly.k, s = sin(PI * k), there = r.fly.to ? stage.spot(r.fly.to.holder.position) : [wide / 2, high / 2], tx = clamp(there[0], 0, wide), ty = clamp(there[1], 0, high);
        const gx = mix(x, tx, s * 0.8), gy = mix(y, ty, s * 0.8) - s * high * 0.08; lean = mix(lean, -atan2(tx - x, y - ty), clamp(s * 1.6)); x = gx; y = gy; big = size * (1 - s * 0.3); fire = 0.3 + s * 0.9;
      }
      const loop = r.loop || 0; x += sin(loop * TAU) * size * 0.7; y -= (1 - cos(loop * TAU)) * size * 0.6; lean -= loop * TAU;
      const d = w.depth() * 0.5, bob = stage.calm ? 0 : sin(time * 1.4) * 4;
      r.points = big; r.group.scale.setScalar(w.units(big, d) / 2.1);
      anchor(x, y + bob, d, r.group.position); (r.middle ||= new Vector3()).copy(r.group.position);
      r.group.quaternion.copy(stage.camera.quaternion); r.group.rotateZ(lean + r.roll.step(dt) * 0.3 + (stage.calm ? 0 : sin(time * 0.9) * 0.04));
      r.inside.position.set(0, -0.8, 0); r.inside.rotation.y = stage.calm ? -0.25 : sin(time * 0.6) * 0.18 - 0.25;
      w.blaze(fire, time);
    }

    layout(); w.shape = stage.wide + " " + stage.high;
    for (const b of bodies) b.far = at(PTS[b.id] * lay.k, b.home);
    moon.far = byId.earth.far * 0.29;
    w.cam.at.fromArray(w.view.at); w.cam.h = w.view.h * 1.25; w.cam.pitch = w.view.pitch;
    stage.show({ group, light: day }); step(0.001, stage.time); stage.place.step = step; stage.steps.add(step);
    sound.ready?.("whoosh", "tick", "pop", "splash", "crunch", "sizzle", "ding", "plop", "whirr");

    // ---------- two fingers: spread them to go near, pinch to go back, as every child tries ----------
    let pinch = null;
    touch.spread = {
      move(k, x, y) {
        pinch ||= { zoom: w.zoom.x, done: false }; w.touring = null; if (w.gone || pinch.done || w.busy) return;
        if (w.mode === "near") { w.zoom.to = clamp(pinch.zoom * k, 0.75, 1.6); if (k < 0.6) { pinch.done = true; sound.play("whoosh", { gain: 0.4 }); fly(null); } }
        else if (w.mode === "far" && !w.asking.open && k > 1.3) { // To the world between his two fingers.
          pinch.done = true; const far = (o) => { const s = stage.spot(o.holder.position); return hypot(s[0] - x, s[1] - y); };
          visit([...bodies, sun].reduce((a, b) => (far(a) < far(b) ? a : b)));
        }
      },
      end() { if (!pinch.done && w.mode === "near" && w.zoom.to < 0.85) fly(null); w.zoom.to = max(1, w.zoom.to); pinch = null; },
    };

    // ---------- what he hears first, and when he does nothing ----------
    const save = (w.save = () => keep.put("gus", "planets", { t: Math.round(w.t * 10) / 10, spin: Math.round(w.spin.x * 100) / 100 }));
    const stopIdle = idle(app, (n) => {
      if (w.mode === "far") { if (w.asking.open) w.asking.again(n); else if (touch.last !== opened) w.asking.ask(); }
      else if (w.mode === "land") { if (n < 2) w.close.hop(); else w.close.leaveLand(); }
      else if (w.mode === "near") { if (n < 2) w.close.stir(); else fly(null).then(() => film.wait(0.8)).then(() => { if (!w.gone) w.asking.ask(); }); }
    }, { after: 6, off: () => w.busy || w.mode === "fly" || w.mode === "compare" });
    app.ui.ways([...bodies, sun].map((b) => ({ label: nameOf(b.id), on: () => (w.busy || (w.mode === "near" && w.focus === b) ? null : visit(b)) })));
    // One sentence, and the hand taps one planet, once: any touch of his and it is gone for good.
    const opened = touch.last;
    const first = app.guide.do({ say: () => (w.lines.has("Touch a planet!") ? say("Touch a planet!") : sound.say("Planets")), key: "planets:touch", at: () => byId.earth.holder.position, after: 0.7, hand: true, off: () => w.mode !== "far" || w.busy || w.asking.open });
    const touched = () => { if (touch.last !== opened) { first.done(); stage.steps.delete(touched); } };
    stage.steps.add(touched);

    return {
      w, robot: him,
      see: () => ({ mode: w.mode, focus: w.focus?.id, question: w.asking.open ? w.asking.q : null, spot: (id) => stage.spot(w.byId[id].holder.position), rocket: rocket.middle, goal: w.goal, side: !!w.side }),
      close() { w.gone = true; w.side = null; w.touring = null; save(); stopIdle(); arrows(false); stage.steps.delete(step); stage.steps.delete(touched); for (const b of [...bodies, sun, moon, pluto]) b.tag.geometry.dispose(); w.asking.stop(); w.close.stop(); w.goal.close(); touch.rest = null; },
    };
  },
};
