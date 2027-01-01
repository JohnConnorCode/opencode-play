/* The tall house: every door has a printed name. Whose turn it is stands before the lift; he sends it up to the door with its name, and it moves in.
   He sends three; the fourth comes home by itself at the end.
   No door is read before he has tried one. A wrong door shows something funny, then tells what that door says.
   What he is to do is told and shown by engine/guide.js: "Find the cat door!", and the hand when he is quiet or has missed twice.
   While somebody waits, no free floor stirs: he would tap it.
   All its sounds are in next/sounds. */
import { Box3, Color, Group, Vector3 } from "../engine/three.js";
import { Spring, clamp, ease, mix } from "../engine/move.js";
import { Bits } from "../engine/bits.js";
import { Carry } from "../engine/carry.js";
import { Glide } from "../engine/glide.js";
import { Goal } from "../engine/goal.js";
import { Pip } from "../engine/pip.js";
import { Sky, byHour } from "../engine/sky.js";
import { Task } from "../engine/task.js";
import { make } from "../engine/thing.js";
import { thing } from "../things/index.js";
import { actor } from "../engine/looks.js";
import { wide } from "../engine/print.js";
import { sounds } from "../engine/words.js";
import * as R from "./house-rules.js";
import * as W from "./house-world.js";

const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z), any = (a, b) => a + Math.random() * (b - a);
const { LX, CWX, CZ, CH, DX, floorY, topY, wheelY } = W, FAST = 6.5, OOPS = ["feathers", "owl", "shower", "balls"];
// Flat things stand tilted towards him.
const FLAT = new Set(["rug", "pan", "map", "brush", "stamp", "key", "lid", "belt", "brick"]);
// What a tap on the house's own little things is called, where there is a voice for it.
const CALLED = { cat: "Cat", flowers: "Flower", bell: "Bell" };

export default {
  id: "house",
  skills: ["read"],
  ahead: () => W.ahead(),
  async open(app) {
    const { stage, touch, sound, keep, film } = app, wait = (s) => film.wait(s);
    W.paints(stage); W.shape();
    const root = new Group(), bits = new Bits(stage), clouds = W.clouds(), morning = byHour(W.TIMES[0].hour), sky = new Sky(stage, root, morning, { both: true }), ground = await W.land(stage);
    root.add(ground.group, clouds);
    stage.show({ group: root, light: { ...morning.light, shade: 9 }, round: W.ROUND, sky });

    let closed = false, H = null, home = null, edges = [0, 0], zoom = null, goal = null, adding = null, busy = false, party = false, demo = false, demoFrom = 0, holding = false, hand = null, hops = 0, nth = keep.own("gus").town || 0, hour = 0, ppu = 60, seen = "", run = 0, stir = 0, beat = 0, soon = 0, blinks = 0, upright = false, teach = false, lead = null, asked = null, missed = false, showing = false;
    const lift = { y: new Spring(0, 3.6, 0.85), sway: new Spring(0, 1.1, 0.1), brake: new Spring(0, 4, 0.5), drive: 0, goal: null, ask: false, held: null, level: 0, rider: null, moving: false }, bounce = new Spring(0, 3, 0.18);
    const pip = new Pip(app, { up: root, yaw: -0.35, size: 0.78 });
    const spin = new Glide({ slow: 1.5 }); let angle = null; // The brass wheel under his finger: it turns with it round its middle and rolls out.
    const birds = sound.loop("birds", { gain: 0.1 }), rolling = sound.loop("roll", { gain: 0, rate: 1.2 });
    const newGoal = () => (goal = new Goal(app, { up: root, at: [W.HX, H ? topY(H.n) + 0.66 : 6, 0.66], size: 0.76, rod: 0.62, bits, of: ["gus", "house"] }), (goal.group.userData.name = "Star"), goal);
    // Held upright, the robot rides on the lift's roof.
    const pipSpot = () => (upright ? V(LX - 0.28, lift.y.x + CH + 0.14, CZ + 0.15) : H?.side ? V(4.05, 0, 0.4) : V(3.85, -1, 2.2)), handle = () => V(CWX, wheelY(H.n) - 1.67 - lift.y.x, CZ + 0.15);
    const world = (p) => p.add(H.group.position);
    const atBottom = () => !lift.held && Math.abs(lift.y.x) < 0.3;

    // ---------- the day ----------
    async function weather(t, seconds = 1.4) {
      if (t === hour) return;
      hour = t; birds.set({ gain: t === 3 ? 0 : 0.1 });
      const next = W.TIMES[t], day = byHour(next.hour), dim = stage.dim.x;
      sky.to(day); stage.tone(day.light, seconds);
      await film.play(seconds, (k) => { if (hour !== t) return; stage.dim.set(mix(dim, next.dim, k)); stage.lamp(); });
    }

    // ---------- the lift ----------
    function send(level, ask = false) {
      if (ask) { teach = false; lift.rider?.task?.pick(); }
      if (level * W.FH !== lift.y.x) lift.sway.kick(0.08);
      Object.assign(lift, { goal: level, ask, drive: lift.y.x, held: null }); lift.y.stiff = 3.6;
    }
    function arrived(level, ask) {
      lift.sway.kick(0.22); lift.y.calm = 0.85;
      const it = lift.rider;
      // Not in yet: look again a picture later.
      if (it?.where === "fly") return void Object.assign(lift, { goal: level, ask });
      if (busy || party || it?.where !== "cage") return;
      // Down again with somebody inside: out it hops.
      if (level === 0) hopTo(it, 2);
      else if (ask) judge(level);
    }
    function liftStep(dt) {
      const y = lift.y, n = H.n;
      if (lift.goal !== null) { const to = lift.goal * W.FH, step = FAST * dt; lift.drive = Math.abs(to - lift.drive) <= step ? to : lift.drive + Math.sign(to - lift.drive) * step; y.to = lift.drive; }
      y.step(dt);
      const level = clamp(Math.round(y.x / W.FH), 0, n);
      if (level !== lift.level) { lift.level = level; sound.play("click", { gain: 0.5, rate: 0.9 + level * 0.07 }); lift.sway.kick(0.05); }
      if (lift.goal !== null && lift.drive === lift.goal * W.FH && Math.abs(y.x - y.to) < 0.05 && Math.abs(y.v) < 0.6) { const g = lift.goal, ask = lift.ask; lift.goal = null; lift.ask = false; arrived(g, ask); }
      const moving = !!lift.held || lift.goal !== null || Math.abs(y.v) > 0.5;
      if (lift.moving && !moving) sound.play("clack", { gain: 0.3 });
      lift.moving = moving; lift.brake.to = moving ? 0.5 : 0;
      rolling.set({ gain: Math.min(0.16, Math.abs(y.v) * 0.035), rate: 1 + Math.min(0.4, Math.abs(y.v) * 0.06) });
      // Cage, wheel and weight move by exactly the same length, always.
      const wy = wheelY(n), cw = wy - 0.95 - y.x;
      H.cage.position.set(LX, y.x + CH, CZ); H.cage.rotation.z = lift.sway.step(dt) * 0.12;
      H.wheel.position.set(LX + W.R, wy, CZ); H.wheel.rotation.z = -y.x / W.R + spin.step(dt);
      const jig = bounce.step(dt);
      H.weight.position.set(CWX, cw + jig, CZ); H.weight.rotation.z = -lift.sway.x * 0.07;
      W.put(H.ropes, 0, LX, wy, CZ, 1, wy - y.x - CH - 0.14); W.put(H.ropes, 1, CWX, wy, CZ, 1, wy - cw - 0.3 - jig);
      H.brake.position.set(LX + W.R, wy + W.R + 0.43, CZ + 0.03); H.brake.rotation.z = lift.brake.step(dt);
    }

    // ---------- who waits, and how they get in ----------
    /* Three places: two in the row, the third before the lift. */
    // Before the lift a long flat one rears up.
    const rear = (it, on) => { const u = it.mesh.userData; it.body.rotation.z = on ? u.tip : 0; it.body.position.y = on && u.tip ? u.lift : 0; };
    const seat = (it, place) => { it.place = place; it.home.copy(it.places[place]); it.scale = place === 2 ? it.near : it.far; rear(it, place === 2 && roomy()); };
    const roomy = () => upright && stage.wide >= 360; // Narrower: no room for a high one.
    const idleAt = (it) => it.where === "path" || it.where === "front";
    async function hopTo(it, place) {
      const h = H, from = h.group.worldToLocal(it.mesh.getWorldPosition(V())), k = it.mesh.scale.x, jump = (it.jump = (it.jump || 0) + 1), mine = () => h === H && it.where === "back" && it.jump === jump;
      seat(it, place); it.where = "back"; it.gone = true; h.group.add(it.mesh); it.mesh.position.copy(from);
      await film.play(0.4, (t) => { if (!mine()) return; it.mesh.position.lerpVectors(from, it.home, t); it.mesh.position.y += Math.sin(Math.PI * t) * 0.6; it.mesh.scale.setScalar(mix(k, it.scale, t)); it.mesh.rotation.set(0, 0, 0); });
      if (mine()) sit(it);
    }
    /* Tapped: its sound, then its name. */
    function hail(it, heard) {
      const h = H;
      if (stage.time - it.hailed < 2) return;
      it.hailed = stage.time;
      if (!heard) sound.play(it.spec.sound, { gain: 0.55 });
      wait(0.45).then(() => h === H && sound.say(it.name));
    }
    /* His pick: it changes places with the one before the lift. */
    function turn(it) {
      if (busy || party || it.where !== "path") return;
      if (lift.rider) hopTo(lift.rider, it.place);
      lift.rider = it; hopTo(it, 2);
      if (!atBottom() && lift.goal === null && !lift.held) send(0);
    }
    /* A quick hop into the cage, wherever it is. */
    function climb(it) {
      if (lift.rider && lift.rider !== it) hopTo(lift.rider, it.place);
      const h = H, from = h.group.worldToLocal(it.mesh.getWorldPosition(V())), k = it.mesh.scale.x;
      lift.rider = it; seat(it, 2); rear(it, false); it.where = "fly"; it.gone = true; h.group.add(it.mesh);
      sound.play("whoosh", { gain: 0.35, rate: 1.3 });
      film.play(0.3, (t) => { if (h !== H || it.where !== "fly") return; it.mesh.position.lerpVectors(from, V(LX, lift.y.x + 0.06, CZ + 0.06), t); it.mesh.position.y += Math.sin(Math.PI * t) * 0.5; it.mesh.scale.setScalar(mix(k, 1, t)); it.mesh.rotation.set(0, 0, 0); }).then(() => {
        if (h === H && it.where === "fly") inCage(it);
      });
    }
    function inCage(it) {
      it.where = "cage"; H.cage.add(it.mesh); it.mesh.position.set(0, 0.06 - CH, 0.06); it.mesh.scale.setScalar(1); rear(it, false);
      sound.play("clunk", { gain: 0.6 }); sound.play(it.spec.sound, { gain: 0.45 }); lift.sway.kick(0.5); lift.y.kick(-0.9);
    }
    /* Let go over a floor, that is an answer too. */
    function floorAt([x, y]) {
      for (let i = 1; i <= H.n; i++) {
        const a = stage.spot(world(V(W.X0, floorY(i + 1), 0.12))), b = stage.spot(world(V(DX + W.DW / 2, floorY(i), 0.12)));
        if (x >= a[0] && x <= b[0] && y >= a[1] && y <= b[1]) return i;
      }
    }
    function straight(it, i) {
      if (busy || party || !idleAt(it)) return;
      lift.y.calm = 0.7;
      climb(it); send(i, true);
    }
    const sit = (it) => { it.x.set(it.home.x); it.y.set(it.home.y); it.z.set(it.home.z); it.a.set(0); it.size.set(1); it.where = it.place === 2 ? "front" : "path"; it.gone = false; it.y.kick(-1.4); sound.play("wood-down", { gain: 0.4 }); };
    /* The fourth comes by itself, out of the balloon: nothing counted. */
    async function comeHome() {
      const h = H, it = h.spare[0], i = h.doors.indexOf(it.name) + 1, y = floorY(i), b = h.balloon.position, at = V(DX + 0.2, y + 2.1, 0.7), far = V(DX + 9, y + 3.5, 0.7);
      it.where = "sky"; h.flown = true; sound.play("whoosh", { gain: 0.5 });
      await film.play(0.6, (t) => b.lerpVectors(far, at, ease.out(t)), (t) => t);
      if (h !== H) return;
      h.group.add(it.mesh); sound.play("boing", { gain: 0.5 });
      await film.play(0.35, (t) => { it.mesh.position.set(mix(at.x, DX, t), mix(y + 0.4, y + 0.07, ease.in(t)), mix(at.z, 0.25, t)); it.mesh.scale.setScalar(mix(0.4, 1, t)); }, (t) => t);
      if (h !== H) return;
      film.play(1, (t) => b.lerpVectors(at, far, ease.in(t)), (t) => t);
      if (await enter(it, i)) { sound.play(it.spec.sound, { gain: 0.5 }); sound.say(it.name); swing(i, 0.8); pip.cheer(); }
    }
    /* Who a name means. */
    async function guest(name) {
      const [a, b] = name.split(" ");
      if (!b) { const m = await make(name, stage.paint.solid); return { g: m.group, core: m.group, spec: m.spec, act: (k) => m.spec.act?.(m.parts, k) }; }
      const x = await actor(app, { word: b, adj: a, name }, 1), spec = x.thing?.spec || (await thing(b.slice(0, -1)));
      return { g: x.g, core: x.g.children[0], spec, tick: x.tick, grade: a === "big" ? 1 : 0.76, act: (k) => x.thing?.spec.act?.(x.thing.parts, k) };
    }
    /** Somebody with its small suitcase, as wide and high as fits the lift. */
    function dress(who, k, name) {
      const mesh = new Group(), body = new Group(), tilt = new Group(), a = (who.spec.view?.[0] ?? 20) > 40 ? -0.85 : -0.25, box = new Box3();
      const size = () => { body.updateMatrixWorld(true); return box.setFromObject(who.core, true); };
      tilt.add(who.g); body.add(tilt);
      // A two-word pan is tipped too far to be known.
      if (/ pan$/.test(name)) tilt.rotation.x = -0.3;
      if (FLAT.has(name)) { const b = size(); if (b.max.z - b.min.z > b.max.y - b.min.y) tilt.rotation.x = 0.8; tilt.position.y = -size().min.y; }
      body.rotation.y = a; body.rotation.order = "ZYX";
      const b = size().clone(), h = b.max.y, half = (b.max.x - b.min.x) / 2, grade = who.grade || 1, s = grade * Math.min(1.5, 1.02 / h, 0.52 / half);
      // A long flat one rears up: its size then, and how far its low end must come up.
      const tip = h < 1.6 * half ? 0.45 : 0;
      let up = b;
      if (tip) { body.rotation.z = tip; up = size().clone(); body.rotation.z = 0; }
      body.scale.setScalar(s); body.position.x = (-s * (b.min.x + b.max.x)) / 2;
      const bag = W.mesh(W.suitcase(k)); bag.userData.name = "Bag"; bag.position.set(Math.min(0.47, half * s - 0.2), 0, h * s < 0.65 ? -0.45 : 0.42); bag.rotation.y = -0.35; bag.scale.setScalar(0.85);
      mesh.add(body, bag);
      mesh.userData = { h: h * s, w: 2 * half * s, big: s * Math.max(h - b.min.y, 2 * half), d: s * (b.max.z - b.min.z), grade, tip, lift: -s * up.min.y, up: [s * (up.max.x - up.min.x), s * (up.max.y - up.min.y)] };
      return { mesh, body, bag, turn: a };
    }

    // ---------- the doors ----------
    const door = (i, open) => { H.doorAt[i - 1].to = open ? 1 : 0; sound.play(open ? "door" : "wood", { gain: open ? 0.55 : 0.3 }); };
    const swing = (i, force = 1) => H.plates.live.kick(H.plates.live.list[i - 1], force);
    /* One plate lights up, silently: the word, or letter by letter. */
    const glow = (i, x, long) => { H.mark.visible = true; H.mark.position.set(W.PX + x, floorY(i) + W.FH / 2, 0.119); H.mark.scale.x = long + 0.05; };
    async function light(i, name, token = ++run) {
      let x = W.shift(name, H.high) - wide(name, H.high) / 2;
      for (const s of name.split(/( )/).flatMap((w) => (w === " " ? [w] : sounds(w)))) {
        const long = wide(s, H.high);
        if (s === " ") { x += long; continue; }
        glow(i, x + long / 2, long); x += long;
        await wait(0.3);
        if (token !== run) return;
      }
      H.mark.visible = false;
    }
    /* What is behind a wrong door. */
    function surprise(i) {
      const y = floorY(i), kind = OOPS[H.oops++ % 4], h = H;
      if (kind === "feathers") { sound.play("flutter", { gain: 0.8 }); for (let k = 0; k < 34; k++) bits.add({ kind: "paper", p: world(V(DX, y + 0.7, 0.2)), v: V(any(-1.4, 3.2), any(-0.2, 2.4), any(0.3, 1.6)), life: any(1, 1.8), big: any(0.09, 0.15), size: [0.45, 0.12, 1.4], spin: any(-7, 7), pull: 2.4, drag: 2, c: new Color(k % 3 ? W.PAINT.white : W.PAINT.cream) }); }
      if (kind === "balls") { sound.play("boing", { gain: 0.7 }); for (let k = 0; k < 16; k++) bits.add({ kind: "drop", p: world(V(DX, y + 0.5, 0.15)), v: V(any(-0.6, 3), any(1, 3.6), any(0.4, 1.8)), life: any(0.8, 1.2), big: any(0.11, 0.16), pull: 9, c: new Color([W.PAINT.red, W.PAINT.yellow, W.PAINT.sky, W.PAINT.leaf2][k % 4]) }); wait(0.25).then(() => sound.play("pop", { gain: 0.5 })); }
      if (kind === "owl") { sound.play("snore", { gain: 0.9 }); h.owl.visible = true; h.owl.position.set(DX, y + 0.07, -0.08); film.play(0.3, (t) => h === H && h.owl.scale.setScalar(Math.max(0.01, t)), ease.back); }
      if (kind === "shower") { sound.play("spray", { gain: 0.8 }); h.shower.visible = true; h.shower.position.set(LX - 0.12, y + CH + 0.12, CZ + 0.32); film.play(0.85, () => { if (h === H) for (let k = 0; k < 2; k++) bits.drop(world(V(LX + any(-0.32, 0.2), y + CH - 0.05, CZ + 0.32 + any(-0.15, 0.1))), y + 0.1, { fast: 3 }); }); }
    }
    const unsurprise = () => { H.owl.visible = H.shower.visible = false; };

    async function judge(i) {
      const h = H, it = lift.rider, name = H.doors[i - 1], r = h.res[i];
      busy = true; run++; blinks++;
      const again = it.tried.has(i) || !!r;
      if (!r && name === it.name) return moveIn(it, i, it.task.hit());
      // Not this door. Who lives there looks out: a visit, as free as the same door again.
      const misses = again ? it.task.misses : it.task.miss();
      it.tried.add(i);
      if (!again) missed = true; // The guide asks once more, when it stands before the lift again.
      remember(); // A miss may have moved his level.
      if (r) { r.hop = r.peek = 1; r.t = 3.65; sound.play(r.it.spec.sound, { gain: 0.55 }); }
      else door(i, true);
      if (!again) {
        if (!r) surprise(i);
        await wait(0.25);
        film.play(0.6, (t) => h === H && (it.body.rotation.y = it.turn + Math.sin(t * Math.PI * 6) * 0.55 * (1 - t)), (t) => t);
        sound.play("squeak", { gain: 0.35 });
        pip.wonder();
        await wait(0.5);
      } else await wait(0.35);
      if (!r) { door(i, false); unsurprise(); }
      // One word at a time: the chosen door's, then the guest's, lit on its own door after two misses.
      glow(i, 0, wide(name, H.high)); swing(i, 0.8); sound.say(name);
      await wait(0.9);
      H.mark.visible = false;
      if (!again) {
        sound.say(it.name, { slow: true });
        if (misses < 2) await wait(0.8);
        else { const right = h.doors.indexOf(it.name) + 1; swing(right, 1.6); await light(right, it.name); swing(right, 1.6); }
      }
      busy = false;
      if (h === H && !lift.held && lift.goal === null) send(0); // Back down it comes.
    }

    /* In through the door, and the curtain goes up. */
    async function enter(it, i) {
      const h = H, from = it.mesh.position.clone(), to = V(DX, floorY(i) + 0.07, -0.34);
      h.homes++; it.where = "in"; it.gone = true; h.res[i] = { it, coming: true };
      it.kind = (keep.own("gus").rooms || 0) % R.SCENES;
      keep.put("gus", "rooms", (keep.own("gus").rooms || 0) + 1);
      remember();
      door(i, true);
      await wait(0.16);
      sound.play("boing", { gain: 0.4, rate: 1.2 });
      await film.play(0.46, (t) => { it.mesh.position.lerpVectors(from, to, t); it.mesh.position.y += Math.sin(Math.PI * t) * 0.45; it.mesh.scale.setScalar(mix(1, 0.62, ease.in(t))); }, (t) => t);
      if (h !== H) return;
      door(i, false);
      sound.play("slide", { gain: 0.4, rate: 1.4 });
      return lodge(it, i);
    }
    /* At home in its room, the curtain up. */
    function lodge(it, i) {
      const h = H, room = W.room(it.kind);
      it.where = "in"; it.gone = true;
      room.group.position.set(W.RX, floorY(i) + 0.14, -0.55);
      // Big in its room, two thirds of its height or more; next to a big one the plain one stays smaller.
      const u = it.mesh.userData, high = (W.RH * (u.grade < 1 ? 0.65 : 0.76)) / u.h, k = Math.min(high, Math.max(Math.min(2.2, W.RW * 0.87) / u.w, (W.RH * 0.61) / u.h));
      it.bag.visible = false; it.mesh.scale.setScalar(k); it.body.rotation.y = it.turn * 0.4; it.mesh.rotation.set(0, 0, 0);
      room.group.add(it.mesh); h.group.add(room.group);
      const r = (h.res[i] = { it, room, t: 3.55, next: 0, hop: 0 });
      room.play(r.t, it.mesh, room.prop);
      h.blindAt[i - 1].to = 1; h.lit[i - 1] = false;
      return r;
    }
    /* Half filled, the house is kept; full, forgotten. */
    function remember() {
      const h = H;
      keep.put("gus", "house-now", h.homes < R.THREE ? { level: keep.level("read"), doors: h.doors, things: h.things, home: h.res.flatMap((r) => (r ? [[r.it.name, r.it.kind]] : [])) } : null);
    }
    /* He can go on as soon as the lift is empty. */
    async function moveIn(it, i, third) {
      const h = H; if (third) goal.won();
      busy = true; lift.rider = null; h.group.add(it.mesh); it.mesh.position.set(LX, floorY(i) + 0.06, CZ + 0.06);
      const r = await enter(it, i);
      if (!r) return;
      const room = r.room, last = h.homes === h.n - 1; // All he has to send are home.
      busy = false; party = last;
      if (atBottom() === false && lift.goal === null && !lift.held) send(0);
      // To the room: it does its thing, and its name is said.
      await glide(i, 1, () => {
        sound.play(it.spec.sound, { gain: 0.6 }); sound.play(room.sound, { gain: 0.55 }); r.hop = 1;
        bits.spark(world(V(W.RX, floorY(i) + 1.2, 0.2)), 8); pip.cheer();
        wait(0.3).then(() => { if (h === H) { sound.say(it.name); swing(i, 0.8); } });
      });
      if (h !== H) return;
      if (third) part(world(V(W.RX, floorY(i) + 0.8, 0.3)));
      if (last) finale();
      else weather(Math.min(h.homes, 2));
    }
    /* A third of the star. The full one goes to Pip, and an empty one comes down. */
    const part = (from) => (adding = Promise.resolve(adding).then(async () => {
      await goal.add(from);
      if (goal.n < 3) return;
      sound.say("A star!");
      const g = goal;
      keep.star("gus", "house"); await g.give(() => pip.where());
      pip.star(); g.close(); pip.cheer();
      if (!closed) newGoal();
    }));

    // ---------- to a room and back ----------
    let trip = 0, finger = null;
    const look = (a, b, k) => stage.look({ at: a.at.map((v, j) => mix(v, b.at[j], k)), w: home.w, h: mix(a.h, b.h, k), yaw: home.yaw, pitch: home.pitch }, true);
    const here = () => ({ at: [stage.eye.x.x, stage.eye.y.x, stage.eye.z.x], h: stage.eye.h.x });
    const travel = (from, to, seconds, token) => film.play(seconds, (k) => { if (token === trip) look(from, to, k); });
    async function glide(i, hold, show, seconds = 0.45) {
      const token = ++trip, aspect = (stage.wide - 8) / (stage.high - stage.room.top - stage.room.bottom);
      zoom = i; finger = touch.held;
      // The room fills two thirds of the picture, or nearly its whole width.
      const room = { at: [H.group.position.x + W.RX, floorY(i) + 0.14 + W.RH / 2, -0.1], h: Math.max(W.RH / 0.68, W.RW / (0.92 * aspect)) };
      await travel(here(), room, seconds, token);
      show();
      const start = stage.time;
      while (token === trip && stage.time - start < hold) await wait(0.05);
      if (token !== trip) return;
      await travel(here(), home, seconds, token);
      if (token === trip) zoom = null;
    }
    /* Any touch brings him back at once. */
    function back() { zoom = null; travel(here(), home, 0.16, ++trip); }
    function greet(i) {
      const r = H.res[i];
      if (!r?.room) return;
      r.hop = 1; r.t = 3.65; sound.play(r.it.spec.sound, { gain: 0.55 }); sound.say(r.it.name); swing(i, 0.7);
    }

    // ---------- all at home: the party, then the next house ----------
    async function finale() {
      const h = H;
      party = true; run++;
      send(0); weather(3, 1.2);
      h.lanterns.visible = h.panes.visible = true;
      sound.play("tada");
      film.play(0.6, (t) => (h.lanterns.position.y = (1 - t) * 0.9), ease.back);
      const fourth = comeHome();
      for (let k = 0; k < 5; k++) {
        sound.play(k % 2 ? "clap" : "guitar", { gain: 0.6, rate: 1 + (k % 3) * 0.06 }); sound.play("drum", { gain: 0.25 });
        const wild = Cheer.wild(), room = world(V(W.RX, floorY((k % h.n) + 1) + 1.2, 0.4)); // At 7 it comes out of the rooms he filled, one floor after the other.
        bits.paper(wild ? V(any(-3, 2), topY(h.n) + 0.6, 0.9) : room, 14); bits.spark(wild ? V(any(-4, 4), topY(h.n) + any(0.4, 2), -1) : room, 14, { color: [W.PAINT.yellow, W.PAINT.pink, W.PAINT.sky][k % 3] });
        await wait(0.36);
      }
      await fourth; await adding;
      if (h !== H) return;
      for (const r of h.res) if (r?.room) { Object.assign(r, { hop: 1, t: 3.65 }); sound.play(r.it.spec.sound, { gain: 0.35 }); await wait(0.15); }
      // The party goes on a moment; a touch brings the next house sooner.
      const from = stage.time;
      while (stage.time - from < 0.9 && !(touch.last > from + 0.3)) await wait(0.1);
      await next();
    }
    async function next() {
      const old = H;
      keep.put("gus", "town", ++nth);
      sound.play("whoosh");
      weather(0, 1.2);
      await film.play(0.5, (t) => (old.group.position.x = -26 * ease.in(t)), (t) => t);
      await build(26);
      if (closed) return;
      const h = H;
      sound.play("roll", { gain: 0.5 });
      await film.play(0.6, (t) => (h.group.position.x = 26 * (1 - ease.out(t))), (t) => t);
      h.group.position.x = 0; h.group.updateMatrixWorld(true); party = false; stage.jolt(0.3); sound.play("thud", { gain: 0.5 });
      arrive();
    }
    /* Who waits comes hopping along the path, never across a name. */
    function arrive() {
      const h = H;
      h.items.forEach((it, i) => {
        if (it.where === "in") return;
        it.where = "back"; it.gone = true;
        const late = (2 - i) * 0.1, mine = () => h === H && it.where === "back" && !it.jump;
        film.play(late + 0.5, (_, raw) => { if (!mine()) return; const k = clamp((raw * (late + 0.5) - late) / 0.5); it.mesh.position.set(it.home.x - 14 * (1 - ease.out(k)), it.home.y + Math.abs(Math.sin(k * Math.PI * 3)) * 0.45 * (1 - k * 0.5), it.home.z); it.mesh.scale.setScalar(it.scale); it.mesh.visible = k > 0.01; }, (t) => t).then(() => { it.mesh.visible = true; if (!mine()) return; sit(it); soon = stage.time + 0.4; bits.puff(it.home.clone().setY(it.home.y + 0.1), 5, { size: 0.2, up: 0.3 }); });
      });
    }

    // ---------- his hands ----------
    function take() {
      if (!demo) return;
      demo = showing = false; holding = false;
      if (lift.goal !== null) send(0);
      pipTo(pipSpot);
    }
    const still = () => busy || party;
    function grab(p, dir) {
      take();
      if (still()) { lift.sway.kick(0.7); sound.play("creak", { gain: 0.4 }); return; }
      // He takes the rope: the one before the lift gets in.
      if (lift.rider && lift.rider.where !== "cage" && lift.rider.where !== "fly") climb(lift.rider);
      lift.held = { from: lift.y.x, py: p.y, dir, moved: false }; lift.goal = null; lift.y.stiff = 4; lift.y.calm = 0.9; lift.y.to = lift.y.x; lift.sway.kick(0.3);
      sound.play("chain", { gain: 0.35 });
    }
    function pull(p) {
      const h = lift.held;
      if (!h) return;
      if (Math.hypot(p.x - p.from[0], p.y - p.from[1]) > 12) h.moved = true;
      lift.y.to = clamp(h.from + ((h.py - p.y) / ppu) * h.dir, -0.14, H.n * W.FH + 0.14);
    }
    function drop(sure, cage) {
      const h = lift.held;
      if (!h) return;
      lift.held = null; lift.y.calm = 0.55;
      send(h.moved ? clamp(Math.round(lift.y.to / W.FH), 0, H.n) : lift.level, sure && h.moved);
      if (h.moved || !sure) return;
      ring();
      if (cage && lift.rider) hail(lift.rider);
    }
    /* A tap on the ring: every free door blinks, one after the other. */
    function ring() { bounce.kick(-4); lift.y.kick(4); lift.sway.kick(0.6); sound.play("ting", { gain: 0.45, rate: 1.3 }); blink(); }
    async function blink() {
      const h = H, token = ++blinks;
      for (let i = 1; i <= h.n; i++) {
        if (h.res[i]) continue;
        h.lit[i - 1] = true; h.doorAt[i - 1].to = 0.45; swing(i, 0.6); sound.play("click", { gain: 0.4, rate: 0.9 + i * 0.1 });
        await wait(0.4);
        h.lit[i - 1] = false;
        if (token !== blinks || h !== H) return;
        h.doorAt[i - 1].to = 0;
      }
    }
    /* A tap anywhere on a floor is his choice. */
    function choose(i) {
      take();
      sound.play("knock", { gain: 0.55 }); swing(i, 0.6);
      if (still()) return;
      const it = lift.rider;
      if (it && it.where !== "cage" && it.where !== "fly") climb(it);
      lift.y.calm = 0.7;
      send(i, !!it);
      if (!it && H.res[i]) { greet(i); glide(i, 0.7, () => {}, 0.35); }
    }

    /* Round the middle of the wheel, where his finger is; right at the middle there is no way round. */
    function turnWheel(p) {
      const [x, y] = stage.spot(world(V(LX + W.R, wheelY(H.n), CZ))), a = Math.hypot(p.x - x, p.y - y) < 8 ? null : Math.atan2(y - p.y, p.x - x);
      if (a !== null && angle !== null) { if (!spin.held) spin.grab(); spin.drag(Math.atan2(Math.sin(a - angle), Math.cos(a - angle))); }
      angle = a;
    }

    // The roof's things stretch with the house.
    const stretch = () => (W.X1 - W.X0 + 0.34) / 5.11;

    // ---------- one house ----------
    async function build(aside = 0) {
      const names = keep.own("gus").names || [], narrow = stage.wide < stage.high * 0.9, small = !narrow && stage.high < 420, look = R.visit(nth);
      const rules = keep.rules("read"), was = R.kept(keep.own("gus")["house-now"], rules.level);
      const pick = was || R.house(rules, { keep, skip: names }), n = pick.doors.length, long = pick.doors[0].includes(" ");
      const all = [...pick.things, ...pick.doors.filter((w) => !pick.things.includes(w))], made = await Promise.all(all.map(guest));
      if (closed) return;
      H?.dispose();
      // Wide screens: wide rooms, who waits beside the house.
      stage.room = { left: 4, right: 4, top: narrow ? 8 : small ? 1 : 4, bottom: narrow ? 24 : small ? 1 : 4 };
      const fh = narrow ? 1.66 : 1.42; // Upright: floors a finger cannot miss.
      W.shape({ long, fh });
      const across = ((topY(n) + 1.35) * (stage.wide - 8)) / (stage.high - 8), side = !narrow && (small || across - 8.7 >= 6.2), room = side ? across : (across * (topY(n) + 2.3)) / (topY(n) + 1.35);
      const rooms = clamp(0.52 * room - 5.85, 2.82, 4);
      // Beside the house the rooms give up width first.
      if (!narrow) W.shape({ long, fh, rooms: side ? Math.max(1.66, Math.min(rooms, room - 15.6)) : rooms });
      keep.put("gus", "names", pick.doors);
      const group = new Group(), high = W.wordSize(pick.doors), offs = [];
      group.position.x = aside; group.userData.name = "House";
      const h = (H = { group, n, look, side, high, doors: pick.doors, things: pick.things, homes: 0, res: [], lit: Array(n).fill(false), oops: nth, cage: W.cage(), wheel: W.wheel(), weight: W.weight(), ropes: W.ropes(), brake: W.brake(), door3: W.doors(n), blinds: W.blinds(n), plates: W.plates(pick.doors, high), mark: W.mark(), toys: W.toys(n), balloon: W.balloon(), lanterns: W.lanterns(n), panes: W.windows(), owl: W.owl(), shower: W.shower(),
        doorAt: pick.doors.map(() => new Spring(0, 2.6, 0.75)), blindAt: pick.doors.map(() => new Spring(0, 2.2, 0.8)), items: [], spare: [] });
      group.add(W.shell(n, look), h.cage, h.wheel, h.weight, h.ropes, h.brake, h.door3, h.blinds.group, h.plates.mesh, h.mark, h.toys.mesh, h.balloon, h.lanterns, h.panes, h.owl, h.shower);
      h.mark.visible = h.lanterns.visible = h.panes.visible = h.owl.visible = h.shower.visible = false;
      root.add(group);
      Object.assign(lift, { drive: 0, goal: null, ask: false, held: null, level: 0, rider: null, moving: false }); lift.y.set(0); lift.sway.set(0);

      const tray = (h.tray = new Carry(app, { up: group, toward: V(LX, 0.6, CZ), off: still, sound: "wood",
        pick: (it) => { hand = touch.held; take(); run++; sound.play(it.spec.sound, { gain: 0.4 }); if (!lift.rider && !lift.held && lift.level > 0 && lift.goal === null) send(0); },
        // A small slip is no answer.
        // Dropped into the lift, the carrying piece thinks it lies there.
        drop: (it, s) => { const i = hand && Math.hypot(hand.last[0] - hand.from[0], hand.last[1] - hand.from[1]) > 40 && floorAt(hand.last); if (it.slot) h.tray.home(it); if (i) straight(it, i); else if (s && !still() && idleAt(it)) climb(it); }, tap: (it) => { turn(it); hail(it, true); } }));
      tray.slot({ name: "lift", at: [LX, 0.06, CZ + 0.3], wide: 1.3 });
      made.forEach((m, spot) => {
        const name = all[spot], who = dress(m, spot + nth, name), waits = spot < R.THREE;
        const it = waits ? tray.add({ name, mesh: who.mesh, home: [0, 0, 0], high: who.mesh.userData.h / 2 }) : {};
        Object.assign(it, who, { name, spec: m.spec, act: m.act, tick: m.tick, spot, place: spot, places: [V(), V(), V()], where: waits ? (spot === 2 ? "front" : "path") : "later", tried: new Set(), task: new Task(app, { game: "house", skill: "read", item: name }) });
        (waits ? h.items : h.spare).push(it);
      });
      // The house he left: who had moved in is at home.
      for (const [name, kind] of was?.home || []) { const i = h.doors.indexOf(name) + 1; h.homes++; lodge(Object.assign(h.items.find((x) => x.name === name), { kind }), i); h.blindAt[i - 1].set(1); }
      lift.rider = h.items[2].where === "in" ? null : h.items[2];
      remember();

      // Nothing behind who waits takes their finger.
      const clear = (p) => { const [x, y] = stage.spot(p); return h.items.some((it) => { if (!idleAt(it)) return false; const u = it.mesh.userData, k = it.scale / 2, [a, b] = stage.spot(world(it.home.clone().setY(it.home.y + u.h * k))); return Math.abs(x - a) < u.w * k * ppu + 6 && Math.abs(y - b) < u.h * k * ppu + 10; }) ? null : p; };
      const thing = (at, extra) => offs.push(touch.add({ at: () => clear(world(at())), ...extra }));
      thing(() => V(LX, lift.y.x + CH / 2, CZ + 0.4), { box: () => [0.74 * ppu, 0.68 * ppu], shape: () => h.cage, down: (p) => grab(p, 1), move: pull, up: (_, sure) => drop(sure, true) });
      thing(handle, { reach: () => 0.45 * ppu, down: (p) => grab(p, -1), move: pull, up: (_, sure) => drop(sure) });
      thing(() => V(LX + W.R, wheelY(n), CZ), { reach: () => 0.55 * ppu, shape: () => h.wheel, down: (p) => { take(); angle = null; turnWheel(p); lift.brake.kick(5); lift.sway.kick(0.7); app.answer?.call("Wheel"); sound.play("ting", { gain: 0.5 }); }, move: turnWheel, up: () => spin.free() });
      /* The whole floor is one thing to tap; a guest or a toy under his finger is what he means. A pull that begins here moves nothing. */
      const slip = (p) => Math.hypot(p.x - p.from[0], p.y - p.from[1]);
      for (let i = 1; i <= n; i++) thing(() => V((W.X0 + DX + W.DW / 2) / 2, floorY(i) + W.FH / 2, 0.12), { box: () => [((DX + W.DW / 2 - W.X0) / 2) * ppu, (W.FH * ppu) / 2],
        down: take, up: (p, sure) => sure && slip(p) < 30 && choose(i) }); // A small child's tap wobbles.
      thing(() => V(-0.55, 0.7, 0.2), { box: () => [0.5 * ppu, 0.6 * ppu], down: () => { take(); h.panes.visible = !h.panes.visible; sound.play("knock", { gain: 0.6 }); } });
      thing(() => V(0.55, 0.8, 0.1), { box: () => [0.4 * ppu, 0.4 * ppu], down: () => { take(); h.panes.visible = !h.panes.visible; sound.play("click", { gain: 0.5 }); } });
      for (const toy of h.toys.live.toys((x, how) => sound.play(x, how))) offs.push(touch.add({ at: () => clear(world(toy.at.clone())), box: () => [toy.r * ppu, toy.r * ppu], down: () => { take(); toy.tap(); app.answer?.call(CALLED[toy.name]); if (toy.name === "cat") bits.spark(world(toy.at.clone().add(V(0, 0.4, 0.3))), 6, { color: W.PAINT.pink }); } }));
      if (look.roof < 2) thing(() => V(W.HX - 1.47 * stretch(), topY(n) + 1.2, -0.3), { box: () => [0.5 * ppu, 0.5 * ppu], down: () => { take(); app.answer?.call("Chimney"); sound.play("puff", { gain: 0.6 }); bits.puff(world(V(W.HX - 1.5 * stretch(), topY(n) + 1.5, -0.45)), 9, { size: 0.3, wide: 0.6, up: 1.4, color: W.PAINT.white }); } });
      thing(() => h.balloon.position, { at: () => beside(world(h.balloon.position.clone())), reach: () => 0.8 * ppu, down: () => { take(); app.answer?.call("Balloon"); bob.kick(5); sound.play("whoosh", { gain: 0.5 }); } });
      h.dispose = () => { const all = [group, ...tray.items.map((i) => i.mesh), ...h.spare.map((s) => s.mesh)]; offs.forEach((f) => f()); tray.close(); group.removeFromParent(); for (const g of all) g.traverse((o) => { o.geometry?.dispose(); if (o.isInstancedMesh) o.dispose(); }); };
      if (goal) { goal.at0 = topY(n) + 0.66; goal.group.position.set(W.HX, goal.at0 + goal.y.x, 0.66); }
      layout();
    }

    // The greater of its width and height on the screen, in points.
    function across(body) {
      const at = V(), xs = [], ys = [];
      body.updateWorldMatrix(true, true);
      body.traverseVisible((m) => {
        const a = m.geometry?.attributes.position;
        for (let i = 0; i < a?.count; i += Math.ceil(a.count / 1500)) { at.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld).x -= H.group.position.x; const [x, y] = stage.spot(at); xs.push(x); ys.push(y); }
      });
      return Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
    }
    // In its place at once, in its size for it.
    function stand(it) {
      if (it.where !== "in") seat(it, it.place); // At home it keeps to its room.
      if (idleAt(it)) { for (const [s, v] of [[it.x, it.home.x], [it.y, it.home.y], [it.z, it.home.z]]) { s.to = v; s.set(v); } it.mesh.position.copy(it.home); it.mesh.scale.setScalar(it.scale); }
    }
    function layout() {
      seen = stage.wide + " " + stage.high;
      upright = stage.wide < stage.high * 0.9;
      trip++; zoom = null;
      // Who waits is 72 points or more, whose turn it is bigger. Size and view depend on each other.
      for (let go = 0; go < 4; go++) {
        const side = H.side && !upright, base = upright ? 1.55 : side ? 1.6 : 1.9, big = (it) => it.name.startsWith("big ");
        // Else sizes and view chase each other.
        const q = upright ? Math.max(ppu, (stage.wide - 8) / 8.3) : ppu;
        for (const it of H.items) it.far = Math.max(base, (big(it) ? 88 : 81) / (q * it.mesh.userData.big));
        const largest = Math.max(...H.items.map((it) => it.mesh.userData.big * it.far));
        for (const it of H.items) {
          // Bigger than any who wait; on his phone 72 points high or more.
          const u = it.mesh.userData, [w, high] = roomy() ? u.up : [u.w, u.h];
          it.broad = w * (it.name.includes(" ") ? 1.15 : 1); // Drops and steam hang about a two-word one.
          it.near = Math.max((1.03 * largest) / u.big, roomy() ? (big(it) ? 90 : 80) / (q * high) : 0);
          it.tall = high;
        }
        const most = (f) => Math.max(...H.items.map(f)), broad = most((it) => (it.mesh.userData.w + (it.name.includes(" ") ? 0.12 : 0.04) + (side ? 0.22 * it.mesh.userData.d : 0)) * it.far), half = most((it) => (it.broad * it.near) / 2);
          // Never over the robot; the row ends where this place begins.
        const nx = Math.min(upright ? LX + 0.35 : LX, (upright ? CWX + 0.35 : pipSpot().x - 1.1) - half), end = side ? W.X0 - 0.3 : nx - half - (upright ? 0.28 : 0.15), air = side ? 0.26 : clamp((end - W.X0 - 2 * broad) / 2, 0.12, 0.8);
        const y = side ? 0 : upright ? -1.08 : -1, z = upright ? 1.9 : side ? -0.55 : 2.2, mid = side ? end - broad - air * 1.5 : Math.min((W.X0 + end) / 2, end - broad - air / 2);
        for (const it of H.items) {
          it.places[0].set(mid - (broad + air) / 2, y, z); it.places[1].set(mid + (broad + air) / 2, y, z); it.places[2].set(nx, side ? 0.15 : y, side ? 0.5 : z);
          stand(it);
        }
        const top = topY(H.n), low0 = upright ? 0 : stage.high < 420 ? -0.15 : -0.25, list = [[W.X0 - 0.1, low0, -0.5, CWX + 0.35, top + (upright ? 1.6 : 1.14), 0.4]], pitch = !upright && stage.high < 420 ? 0.05 : 0.1;
        // (Beside the house, the place before the lift already lies inside it.)
        for (const it of H.items) for (const j of side ? [0, 1] : [0, 1, 2]) { const u = it.mesh.userData, at = it.places[j], k = j < 2 ? it.far : it.near, half = ((j < 2 ? u.w : it.broad) * k) / 2; list.push([at.x - half - 0.05, at.y - (side ? 0.25 : 0.22), at.z - 0.2 * k, at.x + half + 0.15, at.y + ((j < 2 ? u.h : it.tall) + 0.05) * k, at.z + 0.5 * k]); }
        const p = pipSpot(); list.push([p.x - 0.5, p.y, p.z, p.x + 0.5, p.y + 1, p.z]);
        const view = stage.fit(list, { pitch, yaw: -0.05, edge: !upright && stage.high < 420 ? 0 : 4 });
        stage.look(view, true); stage.camera.updateMatrixWorld();
        // Spare height goes to the sky: everything low, near his fingers.
        let low = 0, one = stage.spot(V(0, 1, 1.9))[1] - stage.spot(V(0, 2, 1.9))[1];
        for (const [x0, y0, , x1, , z1] of list) for (const x of [x0, x1]) low = Math.max(low, stage.spot(V(x, y0, z1))[1]);
        let high = stage.high;
        for (const [x0, , z0, x1, y1] of list) for (const x of [x0, x1]) high = Math.min(high, stage.spot(V(x, y1, z0))[1]);
        view.at[1] += Math.max(0, Math.min(stage.high - (upright ? 30 : 8) - low, high - (upright ? 10 : stage.high < 420 ? 1 : 6))) / one;
        home = view;
        stage.look(view, true); stage.camera.updateMatrixWorld();
        const a = stage.spot(V(0, 3, 0)), b = stage.spot(V(0, 4, 0));
        ppu = Math.abs(a[1] - b[1]) || ppu;
      }
      // One seen under 74 points grows where it stands.
      for (const it of H.items) if (idleAt(it) && !it.body.rotation.z) it.far *= clamp((74 * it.mesh.scale.x) / (across(it.body) * it.far), 1, 1.1);
      const largest = Math.max(...H.items.map((it) => it.mesh.userData.big * it.far));
      for (const it of H.items) { it.near = Math.max(it.near, (1.01 * largest) / it.mesh.userData.big); stand(it); }
      if (!holding) pip.group.position.copy(pipSpot());
      edges = [stage.spot(V(W.X0, 3, 0))[0], stage.spot(V(CWX + 0.4, 3, 0))[0]];
      // The sun in the freer sky: over the house when it is upright.
      const free = edges[0] / stage.wide;
      stage.aim();
      sky.place(upright ? [0.92, 0.22] : free > 0.17 ? [free / 2, 0.19] : [0.9, 0.13]);
    }

    // ---------- the first time ever: Pip shows one up ----------
    async function pipTo(to) {
      const from = pip.group.position.clone();
      pip.hands(0.25); hops++;
      await film.play(0.4, (t) => { if (holding) return; pip.group.position.lerpVectors(from, to(), t); pip.group.position.y += Math.sin(Math.PI * t) * 0.8; });
      hops--;
    }
    async function show() {
      demo = showing = true; demoFrom = stage.time;
      const h = H, it = h.items[2], i = h.doors.indexOf(it.name) + 1, mine = () => demo && h === H;
      await wait(0.5);
      if (!mine()) return;
      sound.say("Watch me!");
      await wait(0.9);
      if (!mine()) return;
      climb(it);
      pipTo(() => V(CWX - 0.12, handle().y - 0.9, 0.6));
      await wait(0.55);
      if (!mine()) return;
      holding = true; pip.hands(2.8); it.task.give(); send(i);
      while (mine() && lift.goal !== null) await wait(0.05);
      if (!mine()) return;
      await wait(0.25);
      if (!mine()) return;
      demo = false; holding = false;
      pipTo(pipSpot);
      await moveIn(it, i, true); // The one shown is the first star's first part, as in every game.
      await wait(1);
      teach = true;
      await sound.say("Now you!");
      showing = false;
    }

    // ---------- what he is to do ----------
    /* The door with the guest's name, among all free floors: he reads them. The very first time that one alone, and the hand shows it. */
    function ask(it) {
      const free = H.doors.map((_, i) => i + 1).filter((i) => !H.res[i]), right = H.doors.indexOf(it.name) + 1, list = teach ? [right] : free;
      const off = () => busy || party || demo || zoom !== null || lift.goal !== null || !!lift.held || (it.where !== "front" && it.where !== "cage");
      const gave = () => { it.task.give(); swing(right, 0.8); light(right, it.name); };
      // The guest may already be in the lift when help comes. Start there, on the part he can pull.
      const at = () => world(it.where === "cage" ? V(LX, lift.y.x + CH / 2, CZ + 0.4) : it.mesh.position.clone().add(V(0, (it.mesh.userData.h * it.mesh.scale.x) / 2, 0)));
      // Leave a quiet turn between the two spoken pulls, including the shorter trips to low floors.
      return app.guide.find({ say: `Find the ${it.name} door!`, right: list.indexOf(right), off, gave, wait: 6.7,
        among: list.map((i) => ({ at, to: () => world(V(W.PX, floorY(i) + W.FH / 2, 0.12)) })) });
    }
    function guide() {
      const it = lift.rider;
      if (asked && it !== asked) { lead.done(); lead = asked = null; missed = false; }
      if (!it || busy || party || demo || showing || zoom !== null || lift.goal !== null || (it.where !== "front" && it.where !== "cage")) return;
      if (!asked) { lead = ask((asked = it)); missed = false; } else if (missed && it.where === "front") { missed = false; lead.wrong(); }
    }

    // ---------- every picture ----------
    let touched = -1;
    function step(dt, time) {
      if (!H) return;
      if (seen !== stage.wide + " " + stage.high) layout();
      if (demo && touch.last > demoFrom) take();
      // A new finger, not the one that asked for the trip.
      if (zoom !== null && touch.held && touch.held !== finger) back();
      for (const it of H.items) it.tick?.(time);
      for (const it of H.spare) it.tick?.(time);
      if (touch.last !== touched) { touched = touch.last; stir = time + 3; if (!busy && !party) { run++; H.mark.visible = false; } }
      liftStep(dt);
      guide();
      if (holding) pip.group.position.set(CWX - 0.12, handle().y - 0.9, 0.6);
      else if (upright && !hops) pip.group.position.copy(pipSpot());
      H.tray.step(dt);
      const calm = !busy && !party && !demo && !zoom && !touch.held;
      // Nobody's turn: the nearest one steps up by itself.
      if (calm && time > soon && !lift.rider && lift.goal === null && !H.items.some((x) => x.where === "back")) {
        const next = H.items.filter((x) => x.where === "path").sort((a, b) => b.place - a.place)[0];
        if (next) turn(next);
      }
      // While he thinks, somebody at home (or the cat) stirs, and the guest. Never a free floor.
      if (calm && time > stir) {
        stir = time + 3.3; beat++;
        const home = H.res.filter((r) => r?.room), it = lift.rider;
        if (home.length) Object.assign(home[beat % home.length], { hop: 1, t: 3.65 });
        else H.toys.live.kick(H.toys.live.list[0], 0.6);
        if (it?.where === "front" || it?.where === "cage") { it.fidget = 1; lift.sway.kick(0.5); lift.y.kick(0.6); sound.play(it.spec.sound, { gain: 0.2 }); }
      }
      const rider = lift.rider;
      if (rider?.fidget > 0 && (rider.where === "cage" || (rider.where === "front" && !rider.held))) {
        rider.fidget = Math.max(0, rider.fidget - dt / 1.4);
        const p = 1 - rider.fidget;
        rider.act(p % 1); rider.mesh.position.y = (rider.where === "cage" ? 0.06 - CH : rider.home.y) + Math.abs(Math.sin(p * Math.PI * 3)) * 0.16; rider.body.rotation.y = rider.turn + Math.sin(p * Math.PI * 4) * 0.45;
      }
      for (let i = 0; i < H.n; i++) {
        const y = floorY(i + 1), o = H.blindAt[i].step(dt), k = Math.max(0.001, mix(1, 0.07, clamp(o, -0.04, 1))), on = H.lit[i];
        W.put(H.door3, i, DX - W.DW / 2, y + 0.07, -0.01, 1, 1, H.doorAt[i].step(dt) * 1.9);
        H.blinds.set(i, W.RX, y + 0.14 + W.RH, k, on);
      }
      H.blinds.glow.visible = H.lit.some(Boolean);
      H.plates.live.step(dt); H.toys.live.step(dt);
      H.res.forEach((r, i) => {
        if (!r?.room) return;
        const { it, room } = r, at = it.mesh.position;
        r.t += dt; r.hop = Math.max(0, r.hop - dt * 1.6); if (!r.hop) r.peek = 0;
        room.play(r.t, it.mesh, room.prop);
        at.x += room.gx; at.z += room.gz;
        if (party) { at.set(i % 2 ? -0.25 : 0.25, 0.08 + Math.abs(Math.sin(r.t * 5 + i)) * 0.12, 0.3); it.mesh.rotation.set(0, 0, Math.sin(r.t * 7 + i) * 0.3); }
        at.y += Math.sin(Math.PI * r.hop) * 0.09; at.z += Math.sin(Math.PI * r.hop) * (r.peek || 0) * 0.45; // Whose door was tried looks out.
        const long = it.spec.long || 2.4;
        it.act((r.t + 1) % 5 < long ? ((r.t + 1) % 5) / long : 0);
        if (room.every && r.t > r.next && !party) { r.next = r.t + room.every; room.fx(bits, world(V(W.RX + room.move, floorY(i) + 0.14, -0.55))); }
      });
      if (H.look.roof < 2 && Math.floor(time / 1.7) !== Math.floor((time - dt) / 1.7)) bits.puff(world(V(W.HX - 1.5 * stretch(), topY(H.n) + 1.5, -0.55)), 2, { size: 0.19, wide: 0.15, up: 1, color: W.PAINT.white });
      cloudStep(dt, time);
      ground.step(time, topY(H.n));
    }

    // ---------- clouds ----------
    const puffy = [0, 1, 2].map(() => new Spring(0, 2.6, 0.22)), bob = new Spring(0, 2, 0.25), drift = [0, 0, 0].map(() => V());
    function cloudStep(dt, time) {
      const top = topY(H.n);
      if (!H.flown) H.balloon.position.set(((time * 0.4 + 9) % 28) - 14, top + (upright ? 0.8 : -1.2) + Math.sin(time * 0.7) * 0.25 + bob.step(dt) * 0.2, -2.6);
      puffy.forEach((s, i) => { const k = s.step(dt), size = 1 - i * 0.13; drift[i].set((((time * (0.14 + i * 0.04) + i * 9.4 + 2.2) % 28) - 14), top + [0.9, -1.1, 2.1][i], -5 - i); W.put(clouds, i, drift[i].x, drift[i].y, drift[i].z, size * (1 + k * 0.12), size * (1 - k * 0.14)); });
    }
    // A cloud or balloon behind the house takes no touch.
    const beside = (p) => { if (zoom) return null; const x = stage.spot(p)[0]; return x < edges[0] - 0.8 * ppu || x > edges[1] + 0.8 * ppu ? p : null; };
    const offClouds = () => drift.map((at, i) => touch.add({ at: () => beside(at), reach: () => 0.7 * ppu, down: () => { take(); app.answer?.call("Cloud"); puffy[i].kick(4); sound.play("pop", { gain: 0.4, rate: 0.8 + i * 0.1 }); for (let k = 0; k < 8; k++) bits.drop(at.clone().add(V(any(-0.9, 0.9), -0.3, 0.3)), at.y - 2.2, { fast: 2 }); } }));

    await build();
    newGoal();
    weather(Math.min(H.homes, 2), 0.01);
    // Sky, town and hills answer by themselves (answer.js).
    touch.rest = { down: take };
    const clouding = offClouds();
    stage.steps.add(step); step(0, 0);
    layout();
    if (keep.once("gus:house")) show();
    else arrive();
    if (goal.n > 2) wait(1.2).then(() => closed || part()); // He went home with a full star: it comes down, and is given first.

    this.see = () => ({ guests: H.res.flatMap((r) => (r?.room ? [(r.it.mesh.userData.h * r.it.mesh.scale.x) / W.RH] : [])), doorHigh: (W.DH + 0.1) * ppu, phase: party ? "party" : busy ? "busy" : demo ? "demo" : "play", zoom, house: H, doors: H.doors, items: H.items, res: H.res, homes: H.homes, spare: H.spare, n: H.n, lit: H.lit, mark: H.mark, lift, goal, pip, ppu,
      mid: (i) => world(H.items[i].mesh.position.clone().add(V(0, (H.items[i].mesh.userData.h * H.items[i].mesh.scale.x) / 2, 0))), door: (i) => world(V(DX, floorY(i) + 0.65, 0.15)), plate: (i) => world(V(W.PX, floorY(i) + W.FH / 2, 0.12)), window: (i) => world(V(W.RX, floorY(i) + 0.7, 0.05)), cage: () => world(V(LX, lift.y.x + CH / 2, CZ + 0.4)), handle: () => world(handle()) });
    return {
      see: this.see,
      close() { closed = true; lead?.done(); stage.steps.delete(step); clouding.forEach((f) => f()); H?.dispose(); H = null; goal.close(); pip.close(); bits.close(); birds.stop(); rolling.stop(); stage.dim.set(1); },
    };
  },
};
