/* The Earth: a globe he spins with a finger. The seven continents lie raised on glossy seas, those who live there stand on them, far too large, and he can carry a lost one home on its continent.
   He pulls the Sun round and the night runs over the globe. After he has played by himself a voice asks him for something (ladder `know`, earth-rules.js); three finds are a star, and each star leaves a present on his globe.
   Shapes: earth-world.js (made beside the page), where things are: earth-geo.js and earth-rules.js, everything that stands on the globe: earth-things.js. */
import { Group, Mesh, Vector3 } from "../engine/three.js";
import { Spring, clamp } from "../engine/move.js";
import { Sky, byHour } from "../engine/sky.js";
import { Glide } from "../engine/glide.js";
import { Goal } from "../engine/goal.js";
import { Task, idle } from "../engine/task.js";
import { bake, prebake } from "../engine/forge.js";
import { HIGH, LANDS, R, RAD, SEAS, continentOf, lonLat, seaOf, vec } from "./earth-geo.js";
import { ANIMALS, PRESENTS, daylight, question, sunlight } from "./earth-rules.js";
import { Sphere, standing } from "./earth-things.js";

const WORLD = new URL("./earth-world.js", import.meta.url).href, PI = Math.PI;
const wrap = (a) => a - 2 * PI * Math.round(a / (2 * PI)), ICONS = { ice: "ice_", night: "night_", sleep: "night_", sea: "sea_" };
const pick = (list) => list[Math.floor(Math.random() * list.length)];

export default {
  id: "earth",
  skills: ["know"],
  ahead: () => Promise.all([prebake(WORLD, "globe"), prebake(WORLD, "folk")]),
  async open(app) {
    const { stage, touch, sound, keep, film, answer } = app, S = stage.paint.solid;
    const [G, F] = await Promise.all([bake(WORLD, "globe"), bake(WORLD, "folk")]), bits = app.bits;
    const own = keep.own("earth"), [lon0, lat0, sun0] = own.view || [16, 16, 2.2];
    const group = new Group(), off = [], V = new Vector3(), DOWN = new Vector3(), UP = new Vector3(0, 1, 0);
    let gone = false, q = null, task = null, told = null, hint = null, busy = 0, played = 0, recent = [], zoomed = false, shape = "", views = null, lost = null, goal = null;
    const wait = (s) => film.wait(s), say = (line) => sound.say(line);

    // The globe and all that turns with it.
    const world = new Sphere(app, { G, F, group, own });
    const turn = { yaw: new Glide({ x: -lon0 * RAD, slow: 1.2, top: 6 }), tilt: new Glide({ x: lat0 * RAD, min: -1.2, max: 1.2, slow: 2.6, top: 3 }) }, sun = new Spring(sun0, 1.1, 1);
    const sunMesh = new Mesh(F.sun, S), sunAt = new Group(), moon = new Mesh(F.moon, S), moonAt = new Group(), dusk = new Group();
    sunAt.add(sunMesh); moonAt.add(moon); moon.castShadow = true; for (const g of [F.dusk, F.night]) { const m = new Mesh(g, stage.paint.glass); m.renderOrder = 2; dusk.add(m); }
    group.add(sunAt, moonAt, dusk);
    const day = byHour(22), light = { ...day.light, sun: ["#fff1da", 3.1, sunlight(sun0)], air: 1.08, shade: 6 };
    const sky = new Sky(stage, group, day, { from: -60, to: 40, sun: null }); // Sun and Moon here are balls of their own.

    // The bubble with what is asked, and the cloud with somebody who is lost.
    const wish = new Group(), bubble = new Mesh(F.bubble, S), icon = new Mesh(F.sun, S), wishK = new Spring(0, 2.4, 0.55); wish.add(bubble, icon); wish.visible = false; group.add(wish);
    const perch = new Group(), puffed = new Mesh(F.cloud, S), stray = new Group(), beast = new Mesh(F.penguin, S), home = { x: new Spring(0, 2.2, 0.8), y: new Spring(0, 2.2, 0.7), z: new Spring(0, 2.2, 0.8), k: new Spring(0, 2.2, 0.55) };
    puffed.scale.set(2.5, 1.7, 1.6); stray.add(beast); perch.add(puffed); group.add(perch, stray);
    for (const o of [bubble, icon, puffed, beast]) o.userData.deaf = true; // These answer by themselves.
    beast.castShadow = true;

    // sun: how wide, how high and how low it goes round. moon: how wide, how high (a part of its way up and down) and how near.
    const L = { sun: [3.45, 4.1, 4.1], wish: [-2.2, 4.4], goal: [2.25, 4.35], lost: [-2.1, -4.35], moon: [3.2, 1, 4.3] };
    function lay() {
      const tall = stage.wide < stage.high;
      Object.assign(L, tall ? { sun: [3.45, 4.1, 4.1], wish: [-2.2, 4.4], goal: [2.25, 4.35], lost: [-2.1, -4.35], moon: [3.2, 1, 4.3] } : { sun: [4.55, 3.55, 3.15], wish: [-4.55, 2.2], goal: [4.55, 2.3], lost: [-4.5, -2.45], moon: [4.6, 0.62, 3.8] });
      views = { far: stage.fit(tall ? [[-3.8, -5.1, 0, 3.8, 5.0, 1]] : [[-5.4, -3.8, 0, 5.4, 3.8, 1]]), near: stage.fit([[-2.25, -2.25, 2.4, 2.25, 2.25, 3.1]]) };
      wish.position.set(...L.wish, 0.4); perch.position.set(L.lost[0], L.lost[1] - 0.1, 1); if (!lost?.away) rest_(true); if (goal) { goal.group.position.x = L.goal[0]; goal.at0 = L.goal[1]; }
    }

    // ---------- the globe in his hand ----------
    // Heavy as a real one: it follows the finger, glides on and slows down, and a touch stops it (touch.js drags it wherever nothing else is pulled).
    const radians = () => 1 / (stage.per(V.set(0, 0, 3)) * 3);
    // Only a pull that begins on the globe turns it; a pull at the sky leans the view (stage.sway). A thing on it, the Moon or the bubble moves or answers by itself.
    const onGlobe = (p) => { const [x, y] = stage.spot(V.set(0, 0, 0)); return Math.hypot(p.x - x, p.y - y) < stage.per(V) * (R + HIGH) + 10; };
    let spun = false, held = false;
    const spin = {
      down(p) {
        const fast = turn.yaw.goal === null && Math.abs(turn.yaw.v) > 1.3; // It was rolling fast: this touch only holds it.
        spun = onGlobe(p); held = fast && spun; if (held) sound.play("tap", { gain: 0.3 });
        if (spun && !busy) { turn.yaw.grab(); turn.tilt.grab(); }
      },
      move(p) {
        if (Math.hypot(p.x - p.from[0], p.y - p.from[1]) < 9) return; // So that a tap stays a tap.
        if (!spun) return void stage.sway.drag(p.dx, p.dy, stage);
        hint?.done(); hint = null; if (!turn.yaw.held) { turn.yaw.grab(); turn.tilt.grab(); }
        const k = radians(); turn.yaw.drag(p.dx * k); turn.tilt.drag(p.dy * k); stage.sway.drag(p.dx * 0.25, p.dy * 0.25, stage);
      },
      up() { if (!turn.yaw.held) return; turn.yaw.free(); turn.tilt.free(); if (Math.abs(turn.yaw.v) > 0.8) sound.play("whoosh", { gain: Math.min(0.4, Math.abs(turn.yaw.v) * 0.1) }); },
    };
    function fly([lon, lat]) { turn.yaw.to(turn.yaw.x + wrap(-lon * RAD - turn.yaw.x), 0.75); turn.tilt.to(clamp(lat * RAD, -1.2, 1.2), 0.75); }
    const facing = () => [wrap(-turn.yaw.x) / RAD, turn.tilt.x / RAD];
    function zoom(on) { if (on === zoomed) return; zoomed = on; stage.look(views[on ? "near" : "far"]); sound.play("whoosh", { gain: 0.3, rate: on ? 1.15 : 0.85 }); }

    // ---------- the Sun ----------
    function sunTo(a) { sun.to = sun.x + wrap(a - sun.x); }
    const noon = () => (stage.wide < stage.high ? PI : 2.3); // Lying down, a Sun right under the globe would cover the South Pole: it stands beside it.
    const sunSpot = (a) => [Math.sin(a) * L.sun[0], Math.cos(a) * L.sun[Math.cos(a) > 0 ? 1 : 2], -Math.cos(a) * 1.4];
    let laugh = 9, pulling = null;
    off.push(touch.add({
      at: () => sunAt.getWorldPosition(new Vector3()), off: () => zoomed, reach: () => stage.per(sunAt.position) * 0.65, first: true,
      down: () => { pulling = { moved: 0 }; },
      move: (e) => { if (!pulling) return; pulling.moved += Math.abs(e.dx) + Math.abs(e.dy); if (pulling.moved < 10) return; const [cx, cy] = stage.spot(V.set(0, 0, 0)), a = Math.atan2((e.x - cx) / L.sun[0], (cy - e.y) / L.sun[1]); sunTo(a); },
      tap: () => { laugh = 0; sound.play("chime", { gain: 0.6 }); say("Sun"); bits.spark(sunAt.position, 10); },
      up: () => { if (pulling?.moved >= 10) sound.play("chime", { gain: 0.25, rate: 0.8 }); pulling = null; },
    }));
    // ---------- the Moon ----------
    let moonAngle = 2.4, moonRush = 0, moonHop = new Spring(1, 3, 0.35), moonTaps = 0;
    off.push(touch.add({
      at: () => moonAt.getWorldPosition(new Vector3()), off: () => zoomed || moonAt.position.z < -2.5, reach: () => stage.per(moonAt.position) * 0.55,
      down: () => moonHop.kick(2),
      tap: () => { moonTaps++; moonHop.kick(5); say("Moon"); if (moonTaps % 2) { sound.play("boing", { gain: 0.5 }); moonAt.spin = 6.28; } else { sound.play("whistle", { gain: 0.3 }); moonRush = 6.28; } },
    }));

    // ---------- those who stand on the globe ----------
    const hidden = () => busy > 0;
    for (const x of world.all) {
      off.push(touch.add({
        at: () => x.where(), off: () => !x.shown || x.near() < 0.3, reach: () => stage.per(x.where()) * Math.max(0.28, x.tall * 0.6),
        down: () => x.act(true),
        tap: () => { played++; const home_ = x.land || seaOf(...x.at); /* Where the question is for a continent or a sea, who stands there stands for it. */ if (x.kind === "animal" && q?.kind === "tap" && (q.choices.includes(x.id) || q.choices.includes(home_))) return answerWith(q.choices.includes(x.id) ? x.id : home_, x); if (q?.kind === "sleep" && q.choices.includes(x.id)) return answerWith(x.id, x); x.act(); say(x.name); },
      }));
    }

    // ---------- lost and found ----------
    function newLost(id) {
      const a = ANIMALS.find((b) => b.id === id) || pick(ANIMALS.filter((b) => b.land && b.id !== lost?.id));
      world.family(null); beast.geometry = F[a.id]; lost = { ...a, away: false }; beast.scale.setScalar(1); beast.rotation.set(0, 0.2, 0); rest_(true); home.k.set(0).to = 1.45 * Math.min(1, 0.45 / a.tall + 0.2);
    }
    function rest_(now) { const at = [L.lost[0], L.lost[1] + 0.02, 1.35]; ["x", "y", "z"].forEach((k, i) => (now ? home[k].set(at[i]) : (home[k].to = at[i]))); }
    let carried = null, lonely = 0, sorrow = null;
    const rescuing = () => !zoomed && (!q || q.kind === "home");
    off.push(touch.add({
      at: () => (lost && !lost.gone ? V.set(home.x.x, home.y.x + 0.3, home.z.x).clone() : null), off: () => !rescuing() || !lost || lost.away || lost.gone || busy > 0, reach: () => stage.per(stray.position) * 0.75, first: true,
      down: () => { carried = { moved: 0 }; lost.away = true; sound.play("grab", { gain: 0.4 }); home.k.to *= 1.12; },
      move: (e) => { if (!carried) return; carried.moved += Math.abs(e.dx) + Math.abs(e.dy); const p = e.across(V.set(0, 0, 3.6).clone()); home.x.to = p.x; home.y.to = p.y - 0.25; home.z.to = p.z; },
      tap: () => { if (!lost) return; say(lost.name); sound.play(lost.sound[0], { rate: lost.sound[1], gain: 0.6 }); home.y.kick(4); },
      up: (e, his) => {
        if (!carried) return; const moved = carried.moved; carried = null; home.k.to /= 1.12; played++;
        // A drop lands on the surface, even through a passing cloud or a tree.
        const hit = moved >= 14 && his !== false ? answer.under(e.x, e.y, (o) => world.ground(o)) : null;
        if (!hit) { lost.away = false; rest_(false); return; }
        const at = world.lonLat(hit.point);
        drop(continentOf(...at), at);
      },
    }));
    async function drop(land, at) {
      const a = lost, right = land === a.land, asked_ = q?.kind === "home";
      busy++;
      if (right) {
        const spot = world.point(at, 3.35); home.x.to = spot.x; home.y.to = spot.y - 0.15; home.z.to = spot.z; home.k.to *= 0.6;
        await wait(0.45); if (gone) return;
        world.family(a.id, at); sound.play(a.sound[0], { rate: a.sound[1] }); sound.play("tada", { gain: 0.45 }); bits.spark(spot, 18, { size: 0.07 }); world.lift(land);
        a.gone = true; home.k.to = 0; say(a.name);
        if (asked_) { const third = task.hit(); q = null; told?.done(); show(null); if (third) await found(spot); }
        busy--; await wait(5); if (!gone && lost === a) newLost();
        return;
      }
      // Wrong: it shows how it feels there, and hops back onto its cloud.
      const feels = !land ? "sinks" : land === "antarctica" ? "shivers" : land === "africa" || land === "australia" || a.land === "antarctica" ? "sweats" : "shakes";
      sorrow = { feels, t: 0 }; sound.play(feels === "sinks" ? "splash" : feels === "shivers" ? "brr" : "boing", { gain: 0.6 });
      const n = asked_ ? (task.pick(), task.miss()) : 0;
      await wait(1.6); sorrow = null; if (gone) return;
      lost.away = false; rest_(false); sound.play("whoosh", { gain: 0.3 });
      await wait(0.7); busy--;
      if (n === 1) say(q.line); else if (n >= 2) { fly(LANDS.find((x) => x.id === a.land).at); await wait(0.8); world.lift(a.land); bits.spark(world.point(LANDS.find((x) => x.id === a.land).at, 3.3), 16, { size: 0.08 }); }
    }

    // ---------- questions ----------
    function show(kind) {
      if (!kind) { wishK.to = 0; return; }
      const land = world.lands[kind];
      icon.userData.badge = false; icon.geometry = F[ICONS[kind] || kind]; icon.quaternion.identity(); icon.scale.setScalar(1); icon.position.set(0, 0, 0.12);
      if (land) { world.badge(icon, kind); } else if (ANIMALS.some((a) => a.id === kind)) { const tall = ANIMALS.find((a) => a.id === kind).tall, k = 0.92 / Math.max(tall, 0.4); icon.scale.setScalar(k); icon.position.set(0, kind === "whale" || kind === "dolphin" ? 0 : (-tall * k) / 2, 0.3); icon.rotation.y = -0.35; }
      wish.visible = true; wishK.set(0.01).to = 1; sound.play("pop", { gain: 0.5 });
    }
    off.push(touch.add({ at: () => wish.getWorldPosition(new Vector3()), off: () => !q || zoomed, reach: () => stage.per(wish.position) * 0.75, first: true, down: () => wishK.kick(2), tap: () => { wishK.kick(4); say(q.line); } }));
    async function ask() {
      if (q || busy || gone) return;
      const next = question(keep.rules("know").level, Math.random, recent); if (!next) return;
      busy++; recent = [...recent.slice(-4), next.item]; zoom(false);
      if (next.kind === "home") newLost(next.lost);
      fly(next.view); sunTo(next.kind === "tap" && next.sun !== undefined ? next.sun : noon());
      await wait(1.3); if (gone) return;
      q = next; task = new Task(app, { game: "earth", skill: "know", item: q.item }); show(q.show); busy--;
      hint?.done(); hint = null;
      if (!keep.data.seen["earth:watch"]) { say(q.line); await demo(); } else tell();
    }
    /* Voice and hand (guide.js): the question is said; when he is quiet, the hand goes to the right one, and that find is written down as helped.
       The first time of all the hand shows it at once, so that he sees what to do. */
    const spotOf = (id) => {
      const land = LANDS.find((l) => l.id === id);
      return world.all.find((o) => o.id === id)?.where() || world.point((land || SEAS.find((s) => s.id === id)).at, land ? R + HIGH : R);
    };
    function tell() {
      const was = q, mine = task, off = () => q !== was || busy > 0 || zoomed;
      // He may have turned it away or moved the Sun since it was asked: back to where the answer can be seen.
      const gave = () => { mine.give(); fly(was.view); if (was.sun !== undefined) sunTo(was.kind === "sleep" ? noon() : was.sun); };
      if (was.kind === "home") return void (told = app.guide.find({ say: was.line, off, gave, right: was.choices.indexOf(was.right[0]),
        among: was.choices.map((id) => ({ at: () => stray.position.clone().setY(stray.position.y + 0.3), to: () => spotOf(id) })) }));
      const first = keep.once("earth:hand"), ids = first ? was.right.slice(0, 1) : was.choices;
      told = app.guide.find({ say: was.line, wait: 7, off, gave, among: ids.map((id) => ({ at: () => spotOf(id), hop: () => world.all.find((o) => o.id === id)?.act(true) })), right: ids.indexOf(was.right[0]) });
      if (first) gave();
    }
    // The first time the app does it, slowly, and then it is his turn.
    async function demo() {
      busy++; keep.once("earth:watch"); const was = q;
      await wait(2); say("Watch me!"); await wait(1.6); if (gone) return;
      if (was.kind === "home") { const a = lost, at = LANDS.find((x) => x.id === a.land).at; a.away = true; const spot = world.point(at, 3.4); home.x.to = spot.x; home.y.to = spot.y - 0.1; home.z.to = spot.z; await wait(1); world.family(a.id, at); a.gone = true; home.k.to = 0; world.lift(a.land); sound.play("tada", { gain: 0.45 }); }
      else { if (was.kind === "sleep") sunTo(was.sun); point(was.right[0]); }
      await wait(2.4); if (gone) return;
      q = task = null; show(null); busy--; say("Now you!"); await wait(1.4); if (was.kind === "home") newLost(); ask();
    }
    // The right one shows itself: it moves and sparks fly from it.
    function point(id) {
      const x = world.all.find((o) => o.id === id), sea = SEAS.find((s) => s.id === id), land = LANDS.find((l) => l.id === id);
      if (x) { x.act(); bits.spark(x.where(), 16, { size: 0.08 }); say(x.name); } else if (land) { world.lift(id); bits.spark(world.point(land.at, 3.35), 16, { size: 0.08 }); say(land.name); } else if (sea) { world.splash(sea.at); say(sea.name); }
    }
    async function answerWith(id, x) {
      if (!q || busy) { if (x) x.act(); else world.lift(id); return; }
      const was = q; task.pick(); busy++;
      if (was.right.includes(id)) {
        const third = task.hit(), at = x ? x.where() : world.point(LANDS.find((l) => l.id === id)?.at || SEAS.find((s) => s.id === id).at, 3.35);
        q = null; told?.done(); show(null);
        if (was.kind === "sleep") { sunTo(was.sun); await wait(1.8); if (gone) return; }
        if (x) { x.act(); say(x.name); } else point(id);
        sound.play("tada", { gain: 0.45 }); bits.spark(x ? x.where() : at, 18, { size: 0.08 });
        if (third) await found(x ? x.where() : at);
        busy--; return;
      }
      const n = task.miss();
      if (x) { x.shake(); sound.play(x.sound[0], { rate: x.sound[1], gain: 0.5 }); say(x.name); } else point(id);
      if (was.kind === "sleep") { // He said it before: now he sees it.
        sunTo(was.sun); await wait(2.2); if (gone) return; point(was.right[0]); await wait(1.6); q = null; told?.done(); show(null); busy--; return;
      }
      await wait(2.2); if (gone) return; busy--;
      if (n === 1) say(was.line); else point(was.right[0]);
    }
    // A find: a part of the star flies in, and the full star leaves a present on the globe.
    function hang() { goal = new Goal(app, { up: group, at: [L.goal[0], L.goal[1], 0.4], size: 0.62, bits, of: ["earth", "find"] }); goal.group.traverse((o) => { if (o.isMesh) o.userData.name = "Star"; }); }
    async function found(from) {
      goal.won(); const g = goal; await g.add(from); if (gone || goal !== g) return;
      if (g.n > 2) await star();
    }
    async function star() {
      const what = PRESENTS.find((p) => !own.gifts.includes(p)), at = what ? world.presentAt(what) : [0, 30];
      keep.star("earth", "find"); if (what) keep.gift("earth", what);
      say("A star!"); zoom(false); fly(what && what !== "satellite" ? at : facing()); await wait(1);
      if (gone) return; await goal.give(() => (what ? world.presentSpot(what) : V.set(0, 0, 3.4)));
      if (gone) return; if (what) world.present(what, true); sound.play("tada"); bits.paper(V.set(0, 1.5, 4).clone(), 36); goal.leave(); await wait(0.8); goal.close(); hang();
    }

    // ---------- where nothing else is meant ----------
    function tapLand(land, at) {
      if (q?.kind === "tap" && q.choices.includes(land)) return answerWith(land);
      const it = LANDS.find((x) => x.id === land);
      hint?.done(); world.lift(land); sound.play("knock", { gain: 0.5 }); say(it.name); bits.puff(world.point(at, 3.15), 6, { size: 0.16, wide: 0.9 });
      fly([at[0], clamp(at[1], -62, 62)]); zoom(true); world.wake(land);
    }
    function tapSea(at) {
      const sea = seaOf(...at), it = SEAS.find((s) => s.id === sea);
      if (q?.kind === "tap" && q.choices.includes(sea)) return answerWith(sea);
      world.splash(at); say(it.name);
    }
    touch.rest = {
      ...spin,
      tap: (e) => {
        played++;
        if (held) return true;
        const hit = answer.under(e.x, e.y);
        if (!hit) { if (zoomed) { zoom(false); return true; } return false; } // The sky sparkles by itself.
        const o = hit.object, at = world.lonLat(hit.point);
        if (world.ground(o) || (!zoomed && world.small(o))) {
          if (o === world.ice) { sound.play("icicle", { gain: 0.6 }); say("Snow"); bits.puff(hit.point, 7, { color: "#ffffff", size: 0.16 }); return true; }
          const land = continentOf(...at);
          if (land) tapLand(land, at); else tapSea(at);
          return true;
        }
        return false; // A cloud, a tree, a mountain: it knows its name and how to move.
      },
    };

    // ---------- the clock ----------
    let smoke = 0, settled = 0, was = "";
    function step(dt, time) {
      const fresh = shape !== stage.wide + " " + stage.high; if (fresh) { shape = stage.wide + " " + stage.high; lay(); stage.look(views[zoomed ? "near" : "far"], true); stage.camera.updateMatrixWorld(true); sky.place([0.5, 0.05]); }
      world.turn(turn.tilt.step(dt), turn.yaw.step(dt));
      sun.step(dt); const light_ = sunlight(sun.x); stage.from?.set(...light_);
      sunAt.position.set(...sunSpot(sun.x)); laugh += dt; const h = laugh < 1.2 ? Math.sin((laugh / 1.2) * PI) : 0; sunAt.scale.setScalar(1 + h * 0.3); sunMesh.rotation.z = Math.sin(time * 0.6) * 0.12 + (laugh < 1.2 ? (laugh / 1.2) * PI * 2 : 0);
      dusk.quaternion.setFromUnitVectors(UP, DOWN.set(...light_).negate());
      const rush = Math.min(moonRush, dt * 4); moonRush -= rush; moonAngle += dt * 0.13 + rush;
      const ms = Math.sin(moonAngle);
      moonAt.position.set(Math.cos(moonAngle) * L.moon[0], (1.9 + ms * 1.1 + Math.abs(ms) * 0.5) * L.moon[1], ms * L.moon[2]); moonAt.scale.setScalar(moonHop.step(dt));
      const spin = Math.min(moonAt.spin || 0, dt * 7); moonAt.spin = (moonAt.spin || 0) - spin; moon.rotation.y += spin + dt * 0.1;
      wish.scale.setScalar(Math.max(0.001, wishK.step(dt)) * (1 + Math.sin(time * 2.2) * 0.03)); wish.visible = !zoomed && wishK.x > 0.02; icon.rotation.y = icon.userData.badge ? 0 : Math.sin(time * 1.3) * 0.4;
      // The one who is lost: it waits, looks about, and shows how it feels.
      if (lost) {
        lonely += dt; stray.position.set(home.x.step(dt), home.y.step(dt), home.z.step(dt)); stray.scale.setScalar(Math.max(0.001, home.k.step(dt)));
        beast.position.set(0, lost.away ? 0 : Math.sin(time * 1.4) * 0.03, 0); beast.rotation.set(0, lost.away ? 0 : Math.sin(time * 0.7) * 0.5, carried ? Math.sin(time * 7) * 0.14 : 0);
        if (sorrow) { sorrow.t += dt; const t = sorrow.t; if (sorrow.feels === "sinks") beast.position.y = -Math.min(0.28, t * 0.4) + Math.sin(t * 9) * 0.02; else if (sorrow.feels === "shivers") beast.position.x = Math.sin(t * 55) * 0.035; else if (sorrow.feels === "shakes") beast.rotation.y = Math.sin(t * 9) * 0.8; else beast.scale.set(1.08, 1 - Math.min(0.18, t * 0.2), 1.08);
          if (Math.floor(t * 3) !== Math.floor((t - dt) * 3)) bits.puff(V.copy(stray.position).setY(stray.position.y + (sorrow.feels === "sinks" ? 0.1 : 0.55)), sorrow.feels === "shivers" ? 2 : 3, { color: sorrow.feels === "shivers" ? "#e8f8ff" : "#7ccdf5", size: 0.09, wide: 0.7, up: sorrow.feels === "sweats" ? -0.3 : 0.6 }); } else beast.scale.setScalar(1);
        perch.visible = stray.visible = rescuing(); puffed.position.y = Math.sin(time * 0.9) * 0.05;
        if (!lost.away && !lost.gone && lonely > 9 && !busy) { lonely = 0; home.y.kick(3); }
      }
      world.step(dt, time, sun.x, facing());
      if ((smoke -= dt) < 0) { smoke = 1.1; world.smoke(); }
      if ((settled += dt) > 2) { settled = 0; const v = facing().map((x) => Math.round(x)), now = [...v, Math.round(sun.x * 10) / 10]; if (String(now) !== was) { was = String(now); keep.put("earth", "view", now); } }
    }

    world.turn(turn.tilt.x, turn.yaw.x);
    stage.room = { left: 0, right: 0, top: 0, bottom: 0 }; stage.show({ group, light, sky });
    newLost(); hang(); step(0.001, stage.time); stage.steps.add(step); stage.place.step = step;
    const quiet = idle(app, (n) => {
      if (q) { if (n > 4) { q = task = null; told?.done(); show(null); return; } zoom(false); wishK.kick(3); return; }
      ask();
    }, { after: 8, off: () => busy > 0 || !!carried || !!pulling });
    if (goal.n > 2) { busy++; wait(1).then(star).then(() => busy--); }
    // Until the first question: what to do with a globe. The hand pulls across it.
    const across = (k) => () => { const [x, y] = stage.spot(V.set(0, 0, 0)), r = stage.per(V) * R; return [x + r * k, y + r * 0.45]; };
    hint = app.guide.do({ say: "Turn the Earth!", after: 1, at: across(-0.55), to: across(0.55), off: () => busy > 0 || zoomed || !!q });

    return {
      world, goal: () => goal, lost: () => lost, question: () => q, busy: () => busy, ask, turn, sun, facing, fly, zoomed: () => zoomed, sunAt, moonAt, stray, wish,
      close() {
        gone = true; keep.put("earth", "view", [...facing().map(Math.round), Math.round(sun.x * 10) / 10]);
        stage.steps.delete(step); quiet(); off.forEach((f) => f()); touch.rest = null; goal?.close(); world.close();
      },
    };
  },
};
