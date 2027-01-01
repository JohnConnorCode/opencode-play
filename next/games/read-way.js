/* The road. His robot walks through changing country; something is in the way. He reads the three plates and puts one into the robot: the robot does what it says.
   Each plate says itself, then he hears which one to find (engine/guide.js); once he has done it: its sounds one by one while the letters light, and the whole of it, once.
   Rules: read-way-rules.js. The country: read-way-road.js. What stands in the road: read-way-stops.js. His moves: read-way-moves.js.

   Sounds (all in next/sounds/ already): bell boing brake chain chuff clack clank clap click clink creak dig ding engine flap horn kick knock lock pling plop pop quack ratchet roar rustle sheep snore splash star step thud toot whoosh yip zip
   Spoken lines: "Find …!" and the word, the two words or the line (read-way-rules.js: PAIRS, LINES) */
import { around } from "../engine/carry.js";
import { C, like } from "../engine/colors.js";
import { Group, Mesh, Vector3 } from "../engine/three.js";
import { Spring, clamp, ease, mix } from "../engine/move.js";
import { Robot } from "../engine/robot.js";
import { Body } from "../engine/body.js";
import { Bits } from "../engine/bits.js";
import { Goal, chest } from "../engine/goal.js";
import { Task } from "../engine/task.js";
import { unlit } from "../engine/paint.js";
import { Part, plate, rect } from "../engine/shape.js";
import { ink, wide, word as print } from "../engine/print.js";
import { WHOLE, sounds } from "../engine/words.js";
import { robot as fetched } from "../robots/all.js";
import { extras } from "../robots/extras.js";
import { deal, order, phrase } from "./read-way-rules.js";
import { AT, LONG, ahead, land } from "./read-way-road.js";
import { stop } from "./read-way-stops.js";
import { walker } from "./read-way-moves.js";
import { weld } from "../engine/weld.js";

const YAW = 0.5, PITCH = 0.2, ALONG = Math.PI / 2, READ = Math.PI / 2 - 0.4, RAD = Math.PI / 180, DEEP = 6;
const INK = C.ink, CREAM = like(C.cream, "#fff3d8"), RIM = like(C.orange, "#f08a1d"), LIP = like(C.deep, "#a9530f"), LIT = like(C.red, "#e2401c"), GOLD = like(C.yellow, "#ffd23c"), ROUND = { steps: 12 }; // A plate is large on the screen: its corners take many steps.

export default {
  id: "way", skills: ["read"],
  ahead: ({ who }, { keep }) => Promise.all([fetched(keep, who), ahead(order(keep.level("read")), keep.own("gus").road || 0)]),
  async open(app, how = {}) {
    const { stage, touch, sound, keep, film } = app, flat = unlit();
    const file = await fetched(keep, how.who), spec = Object.assign(file.default, { wear: file.wear }), tricks = file.tricks || {};
    const level = keep.level("read"), LAND = order(level), country = await land(stage, LAND, app.bits), world = new Group(), hud = new Group(), hero = new Group(), tilt = new Group();
    const robot = new Robot(spec, stage.paint), body = new Body(robot, film), bits = new Bits(stage), legs = walker(robot), tall = spec.size[2], x = extras(app, robot);
    for (const p of spec.pulls) robot.t[p] = 1;
    robot.feet = robot.feet.filter((f) => !f.node.startsWith("wheel")); // As a robot he stands on his feet.
    hero.add(tilt); tilt.add(robot.group); world.add(country.group, hero);
    await country.begin(keep.own("gus").road || 0); stage.show({ group: world, light: country.light, round: country.round, sky: country.sky });
    stage.camera.add(hud);
    const stars = () => keep.stars("gus");
    x.wear(); chest(robot, Math.min(3, stars()), stage.paint.solid); // The stars of the road are on whoever walks it.
    const heart = () => x.where(1); // The middle of his chest: the plates go in there.
    // Wheels and toes never move against the limb that carries them while he walks and reads: drawn as one with it, ten draws fewer. His show gets every part back.
    let joined = [];
    const join = (on) => {
      for (const [one, parts] of joined) { for (const m of parts) m.layers.mask = 1; one.geometry.dispose(); one.removeFromParent(); }
      joined = [];
      if (!on) return;
      const by = new Map();
      for (const [name, o] of Object.entries(robot.nodes)) if (/^(wheel|toe|swing)/.test(name) && o.body) by.set(o.parent, [...(by.get(o.parent) || [o.parent.body]), o.body]);
      for (const [limb, parts] of by) if (parts.every((m) => m?.material === stage.paint.solid)) { joined.push([weld(parts, limb, stage.paint.solid, { keep: true }), parts]); for (const m of parts) m.layers.mask = 0; }
    };
    join(true);
    sound.ready("step", "thud", "knock", "click", "lock", "ding", "star", "pling", "pop");

    // ---------- where he is ----------
    let n = keep.own("gus").road || 0, saved = keep.own("gus")["way-q"], up = 0, spin = 0, gait = null, base = 0, closed = false;
    if (saved && (saved.n !== n || saved.level !== level)) saved = null; // What he left unread is what he comes back to.
    let road = n * LONG - (saved ? 1 : 4.5);
    const heading = new Spring(ALONG, 1.1, 0.85), waist = new Spring(0, 2.4, 0.6), twist = new Spring(0, 2.4, 0.6), down = new Spring(0, 1.4, 0.85), roll = new Spring(0, 1.1, 0.8), follow = new Spring(0, 2.4, 0.9);
    const stops = [], at = (k, px, py, pz) => new Vector3(AT + k * LONG - road + px, py, pz);
    const wait = (s) => film.wait(s), play = (s, f, c) => film.play(s, f, c);
    let q = null, here = null, task = null, goal = null, state = "walk", busy = false, queued = null, had = [], shown = false, yours = false, help = 0;
    let cheer = false, pace = 1; // After a right answer: somebody greets him on the way, and what is long goes faster.
    let fresh = !keep.data.seen["gus:way"], showing = false, hurry = false, since = 0; // showing: it is doing what was read; any touch then hurries it along.
    const stopped = (e) => { if (!e?.left) throw e; };

    // ---------- his moves ----------
    const me = {
      on: null, short: false, big: false, quick: false,
      cue: (name) => me.on?.[name]?.(),
      waist: (bend = 0, round = 0) => { waist.to = bend; twist.to = round; },
      down: (k) => { down.to = k; heading.to = k ? YAW : READ; }, // To lie down he turns to face us.
      roll: (k) => (roll.to = k),
      spin: (seconds) => play(seconds, (k) => (spin = k < 1 ? ease.inOut(k) * Math.PI * 2 : 0), (k) => k).catch(stopped),
      leap: (v) => { const r0 = road, far = me.on?.road || 0; body.jump(v * (me.big ? 1.2 : 1)); play((2 * v) / 15, (k) => (road = r0 + far * k), (k) => k).catch(stopped); },
    };
    const rest = () => { me.on = null; me.quick = false; me.waist(); down.to = roll.to = 0; spin = 0; up = 0; };
    const act = (name, cues) => { me.on = cues || null; base = road; return body.act(name, me).then((all) => { if (all) { me.waist(); me.on = null; } return all; }); };
    body.landed = (hard) => { sound.play("thud", { gain: clamp(hard / 8, 0.3, 1) }); if (Cheer.wild()) stage.jolt(hard * 0.14); bits.puff(new Vector3(0, 0.08, 0), 9, { wide: 2.4 }); me.cue("land"); };

    async function walk(far, { kind = "walk", each } = {}) {
      const g = legs.gaits[kind], r0 = road;
      let steps = 0;
      body.stop(); rest(); heading.to = ALONG;
      await play(Math.max(0.55, far / g.speed), (k) => {
        road = r0 + far * k;
        const gone = far * k, much = clamp(Math.min(gone, far - gone) / 0.6), s = (gait = legs.stride(g, gone, much));
        body.pose(s.pose); twist.to = s.twist; waist.to = kind === "run" ? 18 * much : 0;
        if (Math.floor((gone / g.long) * 2 + 0.5) > steps) { steps++; sound.play("step", { gain: 0.3, rate: 0.85 + Math.random() * 0.3 }); bits.puff(new Vector3((steps % 2) - 0.5, 0.08, 0), 2, { wide: 1, size: 0.18 }); }
        each?.(k);
      }, ease.inOut);
      gait = null; body.pose(); me.waist(); heading.to = READ;
    }

    // ---------- the plates: they hang before the camera, so they are as big as they can be and nothing covers them ----------
    let cards = [], size = "", room = null, plan = null, baseY = 0;
    function makeCard(text, i) {
      const c = { text, i, group: new Group(), at: [0, 0], k: 1, free: true, gone: false, held: false, hidden: true, drag: null, enter: new Spring(0, 3, 0.62), pop: new Spring(0, 4, 0.35), dip: new Spring(0, 3.2, 0.45), up: new Spring(0, 2.6, 0.75), units: [], words: [] };
      c.group.scale.setScalar(0); hud.add(c.group); // Sized with the next picture.
      c.off = touch.add({
        first: true, off: () => c.gone || c.hidden || state === "over", at: () => c.group.getWorldPosition(new Vector3()), box: () => [c.w / 2, c.h / 2], shape: () => c.group,
        down: (p) => { take(); c.pop.kick(3); if (state !== "read" || busy) c.dip.kick(240); c.held = true; c.drag = null; c.from = [p.x, p.y]; sound.play("knock", { gain: 0.45, rate: 1 + c.i * 0.12 }); },
        move: (p) => { if (state !== "read" || busy || !c.held) return; if (!c.drag && Math.hypot(p.x - c.from[0], p.y - c.from[1]) < 14) return; c.drag = [c.home[0] + p.x - c.from[0], c.home[1] + p.y - c.from[1]]; },
        up: (p, ok) => {
          const to = c.drag; c.held = false; c.drag = null;
          if (to) { c.at = to; c.free = false; }
          // Carried back to the other plates, or the touch was taken away: he has not chosen.
          if (!ok || (to && (plan.upright ? to[1] > c.home[1] - c.h * 0.7 : to[0] > c.home[0] - c.w * 0.6))) return void (to && home(c));
          choose(c);
        },
      });
      return c;
    }
    function reveal() { if (yours) { yours = false; sound.say("Now you!"); } if (cards.some((c) => c.hidden)) here?.ask?.(h)?.catch?.(stopped); cards.forEach((c, i) => { if (!c.hidden) return; c.hidden = false; c.enter.to = 1; wait(i * 0.12).then(() => sound.play("knock", { gain: 0.3, rate: 1.2 + i * 0.1 }), stopped); }); }
    // Board and print, made in points of the screen.
    // How far the letters of a row reach up and down, in parts of the size of the type: a tail never meets a tall letter below it.
    const above = (row) => (/[bdfhijklA-Z]/.test(row) ? 0.53 : /t/.test(row) ? 0.41 : 0.26), below = (row) => (/[gjpqy]/.test(row) ? 0.49 : 0.26);
    /** How a text sits on a plate, in one row or two: high, how big its type can be; at, how far its rows are from the middle, in parts of that. As much is free above as below. */
    function setting(text, w, h, two) {
      const words = text.split(" "), fits = (row, high) => Math.min(high, (w * 0.84) / wide(row, 1)), most = h * 0.6;
      if (words.length < 2) return { rows: [text], high: fits(text, h * 0.74), at: [0] };
      if (!two) return { rows: [text], high: Math.min(fits(text, h * 0.74), most / (above(text) + below(text))), at: [(below(text) - above(text)) / 2] };
      const long = (k) => Math.max(words.slice(0, k).join(" ").length, words.slice(k).join(" ").length), k = words.map((_, i) => i).slice(1).reduce((a, b) => (long(b) < long(a) ? b : a)), rows = [words.slice(0, k).join(" "), words.slice(k).join(" ")];
      const apart = below(rows[0]) + above(rows[1]) + 0.08, off = (below(rows[1]) - above(rows[0])) / 2;
      return { rows, high: Math.min(fits(rows[0], h), fits(rows[1], h), most / (above(rows[0]) + apart + below(rows[1]))), at: [apart / 2 + off, off - apart / 2] };
    }
    // Where the middle of the ink of all the plates' words lies, for a size of 1.
    const middle = () => { const all = cards.map((o) => ink(o.text)); return (Math.min(...all.map((b) => b[2])) + Math.max(...all.map((b) => b[3]))) / 2; };
    function draw(c) {
      const { w, h, text } = c, words = text.split(" "), r = Math.min(h * 0.24, 26), lip = h * 0.07, board = new Part();
      for (const m of [...c.group.children]) { c.group.remove(m); m.geometry.dispose(); }
      // The letters of all three are of one size, in one row or in two alike: a bigger word would stick out.
      const two = cards.some((o) => o.text.includes(" ") && setting(o.text, w, h).high < h * 0.42), high = Math.min(...cards.map((o) => setting(o.text, w, h, two).high)), { rows, at } = setting(text, w, h, two), ys = at.map((y) => y * high);
      board.add(plate(rect(w, h - lip, r), 2, 0.5, ROUND), LIP, [0, -lip / 2, -6]).add(plate(rect(w, h - lip, r), 2, 0.5, ROUND), RIM, [0, lip / 2, -3]).add(plate(rect(w - h * 0.13, h - lip - h * 0.13, r * 0.75), 2, 0.5, ROUND), CREAM, [0, lip / 2, 0]);
      c.units = []; c.words = []; Object.assign(c, { rows, ys, high });
      rows.forEach((row, j) => {
        const y = lip / 2 + ys[j] - (rows.length > 1 ? 0 : middle() * high), x0 = -wide(row, high) / 2;
        board.join(print(row, { high, thick: 1, round: 0, paint: INK }), [0, y, 4]);
        // Every sound of every word, and where it stands.
        let before = 0;
        for (const one of row.split(" ")) {
          c.words.push({ ch: one, letters: one, x: x0 + wide(row.slice(0, before), high) + wide(one, high) / 2, y, high });
          let i = 0;
          const bare = one.toLowerCase().replace(/[^a-z]/g, ""), whole = WHOLE.some((w) => w.toLowerCase() === bare); // "the" and "to" are never sounded letter by letter.
          for (const ch of whole ? [bare] : sounds(bare)) { const letters = one.slice(i, i + ch.length); c.units.push({ ch, whole, letters, x: x0 + wide(row.slice(0, before + i), high) + wide(letters, high) / 2, y, high }); i += ch.length; }
          before += one.length + 1;
        }
      });
      c.group.add(new Mesh(board.build([0, 0, 0], 0), flat));
      c.halo = new Mesh(new Part().add(plate(rect(w + h * 0.14, h + h * 0.14, r * 1.3), 2, 0.5, ROUND), GOLD, [0, 0, -10]).build([0, 0, 0], 0), flat);
      c.halo.visible = false; c.lit = null; c.group.add(c.halo);
    }
    // One sound of a plate, in red on top of it. By colour alone: no line that could run into a tail.
    function light(c, u) {
      if (c.lit) { c.group.remove(c.lit); c.lit.geometry.dispose(); c.lit = null; }
      if (!u) return;
      const p = new Part().join(print(u.letters, { high: u.high, thick: 1, round: 0, paint: LIT }), [u.x, u.y, 8]);
      c.group.add((c.lit = new Mesh(p.build([0, 0, 0], 0), flat)));
    }
    // The letters light up one after the other, each with its sound. False: something else came first.
    async function sweep(c) {
      const run = ++help, long = c.units.length > 5, each = long ? 0.18 : 0.36;
      for (const u of c.units) { light(c, u); c.pop.kick(1); const said = u.whole ? sound.say(u.ch) : sound.letter(u.ch); await Promise.all([showing && hurry ? null : long ? Promise.race([said, wait(u.whole ? 0.45 : 0.24)]) : said, wait(each)]); if (closed || help !== run) return false; } // Hurried (a touch): the sounds tumble after one another.
      light(c, null); return true;
    }
    const hush = () => { help++; for (const c of cards) light(c, null); };
    // Then the whole word, or both words, or the line: said once.
    async function blend(c) { sound.say(phrase(c.text)); await wait(Math.min(0.7, 0.4 + 0.3 * c.text.split(" ").length)); } // A line is still being said while he sets off.
    // Where the three stand, and how much of the screen is left for the robot.
    function layout() {
      const W = stage.wide, H = stage.high, upright = W < H * 1.65, tablet = upright && W >= H * 1.05, short = !q || q.plates.every((t) => t.length <= 4), star = clamp(Math.min(W, H) * 0.15, 52, 112);
      let spots;
      if (tablet) { const w = Math.min(360, (W - 48) / 3), h = clamp(H * 0.19, 96, 170); spots = [0, 1, 2].map((i) => [W / 2 + (i - 1) * (w + 14), H - 28 - h / 2, w, h]); room = { left: 0, right: 0, top: star * 0.35, bottom: h + 34 }; }
      else if (!upright) { const w = clamp(W * 0.33, 220, 430), h = clamp((H - 40) / 3.5, 76, 200); spots = [0, 1, 2].map((i) => [W - 14 - w / 2, H / 2 + (i - 1) * h * 1.14 - 2, w, h]); room = { left: 0, right: w + 22, top: 6, bottom: 0 }; }
      else if (short) { const w = (W - 16 - 20) / 3, h = clamp(w * 0.84, 90, 180); spots = [0, 1, 2].map((i) => [8 + w / 2 + i * (w + 10), H - 28 - h / 2, w, h]); room = { left: 0, right: 0, top: star * 0.6, bottom: h + 34 }; }
      else { const w = Math.min(W - 24, 600), h = clamp(H * 0.105, 76, 130); spots = [0, 1, 2].map((i) => [W / 2, H - 28 - h / 2 - (2 - i) * (h + 9), w, h]); room = { left: 0, right: 0, top: star * 0.5, bottom: 3 * h + 52 }; }
      return { spots, star, upright };
    }
    function arrange(now) {
      plan = layout(); size = `${stage.wide}x${stage.high}`;
      stage.room = room;
      cards.forEach((c, i) => { const [px, py, w, h] = plan.spots[i]; c.home = [px, py]; if (c.w !== w || c.h !== h) { c.w = w; c.h = h; draw(c); } });
      // The robot, and all of what the word is about (what stands in the road says which), whole and as big as can be.
      const c = Math.cos(YAW), s = Math.sin(YAW), dot = (px, y, pz) => { const x = px * c - pz * s, z = px * s + pz * c; return [x, y, z, x, y, z]; };
      const half = Math.min(1.6, spec.size[1]), k = here?.group.scale.x || 1;
      stage.look(stage.fit([-half, half].flatMap((x) => [-0.6, 0.6].flatMap((z) => [dot(x, -0.3, z), dot(x, tall + 0.7, z)])).concat((here?.must || [[-0.8, 0, 1], [0.8, 2, 0]]).map(([x, y, z]) => dot(AT + x * k, y * k, z * k))), { yaw: YAW, pitch: PITCH, edge: 4 }), now);
      baseY = stage.eye.y.to; if (now) { stage.aim(); country.sky.place(plan.upright ? [0.85, 0.13] : [0.36, 0.14]); }
    }
    // A point of the screen, before the camera.
    const V = new Vector3();
    const hang = (o, px, py, k = 1) => { const cam = stage.camera; V.set((px / stage.wide) * 2 - 1, 1 - (py / stage.high) * 2, 0.5).applyMatrix4(cam.projectionMatrixInverse); o.position.copy(V).multiplyScalar(-DEEP / V.z); o.scale.setScalar(((2 * DEEP * Math.tan((cam.fov * RAD) / 2)) / stage.high) * k); };
    const bring = (c, to, k, seconds) => { const [a, b] = c.at, k0 = c.k; return play(seconds, (t) => { c.at = [mix(a, to[0], t), mix(b, to[1], t) - Math.sin(Math.PI * t) * 30]; c.k = mix(k0, k, t); }, ease.inOut); };
    const home = (c) => bring(c, c.home, 1, 0.3).then(() => (c.free = true), stopped);
    /** Into the robot's chest. */
    async function into(c, seconds) {
      if (c.free) { c.at = [...c.home]; c.k = 1; c.free = false; }
      await bring(c, stage.spot(heart()), 0.12, seconds);
    }
    const lockIn = (c) => { c.group.visible = false; sound.play("lock", { gain: 0.6 }); bits.spark(heart(), 9); body.squat.kick(1.2); };
    async function back(c) { c.group.visible = true; sound.play("pop", { gain: 0.5 }); c.at = stage.spot(heart()); c.k = 0.12; await bring(c, c.home, 1, 0.35); c.free = true; }
    function clearCards() { for (const c of cards) { c.off(); hud.remove(c.group); for (const m of c.group.children) m.geometry.dispose(); } cards = []; }

    // ---------- the next thing in the road ----------
    async function next() {
      state = "walk"; queued = null; busy = false; shown = false; pace = 1.25; hush();
      const again = saved; saved = null;
      q = again?.q || deal(keep.rules("read"), { land: LAND[n % 5], n, keep, had });
      had = [...had.slice(-5), q.word];
      const s = await stop(q.thing, stage.paint.solid, q.word, q.kind); if (closed) return;
      s.n = n; if (q.kind === "big") s.group.scale.setScalar(1.4);
      s.tick(stage.time, 0.016); s.group.position.x = AT + n * LONG - road; world.add(s.group); stops.push(s); here = s;
      while (stops.length > 2) { const old = stops.shift(); world.remove(old.group); old.group.traverse((o) => o.geometry?.dispose()); }
      task = new Task(app, { game: "way", skill: "read", item: q.word });
      if (again) Object.assign(task, { misses: again.misses, given: again.given });
      save();
      clearCards(); cards = q.plates.map(makeCard); arrange();
      // Where what he must read is something to do, it shows before the plates come: he gets sleepy, or the bus starts to roll.
      // After a right answer he runs, and somebody along the road greets him on the way.
      const far = n * LONG - road, sleepy = q.act === "nap", first = sleepy || here.intro, ran = cheer;
      let rolling = null, greet = cheer; cheer = false; if (ran) pace = clamp(far / legs.gaits.run.speed / 1.8, 1.7, 3); // A long way goes faster: never much over two seconds.
      if (far > 0.05) await walk(far, { kind: ran || far > 5 ? "run" : "walk", each: (k) => {
        if (k > 0.2 && !first) reveal();
        if (greet && k > 0.3) { greet = false; country.poke(n, "who", film, sound, () => true); bits.spark(heart(), 7); }
        if (k > 0.55) rolling ||= here.intro?.(h); // The bus starts while he is still coming.
      } });
      pace = 1;
      if (sleepy) await act("yawn"); else if (here.intro) await (rolling || here.intro(h));
      if (closed) return;
      reveal(); showing = hurry = false; pace = 1; state = "read"; body.look(look);
      if (fresh) { if (!queued) return show(); fresh = false; keep.once("gus:way"); }
      find();
      if (queued) { const c = queued; queued = null; choose(c); }
    }
    const right = () => cards.find((c) => c.text === q.word);
    const save = () => keep.put("gus", "way-q", { level, n, q, misses: task.misses, given: task.given });

    // The very first time: the robot does the first one itself. A touch, and it is his.
    function take() { if (state !== "show") return; state = "read"; const c = right(); if (c && !c.free) home(c); find(); }
    async function show() {
      state = "show"; fresh = false; keep.once("gus:way");
      sound.say("Watch me!");
      await wait(0.4); if (state !== "show") return;
      const c = right(); c.pop.kick(9); c.halo.visible = true; sound.play("pling", { gain: 0.6 });
      await wait(0.2); if (state !== "show") return void (c.halo.visible = false);
      shown = true; state = "act"; yours = true;
      await done(true, c);
    }

    async function choose(c) {
      if (state === "walk") { queued = c; c.free = true; return; } // Kept, and done the moment he stands.
      if (state !== "read" || busy || c.gone) { if (!c.free) home(c); return; }
      hush(); state = "act"; body.stop(); rest(); heading.to = READ;
      for (const o of cards) o.halo.visible = false;
      if (c.text === q.word) return done(task.hit(), c);
      await into(c, 0.35); lockIn(c);
      // Another one: the robot does that, and what is in the road answers in its own way.
      task.miss(); const [first, last = first] = c.text.split(" ");
      const verb = q.kind === "thing" ? null : q.kind === "line" ? first.toLowerCase() : q.kind === "act" ? c.text : last.replace(/s$/, "");
      save();
      me.short = true; me.big = first === "big"; me.quick = first === "six";
      if (verb) { if (verb === "run" || verb === "stop") heading.to = ALONG; (async () => { for (let i = me.quick ? 3 : 1; i > 0 && !closed; i--) if (!(await act(verb))) break; })().catch(stopped); }
      here.wrong(h, c.text).catch(stopped);
      await wait(0.6);
      await back(c);
      if (closed) return;
      state = "read"; heading.to = READ; body.look(look);
      if (task.misses > 1) { task.give(); save(); }
      lead?.wrong(c.i); // It says what it is; then he hears once more which one to find, and after the second miss the hand shows it.
    }
    // What a thing in the road may ask for.
    const h = {
      act, walk, wait, play, sound, bits, body, film, stage, high: tall, quick: (k) => (me.quick = k), hurried: () => hurry,
      hands: () => (robot.nodes.fingersL && robot.nodes.fingersR ? (robot.nodes.fingersL.getWorldPosition(V).y + robot.nodes.fingersR.getWorldPosition(V).y) / 2 - up : tall), // How high its raised hands are.
      jolt: (k) => Cheer.wild() && stage.jolt(k), at: (px, py, pz) => at(here.n, px, py, pz), run: (k) => (road = base + k), mark: () => (base = road), lift: (y) => (up = y), chest: () => heart(),
    };
    // It was read: it happens.
    async function done(third, chosen) {
      if (third) goal.won();
      me.short = true; me.big = q.kind === "big"; state = "act"; showing = !shown; hurry = false; since = touch.last; lead?.done(); // A touch hurries what he read, never what he is being shown.
      keep.put("gus", "way-q", null);
      for (const c of cards) if (c !== chosen) { c.gone = true; c.halo.visible = false; c.enter.to = 0; }
      chosen.gone = true; chosen.halo.visible = true; if (!chosen.free) await home(chosen);
      await sweep(chosen);
      if (closed) return;
      await blend(chosen); if (closed) return;
      chosen.halo.visible = false; await into(chosen, 0.35); lockIn(chosen);
      for (const c of cards) { c.gone = true; c.halo.visible = false; if (c !== chosen) c.group.visible = false; }
      body.look(null); body.stop(); rest(); heading.to = ALONG;
      pace = here.pace || 1.25; // Nine seconds at most from his answer to the next plates.
      await here.right(h, q.word);
      if (closed) return;
      rest(); cheer = true;
      if (third) await goal.add(heart());
      else { sound.play("pling"); body.squat.kick(3); }
      if (goal.n >= 3) { pace = 2.4; await finish(); }
      keep.put("gus", "road", ++n);
      next().catch(stopped);
    }
    // The whole star: the big show, and it stays on the robot.
    async function finish() {
      state = "over"; heading.to = YAW; join(false);
      keep.star("gus", "way");
      body.look(() => goal.where()); sound.say(spec.lines.star);
      await goal.give(() => heart(), 0.3);
      chest(robot, Math.min(3, stars()), stage.paint.solid); sound.play("lock"); body.look(null); bits.paper(new Vector3(0, tall + 0.3, 0), 36);
      const own = Object.keys(tricks), trick = own[stars() % (own.length || 1)];
      const show = stars() % 2 && trick ? tricks[trick](body, { app, sound, film, stage, bits }) : (sound.play("toot", { gain: 0.6 }), body.act("dance"));
      show?.then?.(() => closed || join(true), () => {});
      await Promise.race([show, wait(1.8)]); // He dances off down the road: the next thing does not wait for the whole show.
      goal.leave(); await wait(0.4); goal.close(); newGoal();
    }
    function newGoal() { goal = new Goal(app, { up: hud, at: [0, 30, -DEEP], size: 0.1, bits, of: ["gus", "way"] }); }

    // ---------- what answers a touch ----------
    const span = (r, p) => { const s = stage.spot(p), t = stage.spot(p.clone().add(new Vector3(0, r, 0))); return Math.hypot(s[0] - t[0], s[1] - t[1]); };
    const free = () => state === "read" && !busy;
    const hi = new Vector3(), trunk = () => hi.set(0, tall * 0.55, 0), thing = new Vector3();
    let pats = 0;
    const given = (name) => cards.some((c) => c.text.toLowerCase().includes(name)); // Never the word on a plate.
    // Whatever is no plate is a toy: it answers, and while the app shows him, the showing goes on.
    const toys = () => free() || state === "show";
    touch.add({ at: trunk, off: () => !toys(), box: () => around(stage, robot.group, trunk()), shape: () => robot.group, tap: () => { if (!toys()) return; sound.play("yip", { gain: 0.4, rate: 0.7 }); body.squat.kick(2); if (!body.busy) { act(["wave", "nod", "muscles"][pats++ % 3]).catch(stopped); } } });
    touch.add({ at: () => thing.copy(at(here?.n ?? n, 0, 0.8, 0.3)), off: () => !here || !toys(), reach: () => span(1.1, trunk()), tap: () => { if (!toys()) return; sound.play("tap", { gain: 0.35 }); here.hint(h)?.catch?.(stopped); } }); // Some places answer only later: the finger hears itself at once.
    for (const what of ["who", "goer"]) { const o = new Vector3(); touch.add({ at: () => { const s = country.of(n); return (what === "who" ? s.pal : s.goer).getWorldPosition(o).add(V.set(0, 0.6, 0)); }, off: () => state === "over", box: () => { const s = country.of(n), m = what === "who" ? s.pal : s.goer; return around(stage, m, m.getWorldPosition(o).add(V.set(0, 0.6, 0))); }, shape: () => country.of(n)[what === "who" ? "pal" : "goer"], down: () => country.poke(n, what, film, sound, given) }); }
    touch.add({ at: () => goal?.where(), off: () => !goal || state === "over", reach: () => stage.per(goal.where()) * 0.5, down: () => { goal.swing.kick(1.4); sound.play("ding", { gain: 0.5 }); } });
    touch.rest = { down: (p) => { const g = p.ground(0); if (g && toys()) { body.look(g.setY(0.4)); bits.puff(g.setY(0.05), 4, { wide: 0.8, size: 0.16 }); sound.play("step", { gain: 0.3 }); wait(1.1).then(() => body.look(look), stopped); } else sound.play("knock", { gain: 0.25 }); } };

    // ---------- what he should do now, by voice and hand ----------
    const look = () => { const c = cards.find((c) => c.drag); return c ? c.group.getWorldPosition(new Vector3()) : at(here.n, -0.3, 1, 0.5); };
    let lead = null;
    /** Each plate comes up and says itself; then what stands in the road moves, and he hears which one to find. */
    function find() {
      lead = app.guide.find({
        key: "read", right: right().i, off: () => !free(), gave: () => { task.give(); save(); },
        say: () => { here.hint(h)?.catch?.(stopped); return sound.say(["find", phrase(q.word)]); },
        among: cards.map((c) => ({ say: phrase(c.text), at: () => c.home, to: heart /* The hand pulls it into him: the move he can do. */, hop: () => { c.up.to = 1; c.pop.kick(3); wait(0.8).then(() => (c.up.to = 0), stopped); } })),
      });
      if (task.misses > 1) lead.missed = 2;
    }

    // ---------- every picture ----------
    const qy = robot.group.quaternion.clone(), qx = qy.clone(), X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), top = new Group();
    const legsByRoad = () => { for (const L of ["L", "R"]) { const [f, , k] = gait.pose["leg" + L]; for (const [name, deg] of [["hip", -f], ["knee", k], ["foot", f - k]]) robot.turn(name + L, qx.setFromAxisAngle(X, deg * RAD)); } };
    const step = (dt, time) => {
      const k = Math.floor((road + LONG * 0.5) / LONG);
      country.roll(k, road, time, dt);
      for (const s of stops) { s.group.position.x = AT + s.n * LONG - road; s.group.visible = Math.abs(s.group.position.x) < 16; if (s.group.visible) s.tick(time, dt); }
      // Where the zip river runs, the river country's own ground is taken away.
      const cut = stops.filter((s) => s.ford && s.group.visible).map((s) => country.of(s.n)); for (let i = 0; i < 5; i++) { const land = country.of(i); if (land.ford) land.ford.visible = !cut.includes(land); }
      for (const spring of [heading, waist, twist, down, roll]) spring.step(dt);
      body.step(dt, time);
      if (robot.nodes.hips) { robot.turn("hips", qy.setFromAxisAngle(Y, twist.x * RAD).multiply(qx.setFromAxisAngle(X, waist.x * RAD))); robot.turn("body", qy); robot.nodes.hips.pose.invert(); } // The chest bends at the waist and turns; the legs do not.
      if (gait) legsByRoad(); // Walking is not on springs: a foot on the road must not slide.
      // Measured standing in its own place, then put where it is: whatever is lowest of the feet on the ground.
      robot.group.parent = null; robot.shape(); robot.group.parent = tilt; // Not add(): it never left the list.
      const lay = clamp(roll.x, 0, 1.05), aside = lay * tall * (stage.wide < stage.high ? 0.64 : 0.45); // Lying down it takes its length: it moves over, to stay in the picture.
      hero.position.set(aside * Math.cos(YAW), up, -aside * Math.sin(YAW)); hero.rotation.y = heading.x + spin;
      tilt.rotation.z = lay * 1.42; tilt.position.set(0, clamp(down.x) * 0.3 + lay * spec.size[0] * 0.85, 0);
      if (showing && (hurry ||= touch.last !== since)) film.step(dt * 10); // He touched: get on with it.
      else if (pace > 1) film.step(dt * (pace - 1));
      if (q) country.of(LAND.indexOf("night")).goer.visible = !q.plates.some((p) => p.includes("bus")); // No bus drives by, here or next door, while a plate speaks of one.
      country.air(country.of(k).name); // Night falls where the lamps are.
      if (size !== `${stage.wide}x${stage.high}` || room !== stage.room) arrange(true);
      // Up with it when it leaps.
      follow.to = Math.max(0, robot.air + up - 0.3) * 0.8; stage.eye.y.to = baseY + follow.step(dt);
      // The plates and the star.
      stage.camera.updateMatrixWorld();
      for (const c of cards) {
        const e = c.enter.step(dt), pop = 1 + c.pop.step(dt) * 0.02, dip = c.dip.step(dt);
        let [px, py] = c.drag || (c.free ? c.home : c.at);
        if (e < 0.999 && c.free && !c.drag) plan.upright ? (py += (1 - e) * (c.h * 1.6 + 40 + (plan.spots.length - 1 - c.i) * (c.h + 9))) : (px += (1 - e) * (c.w + 40));
        const up = c.up.step(dt); // Its turn to sound itself out: it comes up a little.
        hang(c.group, px, py + dip - up * c.h * 0.14, (c.free ? 1 : c.k) * pop * (c.drag ? 1.06 : 1) * (1 + up * 0.07));
      }
      if (goal) { const px = (stage.wide - room.right) / 2; hang(top, plan.upright ? px : stage.wide - room.right - plan.star * 0.6, 8 + plan.star / 2); goal.group.position.x = top.position.x; goal.group.position.z = top.position.z; goal.at0 = top.position.y; goal.group.scale.setScalar((plan.star * top.scale.x) / 1.1); }
    };
    newGoal(); arrange(true);
    stage.steps.add(step);
    if (goal.n > 2) wait(1.2).then(finish).then(next).catch(stopped); else next().catch(stopped); // He went home with a full star: it comes down, and is given first.
    step(0.016, stage.time);

    return {
      robot,
      see: () => ({ q, state, busy, cards, goal, n, road, here, right: q && right(), eyes: body.awake, land: country.of(LAND.indexOf("night")), ground: country.of(n), air: country.air.bind(country), all: country.all }),
      close() {
        closed = true; country.close(); stage.steps.delete(step); clearCards(); goal?.close(); bits.close(); x.close();
        hud.removeFromParent(); flat.dispose(); 
      },
    };
  },
};
