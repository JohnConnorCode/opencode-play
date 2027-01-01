/* The Rolling lab: a workshop garden with a great ramp. He pulls the red lever, what is his rolls down and CRASHES into a tower of blocks, which builds itself again.
   Then two games take turns, one goal at a time: "Roll it to eight!" (the blocks beside the ramp are its height: as many blocks, as far along the row of numbers it rolls),
   and "Which one will be first?" (two ramps, one difference; he taps one, pulls, and hears why). Three goals are a star, which leaves something in the garden and one more piece to build behind the ramp.
   There is no wrong: a mark stays where the last one stopped. LAB-LIST.md says what was taken over from the old page. */
import { Color, Group, Matrix4, Mesh, Object3D, Vector3 } from "../engine/three.js";
import { bake, prebake } from "../engine/forge.js";
import { stand } from "../engine/scenery.js";
import { Sky, byHour } from "../engine/sky.js";
import { C } from "../engine/colors.js";
import { Flock, Many } from "../engine/many.js";
import { Rig } from "../engine/rig.js";
import { bird } from "../engine/life.js";
import { Rest } from "../engine/weld.js";
import { around } from "../engine/carry.js";
import { Goal } from "../engine/goal.js";
import { Task } from "../engine/task.js";
import { Pip } from "../engine/pip.js";
import { numbers } from "../engine/words.js";
import { Spring, clamp, ease, mix } from "../engine/move.js";
import { GIFTS, HEIGHTS, IDS, PIECES, RUGS, THINGS, aim, course, duel, race, sample, why } from "./lab-rules.js";
import { BLOCK, DOMINO, FINISH, HALF, LANE, LONG, MILL, ROUND, ROW, SCALE, SLOTS, TOP, TOWER, stones } from "./lab-world.js";
import { MIDDLE, after } from "./lab-run.js";
const LAND = new URL("./lab-world.js", import.meta.url).href, V = (...a) => new Vector3(...a), { sin, cos, atan2, hypot, max, min, abs, round, floor, sqrt, PI } = Math;
const RATE = 0.7, SLOW = 0.28, TAIL = { dominoes: 1.5, loop: 3, jump: 2.4, bend: 2.4, water: 3, funnel: 4.2 }, GATE = 0.62, DOTS = 40, EVERY = 0.09;
// The ramp he has to himself: wider, and higher by the block. In the race the two of them are as long as the garden.
const RISE = 3, SHORT = 3.6, WIDE_ONE = 1.55, BIG = 1.9, TWO = 1.8, LOOSE = 6;
const TOY = { truck: "horn", robot: "yip", egg: "tap", barrel: "wood-tap", duck: "quack", brick: "clunk", snow: "crunch", pumpkin: "thump", wheel: "spin", beach: "boing", rubber: "squeak", steel: "ting", ball: "wood" };
// On the way each thing is heard and moves like itself: every so many seconds, that sound, so high a hop along the floor.
const OWN = { duck: [0.45, "quack", 0.12], truck: [0.55, "engine", 0.05], beach: [0.4, "boing", 0.45], rubber: [0.3, "squeak", 0.3], egg: [0.3, "tap", 0], pumpkin: [0.35, "thump", 0.1], brick: [0.2, "swish", 0], wheel: [0.5, "spin", 0], snow: [0.3, "crunch", 0], barrel: [0.3, "wood-tap", 0] };
// What lies on the low shelf, three at a time; the box beside it brings the next ones.
const SHELF = ["truck", "robot", "egg", "ball", "pumpkin", "barrel", "brick", "duck", "wheel", "snow", "beach", "rubber", "steel"], PAINTS = [C.red, C.yellow, C.blue, C.teal, C.orange, C.mint];
const HEARD = { knock: "clack", round: "wheee", climb: "creak", back: "boing", fly: "whoosh", land: "thump", float: "splash", sink: "bubbles", hop: "boing", spin: "whirr", in: "plop", out: "pop", quack: "quack", rest: "tap" };
const RUG_NAME = { wood: "Track", ice: "Ice", grass: "Grass", felt: "Rug", sand: "Sand" };
const CLOUDS = [[-17, 7.4, -30, 1.9], [3, 9.4, -33, 2.4], [19, 7.2, -28, 1.6]];
const GIFT_AT = { flag: [-5.2, 4.3, -7.2], balloon: [7.4, 0, -6], kite: [5, 6.2, -10], lamps: [-3.6, 3.05, -6.4], duck: [8.3, 0, -1.2], tulips: [-8.4, 0, 2.6], rainbow: [1, -1.2, -24], bird: [-9.6, 0, -1.4], rocket: [0.2, 0, -5.6], butterfly: [7.4, 0, -3.4], windsock: [6, 0, -6.4], star: [-2, 4.15, -7.2] };

export default {
  id: "lab", skills: ["know", "count"],
  ahead: () => Promise.all([prebake(LAND, "land"), prebake(LAND, "kit")]).catch(() => {}),
  async open(app) {
    const { stage, touch, sound, keep, film, bits } = app, S = stage.paint.solid;
    const [ground, kit] = await Promise.all([bake(LAND, "land"), bake(LAND, "kit")]);
    const group = new Group(), off = [];
    const outside = (p) => { const [x, y] = stage.spot(p); return (x < 92 && y < 92) || x < 12 || y < 12 || x > stage.wide - 12 || y > stage.high - 12; };
    // While the camera is off to show him what the star brought, nothing of the game is under his finger.
    const add = (thing) => { const its = thing.off; thing.off = () => phase === "star" || !!its?.() || outside(thing.at()); off.push(touch.add(thing)); }; // nor is anything cut by the edge
    let gone = false;
    // What his finger finds is what is drawn (engine/touch.js): the thing itself, or for what is welded into one while it stands (weld.js) a stand-in where each part is.
    const ghost = (...of) => { const g = new Group(), parts = of.map((o) => { const m = new Mesh(o.geometry); m.matrixAutoUpdate = false; g.add(m); return m; }); return () => { parts.forEach((m, i) => { const o = of[i]; o.updateWorldMatrix(true, false); m.geometry = o.geometry; m.matrix.copy(o.matrixWorld); m.visible = o.visible; }); g.updateMatrixWorld(true); return g; }; };
    const drawnAs = (shape, at) => ({ at, shape, box: () => around(stage, shape(), at()) });
    const play = (name, how) => sound.play(name, how), say = (line) => sound.say(line);
    const put = (geometry, up = group, { cast = true, name } = {}) => { const m = new Mesh(geometry, S); m.castShadow = cast; m.receiveShadow = true; if (name) m.userData.name = name; up.add(m); return m; };
    const many = (geometry, n, name) => { const m = new Many(geometry, S, n); m.userData.name = name; m.castShadow = m.receiveShadow = true; m.frustumCulled = false; group.add(m); return m; };

    // ---------- the garden ----------
    stand(stage, ground, group);
    const sails = put(ground.sails); sails.position.set(MILL.at[0], 3.62 * MILL.size, MILL.at[1] + 1.3 * MILL.size); sails.scale.setScalar(MILL.size);
    const puffs = CLOUDS.map(([x, y, z, k]) => { const o = new Object3D(); o.position.set(x, y, z); o.scale.setScalar(k); group.add(o); return o; });
    const clouds = new Flock(ground.cloud, S, puffs, group); clouds.userData.name = "Cloud"; clouds.castShadow = false; group.add(clouds);
    const rig = new Rig(bird.spec(), stage.paint); rig.group.scale.setScalar(2.8); group.add(rig.group); rig.group.userData.name = "Bird";
    const live = bird.live(rig, { play: (n, how) => play(n, how), puff() {}, calm: stage.calm });
    const PERCH = [[-2.4, 1.02, -6.6], [3.3, 0.92, -9.4], [-3.4, 1.02, -6.6], [4.9, 0.92, -9.4]];
    let perch = 0, sit = 4, awake = 1;
    rig.group.position.set(...PERCH[0]);
    const flit = () => { const from = rig.group.position.clone(); perch = (perch + 1) % PERCH.length; rig.rest(false); live.fly(from, PERCH[perch], 2.2); sit = 7; awake = 1.5; };
    const day = byHour(13), sky = new Sky(stage, group, day, { from: -12, to: 14, sun: [0.3, 0.09] });
    const gifts = Object.fromEntries(GIFTS.map((id) => { const m = put(kit["gift_" + id], group, { cast: id !== "rainbow" }); m.position.set(...GIFT_AT[id]); m.visible = keep.own("lab").gifts.includes(id); return [id, m]; }));

    // ---------- what he left, and how far he counts ----------
    const row = course(keep.rules("count").top || 5), unit = RISE / row.steps, step = ROW.long / row.steps;
    const stoneX = (i) => ROW.from + (i - 0.5) * step; // The i-th stone, from 1.
    const was = keep.own("lab").set || {}, valid = (list, ok, d) => [0, 1].map((i) => (ok(list?.[i]) ? list[i] : d[i]));
    const notch = valid(was.h, (v) => HEIGHTS[v] !== undefined, [3, 1]), rug = valid(was.rug, (v) => RUGS.includes(v), ["wood", "wood"]);
    let mine = IDS.includes(was.mine) ? was.mine : "truck", k = clamp(was.k | 0 || Math.ceil(row.steps * 0.8), 1, row.steps);
    // Pieces for behind the ramp are his one after the other; one that he had built before the lab gave them out stays his.
    const got = () => clamp(Math.max(keep.own("lab").pieces | 0, ...[].concat(was.piece || []).map((p) => PIECES.indexOf(p))), 0, PIECES.length - 1);
    let piece = PIECES.indexOf(was.piece) >= 0 ? was.piece : "dominoes";
    const save = () => keep.put("lab", "set", { h: notch, rug, mine, k, piece });
    const thing = [mine, mine];

    // ---------- the two lanes ----------
    // What is welded into one piece while it stands still is made anew after it has moved.
    const unweld = (r) => { r.rest(false); r.one?.geometry.dispose(); r.one?.removeFromParent(); r.one = null; };
    let mode = "crash", phase = "wait";
    const two = () => mode === "race";
    const lanes = [0, 1].map((i) => {
      const L = { i, side: i ? 1 : -1, h: new Spring(k * unit, 2.2, 0.55), z: new Spring(0, 1.8, 0.85), run: new Spring(-TOP, 1.8, 0.85), unroll: 1, open: new Spring(0, 3, 0.7), turn: new Spring(0, 2, 0.4), swing: new Spring(0, 1.6, 0.12), hop: new Spring(0, 3, 0.3), grow: new Spring(1, 2.4, 0.45), dist: 0, mark: "" };
      L.root = new Group(); group.add(L.root);
      L.still = new Group(); L.root.add(L.still); // The ramp: one draw while nothing of it moves.
      L.board = new Group(); L.still.add(L.board);
      put(kit["board" + i], L.board); L.rug = put(kit["rug_" + rug[i]], L.board);
      L.gate = put(kit["gate" + i], L.board);
      L.post = put(kit["post" + i], L.still); L.wheel = put(kit["wheel" + i], L.still); L.axle = put(kit.axle, L.still); L.roll = put(kit["roll_" + rug[i]], L.still);
      L.rest = new Rest(L.still, S);
      // What rolls: it lies where the body is, leans with the board, and turns.
      L.body = new Group(); group.add(L.body); L.tilt = new Group(); L.body.add(L.tilt);
      L.spin = put(kit.ball, L.tilt);
      L.axles = [-0.45, 0.45].map((x) => { const m = put(kit.truckaxle, L.tilt, { name: "Truck" }); m.position.x = x; return m; });
      L.bell = put(kit.bell, group); L.bell.position.set(FINISH, 2.02, LANE[i]); L.bell.scale.setScalar(1.4);
      L.built = put(kit.jump, group);
      return L;
    });
    const solo = lanes[0];
    // The egg, opened: two halves and who was in it.
    const shell = { top: put(kit.eggtop, solo.tilt, { name: "Egg" }), bottom: put(kit.eggbottom, solo.tilt, { name: "Egg" }), baby: put(kit.baby, solo.tilt, { name: "Dinosaur" }) };
    let hatched = 0, rode = 0;
    const big = () => (two() ? TWO : BIG), half = (L) => HALF[thing[L.i]] * big();
    const topX = (L) => -L.run.x, ang = (L) => atan2(L.h.x, L.run.x), long = (L) => hypot(L.h.x, L.run.x);
    /** Where a thing's middle is, so far down the ramp from its top. */
    const onRamp = (L, dist, h, out = V()) => { const a = ang(L); return out.set(topX(L) + cos(a) * dist + sin(a) * h, L.h.x - sin(a) * dist + cos(a) * h, L.z.x); };
    const start = (L) => half(L) + 0.12;
    function dress(L) {
      const id = thing[L.i], name = THINGS[id].name;
      L.spin.geometry = kit[id === "truck" ? "truckbody" : id]; L.spin.userData.name = name; L.spin.visible = id !== "robot";
      for (const m of L.axles) m.visible = id === "truck";
      if (L === solo) {
        hatched = rode = 0; shell.top.visible = shell.bottom.visible = shell.baby.visible = false;
        // His little dinosaur rides down on the roof of his monster truck.
        if (id === "truck" && !two()) { shell.baby.visible = true; shell.baby.position.set(-0.1, 0.72, 0); shell.baby.scale.setScalar(0.6); shell.baby.rotation.set(0, -0.6, 0); }
      }
      L.bob = 0;
      L.spin.rotation.set(0, 0, 0); L.tilt.rotation.set(0, 0, 0); L.body.scale.setScalar(big());
    }
    // The crank stands out to the side of its own ramp, clear of what waits at the top.
    const wheelZ = (L) => (two() ? L.side * 1.45 : tall ? -1.15 : 1.35), wheelX = (L) => (two() ? (tall ? 1.6 : L.side < 0 ? 3.2 : 2) : 1.3);
    function shape(L) {
      const a = ang(L), l = long(L), H = L.h.x, x = topX(L);
      L.root.position.z = L.z.x; L.root.scale.z = two() ? 1 : WIDE_ONE;
      L.board.position.set(x, H, 0); L.board.rotation.z = -a; L.board.scale.x = l / LONG;
      L.rug.scale.x = max(0.001, L.unroll);
      L.post.position.set(x, 0, 0); L.post.scale.y = max(0.1, H - 0.12);
      L.wheel.position.set(x - wheelX(L), 0.68, wheelZ(L)); L.wheel.scale.setScalar(1.6); L.wheel.rotation.set(0, lastYaw, -H * 2.6 + L.turn.x); L.axle.position.set(x - wheelX(L) / 2, 0.46, wheelZ(L) * 0.55); L.axle.rotation.y = -atan2(wheelZ(L), wheelX(L) - 0.4); L.axle.scale.x = hypot(wheelZ(L), wheelX(L) - 0.4) / 0.9;
      L.roll.position.set(x + cos(a) * L.unroll * l + sin(a) * 0.16, H - sin(a) * L.unroll * l + cos(a) * 0.16, 0); L.roll.rotation.z = -L.unroll * 14; L.roll.scale.setScalar(1 - 0.35 * L.unroll);
      L.gate.position.set(((start(L) + GATE) * LONG) / l, L.open.x * 1.05, 0);
    }
    // At the top of its ramp, waiting.
    const place = (L) => { onRamp(L, start(L), half(L) + 0.03, L.body.position); const id = thing[L.i], a = ang(L), turns = !(THINGS[id].slides || THINGS[id].walks) && id !== "truck"; L.tilt.rotation.z = turns ? 0 : -a; L.spin.rotation.z = turns && id !== "egg" ? -L.dist : 0; L.spin.position.set(0, 0, 0); };

    // ---------- the tower, and the blocks that are the ramp's height ----------
    const tower = many(kit.block, 21, "Block"), stack = many(kit.block, 10, "Block"), M = new Matrix4(), T = new Matrix4(), Q = new Object3D();
    const blocks = [...Array(21)].map((_, i) => {
      const home = i < 18 ? V(TOWER + ((i % 2 ? 0.5 : -0.5) * BLOCK), BLOCK * (0.5 + floor(i / 6)), (floor(i / 2) % 3 - 1) * BLOCK) : V(TOWER, BLOCK * 3.5, (i - 19) * BLOCK);
      return { home, p: home.clone(), v: V(), r: V(), w: V(), from: V(), turned: V() };
    });
    blocks.forEach((_, i) => tower.setColorAt(i, new Color(PAINTS[(i + floor(i / 6)) % 6].c)));
    for (let i = 0; i < 10; i++) stack.setColorAt(i, new Color(PAINTS[i % 6].c));
    let fallen = 0; // Seconds since the crash; 0 while it stands.
    // A golden bell on top: it flies highest and rings where it lands.
    const topper = put(kit.bell), top = { home: V(TOWER, BLOCK * 4 + 0.56, 0), v: V(), from: V(), w: 0, rang: 0 };
    const lay1 = (i, p, r, sx, sy, sz, on = tower) => { Q.position.copy(p); Q.rotation.set(r.x, r.y, r.z); Q.scale.set(sx, sy, sz); Q.updateMatrix(); on.setMatrixAt(i, Q.matrix); on.instanceMatrix.needsUpdate = true; };
    const stands = () => { fallen = 0; topper.position.copy(top.home); topper.rotation.set(0, 0, 0); blocks.forEach((b, i) => { b.p.copy(b.home); b.r.set(0, 0, 0); lay1(i, b.p, b.r, BLOCK - 0.02, BLOCK - 0.02, BLOCK - 0.02); }); tower.boundingSphere = null; };
    stands();
    const P = V(), R0 = V();
    function count() { for (let i = 0; i < 10; i++) { const h = solo.h.x / k; lay1(i, P.set(topX(solo) + 0.55, h * (i + 0.5), 1.45), R0, 0.75, i < k ? max(0.05, h - 0.025) : 0.0001, i < k ? 0.7 : 0.0001, stack); } stack.boundingSphere = null; }
    function smash(speed) {
      fallen = 0.001; const r = () => Math.random() - 0.5;
      for (const b of blocks) { const high = b.home.y / 2.9; b.v.set(speed * (0.35 + Math.random() * 0.55) * (0.7 + high * 0.5), 2 + Math.random() * 3 + high * 2.5, b.home.z * 2.4 + r() * 2.5); b.w.set(r() * 11, r() * 8, r() * 11); }
      top.v.set(speed * 0.4, 8.5, 1.5); top.w = 9; top.rang = 0;
      play("boom", { gain: 0.6 }); play("crunch", { gain: 0.7 }); bits.puff(V(TOWER, 0.3, 0), 10, { size: 0.4, wide: 2 }); bits.spark(V(TOWER - 0.4, 1.2, 0), 14); if (Cheer.wild()) stage.jolt(1.2);
    }
    function tumble(dt) {
      if (fallen < 0.45) dt *= 0.45; // The first moment slowly: he sees it all fly.
      fallen += dt; let knocked = false;
      const o = topper.position;
      if (top.rang < 3) {
        top.v.y -= 15 * dt; o.addScaledVector(top.v, dt); topper.rotation.z -= top.w * dt;
        if (o.y < 0.56 && top.v.y < 0) { o.y = 0.56; play("bell", { gain: 0.8 - top.rang * 0.2, rate: 1.2 }); top.rang++; top.v.y *= -0.45; top.v.x *= 0.5; top.v.z *= 0.5; top.w *= 0.4; topper.rotation.z = 0; }
      }
      blocks.forEach((b, i) => {
        b.v.y -= 15 * dt; b.p.addScaledVector(b.v, dt); b.r.addScaledVector(b.w, dt);
        const low = BLOCK / 2;
        if (b.p.y < low) {
          b.p.y = low; if (b.v.y < -3) knocked = true; b.v.y = b.v.y < -1.6 ? -b.v.y * 0.34 : 0; const grip = max(0, 1 - dt * 7); b.v.x *= grip; b.v.z *= grip; b.w.multiplyScalar(grip);
          // It comes to lie on a side, not on a corner.
          for (const a of ["x", "z"]) b.r[a] += (round(b.r[a] / (PI / 2)) * (PI / 2) - b.r[a]) * min(1, dt * 9);
        }
        if (abs(b.p.z) > 3.2) { b.p.z = 3.2 * Math.sign(b.p.z); b.v.z *= -0.4; }
        lay1(i, b.p, b.r, BLOCK - 0.02, BLOCK - 0.02, BLOCK - 0.02);
      });
      if (knocked && fallen > 0.25 && fallen < 1.2 && Math.random() < 0.25) play("wood", { gain: 0.3, rate: 0.7 + Math.random() * 0.6 });
    }
    /** Block by block back into the air and onto its place, the lowest first. */
    async function rebuild() {
      fallen = 0; for (const b of blocks) { b.from.copy(b.p); b.turned.copy(b.r); for (const a of ["x", "y", "z"]) b.turned[a] -= round(b.turned[a] / (PI * 2)) * PI * 2; }
      play("whoosh", { gain: 0.4 }); let clicks = 0; top.from.copy(topper.position); top.rang = 3;
      await film.play(1.1, (t) => {
        const up_ = ease.inOut(clamp((t - 0.45) / 0.55, 0, 1)); topper.position.lerpVectors(top.from, top.home, up_); topper.position.y += sin(PI * up_) * 1.5; topper.rotation.z = 0;
        blocks.forEach((b, i) => { const u = ease.inOut(clamp((t - (i / 21) * 0.5) / 0.5, 0, 1)); b.p.lerpVectors(b.from, b.home, u); b.p.y += sin(PI * u) * 1.2; b.r.copy(b.turned).multiplyScalar(1 - u); lay1(i, b.p, b.r, BLOCK - 0.02, BLOCK - 0.02, BLOCK - 0.02); });
        if (t * 7 > clicks) { clicks++; play("click", { gain: 0.25, rate: 0.7 + clicks * 0.08 }); }
      }, (t) => t);
      tower.boundingSphere = null;
    }

    // ---------- the dominoes and the traces (the race) ----------
    const dominoes = many(kit.domino, 2 * DOMINO.many, "Domino");
    const fall = lanes.map(() => ({ t: -1 }));
    lanes.forEach((L) => { for (let n = 0; n < DOMINO.many; n++) dominoes.setColorAt(L.i * DOMINO.many + n, new Color((n % 2 ? C.cream : L.i ? C.orange : C.blue).c)); });
    const tip = lanes.map(() => new Array(DOMINO.many).fill(0));
    function lay(dt, all = false) {
      let moved = false;
      lanes.forEach((L, i) => {
        const f = fall[i]; if (f.t >= 0) f.t += dt;
        if (f.t > 3.2) f.t = -1;
        for (let n = 0; n < DOMINO.many; n++) {
          const to = f.t >= n * 0.1 ? (n === DOMINO.many - 1 ? 1.52 : 0.98) : 0, at = tip[i][n];
          tip[i][n] += clamp(to - at, -dt * 2.2, dt * (4 + 6 * at));
          if (tip[i][n] === at && !all) continue;
          moved = true;
          const shown = two() && piece === "dominoes" ? 1 : 0.0001, x = DOMINO.from + n * DOMINO.step;
          M.makeTranslation(x + 0.07, 0, LANE[i]).multiply(T.makeRotationZ(-tip[i][n])).multiply(T.makeTranslation(-0.07, 0, 0)).scale(V(shown, shown, shown));
          dominoes.setMatrixAt(i * DOMINO.many + n, M);
        }
      });
      if (moved) { dominoes.instanceMatrix.needsUpdate = true; dominoes.boundingSphere = null; }
    }
    const dots = many(kit.dot, 2 * DOTS, ""); dots.castShadow = false; dots.userData.deaf = true;
    const NONE = new Matrix4().makeScale(0, 0, 0), dotted = [0, 0];
    lanes.forEach((L) => { for (let n = 0; n < DOTS; n++) dots.setColorAt(L.i * DOTS + n, new Color((L.i ? C.orange : C.blue).c)); });
    const wipe = () => { for (let n = 0; n < 2 * DOTS; n++) dots.setMatrixAt(n, NONE); dots.instanceMatrix.needsUpdate = true; dotted[0] = dotted[1] = 0; dots.visible = false; };
    const dot = (i, p, front) => { if (dotted[i] >= DOTS) return; dots.setMatrixAt(i * DOTS + dotted[i]++, M.makeTranslation(p.x, p.y, p.z + front)); dots.instanceMatrix.needsUpdate = true; dots.visible = true; };
    wipe();

    // ---------- the row of numbers, and what stands at one of them ----------
    let numbered = null, numberedYaw = null;
    const track = new Group(); group.add(track);
    function number(yaw) {
      if (yaw === numberedYaw) return; numberedYaw = yaw; numbered?.geometry.dispose(); numbered?.removeFromParent();
      numbered = put(stones(row.base, row.steps, (yaw * 180) / PI), track, { cast: false, name: "Track" });
    }
    const there = put(kit.there, track, { cast: false, name: "Star" }), marked = put(kit.mark, track, { name: "Flag" });
    there.scale.setScalar(min(1.15, step * 0.68)); marked.visible = false;
    const GOALS = ["gong", "dino", "net"], prize = new Group(); track.add(prize);
    const gong = new Group(), dino = new Group(), net = new Group(); prize.add(gong, dino, net);
    put(kit.gongstand, gong); const disc = put(kit.gong, gong, { name: "Gong" }); disc.position.y = 1.66; gong.userData.name = "Gong";
    const sleeper = put(kit.sleeper, dino), shut = put(kit.asleep, dino), open = put(kit.awake, dino); dino.userData.name = "Dinosaur"; dino.scale.setScalar(1.25);
    put(kit.netstand, net); const hoop = put(kit.net, net, { name: "Net" });
    const wake = new Spring(0, 2.2, 0.35), dong = new Spring(0, 1.3, 0.09), drop = new Spring(0, 1.7, 0.6);
    let want = row.base + 2, kind = 0, lastWant = 0;
    function stand1(n, what) {
      want = n; kind = what; const x = stoneX(n - row.base);
      there.position.set(x, 0.1, 0); prize.position.set(x, 0, -1.9); prize.scale.setScalar(1.2);
      [gong, dino, net].forEach((g, i) => (g.visible = i === what));
      wake.set(0); drop.set(0); open.visible = false; shut.visible = true;
    }
    stand1(want, 0);

    // ---------- the shelf, the box of pieces, the crank, the lever ----------
    const shelf = new Group(); group.add(shelf);
    const tray = put(kit.tray, shelf), more = put(kit.box, group, { name: "Box" });
    let page = 0;
    const stock = [0, 1, 2].map((i) => ({ i, m: put(kit.ball, shelf), hop: new Spring(0, 3, 0.3), id: "", y: 0 }));
    const stocked = () => stock.forEach((s) => { s.id = SHELF[(page * 3 + s.i) % SHELF.length]; s.m.geometry = kit[s.id]; s.m.userData.name = THINGS[s.id].name; s.m.rotation.y = (s.yaw || 0) + (s.id === "egg" || s.id === "barrel" ? PI / 2 : 0); s.y = 0.14 + HALF[s.id] * s.m.scale.y; s.m.position.y = s.y; });
    const held = put(kit.ball); held.visible = false;
    const builder = put(kit.box, group, { name: "Box" }), plus = put(kit.plus), minus = put(kit.minus), presses = [new Spring(0, 4, 0.35), new Spring(0, 4, 0.35)];
    const base = put(kit.lever), arm = put(kit.arm), pull = new Spring(-0.55, 2.6, 0.5);
    const arch = put(kit.arch), pads = SLOTS.map((_, i) => put(kit["pad" + i])), flag = put(kit.flag), flagHome = V(5.2, 0, -2.8), flagAt = { x: new Spring(flagHome.x, 1.8, 0.7), y: new Spring(0, 2.4, 0.4), z: new Spring(flagHome.z, 1.8, 0.7) };
    const medals = [put(kit.medal, group, { cast: false }), put(kit.medal, group, { cast: false })];
    medals.forEach((m) => (m.visible = false));
    const pip = new Pip(app, { up: group, at: [-0.8, 0, -2.8], yaw: 0.6, size: 1.2 });
    const its = [...touch.things].at(-1); its.off = () => phase === "star" || (two() && !!q) || outside(its.at());
    if (keep.own("gus").stars.includes("lab")) pip.star();
    let goal = null, lastYaw = 0;
    const hang = () => (goal = new Goal(app, { up: group, at: [-5.5, 4, -3.2], yaw: lastYaw, size: 1.15, bits, of: ["gus", "lab"] }));
    hang();

    // ---------- where everything is on this screen, and the camera ----------
    let screen = "", tall = false, view = null, side = null, settle = 0;
    const leverAt = V(), controls = { plus: V(), minus: V(), more: V(), builder: V() };
    const seen = (list, yaw) => { const rx = cos(yaw), rz = -sin(yaw), dx = sin(yaw), dz = cos(yaw); return list.map(([x, y, z]) => { const a = x * rx + z * rz, b = x * dx + z * dz; return [a, y, b, a, y, b]; }); };
    function layout(now) {
      tall = stage.high > stage.wide * 1.05;
      const race_ = two(), yaw = tall ? (race_ ? (loose ? 1.4 : 1.08) : 1.34) : race_ ? 0.32 : 0.1, pitch = tall ? (race_ ? (loose ? 0.72 : 0.42) : 0.8) : race_ ? 0.62 : 0.52;
      number(tall ? 1.34 : 0.1);
      pipHome();
      // Where what he handles stands, [x, z]: the shelf and the box of its next things, then the lever. Wide: a row along the front. Tall: down one side, or in the race across the bottom.
      const spots = tall ? (race_ ? [[7.4, 3.6], [7.4, 1.2], [7.4, -1.2], [7.4, -3.6], [5, 0]] : [[-2.5, -3.2], [0.3, -3.2], [3.1, -3.2], [5.9, -3.2], [7.6, 1.6]])
        : race_ ? [[7, -1.3], [7, 1.3], [8.8, -1.3], [8.8, 1.3], [5, 0]] : [[1.6, 3.2], [4, 3.2], [6.4, 3.2], [8.8, 3.2], [11.3, 2.8]];
      const [first, second, third, box_, hand] = spots, across = race_ && tall, grid = race_ && !tall;
      if (!race_) { if (tall) { controls.plus.set(-3.4, 0, 2.3); controls.minus.set(-0.8, 0, 2.3); } else { controls.minus.set(-4.6, 0, 3.2); controls.plus.set(-1.8, 0, 3.2); } }
      stock.forEach((s) => { s.m.position.set(spots[s.i][0], 0, spots[s.i][1]); s.m.scale.setScalar(1.6); s.yaw = yaw; });
      tray.position.set((first[0] + third[0]) / 2, 0, (first[1] + third[1]) / 2); tray.rotation.y = across ? PI / 2 : 0; tray.scale.x = hypot(third[0] - first[0], third[1] - first[1]) + 1.4; tray.visible = !grid; stocked();
      const his = mode === "crash" || (race_ && !!loose);
      more.position.set(box_[0], 0, box_[1]); more.rotation.y = yaw;
      leverAt.set(hand[0], 0, hand[1]); base.position.copy(leverAt); base.scale.setScalar(1.35); arm.scale.setScalar(1.35); base.rotation.y = arm.rotation.y = yaw; arm.position.copy(leverAt).setY(0.4);
      if (goal) goal.group.rotation.y = yaw;
      lastYaw = yaw;
      for (const L of lanes) { unweld(L.rest); shape(L); }
      plus.position.copy(controls.plus); minus.position.copy(controls.minus); plus.rotation.y = minus.rotation.y = yaw;
      builder.position.set(race_ ? 5.2 : tall ? 2.6 : 0.9, 0, race_ ? 2.6 : tall ? 3 : -3.3);
      const points = race_
        ? [[TOP - 0.6, 0, -1.9], [TOP, 3.5, -1.6], [TOP, 3.5, 1.6], [TOP - 0.6, 0, 1.9], [FINISH + 0.5, 0, -1.9], [FINISH + 0.5, 0, 1.9]]
        : mode === "roll" ? [[-SHORT - 1, 0, -2], [-SHORT, 3.9, -1.2], [-SHORT, 3.9, 1.8], [ROW.from + ROW.long + 0.3, 0, -2.8], [ROW.from + ROW.long, 2.2, -2.4], [ROW.from + ROW.long + 0.3, 0, 1.2]]
          : [[TOP - 1, 0, -2], [TOP, 3.9, -1.2], [TOP, 3.9, 1.6], [TOWER + 2, 0, -1.6], [TOWER, 3, 1.6]];
      // Everything he handles has half a finger of room round it.
      const room = (x, y, at, wide = 0.7) => points.push([x - wide, 0, at], [x + wide, 0, at], [x, 0, at - wide - 0.2], [x, 0, at + wide + 0.2], [x, y, at]);
      room(leverAt.x, 1.9, leverAt.z); room(leverAt.x + 0.9, 2.2, leverAt.z - 0.8, 0.5); // Its arm leans.
      if (his) { for (const [x, at] of spots.slice(0, 4)) room(x, 1.4, at, race_ && tall ? 1.25 : 0.95); }
      if (mode === "roll") for (const p of [controls.plus, controls.minus]) room(p.x, 0.6, p.z);
      // His wheel, behind the top of the ramp.
      if (!race_) room((mode === "roll" ? -SHORT : TOP) - 1.3, 1.3, tall ? -1.15 : 1.35, 0.6);
      if (race_) { for (const [x, at] of SLOTS.slice(0, 2)) room(x, 1.8, at, 0.55); if (loose) { room(flagHome.x, 1.8, flagHome.z); for (const L of lanes) room(TOP - wheelX(L), 1, LANE[L.i] + L.side * 1.45, 0.45); } }
      // The star hangs over the top of the ramps.
      const sz = race_ ? -2.3 : -3.2, sx = race_ && !tall ? -0.5 : -5.5;
      if (goal) { goal.group.position.x = sx; goal.group.position.z = sz; }
      if (!race_ || tall) points.push([-5.5, 5.6, sz], [-5.5, 3.2, sz]);
      view = stage.fit(seen(points, yaw), { yaw, pitch });
      // Once more slowly: from the side, the two ramps and nothing else.
      const sy = tall ? 0.45 : 0.04;
      side = stage.fit(seen([[TOP - 0.6, 0, -1.6], [TOP - 0.6, 3.6, 1.6], [FINISH + 2, 0, -1.6], [FINISH + 2, 2.4, 1.6], [2.2, 0, 3]], sy), { yaw: sy, pitch: 0.17 });
      stage.look(run?.slow ? side : view, now);
      settle = 1.6;
    }

    /** Another of the three games: what belongs to it comes, the rest goes, the camera glides over. */
    function enter(next) {
      mode = next; const r = two(); q = null; bet = null; loose = 0; won = null;
      lanes.forEach((L, i) => {
        L.root.visible = L.body.visible = r || !i; L.z.to = r ? LANE[i] : 0; L.run.to = next === "roll" ? SHORT : -TOP; L.h.to = r ? HEIGHTS[notch[i]] * SCALE : k * unit;
        L.open.to = 0; L.dist = 0; L.mark = ""; L.built.visible = piece !== "dominoes" && (r || (next === "crash" && !i)); L.built.geometry = kit[piece === "bend" ? "bend" + i : piece] || kit.jump;
        L.built.position.set(MIDDLE.dominoes[0] - 1.1, 0, r ? LANE[i] : 0); L.bell.visible = r; fall[i].t = -1; tip[i].fill(0);
        unweld(L.rest);
      });
      if (!r) thing[0] = mine;
      for (const L of lanes) dress(L);
      arch.visible = r; dominoes.visible = r; track.visible = next === "roll"; stack.visible = next === "roll";
      tower.visible = topper.visible = next === "crash"; plus.visible = minus.visible = next === "roll";
      for (const m of medals) m.visible = false; wipe(); lay(0, true); stands(); marked.visible = false;
      show(); pipHome();
      if (screen) layout(false);
    }
    function pipHome() {
      if (thing[0] === "robot" && !two()) { pip.open.to = 0; return; }
      pip.open.to = 1; pip.roll = 0; pip.turn.to = 0.6; pip.group.scale.setScalar(1.2); pip.group.position.set(two() ? -3.2 : tall ? 4.4 : -8, 0, two() ? -3.2 : tall ? 2.5 : 3.4);
    }

    // ---------- the goals ----------
    let q = null, task = null, bet = null, run = null, last = "", loose = 0, won = null, turns = 0, lead = null, rounds = 0;
    const busy = () => phase !== "wait";
    /** Only what this moment needs is there. Asked: two ramps with their two things. Guessed: the lever. Afterwards, and alone, the rest is his. */
    function show() {
      const r = two(), his = mode === "crash" || (r && !!loose), asked = r && !!q && bet === null;
      shelf.visible = more.visible = his; builder.visible = his && got() > 0;
      for (const L of lanes) { const w = !r || !!loose; if (L.wheel.visible !== w) { unweld(L.rest); L.wheel.visible = L.axle.visible = w; } }
      base.visible = arm.visible = !asked;
      flag.visible = r && (bet !== null || !!loose);
      pads.forEach((m, i) => (m.visible = r && ((i === 2 && !!q && q.level >= 4) || bet === i || won === i)));
      rig.group.visible = !r;
    }
    /* In the free moment the hand shows how to carry from the shelf, turn the wheel and pull the flag, one after the other, each until he has done it. */
    const learned = new Set(), wheelSpot = (L, up = 0) => V(topX(L) - wheelX(L), 0.68 + up, L.z.x + wheelZ(L) * L.root.scale.z);
    function teach() {
      if (!loose || busy()) return;
      const L = lanes[1], s = stock[0];
      const next_ = [
        ["shelf", { say: () => say(`Pull the ${THINGS[s.id].name}!`), at: () => s.m.position, to: () => onRamp(L, long(L) * 0.5, 0.4) }],
        ["wheel", { say: "Turn the wheel!", at: () => wheelSpot(L), to: () => wheelSpot(L, 1.6) }],
        ["flag", { say: "Pull the flag!", at: () => V(flag.position.x, flag.position.y + 1.1, flag.position.z), to: () => V(SLOTS[0][0], 0.2, SLOTS[0][1]) }],
      ].find(([k]) => !learned.has(k));
      if (next_) lead = app.guide.do({ ...next_[1], key: "lab:" + next_[0], after: 1.5, wait: 3 /* The free moment ends after six quiet seconds: it comes again before that. */, off: () => busy() || !loose });
    }
    function used(what) { if (!loose || learned.has(what)) return; learned.add(what); done(); teach(); }
    /** After a race the ramps are his: wheels, rugs, shelf. Left alone for a while, the next game comes. */
    function free() { q = null; done(); reset(); loose = stage.time; show(); layout(false); say("Now you!"); play("pop", { gain: 0.5 }); for (const s of stock) s.hop.kick(3 + s.i); teach(); }
    const goHome = () => { flagAt.x.to = flagHome.x; flagAt.z.to = flagHome.z; flagAt.y.v = 4; bet = null; };
    const done = () => { lead?.done(); lead = null; };
    const leverPoint = () => arm.localToWorld(V(0, 1.14, 0)), up = (p) => p.clone().setY(0.55);
    const pulled = (line = "Pull the lever!") => (lead = app.guide.do({ say: line, at: leverPoint, after: 0.7, off: busy, hop: () => (pull.v = 4) }));
    /** "Roll it to" and then the number, unless something else has been said in between. */
    let telling = 0;
    const tell = async () => { const mine_ = ++telling, n = want; await say("Roll it to"); if (!gone && telling === mine_ && phase === "wait" && want === n) await say(numbers(n)[0]); };

    function crashRound() {
      enter("crash"); phase = "wait"; done(); pulled();
    }
    function rollRound() {
      enter("roll"); phase = "wait"; done();
      const n = aim(row, k, lastWant); lastWant = n; stand1(n, rounds++ % 3);
      task = new Task(app, { game: "lab", skill: "count", item: String(n), most: 8 });
      bits.spark(V(stoneX(n - row.base), 0.6, 0), 10);
      lead = app.guide.do({ key: "roll", say: tell, off: busy, at: () => (k < want - row.base ? up(controls.plus) : k > want - row.base ? up(controls.minus) : leverPoint()) });
    }
    function raceRound() {
      enter("race"); phase = "wait"; done(); goHome();
      q = duel(keep.level("know"), Math.random, last); last = q.key; task = new Task(app, { game: "lab", skill: "know", item: q.kind }); show(); layout(false);
      for (const L of lanes) {
        crank(L, q.h[L.i], true);
        if (rug[L.i] !== q.rug[L.i]) cover(L, q.rug[L.i]);
        take(L, q.thing[L.i], V(-0.4, 1, 3.5), true);
      }
      const among = lanes.map((L) => ({ at: () => L.body.position, hop: () => L.hop.kick(5) }));
      if (q.level >= 4) among.push({ at: () => V(SLOTS[2][0], 0.2, SLOTS[2][1]), hop: () => (flagAt.y.v = 8) });
      lead = app.guide.find({ say: q.line, key: "race", among, right: q.winner === "blue" ? 0 : q.winner === "orange" ? 1 : min(2, among.length - 1), off: () => busy() || bet !== null, gave: () => task.give(), after: 1.1 });
    }
    /** After a goal: a star when it is full, else the other of the two games. */
    function next() { if (goal.n >= 3) return void star(); (mode === "roll" ? raceRound : rollRound)(); }

    function crank(L, n, quiet = false) {
      if (two()) { if (n === notch[L.i] && L.h.to === HEIGHTS[n] * SCALE) return; notch[L.i] = clamp(n, 0, HEIGHTS.length - 1); L.h.to = HEIGHTS[notch[L.i]] * SCALE; L.turn.kick(n * 2 - 3); }
      else { n = clamp(n, 1, row.steps); if (n === k) return void (quiet || play("knock", { gain: 0.4 })); L.turn.kick(n > k ? 4 : -4); k = n; L.h.to = k * unit; if (!quiet) say(numbers(k)[0]); }
      play("ratchet", { gain: 0.5, rate: 0.85 + (two() ? n * 0.09 : (n / row.steps) * 0.5) }); save();
    }
    const nudge1 = (way) => { if (busy()) return void no(); presses[way > 0 ? 0 : 1].kick(-5); crank(solo, k + way); };
    async function cover(L, next_) {
      rug[L.i] = next_; if (L.covering) return; L.covering = true;
      play("swish", { gain: 0.5 }); const was = L.unroll; await film.play(0.3, (t) => (L.unroll = was * (1 - ease.inOut(t))), (t) => t);
      L.rug.geometry = kit["rug_" + rug[L.i]]; L.roll.geometry = kit["roll_" + rug[L.i]]; unweld(L.rest); save();
      play("paper", { gain: 0.45 }); await film.play(0.4, (t) => (L.unroll = ease.inOut(t)), (t) => t);
      L.covering = false;
    }
    /** A thing goes up to the top of a ramp, in a high arc. */
    function take(L, id, from, quiet = false) {
      thing[L.i] = id; if (!two()) { mine = id; save(); }
      L.dist = 0; dress(L);
      if (id === "robot") pip.open.to = 0; else if (L === solo) pipHome();
      const a = from.clone(), b = V(), me = (L.flight = (L.flight || 0) + 1);
      L.flying = true; if (!quiet) play("pop", { gain: 0.6 });
      film.play(0.55, (t) => { if (L.flight !== me) return; onRamp(L, start(L), half(L) + 0.03, b); L.body.position.lerpVectors(a, b, ease.inOut(t)); L.body.position.y += sin(PI * t) * 1.6; }, (t) => t).then(() => { if (L.flight !== me) return; L.flying = false; L.hop.kick(3); if (!quiet) play("wood-down", { gain: 0.5 }); });
    }
    function construct() {
      const have = PIECES.slice(0, got() + 1); piece = have[(have.indexOf(piece) + 1) % have.length]; save();
      lanes.forEach((L, i) => { L.built.geometry = kit[piece === "bend" ? "bend" + i : piece] || kit.jump; L.built.visible = piece !== "dominoes" && (two() || !i); L.grow.set(0.2); L.grow.to = 1; });
      lay(0, true); builder.userData.hop = 1;
      play("grow", { gain: 0.5 }); bits.puff(V(MIDDLE.dominoes[0], 0.3, 0), 7, { size: 0.3, wide: 1.4 });
      say({ dominoes: "Domino", loop: "Ring", jump: "Track", bend: "Track", water: "Tub", funnel: "Cup" }[piece]);
    }

    /** His flag to one of the three places: blue, orange, or both at once. */
    function choose(slot) {
      if (busy() || !two()) return void no();
      bet = slot; const [x, z] = SLOTS[slot];
      flagAt.x.to = x; flagAt.z.to = z; flagAt.y.v = 8; play("wood", { gain: 0.7 }); for (const m of medals) m.visible = false; won = null; wipe(); show();
      if (slot < 2) lanes[slot].hop.kick(5);
      if (q) { task.pick(); done(); pulled(); }
    }
    function lever() {
      if (busy()) return void no();
      pull.v = 6; play("lever", { gain: 0.7 });
      if (!two()) { if (mode === "crash") { done(); say("Ready, set, go!"); } return void goSolo(); }
      if (q && bet === null) return;
      done(); go(false);
    }

    // ---------- alone on his great ramp ----------
    let loop = null;
    const hush = () => { loop?.stop(); loop = null; };
    function goSolo() {
      phase = "running"; turns++; telling++;
      const id = thing[0], h = half(solo), a = ang(solo), from = start(solo), way = long(solo) - from, push = 1.6 + 9 * sin(a), t1 = sqrt((2 * way) / push), v = push * t1;
      // To the numbers: it comes to lie on the stone of as many blocks. Into the tower: far past it.
      const far = mode === "roll" ? stoneX(k) : TOWER + 1.7;
      run = { solo: true, t: -0.3, t1, v, push, way, from, far, brake: (v * v) / (2 * far), a, h, id, hit: false, piece: mode === "crash" && piece !== "dominoes" ? piece : "", u: 0, last: 0 };
      solo.open.to = 1; marked.visible = false;
      play("gate", { gain: 0.5 }); loop = sound.loop("roll"); loop.set({ gain: 0.5, rate: 0.7 + v / 12 });
      if (id === "truck") play("engine", { gain: 0.5 });
      else if (OWN[id]) play(OWN[id][1], { gain: 0.5 });
    }
    /** So far it has come along the floor, so long after the ramp. */
    const rolled = (r, e) => { const t = min(e, r.v / r.brake); return r.v * t - 0.5 * r.brake * t * t; };
    function roll1(dt) {
      const r = run; r.t += dt; if (r.t < 0) return;
      const p = solo.body.position, turns_ = !(THINGS[r.id].slides || THINGS[r.id].walks);
      let x = 0, gone_, speed = 0;
      if (r.t < r.t1) { gone_ = 0.5 * r.push * r.t * r.t; speed = r.push * r.t; onRamp(solo, r.from + gone_, r.h + 0.03, p); solo.tilt.rotation.z = turns_ && r.id !== "truck" ? 0 : -r.a; }
      else {
        if (!r.u) { play("tap", { gain: 0.5 }); if (r.id !== "robot") bits.puff(V(0.2, 0.1, 0), 4, { size: 0.2 }); r.u = 1; }
        let e = r.t - r.t1; solo.tilt.rotation.z = 0;
        if (r.piece && !r.hit) {
          // Over what he has built first: the lab's own show of it, then a hop and on into the tower.
          const reach = FINISH / r.v, f = e - reach;
          if (f < 0) x = r.v * e;
          else if (f < TAIL[r.piece]) {
            const at = after(r.piece, { speed: r.v / SCALE, rate: 0.9, thing: r.id, lane: { thing: r.id }, side: -1, first: true }, f);
            x = at.x; p.set(at.x, at.y + (r.h - HALF[r.id]), at.z); r.last = p.clone();
            if (at.mark && at.mark !== solo.mark) { solo.mark = at.mark; play(HEARD[at.mark] || "tap", { gain: 0.55 }); if (at.mark === "float" || at.mark === "sink") bits.spark(p.clone(), 14, { color: "#8fdcff" }); }
          } else {
            const j = min(1, (f - TAIL[r.piece]) / 0.55), to = TOWER - BLOCK - r.h;
            x = r.last.x + (to - r.last.x) * j; p.set(x, r.last.y + (r.h - r.last.y) * j + sin(PI * j) * 1.5, r.last.z * (1 - j));
            if (j >= 1) { r.piece = ""; r.t = r.t1 + 100; r.v = max(r.v, 6); r.past = 0; }
          }
          speed = r.v;
        } else if (r.past !== undefined) { r.past += dt; const k_ = min(1, r.past / 0.7); x = TOWER - BLOCK - r.h + 2.6 * (1 - (1 - k_) ** 2); speed = k_ < 1 ? r.v * (1 - k_) : 0; }
        else { x = rolled(r, e); speed = max(0, r.v - r.brake * e); }
        if (!r.piece) p.set(x + r.h * sin(r.a) * max(0, 1 - x / 0.4), r.h + 0.01, 0);
        gone_ = r.way + x;
      }
      solo.dist = gone_ / r.h;
      solo.spin.rotation.z = turns_ && r.id !== "truck" && r.id !== "egg" ? -solo.dist : 0;
      if (r.id === "egg" && !hatched) solo.spin.rotation.z = -solo.dist * 0.8 + sin(solo.dist * 2) * 0.1;
      if (r.id === "truck") for (const m of solo.axles) m.rotation.z = -gone_ / (0.34 * big());
      if (THINGS[r.id].walks && speed > 0.1) solo.spin.rotation.x = sin(r.t * 16) * 0.14;
      loop?.set({ gain: speed > 0.3 ? 0.5 : 0.05 });
      const own = OWN[r.id];
      solo.bob = 0;
      if (own && speed > 0.6 && !r.piece) {
        const n = floor(r.t / own[0]);
        if (n !== r.beat) { r.beat = n; play(own[1], { gain: 0.4 }); }
        if (r.t >= r.t1) solo.bob = abs(sin((PI * r.t) / own[0])) * own[2] * min(1, speed / 3);
      }
      if (mode === "crash") {
        if (!r.hit && !r.piece && x >= TOWER - BLOCK - r.h) { r.hit = true; hush(); smash(max(4, speed)); arrive(r); }
        if (r.hit && (r.past !== undefined ? r.past > 1.9 : r.t - r.t1 > r.v / r.brake + 1.1)) crashed();
      } else if (r.t - r.t1 >= r.v / r.brake) stopped();
    }
    /** At the crash: the egg breaks open, the robot unfolds. */
    function arrive(r) {
      if (r.id === "egg") { hatched = 0.001; solo.spin.visible = false; shell.top.visible = shell.bottom.visible = shell.baby.visible = true; play("crack", { gain: 0.8 }); }
      if (r.id === "truck") { rode = 0.001; play("horn", { gain: 0.6 }); play("dino", { gain: 0.6, rate: 1.6 }); }
    }
    /** At the crash the rider jumps high, turns round twice and lands on the roof again. */
    function riding(dt) { rode += dt; const u = min(1, rode / 1.1); shell.baby.position.y = 0.72 + sin(PI * u) * 1.3; shell.baby.rotation.y = -0.6 + u * PI * 4; if (u >= 1) rode = 0; }
    function hatching(dt) {
      hatched += dt; const u = min(1, hatched / 0.8), pop = ease.back(min(1, hatched / 0.5));
      shell.top.position.set(-0.5 * u, sin(PI * u) * 1.1 - 0.1 * u, -0.45 * u); shell.top.rotation.set(-1.6 * u, 0, 1.4 * u); shell.bottom.position.set(0.1 * u, 0, 0.4 * u); shell.bottom.rotation.set(1.2 * u, 0, 0);
      shell.baby.scale.setScalar(max(0.01, pop * 0.9)); shell.baby.position.y = -HALF.egg + sin(PI * min(1, hatched / 0.6)) * 0.3;
      shell.baby.rotation.y = -0.9 + (hatched > 0.7 && hatched < 1.6 ? sin(hatched * 34) * 0.3 : 0); // It shakes itself.
      if (hatched > 0.75 && hatched - dt <= 0.75) play("dino", { gain: 0.6, rate: 1.5 });
    }
    const unfold = async () => { if (thing[0] !== "robot") return void pip.cheer(); pip.open.to = 1; pip.turn.to = 0.6; pip.roll = 0; play("servo", { gain: 0.6 }); await film.wait(0.5); if (!gone) pip.cheer(); };
    async function crashed() {
      run = null; phase = "cheer"; turns++; done();
      const t = turns, on = () => !gone && turns === t;
      await unfold(); await film.wait(1.6); if (!on()) return;
      await rebuild(); if (!on()) return;
      rounds ? next() : rollRound(); // The first crash asks nothing; after it come the goals.
    }
    async function stopped() {
      solo.bob = 0; const n = row.base + k, x = stoneX(k), right = n === want;
      hush(); run = null; phase = "cheer"; const t = ++turns, on = () => !gone && turns === t;
      solo.open.to = 0; marked.visible = !right; marked.position.set(x, 0.08, 0.85);
      play("wood-down", { gain: 0.7 }); bits.spark(V(x, 0.4, 0.5), 8);
      say(numbers(n)[0]); if (thing[0] === "robot") unfold();
      if (right) {
        done();
        if (kind === 0) { dong.kick(9); play("bell", { gain: 1, rate: 0.45 }); play("boom", { gain: 0.3 }); }
        if (kind === 1) { wake.to = 1; wake.kick(5); shut.visible = false; open.visible = true; play("dino", { gain: 0.8 }); }
        if (kind === 2) { drop.to = 1; play("swish", { gain: 0.7 }); }
        bits.spark(V(x, 1.8, -1.2), 18); if (thing[0] !== "robot") pip.cheer(); solo.hop.kick(6);
        const third = task.hit(); await film.wait(1.3); if (!on()) return;
        play("sparkle"); if (third) await goal.add(V(x, 1.5, -1.2)); await film.wait(0.9); if (!on()) return;
        next(); return;
      }
      if (task.miss() >= 2) task.give();
      await film.wait(1); if (!on()) return;
      say(n < want ? "A little higher!" : "A little lower!"); (n < want ? presses[0] : presses[1]).kick(-4);
      await film.wait(0.8); if (!on()) return;
      take(solo, thing[0], solo.body.position); phase = "wait";
    }

    // ---------- the race ----------
    function go(again) {
      const result = race(notch.map((n) => HEIGHTS[n]), rug, thing);
      const times = result.lanes.map((l) => l.arrival), best = min(...times);
      phase = "running"; for (const m of medals) m.visible = false; wipe(); turns++;
      for (const L of lanes) { L.open.to = 1; L.mark = ""; L.dist = 0; L.body.visible = true; fall[L.i].t = -1; tip[L.i].fill(0); }
      lay(0, true);
      const tail = max(...result.lanes.map((l) => (isFinite(l.arrival) ? l.arrival + TAIL[piece] * (again ? SLOW : RATE) : l.duration + 0.4)));
      run = { result, best, t: 0, rate: again ? SLOW : 0.9, slow: again, rang: false, end: tail, wait: 0.35 };
      play("gate", { gain: 0.5 });
      if (!result.winner) play("clunk", { gain: 0.7 }); // Neither gets anywhere: two bricks on a low board.
      if (result.winner) { loop = sound.loop("roll"); loop.set({ gain: 0.5, rate: again ? 0.6 : 1 }); }
      stage.look(again ? side : view);
    }
    function roll(dt) {
      if (run.wait > 0) { run.wait -= dt; return; }
      const r = run; r.t += dt * r.rate;
      let moving = false;
      for (const L of lanes) {
        const lane = r.result.lanes[L.i], id = thing[L.i], h = half(L), p = L.body.position;
        const roller = !(THINGS[id].slides || THINGS[id].walks) && id !== "truck";
        if (r.t < lane.arrival) {
          const s = sample(lane, r.t), l = long(L), from = start(L);
          if (s.on) onRamp(L, from + (s.s / lane.length) * (l - from), h + 0.03, p);
          else { const x = s.x * SCALE; p.set(x + h * sin(ang(L)) * max(0, 1 - x / 0.4), h + 0.01, L.z.x); }
          moving ||= s.speed > 0.02;
          L.dist = (s.gone * SCALE) / h;
          L.tilt.rotation.z = !roller && s.on ? -ang(L) : 0; L.spin.rotation.z = roller ? -L.dist : 0;
          for (const m of L.axles) m.rotation.z = -L.dist * 1.2;
          if (THINGS[id].walks && lane.walks && s.speed > 0.02) { L.spin.rotation.x = sin(r.t * 16) * 0.14; if (floor(r.t * 2.2) !== floor((r.t - dt * r.rate) * 2.2)) play("quack", { gain: 0.25, rate: 1.1 }); }
          if (lane.moves && floor(r.t / EVERY) !== floor((r.t - dt * r.rate) / EVERY)) dot(L.i, p, h + 0.02);
        } else {
          const speed = sample(lane, lane.arrival - 0.001).speed, first = lane.arrival <= r.best * 1.02;
          const u = (r.t - lane.arrival) / r.rate, at = after(piece, { speed, rate: r.rate, thing: id, lane, side: L.side, first }, u);
          const before = p.x;
          p.set(at.x, at.y + 0.01 + h - HALF[id], L.z.x + at.z); moving = true; L.tilt.rotation.z = 0;
          if (roller) { L.dist += abs(at.x - before) / h; L.spin.rotation.z = -L.dist; } else L.spin.rotation.z = 0;
          if (at.mark && at.mark !== L.mark) {
            L.mark = at.mark; play(HEARD[at.mark] || "tap", { gain: 0.55 });
            if (at.mark === "knock") fall[L.i].t = 0;
            if (at.mark === "float" || at.mark === "sink") { bits.spark(p.clone(), 14, { color: "#8fdcff" }); if (at.mark === "sink") play("splosh", { gain: 0.6 }); }
            if (at.mark === "land") bits.puff(p.clone().setY(0.1), 6, { size: 0.2 });
          }
        }
      }
      if (!r.rang && r.t >= r.best) {
        r.rang = true;
        for (const L of lanes) if (r.result.lanes[L.i].arrival <= r.best * 1.02) { L.swing.kick(9); L.hop.kick(6); bits.spark(V(FINISH, 1.6, L.z.x), 12); }
        play("bell", { gain: 0.8 });
      }
      loop?.set({ gain: moving && r.t < r.best ? 0.5 : 0.12 });
      if (r.t >= r.end) finish();
    }
    async function finish() {
      const r = run, again = r.slow; hush(); run = null; phase = "cheer"; stage.look(view);
      const winner = r.result.winner;
      won = winner === "blue" ? 0 : winner === "orange" ? 1 : winner ? 2 : null; show();
      if (won !== null) { const m = medals[0], [x, z] = SLOTS[won]; m.visible = true; m.position.set(x + (won === bet ? 0.75 : 0), 1.05, z); m.scale.setScalar(0.01); film.play(0.5, (t) => m.scale.setScalar(ease.back(t)), (t) => t); }
      if (again) return void r.then?.();
      const t = ++turns, on = () => !gone && turns === t;
      // Not asked: it has been seen, and his ramps are his again.
      if (!q || bet === null || won === null) { await film.wait(1.8); if (!on()) return; reset(); if (loose) loose = stage.time; if (q) lead?.again(); return; }
      const asked = q, right = bet === won, onward = () => (goal.n >= 3 ? star() : free());
      q = null; done();
      const third = right ? task.hit() : (task.miss(), false);
      if (right) { play("sparkle"); pip.cheer(); await say(why(asked)); if (!on()) return; if (third) await goal.add(medals[0].position.clone().setY(1.4)); await film.wait(1); if (on()) onward(); return; }
      pip.wave?.(); await say("Look again, slowly."); if (!on()) return;
      // Once more, slowly, from the side; a finger anywhere ends it.
      reset(); go(true);
      run.then = async () => { const t_ = ++turns, still = () => !gone && turns === t_; phase = "cheer"; await say(why(asked)); await film.wait(1.2); if (still()) onward(); };
    }
    /** The lanes as they were before they rolled. */
    function reset() { for (const L of lanes) { L.open.to = 0; L.dist = 0; L.mark = ""; fall[L.i].t = -1; } goHome(); for (const m of medals) m.visible = false; won = null; run = null; phase = "wait"; turns++; show(); }
    // What cannot be done just now still answers; while it all happens once more, any finger is enough of it.
    function no() { if (run?.slow) skip(); else play("knock", { gain: 0.4 }); }
    function skip() { const then = run.then; hush(); run = null; phase = "cheer"; stage.look(view); play("whoosh", { gain: 0.3 }); then?.(); }
    /** Three goals: the star flies to his robot, something stays in the garden for good, one more piece is his, and then a crash for joy. */
    async function star() {
      phase = "star"; done();
      const full = goal; keep.star("gus", "lab");
      const id = GIFTS.find((g) => !keep.own("lab").gifts.includes(g)); if (id) keep.gift("lab", id);
      const had = got(); if (had < PIECES.length - 1) keep.put("lab", "pieces", had + 1);
      await film.wait(0.3); if (gone) return;
      play("tada", { gain: 0.6 }); say("A star!");
      await full.give(() => pip.where()); if (gone) return;
      pip.star(); pip.cheer(); if (Cheer.wild()) bits.paper(V(FINISH, 3, 0), 30);
      if (id) {
        const m = gifts[id], [x, y, z] = GIFT_AT[id];
        stage.look({ at: [x * 0.8, max(1.4, y * 0.7), z * 0.8], h: view.h * 0.62, w: view.w, yaw: view.yaw, pitch: view.pitch * 0.7 });
        await film.wait(0.9); if (gone) return;
        m.visible = true; play("grow", { gain: 0.8 }); bits.spark(V(x, y + 1.2, z), 24);
        await film.play(0.8, (t) => m.scale.setScalar(max(0.01, ease.back(t))), (t) => t); await film.wait(1.2); if (gone) return;
      }
      full.close(); hang(); rounds = 0; turns++;
      // The new piece is put in for him, so that he sees what he got.
      if (had < got()) { piece = PIECES[got()]; save(); }
      crashRound(); if (had < got()) { builder.userData.hop = 1; bits.spark(V(MIDDLE.dominoes[0], 0.8, 0), 14); }
    }

    // ---------- his finger ----------
    const hidden = (o) => () => !o.visible;
    // The little knob: where the hand points and where he pulls.
    const knob = () => arm.localToWorld(V(0, 1.14, 0)), leverShape = ghost(base, arm), middle = (o, y) => () => o.position.clone().setY(o.position.y + y);
    for (const L of lanes) {
      // The wheel cranks the ramp: pulled up or down, or a tap for one click higher.
      let at = 0, went = false;
      const level = () => (two() ? notch[L.i] : k);
      const down = () => { if (busy()) return void no(); at = level(); went = false; L.turn.kick(2); say("Wheel"); };
      // Up or right is more, down or left is less; the first click comes as soon as it is a pull.
      const move = (p) => { if (busy()) return; const x = p.x - p.from[0], y = p.from[1] - p.y; if (hypot(x, y) >= 14) went = true; if (!went) return; const v = abs(x) > abs(y) ? x : y; crank(L, at + (abs(v) < 9 ? 0 : (v < 0 ? -1 : 1) * max(1, round(abs(v) / 40)))); };
      add({ ...drawnAs(ghost(L.wheel), () => V(topX(L) - wheelX(L), 0.68, L.z.x + wheelZ(L) * L.root.scale.z)), off: () => !L.root.visible || !L.wheel.visible || (two() && settle > 0.2), down, move, up: (p, his) => { if (his && went) used("wheel"); }, tap: () => { if (busy() || went) return; crank(L, two() ? (notch[L.i] + 1) % HEIGHTS.length : (k % row.steps) + 1); used("wheel"); } });
      // The rug on the board: pulled or touched, the next one rolls out. Alone on the numbers it stays wood, so that as many blocks always go as far.
      let drawn = 0;
      const nextRug = () => RUGS[(RUGS.indexOf(rug[L.i]) + 1) % RUGS.length];
      const along = (p) => { const [ax, ay] = stage.spot(onRamp(L, 0, 0.05)), [bx, by] = stage.spot(onRamp(L, long(L), 0.05)); return clamp(((p.x - ax) * (bx - ax) + (p.y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2), 0.05, 1); };
      add({
        ...drawnAs(ghost(L.rug, L.board.children[0]), () => onRamp(L, long(L) * 0.66, 0.05)), off: () => !two() || !loose || !L.root.visible,
        // Pulled, the roll goes where his finger is along the board; let go, the next rug rolls out from there.
        down: () => (drawn = 0),
        move: (p) => { drawn = max(drawn, hypot(p.x - p.from[0], p.y - p.from[1])); if (drawn < 14 || busy() || !two() || L.covering) return; L.held = true; L.unroll = along(p); },
        up: (p, his) => {
          if (!L.held) return; L.held = false;
          if (his && !busy() && two()) { const n = nextRug(); cover(L, n); return void say(RUG_NAME[n]); }
          const was = L.unroll; L.covering = true; film.play(0.25, (t) => (L.unroll = mix(was, 1, t)), (t) => t).then(() => (L.covering = false));
        },
        tap: () => { if (busy()) return void no(); const n = nextRug(); cover(L, n); say(RUG_NAME[n]); },
      });
      // The thing on the ramp: asked, it is what he says will be first; else it answers for itself.
      add({ ...drawnAs(() => L.body, () => L.body.position), first: true, off: () => !L.body.visible || !!run || L.flying || phase === "cheer" || (thing[L.i] === "robot" && !two()), tap: () => {
        if (two() && q && !busy()) return void choose(L.i);
        L.hop.kick(5); play(TOY[thing[L.i]], { gain: 0.7 }); say(THINGS[thing[L.i]].name);
      } });
      add({ ...drawnAs(() => L.bell, middle(L.bell, -0.25)), off: () => !L.bell.visible || !!q || busy() || !dotted[L.i], tap: () => { L.swing.kick(8); play("bell", { gain: 0.6, rate: L.i ? 1 : 1.12 }); say("Bell"); if (!busy() && dotted[L.i]) { go(true); run.then = () => reset(); } } });
      // What stands after the line.
      add({ ...drawnAs(() => L.built, () => V(MIDDLE[piece][0], MIDDLE[piece][1], two() ? L.z.x : 0)), off: () => !L.built.visible || !!q, tap: () => { if (busy()) return; L.grow.kick(3); play(piece === "water" ? "splash" : "boing", { gain: 0.6 }); say({ loop: "Ring", jump: "Track", bend: "Track", water: "Tub", funnel: "Cup" }[piece]); } });
    }
    add({ ...drawnAs(() => builder, middle(builder, 0.45)), off: hidden(builder), tap: () => { if (busy()) return void no(); construct(); } });
    add({ ...drawnAs(() => plus, middle(plus, 0.25)), small: true, off: hidden(plus), tap: () => nudge1(1) });
    add({ ...drawnAs(() => minus, middle(minus, 0.25)), small: true, off: hidden(minus), tap: () => nudge1(-1) });
    // The shelf: a tap sends it up a ramp, or he carries it there himself.
    let carried = null, turnAbout = 0;
    for (const s of stock) add({
      ...drawnAs(() => s.m, () => s.m.position), off: () => !shelf.visible,
      down: (p) => { if (busy()) return void no(); carried = { s, went: 0 }; held.geometry = kit[s.id]; held.scale.setScalar(big()); held.position.copy(s.m.position); s.hop.kick(3); say(THINGS[s.id].name); },
      move: (p) => { if (!carried) return; carried.went = max(carried.went, hypot(p.x - p.from[0], p.y - p.from[1])); if (carried.went > 14) { held.visible = true; p.across(held.position); } },
      up: (p, his) => {
        const c = carried; carried = null; if (!c || busy()) return void (held.visible = false);
        let L = null;
        if (c.went <= 14) { if (his) L = two() ? lanes[(turnAbout = 1 - turnAbout)] : solo; }
        else if (his) { let d = 150; for (const o of two() ? lanes : [solo]) for (const f of [0.1, 0.5, 0.9]) { const sp = stage.spot(onRamp(o, long(o) * f, 0.4)), away = hypot(sp[0] - p.x, sp[1] - p.y); if (away < d) { d = away; L = o; } } }
        const from = (c.went <= 14 ? s.m : held).position.clone(); held.visible = false;
        if (L) { take(L, c.s.id, from); used("shelf"); } else if (c.went > 14) { held.visible = true; film.play(0.35, (t) => held.position.lerpVectors(from, c.s.m.position, ease.out(t)), (t) => t).then(() => (held.visible = false)); }
      },
    });
    add({ ...drawnAs(() => more, middle(more, 0.45)), off: hidden(more), tap: () => { page = (page + 1) % SHELF.length; more.userData.hop = 1; stocked(); for (const s of stock) s.hop.kick(3 + s.i); play("pop", { gain: 0.5 }); say("Box"); } });
    // His flag: pulled to one of the three places.
    let pulling = false, away = 0;
    add({ ...drawnAs(() => flag, middle(flag, 1.1)), off: () => !flag.visible || !!run,
      down: () => { pulling = !busy(); away = 0; flagAt.y.v = 3; },
      move: (p) => { if (!pulling) return; away = max(away, hypot(p.x - p.from[0], p.y - p.from[1])); const g = p.ground(0.9); if (away > 14 && g) { flagAt.x.set(clamp(g.x, TOP, 6)); flagAt.z.set(clamp(g.z, -4, 7)); flagAt.y.to = 0.8; } },
      up: (p, his) => {
        flagAt.y.to = 0; if (!pulling) return; pulling = false;
        if (away <= 14) { say("Flag"); play("flap", { gain: 0.5 }); flagAt.y.v = 6; return; }
        let slot = null, d = 120; SLOTS.forEach(([x, z], i) => { const s = stage.spot(V(x, 0.3, z)), m = hypot(s[0] - p.x, s[1] - p.y); if (m < d) { d = m; slot = i; } });
        if (his && slot !== null) { choose(slot); used("flag"); } else if (bet === null) goHome(); else { const [x, z] = SLOTS[bet]; flagAt.x.to = x; flagAt.z.to = z; }
      },
    });
    SLOTS.forEach(([x, z], i) => add({ ...drawnAs(() => pads[i], () => V(x, 0.1, z)), off: () => !pads[i].visible || !q || busy(), tap: () => choose(i) }));
    add({ ...drawnAs(leverShape, knob), off: () => !arm.visible, down: () => (away = 0), move: (p) => { const x = p.x - p.from[0], y = p.y - p.from[1]; if (away || y <= 0 || hypot(x, y) < 14) return; away = 1; lever(); }, tap: () => lever() });
    const prized = () => [gong, dino, net][kind];
    add({ ...drawnAs(prized, () => (kind === 2 ? hoop.getWorldPosition(V()) : V(prize.position.x, kind ? 0.6 : 1.3, prize.position.z))), off: () => !track.visible || busy(), tap: () => {
      if (kind === 0) { dong.kick(4); play("bell", { gain: 0.5, rate: 0.5 }); say("Gong"); }
      if (kind === 1) { wake.kick(3); play("snore", { gain: 0.6 }); say("Dinosaur"); }
      if (kind === 2) { drop.kick(2); play("swish", { gain: 0.5 }); say("Net"); }
    } });
    add({ at: () => goal.where(), shape: () => goal.body, box: () => { const u = stage.per(goal.where()) * 0.65 * goal.group.scale.x; return [u, u]; }, off: () => goal.y.x > 0.3 || (two() && !!q), tap: () => { goal.swing.kick(0.7); play("ting", { gain: 0.5 }); say("Star"); } });
    add({ ...drawnAs(() => rig.group, middle(rig.group, 0.45)), off: () => { if (!rig.group.visible) return true; const [x, y] = stage.spot(rig.group.position); return x < 36 || y < 92 || x > stage.wide - 36 || y > stage.high - 36; }, tap: () => { live.touch(); flit(); play("peep", { gain: 0.5 }); say("Bird"); } });
    its.shape = () => pip.group; its.box = () => around(stage, pip.group, its.at());
    // Beside everything: it ends the slow one; on a stone of the row its number is said.
    touch.rest = { tap: (p) => {
      if (run?.slow) { skip(); return true; }
      if (!track.visible) return false;
      for (let i = 1; i <= row.steps; i++) { const at = V(stoneX(i), 0.1, 0), s = stage.spot(at); if (hypot(s[0] - p.x, s[1] - p.y) > 30) continue; play("tap", { gain: 0.6 }); bits.spark(at.setY(0.3), 6); say(numbers(row.base + i)[0]); return true; }
      return false;
    } };

    // ---------- every picture ----------
    let nudge = 3;
    const tick = (dt, time) => {
      const now = `${stage.wide} ${stage.high}`;
      if (now !== screen) { const first = !screen; screen = now; layout(first); }
      if (settle > 0) { settle -= dt; sky.place(); }
      puffs.forEach((o, j) => (o.position.x = CLOUDS[j][0] + sin(time * 0.035 + j * 2) * 5)); clouds.follow();
      sails.rotation.z -= dt * 0.6;
      if (!live.flying && (sit -= dt) <= 0 && !stage.calm) flit();
      if (live.flying) awake = 1.5;
      if ((awake -= dt) > 0) live.step(dt, 1); else rig.rest(true);
      if (run) run.solo ? roll1(dt) : roll(dt);
      // Never ramps with nothing to do: with no question and no free moment, they are his.
      if (two() && phase === "wait" && !q && !loose) free();
      if (loose && phase === "wait" && !touch.held && stage.time - max(loose, touch.last) > LOOSE) { loose = 0; next(); }
      if (fallen) tumble(dt);
      if (hatched) hatching(dt);
      if (rode) riding(dt);
      for (const L of lanes) {
        L.h.step(dt); L.open.step(dt); L.turn.step(dt); L.z.step(dt); L.run.step(dt);
        const still = abs(L.h.x - L.h.to) < 0.004 && abs(L.h.v) < 0.02 && abs(L.z.x - L.z.to) < 0.004 && abs(L.run.x - L.run.to) < 0.004 && !L.covering && !L.held && abs(L.open.x) < 0.004 && abs(L.open.to) < 0.5 && abs(L.turn.x) < 0.01 && abs(L.turn.v) < 0.05;
        if (!still) { if (L.rest.one) unweld(L.rest); shape(L); if (L === solo) count(); }
        else if (!L.rest.on) { L.h.set(L.h.to); L.z.set(L.z.to); L.run.set(L.run.to); shape(L); if (L === solo) count(); if (L.root.visible) { L.rest.rest(true); if (L.rest.one) L.rest.one.userData.name = "Track"; } }
        const hop = L.hop.step(dt);
        if (!run && !L.flying && phase === "wait") place(L);
        L.spin.position.y = max(0, hop * 0.12) + (L.bob || 0);
        L.bell.rotation.x = L.swing.step(dt) * 0.09;
        L.built.scale.setScalar(max(0.05, L.grow.step(dt)));
      }
      // His robot, when it is what rolls: a ball at the top and on the way, itself again at the end.
      if (thing[0] === "robot" && !two()) {
        const p = solo.body.position, s = 1.2 * 1.15;
        if (pip.open.to < 0.5) { pip.group.scale.setScalar(s); pip.group.position.set(p.x, p.y - 0.4 * s + solo.spin.position.y, p.z); pip.turn.to = PI / 2; pip.roll = solo.dist; }
      }
      lay(dt);
      for (const s of stock) { const h = s.hop.step(dt); s.m.position.y = s.y + max(0, h * 0.14); }
      for (const b of [builder, more]) { b.userData.hop = max(0, (b.userData.hop || 0) - dt * 2.5); b.position.y = sin(PI * b.userData.hop) * 0.4; }
      plus.position.y = min(0, presses[0].step(dt) * 0.06); minus.position.y = min(0, presses[1].step(dt) * 0.06);
      // His flag: it stands, flutters, and hops when it waits for him.
      flag.position.set(flagAt.x.step(dt), max(0, flagAt.y.step(dt) * 0.3), flagAt.z.step(dt));
      flag.rotation.y = sin(time * 2.3) * 0.18;
      if ((nudge -= dt) <= 0) { nudge = 2.8; if (phase === "wait") { pull.v = 1.6; stock[floor(Math.random() * 3)].hop.kick(1.8); } }
      arm.rotation.z = pull.step(dt);
      disc.rotation.x = dong.step(dt) * 0.12;
      const w = wake.step(dt), snooze = kind === 1 && wake.to === 0 ? sin(time * 2.2) * 0.035 : 0;
      dino.rotation.y = -0.45 - w * 0.9; dino.rotation.x = 0; dino.position.y = max(0, w) * 0.15 + abs(sin(time * 9)) * (wake.to ? 0.25 : 0);
      sleeper.scale.y = 1 + snooze;
      const d = drop.step(dt), over = 2.5 + sin(time * 1.6) * 0.06;
      hoop.position.set(0, over + (half(solo) * 0.6 - over) * d, 0.3 + 1.6 * clamp(d * 1.3, 0, 1)); hoop.rotation.z = (1 - d) * sin(time * 1.6) * 0.1;
      there.rotation.y = time * 0.6;
      for (const m of medals) if (m.visible) { m.rotation.y = (view?.yaw || 0) + sin(time * 1.5) * 0.4; m.position.y = 1.05 + sin(time * 2) * 0.08; }
      if (gifts.kite.visible) { gifts.kite.position.set(GIFT_AT.kite[0] + sin(time * 0.7) * 0.5, GIFT_AT.kite[1] + sin(time * 1.1) * 0.25, GIFT_AT.kite[2]); gifts.kite.rotation.z = sin(time * 0.9) * 0.2; }
      if (gifts.balloon.visible) gifts.balloon.rotation.z = sin(time * 0.8) * 0.06;
    };
    enter("crash");
    stage.show({ group, light: { ...day.light, shade: 11 }, round: ROUND, sky });
    tick(0.001, stage.time); stage.steps.add(tick);
    pip.look(V(-2, 1, 0));
    if (goal.n >= 3) star(); else crashRound();
    return {
      see: () => ({ mode, phase, q, bet, k, want, row, notch: [...notch], rug: [...rug], thing: [...thing], piece, goal, lanes, stock, gifts, blocks, fallen, spot: (p) => stage.spot(p), slots: SLOTS, lever: leverPoint(), loose: !!loose, plus: up(plus.position), minus: up(minus.position), more: more.position.clone().setY(0.45), stone: (n) => V(stoneX(n - row.base), 0.1, 0), flag, slow: !!run?.slow }),
      close() { gone = true; done(); hush(); save(); stage.steps.delete(tick); for (const f of off) f(); touch.rest = null; goal.close(); pip.close(); },
    };
  },
};
