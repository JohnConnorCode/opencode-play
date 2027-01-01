/* The robot workshop. One big robot that he folds and unfolds with his own hands: Gus, or whichever of his robots he chose (robots/all.js). Nothing is locked, nothing has to be read or heard first.
   In free play their four faces stand there: one touch, and the one who is there drives out through the door and the other one rolls in (the page is opened anew behind the closed gate).
   Beside him: the big lever (all of him at once, back and forth) and the crate with the star: the next job. Each job has three steps, and each step brings a third of the star; the full star goes onto the robot and stays.
   From the world the first job begins immediately. In free play the crate comes when he has unfolded Gus once. The first time, every job shows its first step itself, and he can take over at any moment.
   The first stars bring presents that stay: for Gus a siren, paint, a jet pack, rocket hands, and gold for the paint pot (robots/extras.js). The next one hangs dark below the star, so he sees what he works for. The first three stars sit on the chest, every one after them sticks somewhere on the robot.
   Behind the door stands a round gate with the next place in it: one touch, and he drives out (games/drive.js). Every second box leads there too.
   Jobs: workshop-read.js (what does he need?), workshop-spell.js (what shall he do?), workshop-count.js (how many bolts?). They get one world, w, and give back nothing: a job is over when its star is full.
   Sounds: servo (loop: an electric motor under load), click, lock (steel slides in), stomp (a heavy foot, dust), clunk, pop, grab (a hand on tin), creak (a hinge gives a little), ratchet, power (he wakes up: three warm rising tones), horn (two-tone truck horn), hiss (air brakes), lever, crate, wood (wood knocks), ding (a third of the star), star (the whole star), thud. */
import { Color, Group, Mesh, Vector3 } from "../engine/three.js";
import { Spring, clamp, ease, mix } from "../engine/move.js";
import { Robot } from "../engine/robot.js";
import { Body } from "../engine/body.js";
import { Hands } from "../engine/hands.js";
import { Bits } from "../engine/bits.js";
import { Goal } from "../engine/goal.js";
import { Drive } from "../engine/drive.js";
import { robot as fetched } from "../robots/all.js";
import { COATS, extras } from "../robots/extras.js";
import { gate } from "./drive-gate.js";
import { next as nextPlace } from "./drive-places.js";
import { chest, cover, foot, paint, shadow, stick } from "./workshop-parts.js";
import { GAMES } from "../games.js";
import hall, { ahead as hallAhead } from "../places/workshop.js";

const NAMES = { gus: "Gus", rex: "Rex", dig: "Dig", zap: "Zap" };
// What each does when he is touched as a robot, one after the other: never the same twice running.
const TRICKS = { gus: ["muscles", "dance", "rock", "run", "spin"], rex: ["roar", "stomp", "kick", "clap", "dance"], dig: ["hole", "whirl", "dig", "rock", "clap"], zap: ["soar", "fire", "zip", "wave", "jump"] };
const YAW = 0.45, V = new Vector3(), JOBS = { read: () => import("./workshop-read.js"), spell: () => import("./workshop-spell.js"), count: () => import("./workshop-count.js") }, READY = ["read", "count", "spell"], // Each of them is played by a child alone, who only follows voice and hand (tests/next-workshop.mjs).
  OVER = Object.assign(new Error("left the game"), { left: true });

export default {
  id: "workshop", skills: ["read", "count", "spell"],
  ahead: (how, app) => Promise.all([fetched(app.keep, how.who), hallAhead()]),
  async open(app, how = {}) {
    const { stage, touch, sound, keep, film } = app, file = await fetched(keep, how.who), spec = Object.assign(file.default, { wear: file.wear }), id = spec.id, more = Math.max(0, spec.size[2] - 5.07), tricks = file.tricks || {}, S = stage.paint.solid, place = await hall(stage), robot = new Robot(spec, stage.paint), body = new Body(robot, film), bits = new Bits(stage), front = new Group(), drops = [];
    place.sing = (n, how) => sound.play(n, how);
    front.rotation.y = YAW; // Its x goes to the right on the screen, its z towards him: everything he plays with stands here.
    place.group.add(robot.group, front);
    robot.group.rotation.y = -0.32;
    stage.show(place);
    const x = extras(app, robot), own = keep.own(id), has = (g) => own.gifts.includes(g); x.wear();
    let fresh = !own.done && !keep.own("gus").done; // He has never seen one unfold.
    sound.ready("servo", "click", "lock", "stomp", "clunk", "pop", "grab", "creak", "power", "horn", "hiss", "ratchet", "lever", "crate", "truck", "brake", "whoosh", "stomp");

    // ---------- the lever and the crate ----------
    const solid = (part, up = front) => { const m = new Mesh(part.build(), S); m.castShadow = m.receiveShadow = true; up.add(m); return m; };
    const lever = solid(foot()), arm = solid(stick(), lever), crate = solid(chest()), lid = solid(cover(), crate), pot = solid(paint(COATS[1][0]));
    arm.position.set(0, 0.86, 0); lid.position.set(0, 0.79, -0.44); lever.userData.name = "Lever"; crate.userData.name = "Box";
    const bar = { x: new Spring(0, 2.6, 0.5), held: false }, knock = { y: new Spring(0, 2.4, 0.3), lid: new Spring(0, 2.2, 0.35) }, away = { lever: new Spring(0, 1.1, 0.8), crate: new Spring(fresh ? 1 : 0, 1.1, 0.8), pot: new Spring(has("paint") ? 0 : 1, 1.1, 0.8) }, splash = new Spring(0, 2.6, 0.35);
    const tall = () => stage.wide < stage.high;
    // Upright they stand in front of him, sideways beside him: always near a thumb, never over him. During a job they roll off to the sides.
    const lay = (dt) => { const a = tall() ? 1.02 : 2.95, b = tall() ? 4.35 : 1.9, k = tall() ? 0.8 : 1; const at = w.lever.at?.(), far = w.side() ? 13 : 5, out = away.lever.step(dt) * far; at ? lever.position.set(at[0] + out, at[1], at[2]) : lever.position.set(a + out, 0, b); crate.position.set(-a - away.crate.step(dt) * far, 0, b); const big = clamp(64 / (stage.per(front.localToWorld(V.set(-a, 0, b))) * 1.1), k, 1.1); lever.scale.setScalar(at ? at[3] : big); crate.scale.setScalar(big);
      const p = splash.step(dt), h = away.pot.step(dt); pot.visible = h < 0.98; tall() ? pot.position.set(0, h * 9, 5) : pot.position.set(-4.35, h * 9, 1.9); const c = tall() ? 0.72 : stage.high <= 560 ? 1.25 : 1; pot.scale.set(c * (1 - p * 0.1), c * (1 + p * 0.14), c * (1 - p * 0.1)); };
    const knob = () => arm.localToWorld(V.set(0, 0, 1.12)), size = (r) => { const c = stage.spot(V), d = stage.spot(V.addScaledVector(stage.camera.up, 1)); return r * Math.hypot(c[0] - d[0], c[1] - d[1]); };
    let job = null, pulled = null, swapping = false; // swapping: one robot goes and another comes.
    drops.push(touch.add({
      at: knob, shape: () => lever, off: () => swapping || away.lever.to > 0, reach: () => (knob(), size(2)),
      down: (p) => { bar.held = true; bar.from = p.y; bar.first = bar.x.x; hands.still = 0; sound.play("lever", { gain: 0.5 }); },
      move: (p) => { hands.still = 0; const far = (bar.from - p.y) / (Math.min(stage.high, 760) * 0.17); bar.x.to = job ? clamp(Math.abs(far)) : clamp(bar.first + far); if (Math.abs(bar.x.to - bar.first) > 0.04) { bar.moved = true; if (!job) hands.scrub(bar.x.to); } },
      up: () => { bar.held = false; const tap = !bar.moved, goal = tap ? (robot.whole === 1 ? 0 : robot.whole ? last : 1) : bar.x.to > bar.first ? (bar.x.to > 0.34 ? 1 : 0) : bar.x.to < 0.66 ? 0 : 1; bar.moved = false; if (job) { const yes = tap || bar.x.to > 0.35; bar.x.to = yes ? 1 : 0; if (yes) { pulled?.(); w.wait(0.7).then(() => job && !bar.held && (bar.x.to = 0)).catch(() => {}); } } else { last = goal; if (tap) hands.go(goal); else hands.scrub(null, goal); } },
    }));
    const lift = () => front.localToWorld(V.copy(crate.position).setY(0.55));
    drops.push(touch.add({ at: lift, shape: () => crate, off: () => swapping || away.crate.to > 0, reach: () => (lift(), size(1.2)), down: () => { hands.still = 0; knock.y.kick(1.4); knock.lid.kick(2.6); sound.play("crate", { gain: 0.8 }); }, tap: () => next() }));
    // The paint pot: always holds the next colour. One touch, and Gus has it.
    drops.push(touch.add({ at: () => front.localToWorld(V.copy(pot.position).setY(0.4)), shape: () => pot, off: () => !!job || swapping || away.pot.to > 0, reach: () => size(1), down: () => dip() }));
    const coats = () => COATS.length - (has("gold") ? 0 : 1);
    async function dip(n = (x.coat + 1) % coats()) {
      const c = new Color(COATS[n][0]), from = pot.getWorldPosition(new Vector3()).setY(0.75); hands.still = 0; splash.kick(3); sound.play("spray");
      for (let i = 0; i < 26; i++) { const to = robot.nodes.body.getWorldPosition(new Vector3()); to.x += (Math.random() - 0.5) * 2; to.y += (Math.random() - 0.5) * 2.4; const s = 0.42 + Math.random() * 0.14; bits.add({ kind: "drop", p: from.clone(), v: to.sub(from).divideScalar(s).setY(to.y / s + 4.5 * s), pull: 9, life: s, big: 0.07 + Math.random() * 0.06, c }); }
      dye((n + 1) % coats()); await w.wait(0.3); if (robot.whole === 1 && !body.busy) body.act("muscles"); await x.paint(n, { bits });
    }
    const dye = (n) => { pot.geometry.dispose(); pot.geometry = paint(COATS[n][0]).build(); };
    if (x.coat || own.coat) dye(((own.coat || 0) + 1) % coats());
    // His two lamps: the siren.
    for (const i of [0, 1]) drops.push(touch.add({ at: () => x.lamp(i), off: () => !!job || swapping || !has("siren"), reach: () => size(0.42), first: true, down: () => { hands.still = 0; x.siren(); } }));

    // ---------- the gate on the road behind the door: out to the beach, and back in again ----------
    const to = nextPlace(keep.own("gus").out), out = gate(to, S, 1.3); out.group.userData.name = "Gate"; out.group.traverse((o) => { if (o.geometry) { delete o.geometry.things; o.userData.how = "press"; } }); const road = { group: place.group, toys: [], floor: { size: 40, high: (a, z) => (z < -6 ? -0.07 : 0), grip: 1, mark: "#6d675e", dust: "#e8dcc4" } }; out.group.position.set(-3.5, -0.07, -13.4); out.group.rotation.y = 0.22; place.group.add(out.group);
    let drive = null, gone = false; const steer = () => (drive = new Drive(app, robot, { place: road, bits }));
    drops.push(touch.add({ at: () => out.group.localToWorld(V.set(0, 1.9, 0)), off: () => !!job || swapping || fresh || gone || !!drive, shape: () => out.group, reach: () => size(2.8), down: () => { hands.still = 0; out.open(); }, tap: () => leave() }));
    app.ahead("drive", { place: to });
    async function leave() {
      if (gone) return; gone = hands.off = place.clear = true; keep.put(id, "trip", own.jobs || 0); body.free(); sound.play("horn", { gain: 0.6 }); if (robot.whole) hands.go(0); away.lever.to = away.crate.to = away.pot.to = 1;
      const at = out.group.position; hands.face(Math.atan2(-2.6, -6.2)); await w.wait(1.5); while (robot.whole) await w.wait(0.1);
      steer(); drive.go(at, true); drive.shown.to = 0; while (robot.group.position.z > -11.6) await w.wait(0.05); out.open(); sound.play("whoosh"); await w.race(stage.iris.shut(out.group.localToWorld(V.set(0, 1.9, 0)))); app.go("drive", { place: to, from: "workshop" });
    }
    // Every second box leads out: somebody from over there jumps out of it and runs to the gate, and Gus drives after it (workshop-trip.js).
    async function trip() {
      gone = hands.off = place.clear = true; away.lever.to = away.pot.to = 1; knock.lid.to = 1.6; body.stop(); body.free();
      const go = () => { gone = false; knock.lid.to = 0; leave(); }; await (await w.race(import("./workshop-trip.js"))).default(w, { to, box: lift().clone(), gate: { position: out.group.position, open: out.open }, go });
    }
    // ---------- what happens when ----------
    let flown = 0, turn = 0;
    const stuff = { app, sound, film, stage, bits }, act = (n) => (tricks[n] ? tricks[n](body, stuff) : body.act(n));
    const hello = () => sound.say(id === "rex" ? "Rex!" : id === "zap" ? "Zap!" : id === "dig" ? "Dig!" : "Gus!");
    const steam = (name) => { const o = robot.nodes[name === "legs" ? "hips" : name === "head" ? "head" : "shoulder" + name.slice(-1)]; if (o) bits.puff(o.getWorldPosition(new Vector3()), 4, { color: "#ffffff", size: 0.22, wide: 1.1, up: 1.1 }); };
    // He is whole: a jump, so that his feet shake the floor, and then what only he does.
    async function finale() { body.jump(4.6); await w.wait(0.7); if (!job && !gone && !swapping && robot.whole === 1 && !body.busy) await spec.finale(body, stuff); }
    const hands = new Hands(app, robot, body, {
      pull(name, goal) { if (calm >= 12) sound.play("click", { gain: 0.9 }); steam(name); if (!goal) stage.jolt(0.35); if (name === "legs") { bits.puff(robot.group.position.clone().setY(0.1), goal ? 9 : 5, { wide: 2.4 }); if (!goal) sound.play("hiss", { gain: 0.5 }); } if (goal && robot.whole < 1) body.look(null); },
      whole(on) {
        if (on) sound.play("power", { gain: 0.8 });
        if (job) return;
        if (on) { finale().catch(() => {}); keep.put(id, "done", (own.done || 0) + 1); }
        else { body.squat.set(0); if (!gone && !swapping) { sound.play("horn", { gain: 0.7 }); sound.play("truck", { gain: 0.6 }); body.jump(3.2); } } // The engine starts, and he bounces on his wheels.
        place.watch?.(robot.group.position.clone().setY(3)); if (on && fresh) { fresh = false; w.wait(1).then(() => { away.crate.to = 0; sound.play("roll", { gain: 0.5 }); }); }
      },
      turned() { swung = true; },
      // Nothing there can go: he answers, with a little hop.
      stuck() { sound.play("horn", { gain: 0.4, rate: 1.25 }); if (!body.busy) body.jump(2.2); else body.squat.kick(1.6); },
      // A touch on him: he does something, each time the next thing. With the jet pack he flies, every other time; with rocket hands a touch on an arm lets that hand fly.
      tap(g) {
        if (job && w.tapped && !w.busy()) return void w.tapped();
        if (!job && robot.whole !== 1) return;
        if (job || body.busy) { sound.play("clunk", { gain: 0.35, rate: 1.2 }); return void body.squat.kick(1.6); }
        if (has("fist") && g.limb?.startsWith("arm")) return void x.fist(body, bits, g.limb.slice(-1));
        if (g.limb === "head" && has("siren")) x.siren();
        if (g.limb !== "head" && has("jet") && !(flown++ % 2)) return void x.flight(body, bits);
        act(TRICKS[id][turn++ % TRICKS[id].length]);
      },
    });
    // ---------- never left looking broken ----------
    // A part he lets go of runs to its nearer end at once, faster and faster, and drops in with a click. An arm, a leg or the head that he moved goes back.
    // Half a vehicle never stays either. He makes the robot himself: after four quiet seconds, and after eight, the next part shows that it can go.
    // Only after twelve does the robot finish itself, one part after the other with a click each, the way of his last pull.
    let last = 1, calm = 0, pause = 0;
    const motor = hands.pull.bind(hands), drop = (h, goal) => { const from = robot.t[h.name]; Object.assign(h, { held: false, scrub: false, sprung: false, goal, wait: 0, snap: { from, goal, at: 0, long: Math.min(0.46, 0.18 + 0.5 * Math.abs(goal - from)) } }); h.hum ||= sound.loop("servo", { gain: 0 }); };
    hands.pull = (h, dt) => { const s = h.snap; if (!s || h.held || h.goal !== s.goal) { h.snap = null; return motor(h, dt); } s.at = Math.min(1, s.at + dt / s.long); robot.t[h.name] = mix(s.from, s.goal, s.at * s.at); h.v = ((s.goal - s.from) * 2 * s.at) / s.long; h.hum?.set({ gain: 0.25, rate: 1.1 }); if (s.at < 1) return; h.snap = null; hands.end(h, s.goal); sound.play("click", { gain: 0.8 }); };
    hands.let = (h, tapped) => { h.held = false; if (hands.job) return drop(h, h.due || 0); last = h.first > 0.5 ? 0 : 1; if (tapped) { h.sprung = false; if (last) sound.play("horn", { gain: 0.5 }); hands.go(last); } else drop(h, robot.t[h.name] > 0.5 || h.sprung ? 1 : 0); }; // last: which way he pulled, however far he got.
    hands.leave = (g) => { sound.play("click", { gain: 0.6 }); if (g.limb.startsWith("arm")) body.grip[g.node.endsWith("L") ? 0 : 1].to = 0; hands.relax(g); body.squat.kick(0.8); };
    let touched = 0;
    const finish = (dt) => {
      const half = robot.whole > 0.001 && robot.whole < 0.999;
      calm = !half || job || gone || swapping || drive || bar.held || touch.held || touch.last !== touched ? 0 : calm + dt; touched = touch.last; // Counted from his last touch.
      if (calm < 12 || hands.busy) return void (pause = 0);
      const n = (pause += dt) > 0.25 && (last ? spec.pulls : [...spec.pulls].reverse()).find((n) => robot.t[n] !== last); if (n) hands.go(last, [n]);
    };
    // After his swipe has turned him, he comes round again, softly, to how he stood: after three quiet seconds.
    const home = hands.yaw;
    let swung = false;
    const turnBack = () => { if (swung && !gone && !drive && !touch.held && stage.time - touch.last > (job && w.busy?.() ? 0.3 : 3)) { swung = false; hands.face(job ? hands.way : home); } }; // In a job to how the job wants him, and at once when he is needed.

    // ---------- what to do now ----------
    // Said and shown by the guide (engine/guide.js), one thing at a time: while he is folded the lever, and Gus goes along a little way; when he stands there whole, the box. In a job the job says it.
    let aim = "", told = null, shown = false; const pulledTo = () => lever.localToWorld(new Vector3(0, 1.77, 0.65));
    const lead = () => {
      const now = job || gone || drive || swapping ? "" : robot.whole < 0.999 ? "lever" : "box"; if (now === aim) return; aim = now; told?.done(); told = null;
      if (now === "lever") told = app.guide.do({ say: "Pull the lever!", at: () => knob().clone(), to: () => pulledTo(), after: fresh ? 0.6 : 1.2, moves: (k) => { if (bar.held || job || gone) return void (shown = false); if (!shown && robot.whole > 0.001) return; if (k) { shown = true; hands.scrub(k * 0.27); } /* So far, and he is whole in the picture that holds still. */ else if (shown) { shown = false; hands.scrub(null, 0); } }, off: () => bar.held || body.busy });
      if (now === "box") told = app.guide.do({ say: "Open the box!", at: () => lift().clone(), after: 2.6, off: () => away.crate.x > 0.06 || body.busy || robot.whole < 0.999 });
    };

    body.landed = (hard) => { sound.play("stomp", { gain: clamp(hard / 6, 0.3, 1) }); stage.jolt(hard * 0.16); bits.puff(robot.group.position.clone().setY(0.08), 7, { wide: 2 }); };
    // The plate he stands on turns him, and only him. The empty background turns the room, and not him.
    const near = (p) => { let best = null, d = 1; for (const t of place.toys) { const s = stage.spot(t.at), k = Math.hypot(s[0] - p.x, s[1] - p.y) / (t.r * stage.per(t.at) + 10); if (k < d) { d = k; best = t; } } return best; }; // What moves in the hall behind him, as large as it is there.
    let plate = false, fast = false; const onPlate = (p) => { const q = p.ground(0), m = robot.group.position; return !!q && Math.hypot(q.x - m.x, q.z - m.z) < 2.8; };
    hands.eager = true;
    touch.rest = {
      down: (p) => { hands.still = 0; plate = !gone && !hands.off && onPlate(p); fast = hands.off && hands.under(p.x, p.y).length > 0; hands.turn(plate); },
      move: (p) => { hands.still = 0; if (plate) hands.swipe(p.dx); else if (!fast && Math.hypot(p.x - p.from[0], p.y - p.from[1]) >= 9) stage.sway.drag(p.dx, p.dy, stage); },
      up: () => { hands.turn(false); plate = false; },
      tap: (p) => { if (gone || swapping) return; const toy = near(p); if (toy) return void toy.tap(); const g = p.ground(0); if (g && !job) { body.look(g.setY(0.3)); w.wait(1.2).then(() => body.look(null)); } },
    };

    // ---------- a job ----------
    let left; const ended = new Promise((_, no) => (left = no)); ended.catch(() => {});
    const w = {
      app, id, lines: spec.lines, place, front, robot, body, hands, bits, over: false, view: null, white: new Color("#ffffff"),
      side: () => stage.wide / stage.high > 1.25, tall,
      race: (p) => Promise.race([p, ended]), wait: (s) => w.race(film.wait(s)), play: (s, f, c) => w.race(film.play(s, f, c)),
      run(f) { stage.steps.add(f); w.runs.add(f); return () => { stage.steps.delete(f); w.runs.delete(f); }; }, runs: new Set(),
      mesh(part, at) { const m = solid(part); m.position.set(...at); w.made.add(m); return m; }, made: new Set(),
      head: (y = 0.6) => robot.nodes.head.localToWorld(new Vector3(0, y, 0)),
      /** On top of his head, clear of his eyes: where hats and other things go. */
      crown: () => x.crown(),
      /** A soft ring of light round what is meant. at: gives its middle. Returns how to take it away. */
      wear: x.put, more, broad: Math.max(1.95, spec.size[0] * 1.25), high: (y) => y + more + (x.hat ? 0.85 : 0),
      /** What stands beside him in free play. */
      show() { away.lever.to = away.crate.to = 0; away.pot.to = has("paint") ? 0 : 1; },
      /** The first time in a job: it is shown, up to the first third of the star. */
      first: (name) => !keep.data.seen["gus:" + name], learnt: (name) => keep.once("gus:" + name),
      /** The hat was only borrowed: back into the box it goes. */
      async back() { const g = x.off(); if (!g) return; front.attach(g); knock.lid.to = 1.5; sound.play("whoosh", { gain: 0.5 }); await w.fly(g, () => lift().clone(), { size: 0.5, seconds: 0.6 }); g.removeFromParent(); knock.lid.to = 0; sound.play("crate", { gain: 0.6 }); },
      /** A third of the star, and how many are still missing: said only until he knows it. */
      async third(from, shown) { const n = w.goal.n; await w.goal.add(from, shown); if (shown) w.mine = true; else if (n < 2 && (own.jobs || 0) < 3) sound.say(n ? "One more!" : "Two more!"); },
      /** After the example, said in the moment he can begin and not before. */
      yours(after) { if (!w.mine) return; w.mine = false; Promise.resolve(after).then(() => w.over || sound.say("Now you!")).catch(() => {}); },
      thud(g) { sound.play("thud", { gain: 0.7 }); stage.jolt(0.4); bits.puff(g.getWorldPosition(new Vector3()).setY(0.08), 6); },
      /** Something flies on an arc to where to() says (in the world), and gets this big. */
      async fly(g, to, { size: s = 1, seconds = 0.7, high = 1.1, turn = 0 } = {}) { const a = g.position.clone(), k0 = g.scale.x, r0 = g.rotation.y; await w.play(seconds, (t) => { const k = ease.inOut(t); g.position.lerpVectors(a, g.parent.worldToLocal(to()), k); g.position.y += Math.sin(Math.PI * k) * high; g.scale.setScalar(mix(k0, s, k)); g.rotation.y = mix(r0, turn, k); }, (t) => t); },
      /** The lever is his "done": waits until he pulls it. */
      lever: { at: null, knob: () => knob().clone(), far: () => pulledTo(), come() { away.lever.to = 0; bar.x.to = 0; }, back() { bar.x.to = 0; }, go() { away.lever.to = 1; bar.x.to = 0; }, show() { bar.x.to = 1; sound.play("lever", { gain: 0.5 }); pulled?.(); }, pull: () => w.race(new Promise((yes) => (pulled = yes))), nudge() { bar.x.kick(-1.4); } },
    };
    async function next(lesson = false) {
      if (job || gone || swapping) return;
      pulled = null; if (robot.whole > 0 && robot.whole < 1) hands.go(1);
      const names = lesson ? ["read"] : how.jobs || READY, begun = names.find((n) => own.part?.[n]); if (!lesson && !begun && own.jobs && own.trip !== own.jobs && GAMES.drive.ready) return trip();
      const name = begun || names.find((n) => !own.stars.includes(n)) || names[(own.jobs || 0) % names.length];
      job = name; place.quiet(true); Object.assign(w, { name, busy: null, tray: null, now: null, q: null, pail: null, tapped: null }); place.clear = hands.job = true; hands.face(YAW - 0.12); away.lever.to = away.crate.to = away.pot.to = 1; body.stop(); body.free();
      try {
        const [m] = await w.race(Promise.all([JOBS[name](), w.wait(0.35)]));
        const goal = (w.goal = new Goal(app, { up: front, at: w.side() ? [-2.35, 5, 0.2] : [1.5, 5.35, 0], size: w.side() ? 1.1 : 0.86, bits, of: [id, name] })), present = (spec.gifts || []).find((g) => !has(g)), dark = present && new Mesh(shadow(present).build(), S); if (dark) { dark.position.set(0, -1.02, 0); goal.body.add(dark); }
        await m.default(w);
        const n = keep.stars(id); keep.star(id, name); keep.put(id, "jobs", (own.jobs || 0) + 1);
        body.look(() => goal.where()); sound.say(spec.lines.star); await w.race(goal.give(() => x.where(n)));
        x.stars(); sound.play("lock"); body.squat.kick(1.6); body.look(null); bits.paper(w.head(0.8), 30);
        await w.race(body.act("cheer")); if (dark) { w.bits.spark(dark.getWorldPosition(new Vector3()), 12); dark.visible = false; } goal.leave(); w.back().catch(() => {}); await w.wait(0.5); goal.close();
        if (present) await w.race(give(present));
      } catch (e) { if (e !== OVER) throw e; return; }
      for (const m of w.made) { m.removeFromParent(); m.geometry.dispose(); } w.made.clear(); for (const f of w.runs) stage.steps.delete(f); w.runs.clear();
      w.view = null; w.goal = null; job = null; place.quiet(false); place.clear = hands.job = false; hands.still = 0; bar.x.to = robot.whole; w.show(); knock.lid.kick(2);
    }

    // A present: it comes, he sees what it does, and from now on it is there to be used.
    async function give(name) {
      w.view = null;
      if (name === "siren") { for (const l of x.lamps()) { l.scale.setScalar(0.01); w.play(0.5, (t) => l.scale.setScalar(ease.back(t))); } sound.play("pop"); sound.say(spec.lines.siren); bits.spark(w.head(0.4), 12, { color: "#6fc0ff" }); keep.gift(id, name); await x.siren(2.6); }
      if (name === "paint") { away.pot.to = 0; sound.say("New paint!"); keep.gift(id, name); await w.wait(0.75); sound.play("thud", { gain: 0.6 }); splash.kick(3); await w.wait(0.7); await dip(1); }
      if (name === "jet") { x.pack(); sound.play("lock"); sound.say(spec.lines.fly); bits.puff(robot.nodes.body.getWorldPosition(new Vector3()), 8); keep.gift(id, name); await w.wait(1); flown = 1; await x.flight(body, bits); }
      if (name === "fist") { sound.say("Rocket hands!"); bits.spark(robot.nodes.handL.getWorldPosition(new Vector3()), 8); bits.spark(robot.nodes.handR.getWorldPosition(new Vector3()), 8); keep.gift(id, name); await w.wait(0.7); await x.fist(body, bits, "L"); await x.fist(body, bits, "R"); }
      if (name === "gold") { away.pot.to = 0; const n = COATS.length - 1; dye(n); sound.say("Gold paint!"); keep.gift(id, name); await w.wait(0.9); await dip(n); }
    }

    // ---------- his other robots ----------
    const row = app.ui.faces(Object.entries(NAMES).map(([who, label]) => ({ id: who, label, picture: `home/pictures/face-${who}.webp`, on: () => pick(who) })), id);
    const wheels = Object.keys(spec.nodes).filter((n) => spec.nodes[n].wheel), roll = (far) => { for (const n of wheels) robot.nodes[n].spin = far / 0.45; };
    // The one who is there folds up, honks and drives out through the door; behind the closed gate the workshop opens again with the other one.
    async function pick(who) {
      if (swapping || job || gone || drive) return;
      hands.still = 0;
      if (who === id) { sound.play("horn", { gain: 0.5 }); hello(); if (robot.whole === 1 && !body.busy) body.jump(2.6); else body.squat.kick(2); return; }
      swapping = hands.off = true; row.mark(who); body.stop(); body.free(); body.look(null); sound.play("horn", { gain: 0.6 });
      for (const h of Object.values(hands.p)) { h.hum?.stop(); Object.assign(h, { held: false, scrub: false, goal: null, hum: null, v: 0 }); }
      if (robot.whole) { const from = { ...robot.t }; sound.play("clunk"); await w.play(0.45, (t) => { for (const n in from) robot.t[n] = from[n] * (1 - t); }); sound.play("lock"); }
      const y0 = hands.yaw; hands.face(Math.atan2(-2.6, -6.2)); const y1 = hands.to; hands.to = null; hands.spin = 0;
      let shut = null; sound.play("whoosh");
      await w.play(0.75, (t) => { const far = 9 * t * t; hands.yaw = mix(y0, y1, ease.out(clamp(t * 2.5))); robot.group.position.set(-0.39 * far, 0, -0.92 * far); roll(far); if (t > 0.45) shut ||= stage.iris.shut(robot.group.position.clone().setY(1.5)); }, (t) => t);
      await w.race(shut); app.go("workshop", { who, from: "row" });
    }
    // The new one rolls in from the other side, brakes, bounces and says his name.
    async function arrive() {
      swapping = hands.off = true;
      const home = hands.yaw, way = Math.atan2(-Math.cos(YAW), Math.sin(YAW));
      sound.play("truck", { gain: 0.6 });
      await w.play(0.85, (t) => { const far = 10 * (1 - ease.out(t)); robot.group.position.set(Math.cos(YAW) * far, 0, -Math.sin(YAW) * far); hands.yaw = mix(way, home, ease.inOut(clamp(t * 2 - 1))); roll(-far); }, (t) => t);
      swapping = hands.off = false; hands.still = 0; sound.play("brake", { gain: 0.6 }); body.lean[0].kick(1.6); body.squat.kick(3.2); stage.jolt(0.5); bits.puff(robot.group.position.clone().setY(0.1), 9, { wide: 2.4 }); hello();
    }

    // ---------- the camera: always all of him, from a truck to a robot with his arms up ----------
    const push = new Spring(0, 0.8, 1), room = new Spring(0, 1.6, 1), flat = () => stage.wide > stage.high && stage.high <= 560; // flat: a phone held sideways, where the faces stand at the top (app.css).
    let was = 0, changing = 0, faces = true, seen = null;
    const faced = () => (job || gone || drive ? 0 : flat() ? 94 : clamp(stage.wide * 0.205, 68, 96) + 36);
    const soon = (n) => { const h = hands.p[n]; return Math.max(robot.t[n], h.goal ?? (h.held ? h.want : 0)); }; // Where this part is going: he unfolds faster than a picture can back away, so it starts with him, and comes closer only when he is folded.
    const frame = (now) => {
      stage.room.top = flat() ? room.x : 0; stage.room.bottom = Math.max(tall() ? 32 : 8, flat() ? 0 : room.x); // Nothing to touch along the lower edge, and nothing under the faces.
      const v = w.view?.(); if (v) return stage.look(stage.fit(v.see, { yaw: YAW, pitch: v.pitch }), now);
      if (shown && !now && soon("legs") < 0.6) return stage.look(seen); // While the hand shows the lever the picture holds still: what it points at stays where he reaches.
      const k = ease.inOut(clamp(soon("legs") * 0.72 + soon("head") * 0.28)), b = mix(2.05 + Math.max(0, spec.size[0] - 1.35) * 0.66, Math.max(has("jet") ? 2.36 : 0, 1.75 + (spec.size[1] - 1.56) * 0.8), k), fly = body.aloft != null ? 1 : body.wide || 0, leap = body.aloft != null || !(body.air > 0) ? 0 : body.air + Math.max(0, body.up) ** 2 / 30 /* As high as his jump will take him. */, x0 = body.aloft != null && 0.7 * front.worldToLocal(robot.nodes.body.getWorldPosition(V)).x, him = [x0 - b - fly * 1.4, 0, mix(-1.5, -1, k), x0 + b + fly * 1.4 + (spec.aside || 0) * soon("legs") * (1 - robot.t.armL), w.high(mix(2.9, 5.5, k)) + fly * 2.2 + leap, mix(2, 1.2, k)];
      const all = stage.fit([him, ...(tall() ? [[-1.6, 0, 3.95, 1.55, 1.1, 5.35]] : [[has("paint") ? -4.85 : -3.6, 0, 1.4, 3.55, 1.2, 3.15]])], { yaw: YAW, pitch: tall() ? mix(0.3, 0.2, k) : mix(0.2, 0.1, k) });
      all.h *= 1 - 0.09 * push.x; stage.look((seen = all), now);
    };
    const step = (dt, time) => {
      lay(dt); out.step(dt, time);
      body.step(dt, time);
      if (drive) { drive.step(dt, time); hands.yaw = drive.way.yaw; hands.spin = 0; hands.to = null; }
      hands.step(dt, time); finish(dt); turnBack();
      if (!drive && !swapping) place.turn.rotation.y = robot.group.rotation.y;
      if (Math.abs(robot.whole - was) > 0.001) changing = 0.6; was = robot.whole; changing -= dt;
      push.to = changing > 0 && robot.whole < 1 && !job && !gone && !swapping && !drive && !stage.calm ? 1 : 0; push.step(dt);
      room.to = faced(); room.step(dt); if (faces !== !(job || gone || drive)) row.show((faces = !faces));
      if (!bar.held && !job) bar.x.to = robot.whole;
      arm.rotation.x = mix(0.5, -0.95, clamp(bar.x.step(dt), -0.06, 1.06));
      crate.position.y = Math.max(0, knock.y.step(dt)) * 0.16; lid.rotation.x = -clamp(knock.lid.step(dt), 0, 1.6);
      lead();
      frame();
    };
    stage.steps.add(step); room.set(faced()); lay(0); frame(true);
    if (how.who) arrive().catch(() => {});
    else if (how.lesson) next(true);
    return { robot, body, hands, place, crate, lever, pot, w, x, next, out, close() { w.over = true; row.remove(); x.close(); drive?.close(); left(OVER); stage.steps.delete(step); for (const f of w.runs) stage.steps.delete(f); w.goal?.close(); bits.close(); hands.close(); drops.forEach((f) => f()); } };
  },
};
