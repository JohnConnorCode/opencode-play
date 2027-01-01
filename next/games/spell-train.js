/* The spelling train. Letters are sounds, never names. */
import { around } from "../engine/carry.js";
import { Color, Euler, Group, Vector3 } from "../engine/three.js";
import { Spring, clamp, ease, mix } from "../engine/move.js";
import { Bits } from "../engine/bits.js";
import { Goal } from "../engine/goal.js";
import { Pip } from "../engine/pip.js";
import { Drift, Sky } from "../engine/sky.js";
import { Task } from "../engine/task.js";
import { Rest } from "../engine/weld.js";
import { thing } from "../things/index.js";
import { LONGS } from "./ship-world.js";
import * as R from "./spell-train-rules.js";
import * as W from "./spell-train-world.js";

const { PITCH, TRAY, DECK, RAIL, TILE, COUNTRIES } = W;
const ENGINE = -2.45, APART = 0.25, SLACK = 0.08, RIDER = 0.69, BIG = 1.3, RIDES = 4, DRIFT = 22; // SLACK: gap before they couple. DRIFT: less far is a tap.
const EXAMPLE = { level: 2, size: 3, gaps: 3, extra: 0 };
const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z), rad = Math.PI / 180;

export default {
  id: "train",
  skills: ["spell"],
  // The country the train stands in when he comes.
  ahead: (how, { keep }) => W.ahead(W.COUNTRIES[(keep.own("gus").trainJobs || 0) % 4].name),
  async open(app) {
    const { stage, touch, sound, keep, film } = app, offs = [];
    W.world(stage.paint.solid);
    let nth = keep.own("gus").trainJobs || 0, here = nth % 4;
    const root = new Group(), station = W.station(), cord = W.cord(), glow = W.glow(), bits = new Bits(stage);
    root.add(station.root, glow, cord.root);
    const light = (c) => ({ sky: [c.sky, c.sky], ground: "#a98d5c", sun: [c.sun[0], c.sun[1], c.from], lamps: [[[-6, 7, 5], 2.2, 2.8], [[7, 5, -3], 1.6, 2]], shade: 10 });
    const heaven = new Sky(stage, root, COUNTRIES[here].day, { from: -14, to: 6, sun: [0.2, 0.09], both: true });
    stage.show({ group: root, light: light(COUNTRIES[here]), round: W.ROUND, sky: heaven });
    station.dress(COUNTRIES[here].name);
    let skyAt = 0; // When the camera has come to rest, the sun goes back to its corner.

    let closed = false, phase = "come", round = null, task = null, train = null, goal = null, shown = false, example = keep.once("train:first"), touched = false, nowYou = false, starred = false, strip = null, showing = null, held = null, tug = false;
    // near: the word is full, the camera has glided in. cordOn: the whistle can be pulled.
    let pet = null, near = false, laid = "", cordOn = false, missed = false, lead = 0.3, told = null, telling = "", fullAt = 0, pipping = null, view = null;
    const pipTo = V(), under = V(), hang = { x: 0, y: 0, wide: 130, d: 8 };
    let ppu = 70, yaw = 0, pitch = 0, scroll = 0, stationAt = 0, plan = null, ride = null, now = 0, seen = "", puffAt = 0, hopAt = 0, shine = null, engine = null, trains = [];
    const used = [], missing = [], say = (slow) => round && sound.say(round.word, slow && { slow: true }), upright = () => stage.wide < stage.high * 0.9, phone = () => stage.wide < stage.high * 0.62;
    // After leave, nothing goes on.
    const after = (promise) => new Promise((yes) => promise.then(() => closed || yes()));
    const play = (...a) => after(film.play(...a)), wait = (s) => after(film.wait(s));
    const pip = new Pip(app, { up: station.root, at: [-3.2, DECK, 1.7], yaw: 0.35, size: 0.8 });
    const newGoal = () => (goal = new Goal(app, { up: root, at: [0, 4, 0], bits, of: ["gus", "train"] })).group.traverse((o) => o.isMesh && (o.userData.name ||= "Star"));
    newGoal();

    const tiles = new Map(), fars = new Map();
    const countryOf = (k) => (!plan || k >= plan.k + 4 ? here : k <= plan.k ? plan.from : (plan.from + [2, 3, 0][k - plan.k - 1]) % 4);
    function lay(map, make, at, z, reach) {
      const k0 = Math.round(scroll / TILE), want = new Set();
      for (let k = k0 - 4; k <= k0 + 4; k++) {
        const x = at(k);
        if (Math.abs(x) > reach) continue;
        const country = countryOf(k), key = k + " " + country;
        want.add(key);
        let m = map.get(key);
        if (!m) { m = make(COUNTRIES[country].name); m.position.z = z; map.set(key, m); root.add(m); }
        m.position.x = x;
      }
      for (const [key, m] of map) if (!want.has(key)) { m.removeFromParent(); map.delete(key); }
    }
    const nears = new Map(), lines = new Map(), company = new Map(), lent = {};
    let who = null, hopped = 0;
    const COMPANY = { meadow: [null, "truck", 7], snow: ["fox", "yip", 7.5], sea: ["crab", "snip", 8], night: ["frog", "frog", 8] };
    function foreground(dt) {
      const out = (ride || plan?.done) && upright() && plan, k = Math.round(scroll / TILE), name = COUNTRIES[countryOf(k)].name, rise = ride ? clamp(ride.t * 2) : 1;
      lay(nears, (n) => W.near(n, lent), (j) => (out && j >= plan.k && j <= plan.k + 4 ? (scroll - j * TILE) * W.NEAR : 999), 0, 34);
      for (const m of nears.values()) m.position.y = -6 * (1 - rise);
      for (const m of [...lines.values(), ...company.values()]) m.visible = false;
      who = null;
      hopped = Math.max(0, hopped - dt * 2);
      for (const m of nears.values()) if (m.userData.fish) {
        // He jumps as his pool passes.
        const { fish, splash } = m.userData, u = (m.position.x + 21) / 18, j = (u - 0.15) / 0.55;
        splash.visible = (u > 0.05 && u < 0.2) || (u > 0.68 && u < 0.92);
        splash.scale.setScalar(0.8 + (u < 0.5 ? u - 0.05 : u - 0.68) * 7);
        fish.visible = j > 0 && j < 1;
        fish.position.y = Math.sin(Math.PI * clamp(j)) * 2.2 - 0.2;
        fish.rotation.z = (clamp(j) - 0.5) * 1.5;
      }
      if (!out) return;
      let line = lines.get(name);
      if (!line) { line = W.side(name); lines.set(name, line); root.add(line); }
      line.visible = true;
      line.position.x = ((scroll % W.SIDE) + W.SIDE) % W.SIDE;
      const [word, , z] = COMPANY[name];
      let m = company.get(name);
      if (!m) { m = W.actor(word && lent[word]); company.set(name, m); root.add(m); if (word) m.scale.setScalar(2); if (word === "fox") m.rotation.y = -1.25; }
      const u = clamp(scroll / TILE - k + 0.5);
      m.visible = true;
      m.position.set(home(train, train.n) / 2 - 5.5 + u * 11, -6 * (1 - rise) + Math.abs(Math.sin(now * (name === "night" ? 4 : 9))) * (name === "night" ? 0.7 : 0.15) + Math.sin(Math.PI * hopped) * 1.1, z);
      if (m.children[0]) m.children[0].rotation.z = Math.sin(now * 7) * 0.45; // The crab waves.
      who = m;
    }
    const snowing = new Drift(stage, root, "snow", { x: [-13, 13], y: [0, 12], z: [-12, -1.5], n: 90 }); // Behind the train only.
    function land(dt = 0) {
      if (COUNTRIES[countryOf(Math.round(scroll / TILE))].name === "snow") snowing.step(dt); else snowing.visible = false;
      foreground(dt);
      if (!far) root.add((far = W.horizon()).mesh);
      const k0 = Math.round(scroll / TILE), names = [3, 2, 1, 0, -1, -2, -3].map((i) => COUNTRIES[countryOf(k0 + i)].name), key = scroll.toFixed(2) + names + skyNow.getHexString();
      if (key !== farKey) far.set(names, scroll - k0 * TILE, skyNow, stage.power);
      farKey = key;
      lay(tiles, W.tile, (k) => scroll - k * TILE, 0, upright() ? 24 : 29);
      lay(fars, W.far, (k) => (scroll - k * TILE) * 0.55 + 1, -14, 22);
      // Where the station stands, its own land is behind the line.
      for (const m of tiles.values()) m.userData.mid.visible = !(station.root.visible && Math.abs(m.position.x - station.root.position.x) < 12);
    }
    /* The sky and the sun of a country, gently. */
    const skyNow = new Color(COUNTRIES[here].sky);
    let farKey = "", far = null;
    async function weather(index, seconds) {
      const c = COUNTRIES[index], sky = new Color(c.sky), sun = new Color(c.sun[0]), from = V(...c.from).normalize(), was = [new Color(stage.place.light.sky[1]), stage.sun.color.clone(), stage.from.clone(), stage.power];
      stage.place.light.sky = [c.sky, c.sky];
      heaven.to(c.day);
      await play(seconds, (t) => { stage.renderer.setClearColor("#" + skyNow.copy(was[0]).lerp(sky, t).getHexString()); stage.sun.color.copy(was[1]).lerp(sun, t); stage.from.lerpVectors(was[2], from, t).normalize(); stage.power = mix(was[3], c.sun[1], t); stage.lamp(); });
    }

    const home = (t, i) => i * PITCH + (i >= t.n ? APART : 0);
    const broad = (text) => text.length > 1 || text === "m" || text === "w";
    const extra = (text, s) => (broad(text) ? Math.max(0, (text.length > 1 ? W.wideOf(text) : 1.06) * s - PITCH + 0.06) : 0); // how much longer a wagon is for it
    function addCar(t, coach) {
      const car = Object.assign(W.wagon(t.colour, coach), { wide: 0, dip: new Spring(0, 3.2, 0.28), shut: new Spring(0, 3.4, 0.4), away: 0, x: 0, rider: null });
      t.group.add(car.root);
      t.cars.push(car);
      t.lag.push(t.far);
      t.roll.wheels.count = t.cars.length * 2; t.roll.links.count = t.cars.length;
      return car;
    }
    function makeTrain(n, colour, rider) {
      const t = { n, group: new Group(), engine: W.engine(), roll: W.rolling(n + 1 + RIDES), cars: [], far: 0, lag: [], items: [], rider, colour, wait: V(), size: BIG };
      t.engine.root.position.x = ENGINE;
      t.group.add(t.engine.root, t.roll.wheels, t.roll.links);
      root.add(t.group, rider.group);
      for (let i = 0; i <= n; i++) addCar(t, i === n);
      trains.push(t);
      return t;
    }
    const drop3 = (who) => { who.group.removeFromParent(); who.group.traverse((m) => m.geometry?.dispose()); };
    function free(t) {
      trains = trains.filter((x) => x !== t);
      t.group.removeFromParent();
      t.roll.wheels.dispose(); t.roll.links.dispose();
      for (const it of t.items) { if (held?.it === it) held = null; it.off(); it.root.removeFromParent(); }
      W.drop(t.engine.root);
      for (const who of [t.rider, ...t.cars.map((c) => c.rider)]) if (who) drop3(who);
    }
    const trayAt = (i) => V(train.cars[i].x, TRAY, 0);

    async function passenger(word) {
      const spec = LONGS[word] || (await thing(word)), group = new Group(), turns = new Group(), parts = {};
      for (const [name, part] of Object.entries(spec.parts())) turns.add((parts[name] = W.mesh(part, spec.from?.[name] || [0, 0, 0])));
      spec.act?.(parts, 0);
      group.add(turns);
      group.scale.setScalar(BIG);
      turns.rotation.y = -((spec.view?.[0] ?? 20) > 40 ? 0.8 : 0.2);
      // Standing, he is drawn as one piece: with a long word on the train there was a draw too many.
      const still = new Rest(turns, stage.paint.solid);
      still.rest(true);
      return { word, spec, group, turns, parts, still, on: null, busy: false };
    }
    async function act(who, seconds = Math.min(1.6, who.spec.long || 2)) {
      if (who.busy) return void sound.play("tap", { gain: 0.35 }); // Still at it: a finger on it is answered all the same.
      who.busy = true;
      who.still.rest(false);
      sound.play(who.spec.sound, { gain: 0.7 });
      await play(seconds, (t) => { who.spec.act?.(who.parts, t); who.turns.position.y = Math.sin(Math.PI * clamp(t * 2.4)) * 0.3; }, (t) => t);
      who.busy = false;
      who.still.rest(true);
    }

    function item(t, data) {
      const made = W.block(data.text), it = { data, text: data.text, root: made.root, light: made.light, tray: null, home: V(), aim: null, x: new Spring(0, 4, 0.7), y: new Spring(0, 4, 0.7), z: new Spring(0, 4, 0.7), tip: new Spring(0, 2.6, 0.3), wig: new Spring(0, 2.4, 0.18), size: new Spring(1, 3, 0.55), big: 1, ride: 1, k: 0, flying: false, turn: 0, gone: false, lift: 0 };
      root.add(it.root);
      it.off = touch.add({
        at: () => it.root.position.clone().add(V(0, 0.75 * it.k, 0)), box: () => around(stage, it.root, it.root.position.clone().add(V(0, 0.75 * it.k, 0))), shape: () => it.root, off: () => t !== train || it.gone || (phase !== "play" && phase !== "demo"),
        down: (p) => { const was = it.tray; take(); if (was !== null && it.tray === null) return; sound.letter(data.text); it.tip.kick(1.4); if (!data.fixed && !held) { held = { it, p, went: 0 }; it.aim = null; sound.play("lift", { gain: 0.5 }); } else hop(it); },
        move: (p) => { if (held?.it !== it) return; held.p = p; held.went = Math.max(held.went, Math.hypot(p.x - p.from[0], p.y - p.from[1])); },
        up: (p, sure) => { if (held?.it !== it) return; const h = held; held = null; if (h.went >= DRIFT) drop(it, sure, [p.x, p.y]); else if (sure) tapped(it); },
      });
      return it;
    }
    const hop = (it) => (it.lift = 0.45);
    function tapped(it) {
      if (phase !== "play") return hop(it);
      if (it.tray !== null) return move(it, null);
      const i = round.trays.indexOf(null);
      if (i < 0) return hop(it);
      move(it, i, 0.34, 1);
    }
    const seat = (t, it, out = V()) => (it.tray === null ? out.copy(it.home) : out.set(t.cars[it.tray].x, TRAY + t.cars[it.tray].body.position.y, 0));
    function settle(t, it) { const s = seat(t, it); it.x.set(s.x); it.y.set(s.y); it.z.set(s.z); it.root.position.copy(s); }
    async function fly(t, it, high = 0.8, seconds = 0.38) {
      it.flying = true;
      const from = it.root.position.clone(), turn = ++it.turn, to = V();
      await play(seconds, (k) => { if (it.turn !== turn) return; it.root.position.lerpVectors(from, seat(t, it, to), k); it.root.position.y += Math.sin(Math.PI * k) * high; }, ease.inOut);
      if (it.turn !== turn) return;
      it.flying = false;
      settle(t, it);
      if (it.tray !== null) { sound.play("wood", { rate: 0.95 + it.data.id * 0.03 }); t.cars[it.tray].dip.kick(-1.6); } else sound.play("tap");
      it.tip.kick(it.tray === null ? 2.2 : 0.8);
    }
    function move(it, tray, seconds, high = 0.15) {
      for (const m of R.put(round, it.data.id, tray)) {
        const b = train.items[m.id];
        b.tray = m.to;
        fly(train, b, b === it ? (m.to === null ? 0.9 : high) : 1.1, b === it && m.to !== null ? seconds || 0.24 : 0.45);
      }
    }
    function drop(it, sure, finger) {
      let best = null, near = Math.max(56, ppu * 0.95);
      // Upright: a drop anywhere over the train counts.
      if (strip && sure) {
        if (finger[1] > strip[0] && finger[1] < strip[1]) {
          const x = (i) => Math.abs(stage.spot(trayAt(i))[0] - finger[0]);
          const order = round.parts.map((_, i) => i).filter((i) => round.trays[i] === null || !round.blocks[round.trays[i]].fixed).sort((a, b) => x(a) - x(b));
          best = (it.tray === null ? order.find((i) => round.trays[i] === null) : undefined) ?? order[0] ?? null;
        }
        return move(it, best);
      }
      if (sure && it.aim) {
        const at = (p) => stage.spot(p.clone().add(V(0, 0.75, 0))), s = at(it.aim), far = (c) => Math.min(Math.hypot(s[0] - c[0], s[1] - c[1]), Math.hypot(finger[0] - c[0], finger[1] - c[1])), homeward = far(at(it.home));
        round.parts.forEach((_, i) => { const id = round.trays[i]; if (id !== null && round.blocks[id].fixed) return; const d = far(at(trayAt(i))); if (d < near && (it.tray !== null || d < homeward)) { near = d; best = i; } });
      }
      move(it, sure ? best : it.tray);
    }

    const pull = new Spring(0, 3.5, 0.45), lift = new Spring(1, 1.8, 0.6), sway = new Spring(0, 1.1, 0.2);
    const knob = () => cord.root.position.clone();
    // On the ride the steam rises clear of the letters.
    const smoke = (at, big, up = ride ? 3.4 : 0.9) => bits.add({ kind: "puff", p: at, v: V(0.4 + (ride ? 4.5 : 0) + Math.random() * 0.3, up, (Math.random() - 0.5) * 0.3), life: 2.1, big, drag: 0.7, c: new Color("white") });
    const whistle = (long) => { sound.play(long ? "whistle" : "toot", { gain: 0.8 }); sound.play("steam", { gain: 0.6 }); for (let i = 0; i < (long ? 6 : 3); i++) smoke(V(train.group.position.x + ENGINE + 1, 2.6, 0), 0.2 + i * 0.04, 1.4 + i * 0.3); };
    const funnel = () => V(train.group.position.x + ENGINE + train.engine.funnel[0], train.engine.funnel[1], 0);
    const dust = (x, n = 3) => bits.puff(V(x, RAIL, 0.6), n, { size: 0.13, up: 0.35, wide: 0.8 });
    offs.push(touch.add({
      at: knob, first: true, reach: () => hang.wide * 0.5, off: () => !cordOn,
      down: () => { take(); tug = true; pull.to = 0.3; sound.play("chain"); },
      move: (p) => { if (tug) pull.to = clamp((p.y - p.from[1]) / 60, 0.3, 1); },
      up: (_, sure) => { const was = tug; tug = false; pull.to = 0; if (was && sure) { pull.kick(3.5); pulled(); } },
    }));
    function pulled() {
      const got = (phase === "play" || phase === "demo") && R.read(round);
      if (got) return got.right ? right() : wrong(got);
      whistle();
      if (phase === "play") { light_(round.trays.indexOf(null), 1.4); if (telling === "build") told.wrong(); }
    }
    /* Left alone for five seconds, Pip runs under the handle and pulls it himself. */
    async function pipPulls() {
      const mine = (pipping = { at: touch.last });
      pip.hands(2.6);
      await wait(0.7);
      if (pipping !== mine) return;
      pip.hop(3.6);
      await wait(0.25);
      if (pipping !== mine) return;
      pipping = null; pip.hands(0.25); pull.kick(6); sound.play("chain");
      pulled();
    }
    /* The handle hangs where the layout wants it on the screen, near the glass, and wobbles. */
    function dangle(dt) {
      const on = near && !showing && (phase === "play" || phase === "demo") && R.full(round);
      if (on !== cordOn) {
        cordOn = on; lift.to = on ? 0 : 1; pipping = null;
        if (on) {
          fullAt = now; sway.kick(5); sound.play("chime");
        }
      }
      lift.step(dt); pull.step(dt); sway.step(dt);
      cord.root.visible = lift.x < 0.97;
      if (!cord.root.visible) return;
      const c = stage.camera, s = (hang.wide * hang.d * 2 * Math.tan((c.fov * Math.PI) / 360)) / (stage.high * cord.wide), swing = sway.x * 0.1 + Math.sin(now * 2.6) * 0.035, above = (hang.y + hang.wide) / (hang.wide / cord.wide);
      cord.root.position.set((hang.x / stage.wide) * 2 - 1, 1 - (hang.y / stage.high) * 2, 0.5).unproject(c).sub(c.position).setLength(hang.d).add(c.position);
      cord.root.quaternion.copy(c.quaternion);
      cord.root.translateX(Math.sin(swing) * 2 * s);
      cord.root.translateY((lift.x * above - pull.x * 0.4) * s);
      cord.root.rotateZ(swing);
      cord.root.scale.setScalar(s);
      cord.halo.scale.set(1 + 0.07 * Math.sin(now * 6), 0.62 + 0.05 * Math.sin(now * 6), 1);
    }
    const light_ = (tray, seconds) => (shine = { tray, until: now + seconds });

    /* ---------- the screen ---------- */
    /* Nearest camera showing these points. part: { top, high } down the screen. */
    const rel = V();
    function frame(points, turn, down, atOnce, part) {
      const a = turn * rad, b = down * rad, right = V(Math.cos(a), 0, -Math.sin(a)), up = V(-Math.sin(a) * Math.sin(b), Math.cos(b), -Math.cos(a) * Math.sin(b)), ahead = V(-Math.sin(a) * Math.cos(b), -Math.sin(b), -Math.cos(a) * Math.cos(b));
      const room = (stage.room = { left: 6, right: 6, top: 8, bottom: 24 }), t = Math.tan((stage.camera.fov * Math.PI) / 360), fw = (stage.wide - room.left - room.right) / stage.wide, fh = (stage.high - room.top - room.bottom) / stage.high;
      const q = points.map((p) => [p.dot(right), p.dot(up), p.dot(ahead)]), middle = (i) => (Math.min(...q.map((x) => x[i])) + Math.max(...q.map((x) => x[i]))) / 2;
      let u = middle(0), v = middle(1), d = 10;
      const w = middle(2), tw = t * (stage.wide / stage.high) * fw, th = t * fh;
      for (let n = 0; n < 8; n++) {
        d = Math.max(...q.map((x) => Math.max(Math.abs(x[0] - u) / tw, Math.abs(x[1] - v) / th) - (x[2] - w))) * (part?.snug ? 1 : 1.02);
        for (const [i, k] of [[0, tw], [1, th]]) { const s = q.map((x) => (x[i] - (i ? v : u)) / (d + x[2] - w)), off = ((Math.min(...s) + Math.max(...s)) / 2) * d; if (i) v += off; else u += off; }
      }
      const k = stage.high / (2 * t), cx = stage.wide / 2, cy = (room.top + stage.high - room.bottom) / 2;
      if (part) {
        const on = (i) => q.map((x) => ((x[i] - (i ? v : u)) / (d + x[2] - w)) * k), span = (l) => Math.max(...l) - Math.min(...l);
        for (let n = 0; n < 4; n++) {
          d *= Math.max(1, span(on(1)) / part.high);
          if (!part.mid) u += ((Math.max(...on(0)) - (stage.wide - room.right - cx)) * d) / k;
          v -= ((cy - Math.max(...on(1)) - part.top) * d) / k;
        }
      }
      ppu = k / d;
      const at = V().addScaledVector(right, u).addScaledVector(up, v).addScaledVector(ahead, w), eye = at.clone().addScaledVector(ahead, -d);
      stage.look({ at: at.toArray(), w: 0.1, h: d * 2 * th, yaw: a, pitch: b }, atOnce);
      yaw = a; pitch = b;
      const ground = (x, y) => { const way = ahead.clone().addScaledVector(right, (x - cx) / k).addScaledVector(up, (cy - y) / k); return eye.clone().addScaledVector(way, (DECK - eye.y) / way.y); };
      return {
        d, ground, near: (y) => k / ground(cx, y).sub(eye).dot(ahead),
        where: (x, y) => at.clone().addScaledVector(right, (x - cx) / ppu).addScaledVector(up, (cy - y) / ppu),
        project: (p) => { const r = rel.copy(p).sub(eye), z = r.dot(ahead); return [cx + (r.dot(right) / z) * k, cy - (r.dot(up) / z) * k]; },
      };
    }
    function outline(rider, view, at = view.ground(stage.wide / 2, stage.high * 0.7), scale = 1) {
      const was = rider.group.scale.x, stood = rider.group.position.clone(), feet = view.project(at), p = V();
      let left = Infinity, rightmost = -Infinity, top = Infinity, bottom = -Infinity;
      rider.group.position.copy(at); rider.group.scale.setScalar(scale); rider.group.updateMatrixWorld(true);
      rider.group.traverse((m) => {
        const a = m.geometry?.attributes.position;
        for (let i = 0; a && i < a.count; i += 1 + (a.count >> 9)) { const [x, y] = view.project(p.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld)); left = Math.min(left, x); rightmost = Math.max(rightmost, x); top = Math.min(top, y); bottom = Math.max(bottom, y); }
      });
      rider.group.scale.setScalar(was); rider.group.position.copy(stood);
      return { left, right: rightmost, wide: rightmost - left, high: bottom - top, x: (left + rightmost) / 2 - feet[0], y: bottom - feet[1] };
    }
    function layout(atOnce) {
      seen = stage.wide + " " + stage.high;
      const t = train, n = t.n, loose = t.items.filter((x) => !x.data.fixed), straight = upright(), end = home(t, n);
      station.apron.visible = straight;
      pet.group.visible = false;
      strip = null;
      // reserve: room for longer pair wagons.
      const pairs = t.items.filter((x) => broad(x.text)).slice(0, n), on = near ? 1.55 : straight ? (pairs.length ? 1.46 : 1.52) : 0;
      t.reserve = pairs.reduce((sum, x) => sum + extra(x.text, (on || 1.25) / (x.text.length > 1 ? W.PAIRED : 1)), 0);
      for (const it of t.items) it.ride = 0;
      t.roll.lite(straight);
      // No letter left on the floor, upright: the train comes down and nearer.
      const aboard = straight && loose.every((x) => x.tray !== null || x.gone);
      if (near || aboard) view = word(t, atOnce, !near);
      else if (straight) view = across(t, loose, atOnce);
      else {
        const points = [V(ENGINE - W.NOSE - 0.1, 2.75, 0), V(ENGINE - W.NOSE, RAIL, 0.6), V(ENGINE + 0.9, 2.75, 0), V(end + 0.65, TRAY + 1.3, 0), V(end + 0.65, RAIL, 0.55)];
        for (let i = 0; i < n; i++) points.push(V(home(t, i), TRAY + 1.7, 0), V(home(t, i), RAIL, 0.6));
        points.push(V(end + t.reserve + 0.65, RAIL, 0.55), V(end + t.reserve + 0.65, TRAY + 1.3, 0));
        view = beside(t, loose, points, n <= 4 ? 9 : 15, 18, atOnce);
      }
      for (const it of t.items) {
        it.ride = (on || it.big) / (it.text.length > 1 ? W.PAIRED : 1);
        if (!it.k || atOnce) it.k = it.tray === null ? it.big : it.ride;
      }
      const at = view.where(stage.wide - 62, 70);
      goal.group.scale.setScalar(92 / (1.2 * ppu)); goal.group.position.x = at.x; goal.group.position.z = at.z; goal.at0 = at.y;
      if (atOnce) pip.group.position.copy(pipTo);
      if (t.rider && (atOnce || phase === "come")) { t.rider.group.position.copy(t.wait); if (phase !== "come") t.rider.group.scale.setScalar(t.size); }
      if (atOnce) heaven.place(); else skyAt = now + 1.2;
    }
    /* Upright, a cat on a rug in the floor left over. o: its outline; x, y: its foot on the screen. */
    function sit(view, x, y, o, k) {
      pet.group.position.copy(view.ground(x - o.x * k, y - o.y * k));
      pet.group.scale.setScalar(k);
      pet.group.visible = round.word !== "cat";
    }
    const pipSpot = (view, x, floor) => { const s = view.near(floor); return view.ground(clamp(x, 0.65 * s + 10, stage.wide - 0.65 * s - 10), floor - 6 - 0.2 * s); };
    /* The thing whole inside the sides of the picture, its feet on the line y. */
    function stand(t, view, x, y, who, size) {
      for (let pass = 0; ; pass++) {
        t.wait.copy(view.ground(x - who.x * size, y - who.y * size));
        const b = outline(t.rider, view, t.wait, size), move = b.left < 14 ? 14 - b.left : b.right > stage.wide - 14 ? stage.wide - 14 - b.right : 0;
        if (!move || pass) return (t.size = size);
        x += move;
      }
    }
    /* A block whole inside the sides of the picture: its place along the line y, moved in if need be. */
    const turned = new Euler(), corner = V();
    function place(view, it, k, x, y) {
      const geo = it.root.geometry;
      if (!geo.boundingBox) geo.computeBoundingBox();
      const { min, max } = geo.boundingBox;
      turned.set(-pitch * 0.55, yaw, 0, "YXZ");
      for (let pass = 0; ; pass++) {
        const at = view.ground(x, y);
        let left = Infinity, right_ = -Infinity;
        for (let i = 0; i < 8; i++) { const sx = view.project(corner.set(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z).multiplyScalar(k).applyEuler(turned).add(at))[0]; left = Math.min(left, sx); right_ = Math.max(right_, sx); }
        const move = left < 11 ? 11 - left : right_ > stage.wide - 11 ? stage.wide - 11 - right_ : 0;
        if (!move || pass > 1) return it.home.copy(at);
        x += move;
      }
    }
    /* Upright, while he builds: wagons and cab across the whole picture, the letters right under them, the thing and Pip at the bottom. */
    function across(t, loose, atOnce) {
      const end = home(t, t.n) + t.reserve, { wide, high } = stage;
      /* The engine whole in front. Where the letters on the wagons would get too small, its front goes out at the left, but never so far
         that the full word could no longer grow. */
      const last = end + SLACK * (t.n + 1) + 0.6;
      const most = Math.max((wide - 12) / (t.n >= 4 ? 37.5 : 33.5), 1.45 * (end - PITCH - APART + 1.3));
      const left = Math.max(ENGINE - W.NOSE - 0.05, last - most);
      const points = [V(left, RAIL, 0.6), V(left, 2.75, 0), V(last, TRAY + 1.3, 0), V(last, RAIL, 0.55)];
      for (let i = 0; i < t.n; i++) points.push(V(home(t, i) + SLACK * (i + 1), TRAY + 2.2, 0));
      t.span = last - left;
      const pad = Math.max(26, high * 0.035), air = high * 0.03;
      // Avoid two wide pair blocks in one row.
      const pairs = loose.filter((x) => x.text.length > 1), order = pairs.length > 1 ? loose.filter((x) => x.text.length < 2) : [...loose];
      if (pairs.length > 1) pairs.forEach((x, i) => order.splice(Math.min(i * 3, order.length), 0, x));
      const small = wide < 360; // The smallest phone: everything but the letters gives up room.
      let top = high * 0.2, view, rails, who, size, big, plan, cat, catSize;
      // As high as that letter stands: an "o" needs less room than a "d".
      const tallOf = (x) => { const geo = x.root.geometry; if (!geo.boundingBox) geo.computeBoundingBox(); return geo.boundingBox.max.y - geo.boundingBox.min.y; };
      const rows = (big, per, extras) => {
        const all = [], guess = Math.ceil(loose.length / per) + 1;
        let row = null;
        for (const x of [...order, ...extras]) {
          /* Nearer rows show larger. */
          const size_ = (down) => {
            const s = view.near(high - pad - (high - pad - rails) * (1 - Math.min(1, (down + 1) / guess)));
            const u = big * view.near(high * 0.75); // Every loose letter is as large on the screen, in whatever row.
            return x === "pet" ? [cat.wide * catSize + 10, cat.high * catSize + 10] : x === "who" ? [who.wide * size + 10, who.high * size + 10] : x === "pip" ? [1.5 * s, 1.5 * s] : [(W.wideOf(x.text) + 0.26) * u, (tallOf(x) * 0.95 + (small ? 0.12 : 0.25)) * u];
          };
          const block = typeof x !== "string";
          let [w, h] = size_(Math.max(0, all.length - 1));
          if (!row || row.wide + w > wide - 16 || (block && row.blocks >= per)) { [w, h] = size_(all.length); all.push((row = { list: [], wide: 0, high: 0, blocks: 0 })); }
          row.list.push({ x, w, h }); row.wide += w; row.high = Math.max(row.high, h); row.blocks += block ? 1 : 0;
        }
        return { all, high: all.reduce((sum, r) => sum + r.high, 0) };
      };
      for (let pass = 0, lo, hi, best = Infinity, at; pass < 12; pass++) {
        view = frame(points, 6, 20, atOnce, { top, high: high * 0.42, snug: true });
        rails = Math.max(view.project(V(ENGINE, RAIL, 0.75))[1], view.project(V(last, RAIL, 0.75))[1]);
        who ||= t.rider && outline(t.rider, view, view.ground(wide / 2, high - pad)); size = who && Math.max(BIG, (small ? 108 : 102) / who.high, Math.min(clamp(high * (small ? 0.15 : 0.2), 80, 300) / who.high, (wide * 0.46) / who.wide));
        // The cat takes only width the rider and Pip leave.
        cat ||= outline(pet, view, view.ground(wide / 2, high - pad));
        catSize = Math.min(size || BIG, (wide * 0.27) / cat.wide, (wide - 56 - (who ? who.wide * size : 0) - 1.5 * view.near(high - pad)) / cat.wide);
        const extras = [who && "who", catSize * cat.wide > 70 && "pet", "pip"].filter(Boolean);
        const least = rails - top + Math.max(small ? 60 : 100, high * 0.1), room = high - pad - air - least;
        // Three blocks to a row, or four where that leaves them larger.
        big = 0;
        for (const per of [3, 4]) for (let size_ = 3.4; size_ > big * 1.08; size_ *= 0.96) {
          const it = rows(size_, per, extras);
          if ((it.high <= room && 1.55 * size_ * view.near(high * 0.75) <= Math.max(170, high * (loose.length > 4 ? 0.25 : 0.31))) || size_ < 0.7) { big = size_; plan = it; break; }
        }
        // The train stands on top of what lies under it.
        const want = Math.max(least, high - pad - air - plan.high);
        const off = want - rails;
        if (pass > 0 && Math.abs(off) < 8) break;
        if (pass === 11) break;
        /* What is near grows and shrinks as the train moves, and rows can jump: between a place too high and one too low the middle,
           and at the end the best one found where no letter stands on the train. */
        if (off > -8 && off < best) { best = off; at = top; }
        if (off > 0) lo = top; else hi = top;
        top = pass === 10 && at !== undefined ? at : lo !== undefined && hi !== undefined ? (lo + hi) / 2 : top + off * 0.6;
      }
      strip = [rails - 220, rails + 34];
      // What room is left between train and letters is shared out between the rows.
      const spare = Math.max(0, high - pad - plan.high - rails - air), lead = Math.min(spare, high * 0.03), each = (spare - lead) / Math.max(1, plan.all.length - 1);
      let bottom = high - pad - plan.high - spare + lead, pipAt;
      for (const row of plan.all) {
        bottom += row.high;
        const free_ = Math.max(0, wide - row.wide) / (row.list.length + 1);
        let at = free_;
        for (const { x, w } of row.list) {
          const cx = at + w / 2;
          at += w + free_;
          if (x === "who") stand(t, view, cx, bottom - 4, who, size);
          else if (x === "pet") sit(view, cx, bottom - 4, cat, catSize);
          else if (x === "pip") pipAt = pipSpot(view, cx, bottom);
          else { const u = big * view.near(high * 0.75); x.big = u / view.near(bottom); place(view, x, x.big, cx, bottom - 0.16 * u); }
        }
        bottom += each;
      }
      for (const it of t.items) { if (it.data.fixed) it.big = big; }
      pipTo.copy(pipAt);
      station.luggage.visible = false;
      return view;
    }
    /* The last wagon is filled: in on the word. The handle swings down under it; what is still on the floor stands below. */
    function word(t, atOnce, low) {
      const { wide, high } = stage, n = t.n, end = (n - 1) * PITCH + t.reserve, tall = upright();
      // Never nearer than 1.75 times, so that the cab stays in sight where the word is short.
      const span = Math.max(end + 1.3, (t.span || 0) / 1.75), mid = end / 2, points = [mid - span / 2, mid + span / 2].flatMap((x) => [V(x, RAIL, 0.6), V(x, TRAY + 3.3, 0)]);
      const view = frame(points, tall ? 4 : -3, tall ? 18 : 16, atOnce, { top: high * (tall ? (low ? 0.24 : 0.11) : 0.05), high: high * (tall ? 0.48 : 0.66), mid: true });
      const rails = view.project(V(mid, RAIL, 0.75))[1], pad = Math.max(26, high * 0.035), floor = high - pad, s = view.near(high * 0.85);
      let grown = 0, x = wide / 2, best = Infinity;
      // The rope goes up between two letters.
      for (let i = 0; i < n - 1; i++) {
        const it = t.items[round.trays[i]];
        grown += extra(it.text, it.ride);
        const sx = view.project(V((i + 0.5) * PITCH + grown, TRAY + 1, 0))[0];
        if (Math.abs(sx - wide / 2) < best) { best = Math.abs(sx - wide / 2); x = sx; }
      }
      const W_ = clamp(Math.min(wide * 0.3, high * 0.32), 112, 180);
      const spare = t.items.filter((b) => b.tray === null && !b.gone), who = t.rider && outline(t.rider, view, view.ground(wide * 0.8, floor - 40));
      const tallest = Math.min(clamp(high * 0.2, 90, 240), floor - rails - 12);
      let big = Math.min(2, tallest / (1.68 * s)), size = who && Math.min(Math.max(BIG, tallest / who.high), (wide * 0.3) / who.wide);
      const fit = (wide - 30) / (1.6 * s + spare.reduce((a, b) => a + (W.wideOf(b.text) + 0.3) * big * s, 0) + (who ? who.wide * size + 16 : 0));
      if (fit < 1) { big *= fit; size *= fit; }
      const things = [{ pip: 1, w: 1.6 * s }, ...spare.map((b) => ({ b, w: (W.wideOf(b.text) + 0.3) * big * s }))];
      if (who) things.push({ who: 1, w: who.wide * size + 16 });
      const sum = things.reduce((a, o) => a + o.w, 0), one = sum + W_ * 1.2 + 40 < wide, half = things.length >> 1;
      const rowHigh = Math.max(who ? who.high * size : 0, spare.length ? 1.68 * big * s : 0, 1.5 * s);
      Object.assign(hang, { x: clamp(x, W_ * 0.62, wide - W_ * 0.62), y: one ? floor - W_ * 0.5 : clamp(high * 0.68, rails + W_ * 0.45, Math.max(rails + W_ * 0.45, floor - rowHigh - W_ * 0.35)), wide: W_, d: view.d * 0.55 });
      // One row with the handle in the middle where there is room, else the others in a row of their own at the bottom.
      const lay = (list, from, to) => {
        const air = Math.max(0, to - from - list.reduce((a, o) => a + o.w, 0)) / (list.length + 1), squeeze = Math.min(1, (to - from) / list.reduce((a, o) => a + o.w, 0));
        let at = from + air;
        for (const o of list) {
          const cx = at + (o.w * squeeze) / 2;
          at += o.w * squeeze + air;
          if (o.pip) pipTo.copy(pipSpot(view, cx, floor));
          else if (o.who) stand(t, view, cx, floor - 16, who, size);
          else { o.b.big = big; place(view, o.b, big, cx, floor - 6); }
        }
      };
      if (one) { lay(things.slice(0, half), 0, hang.x - W_ * 0.6); lay(things.slice(half), hang.x + W_ * 0.6, wide); }
      else lay(things, 0, wide);
      under.copy(view.ground(hang.x, Math.min(high - 20, hang.y + W_ * 0.7)));
      if (low && tall) {
        const cat = outline(pet, view, view.ground(wide / 2, floor - 30));
        sit(view, wide / 2, floor - 30, cat, Math.min(size || BIG, (wide * 0.3) / cat.wide));
      }
      if (tall) strip = [rails - high * 0.34, rails + 34];
      station.luggage.visible = false;
      return view;
    }
    /** Sideways: the train above, the loose letters below it in one row. Never two rows: the front one hid up to four fifths of a letter behind it. And never as one word.
        The row stands beside the engine; or, when many letters would come out small there, nearer to him and as long as the picture, below the wheels of the whole train. Whichever shows letters and train larger. */
    function beside(t, loose, points, a, b, atOnce) {
      const n = t.n, end = home(t, n) + t.reserve, deep = clamp(2 - stage.wide / stage.high, 0, 0.7), lean = Math.tan(a * rad);
      const lay = (near) => {
        let big = near || stage.wide < stage.high * 1.6 ? 1.15 : 1, z = 2.8 + deep * 2.4 + (big - 1) * 1.4 + (near ? 2.2 : 0), view, homes, shift = 0, high;
        // Again if the letters would be too small, or one would lie over the engine's wheels.
        for (let pass = 0; pass < 6; pass++) {
          const wide = (x) => (W.wideOf(x.text) + 0.55) * big, sum = loose.reduce((s, x) => s + wide(x), 0);
          let x = (near ? (ENGINE - 1.2 + end + 1.5) / 2 - sum / 2 + (z - 0.5) * lean : Math.max(((n - 1) * PITCH) / 2 - sum / 2, ENGINE + 1.85 + (z - 0.5) * lean)) + shift;
          homes = loose.map((l) => { const w = wide(l); x += w; return V(x - w / 2, DECK, z); });
          t.wait.set(near ? end + 0.4 : Math.max(end + 0.4, ...homes.map((h) => h.x + 0.85 * big + 0.8)), DECK, 1.9 + deep); t.size = BIG;
          pipTo.set(ENGINE - 0.9, DECK, (near ? 1.7 : 2.3) + deep);
          station.luggage.position.set(Math.min(...homes.map((h) => h.x)) - 0.7 * big - 7.8, 0, homes[0].z - 1.8); station.luggage.visible = true;
          const all = [...points, V(t.wait.x + 1.15, DECK, t.wait.z + 0.3), V(t.wait.x, DECK + 1.8, t.wait.z), pipTo.clone().add(V(-0.75, 0, 0)), pipTo.clone().add(V(0, 1.2, 0))];
          // A block of two letters is wider than one of one: each counts as wide as it is.
          for (const [i, h] of homes.entries()) for (const s of [-1, 1].map((k) => k * Math.max(0.55, (W.wideOf(loose[i].text) / 2 + 0.08) * big))) all.push(V(h.x + Math.cos(a * rad) * s, DECK, h.z - Math.sin(a * rad) * s), V(h.x + Math.cos(a * rad) * s, DECK + 1.6 * big, h.z - Math.sin(a * rad) * s));
          view = frame(all, a, b, atOnce);
          high = Math.min(...homes.map((h) => view.project(V(h.x, DECK, h.z))[1] - view.project(V(h.x, DECK + 1.6 * big, h.z))[1]));
          const small = !near && pass < 3 && high < 84; // The low letters, such as n, are a seventh lower: they too come out at 72.
          // How far, on the screen, the block that reaches furthest left lies over the wheels.
          const hubs = [0.16, 0.84].map((y) => view.project(V(ENGINE + 1.6, y, 0.5))), edge = Math.max(...hubs.map((p) => p[0])), low = Math.max(...hubs.map((p) => p[1]));
          let into = 0, over = 0;
          loose.forEach((x, i) => { const h = homes[i], [sx, sy] = view.project(V(h.x - (W.wideOf(x.text) / 2 + 0.08) * big, DECK + 1.6 * big, h.z)); if (sy < low && sx < edge + 4) { into = Math.max(into, edge + 4 - sx); over = Math.max(over, low - sy); } });
          if (!small && !into) break;
          if (near) z += (over + 4) / (ppu * Math.sin(b * rad)); else shift += into / ppu;
          if (small) big = Math.min(1.45, (big * 88) / high);
        }
        return { view, homes, big, size: Math.min(high, 1.5 * ppu) };
      };
      let it = lay(false); const size = it.size, far = size < 90 && lay(true); if (far) it = far.size > size ? far : lay(false);
      let k = 0;
      for (const l of t.items) { l.big = it.big; if (!l.data.fixed) l.home.copy(it.homes[k++]); }
      return it.view;
    }

    async function next(first, built) {
      phase = "come"; near = false; laid = ""; missed = false; telling = "";
      const rules = example ? EXAMPLE : keep.rules("spell"), long = rules.size >= 6 ? ["dragon", "rocket"] : [];
      let word, rider;
      for (let i = 0; i < 40 && !rider; i++) {
        word = R.pickWord(rules, { keep, used, missing, long });
        rider = await passenger(word).catch(() => (missing.push(word), null));
        if (closed) return;
      }
      used.push(word); used.splice(0, used.length - 5);
      round = R.makeRound(word, rules);
      task = new Task(app, { game: "train", skill: "spell", item: word, most: Math.min(rules.gaps, round.parts.length) > 1 ? 3 : 2 });
      shown = false; shine = null;
      const t = (train = makeTrain(round.parts.length, nth % W.PAINTS.length, rider));
      t.items = round.blocks.map((data) => item(t, data));
      round.trays.forEach((id, i) => id !== null && (t.items[id].tray = i));
      t.far = -15; t.lag.fill(-15);
      run(t, 0);
      layout(first);
      built?.();
      t.items.forEach((it, k) => {
        settle(t, it);
        if (it.data.fixed) return;
        it.flying = true;
        const late = 0.15 + k * 0.08, turn = ++it.turn;
        it.root.visible = false;
        play(late + 0.45, (_, raw) => { if (it.turn !== turn) return; const q = clamp((raw * (late + 0.45) - late) / 0.45); it.root.position.copy(it.home).y += 7 * (1 - ease.in(q)); it.root.visible = q > 0.01; }).then(() => { if (it.turn !== turn) return; it.flying = false; it.root.visible = true; settle(t, it); it.tip.kick(2); sound.play("wood-down", { gain: 0.4, rate: 0.9 + k * 0.06 }); });
      });
      rider.group.scale.setScalar(0.01);
      rider.group.position.copy(t.wait);
      play(0.6, (q) => rider.group.scale.setScalar(Math.max(0.01, t.size * q)), ease.back);
      sound.play("chuff");
      await play(0.75, (q) => (t.far = mix(-15, 0, q)), ease.out);
      sound.play("clink");
      jolt(t);
      phase = "play";
      act(rider, 1);
      await wait(0.3);
      if (example) say();
      if (goal.n >= 3) await celebrate();
      if (example) return demo();
      if (!nowYou) return;
      nowYou = false;
      say();
      await wait(1.2);
      if (!touched && phase === "play") sound.say("Now you!");
    }
    /* The couplings take up one after the other, dust under each, and the engine breathes out. */
    function jolt(t) {
      t.engine.body.position.y = -0.06;
      dust(ENGINE - 0.6, 5);
      for (let i = 0; i < 3; i++) smoke(funnel(), 0.24 + i * 0.05, 1.1 + i * 0.35);
      t.cars.forEach((car, i) => wait(i * 0.07).then(() => { if (!trains.includes(t)) return; car.dip.kick(i % 2 ? 1.2 : -1.6); dust(car.x, 2); }));
    }
    function take() { if (phase === "play") hush(); touched = true; if (phase === "demo") { phase = "play"; example = false; pull.to = 0; } if (ride) ride.fast = 3; }
    async function demo() {
      touched = false;
      await wait(0.9);
      if (touched || phase !== "play") { example = false; return; }
      phase = "demo";
      // The voice, and the hand once, on the first block the app is about to move.
      const first = train.items[R.wanted(round)[0].id], watch = app.guide.do({ say: "Watch me!", at: () => first.root.position.clone().add(V(0, 0.75, 0)), off: () => phase !== "demo" });
      await wait(2);
      watch.done();
      for (const w of R.wanted(round)) {
        if (phase !== "demo") return;
        task.give();
        move(train.items[w.id], w.tray, 0.6);
        sound.letter(train.items[w.id].text);
        await wait(0.85);
      }
      if (phase !== "demo") return;
      // The handle comes down; Pip's friend shows the pull.
      await wait(1.1);
      if (phase !== "demo") return;
      await play(0.45, (q) => phase === "demo" && (pull.to = q));
      pull.to = 0;
      if (phase === "demo") right();
    }

    async function right() {
      const mine = phase !== "demo", third = mine ? task.hit() && !shown : true, // Shown after two misses: that train gives none, also for a word where one slip more is allowed.
       t = train, rider = t.rider;
      if (mine && third) goal.won();
      phase = "board"; showing = shine = pipping = null;
      whistle();
      for (const it of t.items) if (it.tray === null) { it.gone = true; bits.puff(it.root.position.clone().add(V(0, 0.5, 0)), 4, { size: 0.2 }); play(0.3, (q) => it.size.set(1 - q), ease.in).then(() => (it.root.visible = false)); }
      sound.play("gate", { gain: 0.6 });
      play(0.4, (q) => station.set(q), ease.back);
      for (let i = 0; i < t.n; i++) {
        const it = t.items[round.trays[i]], car = t.cars[i];
        car.shut.to = 1; car.dip.kick(-1.5); it.light(true); it.tip.kick(1.6); hop(it);
        sound.play("clank", { gain: 0.5, rate: 1 + i * 0.1 }); sound.letter(it.text);
        bits.spark(V(car.x - PITCH / 2, 0.6, 0.55), 5, { size: 0.04 });
        await wait(0.24);
      }
      t.cars[t.n].shut.to = 1; sound.play("clank", { gain: 0.5, rate: 1 + t.n * 0.1 });
      say();
      pip.cheer();
      // Back out, to see the thing go aboard.
      near = false; layout();
      await wait(0.3);
      const car = t.cars[t.n], from = rider.group.position.clone(), was = rider.turns.rotation.y, to = V();
      sound.play("boing", { gain: 0.5 });
      await play(0.6, (q) => { rider.group.position.lerpVectors(from, to.set(car.x, RIDER, 0), q); rider.group.position.y += Math.sin(Math.PI * q) * 1.3; rider.turns.rotation.y = was + q * Math.PI * 2; rider.group.scale.setScalar(mix(t.size, BIG, q)); }, (q) => q);
      rider.turns.rotation.y = was;
      rider.on = car; car.rider = rider; t.rider = null;
      car.dip.kick(-2.4); sound.play("wood-down");
      // What the app began it ends; then his turn.
      if (mine) board(rider.word);
      else { example = false; nowYou = true; lead = 2.5; touched = false; }
      act(rider, 1.2);
      if (third) await after(goal.add(V(car.x, RIDER + 1.2, 0), !mine));
      if (goal.n >= 3) await celebrate();
      else await wait(0.4);
      leave();
    }
    /* Who has ridden with him today. */
    const today = () => { const r = keep.own("gus").riders; return r?.day === new Date().toDateString() ? r.list : []; };
    const board = (word) => keep.put("gus", "riders", { day: new Date().toDateString(), list: [...today().filter((w) => w !== word), word].slice(-RIDES) });

    async function wrong(got) {
      const misses = task.miss(), t = train;
      phase = "check"; missed = true;
      // Shown after two misses: counts as help.
      if (misses >= 2) { task.give(); shown = true; }
      sound.play("toot", { gain: 0.6, rate: 0.85 });
      play(0.7, (q) => (station.arm.rotation.z = Math.sin(q * 25) * 0.1 * (1 - q)), (q) => q);
      await play(0.25, (q) => (t.far = 0.28 * q), ease.out);
      sound.play("brake", { gain: 0.5 }); bits.spark(V(ENGINE, RAIL, 0.6), 8, { size: 0.035 });
      t.cars.forEach((car) => car.dip.kick(-1.2));
      await play(0.35, (q) => (t.far = 0.28 * (1 - q)), ease.inOut);
      sound.play("bump", { gain: 0.6 });
      say(true);
      await wait(0.65);
      // He can touch again now.
      phase = "play";
      const mine = (showing = {});
      await wait(0.35);
      for (let i = 0; i < t.n && showing === mine; i++) {
        const it = t.items[round.trays[i]];
        it.light(true); it.tip.kick(2); hop(it); t.cars[i].dip.kick(-1); sound.letter(got.heard[i]);
        await wait(0.45);
        if (showing === mine) it.light(false);
      }
      if (showing !== mine) return;
      sendOff();
      if (misses >= 2) for (const w of R.wanted(round)) {
        if (showing !== mine) return;
        hop(t.items[w.id]); sound.letter(t.items[w.id].text);
        await wait(0.8);
      }
      if (showing === mine) showing = null;
    }
    /* Wrong letters hop back to the floor; the first empty wagon glows until filled. */
    function sendOff() {
      round.trays.forEach((id, i) => {
        const it = train.items[id];
        if (id === null) return;
        it.light(false);
        if (!R.fits(round, i)) { sound.play("boing", { gain: 0.35, rate: 1 + i * 0.08 }); move(it, null); }
      });
      light_(round.trays.indexOf(null), 60);
    }
    /* His touch ends what is being shown. */
    function hush() {
      if (!showing) return;
      showing = shine = null;
      for (const it of train.items) it.light(false);
      sendOff();
    }

    async function leave() {
      if (phase !== "board") return;
      phase = "leave";
      const t = train;
      whistle(true);
      if (starred) { starred = false; return journey(t); }
      jolt(t);
      play(0.5, (q) => station.set(1 - q));
      await play(0.65, (q) => (t.far = 14 * q), ease.in);
      free(t);
      next(false);
    }

    async function celebrate() {
      const g = goal;
      starred = true;
      keep.star("gus", "train");
      sound.say("A star!");
      await after(g.give(() => pip.where()));
      pip.star(); g.close(); newGoal(); layout();
      sound.play("chime"); sound.play("paper");
      bits.paper(pip.where(), 24); if (Cheer.wild()) { bits.paper(V(1, 3, 1), 20); bits.paper(V(3.5, 3, 0), 20); }
      pip.cheer();
    }

    async function journey(t) {
      pet.group.visible = false;
      const aboard = t.cars[t.n].rider?.word;
      for (const word of today().filter((w) => w !== aboard)) {
        const who = await passenger(word).catch(() => null);
        if (closed) return;
        if (!who) continue;
        const car = addCar(t, true);
        car.away = 12; car.shut.set(1); car.shut.to = 1; car.rider = who; who.on = car; root.add(who.group);
        await play(0.45, (q) => (car.away = 12 * (1 - q)), ease.in);
        sound.play("clank", { rate: 0.9 }); car.dip.kick(-1.4); sound.play(who.spec.sound, { gain: 0.5 });
      }
      const long = home(t, t.cars.length - 1) + t.cars.reduce((sum, car) => sum + car.wide, 0), tall = upright(), k = Math.round(scroll / TILE);
      t.roll.lite(true);
      if (tall) {
        for (const word of ["fox", "frog", "crab", "umbrella"]) lent[word] ||= await thing(word);
        // Made ahead, one a picture: no hitch.
        for (const { name } of COUNTRIES) for (const piece of [() => W.near(name, lent), () => W.side(name), () => W.tile(name), () => W.far(name)]) { piece(); await wait(0.02); }
        if (closed) return;
        frame([V(ENGINE - W.NOSE, RAIL, 0.6), V(ENGINE - 1.2, 2.8, 0), V(long + 0.65, RAIL, 0.6), V(long + 0.65, 2, 0)], 6, 22, false, { top: stage.high * 0.6 - (2.45 * (stage.wide - 12)) / (long + 4.2), high: stage.high * 0.4 });
      } else frame([V(ENGINE - W.NOSE - 0.1, RAIL, 0.6), V(ENGINE - 1, 3, -1), V(long + 0.8, RAIL, 0.6), V(long + 0.8, 2.6, -1), V(long / 2, 0, 2), V(long / 2, 3.8, -5)], 10, 19);
      play(0.5, (q) => goal.group.scale.setScalar(Math.max(0.001, goal.group.scale.x * (1 - q))));
      skyAt = now + 1.2;
      plan = { k, from: here };
      here = (here + 1) % 4;
      nth++; keep.put("gus", "trainJobs", nth);
      sound.say("All aboard!");
      await wait(0.4);
      engine = sound.loop("train", { gain: 0.35 });
      await new Promise((done) => (ride = { t: 0, long: 9, fast: 1, from: scroll, to: (k + 4) * TILE, done, moved: false, sky: 0 }));
      engine.stop();
      ride = null;
      plan.done = true; // The country stays until they have gone on.
      if (closed) return;
      sound.play("brake", { gain: 0.6 });
      whistle(true);
      for (const car of t.cars) if (car.rider) act(car.rider, 1.2);
      await wait(1.3);
      // The next train comes in a new colour.
      await play(1, (q) => (t.far = (long + 20) * q), ease.in);
      plan = null;
      free(t);
      next(false);
    }

    // Touching the companion does not hurry the ride.
    const whereWho = () => (who?.visible ? who.getWorldPosition(V()).add(V(0, who.userData.high ?? 0.8, 0)) : null);
    offs.push(touch.add({ at: whereWho, box: () => around(stage, who, whereWho()), shape: () => who, off: () => !ride, tap: () => { hopped = 1; sound.play(COMPANY[COUNTRIES[countryOf(Math.round(scroll / TILE))].name][1]); } }));
    // As big as it is drawn: a radius in the world, or the thing itself.
    const toy = (at, tap, size = 0.4, off) => offs.push(touch.add({ at, ...(typeof size === "number" ? { reach: () => { const p = at(); return p ? stage.per(p) * size : 0; } } : { box: () => around(stage, size(), at()), shape: size }), off, tap: () => { take(); tap(); } }));
    const still = (x, y, z) => () => (Math.abs(station.root.position.x) < 0.5 ? V(x, y, z) : null);
    toy(() => train && V(train.group.position.x + ENGINE + (cordOn ? 1.1 : 0), 1.4, 0), () => { train.engine.body.position.y = 0.08; if (!cordOn) return pulled(); pull.kick(4); pulled(); }, () => train.engine.body);
    const at = station.spots, named = (name) => app.answer?.call(name);
    toy(still(...at.clock), () => { sound.play("bell", { gain: 0.6 }); named("Clock"); }, 0.5);
    for (const [x, y, z] of at.lamps) toy(still(x, y, z), () => { sound.play("ting"); bits.spark(V(x, y, z + 0.1), 8); named("Lamp"); }, 0.3);
    const bagsAt = () => (station.luggage.visible && still(0, 0, 0)() ? V(...at.bags).add(station.luggage.position) : null);
    toy(bagsAt, () => { sound.play("boing"); bits.puff(V(...at.bags).add(station.luggage.position), 5, { size: 0.18 }); named("Bag"); }, 0.55);
    toy(still(...at.signal), () => { sound.play("clank", { rate: 1.3, gain: 0.6 }); play(0.6, (q) => (station.arm.rotation.z = Math.sin(q * 19) * 0.25 * (1 - q)), (q) => q); }, () => station.arm);
    toy(still(...at.door), () => { sound.play("knock"); named("Door"); }, 0.6);
    // What waits to ride: it moves, and the word is said again.
    toy(() => (phase === "play" && train.rider ? train.rider.group.position.clone().add(V(0, 0.6, 0)) : null), () => { act(train.rider, 1); say(); }, () => train.rider.group);
    const riders = () => trains.flatMap((t) => [t.rider, ...t.cars.map((c) => c.rider)]).filter(Boolean);
    for (let i = 0; i <= RIDES; i++) toy(() => riders()[i]?.group.position.clone().add(V(0, 0.6, 0)), () => { const who = riders()[i]; if (who) act(who, 1); }, () => riders()[i]?.group, () => phase === "board");
    touch.rest = { down: (p) => { take(); if (ride) return whistle(); const q = p.ground(DECK); if (q) { sound.play("tap", { gain: 0.4 }); bits.puff(q, 5, { size: 0.14, up: 0.4 }); } } };

    /* What he does now, said and shown by the guide (engine/guide.js): build the word, then pull the whistle. */
    // The hand goes to the block for the next free wagon: that gives the letter away, so this word is not all his.
    const nextBlock = () => { const w = R.wanted(round), one = w.find((x) => x.tray === round.trays.indexOf(null)) || w[0]; if (!one) return knob(); task.give(); return train.items[one.id].root.position.clone().add(V(0, 0.75, 0)); };
    const stir = () => {
      if (!told.n && !told.missed) return; // Said the first time, nothing moves yet.
      const loose = train.items.filter((x) => x.tray === null && !x.gone);
      if (shown) { const w = R.wanted(round)[0]; if (w) { hop(train.items[w.id]); light_(w.tray, 2); } return; }
      act(train.rider, 1.2); light_(round.trays.indexOf(null), 2.5);
      loose.forEach((it, i) => wait(i * 0.22).then(() => { it.wig.kick(4); hop(it); }));
    };
    function guide() {
      const want = phase !== "play" || showing || example ? "" : cordOn ? "pull" : round.trays.includes(null) ? "build" : "";
      if (want === telling || (want && train.items.some((x) => x.flying))) return;
      told?.done(); told = null; telling = want;
      if (want === "pull") told = app.guide.do({ say: "Pull the whistle!", at: knob, after: 0.8, off: () => !cordOn || !!pipping }); // It is on its way down first.
      if (want !== "build") return;
      // His first try is his: the hand comes only when he is quiet or wrong.
      told = app.guide.do({ say: ["build", round.word], key: "train:build", at: nextBlock, hop: stir, after: lead, show: false });
      if (missed) told.wrong();
      missed = false; lead = 0.3;
    }

    function run(t, dt) {
      t.group.position.x = -t.far;
      t.engine.roll(t.far + scroll);
      let front = ENGINE + 1.5, grown = 0;
      t.cars.forEach((car, i) => {
        t.lag[i] += (t.far - t.lag[i]) * Math.min(1, dt * Math.max(7, 16 - i * 1.6));
        const it = i < t.n && round?.trays[i] != null && t === train ? t.items[round.trays[i]] : null;
        if (t === train) car.wide += ((it ? extra(it.text, it.ride) : 0) - car.wide) * Math.min(1, dt * 9);
        car.body.scale.x = 1 + car.wide / 1.16;
        grown += car.wide / 2;
        const x = grown + home(t, i) + SLACK * (i + 1) * (1 - clamp(car.shut.step(dt), 0, 1.15)) + clamp(t.far - t.lag[i], -0.1, 0.1) + car.away;
        car.root.position.x = x;
        if (phase === "play" || phase === "demo") car.shut.to = near && i < t.n ? 1 : 0;
        car.x = x - t.far;
        car.body.position.y = clamp(car.dip.step(dt), -0.09, 0.09) + (ride ? Math.sin(now * 29 + i * 2) * 0.012 : 0);
        t.roll.set(i, x, t.far + scroll, front, car.wide / 2);
        front = x + 0.6 + car.wide / 2;
        grown += car.wide / 2;
        car.rider?.group.position.set(car.x, RIDER + car.body.position.y, 0);
      });
      const body = t.engine.body;
      body.position.y = body.position.y * Math.max(0, 1 - dt * 7) + Math.sin(now * 2.4) * 0.001 + (ride ? Math.sin(now * 27) * 0.004 : 0);
    }
    const spot = V();
    const step = (dt, time) => {
      now = time;
      if (ride) {
        ride.t = Math.min(ride.long, ride.t + dt * ride.fast);
        const u = ride.t / ride.long;
        scroll = mix(ride.from, ride.to, u * u * (3 - 2 * u));
        // The sky changes with each country that comes.
        const at = Math.min(4, Math.floor((scroll - ride.from) / TILE + 0.6));
        if (at > ride.sky) { ride.sky = at; weather((plan.from + [2, 3, 0, 1][at - 1]) % 4, 1.2); const all = riders(); if (at < 4 && all.length) { sound.play("toot", { gain: 0.35 }); act(all[at % all.length], 1.2); } }
        if (!ride.moved && scroll - stationAt > TILE) { ride.moved = true; stationAt = ride.to; station.set(0); station.dress(COUNTRIES[here].name); }
        if (ride.t >= ride.long && ride.done) { const done = ride.done; ride.done = null; done(); }
      }
      station.root.position.x = scroll - stationAt;
      station.root.visible = Math.abs(scroll - stationAt) < (ride && upright() ? 22 : TILE);
      const open = !!(ride || plan?.done) && upright();
      station.front.visible = !open;
      station.apron.visible = !!strip && !open;
      land(dt);
      station.step(dt, time, train?.n > 4);
      if (skyAt && time > skyAt) { skyAt = 0; heaven.place(); }
      if (!round) return;
      const his = phase === "play" || phase === "demo" || phase === "check";
      if (his && !held) {
        if (!R.full(round)) near = false;
        else if (!train.items.some((x) => x.flying)) near = true;
        const is = near ? round.trays.join() : "";
        if (is !== laid) { laid = is; layout(); }
      }
      if (seen !== stage.wide + " " + stage.high && (his || phase === "board")) layout(true);
      // Pip, the thing and the blocks on the floor go to their new places, not jump.
      const go = Math.min(1, dt * 3.5), waiting = train.rider, pipGo = Math.min(1, dt * 3);
      if (!ride && !plan && phase !== "come") pip.group.position.lerp(pipping ? under : pipTo, pipping ? go : pipGo);
      if (waiting && his) { waiting.group.position.lerp(train.wait, go); waiting.group.scale.setScalar(mix(waiting.group.scale.x, train.size, go)); }
      for (const t of trains) run(t, dt);
      if (time > puffAt && train) {
        const busy = ride || phase === "leave" || phase === "come";
        puffAt = time + (busy ? 0.15 : 1.3);
        smoke(funnel(), busy ? 0.32 : 0.17);
        if (ride || phase === "leave") { sound.play("chuff", { gain: 0.3 }); bits.spark(V(train.group.position.x + ENGINE + 0.3, RAIL, 0.55), 3, { size: 0.025, fast: 2.4 }); }
      }
      for (const t of trains) for (const it of t.items) {
        const p = it.root.position;
        it.size.step(dt); it.tip.step(dt); it.wig.step(dt);
        it.lift = Math.max(0, it.lift - dt);
        it.k += ((it.tray !== null && held?.it !== it ? it.ride : it.big) - it.k) * Math.min(1, dt * (it.tray === null ? 3.5 : 14));
        // On a wagon a letter stands a little taller, and more so where the whole engine leaves a long word less room than it had.
        const big = Math.max(0.001, it.size.x * it.k);
        it.root.scale.set(big, it.tray === null ? big : big * (near ? (stage.wide < 360 ? 1.46 : 1.34) : 1.3) * (train.n >= 4 && stage.wide > 600 && upright() ? 1.14 : 1), big);
        if (held?.it === it) {
          if (held.went >= DRIFT) {
            const up = V(0, 1, 0).applyQuaternion(stage.camera.quaternion);
            it.aim = held.p.across(V(t.cars[1].x, TRAY + 1.3, 0.4)).addScaledVector(up, -1.0);
            const eye = stage.camera.position;
            if (it.aim.y < DECK) it.aim.sub(eye).multiplyScalar((eye.y - DECK) / (eye.y - it.aim.y)).add(eye);
            it.x.to = it.aim.x; it.y.to = it.aim.y; it.z.to = it.aim.z;
            p.set(it.x.step(dt), it.y.step(dt), it.z.step(dt));
            it.tip.to = clamp((it.x.v * Math.cos(yaw) - it.z.v * Math.sin(yaw)) * 0.09, -0.55, 0.55);
          }
        } else {
          it.tip.to = 0;
          if (!it.flying && !it.gone) {
            seat(t, it, spot);
            const k = it.tray === null && phase !== "come" ? go : 1;
            it.x.set(mix(it.x.x, spot.x, k)); it.y.set(mix(it.y.x, spot.y, k)); it.z.set(mix(it.z.x, spot.z, k));
            p.set(it.x.x, it.y.x, it.z.x);
            if (it.lift > 0) p.y += Math.sin(Math.PI * (1 - it.lift / 0.45)) * 0.35;
          }
        }
        // Leans back.
        it.root.rotation.set(-pitch * (it.tray === null || held?.it === it ? 0.55 : 0.8), yaw, it.tip.x + it.wig.x * 0.1, "YXZ");
      }
      const tray = shine && time < shine.until ? shine.tray : shown && phase === "play" ? (R.wanted(round)[0]?.tray ?? -1) : -1;
      glow.visible = tray >= 0 && tray < train.n && round.trays[tray] === null;
      if (glow.visible) { glow.position.set(train.cars[tray].x, 0.81 + train.cars[tray].body.position.y, 0); glow.scale.setScalar(1.04 + 0.08 * Math.sin(time * 6)); glow.scale.x *= 1 + train.cars[tray].wide / 1.16; }
      if (cordOn && time > hopAt) { hopAt = time + 2; sway.kick(2.5); pull.kick(1.2); }
      if (pipping && touch.last !== pipping.at) { pipping = null; pip.hands(0.25); }
      if (cordOn && phase === "play" && !tug && !touch.held && !pipping && time - Math.max(fullAt, touch.last) > 5) pipPulls();
      dangle(dt);
      guide();
    };
    pet = await passenger("cat");
    pet.group.add(W.rug()); pet.group.visible = false; root.add(pet.group);
    toy(() => (pet.group.visible ? pet.group.position.clone().add(V(0, 0.5 * pet.group.scale.x, 0)) : null), () => { act(pet, 1.4); named("Cat"); }, () => pet.group, () => !pet.group.visible || !!ride);
    stage.steps.add(step);
    land();
    await W.ready();
    await new Promise((built) => next(true, built));

    return {
      // Tests.
      see: () => ({ fore: { nears: [...nears.values()], company: [...company.values()].filter((m) => m.visible), who, at: whereWho(), hopped, riding: !!ride }, phase, round, train, items: train?.items, goal, pip, station, knob: knob(), cord: cordOn && { ...hang }, handle: cord.root, glow, mid: (id) => train.items[id].root.position.clone().add(V(0, 0.75, 0)), frame: (i) => trayAt(i).add(V(0, 0.75, 0)) }),
      close() {
        closed = true;
        stage.steps.delete(step);
        offs.forEach((f) => f());
        for (const t of trains) { for (const it of t.items) it.off(); t.roll.wheels.dispose(); t.roll.links.dispose(); }
        engine?.stop();
        drop3(pet); pip.close(); goal.close(); bits.close(); snowing.geometry.dispose(); snowing.dispose();
      },
    };
  },
};
