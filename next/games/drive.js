/* Out with the robot: he puts a finger anywhere and pulls, and it drives that way (engine/pull.js); a tap sends it there. on the beach, on the ice, in the jungle or on the moon, and everything there answers when it runs into it, or when he touches it.
   One tap on the robot and it unfolds, but never inside of something: first it drives out of there; one tap on the ground and he folds up and drives there. As a robot he can be posed as in the workshop.
   At the back stands a round gate with another place in it: he drives through, and comes out over there. The way goes round (drive-places.js), and from the last place home.
   Soon a board with a word comes down, and he fetches what it says: drive-fetch.js. Never while he is busy with a toy.
   He is never left out of sight (drive-sight.js): the camera looks from higher up or a little from the side, and where that is not enough he goes to the place in front instead of behind.
   Sounds: engine, puff, beep, skid from engine/drive.js, the rest from the places. */
import "../engine/pull.js";
import { Color, Group, Mesh, MeshBasicMaterial, PlaneGeometry, BufferAttribute, Vector3 } from "../engine/three.js";
import { Spring, clamp, ease, mix } from "../engine/move.js";
import { Robot } from "../engine/robot.js";
import { Body } from "../engine/body.js";
import { Hands } from "../engine/hands.js";
import { Bits } from "../engine/bits.js";
import { Drive } from "../engine/drive.js";
import { extras } from "../robots/extras.js";
import { bake, prebake } from "../engine/forge.js";
import { gate } from "./drive-gate.js";
import { sight } from "./drive-sight.js";
import { PLACES, after } from "./drive-places.js";
import { robot as fetched } from "../robots/all.js";

// What is said when he sees where the gate leads.
const SEE = { beach: { line: "Look, a crab!" }, ice: { line: "Look, a penguin!" }, jungle: { line: "Look, a dinosaur!" }, moon: { line: "Look, the moon!" }, home: { line: "Let's go home!" } }, V = new Vector3(), OVER = Object.assign(new Error("left the drive"), { left: true });
// Where he comes out, and the file that makes its land (beside the page, ahead of time).
const placed = (how, keep) => { const last = keep.own("gus").out; return PLACES[how.place] ? how.place : PLACES[last] ? last : "beach"; }, landOf = (name) => new URL(`../places/${name}-land.js`, import.meta.url).href;
export default {
  id: "drive", skills: ["read"],
  ahead: (how, app) => { const name = placed(how, app.keep); return Promise.all([fetched(app.keep, how.who), PLACES[name](), import("./drive-fetch.js"), prebake(landOf(name), "land")]); },
  async open(app, how = {}) {
    const { stage, touch, sound, keep, film } = app, name = placed(how, keep), to = after(name), [file, land, shapes] = await Promise.all([fetched(keep, how.who), PLACES[name](), bake(landOf(name), "land")]), spec = Object.assign(file.default, { wear: file.wear }), id = spec.id, tricks = file.tricks || {}, own = keep.own(id), place = land.default(stage, shapes), robot = new Robot(spec, stage.paint), body = new Body(robot, film), bits = new Bits(stage), S = stage.paint.solid;
    // One sound at most once a second; nobody touching, three soft ones in twenty.
    const sung = {}, soft = [];
    place.sing = (n, o) => { const t = stage.time; if (t - sung[n] < 1) return; if (t - touch.last > 5) { while (soft.length && t - soft[0] > 20) soft.shift(); if (soft.length >= 3) return; soft.push(t); o = { ...o, gain: Math.min(o?.gain ?? 1, 0.3) }; } sung[n] = t; sound.play(n, o); };
    place.he = robot.group.position; place.answer = app.answer; keep.put("gus", "out", name);
    const [gx, gz] = place.gate || [1, -6.9], door = gate(to, S); body.heavy = place.gravity ?? 1; door.group.position.set(gx, place.floor.high(gx, gz), gz); place.group.add(door.group); place.step?.(0.001, stage.time); const see = sight(place.group, place.floor); place.group.add(robot.group); stage.show(place);
    const x = extras(app, robot); x.wear(); sound.ready("engine", "puff", "beep", "skid", "servo", "click", "lock", "clunk", "power", "horn", "whoosh");
    let left; const ended = new Promise((_, no) => (left = no)); ended.catch(() => {}); const race = (p) => Promise.race([p, ended]);
    // He comes out of the gate, or from the front when he comes from somewhere else.
    robot.group.position.set(how.from ? gx : -1.5, 0, how.from ? gz : 7.5); robot.group.rotation.y = how.from ? 0 : Math.PI * 0.92;
    let next = null, flown = 0, turn = 0, up = false, through = false, front = 0; const T = Object.keys(tricks), DO = [T[0], "wave", T[1], "muscles", "dance", T[2], "clap", "hand"].filter(Boolean), act = (n) => (tricks[n] ? tricks[n](body, { app, sound, film, stage, bits }) : body.act(n));
    const hands = Object.assign(new Hands(app, robot, body, {
      pull(n, goal) { if (n === "legs") bits.puff(robot.group.position.clone().setY(robot.group.position.y + 0.1), goal ? 9 : 5, { wide: 2.4 }); if (goal && robot.whole < 1) body.look(null); },
      whole(on) { if (on) { sound.play("power", { gain: 0.8 }); body.act("cheer"); } else { sound.play("horn", { gain: 0.6 }); body.squat.set(0); if (next === "gate") enter(); else if (next) drive.go(next); next = null; } },
      tap(g) { if (robot.whole !== 1 || body.busy) return; if (own.gifts.includes("fist") && g.limb?.startsWith("arm")) return void x.fist(body, bits, g.limb.slice(-1)); if (g.limb) return; if (own.gifts.includes("jet") && !(flown++ % 2)) return void x.flight(body, bits); act(DO[turn++ % DO.length]); },
    }), { all: true });
    // Out of sight: behind the gate, a big sleeping animal, inside a hollow log. LOOKS: from where the camera can look, [a little to the side, higher up]; the last, from high above, only if he got there all the same.
    const LOOKS = [[0, 0], [0, 0.22], [0, 0.45], [0.45, 0.3], [-0.45, 0.3], [0, 0.85]], toward = (yaw, pitch) => new Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)), low = () => (stage.wide > stage.high ? 0.36 : 0.4);
    const from = () => V.copy(stage.camera.position).sub(robot.group.position).normalize().clone(), lost = (p = robot.group.position) => see.hidden(p, drive.way.yaw, robot.whole, from());
    // He stops with his middle short of where the finger was: there too he has to show.
    // While a word is up the picture belongs to the word and its things: then he has to show from where it looks now.
    const shows = (p) => (d.view ? [from()] : [LOOKS[0], LOOKS[2], LOOKS[3], LOOKS[4]].map(([y, l]) => toward(y, low() + l))).some((to) => see.hidden(p, 0, 0, to, 0.34) <= 0.34 && see.hidden(p, Math.PI / 2, 0, to, 0.34) <= 0.34);
    const stops = (q) => { const he = robot.group.position, x = q.x - he.x, z = q.z - he.z, l = Math.hypot(x, z); return l < 1.6 ? q : new Vector3(q.x - (x / l) * 1.6, 0, q.z - (z / l) * 1.6); };
    // (A finger that rests asks the same again and again: the last answer is kept.)
    const asked = new Vector3(1e9, 0, 0); let answer = null;
    const inFront = (g) => { if (asked.distanceTo(g) < 0.5 && (answer || (shows(g) && shows(stops(g))))) return answer || g; asked.copy(g); answer = null; if (shows(g) && shows(stops(g))) return g; for (let k = 0.6; k < 9; k += 0.6) for (const s of [0, 0.7, -0.7]) { const q = new Vector3(g.x + s * k, g.y, g.z + k * (s ? 0.7 : 1)); if (Math.hypot(q.x, q.z) < 8 && shows(q) && shows(stops(q))) return (answer = q); } return g; };
    // He stands where he can not be seen: out he rolls, far enough to come free.
    const rollOut = () => { const p = robot.group.position, to = from(); for (const k of [2.6, 3.6, 4.8, 6]) for (const s of [0, 0.7, -0.7, 1.4, -1.4]) { const q = new Vector3(p.x + s * k, 0, p.z + k * (Math.abs(s) > 1 ? 0.3 : 1)); if (Math.hypot(q.x, q.z) > 8 || (p.z - gz) * (q.z - gz) < 0 && Math.abs(p.x + ((q.x - p.x) * (gz - p.z)) / (q.z - p.z) - gx) < 3) continue; if (see.hidden(stops(q), Math.atan2(q.x - p.x, q.z - p.z), 0, to) <= 0.2) return q; } return new Vector3(0, 0, 3); };
    const view = { yaw: new Spring(0, 1.1, 1), up: new Spring(0, 1.4, 1), since: 0, gone: 0 };
    // To the gate: first to the place in front of it, then straight in. aim: 0 no, 1 in front of it, 2 in.
    let aim = 0, bound = 0, armed = !how.from; const inside = V.clone().set(gx, 0, gz - 1), before = V.clone().set(gx, 0, gz + 4.2), heads = () => { const p = robot.group.position; return p.z > gz + 1.6 && Math.abs(p.x - gx) < 0.35 + (p.z - gz) * 0.22 && Math.abs(Math.cos(drive.way.yaw) + 0.25) > 0.55; };
    const enter = () => { if (robot.whole === 0) { aim = heads() ? 2 : 1; drive.way.back = aim === 2 ? 9 : 5.5; drive.go(aim === 2 ? inside : before); drive.flag.position.set(gx, place.floor.high(gx, gz) + 0.06, gz + 0.9); } };
    const drive = new Drive(app, robot, { place, bits, free: () => robot.whole === 0 && !through, on: { there: () => { if (up) return void stand(); if (aim === 2) return void go(); if (aim) straight(); }, hit: (t) => { if (!t.soft && !t.still && touch.last > opened) bumped = stage.time; } } }), straight = () => { aim = 2; drive.way.back = 9; drive.go(inside, true); };
    body.landed = (hard) => { sound.play("stomp", { gain: clamp(hard / 6, 0.3, 1) }); stage.jolt(hard * 0.16); bits.puff(robot.group.position.clone(), 7, { wide: 2 }); };
    // Is there room to stand up here? If not, the way out: away from whatever it is. What can roll is pushed aside.
    const waiting = () => d.things.filter((t) => !t.gone && !t.on).map((t) => ({ x: t.at.x, z: t.at.z, r: 1.1 }));
    // Holes, heaps, drums, pads: he never stays on one.
    const zones = [...(place.solid || []), ...(place.rest || [])], onZone = (p, more) => zones.find((s) => { const sin = Math.sin(drive.way.yaw), cos = Math.cos(drive.way.yaw), f = clamp((s.x - p.x) * sin + (s.z - p.z) * cos, -1, 1); return Math.hypot(s.x - p.x - sin * f, s.z - p.z - cos * f) < s.r + more; });
    const freeSpot = (p) => { if (d.home?.()) return d.home(); for (const k of [2.6, 4, 5.5]) for (let a = 0; a < 8; a++) { const q = new Vector3(p.x + Math.sin(a * 0.785) * k, 0, p.z + Math.cos(a * 0.785) * k); if (Math.hypot(q.x, q.z) < 7.8 && !onZone(q, 2.2) && (!d.keep || d.keep(q).distanceTo(q) < 0.1)) return q; } return V.set(0, 0, 2).clone(); };
    const past = (q) => { const far = q.distanceTo(robot.group.position); if (far > 3) q.lerp(robot.group.position, -Math.min(0.4, 1.2 / far)); drive.go(q.setY(0), true); drive.way.near(); }; // Far off, past the spot: he stops short of his aim. Close by he goes straight there (near), and no further: past it could be out of the picture.
    let settled = 0, tries = 0; const unrest = (dt) => { if (up && !drive.going) return stand(); /* Held on his way to stand: he stands where he is. */ if (drive.going || aim || next || through || over || robot.whole || hands.busy || touch.held || Math.abs(drive.way.v) > 0.3) return void (settled = 0); if ((settled += dt) < 0.25) return; const p = robot.group.position; if (!onZone(p, 1)) return void (tries = 0); const h = d.home?.(); if (h && p.distanceTo(h) < 1 && d.free(p.x, p.z)) return drive.turn(Math.PI, dt); /* In his place before the things, only lying crosswise: he turns where he stands to face them, and reaches onto nothing (field: free). */ settled = -1; const q = freeSpot(p); if (++tries < 3) return past(q); tries = 0; bits.puff(p.clone(), 6); drive.put(q.x, q.z, drive.way.yaw); }; // No way open: a puff, and he is free.
    const tight = () => { const p = robot.group.position; return [...(place.solid || []), ...waiting()].find((s) => Math.hypot(s.x - p.x, s.z - p.z) < s.r + 1.6); };
    const stand = () => { const s = tight(), p = robot.group.position; if (hands.busy || over) return; if (s && !up) { let x = p.x - s.x, z = p.z - s.z, l = Math.hypot(x, z); if (l < 0.4) { x = -s.x; z = 1 - s.z; l = Math.hypot(x, z) || 1; } up = true; next = null; aim = 0; const far = s.r + 2.6; return drive.go(V.set(s.x + (x / l) * far, 0, s.z + (z / l) * far)); }
      up = false; drive.stop(); next = null; d.face(); hands.go(1); for (const t of place.toys) { const x = t.at.x - p.x, z = t.at.z - p.z, l = Math.hypot(x, z) || 1; if (!t.still && l < t.r + 1.7) t.push?.(new Vector3(x / l, 0, z / l), 3); } };
    // Something throws him up, truck and all (the springboard on the moon): he goes over once, slowly, and comes down a little further on.
    let over = 0; place.fling = () => { if (robot.whole || through || over) return; body.jump(9); over = 0.001; drive.way.v = Math.max(3, drive.way.v); sound.play("whoosh"); bits.puff(robot.group.position.clone(), 12, { wide: 2.4 }); };
    const fly = (dt) => { if (!over) return; over += (dt * 15 * body.heavy) / (18 * body.heavy ** 0.25); robot.flip = Math.PI * 2 * ease.inOut(clamp((over - 0.08) / 0.8)); place.up = true; drive.last = null; drive.dust = 0.3; if (body.air <= 0) { over = robot.flip = 0; place.up = false; drive.bump.kick(-7); sound.play("clunk", { gain: 0.7 }); } };
    // The truck: one touch, and he unfolds. The robot: his arms and his head are his to move.
    const middle = () => V.copy(robot.group.position).setY(robot.group.position.y + 1), wide = (r) => { const a = stage.spot(middle()), b = stage.spot(V.addScaledVector(stage.camera.up, 1)); return r * Math.hypot(a[0] - b[0], a[1] - b[1]); };
    const stay = () => { aim = 0; if (bound) { bound = 0; d.sink?.(false); } }; // stay: not through the gate after all.
    const onTruck = (p) => [[0, 0], [10, 0], [-10, 0], [0, 10], [0, -10], [7, 7], [-7, 7], [7, -7], [-7, -7]].some(([a, b]) => touch.meets(robot.group, p.x + a, p.y + b) !== null);
    const him = touch.add({ drives: true, at: middle, off: () => robot.whole === 1 || through, reach: () => wide(1.35), first: true, tap: (p) => { if (!onTruck(p)) { touch.rest.tap(p); return void app.answer?.tap(p); } /* Beside the truck is the ground: only the truck itself unfolds him. */ sound.play("horn", { gain: 0.3, rate: 1.5 }); if (next === "gate") next = null; stay(); stand(); } });
    const fold = (to, look) => { next = to; if (!hands.busy) { body.stop(); body.look(look); hands.go(0); } };
    const gate_ = touch.add({ drives: true, get first() { return d.leads || stage.time - (d.invited ?? -99) < 12; }, at: () => door.group.localToWorld(V.set(0, 2.1, 0)), off: () => through, reach: () => wide(2.3), /* All of it that shows; a thing in front of it goes first. */ tap: (p) => { const t = d.under?.(p); if (t?.pick) return t.pick(); hands.still = 0; sound.play("tick", { gain: 0.35 }); door.open(); if (d.stays?.()) return; d.aim?.(d.gate); d.sink?.(true); bound ||= stage.time + 3.8; robot.whole === 0 ? enter() : fold("gate", () => before); } });
    // A tap anywhere else: there, please.
    const point = (p) => { const at = p.ground(0); hands.still = 0; stay(); up = false; drive.way.back = 5.5; if (!at || through) return; d.aim?.(); const want = d.keep?.(at) || at; let g = inFront(want); if (g !== want && d.out?.(g) > 0) g = d.keep(g); /* Stepping out from behind something never takes him out of the picture. */ if (robot.whole === 0) { drive.go(g); drive.way.near(d.view ? 20 : 3); /* With a word up, straight there as if pulled, however far: a true truck swings round through the front of the picture first. */ } else fold(g, () => g); };
    const toy = (p) => { let best = null, k = 46; for (const t of place.toys) { const s = stage.spot(t.at), l = Math.hypot(s[0] - p.x, s[1] - p.y); if (l < k && s[2] < 1) { k = l; best = t; } } if (best?.tap) toyed = stage.time; best?.tap?.(); return !!best?.tap && k < wide(best.r) + 10; /* Was it the thing itself under his finger? */ };
    touch.rest = { move() {}, /* A pull drives, it never turns the view. */ tap: (p) => { if (!toy(p)) point(p); /* A thing he touches answers, and the truck stays. */ } };
    // A pull drives, wherever it starts. Only on the unfolded robot's arms, legs and head does he move what he touches (engine/hands.js).
    const posing = () => { const t = touch.held?.thing; return !!t && t !== touch.rest && !t.drives && robot.whole > 0.02; };
    // With a word up the back of the gate is no place to be: a pull there glides on past, to the side.
    const behind = [{ x: gx - 1.2, z: gz - 0.9, r: 1.5 }, { x: gx + 1.2, z: gz - 0.9, r: 1.5 }, { x: gx, z: gz - 0.4, r: 1.3 }]; drive.walls = () => (d.board && !d.board.gone ? behind : []);
    // What he can drive in is the field and what the camera shows: the four corners of the picture, brought in by the truck's own size, laid on the ground.
    const RAY = new Vector3(), corner = (sx, sy, y0) => { const c = stage.camera; RAY.set((sx / stage.wide) * 2 - 1, 1 - (sy / stage.high) * 2, 0.5).unproject(c).sub(c.position).normalize(); const q = new Vector3(); let by = 0; for (let k = 0; k < 4; k++) { const t = RAY.y < -0.03 ? Math.min(60, (y0 - by - c.position.y) / RAY.y) : 60; q.copy(c.position).addScaledVector(RAY, t); by = stage.drop?.(q) || 0; } return q; };
    const fence = () => {
      const c = stage.camera, W = stage.wide, H = stage.high, p = robot.group.position; c.updateMatrixWorld();
      const a = stage.spot(p), b = stage.spot(V.setFromMatrixColumn(c.matrixWorld, 0).add(p)), unit = Math.hypot(b[0] - a[0], b[1] - a[1]), side = clamp(unit * 1.1, 46, W * 0.26), edge = clamp(unit * 0.6, 40, H * 0.14), top = (d.board && !d.board.gone ? d.board.high : 0) + edge;
      const q = [[side, top], [W - side, top], [W - side, H - edge], [side, H - edge]].map(([x, y]) => corner(x, y, p.y)), mx = (q[0].x + q[1].x + q[2].x + q[3].x) / 4, mz = (q[0].z + q[1].z + q[2].z + q[3].z) / 4;
      const edges = q.map((u, i) => { const v = q[(i + 1) % 4]; let nx = v.z - u.z, nz = u.x - v.x; const l = Math.hypot(nx, nz) || 1, way = nx * (mx - u.x) + nz * (mz - u.z) < 0 ? -1 : 1; nx *= way / l; nz *= way / l; return [nx, nz, nx * u.x + nz * u.z]; });
      // A long pull can slide through obstacles. While he reads, keep the gate behind him even between answers.
      if (d.board && !d.board.gone) edges.push([0, 1, gz + 1.6]);
      return edges;
    };
    let hint = null, still = stage.time;
    const show = (after) => (hint = app.guide.do({ say: "Let's drive!", key: "drive-drag", hand: true, after, wait: 8, at: () => [stage.wide * 0.45, stage.high * 0.76], to: () => [stage.wide * 0.72, stage.high * 0.58], off: () => through || drive.going || !!d.leads }));
    const pull = Pull.on(stage.canvas, { off: () => through || posing(), start: () => { hands.still = 0; stay(); up = false; next = null; drive.way.back = 5.5; d.aim?.(); hint?.done(); hint = null; if (robot.whole > 0 && !hands.busy) { body.stop(); body.look(null); hands.go(0); } } });
    // The way of his finger as he sees it: right is right, up is away from him. He looks at the ground from low down, so far off counts for more.
    const ahead = new Vector3(), onGround = ([x, y]) => { stage.camera.getWorldDirection(ahead); const l = Math.hypot(ahead.x, ahead.z) || 1, fx = ahead.x / l, fz = ahead.z / l, k = -y / Math.max(0.45, -ahead.y), X = -fz * x + fx * k, Z = fx * x + fz * k, n = Math.hypot(X, Z) || 1; return [X / n, Z / n]; };
    let way = [0, -1];
    const steer = (dt) => {
      const f = pull.step(dt);
      if (f.held) { way = onGround(f.dir); still = stage.time; if (robot.whole > 0 && !hands.busy) hands.go(0); }
      if (robot.whole === 0 && !through && (f.held || drive.way.hand)) drive.pull(way[0], way[1], f.held || f.go > 0.2 ? f.go : 0); // Let go, it rolls a little and stands.
      drive.way.help = d.help?.() || (!d.board && !through ? { x: gx, z: gz, r: 2.8 } : null);
      if (drive.going) still = stage.time; else if (!hint && !on && !d.board && !through && !app.guide.goal && !touch.held && stage.time - still > 8 && stage.time - touch.last > 8) show(0);
    };
    const eye = { x: new Spring(robot.group.position.x, 1.05, 1), z: new Spring(robot.group.position.z, 1.05, 1), top: new Spring(0, 1.2, 1) };
    // The reading comes to him when he has driven about for a while (drive-fetch.js). Nothing stops meanwhile: he may go on driving wherever he likes.
    const d = {
      app, id, lines: spec.lines, place, robot, body, hands, bits, name, own, x, race, stand, board: null, things: [], q: null, view: null, aim: null, gate: new Vector3(gx, 0, gz), door: door.group.position, sight: see, points: wide, drive: null, free: (x, z) => !zones.some((s) => Math.hypot(s.x - x, s.z - clamp(s.z, z - 1, z + 1)) < s.r + 1.1),
      run(f) { stage.steps.add(f); return () => stage.steps.delete(f); }, wait: (s) => race(film.wait(s)), play: (s, f, c) => race(film.play(s, f, c)),
      go(p) { hands.still = 0; aim = 0; drive.way.back = 5.5; if (robot.whole === 0) drive.go(p); else fold(p.clone(), () => p); }, face() { front = clamp(Math.atan2(Math.sin(drive.way.yaw), Math.cos(drive.way.yaw)), -0.5, 0.5); },
    };
    // The board comes soon: after `most` seconds, sooner (`calm`) when he leaves everything alone; never while he is busy with a toy or with the robot's arms.
    let free = 0, most = 2.4, calm = 2.4, on = false, toyed = -9, bumped = -9; const opened = stage.time; d.drive = drive;
    const busy = () => touch.held || hands.busy || stage.time - toyed < 2 || (free < 3 && stage.time - bumped < 0.8) /* Driving about he knocks into things all the time: that puts it off only so long. */ || (robot.whole === 1 && hands.still < 2.5);
    const fetch = async () => { on = place.clear = true; try { await (await race(import("./drive-fetch.js"))).default(d); free = 0; most = 0.6; calm = 0.6; on = false; lead(); } catch (e) { if (e !== OVER) throw e; } finally { on = place.clear = false; } };
    // With the star in his pocket: where he could go now. The picture opens as far as the gate and stays so until he touches something; its lamps run.
    const lead = async () => { const k = 1.9, g = robot.group.position; door.open(); sound.play("chime", { gain: 0.5 }); const told = app.guide.do({ say: SEE[to].line, at: () => door.group.localToWorld(new Vector3(0, 2.1, 0)), wait: 7, off: () => on || through }); if (PLACES[to]) prebake(landOf(to), "land"); const y = Math.abs(g.x - gx) < 2.6 ? (g.x < gx ? 0.5 : -0.5) : 0, c = Math.cos(y), s = Math.sin(y), box = (a, b, w, h, d) => { const X = a * c - b * s, Z = a * s + b * c; return [X - w, 0, Z - d, X + w, h, Z + d]; }; // He may stand right before it: then the picture turns until the gate looks out beside him.
      d.leads = true; d.invited = stage.time; d.view = () => ({ see: [box(g.x, g.z, k, 5.4, k), box(gx, gz, 2.4, 4.2, 1)], pitch: 0.3, yaw: y }); for (let n = 1; !on && !touch.held && !through; n++) { await race(film.wait(0.1)); if (n % 50 === 0) door.open(); } d.leads = false; told.done(); if (!on) d.view = null; };
    // The camera goes with him, a little ahead of him, and never past the edge of the world.
    const frame = (now) => {
      const g = robot.group.position, w = drive.way, k = ease.inOut(clamp(robot.t.legs * 0.7 + robot.t.head * 0.3)), tall = stage.wide < stage.high; eye.x.to = clamp(g.x + Math.sin(w.yaw) * w.v * 0.35, -5.5, 5.5); eye.z.to = clamp(g.z + Math.cos(w.yaw) * w.v * 0.3, -5, 5); const side = (tall ? 8.2 : 12.5) / 2 - 2.4, ex = clamp(eye.x.x, g.x - side, g.x + side), ez = clamp(eye.z.x, g.z - 2.2, g.z + 4); // All of him, always.
      const v = d.view?.(); eye.top.to = d.board && !d.board.gone ? d.board.high : 0; stage.room.top = eye.top.x; if (v) { view.yaw.set(v.yaw || 0); view.up.set(0); return stage.look(stage.fit(v.see, { yaw: v.yaw || 0, pitch: v.pitch }), now); }
      if (d.board) { view.yaw.to = 0; view.up.to = Math.min(view.up.to, 0.18); } // With a word up it never looks from above or turns.
      if (now) for (const n of ["x", "z"]) eye[n].set(eye[n].to); stage.look({ at: [ex, mix(1.1, 2.1, k) + (body.aloft != null ? 1.4 : (over ? robot.air * (tall ? 0.5 : 0.7) : Math.min(2.4, robot.air * 0.45))), ez - (tall ? 1.7 : 0.6)], w: tall ? 8.2 : 12.5, h: mix(7.2, 8.2, k), yaw: view.yaw.x, pitch: mix(0.36, 0.24, k) + view.up.x }, now);
    };
    // Is he behind something? The camera looks from where he shows; and where no look helps, he rolls out in front by himself.
    let due = 0, mine = null; // Too slow a roll-out ends in a puff.
    const watch = (dt) => {
      view.yaw.step(dt); view.up.step(dt); if ((view.since += dt) < 0.15) return; view.since = 0; if (through || aim) return void (view.gone = 0);
      const p = robot.group.position, base = mix(0.36, 0.24, ease.inOut(clamp(robot.t.legs * 0.7 + robot.t.head * 0.3))), at = ([y, l]) => see.hidden(p, drive.way.yaw, robot.whole, toward(y, base + l));
      if (!d.view) { const now_ = [view.yaw.to, view.up.to], next_ = at([0, 0]) <= 0.2 ? [0, 0] : at(now_) <= 0.34 ? now_ : LOOKS.find((l) => at(l) <= 0.34) || LOOKS.reduce((a, b) => (at(b) < at(a) ? b : a)); [view.yaw.to, view.up.to] = next_; }
      const hid = d.covered?.() > 0.2 || lost() > 0.34; view.gone = hid || d.out?.() > 30 ? view.gone + 0.15 : 0; if (view.gone > 0.25 && robot.whole === 0 && (!drive.going || (drive.way.hand && !pull.held)) && !hands.busy && !touch.held) /* Rolling out behind something counts as standing. */ { view.gone = 0; past(!hid && d.keep ? d.keep(p) /* Only his nose is outside: just so far that all of him shows. */ : d.home?.() || rollOut()); mine = drive.way.goal; due ||= stage.time + 1.4; }
      if (due && stage.time > due) { due = 0; const h = d.home?.(); if (h && robot.whole === 0 && !hands.busy && !touch.held && (!drive.way.goal || drive.way.goal === mine) && d.covered() > 0.2) { bits.puff(robot.group.position.clone(), 6); drive.put(h.x, h.z, Math.PI); drive.stop(); } }
    };
    const step = (dt, time) => {
      if (!see.done) see.work(2.5); steer(dt); drive.way.fence = aim || through || bound || (!drive.way.hand && (stage.time - opened < 3 || (stage.time - touch.last > 6 && onZone(robot.group.position, 1)))) ? null : fence(); /* The way through the gate leads out of the picture. */ watch(dt); unrest(dt); if (bound && !through && stage.time > bound) go(); /* The gate always works. */ eye.x.step(dt); eye.z.step(dt); eye.top.step(dt); body.step(dt, time); drive.step(dt, time); fly(dt); if (robot.whole > 0 && !next) drive.turn(front, dt); hands.yaw = drive.way.yaw; hands.spin = 0; hands.to = null; hands.off = robot.whole === 0; /* As a truck a pull drives; a tap unfolds him. */ hands.step(dt, time); door.step(dt, time); frame();
      const p = robot.group.position, near = Math.hypot(p.x - gx, p.z - gz); if (near > 2.6) armed = true; if (aim === 1 && heads()) straight(); if (aim === 2 && Math.abs(p.z - gz - 1.4) < 2) drive.way.x += clamp(gx - p.x, -1, 1) * dt * 1.8;
      if (!d.hush && !on && !aim && !next && !through && !over && (free += dt) > calm && !busy() && (free > most || (!drive.going && stage.time - touch.last > 2))) fetch(); // Never while he is on his way to the gate either.
      if (!through && armed && (aim || !d.board) && robot.whole === 0 && Math.abs(p.x - gx) < 1.7 && Math.abs(p.z - gz) < 0.9) go();
    };
    // Through the gate.
    async function go() { if (through) return; through = true; sound.play("whoosh"); const w = drive.way, s = Math.sign(w.v) || 1; w.size = 30; w.to(w.x + Math.sin(w.yaw) * 5 * s, w.z + Math.cos(w.yaw) * 5 * s); door.open(); await race(stage.iris.shut(door.group.localToWorld(V.set(0, 1.9, 0)))); app.go(PLACES[to] ? "drive" : to, { place: to, from: "drive" }).catch((e) => { through = false; throw e; }); }
    hands.swipe = (dx) => { const k = (dx / Math.min(stage.wide, 620)) * 4.4; front += k; drive.way.yaw += k; drive.last = null; }; // A finger on the standing robot turns him, and only him.
    stage.steps.add(step); frame(true); drive.step(0.001, 0);
    show(1.2);
    if (how.from) { sound.play("whoosh", { gain: 0.6 }); door.open(); drive.go(V.set(gx - 0.5, 0, gz + 5.5), true); } else drive.go(V.set(-0.6, 0, 1.2), true);
    app.ahead(PLACES[to] ? "drive" : to, { place: to });
    return { robot, body, hands, drive, place, door, x, d, lost: () => lost(), close() { if (stage.canvas.removeEventListener) pull.close(); x.close(); left(OVER); d.end?.(); stage.steps.delete(step); him(); gate_(); drive.close(); hands.close(); bits.close(); } };
  },
};
