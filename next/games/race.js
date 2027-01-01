/* The race. His robot, folded to what it drives as, on a road through five countries. It rolls by itself, faster while a finger lies on the picture; a drag that begins anywhere steers it (engine/pull.js), as in the truck race (run.js).
   Golden nuts lie there in tens. At a wall the board asks and three towers answer: the one he has put the truck in front of, and left it there for a moment, is his answer. A stroke up says so at once; a tap on a tower, or on the road before it, drives there. At the finish it stands up as a robot and the nuts are counted.
   Rules: race-rules.js. The countries: race-world.js. Walls and finish: race-walls.js. Shapes: race-things.js.
   New spoken lines: "Ready, set, go!" · "How many?" · "Which is more?" */
import { Box3, Group, Matrix4, Mesh, Quaternion, Vector3 } from "../engine/three.js";
import { Spring, clamp, ease, mix } from "../engine/move.js";
import { C } from "../engine/colors.js";
import { numbers } from "../engine/words.js";
import { Robot } from "../engine/robot.js";
import { Body } from "../engine/body.js";
import { Bits } from "../engine/bits.js";
import { Goal, chest } from "../engine/goal.js";
import { Task, idle } from "../engine/task.js";
import "../engine/pull.js";
import { Many } from "../engine/many.js";
import { robot as fetched } from "../robots/all.js";
import { extras } from "../robots/extras.js";
import { COUNTRIES, FINISH, GROUP, LANE, LONG, STAND, WALLS, bend, country, finish, fresh, nuts, run } from "./race-rules.js";
import { Land, ahead as aheadLand } from "./race-world.js";
import { Finish, Wall } from "./race-walls.js";
import { BOARD, flag, gantry, nut, trophy } from "./race-things.js";

const HELD = 6.6, ROLLS = 3.6, FLIES = 7.5, PUSH = 40, REST = 1.1, MOVED = 20, FRONT = 0.8, WIDE = 1.1 * LANE, FLAT = -Math.PI / 2;
const END = FINISH - 4, TOP = 4.6 /* up the ramp */, DOWN = 12 /* he lands: both from the wall */;
const V = new Vector3(), W = new Vector3(), Q = new Quaternion(), E = new Quaternion(), S = new Vector3(), M = new Matrix4(), X = new Vector3(1, 0, 0), UP = new Vector3(0, 1, 0);
const LINES = { count: "How many?", join: "How many?", less: "How many?", tens: "How many?", big: "How many?", more: "Which is more?" };

export default {
  id: "race", skills: ["count"], place: "space",
  ahead: ({ who } = {}, { keep }) => Promise.all([fetched(keep, who), aheadLand(COUNTRIES[country(keep.own("gus").race)])]),
  async open(app, how = {}) {
    const { stage, touch, sound, keep, film } = app, paint = stage.paint.solid;
    const file = await fetched(keep, how.who), spec = Object.assign(file.default, { wear: file.wear });
    const own = () => keep.own("gus");
    let had = fresh(own().race), saved = own()["race-q"];
    // What he left at a wall is what he comes back to, its five questions as they were dealt, also when his level has moved since: the new one begins with the next run.
    let at = saved ? saved.at : country(had);
    const root = new Group(), land = new Land(stage, root), roll = land.roll;
    await land.show(COUNTRIES[at]);

    // ---------- his truck ----------
    const hero = new Group(), tilt = new Group(), robot = new Robot(spec, stage.paint), body = new Body(robot, film), x = extras(app, robot);
    const size = clamp(0.8 / spec.size[0], 0.36, 0.55), MID = 1.1, flies = spec.id === "zap";
    hero.scale.setScalar(size); tilt.position.y = MID; robot.group.position.y = -MID; tilt.add(robot.group); hero.add(tilt); root.add(hero);
    const feet = robot.feet, soles = feet.filter((f) => !f.node.startsWith("wheel"));
    const wheels = Object.keys(spec.nodes).filter((n) => spec.nodes[n].wheel && robot.nodes[n]);
    // He puts himself on the ground by his own measure, whatever he stands in.
    const shape = () => { const up = robot.group.parent; robot.group.parent = null; robot.shape(); robot.group.parent = up; };
    const stars = () => keep.stars("gus");
    x.wear(); chest(robot, Math.min(3, stars()), paint); shape();
    hero.updateMatrixWorld(true);
    const bounds = new Box3().setFromObject(hero), bed = { y: bounds.max.y * 0.82, z: -(bounds.max.z / size) * 0.5 };
    const cup = new Mesh(trophy().build(), paint); cup.position.set(0, bounds.max.y / size * 0.9, bed.z - 0.4); cup.scale.setScalar(1.3); tilt.add(cup); cup.position.y -= MID; cup.visible = had.round > 0;


    // ---------- the road ----------
    const bits = new Bits(stage), walls = [new Wall(stage, roll), new Wall(stage, roll)], end = new Finish(stage, roll);
    end.group.position.z = -FINISH;
    const nutShape = nut(), road = new Many(nutShape, paint, (WALLS + 1) * GROUP), bag = new Many(nutShape, paint, 128);
    road.userData.name = "Nut"; road.frustumCulled = bag.frustumCulled = false; bag.userData.deaf = true; road.castShadow = true; bag.count = 0;
    roll.add(road); root.add(bag);
    const start = new Group(); start.position.z = -5; roll.add(start);
    { const m = new Mesh(gantry().build(), paint); m.castShadow = true; start.add(m); }
    const flags = COUNTRIES.map((_, i) => { const m = new Mesh(flag(i).build(), paint); m.position.set((i - 2) * 1.6, 3.95, 0); m.userData.name = "Flag"; start.add(m); return { mesh: m, wave: new Spring(0, 2, 0.25) }; });
    const hangFlags = () => flags.forEach((f, i) => { const y = i === at ? 4.2 : 3.95, k = i === at ? 1.12 : 1, rod = 4.82 + 0.18 * (f.mesh.position.x / 4.25) ** 2; f.mesh.geometry.dispose(); f.mesh.geometry = flag(i, had.flags[i] ? spec.coat[0] : null, (rod - y) / k).build(); f.mesh.position.y = y; f.mesh.scale.setScalar(k); });

    // ---------- the star he works for ----------
    const hud = new Group(); stage.camera.add(hud);
    let goal = null;
    const corner = () => { const h = 10 * Math.tan((stage.camera.fov * Math.PI) / 360), wide = h * stage.camera.aspect; return [wide - 0.55, h - 0.8, -10]; };
    const hang = () => { goal = new Goal(app, { up: hud, at: corner(), size: 0.5, rod: 3, bits, of: ["gus", "race"] }); goal.group.traverse((o) => (o.userData.name = "Star")); };
    hang();

    // ---------- where he is ----------
    let state = "start", s = 0, v = 0, k = 1, qs = [], lay = [], good = 0, mine = 0, got = 0, busy = false, demo = false, over = false, low = null, grabbed = false, since = 0, task = null, seen = "", hum = null, height = 0, yaw = Math.PI, unfolded = 0, counting = null, turnOf = 0, jumps = 0, waited = 0, high = 0, went = 0, rest = 0, pushes = false, told = null;
    const lane = new Pull.Lane({ lanes: [-LANE, 0, LANE] }), hop = new Spring(0, 2.2, 0.3), bagged = [], stopped = (e) => { if (!e?.left && e !== GONE) throw e; }, GONE = {};
    const wait = async (t) => { const me = turnOf; await film.wait(t); if (over || me !== turnOf) throw GONE; };
    const play = async (t, f, c) => { const me = turnOf; await film.play(t, (k) => me === turnOf && !over && f(k), c); if (over || me !== turnOf) throw GONE; };
    const kept = () => own().nuts || 0;
    const stopAt = () => (k > WALLS ? END : k * LONG - STAND);
    const wall = (n = k) => walls[n % 2];
    const place = (n) => { const w = wall(n); if (n > WALLS) return; w.n = n; w.group.position.z = -n * LONG; w.set(qs[n - 1], land.shapes.row, n % 4, land.shapes.friend, land.friend); };
    const layNut = (i, taken) => { const n = lay[i]; M.compose(V.set(bend(n.s) + n.x, 0.28, -n.s), Q.identity(), S.setScalar(taken ? 0 : 0.8)); road.setMatrixAt(i, M); road.instanceMatrix.needsUpdate = true; };

    /** A new run through the country `at`: its five walls, its nuts, the flags. */
    function deal(from) {
      turnOf++;
      qs = from?.qs || run(keep.rules("count"), { round: had.round, due: keep.due("count") });
      lay = nuts(); k = from?.k || 1; s = from ? stopAt() - 7 : 0; good = from?.good || 0; mine = from?.mine || 0; got = from?.got || 0;
      robot.rest(false); v = 0; state = "start"; busy = demo = false; task = null; counting = null; unfolded = 0; yaw = Math.PI; height = 0; jumps = 0; Object.assign(lane, { x: 0, aim: 0, v: 0, bound: null }); waited = 0;
      for (const p of spec.pulls) robot.t[p] = 0; body.stop(); for (const o of Object.values(robot.nodes)) o.pose.identity(); robot.feet = feet; robot.air = 0;
      bagged.length = 0; bag.count = 0; shape(); robot.rest(true);
      lay.forEach((n, i) => { n.taken = n.s < s; layNut(i, n.taken); });
      for (const w of walls) w.n = 0; place(k); place(k + 1);
      hangFlags(); end.number(kept()); cup.visible = had.round > 0;
      seen = "";
    }

    // ---------- the camera ----------
    let closing = false;
    function look(now) {
      const f = closing ? stage.fit([[-4.5, 0, -4.6, 4.5, 7.1, -3.6], [-2.2, 0, -0.5, 2.2, 3.8, 1.5]], { pitch: 0.2 }) : stage.fit([[-4.4, 0, -STAND - 0.4, 4.4, 6.45, -STAND + 0.2], [-3.5, 0, -0.5, 3.5, 1.2, 2.6]], { pitch: 0.34 });
      stage.look(f, now); land.sky.place(stage.wide < stage.high ? [0.32, 0.05] : [0.22, 0.1]);
    }

    // ---------- the question ----------
    let telling = 0;
    /** The ring goes over the board, spot by spot, and the numbers are said. */
    async function tellOver(pace = 0.55) {
      const me = ++telling, w = wall();
      for (let i = 0; i < w.spots.length && me === telling; i++) {
        const p = w.point(i), n = p[2];
        if (n !== null) { sound.play("tap", { rate: 1 + i * 0.03, gain: 0.6 }); if (w.spots.length <= 10 || i === w.spots.length - 1) sound.say(numbers(n)); }
        await wait(pace);
      }
      if (me === telling) w.pointer.visible = false;
    }
    function ask() {
      const q = qs[k - 1], w = wall(); w.bump.kick(2);
      if (q.form === "row") tellOver(0.7).catch(stopped); else sound.say(LINES[q.form] || numbers(q.n));
    }
    function arrive() {
      v = 0; if (k > WALLS) return void ending().catch(stopped);
      state = "wall"; const q = qs[k - 1];
      low = null; afresh(); task = demo ? null : new Task(app, { game: "race", skill: "count", item: q.item });
      if (!demo) keep.put("gus", "race-q", { at, k, qs, good, mine, got });
      sound.play("brake", { gain: 0.45 }); ask(); help();
    }
    const afresh = () => { went = rest = 0; pushes = false; };
    /** The hand pulls below the truck, so that it covers nothing, as far to the side as the right tower is away; where the truck stands before it already, up: go! The very first time the truck goes along and through; later the hand comes when he is quiet or has missed twice. */
    function help() {
      const l = qs[k - 1].right, from = lane.x, side = (x) => stage.spot(W.set(x, 0.6, 0))[0], low = () => Math.min(app.guide.low - 2, stage.spot(W.set(0, 0, 2.6))[1] + 24), there = () => !demo && lane.k === l; let led = 0;
      told?.done(); told = app.guide.do({ key: demo ? "race-watch" : "race-wall", say: () => { if (!demo) ask(); }, due: demo, show: demo, hand: demo, wait: 7, hop: () => demo || wall().hop(l), off: () => state !== "wall" || busy,
        at: () => [side(demo ? from : lane.x), low()], to: () => (there() ? [side(lane.x), low() - 120] : [side((l - 1) * LANE), low()]),
        moves: (t) => { if (!demo) return void (t && task?.give()); if (t <= led) return; led = t; lane.bound = null; lane.aim = mix(from, (l - 1) * LANE, t); if (t > 0.99) wait(0.3).then(() => demo && push(l)).catch(stopped); } });
    }
    async function push(l) {
      if (state !== "wall" || busy) return;
      state = "push"; telling++; lane.to(l); const q = qs[k - 1], from = s, w = wall();
      task?.pick(); sound.play("wheee", { gain: 0.5 }); w.pointer.visible = w.shown.visible = false;
      await play(0.5, (t) => (s = mix(from, k * LONG - 1.6, ease.in(t))), (t) => t);
      if (l === q.right) return right(l, w);
      // Soft: it gives, throws him gently back, and shows what it is; then the board once more what he needs.
      busy = true; const n = task ? task.miss() : 1;
      w.wobble(l); sound.play("boing"); stage.jolt(0.4); w.show(l); hop.kick(5);
      afresh(); const hit = s; await play(0.8, (t) => { s = mix(hit, stopAt(), ease.out(t)); height = Math.sin(t * Math.PI) * 0.7; }, (t) => t); height = 0;
      state = "wall"; await wait(0.5);
      if (n >= 2) { // The right one is shown; he still does it.
        task?.give();
        for (let i = 0; i < 3; i++) { w.hop(q.right); bits.spark(W.set(roll.position.x + (q.right - 1) * LANE, 2.8, s - k * LONG + 0.8), 12); sound.play("ding", { rate: 1 + i * 0.12 }); await wait(0.45); }
        sound.say(numbers(q.n));
      } else if (w.spots.length) await tellOver(); else { w.bump.kick(3); sound.say(numbers(q.n)); await wait(1.6); }
      busy = false; if (n >= 2) told?.wrong();
    }
    function right(l, w) {
      const q = qs[k - 1], third = task?.hit();
      if (task) { mine++; if (third) good++; }
      w.burst(l); stage.jolt(1); sound.play("thud"); sound.play("pop", { rate: 1.2 }); sound.say(numbers(q.n));
      const from = W.set(roll.position.x + (l - 1) * LANE, 1.4, s - k * LONG);
      bits.spark(from, 22, { size: 0.09 }); bits.paper(from, 18);
      for (let i = 0; i < GROUP; i++) collect(V.set(from.x + Math.sin(i * 2.4) * 1.4, 2.4 + (i % 4) * 0.5, from.z - 0.5), -0.18 - i * 0.07);
      const mouth = land.mouth(); if (mouth) { land.breath = 1; for (let i = 0; i < 3; i++) film.wait(i * 0.18).then(() => !over && bits.spark(land.mouth(W) || mouth, 14, { color: C.orange.c, fast: 4.5, size: 0.11 })); }
      state = "jump"; jumps++;
    }

    // ---------- the nuts ----------
    function collect(from, age = 0) {
      if (got >= 128) return;
      bagged.push({ i: got++, from: from.clone(), age }); bag.count = bagged.length;
      keep.put("gus", "nuts", kept() + 1);
      if (age >= 0) sound.play("ding", { gain: 0.45, rate: 1 + ((got - 1) % GROUP) * 0.055 });
    }
    const onBed = (i, out) => { const c = Math.floor(i / GROUP); hero.updateMatrixWorld(); return hero.localToWorld(out.set(((c % 3) - 1) * 0.66, bed.y / size + Math.floor(c / 6) * 1.1 + (i % GROUP) * 0.11, bed.z - (Math.floor(c / 3) % 2) * 0.66)); };
    function bags(dt) {
      bagged.forEach((b, j) => {
        b.age += dt; const t = clamp(b.age / 0.45), to = counting?.[b.i] || onBed(b.i, V);
        if (counting?.[b.i]) b.at ||= onBed(b.i, new Vector3()); // Counted: from the bed up into the row.
        const up = counting?.[b.i] ? clamp((counting.t[b.i] += dt) / 0.45) : 0;
        if (counting?.[b.i]) S.lerpVectors(b.at, to, ease.inOut(up)); else S.lerpVectors(b.from, to, ease.inOut(t)).y += Math.sin(t * Math.PI) * 1.2;
        M.compose(S, Q.setFromAxisAngle(X, counting?.[b.i] ? 0 : FLAT * t), V.setScalar(b.age < 0 ? 0 : 0.5)); bag.setMatrixAt(j, M);
      });
      bag.instanceMatrix.needsUpdate = true;
    }

    // ---------- the finish ----------
    async function ending() {
      state = "finish"; busy = true; lane.to(1); delete own()["race-q"]; keep.save?.();
      sound.play("brake"); sound.play("tada", { gain: 0.6 });
      closing = true; look(false); end.glad = 1;
      const next = finish(had, at); aheadLand(COUNTRIES[country(next.had)]);
      await play(0.9, (t) => (yaw = Math.PI * (1 - ease.inOut(t))), (t) => t);
      sound.play("clank"); robot.rest(false); robot.feet = soles;
      await play(1.3, (t) => { unfolded = t; for (const [i, p] of spec.pulls.entries()) robot.t[p] = clamp(t * 1.5 - i * 0.16); }, (t) => t);
      sound.play("lock"); body.act("cheer").catch?.(stopped); bits.paper(W.set(0, 5, -1), 40); end.glad = 1;
      // The nuts, ten by ten.
      const tens = Math.floor(got / GROUP), columns = Math.ceil(got / GROUP), all = got;
      counting = { t: {} };
      const step = Math.min(0.62, 7 / Math.max(1, columns));
      for (let c = 0; c < columns; c++) {
        for (let i = c * GROUP; i < Math.min(all, (c + 1) * GROUP); i++) { counting[i] = new Vector3((c - (columns - 1) / 2) * step, 3.2 + (i % GROUP) * 0.17, 0.6); counting.t[i] = 0; }
        sound.play("ding", { rate: 1 + c * 0.06 });
        if (c < tens) { sound.say(numbers((c + 1) * GROUP)); await wait(0.75); }
      }
      await wait(0.4); if (all % GROUP && all > GROUP) { sound.say(numbers(all)); await wait(1.2); } else if (all < GROUP) { sound.say(numbers(all)); await wait(1); }
      end.number(kept()); sound.play("pop"); bits.spark(W.set(0, 6, s - FINISH + 0.5), 20); await wait(0.5); if (kept() !== all) { sound.say(numbers(kept())); await wait(1.2); }
      // A third of a star: more walls done by himself than not.
      if (mine && good * 2 >= mine) {
        goal.won(); await goal.add(W.set(0, 2.2, 0.5)); if (over) return;
        if (goal.n >= 3) {
          keep.star("gus", "race"); sound.say("A star!");
          await goal.give(() => robot.nodes.body.getWorldPosition(new Vector3())); if (over) return;
          chest(robot, Math.min(3, stars()), paint); goal.close(); hang();
        }
      }
      had = next.had; keep.put("gus", "race", had); hangFlags();
      if (next.trophy) { cup.visible = true; sound.play("star"); bits.paper(W.set(0, 4, 0), 40); }
      await wait(0.8);
      state = "done"; busy = false; waited = 0;
    }
    async function onward(to) {
      if (state === "between") return; busy = false;
      state = "between"; turnOf++; const me = turnOf;
      await stage.iris.shut(); if (over) return;
      at = to; if (land.name !== COUNTRIES[at]) await land.show(COUNTRIES[at]); if (over) return;
      closing = false; deal(); turnOf = me; pose(0); look(true); await stage.iris.open();
      if (!over) ready();
    }
    function go() { if (state !== "start") return; state = "drive"; sound.play("engine", { gain: 0.3 }); }

    // ---------- his finger ----------
    const nearest = (x) => clamp(Math.round(x / LANE), -1, 1), steers = () => !demo && (state === "start" || state === "drive" || state === "wall" || state === "jump");
    /** So many points of the screen are one unit of the road, where the truck is: it goes as far as his finger does. */
    const per = () => Math.max(20, (stage.spot(V.set(LANE, 0.6, 0))[0] - stage.spot(W.set(-LANE, 0.6, 0))[0]) / (2 * LANE));
    const pull = Pull.on(stage.canvas, { off: () => state === "finish" || state === "done" || state === "between" });
    /** At a wall: the tower he has put the truck in front of is his answer, once it has stood there for a moment; after a stroke up at once. */
    function chosen(dt, moved) {
      went += moved; rest = moved > 0.15 ? 0 : rest + dt; if (busy || demo || (!pushes && went < MOVED)) return;
      if (rest >= (pushes ? 0.1 : REST) && Math.abs(lane.x - lane.lanes[lane.k]) < FRONT) push(lane.k).catch(stopped);
    }
    const onTruck = (p) => { const [x, y] = stage.spot(V.set(hero.position.x, 0.9, 0)), [, top] = stage.spot(W.set(hero.position.x, 2.4, 0)); return Math.abs(p.x - x) < 70 && p.y > Math.min(top, y - 70) && p.y < y + 60; };
    /** At the finish a touch folds him up to a truck again, and the next one stands him up. */
    async function change() {
      busy = true; waited = 0; robot.rest(false); body.stop(); for (const o of Object.values(robot.nodes)) o.pose.identity();
      const up = unfolded < 0.5; sound.play("clank"); if (!up) robot.air = 0; robot.feet = up ? soles : feet;
      await play(0.8, (t) => { const u = up ? t : 1 - t; unfolded = u; for (const [i, p] of spec.pulls.entries()) robot.t[p] = clamp(u * 1.5 - i * 0.16); }, (t) => t);
      sound.play("lock"); if (up) body.act("cheer").catch?.(stopped); else robot.rest(true);
      busy = false;
    }
    // On the screen: where tower l stands, and which one is nearest to his finger.
    const towerAt = (l, y) => stage.spot(W.set(roll.position.x + (l - 1) * LANE, y, s - wall().n * LONG + 0.7));
    const towerBy = (px) => [0, 1, 2].reduce((a, b) => (Math.abs(towerAt(b, 1.2)[0] - px) < Math.abs(towerAt(a, 1.2)[0] - px) ? b : a));
    /** A tap on a tower, or on the road before it, is the same as the drag there. */
    const go_to = (l) => { if (state !== "wall" || demo) return; if (busy) return void sound.play("knock", { gain: 0.4 }); lane.to(l); afresh(); went = MOVED; wall().hop(l); sound.play("knock"); };
    const finger = {
      down(p) {
        low = [p.x, p.y]; grabbed = onTruck(p); since = stage.time; if (demo) { demo = false; if (state === "wall" && !task) { task = new Task(app, { game: "race", skill: "count", item: qs[k - 1].item }); help(); } }
        if (state === "start") go(); else if (state === "done" && !onTruck(p)) onward(country(had)).catch(stopped);
      },
      move(p) { if (!low || p.y >= low[1]) low = [p.x, p.y]; if (state === "finish" || state === "done") stage.sway.drag(p.dx, p.dy, stage); },
      /** A stroke up, more up than sideways: that is his answer at once. Pulled from the truck right into a tower, it is that tower. */
      up(p, lifted) {
        if (!lifted || state !== "wall" || busy || !low || low[1] - p.y < PUSH || low[1] - p.y < Math.abs(p.x - low[0])) return;
        if (grabbed && p.y < towerAt(1, 0.1)[1]) lane.to(towerBy(p.x)); pushes = true;
      },
      tap(p) {
        if (!onTruck(p)) { if (state !== "wall" || p.y < towerAt(1, 0.1)[1] || stage.time - since > 0.6 /* A thumb that lay there. */) return false; go_to(towerBy(p.x)); return true; }
        if (state === "done") { if (!busy) change().catch(stopped); return true; }
        sound.play("horn", { gain: 0.6 }); hop.kick(6); bits.puff(W.set(hero.position.x, 0.2, 1.4), 7, { size: 0.3 }); return true;
      },
    };
    const things = [];
    const thing = (at, box, off, more) => things.push(touch.add({ at, box, off, down: finger.down, move: finger.move, up: finger.up, ...more }));
    const spot = new Vector3(), inRoad = (x, y, z) => spot.set(x, y, z).add(roll.position);
    for (const i of [0, 1, 2]) thing(() => inRoad((i - 1) * LANE, 1.2, -wall().n * LONG + 0.7), () => { const a = stage.spot(inRoad(-LANE / 2, 1.2, -wall().n * LONG + 0.7))[0], b = stage.spot(inRoad(LANE / 2, 1.2, -wall().n * LONG + 0.7))[0]; return [(b - a) / 2, (b - a) * 0.6]; }, () => state !== "wall", { tap: () => go_to(i) });
    thing(() => inRoad(0, BOARD.y, -wall().n * LONG), () => { const a = stage.spot(inRoad(-3.5, BOARD.y, -wall().n * LONG)), b = stage.spot(inRoad(3.5, BOARD.y, -wall().n * LONG)); return [(b[0] - a[0]) / 2, (b[0] - a[0]) * 0.2]; }, () => state !== "wall", { tap: () => { if (!busy) ask(); } });
    flags.forEach((f, i) => things.push(touch.add({ at: () => inRoad((i - 2) * 1.6, f.mesh.position.y, -5), box: () => [34, 44], off: () => state !== "start" || s > 0, tap: () => {
      f.wave.kick(8); sound.play("flap"); if (i !== at && had.flags[i]) onward(i).catch(stopped);
    } })));
    touch.rest = finger;
    const quiet = idle(app, (n) => {
      if (state === "start") { if (n > 1) go(); } else if (state === "done") onward(country(had)).catch(stopped);
    }, { after: 8, off: () => busy || demo || (state !== "start" && state !== "done") });
    /** Before the start: a voice, and the hand that taps the truck. Whatever he touches then, it goes. */
    const ready = () => { told?.done(); told = app.guide.do({ say: "Ready, set, go!", at: () => W.set(0, 0.7, 0).clone(), off: () => state !== "start" || s > 0 }); };

    // ---------- every picture ----------
    let across = 0; // Where he is across the road: never off it.
    function pose(dt, time = 0, f = null) {
      const x0 = across; if (f) lane.per = per(); lane.step(dt, f); across = clamp(lane.x, -WIDE, WIDE);
      const side = dt ? (across - x0) / dt : 0, y = hop.step(dt);
      hero.position.set(across, height + (flies ? (1 - unfolded) * (0.45 + Math.sin(time * 3.1) * 0.07) : 0) + Math.abs(y) * 0.25, 0);
      hero.rotation.set(0, yaw + clamp(side * 0.05, -0.3, 0.3), 0);
      tilt.rotation.z = clamp(side * 0.028, -0.17, 0.17);
      if (unfolded === 0) { if (v > 0.1 || state === "jump") for (const n of wheels) robot.nodes[n].spin += (Math.max(v, 3) * dt) / (0.42 * size * 2); for (const n of wheels) if (spec.nodes[n].steer) robot.nodes[n].pose.setFromAxisAngle(UP, clamp(-side * 0.09, -0.45, 0.45)); }
      else body.step(dt, time);
      shape();
    }
    let dust = 0;
    function step(dt, time) {
      if (stage.wide + " " + stage.high !== seen) { const first = !seen; seen = stage.wide + " " + stage.high; look(true); if (!first) goal.group.position.x = corner()[0]; }
      if (state === "drive") {
        const fast = touch.held || demo ? HELD : ROLLS;
        v += (Math.min(fast + Math.min(had.round, 4) * 0.4, (stopAt() - s) * 1.7 + 0.5) - v) * Math.min(1, dt * 3); s += v * dt;
        if (demo) { const n = lay.find((n) => !n.taken && n.s > s + 1); if (stopAt() - s < 7) lane.to(qs[k - 1].right === 1 ? 0 : 1); else if (n && n.s < stopAt()) lane.to(nearest(n.x) + 1); } // Beside the right one, so that there is something to show.
        if (s >= stopAt() - 0.02) { s = stopAt(); arrive(); }
      }
      tilt.rotation.x = 0;
      if (state === "jump") {
        v = FLIES; s += v * dt; const d = s - k * LONG;
        if (d < 2) height = 0; else if (d < TOP) { const u = (d - 2) / (TOP - 2); height = 0.95 * (u * u + u) / 2; tilt.rotation.x = -0.22; } // The holder faces away: nose up.
        else { const u = clamp((d - TOP) / (DOWN - TOP)); height = 0.95 * (1 - u) + 2.5 * 4 * u * (1 - u); tilt.rotation.x = -mix(0.28, -0.22, u); if (jumps % 2 === 0) high = ease.inOut(u) * Math.PI * 2; }
        if (d >= DOWN) {
          height = 0; high = 0; sound.play("thud"); stage.jolt(0.6); hop.kick(4); bits.puff(W.set(hero.position.x, 0.15, 0.6), 10, { size: 0.36, wide: 2 });
          k++; state = "drive"; if (demo) { demo = false; sound.say("Now you!"); }
        }
      }
      if (state === "done" || state === "finish") waited += dt;
      const f = pull.step(dt); pose(dt, time, steers() ? f : null); tilt.rotation.z += high; if (state === "wall") chosen(dt, Math.abs(f.dx));
      // Nuts under him.
      if (state === "drive") lay.forEach((n, i) => { const d = n.s - s; if (!n.taken && d < 1.5 && d > -1 && Math.abs(bend(n.s) + n.x - bend(s) - across) < 1.05) { n.taken = true; layNut(i, true); collect(V.set(across + n.x * 0.1, 0.6, -d)); } });
      for (const w of walls) {
        if (!w.n) continue; const d = w.n * LONG - s;
        if (d < -14 && w.n + 2 <= WALLS) place(w.n + 2);
        w.group.visible = d < 40 && d > -14; w.step(dt, w.n * LONG - s);
        // At the start line the flags have the sky: the first board comes up out of the ground when he sets off.
        w.up = clamp((w.up ?? 1) + (state === "start" && s === 0 ? -9 : dt * 1.2)); w.board.position.y -= (1 - ease.inOut(w.up)) * (BOARD.y + BOARD.high);
      }
      start.visible = s < 14; flags.forEach((f, i) => (f.mesh.rotation.x = f.wave.step(dt) * 0.4 + Math.sin(time * 1.8 + i) * 0.09));
      end.group.visible = FINISH - s < 42; end.step(dt);
      land.step(s, time, dt); bags(dt);
      if (state === "drive" && v > 1 && (dust -= dt) < 0) { dust = 0.14; bits.puff(W.set(across + (Math.random() - 0.5) * 1.2, 0.12, 1.7), 2, { size: 0.2, color: COUNTRIES[at] === "snow" ? C.white.c : C.sand.c }); }
      const run_ = state === "drive" || state === "jump" || state === "push";
      if (run_ && !hum) hum = sound.loop("engine", { gain: 0 }); if (!run_ && hum) { hum.stop(); hum = null; }
      hum?.set({ gain: 0.12 + v * 0.02, rate: 0.8 + v * 0.07 });
      hud.visible = state !== "between";
    }

    sound.ready("ding", "thud", "pop", "boing", "brake", "horn", "wheee", "tap", "knock", "clank", "lock", "tada", "flap", "toot", "engine", "star");
    const fresh0 = !keep.data.seen["gus:race"];
    deal(saved);
    pose(0); stage.show({ group: root, step, light: land.light, round: { at: [0, -6], flat: 11, r: 45 }, sky: land.sky });
    stage.dim.set(COUNTRIES[at] === "town" ? 0.72 : 1); stage.lamp();
    look(true);
    if (fresh0 && !saved) { keep.once("gus:race"); demo = true; state = "drive"; sound.say("Watch me!"); } else ready();

    return {
      robot,
      state: () => ({ state, s, k, q: qs[k - 1], busy, demo, lane: nearest(across), x: across, got, nuts: kept(), good, mine, had, at, goal: goal.n }),
      /** For the plays without a screen: where lane l is, under his finger. */
      spot: (l = 1) => new Vector3((l - 1) * LANE, 0.7, 0),
      tower: (l) => new Vector3(roll.position.x + (l - 1) * LANE, 1.2, s - wall().n * LONG + 0.7),
      flag: (i) => new Vector3(roll.position.x + (i - 2) * 1.6, flags[i].mesh.position.y, s - 5),
      close() {
        over = true; turnOf++; telling++; quiet(); told?.done(); if (stage.canvas.removeEventListener) pull.close(); hum?.stop(); for (const f of things) f(); touch.rest = null; stage.steps.delete(step); // The next place may still be loading: nothing of the race goes on.
        goal.close(); hud.removeFromParent(); bits.close(); x.close(); land.sky.close?.();
      },
    };
  },
};
