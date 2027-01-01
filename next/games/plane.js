/* The cargo plane. On its plate stands a number: so many crates it carries. He touches a crate (or pulls it over) and it rolls into the open belly; a touch in the belly takes it out again.
   Later ten crates are one pallet, ten pallets one steel container, ten of those one big sea container. When he thinks it is right he pulls the red starting handle.
   Right: all is counted once more, the ramp closes, the plane flies a loop and drops presents, and the next one rolls in. Too few: it coughs and stops, counts on, and only the
   missing places glow. Too many: the ramp cannot close, and the ones too many tumble back onto their pile. A number he knows he reads himself; he hears it when he taps the plate or waits.
   Sounds: crate (wood lifted), thud, roll, lock, lever, clank, creak, boing, slide, engine (a loop), spin-up, whoosh, pop, paper, sheep, horn, tap, ding, sparkle, flap.
   New sound: cough (a small propeller engine coughs twice and dies). */
import { around } from "../engine/carry.js";
import { Matrix4, Color, Object3D, Vector3 } from "../engine/three.js";
import { C as PAINT } from "../engine/colors.js";
import { Spring, clamp, ease, mix } from "../engine/move.js";
import { Bits } from "../engine/bits.js";
import { Goal } from "../engine/goal.js";
import { Pip } from "../engine/pip.js";
import { Task } from "../engine/task.js";
import { make } from "../engine/thing.js";
import * as R from "./plane-rules.js";
import * as W from "./plane-world.js";

const { FLOOR, HINGE, DOWN, KNOB } = W, TURN = -0.1, PRESENTS = ["duck", "drum", "hat", "fish", "frog", "sun", "cup", "ring", "pig", "bus", "cat", "top"];
// The stack on the ground, one for each kind, all in widths of one crate: how wide a thing of it is (R.REL), where they lie [x, y, z], and half the width of
// the stack. The last one is the one that rises.
const CRATES = [1, [[-0.51, 0, 0], [0.51, 0, 0], [0, 0.99, 0]], 1.01];
const STACK = { one: CRATES, two: CRATES, ten: [R.REL.ten, [[0.2, 0, -0.5], [-0.14, 0, 0], [0, 0.98, 0]], 1.04], hundred: [R.REL.hundred, [[0.25, 0, -1.2], [-0.15, 0, 0]], 1.04], thousand: [R.REL.thousand, [[0, 0, 0]], 1.15] };
const SUPPLIES = ["one", "two", "ten", "hundred", "thousand"], V = new Vector3(), M = new Matrix4(), O = new Object3D(), C = new Color();

export default {
  id: "plane", skills: ["count"],
  ahead: () => W.ahead(),
  async open(app) {
    const { stage, touch, sound, keep, film } = app, S = stage.paint.solid, own = keep.own("gus"), world = await W.world(stage), up = world.group, bits = new Bits(stage), undo = [], loops = new Set();
    let plane = null, away = null;
    const cat = await make("cat", S);
    stage.show(world.place);
    // A wider lens while the plane is here: the sky it flies in is then seen even on an upright screen.
    const lens = stage.camera.fov; stage.camera.fov = 38;
    const lever = W.lever(), hook = W.hook(), rings = W.rings(), gear = Object.fromEntries(SUPPLIES.map((k) => [k, W.cargo(k)]));
    up.add(lever.base, hook, ...Object.values(gear)); hook.position.y = 20; hook.visible = false;
    const pip = new Pip(app, { up, at: [-4.5, 0, 2.6], yaw: 0.6, size: 1.25 });

    let over = false, cols = null, prepared = false, exiting = false, rising = false, blend = 0, spots = {}, spotKey = "", q = null, want = {}, layout = {}, plate = null, shelf = null, mast = null, goal = null, busy = true, misses = 0, told = false, task = null, changed = false, shown = false, his = false, onPull = null, held = null, talk = 0, aloft = false, lowering = false, flights = own.flights || 0, last = 0, stands = "", lead = null, gifts = [];
    const load = Object.fromEntries(R.KINDS.map((k) => [k, []])), leaving = [], falling = [];
    const glow = new Set(), ringed = []; // Which places glow, and which of them are drawn so.
    const counts = () => Object.fromEntries(R.KINDS.map((k) => [k, load[k].length])), flat = () => R.KINDS.flatMap((k) => load[k]), big = () => q.do === "big";
    const spring = { ramp: new Spring(DOWN, 1.5, 0.55), dip: new Spring(0, 2.6, 0.3), rock: new Spring(0, 2, 0.25), arm: new Spring(0, 2.6, 0.5), roll: new Spring(0, 1.2, 1), chock: new Spring(0, 1.6, 0.8), sign: new Spring(1, 2.4, 0.55), ahead: new Spring(0, 2.2, 0.45), sock: new Spring(0, 1.5, 0.2), balloon: new Spring(0, 1.2, 0.2) };
    const hop = Object.fromEntries(SUPPLIES.map((k) => [k, new Spring(0, 3, 0.3)])), born = Object.fromEntries(SUPPLIES.map((k) => [k, new Spring(0, 1.8, 0.6)])), stood = {};
    const pipAt = () => [[-4.3, 0, 3.3], [-6.8, 0, 1.6], [-5.2, 0, 3]][shape()];
    let spin = 0, spinSpeed = 0, spinTo = 0, went = 0, rolled = 0;
    const wait = (s) => film.wait(s), play = (s, f, c) => film.play(s, f, c);
    const loop = (name, how) => { const l = sound.loop(name, how); loops.add(l); return l; };

    // As tall as its hold needs; a new one for every flight, so that the next can roll in while the last still climbs.
    function board(rise) {
      const p = W.plane(rise); p.group.rotation.y = TURN; p.coat(flights); p.sprung.add(rings); up.add(p.group); p.turn(rolled, spin, went, 0); return p;
    }
    function bin(p) { p.group.traverse((m) => { m.geometry?.dispose(); if (m.isInstancedMesh) m.dispose(); }); p.group.removeFromParent(); }
    plane = board(R.HOLD.high - 4);

    // ---------- what is said ----------
    async function say(list) { const turn = ++talk; for (const w of list) { if (turn !== talk || over) return; await sound.say(w); } }
    const figure = () => (q.do === "sums" ? [...R.words(q.parts[0]), ...R.words(q.parts[1])] : R.words(q.n)), number = () => say(figure());
    const sayTotal = () => say(R.words(R.total(counts())));

    // ---------- where things are ----------
    const kinds = () => SUPPLIES.filter((k) => k in want);
    // Three arrangements: upright, sideways as a pad, sideways as a phone.
    const shape = () => (stage.wide < stage.high * 1.1 ? 0 : stage.wide < stage.high * 1.75 ? 1 : 2), tall = () => shape() === 0;
    // The star stands higher for a taller plane, and goes there gently.
    let lift = 3;
    /* What of the plane has to be in the picture: [left, right, height without the rise]. On a small screen it is the hold and its number, so that
       a crate in it is about 44 points; the tail and the tip of the nose may then go over the edge. */
    function seen() {
      const a = Math.min(1.22, ...Object.entries(layout).map(([k, f]) => f.w / R.REL[k])), across = (stage.wide * a) / 50;
      const near = shape() === 2 || (tall() && across < 11.2), half = clamp(across, 7.2, 11.2) / 2; // At its closest the hold just fits, and a crate in it is 44 points even on the smallest phone.
      if (!near) return [-6.6, 6.35, 9, 0];
      // Up to the sum of a column number, an upright phone is short of height: there the picture starts at the floor of the hold, and the wheels go under it.
      return [...(shape() === 2 ? [-5.6, 5.9] : [-half, half]), cols && tall() ? 8.85 : 7.3, cols && tall() ? 1 : 0];
    }
    function starAt(up = lift) {
      const [, right, high] = seen();
      if (tall()) return high === 9 ? [4.5, 9.5 + up, -2] : cols ? [right - 0.9, 8.0 + up, 1] : [right - 0.75, 6.3 + up, 1.7];
      return [[6.9, 7.4 + up, -2], [6.9, 6.2 + up * 0.8, -2]][shape() - 1];
    }
    function sideways(i, n) {
      if (shape() === 2) return [[-8, 0, 0.8], [-5.42, 0, 1.3], [-7.9, 0, 6.2], [-5.3, 0, 6.6]][i];
      return [n > 3 ? [-6, -3, 0, 3][i] : [-3.8, -0.8, 2.2][i], 0, 7];
    }
    /** How the airfield is looked at while he works. up: how high the star has risen; what stands there stands for where it ends. */
    function onGround(up) {
      stage.room.bottom = tall() ? stage.high * 0.38 : 8;
      const s = starAt(up), [x0, x1, high, low] = seen(), boxes = [[x0, low, -1.2, x1, high + plane.rise, 1.6], [s[0] - 0.8, s[1] - 0.6, s[2], s[0] + 0.8, s[1] + 0.8, s[2]]];
      if (!tall()) {
        for (const k of kinds()) { const p = supply(k), w = halfOf(k); boxes.push([p[0] - w, 0, p[2] - 0.4, p[0] + w, w * 1.8, p[2] + 0.6]); }
        const l = leverSpot().p; boxes.push([l[0] - 0.8, 0, l[2], l[0] + 0.8, 2.8, l[2] + 1]);
      }
      return stage.fit(boxes, { pitch: tall() ? 0.34 : 0.17, edge: 4 });
    }
    // Where the eye of such a view stands, and both ways between a point of the glass and one of the ground.
    function eyeOf(v) {
      const t = Math.tan((stage.camera.fov * Math.PI) / 360), bottom = stage.room.bottom, far = (v.h * stage.high) / (2 * t * (stage.high - bottom)), s = Math.sin(v.pitch), c = Math.cos(v.pitch);
      return { t, s, c, x: v.at[0], y: v.at[1] + far * s, z: v.at[2] + far * c, off: bottom / 2, a: stage.camera.aspect };
    }
    function groundAt(v, sx, sy) {
      const e = eyeOf(v), k = (1 - (2 * (sy + e.off)) / stage.high) * e.t, rz = (-e.y * (k * e.s + e.c)) / (e.s - k * e.c), depth = e.s * e.y - e.c * rz;
      return { p: [e.x + ((2 * sx) / stage.wide - 1) * depth * e.t * e.a, 0, e.z + rz], ppu: stage.high / (2 * e.t * depth) };
    }
    function glassOf(v, [x, y, z]) {
      const e = eyeOf(v), ry = y - e.y, rz = z - e.z, depth = -e.s * ry - e.c * rz;
      return { x: (((x - e.x) / (depth * e.t * e.a) + 1) / 2) * stage.wide, y: ((1 - (e.c * ry - e.s * rz) / (depth * e.t)) / 2) * stage.high - e.off, ppu: stage.high / (2 * e.t * depth) };
    }
    /* Upright, the places are chosen on the glass (parts of its width and height) and found on the ground from there, so that the apron is used
       down to his thumb and each stack and the handle are big. By the number of stacks: the stacks' places, then the handle's. */
    const UPRIGHT = [[[[0.3, 0.76]], [0.75, 0.84]], [[[0.22, 0.73], [0.49, 0.89]], [0.8, 0.84]], [[[0.19, 0.73], [0.52, 0.73], [0.33, 0.91]], [0.8, 0.84]], [[[0.19, 0.74], [0.51, 0.74], [0.19, 0.92], [0.51, 0.92]], [0.81, 0.85]]];
    const supply = (kind) => spots[kind]?.p || [-2, 0, 8], sizeOf = (kind) => spots[kind]?.k || 1, leverSpot = () => spots.lever || { p: [3, 0, 8], k: 1 };
    // The biggest stands first, as on the sign; in a sum the first number's colour.
    const inOrder = () => (q?.do === "sums" ? kinds() : kinds().reverse());
    function arrange() {
      const list = inOrder(), n = Math.max(1, list.length), key = `${stage.wide} ${stage.high} ${list} ${plane.rise} ${seen()}`;
      if (key === spotKey) return;
      spotKey = key;
      // Every stack is drawn with its crate the same number of points wide, wherever it stands.
      if (tall()) {
        const v = onGround(plane.rise), [stacks, handle] = UPRIGHT[n - 1], crate = clamp(stage.wide * 0.123, 48, 64);
        list.forEach((kind, i) => { const at = groundAt(v, stacks[i][0] * stage.wide, stacks[i][1] * stage.high); spots[kind] = { p: at.p, k: crate / at.ppu }; });
        const at = groundAt(v, Math.min(handle[0] * stage.wide, stage.wide - 76), handle[1] * stage.high); spots.lever = { p: at.p, k: Math.max(1, 76 / (1.08 * at.ppu)) };
      } else {
        list.forEach((kind, i) => (spots[kind] = { p: sideways(i, n), k: 0.95 }));
        spots.lever = { p: shape() === 1 ? [5.4, 0, 7] : [5.8, 0, 3.4], k: 1 };
        const v = onGround(plane.rise), crate = Math.max(44, 0.95 * glassOf(v, [0, 0, 6]).ppu);
        for (const kind of list) spots[kind].k = crate / glassOf(v, spots[kind].p).ppu;
      }
      strew();
    }
    // The small things on the apron go where nothing he needs stands, each in the first free place.
    const things = W.apron().map((t) => ({ ...t, on: false, t: 0, p: [0, 0, 0], k: 1, high: 0 }));
    let rubbish = null;
    for (const t of things) {
      up.add(t.move);
      if (t.name === "cat") { t.move.add(cat.group); cat.parts.head.add(t.extra); cat.group.traverse((m) => m.isMesh && (m.userData.name ||= "cat")); }
    }
    function strew() {
      const v = onGround(plane.rise), size = clamp(Math.min(stage.wide, stage.high) * 0.19, 60, 120), taken = [];
      const keep = (p, r) => taken.push({ ...glassOf(v, p), r });
      for (const k of kinds()) keep(supply(k), STACK[k][2] * sizeOf(k) * glassOf(v, supply(k)).ppu);
      keep(leverSpot().p, 50); keep(pipAt(), 34);
      const under = glassOf(v, [0, 0, 2]).y + size * 0.45;
      const spare = [[0.12, 0.94], [0.88, 0.93], [0.6, 0.94], [0.86, 0.57], [0.36, 0.95], [0.66, 0.77], [0.12, 0.57], [0.5, 0.57], [0.75, 0.86], [0.1, 0.8], [0.93, 0.8], [0.3, 0.6]];
      for (const t of things) {
        t.on = false;
        for (const [fx, fy] of spare) {
          const x = clamp(fx * stage.wide, size * 0.62, stage.wide - size * 0.62), y = fy * stage.high; // All of it in the picture: the nozzle of the hose reaches that far.
          // Each stack reaches up from its place, so what is free is asked a little higher too. The cat stands up from the ground.
          const tall = t.lift ? size * 0.45 : 0;
          if (y - tall < under || y > stage.high - 26 || taken.some((o) => Math.hypot(o.x - x, (o.y - y + tall) * (o.y > y - tall ? 0.75 : 1)) < o.r + size * 0.5 + tall * 0.3)) continue;
          const at = groundAt(v, x, y);
          Object.assign(t, { on: true, p: at.p, k: size / (t.wide * at.ppu) }); taken.push({ x, y, r: size * 0.5 });
          break;
        }
        t.move.visible = t.on && t.name !== "puddle";
        t.move.position.set(t.p[0] + t.at[0] * t.k, t.at[1] * t.k, t.p[2] + t.at[2] * t.k); t.move.scale.setScalar(t.k); t.move.rotation.set(0, 0, 0);
      }
      rubbish?.geometry.dispose(); rubbish?.removeFromParent();
      rubbish = W.litter(things.filter((t) => t.on).map((t) => ({ still: t.still, at: t.p, k: t.k }))); up.add(rubbish);
    }
    function poke(t) {
      t.t = 1; sound.play(t.voice, { gain: 0.5 });
      const at = t.move.position.clone();
      if (t.name === "puddle") bits.spark(at.setY(0.3), 16, { color: PAINT.sky.c, fast: 2.6, size: 0.08 });
      if (t.name === "cat") bits.spark(at.setY(at.y + 1.2 * t.k), 5, { color: PAINT.sand.c });
    }
    function toys(dt, time) {
      for (const t of things) {
        if (!t.on) continue;
        t.t = Math.max(0, t.t - dt / (t.name === "cat" || t.name === "case" ? 2.2 : 1.1));
        const m = t.move, w = clamp(t.t * 4) * clamp((1 - t.t) * 6), y = t.at[1] * t.k;
        if (t.name === "cat") {
          // It dozes with its head down; touched it wakes, stretches up, swishes its tail and settles again.
          const u = 1 - t.t, doze = 1 - clamp(w * 2), stretch = t.t ? Math.sin(Math.PI * clamp(u / 0.4)) : 0, { body, head } = cat.parts;
          cat.spec.act(cat.parts, t.t ? u : 0);
          body.scale.set(1 - 0.1 * stretch, body.scale.y * (1 + 0.28 * stretch + 0.025 * Math.sin(time * 1.8) * doze), 1);
          head.position.y += 0.15 * stretch - 0.04 * doze; head.rotation.set(0.1 * doze - 0.2 * stretch, 0, head.rotation.z + 0.24 * doze);
          t.extra.visible = doze > 0.5;
        }
        if (t.name === "case") m.rotation.x = -w * 1.75;
        if (t.name === "puddle") { m.visible = t.t > 0; m.scale.setScalar(t.k * (0.3 + (1 - t.t) * 1.6)); }
        if (t.name === "hose") { m.rotation.z = w * (0.75 + Math.sin(time * 23) * 0.15); if (w > 0.5 && Math.floor(time * 30) % 3 === 0) bits.drop(m.position.clone().add(V.set(0.45 * t.k, 0.7 * t.k, 0)), 0.05, { fast: 0.5 }); }
        if (t.name === "chock") { m.rotation.z = Math.sin(t.t * 16) * 0.3 * t.t; m.position.y = Math.abs(Math.sin(t.t * 9)) * 0.3 * t.t * t.k; }
      }
    }
    /** The top of a stack, where the next one rises from, in the world. */
    const top = (kind) => { const [, at] = STACK[kind], p = supply(kind), [x, y, z] = at.at(-1), k = sizeOf(kind); return new Vector3(p[0] + x * k, y * k, p[2] + z * k); };
    const width = (kind) => STACK[kind][0] * sizeOf(kind), halfOf = (kind) => STACK[kind][2] * sizeOf(kind);

    // In the belly: every crate has its own place (slot) and keeps it; what has no place lies on the ramp, one behind the other.
    const place = (kind, i) => { const f = layout[kind], [x, y] = f.at[i]; return new Vector3(x, FLOOR + y, 0.02); };
    const isOut = (it) => it.slot >= layout[it.kind].at.length;
    const slotFree = (kind) => { let i = 0; while (load[kind].some((x) => x.slot === i)) i++; return i; };
    // No gaps: what stands further on moves up, so that how many is there is seen.
    const closeUp = (kind) => load[kind].sort((a, b) => a.slot - b.slot).forEach((x, i) => (x.slot = i));
    function dest(it) {
      if (!isOut(it)) return place(it.kind, it.slot);
      let before = 0;
      for (const x of flat()) { if (x === it) break; if (isOut(x)) before += layout[x.kind].w + 0.08; }
      const { w, h } = layout[it.kind], along = 0.15 + w / 2 + before, layer = Math.floor(along / 2.9), r = (along % 2.9) + (layer ? 0.3 : 0), a = plane.ramp.rotation.z, high = -0.06 + layer * h;
      return new Vector3(HINGE[0] - r * Math.cos(a) - high * Math.sin(a), HINGE[1] - r * Math.sin(a) + high * Math.cos(a), 0.1 + layer * 0.05);
    }
    const mid = (it) => plane.sprung.localToWorld(it.p.clone().setY(it.p.y + layout[it.kind].h / 2).setZ(it.p.z + 0.4));
    // A crate that has somewhere else to be goes round in front of the others, never through them.
    function goTo(it, to, dt) {
      const far = Math.hypot(to.x - it.p.x, to.y - it.p.y) > layout[it.kind].w * 0.4;
      if (far) V.set(it.p.z < 1.2 ? it.p.x : to.x, it.p.z < 1.2 ? it.p.y : to.y, 1.35); else V.copy(to);
      it.p.lerp(V, 1 - Math.exp(-dt * 15));
    }

    // ---------- loading ----------
    const cap = (kind) => (kind === "thousand" ? 9 : cols ? 10 : layout[kind].at.length);
    const coming = (kind) => load[kind].length;
    function full(kind) { const b = R.bigger(kind, want); return coming(kind) >= cap(kind) || (!!b && coming(kind) >= 9 && coming(b) >= cap(b)); }
    /** One more into the belly, from there in the world. quick: the app lays what is in already. */
    async function send(kind, from, quick = false) {
      const it = { kind, slot: slotFree(kind), p: new Vector3(), lit: 0, moving: !quick, tilt: 0 };
      load[kind].push(it);
      if (quick) return void it.p.copy(dest(it));
      changed = true; plane.group.updateMatrixWorld(true);
      const a = plane.sprung.worldToLocal(from.clone());
      it.p.copy(a); hook.userData.on = it;
      sound.play("crate", { gain: 0.6, rate: kind === "one" || kind === "two" ? 1.1 : kind === "ten" ? 0.9 : 0.7 });
      const rampTop = new Vector3(-4.4, FLOOR + 0.25, 1.35);
      await play(0.34, (t, u) => { it.p.lerpVectors(a, rampTop, t); it.p.y += Math.sin(Math.PI * u) * 1.1; it.tilt = Math.sin(u * 7) * 0.12 * (1 - u); });
      if (hook.userData.on === it) hook.userData.on = null;
      sound.play("roll", { gain: 0.35, rate: 1.4 }); spring.roll.kick(16); it.tilt = 0;
      if (isOut(it)) await play(0.3, (t) => it.p.lerpVectors(rampTop, dest(it), t));
      else {
        // Along the front edge of the floor, up in front of its place, and back into it.
        const b = dest(it), lane = new Vector3(b.x, FLOOR, 1.35), front = new Vector3(b.x, b.y, 1.35);
        await play(0.28, (t) => it.p.lerpVectors(rampTop, lane, t));
        if (b.y > FLOOR + 0.05) await play(0.14, (t) => it.p.lerpVectors(lane, front, t));
        await play(0.12, (t) => it.p.lerpVectors(front, b, t));
      }
      it.moving = false; it.p.copy(dest(it)); it.squash = 1;
      sound.play("thud", { gain: kind === "one" || kind === "two" ? 0.5 : 0.85 }); spring.dip.kick({ one: -0.7, two: -0.7, ten: -1.2, hundred: -1.7, thousand: -2.2 }[kind]);
      bundle(kind);
    }
    // Ten of a kind are strapped together: one of the next bigger.
    function bundle(kind) {
      const to = R.bigger(kind, want), list = load[kind];
      if (!to || list.length < 10 || list.some((x) => x.moving)) return;
      const ten = list.splice(0, 10), it = { kind: to, slot: slotFree(to), p: new Vector3(), lit: 1, moving: false, tilt: 0, squash: 1 };
      load[to].push(it); it.p.copy(dest(it));
      for (const x of ten) leaving.push({ ...x, to: it.p, t: 0, quick: true });
      sound.play("lock"); bits.spark(plane.sprung.localToWorld(it.p.clone().setY(it.p.y + 0.5)), 16);
      wait(0.6).then(() => bundle(to));
    }
    /** Touched in the belly: it rolls out again, back to its stack. */
    function take(it) {
      const list = load[it.kind], i = list.indexOf(it);
      if (i < 0 || it.moving) return;
      list.splice(i, 1); changed = true; closeUp(it.kind);
      leaving.push({ ...it, from: it.p.clone(), t: 0 });
      sound.play("roll", { gain: 0.35, rate: 1.1 }); sound.play("wood-up", { gain: 0.6 }); spring.roll.kick(-16); spring.dip.kick(0.6);
      say(R.words(R.total(counts())));
    }
    function fromStack(kind, from) {
      if (full(kind)) { hop[kind].kick(3); sound.play("boing", { gain: 0.4 }); lever.base.userData.no = 1; return false; }
      send(kind, from).then(() => { if (!busy) sayTotal(); });
      return true;
    }

    // ---------- his hand ----------
    const drawn = (m) => (m.computeBoundingBox?.(), m.computeBoundingSphere?.(), m); // Many of one shape: where they stand now.
    const act = () => { his = true; };
    const px = (p, r) => { const a = stage.spot(p), b = stage.spot(V.copy(p).addScaledVector(stage.camera.up, 1)); return r * Math.hypot(a[0] - b[0], a[1] - b[1]); };
    for (const kind of SUPPLIES) {
      const centre = () => { const p = supply(kind); return new Vector3(p[0], halfOf(kind) * 0.85, p[2] + 0.4); };
      undo.push(touch.add({
        at: centre, off: () => busy || !(kind in want), box: () => { const c = centre(); return [px(c, halfOf(kind)), px(c, halfOf(kind) * 0.95)]; }, shape: () => drawn(gear[kind]),
        down: (p) => { act(); const at = top(kind); held = { kind, p: at.clone(), moved: 0, from: at, start: [p.x, p.y], lift: 0 }; hop[kind].kick(1.5); sound.play("grab", { gain: 0.4 }); },
        move: (p) => { if (!held) return; held.moved = Math.max(held.moved, Math.hypot(p.x - held.start[0], p.y - held.start[1])); if (held.moved > 14) { const at = p.across(held.from.clone()); held.p.set(at.x, Math.max(0, at.y - 0.4), at.z); } held.end = [p.x, p.y]; },
        up: (p, ok) => {
          const h = held; held = null; if (!h || busy) return;
          const belly = stage.spot(plane.group.localToWorld(new Vector3(0, 3, 0)));
          // Tapped, or let go nearer to the plane than to its stack.
          const home = stage.spot(h.from), e = h.end || h.start, near = Math.hypot(e[0] - belly[0], e[1] - belly[1]) < Math.hypot(e[0] - home[0], e[1] - home[1]) * 1.4;
          if (ok && (h.moved <= 14 || near)) fromStack(h.kind, h.moved <= 14 ? h.from : h.p); else leaving.push({ kind: h.kind, world: h.p.clone(), t: 0, p: new Vector3(), lit: 0, tilt: 0 });
        },
      }));
    }
    // In the belly: a tap takes one out, and one he pulls goes with his finger and leaves when he lets go; let go by the plane, it stays. All of what is drawn answers.
    let carried = null;
    for (let i = 0; i < 40; i++) undo.push(touch.add({
      at: () => flat()[i] && mid(flat()[i]), off: () => busy || !flat()[i] || flat()[i].moving,
      box: () => { const it = flat()[i], { w, h } = layout[it.kind], p = mid(it); return [px(p, w / 2), px(p, h / 2)]; },
      down: (p) => { act(); const it = flat()[i]; if (!it) return; const m = mid(it); carried = { it, mid: m, from: p.across(m), moved: 0 }; it.squash = 1; sound.play("grab", { gain: 0.4 }); },
      move: (p) => { const c = carried; if (!c) return; c.moved = Math.max(c.moved, Math.hypot(p.x - p.from[0], p.y - p.from[1])); if (c.moved <= 14) return; const at = p.across(c.mid).sub(c.from).add(c.mid); at.lerp(stage.camera.position, 1.5 / at.distanceTo(stage.camera.position)); /* Nearer along the line of sight: in front of the others and still under his finger. */ c.it.pull = plane.sprung.worldToLocal(at).sub(V.set(0, layout[c.it.kind].h / 2, 0.4)); },
      up: (p, ok) => {
        const c = carried; carried = null; if (!c) return;
        delete c.it.pull;
        const belly = stage.spot(plane.group.localToWorld(new Vector3(0, 3, 0))), home = stage.spot(top(c.it.kind)), off = (q) => Math.hypot(p.x - q[0], p.y - q[1]);
        if (ok && !busy && (c.moved <= 30 || off(home) < off(belly) * 1.4)) take(c.it); // A shaky tap is a tap.
      },
    }));
    // The starting handle: pulled down, or just touched.
    const knob = () => lever.arm.localToWorld(new Vector3(0, 0, KNOB));
    let grip = null;
    undo.push(touch.add({
      at: knob, off: () => busy, first: true, box: () => around(stage, lever.arm, knob()), shape: () => lever.arm,
      down: (p) => { act(); grip = { y: p.y, moved: false }; sound.play("lever", { gain: 0.45 }); spring.arm.to = 0.12; },
      move: (p) => { if (!grip) return; if (Math.abs(p.y - grip.y) > 14) grip.moved = true; spring.arm.to = clamp((p.y - grip.y) / (Math.min(stage.high, 800) * 0.12)); },
      up: (p, ok) => { const g = grip; grip = null; if (!g) return; const yes = ok && (!g.moved || spring.arm.to > 0.45); spring.arm.to = yes ? 1 : 0; if (yes) pulled(); },
    }));
    const pulled = () => { const f = onPull; onPull = null; spring.arm.to = 1; sound.play("lever"); if (f) f(); else spring.arm.to = 0; }; // Nobody waits for it yet: it comes back up, ready to be pulled again.
    // Everything else answers too.
    // As big as it is drawn: a radius in the world, or the thing itself.
    const toy = (at, size, down, off) => undo.push(touch.add({ at, ...(typeof size === "number" ? { reach: () => px(at(), size) } : { box: () => around(stage, size(), at()), shape: size }), down, off }));
    toy(() => plane.sprung.localToWorld(new Vector3(4.9, 3.5 + plane.rise, 1.4)), 1.3, () => { sound.play("horn", { gain: 0.5, rate: 1.25 }); spring.rock.kick(0.25); spinSpeed += 9; });
    toy(() => plane.sprung.localToWorld(new Vector3(0, 6.2 + plane.rise, 1.6)), 1.4, () => { if (q) { told = true; number(); } spring.ahead.kick(3); }, () => busy);
    toy(() => world.sock.localToWorld(new Vector3(1, 0, 0)), () => world.sock, () => { sound.play("flap"); spring.sock.kick(7); });
    toy(() => (world.ship.visible ? world.ship : world.up).position, () => (world.ship.visible ? world.ship : world.up), () => { sound.play("whoosh", { gain: 0.4, rate: 1.3 }); spring.balloon.kick(5); });
    toy(() => world.lamb.position.clone().setY(1), () => world.lamb, () => { sound.play("sheep"); world.lamb.userData.hop = 1; }, () => !world.lamb.visible);
    toy(() => (mast ? mast.localToWorld(new Vector3(mast.userData.long, mast.userData.high, 0)) : V.set(0, -99, 0)), 0.7, () => { sound.play("ding", { gain: 0.5 }); goal?.swing.kick(0.7); });
    for (const t of things) undo.push(touch.add({ at: () => (t.lift ? new Vector3(0, t.lift * t.k, 0).add(t.move.position) : t.move.position), off: () => !t.on, box: () => { if (t.name !== "puddle") return around(stage, t.move, t.move.position); const r = px(t.move.position, (t.wide * t.k) / 2); return [r, r / 2]; }, shape: () => (t.name === "puddle" ? null : t.move), down: () => poke(t) })); // The puddle lies flat and its ripple is drawn only when touched: its own size.
    for (let i = 0; i < 6; i++) undo.push(touch.add({ at: () => falling[i]?.group.position, off: () => !falling[i], box: () => around(stage, falling[i]?.group, falling[i]?.group.position), shape: () => falling[i]?.group, down: () => { const f = falling[i]; if (f) pop(f); } }));
    touch.rest = { down: (p) => { const g = p.ground(0); sound.play("tap", { gain: 0.35 }); if (g) bits.puff(g.setY(0.15), 5, { size: 0.22 }); else bits.spark(p.across(new Vector3(0, 6, 0)), 6); } };

    // ---------- presents on parachutes ----------
    function drop(at, i, drift = -2.6) {
      const group = new Object3D(), canopy = W.chute(i), present = gifts[i % Math.max(1, gifts.length)];
      group.add(canopy); group.position.copy(at);
      if (present) { present.group.position.set(0, -0.9, 0); present.group.scale.setScalar(1.1); group.add(present.group); }
      up.add(group); falling.push({ group, canopy, t: 0, sway: i * 2, x: (i - 1) * 1.1, drift });
      sound.play("paper", { gain: 0.6 });
    }
    function pop(f) { const i = falling.indexOf(f); if (i < 0) return; falling.splice(i, 1); sound.play("pop"); bits.paper(f.group.position.clone(), 12); f.canopy.geometry.dispose(); f.group.removeFromParent(); }

    // ---------- every picture ----------
    const eye = new Vector3();
    function frame(now, dt = 0) {
      // Not before he takes off: while it still stands the apron would come up in front of it.
      blend += clamp((rising && !lowering ? 1 : 0) - blend, -dt * 1.7, dt * 1.7);
      arrange();
      const ground = onGround(), bottom = stage.room.bottom;
      if (blend <= 0) return stage.look(ground, now);
      // In the air, upright, the eye goes with him; sideways it takes in the whole loop.
      // It may swing a little from the middle, so that the loop is seen to go from edge to edge.
      const size = plane.group.scale.x, half = 1.6 + 5.6 * size;
      if (aloft && !exiting && !lowering) { const to = plane.group.localToWorld(V.set(0, 3.4 + plane.rise / 2, 0)), slack = half - 6.5 * size; eye.x = clamp(eye.x, to.x - slack, to.x + slack); eye.y = mix(eye.y, to.y, 1 - Math.exp(-dt * 6)); }
      stage.room.bottom = 0;
      const y = eye.y * 0.62 + 7, air = tall() ? stage.fit([[eye.x - half, y - 5, -1, eye.x + half, y + 5, 1]], { pitch: 0.08, edge: 0 }) : stage.fit([[-7.5, 0, -2, 8, 14.5 + plane.rise, 2]], { pitch: 0.1 }), u = ease.inOut(blend);
      stage.room.bottom = mix(bottom, 0, u);
      stage.look({ at: ground.at.map((a, i) => mix(a, air.at[i], u)), w: 0.1, h: mix(ground.h, air.h, u), yaw: 0, pitch: mix(ground.pitch, air.pitch, u) }, true);
    }
    function fit() {
      const s = starAt(), long = tall() ? 2.6 : 2.4;
      const like = `${shape()} ${s[0]} ${s[1] - lift}`;
      if (mast?.userData.shape !== like) {
        mast?.geometry.dispose(); mast?.removeFromParent();
        const high = s[1] - lift + 3 + 2.2;
        mast = W.mast(high, long); Object.assign(mast.userData, { shape: like, high, long }); up.add(mast);
      }
      // The mast stands deeper in the ground for a lower plane.
      mast.position.set(s[0], lift - 3, s[2]);
      if (goal) { goal.group.position.set(...s); goal.at0 = s[1]; }
    }
    const newGoal = () => { goal = new Goal(app, { up, at: starAt(), size: 1.3, rod: 2.2 / 1.3, bits, of: ["gus", "plane"] }); goal.group.traverse((m) => m.isMesh && (m.userData.name ||= "star")); return goal; };

    function step(dt, time) {
      lift += (plane.rise - lift) * Math.min(1, dt * 2.5);
      fit();
      const x = {}; for (const k in spring) x[k] = spring[k].step(dt);
      plane.ramp.rotation.z = x.ramp; plane.sprung.position.y = clamp(x.dip * 0.1, -0.2, 0.12) + Math.sin(time * 1.7) * 0.008; plane.sprung.rotation.z = x.rock * 0.06;
      spinSpeed += (spinTo - spinSpeed) * Math.min(1, dt * 1.6); spin += (spinSpeed + 0.35 * Math.max(0, Math.sin(time * 0.7))) * dt; rolled += x.roll * dt;
      const weight = R.KINDS.reduce((s, k) => s + load[k].length * { one: 1, two: 1, ten: 2.5, hundred: 4, thousand: 6 }[k], 0);
      plane.turn(rolled, spin, went, aloft ? 0 : clamp(0.02 + weight * 0.003 - x.dip * 0.07, 0, 0.17)); plane.chock.position.set(-x.chock * 3, x.chock * -0.7, x.chock * 2);
      if (away) away.plane.turn(rolled, spin, went, 0);
      const l = leverSpot(), no = (lever.base.userData.no = Math.max(0, (lever.base.userData.no || 0) - dt * 2));
      lever.base.position.set(...l.p); lever.base.scale.setScalar(l.k); lever.base.rotation.z = Math.sin(time * 30) * 0.08 * no; lever.arm.rotation.x = mix(-1.2, -0.1, clamp(x.arm, -0.06, 1.06));
      // The handle goes a little by itself now and then, so that he sees it moves.
      // It comes forward when the number is his to read.
      if (plate) { plate.scale.setScalar(Math.max(0.01, x.sign * (1 + x.ahead * 0.09))); plate.position.z = 1.5 + x.ahead * 0.5; plate.position.x = q?.do === "sums" && tall() && seen()[2] < 9 ? -0.42 : 0; } // The sum on a small upright screen: beside the star.
      guide();
      if (shelf) { shelf.scale.y = Math.max(0.01, x.sign); shelf.position.y = FLOOR * (1 - shelf.scale.y); }
      arrange(); toys(dt, time); world.live(dt, time);

      plane.group.updateMatrixWorld(true);
      const n = {}; for (const k of SUPPLIES) n[k] = 0;
      const put = (kind, at, q4, w, lit, parent, squash = 0, tilt = 0) => {
        const m = gear[kind]; if (n[kind] >= m.instanceMatrix.count) return;
        O.position.copy(at); O.quaternion.copy(q4); O.rotateZ(tilt); O.scale.set(w * (1 + squash * 0.1), w * (1 - squash * 0.14), w * (1 + squash * 0.1)); O.updateMatrix();
        m.setMatrixAt(n[kind], parent ? M.multiplyMatrices(parent, O.matrix) : O.matrix); m.setColorAt(n[kind]++, C.setRGB(1 + lit * 1.3, 1 + lit * 1.05, 1 + lit * 0.35));
      };
      const flatQ = O.quaternion.clone().identity(), body = plane.sprung.matrixWorld;
      // The stacks: they grow up out of the ground when a number needs them.
      for (const kind of SUPPLIES) {
        const b = born[kind]; b.to = kind in want ? 1 : 0; const g = b.step(dt);
        if (kind in want) stood[kind] = spots[kind];
        if (g < 0.02) continue;
        const [w, at] = STACK[kind], { p, k: size } = stood[kind], k = size * g, y = Math.max(0, hop[kind].step(dt)) * 0.25;
        at.forEach(([a, b, c], i) => put(kind, V.set(p[0] + a * k, b * k + (i === at.length - 1 ? y : 0), p[2] + c * k), flatQ, w * k, 0));
      }
      for (const kind of R.KINDS) load[kind].forEach((it, i) => {
        const out = isOut(it);
        it.lit = Math.max(0, it.lit - dt * 1.3); it.squash = Math.max(0, (it.squash || 0) - dt * 4);
        if (it.pull) { it.p.lerp(it.pull, 1 - Math.exp(-dt * 30)); it.tilt = 0; }
        else if (!it.moving) { goTo(it, dest(it), dt); it.tilt = out ? plane.ramp.rotation.z : it.shake > 0 ? Math.sin(time * 24) * 0.09 * it.shake : 0; it.shake = Math.max(0, (it.shake || 0) - dt * 1.4); if (out && misses > 1) it.tilt += Math.sin(time * 19 + i) * 0.07; }
        put(kind, it.p, flatQ, layout[kind].w, it.lit, body, it.squash, it.tilt);
      });
      if (away) for (const it of away.load) put(it.kind, it.p, flatQ, it.w, 0, away.plane.sprung.matrixWorld);
      for (let i = leaving.length - 1; i >= 0; i--) {
        const it = leaving[i]; it.t += dt / (it.tumble ? 1.1 : it.quick ? 0.35 : 0.55);
        const t = ease.inOut(clamp(it.t));
        if (it.tumble) tumbling(it, put, flatQ, body);
        else if (it.world) { const to = top(it.kind); V.lerpVectors(it.world, to, t); put(it.kind, V, flatQ, width(it.kind), 0); } // Let go: back onto its stack.
        else if (it.quick) { V.lerpVectors(it.p, it.to, t); V.z += Math.sin(Math.PI * t) * 1.4; put(it.kind, V, flatQ, layout[it.kind].w * (1 - t * 0.5), 1 - t, body); }
        else {
          // Out to the front first, then over to its stack.
          const home = plane.sprung.worldToLocal(top(it.kind)), out = clamp(it.t / 0.25), u = ease.inOut(clamp((it.t - 0.25) / 0.75));
          V.copy(it.from).setZ(mix(it.from.z, 1.6, out)).lerp(home, u); V.y += Math.sin(Math.PI * u) * 1.4;
          put(it.kind, V, flatQ, mix(layout[it.kind].w, width(it.kind), u * u), 0, body, 0, Math.sin(u * 6) * 0.15);
        }
        if (it.t >= 1) leaving.splice(i, 1);
      }
      if (held) { held.lift = Math.min(1, held.lift + dt * 6); V.copy(held.p).y += 0.35 * held.lift; put(held.kind, V, flatQ, width(held.kind), 0.2, null, 0, Math.sin(time * 8) * 0.06); }
      for (const k of SUPPLIES) { const m = gear[k]; m.count = n[k]; m.visible = n[k] > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }

      // The hook: comes down to what is being lifted, and goes up again.
      const on = hook.userData.on, grab = held ? V.copy(held.p).setY(held.p.y + width(held.kind) * STACKTALL(held.kind) + 0.35 * held.lift - 0.1) : on ? plane.sprung.localToWorld(V.copy(on.p).setY(on.p.y + layout[on.kind].h - 0.1)) : null;
      if (grab) { if (hook.position.y > 15) hook.position.copy(grab).y += 4; hook.position.lerp(grab, 1 - Math.exp(-dt * 30)); hook.rotation.z = Math.sin(time * 6) * 0.03; }
      else hook.position.y += (20 - hook.position.y) * Math.min(1, dt * 3);
      hook.visible = hook.position.y < 16;

      // Rings on places: only ever on those still missing.
      let r = 0;
      ringed.length = 0;
      for (const kind in layout) {
        const f = layout[kind], full = new Set(load[kind].map((x) => x.slot));
        f.at.forEach((_, i) => {
          const lit = glow.has(kind + i) && !full.has(i), missing = misses > 1 && !busy && !full.has(i) && i < (want[kind] ?? 0);
          if (!(lit || missing) || r >= 40) return;
          const at = place(kind, i), k = lit ? 1.08 : 0.94 + Math.sin(time * 4 - i * 0.6) * 0.06;
          O.position.set(at.x, at.y + f.h / 2, -0.9); O.rotation.set(0, 0, 0); O.scale.set(f.w * k, f.h * k, 1); O.updateMatrix(); rings.setMatrixAt(r++, O.matrix); ringed.push(kind + i);
        });
      }
      rings.count = r; rings.visible = r > 0; rings.instanceMatrix.needsUpdate = true;

      // The world around: clouds, the windsock, a balloon or an airship, a sheep.
      world.clouds.position.x = Math.sin(time * 0.03) * 9;
      world.sock.rotation.set(0, 0.25 + Math.sin(time * 1.1) * 0.12 + x.sock * 0.1, Math.sin(time * 3.3) * 0.08 + x.sock * 0.06);
      const far = flights % 2 === 1;
      world.ship.visible = far; world.up.visible = !far;
      world.ship.position.set(((time * 0.7 + 14) % 60) - 30, 9.5 + Math.sin(time * 0.6) * 0.4 + x.balloon * 0.2, -30);
      world.up.position.set(-9 + Math.sin(time * 0.11) * 3, 9.3 + Math.sin(time * 0.5) * 0.5 + x.balloon * 0.25, -26);
      world.step(dt);
      const lamb = world.lamb, hops = (lamb.userData.hop = Math.max(0, (lamb.userData.hop || 0) - dt * 1.8));
      if (lamb.visible) { lamb.position.x -= dt * 2.6; lamb.position.y = Math.abs(Math.sin(time * 9)) * 0.16 + Math.sin(hops * Math.PI) * 1; if (lamb.position.x < -13) lamb.visible = false; }
      for (let i = falling.length - 1; i >= 0; i--) {
        const f = falling[i], g = f.group; f.t += dt;
        if (g.position.y > 1.1) { g.position.y -= dt * 2.4; g.position.x += dt * (f.x + Math.sin(time * 2 + f.sway) * 0.6) * 0.5; g.position.z += dt * f.drift; g.rotation.z = Math.sin(time * 2.2 + f.sway) * 0.16; }
        else { g.rotation.z *= 0.9; f.canopy.scale.y = Math.max(0.15, f.canopy.scale.y - dt * 2); f.canopy.position.y = (1 - f.canopy.scale.y) * -0.6; if ((f.down = (f.down || 0) + dt) > 0.7) pop(f); }
      }
      // Pip looks at what comes, and stands at the foot of the ramp.
      if (!aloft) pip.group.position.set(...pipAt());
      frame(false, dt);
    }
    const STACKTALL = (k) => R.TALL[k];
    // Out to the front, over and over down the ramp, and with one soft hop back onto its stack.
    function tumbling(it, put, flatQ, body) {
      const w = layout[it.kind].w, a = it.t, mouth = new Vector3(-3.9, FLOOR + 0.1, 1.5), foot = new Vector3(HINGE[0] - 2.5, HINGE[1] - 1, 1.6);
      let size = w, turn = 0, squash = 0;
      if (a < 0.28) { const u = clamp(a / 0.28); V.lerpVectors(it.from, mouth, ease.inOut(u)); V.y += Math.sin(Math.PI * u) * 0.5; }
      else if (a < 0.62) { const u = (a - 0.28) / 0.34; V.lerpVectors(mouth, foot, u * u); V.y += Math.abs(Math.sin(u * Math.PI * 2)) * 0.45; turn = u * Math.PI * 2; squash = Math.max(0, Math.cos(u * Math.PI * 4)) * 0.7; }
      else {
        const u = clamp((a - 0.62) / 0.38), home = plane.sprung.worldToLocal(top(it.kind));
        V.lerpVectors(foot, home, ease.inOut(u)); V.y += Math.sin(Math.PI * u) * 2.2; size = mix(w, width(it.kind), u); turn = Math.sin(u * 9) * 0.25 * (1 - u); squash = u > 0.9 ? (u - 0.9) * 8 : 0;
        if (!it.hopped) { it.hopped = true; sound.play("boing", { gain: 0.3, rate: 1.35 }); }
      }
      put(it.kind, V, flatQ, size, 0, body, squash, turn);
      if (a >= 1) { sound.play("thud", { gain: 0.3 }); hop[it.kind].kick(1.5); }
    }

    // ---------- the next flight ----------
    function clear() {
      for (const k of R.KINDS) load[k].length = 0;
      leaving.length = 0; held = null; misses = 0; changed = false; hook.userData.on = null; glow.clear(); light(null);
    }
    function ask() {
      const rules = keep.rules("count"), seen = own.flown || [];
      if (shown) q = { do: "bring", n: 2, item: "2" };
      else for (let i = 0; !q || (seen.includes(q.n) && i < 8); i++) q = R.question(rules, { last, due: i ? [] : keep.due("count"), done: own.planeBig || 0 });
      last = q.n; keep.put("gus", "flown", [...seen.slice(-2), q.n]);
      want = R.need(q); layout = R.places(q); cols = R.columns(q);
      const rise = R.high(q) - 4, old = plane;
      if (old?.rise !== rise) { plane = board(rise); if (old) bin(old); }
      plate?.geometry.dispose(); plate?.removeFromParent(); shelf?.geometry.dispose(); shelf?.removeFromParent();
      plate = W.sign(q, cols, rise); shelf = W.frames(layout, cols, R.high(q)); plane.sprung.add(plate, shelf); spring.sign.set(0); spring.sign.to = 1;
      for (let i = 0; i < (q.has || 0); i++) send("one", null, true);
    }

    // The figure over a column lights with its group.
    const light = (kind) => { for (const [k, m] of Object.entries(plate?.userData.lights || {})) m.visible = kind === "all" || k === kind; };
    // The next number, with what is in for it already, and its three presents, different each time.
    function prepare() {
      clear(); q = null; layout = {};
      shown = !keep.data.seen["plane:watch"]; his = false;
      ask();
      gifts.forEach((g) => g.free()); gifts = [];
      Promise.all([0, 1, 2].map((i) => make(PRESENTS[(flights * 3 + i) % PRESENTS.length], S))).then((list) => { if (over) list.forEach((g) => g.free()); else gifts = list; });
    }
    /** What is heard and lit, one step after the other. A long count is quick at first and says only its last few, so he never waits long.
        A word is heard to its end (the longest, "ninety nine", takes 1.4 s) before the next cuts in. */
    async function tally(steps, turn, most = 7) {
      const there = steps.filter((s) => s.missing === undefined).length, loud = Math.min(most, there > 10 ? 4 : 7), more = steps.length - there;
      for (const k of R.KINDS) closeUp(k);
      for (const [n, s] of steps.entries()) {
        for (const i of s.list) if (load[s.kind][i]) { load[s.kind][i].lit = 1; load[s.kind][i].squash = 1; }
        if (s.missing !== undefined) glow.add(s.kind + s.missing);
        light(s.kind); sound.play(s.missing === undefined ? "tick" : "ting", { gain: s.missing === undefined ? 0.32 : 0.45 });
        const heard = s.missing === undefined ? n >= there - loud : more <= 6 || n >= steps.length - 3;
        if (heard && turn === talk) { for (const w of s.say) await Promise.race([sound.say(w), wait(1.45)]); await wait(0.04); }
        else await wait(0.1);
      }
      light(null);
    }

    async function fail() {
      const turn = ++talk;
      misses++; glow.clear();
      for (const k of R.KINDS) closeUp(k);
      const extra = R.KINDS.flatMap((k) => load[k].slice(want[k] ?? 0)), short = R.KINDS.some((k) => load[k].length < (want[k] ?? 0));
      if (extra.length) {
        // The ramp tries to close and cannot: it bumps and springs back.
        spring.ramp.to = DOWN - 0.42; sound.play("creak", { gain: 0.6 }); await wait(0.3);
        spring.ramp.to = DOWN; spring.ramp.kick(2.6); sound.play("boing", { gain: 0.5, rate: 0.85 }); spring.dip.kick(-1); spring.rock.kick(0.3); await wait(0.35);
        // What is right is counted, "one, two, three", and what is too many goes home by itself.
        if (!short) await tally(R.count(Object.fromEntries(R.KINDS.map((k) => [k, Math.min(load[k].length, want[k] ?? 0)])), big()), turn);
        for (const [n, it] of extra.entries()) { load[it.kind].splice(load[it.kind].indexOf(it), 1); leaving.push({ kind: it.kind, from: it.p.clone(), t: -n * 0.15, tumble: true }); }
        sound.play("slide", { gain: 0.45 }); pip.hop?.();
        await wait(1.15 + 0.17 * (extra.length - 1));
      }
      if (short) {
        // Too few: the engine starts, the load slides about, a cough, and it stops.
        const engine = loop("engine", { gain: 0.25, rate: 0.9 }); spinTo = 9; sound.play("slide", { gain: 0.6 });
        await play(0.8, (t, u) => { spring.rock.to = Math.sin(u * 13) * 0.45 * Math.sin(Math.PI * u); for (const it of flat()) it.p.x += Math.sin(u * 13) * 0.022; rolled += Math.sin(u * 13) * 0.12; }, (t) => t);
        spring.rock.to = 0; engine.stop(); loops.delete(engine); spinTo = 0; sound.play("cough"); spring.dip.kick(-1.6); spring.rock.kick(0.8);
        bits.puff(plane.sprung.localToWorld(new Vector3(2, 6.1 + plane.rise, 2.2)), 9, { color: PAINT.stone.c, size: 0.45, up: 1.3 });
        await wait(0.35);
        // What is there is counted, and on into what is missing: only those places light, one after the other.
        await tally(R.count(counts(), big(), want), turn, 5);
        // They stay lit, so that he sees where the rest goes.
        await wait(0.6);
      }
    }

    async function fly(third, now) {
      const A = plane, P = A.group, hb = 3.4 + A.rise / 2, [hx, y0, hz] = W.HATCH;
      const at = (P, x, y, a, s, roll = 0) => { P.scale.setScalar(s); P.rotation.set(roll, TURN * (1 - Math.min(1, x * x + y * y)), a); P.position.set(x + Math.sin(a) * hb * s, y + hb * s - Math.cos(a) * hb * s, 0); };
      // The ramp closes while Pip hops in; he pops up in the cockpit.
      spring.ramp.to = -Math.PI / 2; sound.play("creak"); aloft = true; exiting = false; eye.copy(P.localToWorld(new Vector3(0, hb, 0))); world.fly(0, 6);
      const from = pip.group.position.clone(), door = () => plane.sprung.localToWorld(new Vector3(-2.6, FLOOR, -0.4)), hy = y0 + A.rise;
      sound.play("yip", { gain: 0.5 }); await play(0.4, (t, u) => { pip.group.position.lerpVectors(from, door(), t); pip.group.position.y += Math.sin(Math.PI * u) * 1.1; pip.group.scale.setScalar(1.25 * (1 - clamp((u - 0.6) / 0.4) * 0.85)); });
      sound.play("clunk"); spring.dip.kick(-1);
      A.sprung.add(pip.group); pip.group.position.set(hx, hy - 1.4, hz); pip.group.scale.setScalar(1.25); pip.turn.set(0.25); pip.hands(2.6);
      play(0.35, (t) => pip.group.position.set(hx, hy - 1.4 * (1 - t), hz), ease.back);
      spinTo = 26; sound.play("spin-up"); const engine = loop("engine", { gain: 0.3, rate: 1.1 }); spring.chock.to = 1;
      rising = true;
      await play(0.85, (t, u) => { const s = mix(1, 0.6, ease.inOut(u)); at(P, 2.6 * u * u, 3.8 * ease.inOut(clamp((u - 0.3) / 0.7)), 0.3 * Math.sin(Math.PI * clamp((u - 0.3) / 0.7)), s); went = 2.6 * u * u / 0.52; }, (t) => t);
      sound.play("whoosh");
      if (++flights === 2) { world.lamb.position.set(12, 0, -0.6); world.lamb.visible = true; wait(0.7).then(() => sound.play("sheep")); }
      keep.put("gus", "flights", flights);
      // The loop.
      await play(1.25, (t) => { const a = t * Math.PI * 2, r = tall() ? 3.6 : 2.9; at(P, 2.6 + Math.sin(a) * r * 0.95 - 4 * t, 3.8 + r * (1 - Math.cos(a)), a, 0.6); });
      // It climbs away, waggling and dropping presents, and the next one is already rolling in, empty, in other colours.
      exiting = lowering = true; if (shown) keep.once("plane:watch");
      let dropped = 0;
      const climb = play(1.15, (t, u) => {
        const v = clamp((u - 0.3) / 0.7);
        at(P, -1.4 + u * 2.2 + v * v * 21, 3.8 + Math.sin(u * 3) * 0.4 + v * v * 5, v * 0.25, 0.6, Math.sin(u * 19) * 0.5 * Math.sin(Math.PI * clamp(u / 0.6)));
        if (u > dropped * 0.13 && dropped < 3) drop(P.localToWorld(new Vector3(-3.5, 0.5, 0)), dropped++);
      }, (t) => t);
      // What is left of the old one and too small to be seen up there is put out, so that two planes cost little more than one.
      light(null); away = { plane: A, load: flat().map((it) => ({ kind: it.kind, p: it.p.clone(), w: layout[it.kind].w })) }; A.chock.visible = A.lamps.visible = false;
      plane = plate = shelf = null; world.hour(flights % 3); spring.ramp.set(-Math.PI / 2); spring.chock.set(1);
      prepare(); prepared = true; spring.sign.set(1); const fresh = plane; fresh.lamps.visible = false;
      const B = plane.group; B.position.set(-30, 0, 0);
      const roll = wait(0.15).then(() => {
        sound.play("plane", { gain: 0.6 }); if (now) sound.say("Now you!");
        return play(1.1, (t, u) => { const s = mix(0.6, 1, ease.inOut(clamp((u - 0.35) / 0.65))); at(B, -24 * (1 - ease.out(u)), 6 * (1 - ease.inOut(clamp(u / 0.7))), -0.16 * (1 - clamp(u / 0.75)) + 0.1 * Math.sin(Math.PI * clamp((u - 0.55) / 0.3)), s); went = -12 * (1 - ease.out(u)); }, (t) => t);
      });
      await climb;
      pip.group.visible = false; up.add(pip.group); bin(A); away = null;
      await roll; fresh.lamps.visible = true;
      B.position.set(0, 0, 0); B.rotation.set(0, TURN, 0); B.scale.setScalar(1); went = 0;
      sound.play("brake", { gain: 0.5 }); spring.dip.kick(-2.4); spring.rock.kick(0.7); bits.puff(new Vector3(-1, 0.2, 1.5), 10, { wide: 2.6 }); spinTo = 0; engine.stop(); loops.delete(engine);
      spring.ramp.to = DOWN; spring.chock.to = 0;
      plane.group.updateMatrixWorld(true);
      const back = door(); pip.group.visible = true; pip.turn.set(0.6); pip.hands(0.25); sound.play("yip", { gain: 0.4 });
      await play(0.35, (t, u) => { pip.group.position.lerpVectors(back, V.set(...pipAt()), t); pip.group.position.y += Math.sin(Math.PI * u) * 1.1; pip.group.scale.setScalar(1.25 * (0.15 + 0.85 * clamp(u / 0.4))); });
      aloft = lowering = exiting = rising = false;
      // The piece of the star flies when the eye is back with it.
      if (third) third(plane.group.localToWorld(new Vector3(3, 4, 1)));
    }

    /** counted: he has just heard it counted while it was loaded, in the example. */
    async function right(third, counted, now) {
      const turn = ++talk;
      if (!counted) await tally(R.count(counts(), big()), turn);
      flat().forEach((it) => (it.lit = 1.2)); light("all"); sound.play("sparkle"); pip.cheer();
      await fly(third, now);
    }

    async function star() {
      sound.say("A star!"); pip.look(() => goal.where()); keep.star("gus", "plane"); await goal.give(() => pip.where()); pip.star(); pip.look(null);
      bits.paper(pip.where(), 30); sound.play("tada"); pip.cheer();
      // Low and in front of the plane, so that they are gone before the next number and never cover its plate.
      for (let i = 0; i < 3; i++) drop(new Vector3(-6 + i * 4.5, 3.8 + i * 0.3, 5), i, 0.7);
      await wait(1.2); goal.leave(); await wait(0.4); goal.close(); newGoal();
    }

    async function run() {
      newGoal(); fit(); world.hour(flights % 3, true);
      for (;;) {
        if (goal.n >= 3) await star();
        if (!prepared) prepare();
        prepared = false; frame();
        const example = shown;
        task = new Task(app, { game: "plane", skill: "count", item: q.item });
        pip.look(() => (held ? held.p : hook.userData.on ? hook.position : plane.group.localToWorld(new Vector3(0, 3, 1))));
        sound.play("pop", { gain: 0.4 }); spring.dip.kick(0.8);
        // A number he has not met, or one that was hard, is said at once; else he reads it himself.
        const known = keep.knows("count", q.item);
        told = shown || known === "new" || known === "hard" || (known !== "knows" && keep.due("count").includes(q.item));
        if (shown) await show(); else busy = false;
        spring.ahead.kick(3);
        for (;;) {
          await new Promise((yes) => (onPull = yes));
          // Nothing in, or nothing done yet: that is not a try.
          if (!changed) { spring.arm.to = 0; told = true; if (lead) lead.again(); else number(); continue; }
          busy = true; talk++; glow.clear();
          while (flat().some((x) => x.moving)) await wait(0.05);
          const v = R.judge(counts(), want), mine = !shown || his;
          if (v.outcome === "exact") {
            const earned = mine ? task.hit() : true; if (mine && earned) goal.won();
            if (mine && big() && !misses) keep.put("gus", "planeBig", (own.planeBig || 0) + 1);
            spring.arm.to = 0;
            await right(earned ? (from) => goal.add(from, !mine) : null, example && !his, example && !his);
            break;
          }
          if (mine) task.miss(); else misses--;
          // Taking off what was too many shows him the answer: the star's piece then waits for the next number.
          if (v.outcome === "long" && !Object.keys(v.missing).length) task.give();
          told = true; spring.arm.to = 0;
          await fail();
          busy = false;
        }
        busy = true;
        if (example) keep.once("plane:watch");
      }
    }
    // The very first time: the app loads two and pulls the handle. A touch, and it is his.
    async function show() {
      busy = false;
      await Promise.race([sound.say("Watch me!"), wait(1.1)]); if (his) return;
      number(); await wait(0.7);
      for (let i = 0; i < 2 && !his; i++) { send("one", top("one")).then(() => his || sayTotal()); await wait(0.85); }
      if (his) return;
      spring.arm.to = 0.6; await wait(0.25);
      if (!his) wait(0.05).then(pulled);
    }

    /* What he should do now, by voice and hand (engine/guide.js): the pile of which something is still missing, one too many in the belly, or the handle.
       He has just moved one: he may go on by himself. What he has to be told then, or a second time, is written down as helped. A number he knows he reads himself: he hears it the second time. */
    function guide() {
      const c = counts(), now = busy || !q || (shown && !his) ? "" : JSON.stringify(c);
      if (now === stands) return;
      const mine = !!stands, first = !mine && misses < 2, extra = inOrder().find((k) => c[k] > want[k]), kind = inOrder().find((k) => c[k] < want[k]), it = extra && load[extra].at(-1); let times = 0;
      stands = now;
      if (!now) return void lead?.done();
      const line = (x) => () => { if (mine || times) task?.give(); const all = told || times++; told ||= !!all; if (all) spring.ahead.kick(3); return say([x, ...(all ? figure() : [])]); }, off = () => flat().some((x) => x.moving);
      if (extra) lead = app.guide.do({ key: "out", after: mine ? 2.5 : 0, off, at: () => mid(it), hop: () => (it.shake = 1.6), say: line("Too many! Take some out.") });
      else if (kind) lead = app.guide.do({ key: "in", after: mine ? 3.5 : 0, due: mine || misses !== 1, hand: mine || !first, off, at: () => { const p = supply(kind); return new Vector3(p[0], halfOf(kind) * 0.85, p[2] + 0.4); }, hop: () => hop[kind].kick(3.5), say: line(mine ? "Not enough! Put more in." : "Let's load the plane!") });
      else lead = app.guide.do({ key: "pull", after: mine ? 1.5 : 0, off, say: "Pull the lever!", at: knob, to: () => { const [x, y] = stage.spot(knob()); return [x, y + Math.min(stage.high, 800) * 0.12]; }, hop: () => pip.wave() });
    }

    stage.steps.add(step); fit(); arrange(); frame(true); step(0, 0);
    run().catch((e) => { if (!e?.left) throw e; });
    return {
      // For the tests: where things are, and how it stands.
      state: () => ({ q, busy, aloft, misses, told, want, have: counts(), goal: goal?.n, flights, moving: flat().some((x) => x.moving) || leaving.length > 0, waiting: !!onPull, lit: [...ringed] }),
      supply: (k) => { const p = supply(k); return new Vector3(p[0], halfOf(k) * 0.85, p[2] + 0.4); }, things, width: (k) => 2 * halfOf(k), wideIn: (k) => layout[k].w, columns: () => cols, item: (kind, i) => mid(load[kind][i ?? load[kind].length - 1]), knob, get plane() { return plane; }, pip, lever, mast: () => mast, plate: () => plate, goal: () => goal, gear,
      close() {
        over = true; talk++; onPull = null; stage.steps.delete(step); undo.forEach((f) => f());
        for (const l of loops) l.stop(); loops.clear(); stage.camera.fov = lens;
        rubbish?.geometry.dispose(); rubbish?.removeFromParent(); for (const t of things) { t.move.geometry?.dispose(); t.extra?.geometry.dispose(); } // Also what had no room on this screen.
        pip.close(); goal?.close(); bits.close(); gifts.forEach((g) => g.free()); cat.free(); falling.splice(0).forEach((f) => { f.canopy.geometry.dispose(); f.group.removeFromParent(); });
      },
    };
  },
};
