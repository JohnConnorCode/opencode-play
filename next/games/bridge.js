/* The bridge: a gorge n units wide, beams of 1 to 5 units on a shelf before it, and Gus who wants across. He builds, then he sends Gus; nobody says before whether it is right.
   Short: Gus's front wheels go over the end, he rocks and backs up. Long: the last beam stands up like a ramp, he bumps it, it claps down. Right: the planks knock under his wheels, each unit is counted, and something waits for him.

   A tap on a beam of the rack lays it, a tap on a beam that lies on the bridge takes it off; dragging does the same by hand.
   Exactly full: he starts his motor, rolls to the very edge and wants to go; left alone he goes. Too long: the last beam wears a ring of light.
   The gap he has not crossed waits for him, with the tries he has had at it.

   Sounds (all in next/sounds): wood-up, wood-down, wood-back, wood-tap, engine, horn, brake, bump, clack, tick, sparkle, squeak, whirr, bell, boom, splash, quack, knock, rattle, birds, waves.
   Lines: "Watch me!" "Now you!" "Build the bridge!" "Push Gus!" "Too many!" "A star for Gus!", and the numbers. */
import { Color, Group, Matrix4, Quaternion, Vector3 } from "../engine/three.js";
import { Spring, clamp, ease, mix } from "../engine/move.js";
import { Robot } from "../engine/robot.js";
import { Bits } from "../engine/bits.js";
import { numbers } from "../engine/words.js";
import { Goal } from "../engine/goal.js";
import { Task } from "../engine/task.js";
import { extras } from "../robots/extras.js";
import gus from "../robots/gus.js";
import * as R from "./bridge-rules.js";
import * as W from "./bridge-world.js";

const { HIGH } = R, { DEEP } = W;
// The truck's usual size, and how long it is at size 1. Over a wide gorge on an upright screen it is shown bigger, so that it stays plain to see.
const SMALL = 0.82, LONG = 3.9, RING = 18;
const Z = new Vector3(0, 0, 1), F = new Vector3(), V = new Vector3(), P = new Vector3(), S = new Vector3(), Q = new Quaternion(), M = new Matrix4(), N = new Matrix4(), C = new Color(), U = new Vector3(), UU = new Vector3(), D = new Vector3();

export default {
  id: "bridge", skills: ["count"],
  ahead: (how, { keep }) => W.ahead((keep.own("gus").gorge || 0) % 4),
  async open(app) {
    const { stage, touch, sound, keep, film } = app, own = keep.own("gus");
    let kind = (own.gorge || 0) % 4, world = await W.world(stage, kind);
    stage.show(world.place);
    const mine = new Group(), timber = W.timber(stage), bits = new Bits(stage), bob = new Spring(0, 4.5, 0.3), gap = new Spring(4, 1.1), zoom = new Spring(1, 1.6), lit = Array(34).fill(0);
    mine.add(timber.cubes, timber.straps, timber.planks, timber.ring);
    stage.scene.add(mine);
    let alive = true, q = null, task = null, phase = "swap", watch = false, view = null, held = null, skip = null, treat = null, number = null, goal = null;
    let spent = false, grabbed = null, party = 0, no = 0; // spent: the one cube is on the bridge and its place stays empty. no: so many taps on a full rack since the last crate went on.
    let ready = null, peeking = 0, press = 0, wobble = 0; // ready: exactly full. peeking: the camera is at the far end. press: the example shows where to push.
    const laid = [], beams = new Set(), slots = [], signs = [], offs = [];
    const unit = (u) => { for (const b of laid) { if (u < b.len) return [b, u]; u -= b.len; } return []; };
    const lengths = () => laid.map((b) => b.len), wait = (s) => film.wait(s);
    // The same line never again within four seconds. A count, word after word, and the numbers read off the sign are no repeats: they go straight to the voice.
    const said = new Map(), say = (line) => { if (stage.time - (said.get(line) ?? -9) < 4) return Promise.resolve(false); said.set(line, stage.time); return sound.say(line); };
    // The numbers on the sign, one after the other; and the task said aloud, unless it is already full.
    const read = async () => { for (const n of q.signs) if (!alive || !(await sound.say(numbers(n)))) return; };
    const call = async (have) => { if (have !== q.n && (await say(have > q.n ? "Too many!" : "Build the bridge!")) && alive) read(); };

    // ---------- Gus ----------
    const truck = new Robot(gus, stage.paint), car = new Group(), worn = extras(app, truck);
    truck.group.rotation.y = Math.PI / 2;
    car.add(truck.group);
    worn.wear(); // As he looks everywhere.
    truck.group.traverse((o) => { if (o.isMesh && o.castShadow) { o.geometry.boundingSphere || o.geometry.computeBoundingSphere(); o.castShadow = o.geometry.boundingSphere.radius > 0.5; } });
    mine.add(car);
    const wheels = ["1L", "1R", "2L", "2R", "3L", "3R"].map((n) => { const o = truck.nodes["wheel" + n]; return { o, rest: o.position.y, a: 0, y: 0, vy: 0, x: null, spin: 0, off: 0 }; });
    const eyes = ["eyeL", "eyeR"].map((n) => ({ o: truck.nodes[n], x: truck.nodes[n].position.x, y: truck.nodes[n].position.y }));
    const T = { x: 0, speed: 0, goal: null, high: new Spring(0, 4, 0.45), tilt: new Spring(0, 3.2, 0.4), droop: new Spring(0, 2.6, 0.7), rev: 0, wink: 0, look: new Spring(0, 3, 0.7), push: new Spring(0, 3.5, 0.6), engine: null };
    // Its size, and from it: wheel radius, axles along the road from its pivot, nose, where it waits, and where it stands ready at the very edge.
    let size = SMALL, WHEEL, AXLE, NOSE, WAIT, EDGE;
    function fitTruck(s) {
      size = s; WHEEL = 0.4 * s; AXLE = [0.85, -1.0, -1.84].map((z) => s * (z + 0.38)); NOSE = 1.95 * s; WAIT = -0.7 - NOSE; EDGE = -0.08 - NOSE;
      truck.group.scale.setScalar(s);
      wheels.forEach((w, i) => Object.assign(w, { a: AXLE[i >> 1], y: WHEEL, x: null }));
    }
    fitTruck(SMALL);
    const pivot = () => T.x + T.push.x;

    /* What is under the wheels: the banks and the beams that lie, as lines seen from the side. */
    let ground = [];
    const survey = () => {
      ground = [[-60, 0, 0, 0], [gap.x, 0, gap.x + 60, 0]];
      for (const b of laid) {
        if (b.air) continue;
        const c = Math.cos(b.a), s = Math.sin(b.a), h = b.len / 2, u = HIGH / 2, p = b.at, line = [p.x - c * h - s * u, p.y - s * h + c * u, p.x + c * h - s * u, p.y + s * h + c * u];
        line.beam = b;
        ground.push(line);
      }
    };
    /* How high the middle of a wheel stands at x: a circle let down onto those lines. Nothing under it: -Infinity. */
    const support = (x) => {
      let best = -Infinity, on = null;
      for (const line of ground) {
        const [x0, y0, x1, y1] = line, from = Math.max(x0, x - WHEEL), to = Math.min(x1, x + WHEEL);
        if (from > to) continue;
        const m = (y1 - y0) / (x1 - x0), u = clamp(x + (m * WHEEL) / Math.hypot(1, m), from, to), y = y0 + m * (u - x0) + Math.sqrt(Math.max(0, WHEEL * WHEEL - (u - x) ** 2));
        if (y > best) { best = y; on = line.beam; }
      }
      support.on = on;
      return best;
    };
    function drive(to, max, { brake = 2.6, stop } = {}) {
      T.goal?.done(false);
      return new Promise((done) => { T.goal = { to, max, brake, stop, done: (how) => { T.goal = null; T.speed = 0; T.engine?.set({ gain: 0 }); done(how); } }; T.engine ||= sound.loop("engine", { gain: 0 }); });
    }
    function truckStep(dt, time) {
      const g = T.goal, was = T.speed;
      if (g) {
        const way = Math.sign(g.to - T.x) || 1, left = Math.abs(g.to - T.x);
        T.speed = way * Math.max(0.12, Math.min(Math.abs(T.speed) + 4 * dt, g.max, Math.sqrt(2 * g.brake * left)));
        const step = T.speed * dt;
        if (g.stop?.(T.x + step)) g.done("bump");
        else if (Math.abs(step) >= left) { T.x = g.to; g.done(true); } else T.x += step;
        T.engine?.set({ gain: 0.1 + Math.abs(T.speed) * 0.07, rate: 0.8 + Math.abs(T.speed) * 0.09 });
      }
      T.push.step(dt);
      T.rev = Math.max(0, T.rev - dt);
      T.wink = Math.max(0, T.wink - dt);
      // Starting, his nose rises; braking, it dips and the springs with it. He rocks about his rear axles.
      const lean = clamp((T.speed - was) / Math.max(dt, 1e-3), -12, 12) * 0.008, droop = T.droop.step(dt), [f, , m, , r] = wheels;
      const front = f.y - WHEEL, back = (m.y + r.y) / 2 - WHEEL, aBack = (AXLE[1] + AXLE[2]) / 2;
      T.tilt.to = Math.atan2(front - back, AXLE[0] - aBack) + lean - droop * 0.25;
      T.high.to = back + (stage.calm ? 0 : Math.sin(time * 2.3) * 0.006 + (ready ? Math.sin(time * 34) * 0.012 : 0));
      const tilt = T.tilt.step(dt), high = T.high.step(dt) - aBack * Math.tan(tilt), c = Math.cos(tilt), s = Math.sin(tilt), x = pivot();
      car.position.set(x, high, 0);
      car.rotation.z = tilt;
      for (const w of wheels) {
        let at, y;
        for (let i = 0; i < 3; i++) {
          at = x + w.a * c - (WHEEL + w.off) * s;
          y = support(at);
          if (y < -droop * 1.1) y = -droop * 1.1; // Over nothing it hangs.
          if (y < w.y - 0.03) y = Math.max(y, w.y + (w.vy - 30 * dt) * dt); // Over an edge it falls, it does not jump.
          w.off = (y - high - w.a * s) / c - WHEEL;
        }
        at = x + w.a * c - (WHEEL + w.off) * s;
        w.vy = y < w.y ? (y - w.y) / dt : 0;
        if (w.x !== null && Math.abs(at - w.x) < 1) w.spin += (Math.sign(at - w.x) * Math.hypot(at - w.x, y - w.y)) / WHEEL;
        w.x = at; w.y = y;
        w.spin += T.rev * dt * 5; // Revving, they turn where they stand.
        w.o.position.y = w.rest + w.off / size;
        w.o.rotation.x = w.spin;
        if (support(at) > y - 0.01 && support.on) support.on.load++; // Every beam gives under a wheel.
      }
      const k = T.look.step(dt), blink = T.wink ? Math.abs(Math.cos(T.wink * 11)) : time % 4.3 < 0.14 ? Math.abs((time % 4.3) - 0.07) / 0.07 : 1;
      for (const e of eyes) { e.o.position.set(e.x - k * 0.05, e.y - k * 0.06, e.o.position.z); e.o.scale.y = Math.max(0.12, blink); }
    }

    // ---------- the screen and the shelf in it ----------
    // A point of the screen: at distance d before the camera, and on the plane z = 0 where the bridge is.
    const ray = (px, py) => V.set((px / stage.wide) * 2 - 1, 1 - (py / stage.high) * 2, 0.5).unproject(stage.camera).sub(stage.camera.position);
    const atDepth = (px, py, d, out) => { const dir = ray(px, py), k = d / dir.dot(stage.camera.getWorldDirection(F)); return out.copy(stage.camera.position).addScaledVector(dir, k); };
    const onRoad = (px, py, out, z = 0) => { const dir = ray(px, py); return out.copy(stage.camera.position).addScaledVector(dir, (z - stage.camera.position.z) / dir.z); };
    // How far before the camera the shelf stands (near, so that no bank or river ever gets in front), and how much of the world one point is there.
    const depth = () => clamp(stage.camera.position.distanceTo(P.set(...view.look.at)) - 7, 5, 13);
    const point = (d) => (2 * d * Math.tan((stage.camera.fov * Math.PI) / 360)) / stage.high;

    /* Which beams stand in which row, top row first, and how big: a single block at least as wide as a finger needs. */
    function shelfRows() {
      const rules = keep.rules("count"), len = R.rack(rules), W0 = stage.wide, H = stage.high, tall = W0 / H < 1.1;
      const rows = len[0] === 10 ? [[10], [1]] : len.length === 5 ? (tall ? [[5], [4, 1], [3, 2]] : [[5, 4], [3, 2, 1]]) : tall ? [[len[0]], len.slice(1)] : [len];
      // Upright there is height to spare; sideways the rows are kept low, so that the gorge stays big.
      const fit = Math.min(...rows.filter((r) => r[0] !== 10).map((r) => (W0 - 16) / (R.total(r) + 0.2 * (r.length - 1))));
      const cube = Math.min(tall || H > 600 ? 88 : 72, fit), high = tall ? Math.min(cube, Math.max(cube * 0.82, 72)) : cube * 0.82;
      // Upright the rack has the lower third and no more; on the smallest phones a row still stays big enough for a finger.
      const pitch = tall ? Math.min(high + 18, Math.max(62, Math.floor((H / 3 - 16) / rows.length))) : high + 21, h = tall ? Math.min(high, pitch - 8) : high;
      return { rows: rows.map((r) => ({ lens: r, cube: r[0] === 10 ? Math.min(cube, (W0 - 24) / 10.1) : cube, high: h })), pitch, tall, cube };
    }
    const rackTop = (s) => stage.high - (s.tall ? 20 : 22) - s.rows.length * s.pitch;
    function arrange() {
      const s = shelfRows(), top = rackTop(s);
      const next = s.rows.flatMap((row, i) => {
        const wide = R.total(row.lens) * row.cube + 0.2 * row.cube * (row.lens.length - 1);
        let x = (stage.wide - wide) / 2;
        return row.lens.map((len) => { const slot = { len, row: i, x: x + (len * row.cube) / 2, y: top + (i + 0.5) * s.pitch, w: row.cube, h: row.high, hop: new Spring(0, 3, 0.35), out: new Spring(0, 2.2, 0.55), beam: null }; x += (len + 0.2) * row.cube; return slot; });
      });
      // A beam of a kind that stays keeps its place on the shelf; another goes down, a new one slides out.
      for (const slot of next) { const old = slots.find((o) => o.len === slot.len && o.beam); if (old) { slot.beam = old.beam; old.beam = null; slot.beam.slot = slot; } }
      for (const old of slots) if (old.beam) { drop(old.beam); old.beam = null; }
      slots.splice(0, slots.length, ...next);
      view = { ...view, top, pitch: s.pitch, tall: s.tall, rows: s.rows.length };
      for (const slot of slots) refill(slot);
    }
    // Over a wide gorge the camera stands far off, so what has to be read or wanted is made bigger.
    const big = () => clamp((q.n + 6) / 14, 1, 2.2);
    /* The camera: everything that matters whole, above the shelf, as big as it goes. along: how far it shows the far bank. */
    // Upright over a wide gorge all is small: the number then stands big in the river, over the middle of the gap.
    const far = () => view.tall && q.n > 12;
    // How much of the far bank an upright screen shows: the star, and room for a beam that sticks out.
    const beyond = () => Math.max(2, 1.1 * big());
    // Upright the truck is at least 90 points long up to a gap of ten and 64 beyond: the camera's width is the truck, the gap and that much bank.
    function truckSize() {
      if (!view.tall) return SMALL;
      const want = q.n <= 10 ? 94 : 67;
      return clamp((want * (q.n + beyond() + 0.8)) / Math.max(60, stage.wide - 8 - want) / LONG, SMALL, 1.8);
    }
    const leftEdge = () => WAIT - 1.9 * size - 0.1;
    function ahead() {
      const n = q.n, lie = laid.length ? lengths() : q.given;
      let ex = 0, ey = 0; // How far and how high what he laid reaches: a beam that sticks up stays in the picture.
      R.layout(lie, n).forEach((p, i) => { const l = lie[i], c = Math.cos(p.a), si = Math.sin(p.a); ex = Math.max(ex, p.x + (c * l) / 2); ey = Math.max(ey, p.y + (si * l) / 2 + (c * HIGH) / 2); });
      return [ex, ey];
    }
    // Upright over a long gap: the camera goes near the far end for a while, so that he sees what is missing or too much.
    function peek(secs = 2) {
      if (!view.tall || q.n <= 10) return;
      const [ex, ey] = ahead();
      stage.look(stage.fit([[q.n - 4.5, -1.55, -0.5, Math.max(q.n + 1.2, ex + 0.5), Math.max(2.2, ey + 0.4), 0.8]], { yaw: 0.05, pitch: 0.42, edge: 4 }));
      peeking = secs;
    }
    function frame(now, along = false) {
      peeking = 0;
      const tall = view.tall, n = q.n, reach = q.do === "less" ? R.layout(q.given, n).reduce((e, p, i) => Math.max(e, p.x + q.given[i] / 2), 0) : 0;
      stage.room = { left: tall || !q.signs.length ? 0 : 82, right: 0, top: tall ? 56 : 2, bottom: stage.high - view.top + 4 };
      const k = big(), left = leftEdge(), [ex, ey] = along ? [0, 0] : ahead();
      const right = Math.max(n + (along ? 3.3 : tall ? beyond() : 1.65 * k), reach + 0.3, ex + 0.9), lift = 2.2 * (size / SMALL - 1);
      // Upright the far bank may be cut off: what waits there shows when he drives over.
      const boxes = [[left, -1.55, -0.5, right, (1.7 * size) / SMALL, 0.8], [n, 2.5 * k, -1.6, n + 1.1 * k, 3.65 * k, -1.5]];
      if (!tall || along) boxes.push([n - 0.2, 0, -1.6, n + 1.65 * k, 2.8 * k, -1.4]);
      if (!along && q.signs.length && !far()) boxes.push([Math.max(tall ? left : -99, -2.3 * k - (q.signs.length - 1)), 1.6 * k + lift, -1.5, -0.3, 3.05 * k + lift, -1.4]);
      if (ey > 1) boxes.push([n - 0.5, 0, -0.7, ex + 0.9, ey + 0.3, 0.8]); // With room to spare: the camera looks a little from the side.
      view.look = stage.fit(boxes, { yaw: 0.05, pitch: view.tall ? 0.42 : 0.3, edge: 4 });
      stage.look(view.look, now);
      stage.shade(Math.max(9, (right - left) * 0.7));
    }

    // ---------- beams ----------
    function beam(len) {
      const b = { len, at: new Vector3(), size: new Vector3(1, 1, 1), a: 0, x: new Spring(0, 4), turn: new Spring(0, 2.6, 0.3), sag: new Spring(0, 4, 0.35), state: "shelf", slot: null, air: false, load: 0, shake: 0, shine: Array(len).fill(0), back: 0, from: new Vector3(), fly: null, mine: false, counted: false, kind: "gap" };
      beams.add(b);
      // Every unit of it can be taken hold of, so that the nearest beam is always the one he means.
      b.offs = [...Array(len)].map((_, i) => touch.add({ get first() { return b === tooMuch(); }, at: () => P.set((i + 0.5 - len / 2) * b.size.x, 0, 0).applyAxisAngle(Z, b.a).add(b.at), reach: () => (b.slot ? b.slot.w : view.unit) * 0.55, off: () => phase !== "build" || b.state === "gone" || b.state === "back" || !!b.fly, down: (p) => take(b, p), move: (p) => carry(b, p), up: (p, ok) => letGo(b, p, ok) }));
      return b;
    }
    // Too long: the last beam is the one too much. It wobbles and wears a ring of light; one touch and it hops home.
    const tooMuch = () => (phase === "build" && !held && R.total(lengths()) > q.n ? laid.at(-1) : null);
    const forget = (b) => { beams.delete(b); for (const off of b.offs) off(); };
    const drop = (b) => { b.state = "gone"; b.slot = null; b.back = 0; b.from.copy(b.at); };
    /** A new beam slides out from behind an empty place. */
    function refill(slot) {
      if (slot.beam || (slot.len === 1 && spent && R.oneCube(q))) return;
      slot.beam = beam(slot.len);
      slot.beam.slot = slot;
      slot.out.set(1); slot.out.to = 0;
      shelfPose(slot.beam);
    }
    // Where a beam on the shelf is now: screen points made into the world, so that it stays put while the camera glides.
    function shelfPose(b, out = b.at, size = b.size) {
      const s = b.slot, d = depth(), u = point(d);
      size.set(s.w * u, (s.h * u) / HIGH, s.w * u * 0.55);
      return atDepth(s.x, s.y - s.hop.x * 22, d + s.out.x * 3, out);
    }
    const deep = (p) => D.copy(p).sub(stage.camera.position).dot(stage.camera.getWorldDirection(F));
    /* A flight: from where it is on the screen, in an arc, to a place that may still move; it grows or shrinks on the way. True when it is there. */
    const flight = (b) => { const [x, y] = stage.spot(b.at); return { t: 0, x, y, d: deep(b.at), size: b.size.clone(), a: b.a }; };
    function fly(b, dt, to, size, a, secs) {
      const f = b.fly, k = Math.min(1, (f.t += dt) / secs), [x, y] = stage.spot(to), arc = clamp(Math.abs(y - f.y) * 0.25 + 30, 40, 100), d = mix(f.d, deep(to), k);
      atDepth(mix(f.x, x, ease.inOut(k)), Math.max(10, mix(f.y, y, k) - arc * 4 * k * (1 - k)), d, b.at);
      b.size.lerpVectors(f.size, size, k);
      b.a = mix(f.a, a, k) + Math.sin(Math.PI * k) * 0.2;
      if (k < 1) return false;
      b.fly = null;
      return true;
    }
    function relay() {
      R.layout(lengths(), q.n).forEach((p, i) => Object.assign(laid[i], { to: { x: p.x, y: p.y, a: p.a }, kind: p.kind, unit: p.at }));
      if (phase === "build") save();
      if (view.look && phase === "build") frame();
    }
    // The gap he has not crossed waits for him, with his tries and what lies on it.
    const save = () => { if (!watch && own.waits) keep.put("gus", "waits", { ...own.waits, misses: task.misses, given: task.given, row: laid.map((b) => [b.len, b.mine]) }); };
    // Onto the bridge, from where it is now: it hops up and flies to the next place. mine: his hand did it. counted: its number is said.
    function onto(b, { mine = false, counted = mine, flies = true, place = laid.length } = {}) {
      // What the game laid for him to add to stays where it is.
      Object.assign(b, { state: "laid", air: flies, mine, counted, fixed: !mine && q.do === "more", fly: flies ? flight(b) : null, vy: 0 });
      if (b.slot) { b.slot.beam = null; b.slot = null; }
      if (mine) spent = b.len === 1;
      laid.splice(place, 0, b);
      no = 0;
      relay();
      for (const slot of slots) refill(slot);
    }
    function toShelf(b) {
      const slot = slots.find((s) => s.len === b.len);
      if (b.len === 1) spent = false; // The cube is home again.
      if (!slot) return drop(b);
      Object.assign(b, { slot, state: "back", air: false, fixed: false, merge: !!slot.beam && slot.beam !== b, fly: flight(b) });
      if (!b.merge) slot.beam = b;
    }
    const tell = (n) => n > 0 && sound.say(numbers(Math.min(n, 59)));
    // Off the bridge and home to the rack; the ones after it slide up.
    function takenOff(b) {
      spent = false;
      toShelf(b);
      for (const slot of slots) refill(slot);
      relay();
      sound.play("wood-up", { rate: 0.9, gain: 0.5 });
      tell(R.total(lengths()));
    }
    function landed(b, speed) {
      b.air = false;
      sound.play("wood-down", { rate: 1.14 - b.len * 0.045, gain: clamp(speed / 7, 0.45, 1) });
      sound.play("clack", { rate: 1.3 - b.len * 0.05, gain: clamp(speed / 12, 0.2, 0.55) });
      bob.kick(-0.4 - b.len * 0.07);
      world.swing(0.35 + b.len * 0.08);
      b.sag.kick(-0.3);
      for (const o of laid) if (o !== b && !o.air) o.sag.kick(-0.14); // The ones beside it give by a hair.
      for (const s of [-1, 1]) bits.puff(P.set(b.to.x + (s * b.len) / 2, b.to.y - HIGH / 2, DEEP / 2), 5, { size: 0.17, wide: 0.9, up: 0.5 });
      // He hears how long his bridge is up to here.
      if (b.counted && phase === "build") tell(b.unit + b.len);
      // Past the far side it rattles.
      if (b.kind !== "gap") { b.shake = 1; sound.play("rattle", { gain: 0.45 }); }
      if (b === tooMuch() && b.mine) peek();
    }
    function beamStep(b, dt, time) {
      b.shake = Math.max(0, b.shake - dt * 0.9);
      b.sag.to = -0.05 * Math.min(2, b.load);
      b.load = 0;
      b.sag.step(dt);
      if (b.state === "shelf") { shelfPose(b); b.a = b.slot.hop.v * 0.006; }
      else if (b.state === "back") {
        shelfPose(b, U, UU);
        if (fly(b, dt, U, UU, 0, 0.45)) { b.state = "shelf"; if (b.merge) forget(b); else sound.play("wood-back", { gain: 0.45 }); slots.find((s) => s.len === b.len)?.hop.kick(1.5); }
      } else if (b.state === "gone") {
        b.back += dt * 2;
        b.at.y -= b.back * dt * 9;
        if (b.back > 1.6) forget(b);
      } else if (b.state === "held") {
        const h = held, sx = h.x.step(dt), sy = h.y.step(dt), shelf = b.shelf, d = depth() - 1.5, u = point(d);
        // Near the gap it lines itself up: in size, in depth and level.
        const k = ease.inOut(clamp((view.top - h.y.to) / Math.max(40, view.top - stage.spot(P.set(q.n / 2, 0, 0))[1] - 40)));
        h.k = k;
        b.size.set(mix(shelf.w * u, 1, k), mix((shelf.h * u) / HIGH, 1, k), mix(shelf.w * u * 0.55, 1, k));
        // It hangs from where he holds it, and swings.
        b.turn.to = clamp(-h.x.v * 0.00045, -0.3, 0.3) + (1 - k) * clamp(h.grab * 0.09, -0.16, 0.16);
        b.a = b.turn.step(dt);
        const per = mix(shelf.w, view.unit, k);
        atDepth(sx - h.grab * per * Math.cos(b.a), sy - 26 + h.grab * per * Math.sin(b.a), d, b.at);
        const low = clamp((sy - 6 - stage.spot(P.set(q.n / 2, 0, 0.7))[1]) / 50);
        h.lift += ((h.from === "laid" ? 1.8 : 2.2 * low) - h.lift) * Math.min(1, dt * 10);
        onRoad(sx - h.grab * per * Math.cos(b.a), sy - 26 + h.grab * per * Math.sin(b.a), S, h.lift);
        b.at.lerp(S, k);
      } else {
        const to = b.to;
        if (b.fly) {
          if (!fly(b, dt, U.set(to.x, to.y, 0), UU.set(1, 1, 1), to.a, 0.5)) return;
          b.x.set(to.x); b.turn.set(to.a); b.h = to.y; b.vy = 0;
          landed(b, 9);
        }
        // Lying there: it slides along when one before it goes, and falls or rises onto its new place.
        b.x.to = to.x; b.turn.to = to.a; b.turn.stiff = b.kind === "ramp" ? 2 : 3.2; b.turn.calm = 0.75;
        b.x.step(dt); b.a = b.turn.step(dt);
        if (b.h < to.y - 1e-3) { b.h += (to.y - b.h) * Math.min(1, dt * 9); b.vy = 0; }
        else if (b.h > to.y + 1e-4 || b.vy > 0) {
          b.vy -= 36 * dt;
          b.h += b.vy * dt;
          if (b.h <= to.y) { const hit = -b.vy; b.h = to.y; b.vy = hit > 2.5 ? hit * 0.14 : 0; }
        }
        b.size.set(1, 1, 1);
        // Before the star they hop in a wave.
        const dance = party ? Math.abs(Math.sin(party * 7 - b.x.x * 0.8)) * 0.45 * Math.min(1, party) : 0;
        b.at.set(b.x.x, b.h + b.sag.x + bob.x * 0.12 + dance, 0);
      }
      if (b.shake) b.at.x += Math.sin(time * 38) * 0.09 * b.shake;
    }
    // All beams at once: each cube where its beam is, lit as much as it is being counted.
    function draw(dt) {
      let n = 0, straps = 0;
      for (const b of beams) {
        M.compose(b.at, Q.setFromAxisAngle(Z, b.a), b.size);
        C.set(W.TINT[b.len]).multiplyScalar(1.36);
        for (let i = 0; i < b.len; i++, n++) {
          b.shine[i] = Math.max(0, b.shine[i] - dt * 1.1);
          timber.cubes.setMatrixAt(n, N.makeTranslation(i + 0.5 - b.len / 2, 0, 0).premultiply(M));
          timber.cubes.setColorAt(n, S.set(1, 1, 1) && C.clone().lerp(WHITE, Math.min(0.6, b.shine[i])));
        }
        for (const s of [-1, 1]) timber.straps.setMatrixAt(straps++, N.makeTranslation(s * (b.len / 2 - 0.11), 0, 0).premultiply(M));
      }
      for (const [m, k] of [[timber.cubes, n], [timber.straps, straps]]) { m.count = k; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
      // The shelf: a plank under every row, and two posts.
      const d = depth() + 0.4, u = point(d), rows = view.rows, wide = stage.wide - 10;
      for (let i = 0; i < rows; i++) { const y = view.top + (i + 0.5) * view.pitch + slots.find((s) => s.row === i).h / 2 + 7; timber.planks.setMatrixAt(i, M.compose(atDepth(stage.wide / 2, y, d, P), stage.camera.quaternion, S.set(wide * u, 11 * u, 16 * u))); }
      for (let i = 0; i < 2; i++) timber.planks.setMatrixAt(rows + i, M.compose(atDepth(i ? stage.wide - 5 : 5, view.top + (rows * view.pitch) / 2 + 6, d, P), stage.camera.quaternion, S.set(10 * u, (rows * view.pitch) * u, 10 * u)));
      timber.planks.count = rows + 2;
      timber.planks.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < rows * 2; i++) timber.straps.setMatrixAt(straps++, M.compose(atDepth(i % 2 ? stage.wide - 16 : 16, view.top + ((i >> 1) + 0.5) * view.pitch + slots.find((s) => s.row === i >> 1).h / 2 + 7, d - 0.4, P), stage.camera.quaternion, S.set(u * 40, u * 19, u * 12)));
      timber.straps.count = straps;
      timber.straps.instanceMatrix.needsUpdate = true;
    }
    // The ring of light: round the beam that is too much, or round the truck while the example shows where to push.
    function halo(time) {
      const up = tooMuch(), ring = timber.ring;
      ring.visible = !!(up && !up.air) || press > 0;
      ring.count = ring.visible ? RING : 0;
      if (!ring.visible) return;
      const least = 18 / view.unit, on = press > 0;
      const x = on ? pivot() : up.at.x, y = on ? 0.9 * size : up.at.y, a = on ? 0 : up.a, rx = on ? 2.3 * size : Math.max(least, up.len / 2 + 0.3), ry = on ? 1.6 * size : Math.max(least, HIGH / 2 + 0.3);
      for (let i = 0; i < RING; i++) {
        const t = (i / RING) * Math.PI * 2 + time * 1.4, u = Math.cos(t) * rx, v = Math.sin(t) * ry, s = Math.max(0.09, 4.6 / view.unit) * (1 + 0.35 * Math.sin(time * 7 + i * 2));
        ring.setMatrixAt(i, M.compose(P.set(x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a), DEEP / 2 + 0.25), Q.identity(), S.set(s, s, s)));
      }
      ring.instanceMatrix.needsUpdate = true;
    }
    const WHITE = new Color(2.2, 2.1, 1.7);

    // ---------- his hand ----------
    function take(b, p) {
      // While the app shows how, a crate only hops and the example goes on. What is fixed only wiggles.
      if (watch) { if (b.slot) b.slot.hop.kick(6); else b.sag.kick(1.6); return void sound.play("wood-tap", { gain: 0.5 }); }
      if (b.fixed) { b.shake = 0.8; b.turn.kick(1.4); b.sag.kick(1.2); return void sound.play("knock", { gain: 0.4 }); }
      // Where along it he took it, in units from its middle.
      const slot = b.slot, from = b.state, mid = stage.spot(b.at)[0], grab = clamp((p.x - mid) / Math.max(1, (stage.spot(S.copy(b.at).setX(b.at.x + 1))[0] - mid) * b.size.x), 0.3 - b.len / 2, b.len / 2 - 0.3);
      held = { b, from, grab, lift: 0, moved: false, start: [p.x, p.y], x: new Spring(p.x, 6, 0.75), y: new Spring(p.y, 6, 0.75), k: from === "laid" ? 1 : 0 };
      b.shelf = slot || slots.find((s) => s.len === b.len) || slots[0];
      sound.play("wood-up", { rate: 1.15 - b.len * 0.035 });
      if (from === "laid") return void b.sag.kick(1.6);
      if (slot?.beam === b) slot.beam = null;
      b.slot = null;
      b.fly = null;
      b.state = "held";
      b.turn.set(b.a);
    }
    function carry(b, p) {
      if (!held || held.b !== b) return;
      held.moved ||= Math.hypot(p.x - held.start[0], p.y - held.start[1]) >= 30; // A small child's tap wobbles.
      if (b.state === "laid") {
        if (!held.moved) return;
        // Off the bridge: the ones after it slide up.
        laid.splice(laid.indexOf(b), 1);
        if (b.len > 1) spent = false;
        b.state = "held";
        b.air = true;
        relay();
        for (const slot of slots) refill(slot);
        const s = stage.spot(b.at);
        held.x.set(s[0]); held.y.set(s[1] + 26); b.turn.set(b.a);
      }
      held.x.to = p.x;
      held.y.to = p.y;
    }
    function letGo(b, p, ok) {
      if (!held || held.b !== b) return;
      const h = held;
      held = null;
      if (b.state === "laid") {
        // Touched where it lies and not pulled: a tap takes it off.
        if (!ok || phase !== "build") return void b.sag.kick(-1.4);
        laid.splice(laid.indexOf(b), 1);
        return takenOff(b);
      }
      // A tap lays it, and so does letting it go anywhere above the rack: over the gap, the deck or the blocks under it.
      if (ok && (!h.moved || p.y < view.top + 6) && phase === "build") {
        // Taken from the bridge and pulled back to it, it goes where he lets it go, between the others; from the rack to the one free place, at the end.
        if (R.fits(lengths(), b.len, q.n)) {
          const place = h.from === "laid" && h.moved ? placeFor(b) : laid.length;
          onto(b, { mine: true, counted: place === laid.length, place });
          return void (b.counted || tell(R.total(lengths())));
        }
        refuse();
      }
      toShelf(b);
      if (h.from === "laid") tell(R.total(lengths()));
    }
    /* Between which two does it belong: the joint nearest to its left end. Never before what the game laid for him. */
    function placeFor(b) {
      const left = b.at.x - b.len / 2;
      let place = laid.length, near = Math.abs(left - R.total(lengths()));
      for (let i = laid.length - 1, x = R.total(lengths()); i >= 0 && !laid[i].fixed; i--) { x -= laid[i].len; if (Math.abs(left - x) < near) { near = Math.abs(left - x); place = i; } }
      return place;
    }
    // Full or too long, nothing more goes on: what is there answers. Too long, and he goes on tapping: at the third one there is room again.
    function refuse() {
      sound.play("knock", { gain: 0.6 });
      if (R.total(lengths()) <= q.n) { say("Push Gus!"); return hoot(); }
      say("Too many!");
      if (++no % 3) wiggle();
      else spare();
    }
    // The one too many hops home by itself. In a take-away round that is the answer: shown, not won.
    function spare() {
      if (q.do === "less") task.give();
      takenOff(laid.pop());
    }
    function wiggle() {
      const up = [...laid].reverse().find((b) => b.kind !== "gap") || laid.at(-1);
      if (!up) return;
      up.shake = 1.2;
      up.turn.kick(1.8);
      sound.play("rattle", { gain: 0.6 });
    }
    // Gus wants to go: he hoots, revs and leans forward.
    function hoot() {
      T.push.kick(2.2); T.high.kick(0.6); T.tilt.kick(-0.8); T.rev = 1;
      sound.play("horn", { rate: 1.3, gain: 0.35 });
      sound.play("engine", { rate: 1.5, gain: 0.4 });
    }

    // ---------- Gus is sent ----------
    let pushing = null;
    offs.push(touch.add({
      at: () => P.set(pivot() + 0.1, (0.75 * size) / SMALL, 0.5), reach: () => view.unit * 1.2, off: () => phase !== "build" || T.x < WAIT - 0.05 || T.x > EDGE + 0.05,
      down: (p) => { pushing = [p.x, p.y]; T.high.kick(-0.7); sound.play("horn", { rate: 1.3, gain: 0.35 }); },
      move: (p) => { T.push.to = clamp((p.x - pushing[0]) / view.unit, -0.45, 0.35); },
      // While the app shows it he hoots like any toy, and the example goes on.
      up: (p, ok) => { T.push.to = 0; if (ok && !watch && p.x - pushing[0] > -30) send(); },
    }));
    // Everything answers. While the app shows how, nothing moves away; while Gus shows off, a touch goes on.
    const rackAt = (p) => (p.y < view.top - 10 ? null : slots.reduce((best, o) => { const d = Math.hypot(Math.max(0, Math.abs(p.x - o.x) - (o.w * o.len) / 2), p.y - o.y); return d < best[0] ? [d, o] : best; }, [12, null])[1]); // Close beside it, not anywhere below.
    touch.rest = {
      down: (p) => {
        if (!watch) skip?.();
        const slot = rackAt(p);
        if (slot) {
          // A finger beside a beam of the rack means that beam. The one cube's empty place calls it home; no block is ever out of reach.
          if (phase === "build" && slot.beam && !held) return void take((grabbed = slot.beam), p);
          const cube = phase === "build" && !held && slot.len === 1 && spent && [...laid].reverse().find((b) => b.len === 1 && !b.air && !b.fixed);
          slot.hop.kick(6);
          if (cube) { laid.splice(laid.indexOf(cube), 1); return void takenOff(cube); }
          sound.play("knock", { gain: 0.4 });
          return;
        }
        if (party) return void burst(p.x, p.y, 1);
        // Everything else answers by itself and says its name (answer.js).
        world.pluck(p.x, p.y);
        if (world.quack(p.x, p.y)) { sound.play("quack", { rate: 1.1, gain: 0.7 }); bits.spark(onRoad(p.x, p.y, P), 5, { color: "#fff6c8" }); }
      },
      get move() { return grabbed ? (p) => carry(grabbed, p) : undefined; }, // Holding no beam it has none: then the view turns.
      up: (p, ok) => { if (grabbed) letGo(grabbed, p, ok); grabbed = null; },
    };
    async function send() {
      if (phase !== "build" || held) return;
      phase = "drive";
      ready = null;
      const result = R.outcome(lengths(), q.n), have = R.total(lengths()), shown = watch;
      let third = true, misses = 0;
      if (!shown) {
        if (result === "exact") { third = task.hit(); keep.put("gus", "waits", null); }
        else { misses = task.miss(); keep.put("gus", "waits", { level: keep.rules("count").level, q, misses }); save(); }
      }
      if (result === "exact" && third && !shown) goal.won();
      // He looks at the bridge before he starts.
      T.look.to = 1;
      T.tilt.kick(-0.25);
      sound.play("horn", { rate: 1.15, gain: 0.5 });
      await wait(0.5);
      T.look.to = 0;
      if (!alive) return;
      if (result === "exact") return across(third, shown);
      if (result === "short") {
        // His front wheels go over the end, he stops hard, rocks there, looks down, and backs up.
        await drive(have - AXLE[0] + 0.45, 2.4, { brake: 16 });
        if (!alive) return;
        sound.play("brake");
        stage.jolt(0.6);
        T.droop.to = (0.28 * size) / SMALL; T.look.to = 1.4; T.tilt.kick(-0.7);
        await wait(0.55);
        T.tilt.kick(-0.5); sound.play("wood-tap", { rate: 0.6, gain: 0.5 });
        await wait(0.65);
        T.droop.to = 0; T.look.to = 0;
        await wait(0.25);
      } else {
        // His wheels or his bumper meet what stands up in the way.
        const how = await drive(gap.to + 2 * size, Math.max(2.2, q.n / 4), { stop: (x) => support(x + AXLE[0]) > WHEEL + 0.1 || ground.some((l) => l.beam && l.beam.kind !== "gap" && x + NOSE >= l[0] && x + NOSE <= l[2] && l[1] + ((l[3] - l[1]) * (x + NOSE - l[0])) / (l[2] - l[0]) > 0.22) });
        if (!alive) return;
        if (how === "bump") {
          sound.play("bump");
          stage.jolt(0.7);
          T.tilt.kick(0.5); T.high.kick(0.6);
          const up = laid.find((b) => b.kind !== "gap");
          if (up) { up.turn.kick(2.6); up.vy = 2.8; wait(0.45).then(() => { if (alive) { sound.play("clack"); stage.jolt(0.35); } }); }
          for (let u = q.n; u < have; u++) { const [b, i] = unit(u); b.shine[i] = 1; b.shake = 1; }
          await wait(0.9);
        }
      }
      if (!alive) return;
      await drive(WAIT, Math.max(2, have / 4));
      if (alive) help(result, misses);
    }

    /* A miss. First: the places light slowly from left to right and the sign's number comes once more. Second: what is missing, or too much, is counted aloud. Nothing can be touched meanwhile. */
    async function help(result, misses) {
      phase = "help";
      const was = q, have = R.total(lengths());
      if (misses < 2) {
        for (const s of signs) s.grow.kick(3);
        if (q.signs.length) for (const n of q.signs) { await Promise.all([sound.say(numbers(n)), wait(0.6)]); if (!alive) return; }
        for (let u = 0; u < was.n && alive; u++) { lit[u] = 0.75; sound.play("tick", { gain: 0.3, rate: 0.9 + u * 0.02 }); await wait(Math.min(0.3, 1.8 / was.n)); }
        if (!alive) return;
        peek();
        if (result === "long") for (let u = was.n; u < have; u++) { const [b, i] = unit(u); b.shine[i] = 1; }
        await wait(peeking ? 2 : 0.3);
      } else {
        peek(99);
        await wait(0.3);
        for (const step of R.count(lengths(), was.n)) {
          if (!alive) return;
          for (const u of step.units) {
            if (have < was.n) lit[u] = 1.6;
            else { const [b, i] = unit(u); if (b) b.shine[i] = 1.4; }
          }
          sound.play("tick");
          await Promise.all([sound.say(step.word), wait(0.55)]);
        }
        if (peeking) await wait(0.8);
      }
      if (!alive) return;
      if (peeking) frame();
      T.look.to = 0;
      phase = "build";
    }

    function burst(px, py, i) {
      const d = deep(P.set(q.n / 2, 2, -2)) * 0.85, at = Cheer.wild() ? atDepth(px, py, d, new Vector3()) : new Vector3((q.n * (i + 0.5)) / 6, 1.1, 0.2); // At 7 the lights run along the bridge he has just built.
      bits.spark(at, 30, { color: ["#ffd23c", "#ff7a1c", "#4fe0d0", "#ff6f9c"][i % 4], fast: d * 0.22, size: d * 0.0068 });
      sound.play("boom", { gain: 0.3, rate: 1 + (i % 3) * 0.16 });
    }
    async function feast() {
      party = 2.6;
      for (let i = 0; i < (Cheer.wild() ? 10 : 6) && alive; i++) {
        burst(stage.wide * (0.15 + 0.7 * ((i * 0.618) % 1)), stage.high * (0.1 + 0.24 * ((i * 0.37) % 1)), i);
        if (i % 2 === 0) { world.cheer(); T.high.kick(1.6); }
        if (i % 4 === 1) sound.play("horn", { rate: 1.2 + i * 0.03 });
        await wait(0.24);
      }
    }

    /* Across: the planks knock under his front wheels, each unit lights and is counted, and on the other side something is waiting. */
    async function across(third, shown) {
      phase = "show";
      const was = q, speed = clamp(was.n / 3, 2.4, 5.5);
      frame(false, true);
      let done = 0;
      const count = () => {
        while (done < was.n && wheels[0].x > done + 0.5) {
          lit[done] = 1.2;
          const [b, i] = unit(done);
          if (b) { b.shine[i] = 1; b.sag.kick(-0.6); }
          world.swing(done % 2 ? 0.45 : -0.45);
          bob.kick(-0.25);
          sound.play("wood-tap", { rate: 0.85 + (done % 10) * 0.05 });
          done++;
          if (was.n <= 10 || done === was.n || (done % 10 === 0 && was.n - done > 2)) sound.say(numbers(done));
        }
      };
      stage.steps.add(count);
      await drive(was.n + 2 * size, speed);
      stage.steps.delete(count);
      if (!alive) return;
      // What waited for him.
      sound.play("sparkle");
      if (treat) { treat.t = 0; sound.play(treat.sound); if (treat.fire) for (let i = 0; i < 3; i++) wait(i * 0.3).then(() => { if (!alive) return; bits.spark(P.set(was.n + 0.6 + i * 0.5, 2.6 + (i % 2) * 0.5, -1.2), 22, { color: ["#ffd23c", "#ff7a1c", "#4fe0d0"][i], fast: 4.2, size: 0.08 }); sound.play("boom", { gain: 0.4, rate: 1.1 + i * 0.15 }); }); }
      number = { o: W.numeral(was.n), grow: new Spring(0, 2.6, 0.55) };
      number.grow.to = 1;
      number.big = clamp(40 / view.unit, 1, 2.6);
      mine.add(number.o);
      T.high.kick(2.4);
      bits.paper(P.set(was.n / 2, 1.2, 0.2), 30);
      await wait(0.5);
      if (third && alive) await goal.add(new Vector3(was.n / 2, 1.4, 0), shown);
      if (!alive) return;
      const full = goal.n >= 3;
      if (full) await feast();
      if (!alive) return;
      // The next task in words is said now, while Gus is still on his way: nobody waits without a voice. Its number follows with its sign. A full star is named first.
      say(full ? "A star for Gus!" : shown ? "Now you!" : "Build the bridge!");
      if (full) { frame(false, true); await crown(); }
      // He may look a moment, or go on with a touch.
      await new Promise((on) => { skip = on; wait(shown ? 0.6 : 1.3).then(on); });
      skip = null;
      if (alive) await next(shown || full);
    }

    /** The full star goes to Gus, and an empty one hangs there. */
    async function crown() {
      const n = keep.stars("gus");
      keep.star("gus", "bridge");
      keep.put("gus", "gorge", (own.gorge || 0) + 1);
      await goal.give(() => worn.where(n));
      if (!alive) return;
      worn.stars();
      goal.close();
      goal = hang();
      T.high.kick(1.5);
      sound.play("horn");
    }

    // ---------- what stands on the banks ----------
    function setSigns() {
      for (const s of signs.splice(0)) mine.remove(s.o);
      q.signs.forEach((n, i) => {
        const o = W.sign(n, q.do === "sums" ? W.TINT[5 - i * 3] : undefined);
        signs.push({ o, at: q.signs.length === 2 ? [-2.3, -0.5][i] : -1.2, side: q.signs.length === 2 ? [-1, 1][i] : 0 });
      });
      if (signs.length === 2) { signs.push({ o: W.plus(), at: -1.4, side: 0 }); }
      for (const s of signs) { s.grow = new Spring(0.01, 2.4, 0.55); s.o.scale.setScalar(0.01); mine.add(s.o); }
    }
    function setTreat() {
      if (treat) world.right.remove(treat);
      const i = own.treats || 0;
      keep.put("gus", "treats", (i + 1) % 4);
      treat = Object.assign(W.treat(i), { drop: new Spring(7, 1.3, 0.55), t: -1 });
      treat.drop.to = 0;
      world.right.add(treat);
    }
    function ask() {
      // The very first time the app builds the first bridge itself. A gap he left uncrossed waits for him, with his tries at it.
      const rules = keep.rules("count"), left = own.waits, back = !watch && left?.level === rules.level ? left : null;
      q = watch ? { do: "bring", n: 2, given: [], signs: [], item: "2" } : back ? back.q : R.ask(rules, { last: q?.n, due: keep.due("count") });
      task = new Task(app, { game: "bridge", skill: "count", item: q.item });
      if (back) Object.assign(task, { misses: back.misses, given: !!back.given });
      else if (!watch) keep.put("gus", "waits", { level: rules.level, q, misses: 0 });
      // What lay on it when he left; if it does not go with today's rack it is dropped.
      return back?.row?.every(([l]) => R.rack(rules).includes(l)) ? back.row : q.given.map((l) => [l, false]);
    }
    // Lays a beam from the shelf as his hand would: for the example and for what lies there already.
    function lay(len, how) {
      const slot = slots.find((s) => s.len === len);
      if (!slot) return;
      refill(slot);
      const b = slot.beam;
      if (!b) return;
      shelfPose(b);
      sound.play("wood-up", { rate: 1.15 - len * 0.035, gain: 0.6 });
      onto(b, how);
      return b;
    }

    async function next(shown) {
      phase = "swap";
      if (number) number.grow.to = 0;
      lit.fill(0);
      spent = false;
      party = 0;
      for (const b of laid.splice(0).reverse()) { b.shine.fill(0); toShelf(b); await wait(0.08); }
      await drive(gap.x + 12, 11, { brake: 40 });
      if (!alive) return;
      if (number) { mine.remove(number.o); number.o.traverse((o) => o.geometry?.dispose()); number = null; }
      // Another landscape, behind the round gate, so that nobody sees it being built.
      const want = (own.gorge || 0) % 4;
      if (want !== kind) {
        await stage.iris.shut(P.set(q.n / 2, 0, 0));
        if (!alive) return;
        kind = want;
        treat = null;
        world = await W.world(stage, kind);
        if (!alive) return;
        stage.show(world.place);
        goal.close();
        goal = hang();
      }
      ask();
      gap.to = q.n;
      fitTruck(truckSize());
      arrange();
      for (const slot of slots) refill(slot);
      frame();
      setSigns();
      setTreat();
      // The sign is there: its number; after the example, or where it starts too long, the words too, and the hand as soon as he can. Gus may still be on his way.
      const have = R.total(q.given);
      named = !shown && have <= q.n;
      if (named) read(); else call(have);
      // Gus comes again from the left.
      T.x = WAIT - 9;
      for (const w of wheels) w.x = null;
      drive(WAIT, 6.5, { brake: 5 });
      stage.iris.open();
      await wait(0.6);
      for (const len of q.given) { if (!alive) return; lay(len); await wait(0.25); }
      if (alive) phase = "build";
    }

    /* What he should do now, by voice and hand (engine/guide.js): the longest crate that still fits, the one too many, or Gus himself. His next gap has just been named: then nobody says it twice.
       He has just laid one: he may go on by himself. What he has to be told then, or a second time, is written down as helped. */
    let stands = "", lead = null, named = false;
    function guide() {
      const now = phase === "build" && !watch ? `${laid.map((b) => b.len)};` : "", have = R.total(lengths());
      if (now === stands) return;
      const his = !!stands, due = task.misses ? task.misses > 1 : !named;
      stands = now;
      if (!now) return void lead?.done();
      const slot = slots.filter((s) => s.beam && s.len <= q.n - have).sort((a, b) => b.len - a.len)[0], up = [...laid].reverse().find((b) => !b.fixed); let times = 0;
      const told = () => { if (his || times) task.give(); times++; return call(have); };
      named = false;
      if (!up && !slot) return void (stands = ""); // Nothing lies and the rack is just filling: ask again in a moment.
      if (have === q.n) lead = app.guide.do({ key: "go", at: () => P.set(pivot() + 0.1, (0.75 * size) / SMALL, 0.5), off: () => !ready || Math.abs(T.speed) > 0.2, say: () => say("Push Gus!"), hop: () => times++ && hoot() });
      // Too long, or no crate of the rack fits because his one cube lies already: one comes off. Too long and left alone for long, it goes home by itself.
      else if (have > q.n || !slot) lead = app.guide.do({ key: "out", after: his ? 1.5 : 0, at: () => up.at, off: () => up.air, hop: wiggle, say: () => { if (times > 1) wait(1.6).then(() => { if (alive && phase === "build" && !held && laid.at(-1) === up && R.total(lengths()) > q.n) spare(); }); return told(); } });
      else lead = app.guide.do({ key: "in", after: his ? 3.5 : 0, due: his || due, hand: his || task.misses > 1, at: () => [slot.x, slot.y], off: () => laid.some((b) => b.air) || peeking > 0, hop: () => slot.hop.kick(8), say: told });
    }

    // ---------- every picture ----------
    function step(dt, time) {
      if (stage.wide !== view.wide || stage.high !== view.high) { view.wide = stage.wide; view.high = stage.high; arrange(); fitTruck(truckSize()); if (!T.goal) T.x = WAIT; frame(true); }
      // A finger the engine has let go of holds nothing any more: the beam goes home.
      if (held && !touch.held) { letGo(held.b, { x: held.x.to, y: held.y.to }, false); grabbed = null; }
      if (peeking && (peeking -= dt) <= 0) frame();
      press = Math.max(0, press - dt);
      stage.camera.updateMatrixWorld();
      view.unit = stage.spot(P.set(q.n / 2 + 1, 0, 0))[0] - stage.spot(S.set(q.n / 2, 0, 0))[0];
      world.right.position.x = gap.step(dt);
      world.mid.position.x = gap.x / 2;
      world.marks.count = clamp(Math.round(gap.x), 1, lit.length);
      for (let i = 0; i < world.marks.count; i++) { lit[i] = Math.max(0, lit[i] - dt * 0.55); world.marks.glow(i, Math.min(0.9, lit[i])); }
      world.marks.instanceColor.needsUpdate = true;
      bob.step(dt);
      party = Math.max(0, party - dt);
      zoom.to = big();
      zoom.step(dt);
      // The water wants to know how wide the gap is, what lies over it and where the shelf begins.
      Object.assign(world.state, { gap: gap.x, floor: view.top, spans: laid.filter((b) => b.at.y < 0.4).map((b) => [b.at.x - b.len / 2 - gap.x / 2, b.at.x + b.len / 2 - gap.x / 2]) });
      for (const s of slots) { s.hop.step(dt); s.out.step(dt); }
      for (const b of [...beams]) beamStep(b, dt, time);
      const up = tooMuch();
      if (up && !up.air && (wobble -= dt) <= 0) { wobble = 1.3; up.shake = Math.max(up.shake, 0.7); up.turn.kick(1.2); }
      draw(dt);
      halo(time);
      full();
      guide();
      survey();
      truckStep(dt, time);
      const grown = far() ? clamp(104 / (1.7 * view.unit), big(), 8) : big();
      for (const s of signs) {
        s.grow.to = grown;
        const v = Math.max(0.01, s.grow.step(dt));
        s.o.scale.setScalar(v);
        s.o.position.set(far() ? q.n / 2 + s.side * 1.05 * v : Math.max(view.tall ? leftEdge() + 0.7 * v : -99, s.at * big()), far() ? 100 / view.unit - 2.3 * v : 2.2 * (size / SMALL - 1), -1.45);
      }
      if (number) { const k = number.grow.step(dt); number.o.scale.setScalar(Math.max(0.01, k * number.big)); number.o.position.set(q.n / 2, -0.6 + k * 1.5 + Math.sin(time * 3) * 0.05 * k, -0.62); number.o.rotation.y = Math.sin(time * 1.7) * 0.14 * k; }
      if (treat) {
        treat.position.set(0.95 * zoom.x, treat.drop.step(dt), -0.9 - 0.6 * zoom.x);
        treat.scale.setScalar(zoom.x);
        treat.rotation.z = Math.sin(time * 2.1) * 0.04;
        if (treat.t >= 0) { treat.t += dt; treat.move(treat.t, treat); } else if (treat.head) treat.head.rotation.z = treat.sound === "bell" ? Math.sin(time * 1.6) * 0.08 : -time * 1.5;
      }
    }

    /* Exactly full: he starts his motor, blinks, rolls to the very edge and says so at once. Nobody pushes him for ten seconds: he goes by himself. Short or long: nothing of this. */
    function full() {
      const is = phase === "build" && !held && laid.length && R.total(lengths()) === q.n && laid.every((b) => !b.air);
      if (!is) {
        if (ready) { ready = null; if (phase === "build") drive(WAIT, 3); }
      } else if (!ready) {
        if (Math.abs(T.x - WAIT) > 1.2) return;
        ready = { at: stage.time };
        say("Push Gus!");
        sound.play("engine", { rate: 1.2, gain: 0.45 });
        T.wink = 0.9; T.high.kick(0.8);
        drive(EDGE, 1.4);
      } else if (!watch && !touch.held && stage.time - Math.max(ready.at, touch.last) >= 10) send();
    }

    // ---------- the first bridge ----------
    // Shown once it has been seen to its push: a visit cut short shows it again.
    watch = !keep.data.seen["bridge:watch"];
    const row = ask();
    gap.set(q.n);
    zoom.set(big());
    world.mid.position.x = q.n / 2;
    Object.assign(world.state, { gap: q.n, floor: stage.high });
    view = { wide: stage.wide, high: stage.high, unit: 40, look: { at: [0, 0, 0] } };
    stage.room = { left: 0, right: 0, top: 0, bottom: 0 };
    world.right.position.x = q.n;
    // Where the camera will stand is needed before the shelf can be set in front of it.
    view.tall = stage.wide / stage.high < 1.1;
    view.top = rackTop(shelfRows());
    fitTruck(truckSize());
    frame(true);
    stage.camera.updateMatrixWorld();
    arrange();
    for (const s of slots) s.out.set(0);
    setSigns();
    setTreat();
    for (const [len, mine] of row) { spent = false; const b = lay(len, { flies: false, mine, counted: false }); if (b) { b.x.set(b.to.x); b.h = b.to.y; b.turn.set(b.to.a); } }
    frame(true);
    // The star he works for hangs over the far bank. A new empty one comes down after each he wins.
    const hang = () => {
      const g = new Goal(app, { up: mine, at: [gap.x + 0.5, 3.05 * big(), -1.55], size: 0.9 * big(), bits, of: ["gus", "bridge"] });
      if (world.night) { const ring = W.moonlit(); ring.position.z = -0.16; g.body.add(ring); }
      return g;
    };
    const star = () => { goal.group.position.x = gap.x + 0.5 * zoom.x; goal.at0 = 3.05 * zoom.x; goal.group.scale.setScalar(0.9 * zoom.x); };
    goal = hang();
    stage.steps.add(step);
    stage.steps.add(star);
    T.x = WAIT - 9;
    phase = "build";
    const air = [sound.loop("birds", { gain: 0.1 }), sound.loop("waves", { gain: 0.06 })];
    drive(WAIT, 4.5, { brake: 4 });
    if (goal.n > 2) wait(1.2).then(() => { say("A star for Gus!"); return crown(); }).catch(() => {}); // He went home with a full star: it comes down, and is given first.
    // The example: two single blocks onto the ledge, one after the other, and a push. It always runs to its end.
    if (watch) (async () => {
      say("Watch me!");
      // As he would with one tap: it hops and flies.
      for (let i = 0; i < 2; i++) { await wait(1.4); slots.find((s) => s.len === 1).hop.kick(6); await wait(0.2); if (!alive) return; lay(1, { counted: true }); }
      // Full: he rolls up and wants to go. Then where to push is shown, as a finger would do it.
      await wait(2);
      press = 0.9; T.high.kick(-0.7); T.push.kick(2); sound.play("horn", { rate: 1.3, gain: 0.35 });
      await wait(0.9);
      if (!alive) return;
      keep.once("bridge:watch");
      send();
      watch = false;
    })().catch(() => {});

    return {
      /** For the plays: where things are, on the screen and in the world. */
      probe() {
        car.updateMatrixWorld(true);
        const near = (x, y) => Math.min(...ground.map(([x0, y0, x1, y1]) => { const dx = x1 - x0, dy = y1 - y0, t = clamp(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy)); return Math.hypot(x - x0 - t * dx, y - y0 - t * dy); }));
        return {
          q, phase, watch, spent, party, misses: task.misses, kind, view, goal, car, ready: !!ready, peeking: peeking > 0, ring: timber.ring.visible ? { press: press > 0, at: tooMuch() ? { len: tooMuch().len, x: tooMuch().at.x, y: tooMuch().at.y } : null } : null, unit: view.unit, signs: signs.map((s) => s.o), treat, moving: [...beams],
          laid: laid.map((b) => ({ mine: b.mine, fixed: b.fixed, len: b.len, kind: b.kind, x: b.at.x, y: b.at.y, a: b.a, air: b.air })),
          shelf: slots.map((s) => ({ len: s.len, x: s.x, y: s.y, w: s.w * s.len, h: s.h, one: s.w, at: s.beam && s.beam.state === "shelf" ? s.beam.at.clone() : null, has: !!s.beam })),
          truck: { x: pivot(), speed: T.speed, wait: WAIT, edge: EDGE, size, at: P.set(pivot() + 0.1, (0.75 * size) / SMALL, 0.5).clone() },
          wheels: wheels.map((w) => { const p = w.o.getWorldPosition(new Vector3()); return { x: p.x, y: p.y, hangs: support(p.x) < p.y - 0.02, gap: near(p.x, p.y) - WHEEL }; }),
        };
      },
      close() {
        alive = false;
        T.goal?.done(false);
        stage.steps.delete(step);
        stage.steps.delete(star);
        stage.steps.delete(world.place.step);
        T.engine?.stop();
        for (const a of air) a.stop();
        for (const off of offs) off();
        for (const b of [...beams]) forget(b);
        worn.close();
        goal.close();
        bits.close();
        touch.rest = null;
        stage.scene.remove(mine);
        mine.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); });
      },
    };
  },
};
