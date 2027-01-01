/* The garage: free play on a big play rug, nothing is asked. A finger anywhere drives him, or taps the spot he shall go to (engine/pull.js). A tap on him: he changes, or does a trick; standing, his parts and body move under the finger.
   Blocks, balls and old cars can be knocked and carried; ramps and hops reach the ten stars; the garage door lets a second robot out to play.
   The physics is in garage-rules.js, the place in garage-world.js. */
import { Color, Euler, Group, Matrix4, Mesh, Quaternion, Vector3 } from "../engine/three.js";
import { stand } from "../engine/scenery.js";
import { bake, prebake } from "../engine/forge.js";
import { Sky, byHour } from "../engine/sky.js";
import { Many } from "../engine/many.js";
import { Bits } from "../engine/bits.js";
import { Spring, clamp, ease, mix } from "../engine/move.js";
import { word } from "../engine/print.js";
import { C } from "../engine/colors.js";
import { ROBOTS, robot as fetched } from "../robots/all.js";
import { numbers } from "../engine/words.js";
import { BALL, FIELD, HALF, POND, RAMP, RAMPS, SAND, World, rampAt } from "./garage-rules.js";
import { HOUSE, WORLD } from "./garage-world.js";
import { actor } from "./garage-actor.js";
import "../engine/pull.js";

const V = new Vector3(), W = new Vector3(), M = new Matrix4(), Q = new Quaternion(), E = new Euler(), S = new Vector3(), UP = new Vector3(0, 1, 0), AXIS = new Vector3();
const TINTS = [C.red, C.yellow, C.blue, C.green, C.orange, C.violet, C.teal].map((p) => new Color(p.c));
const ids = Object.keys(ROBOTS), after = (id, not) => { let i = ids.indexOf(id); do { i = (i + 1) % ids.length; } while (ids[i] === not); return ids[i]; };
const DOOR_Z = HOUSE.at[1] + 1.55, INSIDE = [0, HOUSE.at[1] - 0.2], OUT = [0, -12.5];

export default {
  id: "garage", skills: [],
  ahead: ({ who } = {}, { keep }) => { const friend = keep.own("gus").garage?.friend; return Promise.all([fetched(keep, who).then((f) => prebake(WORLD, "thin", f.default.id)), friend && prebake(WORLD, "thin", friend), prebake(WORLD, "land")]); },
  async open(app, how = {}) {
    const { stage, touch, sound, keep, film } = app, paint = stage.paint.solid;
    const had = keep.own("gus").garage || {}, first = await fetched(keep, how.who), shapes = await bake(WORLD, "land");
    const who = first.default.id, world = new World(had), group = new Group(), bits = new Bits(stage);
    stand(stage, shapes, group);
    const day = byHour(11), sky = new Sky(stage, group, day, { from: -12, to: 16, sun: [0.3, 0.4] });
    sound.ready("engine", "servo", "click", "lock", "stomp", "clunk", "pop", "grab", "power", "horn", "boing", "whoosh", "wood", "thud", "star", "splash", "tada", "lever", "puff", "spray", "dig");
    let closed = false, stars = had.n || 0;
    const later = (s) => film.wait(s).then(() => { if (closed) throw Object.assign(new Error("left"), { left: true }); }), quietly = (p) => p?.catch?.((e) => { if (!e?.left) throw e; });

    // ---------- what can be knocked about ----------
    const many = (shape, n, name) => { const m = new Many(shape, paint, n); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; m.userData.name = name; m.userData.deaf = true; group.add(m); return m; };
    const blocks = many(shapes.block, world.blocks.length, "Brick"), cars = many(shapes.car, world.cars.length, "Car"), trims = many(shapes.trim, world.cars.length, "Car");
    trims.castShadow = false; // Their shadow lies inside the shadow of the car.
    const balls = many(shapes.ball, world.balls.length, "Ball"), starry = many(shapes.star, world.stars.length, "Star");
    starry.castShadow = false;
    world.blocks.forEach((_, i) => blocks.setColorAt(i, TINTS[i % TINTS.length]));
    world.cars.forEach((_, i) => cars.setColorAt(i, TINTS[[0, 2, 1, 3, 5, 4][i]]));
    const rolls = world.balls.map(() => new Quaternion()), shine = world.stars.map((s) => new Spring(s.got ? 0 : 1, 2.2, 0.4));
    const place = (m, i, x, y, z, q, sx = 1, sy = 1, sz = 1) => m.setMatrixAt(i, M.compose(V.set(x, y, z), q, S.set(sx, sy, sz)));
    const draw = (dt, time) => {
      world.blocks.forEach((b, i) => place(blocks, i, b.x, b.y, b.z, Q.setFromEuler(E.set(b.rx, b.ry, b.rz, "YXZ"))));
      world.cars.forEach((c, i) => { const s = clamp(c.squash, 0.25, 1.3), wide = 1 + (1 - s) * 0.18; Q.setFromAxisAngle(UP, c.yaw); place(cars, i, c.x, 0, c.z, Q, wide, s, 1 + (1 - s) * 0.08); place(trims, i, c.x, 0, c.z, Q, wide, s, 1 + (1 - s) * 0.08); });
      world.balls.forEach((o, i) => { const v = Math.hypot(o.vx, o.vz); if (v > 0.05) rolls[i].premultiply(Q.setFromAxisAngle(AXIS.set(o.vz / v, 0, -o.vx / v), (v * dt) / BALL)); place(balls, i, o.x, o.y, o.z, rolls[i]); });
      world.stars.forEach((s, i) => { shine[i].to = s.got ? 0 : 1; const k = Math.max(0, shine[i].step(dt)); place(starry, i, s.x, s.y + Math.sin(time * 1.6 + i) * 0.22, s.z, Q.setFromAxisAngle(UP, time * 0.9 + i), k, k, k); });
      for (const m of [blocks, cars, trims, balls, starry]) m.instanceMatrix.needsUpdate = true;
    };

    // ---------- the garage door, the sails, the clouds ----------
    const mesh = (shape, name, to = group) => { const m = new Mesh(shape, paint); m.userData.name = name; to.add(m); return m; };
    const door = mesh(shapes.door, "Door"), lid = new Spring(1, 1.3, 0.7); door.position.set(0, HOUSE.high, DOOR_Z); door.userData.deaf = true;
    const sails = mesh(shapes.sails, "Windmill"); sails.position.fromArray(shapes.hub.at); sails.rotation.order = "YXZ"; sails.rotation.y = shapes.hub.turn; sails.scale.setScalar(shapes.hub.size);
    const clouds = [[-22, 18, -40, 1.7], [20, 16, -36, 1.4]].map(([x, y, z, k]) => { const m = mesh(shapes.cloud, "Cloud"); m.position.set(x, y, z); m.scale.setScalar(k); return m; });
    const mark = mesh(shapes.mark, ""); mark.visible = false; mark.userData.deaf = true;

    // ---------- the robots: he, and the friend ----------
    const ctx = { app, group, world, bits, later, quietly, ball: shapes.ball };
    const [ax, az, ayaw] = had.at || [0, 6, 0];
    let he = await actor(ctx, who, ax, az, ayaw, had.who === who && had.whole === 1), friend = null, busy = false, next = null, run = null, hop = null, still = 0, turn = 0, out = false;
    he.lead(events());
    if (had.friend && had.friend !== who && ids.includes(had.friend)) { const [x, z, yaw] = had.near || [6, 9, -2.4]; friend = await actor(ctx, had.friend, x, z, yaw); friend.state = "with"; }
    function events() {
      return {
        pull: (name, goal) => { if (name === "legs") bits.puff(V.copy(he.robot.group.position).setY(he.robot.group.position.y + 0.1), goal ? 9 : 5, { wide: 2.4 }); },
        whole: (on) => { if (on) { sound.play("power", { gain: 0.8 }); if (next) he.hands.go(0); /* He was pointed somewhere while he stood up: down again, and off. */ else quietly(he.body.act("cheer")); } else { he.body.squat.set(0); if (next) he.drive.go(next); next = null; } },
        tap: (g) => { if (he.robot.whole === 1 && !g.limb) trick(); else if (he.robot.whole === 1 && g.limb === "head") quietly(he.body.act("nod")); },
        stuck: () => { sound.play("horn", { gain: 0.4, rate: 1.2 }); he.body.squat.kick(1.4); },
      };
    }
    const save = () => keep.put("gus", "garage", { ...world.saved(), n: stars, who: he.id, at: [round(he.way.x), round(he.way.z), round(he.way.yaw)], whole: he.robot.whole > 0.5 ? 1 : 0, friend: friend && friend.state !== "going" ? friend.id : null, near: friend ? [round(friend.way.x), round(friend.way.z), round(friend.way.yaw)] : null });
    const round = (n) => Math.round(n * 100) / 100;

    // ---------- tricks ----------
    function trick() {
      const { body, tricks } = he, list = [...Object.keys(tricks), "wave", "muscles", "dance", "clap", "hop"];
      if (body.busy) { body.squat.kick(1.6); return void sound.play("clunk", { gain: 0.35, rate: 1.2 }); }
      const n = list[turn++ % list.length]; he.trick = true; he.robot.rest(false);
      quietly(tricks[n] ? tricks[n](body, { app, sound, film, stage, bits }) : body.act(n));
      // A heavy foot or a shout shakes what stands near.
      if (/stomp|dig|hole|roar|fire|punch/.test(n)) quietly(later(0.5).then(() => { const p = he.robot.group.position; world.hit(p.x + Math.sin(he.way.yaw) * 2.6, 1, p.z + Math.cos(he.way.yaw) * 2.6, 3, Math.sin(he.way.yaw) * 4, Math.cos(he.way.yaw) * 4, 6); }));
    }

    // ---------- where he goes ----------
    const near = (g) => { const d = Math.hypot(g.x, g.z), k = d > FIELD - 0.9 ? (FIELD - 0.9) / d : 1; return new Vector3(g.x * k, 0, g.z * k); };
    function go(at) {
      if (hop || he.air > 0.05) return;
      run = null;
      if (he.body.busy) he.body.stop();
      if (he.robot.whole > 0) { next = near(at); if (!he.hands.busy) { sound.play("horn", { gain: 0.4 }); he.hands.go(0); } return; }
      he.drive.go(near(at));
    }
    /** A ramp is taken in one run: to its foot, then straight up and off. */
    function ramp([x, z, yaw]) {
      const sin = Math.sin(yaw), cos = Math.cos(yaw), foot = new Vector3(x - sin * (RAMP.long / 2 + 3.4), 0, z - cos * (RAMP.long / 2 + 3.4));
      sound.play("horn", { gain: 0.5 }); go(foot); run = { x, z, yaw, sin, cos, foot, t: 0, going: false };
    }
    const ride = (dt) => {
      if (!run || he.robot.whole > 0) return;
      const w = he.way; run.t += dt;
      if (!run.going) {
        if (Math.hypot(w.x - run.foot.x, w.z - run.foot.z) > 2.2 && run.t < 4.5) return;
        run.going = true; run.from = [w.x, w.z, w.yaw]; run.t = 0; he.drive.stop(); sound.play("whoosh", { gain: 0.5 });
      }
      // Into line, then up.
      const u = ease.inOut(clamp(run.t / 0.7)), [x, z, yaw] = run.from, turnBy = Math.atan2(Math.sin(run.yaw - yaw), Math.cos(run.yaw - yaw));
      if (run.t < 0.7) { w.x = mix(x, run.foot.x, u); w.z = mix(z, run.foot.z, u); w.yaw = yaw + turnBy * u; w.v = 0; return; }
      w.yaw = run.yaw; w.v = Math.min(8, 3 + (run.t - 0.7) * 6); w.x += run.sin * w.v * dt; w.z += run.cos * w.v * dt; he.drive.last = null;
      if (he.flying) { he.drive.go(V.set(w.x + run.sin * 4, 0, w.z + run.cos * 4), true); run = null; }
      else if (run.t > 4) run = null;
    };
    /** Under a star and up to it. */
    function reach(i) {
      const s = world.stars[i]; if (s.got || hop || he.air > 0.05) return;
      sound.play("star", { gain: 0.6 }); go(new Vector3(s.x, 0, s.z)); hop = { i, t: 0 };
    }
    const spring = (dt) => {
      if (!hop) return;
      const s = world.stars[hop.i], p = he.robot.group.position; hop.t += dt;
      if (s.got || hop.t > 9) return void (hop = null);
      if (Math.hypot(p.x - s.x, p.z - s.z) > 2 && hop.t < 7) return;
      const k = clamp(dt * 7), w = he.way; w.x += (s.x - w.x) * k; w.z += (s.z - w.z) * k;
      if (Math.hypot(w.x - s.x, w.z - s.z) < 0.4 && !he.flying) { he.drive.stop(); w.v = 0; he.launch(he.robot.whole > 0.5 ? 9 : 14); hop = null; }
    };

    // ---------- the second robot ----------
    async function visit() {
      if (busy) return; busy = true; sound.play("lever", { gain: 0.6 }); sound.say("door");
      lid.to = 0.05; await later(0.8);
      if (friend) {
        const f = friend; f.state = "going"; f.playing = false; f.fold(); await later(0.7);
        for (let t = 0; t < 7 && Math.hypot(f.way.x - OUT[0], f.way.z - OUT[1]) > 2; t += 0.2) { f.to(...OUT); await later(0.2); }
        await f.slide(INSIDE, Math.PI, 1.4, later); f.close(); friend = null;
      }
      const id = after(had.last || he.id, he.id); had.last = id;
      const f = await actor(ctx, id, INSIDE[0], INSIDE[1], 0);
      if (closed) return void f.close();
      friend = f; f.state = "coming"; sound.play("horn", { gain: 0.6, rate: 1.2 });
      await f.slide(OUT, 0, 1.6, later); lid.to = 1; sound.say(f.name);
      f.state = "with"; busy = false; save();
    }
    /** The one he touched is the one he drives now. */
    function swap() {
      if (!friend || busy || friend.state !== "with" || hop || he.air > 0.05 || friend.air > 0.05) return;
      const old = he; run = next = null; old.unlead(); he = friend; friend = old; friend.state = "with"; friend.play = 0; he.lead(events()); keep.put("gus", "who", he.id);
      sound.say(he.name); sound.play("horn", { gain: 0.6 }); he.body.squat.kick(1.4); bits.spark(V.copy(he.robot.group.position).setY(3), 14, { fast: 4 }); save();
    }

    // ---------- his finger ----------
    const size = (at, r) => { const a = stage.spot(at), b = stage.spot(W.copy(at).addScaledVector(stage.camera.up, 1)); return Math.max(40, r * Math.hypot(a[0] - b[0], a[1] - b[1])); };
    const drops = [], add = (o) => drops.push(touch.add(o));
    // A finger on him is his, even where a car lies under him or the door or a star is behind him.
    const onHim = (p) => he.hands.under(p.x, p.y).length > 0, felt = () => { sound.play("clunk", { gain: 0.3, rate: 1.3 }); he.body.squat.kick(1.2); }, poke = () => (he.robot.whole === 1 ? trick() : he.hands.go(1));
    // drives: a pull that begins on it drives him. Whatever has not got it (a block, a ball, a part of him) moves under the finger instead.
    const behind = (o) => { let his = false; const t = { ...o, down: (p) => { his = onHim(p); t.drives = !his || he.robot.whole === 0; if (his) felt(); else o.down(p); }, tap: () => (his ? poke() : o.tap()) }; return add(t); };
    const carried = (o, name, height, tap) => {
      const at = new Vector3(); let moved = 0, hold = null;
      add({
        at: () => at.set(o.x, o.y, o.z), reach: () => size(at.set(o.x, o.y, o.z), height),
        down: () => { moved = 0; hold = null; sound.say(name); sound.play("grab", { gain: 0.3 }); if (o.tower !== undefined) world.wake(o); o.vy = 4; },
        move: (p) => { moved += Math.hypot(p.dx, p.dy); if (moved > 10) hold = p.across(at.set(o.x, o.y, o.z)); },
        up: (p, his) => { if (o.held) world.let(o); else if (his !== false && moved <= 10) tap(); hold = null; },
      });
      return () => { if (hold) world.carry(o, clamp(hold.x, -FIELD, FIELD), Math.min(8, hold.y), clamp(hold.z, -FIELD, FIELD), 0.06); };
    };
    const pushed = (o, k) => { const e = stage.camera.position, x = o.x - e.x, z = o.z - e.z, d = Math.hypot(x, z) || 1; return [(x / d) * k, (z / d) * k]; };
    const holds = [
      ...world.blocks.map((b) => carried(b, "brick", 1, () => { const [x, z] = pushed(b, 3); b.back = null; world.hit(b.x - x * 0.2, b.y - 0.2, b.z - z * 0.2, 0.9, x, z, 6); sound.play("wood"); })),
      ...world.balls.map((o) => carried(o, "ball", BALL, () => { const [x, z] = pushed(o, 9); o.vx += x; o.vz += z; o.vy = 8; sound.play("boing"); })),
    ];
    world.cars.forEach((c, i) => behind({ at: () => V.set(c.x, 1, c.z), reach: () => size(V.set(c.x, 1, c.z), 1.4), tap: () => { c.v -= 5; sound.say("car"); sound.play("horn", { gain: 0.6, rate: 0.85 + i * 0.09 }); }, down: () => { c.v -= 1.5; sound.play("knock", { gain: 0.5 }); } }));
    world.stars.forEach((s, i) => behind({ at: () => V.set(s.x, s.y, s.z), off: () => s.got, reach: () => size(V.set(s.x, s.y, s.z), 1.1), down: () => { shine[i].kick(4); sound.say("star"); }, tap: () => reach(i) }));
    behind({ at: () => V.set(0, 2.6, DOOR_Z), reach: () => size(V.set(0, 2.6, DOOR_Z), 2.8), down: () => { sound.play("clunk", { gain: 0.6 }); lid.kick(-0.5); }, tap: () => quietly(visit()) });
    add({ drives: true, at: () => (friend ? V.set(friend.way.x, friend.robot.whole > 0.5 ? 3 : 1.2, friend.way.z) : V.set(0, -50, 0)), off: () => !friend || friend.state !== "with", reach: () => size(V.set(friend.way.x, 2, friend.way.z), 2.2), first: true, down: () => { friend.body.squat.kick(1.5); sound.play("horn", { gain: 0.3, rate: 1.4 }); }, tap: () => swap() });
    // The truck himself: a tap unfolds him.
    const mid = new Vector3();
    add({ drives: true, first: true, at: () => mid.set(he.way.x, he.robot.group.position.y + 1.1, he.way.z), shape: () => he.robot.group, reach: () => size(mid, 2.2), off: () => he.robot.whole > 0, down: felt, tap: () => he.hands.go(1) });
    // A tap anywhere else: there, please.
    touch.rest = {
      move() {}, // A pull drives, it never turns the view.
      tap: (p) => {
        still = 0; const g = p.ground(0); if (!g || Math.hypot(g.x, g.z) > FIELD + 7) return;
        const r = RAMPS.find(([x, z]) => Math.hypot(g.x - x, g.z - z) < 2.8);
        if (r) ramp(r); else go(g);
        if (Math.hypot(g.x - POND[0], g.z - POND[1]) < POND[2]) sound.say("water"); else if (Math.hypot(g.x - SAND[0], g.z - SAND[1]) < SAND[2]) sound.say("sand");
      },
    };

    // ---------- driving: a finger anywhere ----------
    let hint = null, way = [0, -1];
    const pull = Pull.on(stage.canvas, {
      off: () => { const t = touch.held?.thing; return !!t && t !== touch.rest && !t.drives; },
      start: () => {
        still = 0; run = next = hop = null; hint?.done(); hint = null; if (he.body.busy) he.body.stop();
        if (he.robot.whole > 0 && !he.hands.busy) { sound.play("horn", { gain: 0.4 }); he.hands.go(0); }
      },
    });
    const steer = (dt) => {
      const f = pull.step(dt);
      // The camera looks down at the rug: up the screen counts for more than across it.
      if (f.held) { const [x, y] = f.dir, l = Math.hypot(x, y * 1.8); way = [x / l, (y * 1.8) / l]; still = 0; if (he.robot.whole > 0 && !he.hands.busy) he.hands.go(0); }
      if (he.robot.whole === 0 && !he.flying && (f.held || he.drive.way.hand)) he.drive.pull(way[0], way[1], f.held || f.go > 0.2 ? f.go : 0); // Let go, it rolls a little and stands.
    };
    // The hand shows the drive, from a spot where a pull drives.
    const SPOTS = [[0.4, 0.7], [0.22, 0.74], [0.62, 0.72], [0.28, 0.62], [0.72, 0.64]]; // Low, and with room for the hand under it.
    const show = (after) => {
      const [x, y] = SPOTS.find(([x, y]) => { const t = touch.find(stage.wide * x, stage.high * y); return !t || t.drives; }) || SPOTS[0];
      hint = app.guide.do({ say: "Let's drive!", key: "garage-drive", hand: true, after, wait: 8, at: () => [stage.wide * x, stage.high * y], to: () => [stage.wide * (x < 0.5 ? x + 0.3 : x - 0.3), stage.high * (y - 0.18)], off: () => !!he.drive?.going });
    };

    // ---------- what happens ----------
    const loud = {}, play = (name, gain, rate = 1) => { if (stage.time - (loud[name] ?? -9) < 0.09) return; loud[name] = stage.time; sound.play(name, { gain, rate }); };
    const signs = [];
    function counted(at) {
      stars++; const m = new Mesh(word(String(stars), { high: 1.7, paint: C.cream, thick: 0.2, round: 0.03 }).build([0, 0, 0], 0), paint); m.userData.deaf = true; m.position.set(...at); group.add(m); signs.push({ m, t: 0 });
      sound.play("star", { gain: 0.8, rate: 1 + ((stars - 1) % 10) * 0.06 }); sound.say(numbers(stars));
      bits.spark(V.set(...at), 16, { fast: 5, size: 0.12 });
      if (stars % 10 === 0) { sound.play("tada", { gain: 0.8 }); bits.paper(V.set(he.way.x, 7, he.way.z), 70); if (he.robot.whole === 1 && !he.body.busy) quietly(he.body.act("cheer")); }
      save();
    }
    const happen = ({ kind, at, hard }) => {
      if (kind === "knock") play("wood", clamp(0.3 + (hard || 1) * 0.06, 0.3, 0.8), 0.8 + Math.random() * 0.5);
      else if (kind === "thud") play("thud", clamp(hard / 30, 0.1, 0.5), 1.3);
      else if (kind === "bonk" || kind === "boing") play("boing", clamp((hard || 2) * 0.08, 0.15, 0.6), 1.1);
      else if (kind === "squash") { play("clank", 0.6, 0.8); play("boing", 0.4, 0.6); stage.jolt(0.3); bits.puff(V.set(at[0], 0.4, at[2]), 8, { wide: 2.4 }); }
      else if (kind === "pop") play("boing", 0.5, 1.3);
      else if (kind === "splash") { play("splash", 0.6); for (let i = 0; i < 8; i++) drop(at[0], 0.2, at[2], Math.cos(i) * 2.6, 4 + (i % 3), Math.sin(i) * 2.6); }
      else if (kind === "rebuild") play("whoosh", 0.5);
      else if (kind === "set") play("knock", 0.45, 0.9 + Math.random() * 0.3);
      else if (kind === "built") { play("tada", 0.35, 1.3); bits.spark(V.set(at[0], 5, at[2]), 12, { fast: 3.5 }); }
      else if (kind === "star") counted(at);
      else if (kind === "fresh") { play("sparkle", 0.7); for (const s of world.stars) bits.spark(V.set(s.x, s.y, s.z), 6, { fast: 3 }); }
    };
    const WATER = new Color("#7fd0f5");
    function drop(x, y, z, vx, vy, vz) { bits.add({ kind: "drop", p: new Vector3(x, y, z), v: new Vector3(vx, vy, vz), life: 2, pull: 14, big: 0.11, size: [1, 1.5, 1], c: WATER, floor: 0.1, splash: true }); }

    // ---------- the camera ----------
    const tall = () => stage.wide < stage.high, eye = { x: new Spring(ax, 0.9, 1), z: new Spring(az, 0.9, 1), up: new Spring(0, 1.1, 1) };
    const frame = (dt, now) => {
      const w = he.way, lift = he.robot.whole, air = Math.max(0, he.air);
      eye.x.to = clamp(w.x + Math.sin(w.yaw) * w.v * 0.3, -16, 16); eye.z.to = clamp(w.z + Math.cos(w.yaw) * w.v * 0.3, -12.5, 13); eye.up.to = clamp(lift * 0.8 + air * 0.16, 0, 1.6);
      if (now) { eye.x.set(eye.x.to); eye.z.set(eye.z.to); } else { eye.x.step(dt); eye.z.step(dt); eye.up.step(dt); }
      const k = eye.up.x;
      stage.look({ at: [eye.x.x, 2.4 + k * 1.4, eye.z.x - 1.5], w: tall() ? 12.5 : 21, h: (tall() ? 13 : 11) + k * 2.6, yaw: 0, pitch: tall() ? 0.56 : 0.46 }, now);
    };
    const lay = () => sky.place(tall() ? [0.3, 0.06] : [0.2, 0.1]);

    // ---------- each picture ----------
    let wet = false, watched = false, seen = stage.wide, rattle = 4;
    const bodies = () => [he, friend].filter(Boolean).map((a) => a.body_());
    const step = (dt, time) => {
      const moving = he.way.goal || Math.abs(he.way.v) > 0.3 || touch.held || he.air > 0.05 || run || hop;
      still = moving ? 0 : still + dt;
      // Idle, he looks up at whoever plays with him.
      const watch = still > 1.6 && he.robot.whole > 0.9 && !he.body.busy && !friend?.playing;
      if (watch !== watched) { watched = watch; he.body.look(watch ? () => stage.camera.position : null); }
      steer(dt); ride(dt); spring(dt);
      if (!hint && !app.guide.goal && still > 8 && !touch.held && stage.time - touch.last > 8) show(0);
      he.step(dt, time, { still, other: friend });
      friend?.step(dt, time, { leader: he, still });
      // The house is solid.
      for (const a of [he, friend]) { if (!a || a.state === "coming" || a.state === "going") continue; const w = a.way; if (Math.abs(w.x) < 6 && w.z < -15.6) { w.z = -15.6; if (w.v > 0) w.v = 0; } }
      // Into the pond.
      const p = he.robot.group.position, in_ = he.air < 0.3 && Math.hypot(p.x - POND[0], p.z - POND[1]) < POND[2];
      if (in_ !== wet) { wet = in_; if (in_) happen({ kind: "splash", at: [p.x, 0, p.z] }); }
      if (in_ && Math.abs(he.way.v) > 1) { he.way.v *= Math.exp(-dt * 0.5); for (const s of [-1, 1]) if (Math.random() < dt * 9) drop(p.x + Math.cos(he.way.yaw) * s, 0.3, p.z - Math.sin(he.way.yaw) * s, Math.cos(he.way.yaw) * s * 2, 3.4, -Math.sin(he.way.yaw) * s * 2); }
      for (const h of holds) h();
      for (const e of world.step(dt, bodies())) happen(e);
      draw(dt, time);
      for (let i = signs.length - 1; i >= 0; i--) { const s = signs[i]; s.t += dt; s.m.position.y += dt * 1.1; s.m.scale.setScalar(ease.back(clamp(s.t * 3.4)) * clamp((1.7 - s.t) * 3)); if (s.t > 1.7) { s.m.removeFromParent(); s.m.geometry.dispose(); signs.splice(i, 1); } }
      // While he is alone, the garage door rattles now and then: somebody is in there.
      if (!friend && !busy && still > 5 && (rattle += dt) > 7) { rattle = 0; lid.kick(-0.7); sound.play("clunk", { gain: 0.2 }); }
      door.scale.y = Math.max(0.04, lid.step(dt));
      sails.rotation.z -= dt * 0.55;
      for (const [i, c] of clouds.entries()) { c.position.x += dt * (0.25 + i * 0.09); if (c.position.x > 44) c.position.x = -44; }
      mark.visible = !!friend; if (friend) { mark.position.set(p.x, rampAt(p.x, p.z) + 0.12, p.z); mark.scale.setScalar(1 + 0.04 * Math.sin(time * 4)); }
      if (stage.wide !== seen) { seen = stage.wide; frame(0, true); lay(); } else frame(dt);
    };

    draw(0, 0); frame(0, true);
    stage.show({ group, step, light: { ...day.light, shade: 19 }, round: { at: [0, -2], flat: 23, r: 50 }, sky });
    frame(0, true); lay();
    show(1.2);

    return {
      world, get he() { return he; }, get friend() { return friend; }, get stars() { return stars; }, go, ramp, reach, visit, swap, trick,
      get robot() { return he.robot; },
      get drive() { return he.drive; },
      close() {
        closed = true; save(); if (stage.canvas.removeEventListener) pull.close();
        for (const d of drops) d?.();
        stage.steps.delete(step); he.close(); friend?.close(); bits.close(); sky.close?.();
        for (const s of signs) { s.m.removeFromParent(); s.m.geometry.dispose(); }
        for (const m of [blocks, cars, trims, balls, starry]) { m.removeFromParent(); m.dispose?.(); }
      },
    };
  },
};
