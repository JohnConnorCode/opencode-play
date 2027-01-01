/* Twelve places at the foot of the hill and twelve on the terrace. Drag to turn a robot or the world.
   Tap a place or its name to play. The pages in moons.js return to the same spot. See LIST.md for the tour. */
import { Group, Mesh, Quaternion, Vector3 } from "../engine/three.js";
import { Spring, clamp, ease, mix } from "../engine/move.js";
import { Sky, byHour } from "../engine/sky.js";
import { Sign } from "../engine/sign.js";
import { Rig } from "../engine/rig.js";
import { forge } from "../engine/forge.js";
import { Halo } from "../engine/fly.js";
import { Glide } from "../engine/glide.js";
import { snowed } from "../engine/nature.js";
import { top } from "../engine/levels.js";
import { GAMES } from "../games.js";
import { POND, RING, STEP, UP, build, floor, high, stand } from "./world.js";
import { Round } from "./round.js";
import { Stars, grown } from "./stars.js";
import { Lives } from "./lives.js";
import { Robots } from "./robots.js";
import { Grown } from "./grown.js";
import { unfinished } from "./tree.js";
import { buildGus } from "./gus.js";
import { MOONS, PAGES, fetched, visit } from "./moons.js";
import { cup } from "./plinth.js";
import { miniature, title } from "./miniatures.js";
import "../models/workshop.js"; // The two he sees first come along with this file.
import "../models/races.js";
export { grown, lamps } from "./stars.js";

const { sin, cos, abs, max, min, PI, hypot, tan, sign } = Math, V = new Vector3(), W = new Vector3(), Q = new Quaternion(), Y = new Vector3(0, 1, 0), TAU = PI * 2;
/** What stands where, going to his right: round the foot of the hill, and above, between them, on the terrace. */
const BIG = ["workshop", "races", "train", "theatre", "ship", "house", "plane", "way", "bridge", "coaster", "drive", "marbles"], SMALL = ["garage", "read", "spell", "letters", "blocks", "stories", "planets", "body", "lab", "earth", "rocket", "math"];
export const AROUND = BIG.flatMap((id, i) => [id, SMALL[i]]), SLOTS = AROUND.length, HALF = STEP / 2;
/** Where it opens: Robots and Races side by side, the garage between them above. */
export const FIRST = AROUND.indexOf("garage");
/** One day: something with wheels, something to read, a robot, numbers, and round again. After anything else it goes on with the truck. */
export const ROUND = ["races", "read", "workshop", "math", "garage", "spell"];
export const after = (last) => ROUND[(ROUND.indexOf(last) + 1) % ROUND.length];
/** Those that float above their plate as small worlds of their own, and what he can already at a place that is a page of its own. */
const GLOBE = Object.fromEntries(MOONS.filter((m) => m.at !== "races").map((m) => [m.at, m.id])), FLOAT = { garage: [1.5, 1.95], planets: [1.6, 2.2], body: [1.55, 1.85], lab: [1.32, 1.4], earth: [1.4, 1.85] }, LEVEL = { math: "count", read: "read", spell: "spell" };
/** Christmas time: from the first of December to the sixth of January. */
export const winterOn = (d) => d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6);
const KEPT = new Map(); // What a place is made of stays, also while he plays: he comes back at once.
const model = (id, here) => KEPT.get(id) || KEPT.set(id, Promise.all([import(`../models/${id}.js`), here ? import(`../models/${id}.js`).then((m) => m.default.spec()) : forge(id)]).then(([m, spec]) => ({ ...m.default, made: spec })).catch((e) => { KEPT.delete(id); throw e; })).get(id);

export default {
  id: "home",
  skills: [],
  async open(app, how = {}) {
    const { stage, touch, sound, keep, film, answer, bits } = app, now = new Date(), day = byHour(now.getHours() + now.getMinutes() / 60), winter = winterOn(now), data = keep.data, group = new Group(), calm = () => stage.calm;
    const tall = () => stage.wide < stage.high, low = () => stage.high < 500;
    const places = AROUND.map((id, i) => ({ id, i, small: i % 2 === 1, up: new Group(), toy: new Group(), grow: new Spring(0, 1.6, 0.5), press: new Spring(1, 3, 0.45) })).filter(({ id }) => PAGES[id] || !GAMES[id] || app.games[id]), by = (id) => places.find((p) => p.id === id);
    const world = build(stage, { winter, night: day.night }); group.add(world.group);
    let gone = false, view = null, flying = 0, shape = "", quiet = 0, said = 0, told = 0, tour = null, aimed = null, looks = null, called = null, spins = 0, turns = 0, led = false; // led: he has turned the world in this visit, or the hand has shown him how. called: whose name was said last by coming to rest. spins: the hand shows how to turn it (1 soon, 2 now)

    // ---------- what he sees ----------
    // Wide screens look from lower down: more of the sky. The two before him are as big as the screen allows; the tree gets what is left, and on a phone on its side only its foot is in sight (the star above goes there).
    const pitch = () => (tall() ? 0.38 : low() ? 0.35 : 0.3), treeSize = () => (low() ? 0.5 : tall() ? 0.62 : 0.6);
    const overview = () => { const k = treeSize(); return stage.fit([[-4.4, 0.9, 7.4, 4.4, 4.4, 10], low() ? [-2.4, 0.2, 13.9, 2.4, 0.3, 14.3] : [-2.4, -0.4, 14.6, 2.4, -0.3, tall() ? 15.6 : 14.9], low() ? [-3, world.high, 1.2, 3, world.high + 1.5, 1.6] : [-3.2 * k, world.high, -1.6 * k, 3.2 * k, world.high + 8.5 * k, 1.4 * k]], { pitch: pitch(), edge: 6 }); };
    const per = (p) => stage.per(p);
    function fly(to, seconds = 0.7, how = ease.inOut) {
      const from = view, run = ++flying; view = to; if (!from) return; looks = from;
      return film.play(seconds, (t) => { if (run !== flying) return; const k = how(t), m = (a, b) => mix(a, b, k); looks = { at: from.at.map((v, i) => m(v, to.at[i])), h: m(from.h, to.h), pitch: m(from.pitch, to.pitch) }; }, (t) => t).then(() => { if (run === flying) looks = null; });
    }
    const aim = () => { const v = looks || view; stage.look({ at: v.at, w: 0.1, h: v.h, yaw: 0, pitch: v.pitch + round.tilt.x }, true); };

    // ---------- turning ----------
    /** Where he was: a game of this app says so; from a page beside it he comes with nothing but the day's note. */
    const today = String(keep.today()), [had, day_] = (localStorage.getItem("aury-last") || "").split(" "), back = (() => { try { const u = new URL(document.referrer); return u.origin === location.origin && !/^\/(next\/?)?(index\.html)?$/.test(u.pathname); } catch (_) { return false; } })();
    const last = day_ === today ? had : "", from = by(how.from === "space" || MOONS.some((m) => m.game && m.to === how.from) ? "rocket" : how.from) || (back && by(last)) || null, wish = by(after(from?.id || last)) || places[0];
    const round = new Round(app, { n: SLOTS, start: from ? from.i : FIRST, per: () => (stage.high / (2 * tan((stage.camera.fov * PI) / 360) * hypot(stage.camera.position.x, stage.camera.position.y - 2, stage.camera.position.z - RING))) * RING, pass, rest });
    const lead = new Spring(0, 3, 1), off = (p) => round.off(p.i) + round.rock + lead.x; // lead: the hand shows how he turns it.
    const middle = () => places.find((p) => p.i === round.i), kit = (p) => ({ calm: stage.calm, play: (name, how = {}) => { if (p.loud > 0.05) sound.play(name, { ...how, gain: (how.gain ?? 1) * p.loud }); }, ...Object.fromEntries(["puff", "spark"].map((k) => [k, (at, n, how) => { if (p.near > 0.02 || p.loud > 0.4) bits[k](p.toy.localToWorld(new Vector3(...at)), n, p.small && how?.size ? { ...how, size: how.size * UP.size } : how); }])) });
    const halo = new Halo(app, new Group(), { r: 2.42, thick: 0.1 }).at([0, 0.02, 0]);
    function pass(i, v) { const p = middle(); called = null; turns++; sound.play("tick", { gain: 0.26, rate: 0.9 + min(0.5, abs(v) * 0.06) + (i % 2) * 0.08 }); p?.sign?.hop(); }
    /** Where a finger touches it: the middle of the toy. */
    const heart = (p) => p.up.localToWorld(new Vector3(0, 1.5, 0.5)), inSight = (p) => { if (!p.live || abs(round.off(p.i)) > 0.9) return false; const [x, y] = stage.spot(heart(p)), e = p.small ? 36 : 70; return x > e && x < stage.wide - e && y > 60 && y < stage.high - 50; };
    /** It stands: the one in the middle says its name, once. */
    function rest() { const p = middle(); if (!p?.sign || gone) return; quiet = told = 0; if (said && round.t > 2.5 /* Not while it opens. */ && !tour && called !== p) sound.say(p.name); said++; called = p; point(); }
    /** The hand and the ring of light go to what suits him next; is that not in sight, to the one in the middle. */
    function point(soon = 2.6) {
      const p = inSight(wish) ? wish : middle(); if (!p?.live || gone || spins) return; p.up.add(halo.mesh); halo.show(true); ahead(p);
      app.guide.do({ key: "to " + p.id, say: GAMES[p.id]?.call && !PAGES[p.id] ? GAMES[p.id].call : p.name, at: () => heart(p), hop: () => { p.sign.hop(); p.loud = 0.35; p.live.touch(""); }, after: turns > 1 ? 6 : soon, wait: 7, off: () => gone || stars.busy || !!tour || !!round.yaw.held || !round.yaw.still || !!looks });
    }
    /** Fetched before he touches it. */
    const ahead = (p) => (PAGES[p.id] ? fetched(PAGES[p.id]) : app.ahead(p.id === "rocket" ? "space" : p.id, p.id === "drive" ? { place: next() } : undefined));
    /** The first time ever, and later once in a visit when he has been quiet for long and has not turned it: the hand turns the world, and the world goes along. */
    function spin() { spins = 1; led = true; const y = () => stage.high * (low() ? 0.66 : 0.6), wide = () => min(stage.wide * 0.44, 260); app.guide.do({ key: "spin", hand: true, say: "Where shall we go?", at: () => [stage.wide / 2 + wide() / 2, y()], to: () => [stage.wide / 2 - wide() / 2, y()], moves: (k) => { lead.to = (-k * wide()) / (per(V.set(0, 2, RING)) * RING); }, after: 0.5, off: () => gone || stars.busy || !!round.yaw.held || !round.yaw.still }); }

    // ---------- the places ----------
    const next = () => { const all = ["beach", "ice", "jungle", "moon"], last = keep.own("gus").out; return all[(all.indexOf(last) + 1) % 4]; };
    function setPlace(p, name) {
      p.name = name;
      world.pads[p.i].add(p.up);
      p.up.userData.zone = { p, tap: (hit) => enter(p, hit) };
      // Its name, with a lamp for every step of the way he has gone there. Above on the terrace it stands on two high posts behind its place: there nothing hides it.
      const skill = LEVEL[p.id] || (!PAGES[p.id] && GAMES[p.id]?.skills[0]), n_ = skill && top(skill), of = min(7, n_), s = (p.sign = new Sign(stage, p.name, { glow: day.night ? 0.3 : 0, ...(p.small ? { post: 1.95, lean: -10 } : { post: 0.24 }), ...(skill ? { of, lit: Math.floor(((keep.level(skill) - 1) / (n_ - 1)) * of) } : {}) })); stand(s.group, p.small ? 4.36 : 11.5, p.i * HALF, { up: 0 }); s.group.userData.zone = p.up.userData.zone; if (p.small) s.mesh.castShadow = false; world.turning.add(s.group);
    }
    // A flick can outrun the worker. Put a small working toy and its real sign on the
    // approaching pad, so a tap can go straight into the game even on a slow connection.
    function showFirst(p) {
      if (!p.sign) setPlace(p, title(p.id));
      const first = p.first = new Mesh(miniature(p.id), stage.paint.solid);
      first.castShadow = first.receiveShadow = true;
      first.userData.zone = p.up.userData.zone;
      p.up.add(first);
      p.live ||= { touch: () => { if (!calm()) p.press.kick(-3); } };
    }
    async function raise(p, here) {
      const m = await model(GLOBE[p.id] || p.id, here); if (gone) return;
      if (!p.sign) setPlace(p, m.name);
      const up = p.detail = new Group(), { toy } = p; p.up.add(up); up.add(toy);
      p.rig = new Rig(m.made, stage.paint); toy.add(p.rig.group); if (m.made.far) { p.far = new Mesh(m.made.far, stage.paint.solid); p.far.castShadow = p.far.receiveShadow = true; toy.add(p.far); }
      if (GLOBE[p.id]) { const [k, y] = FLOAT[p.id]; toy.scale.setScalar(k); toy.position.y = p.floats = y; const m = new Mesh((KEPT.cup ||= cup().build([0, 0, 0], 0.5)), stage.paint.solid); m.receiveShadow = true; up.add(m); } if (winter) snowed(up);
      p.loud = 0; p.near = 0; p.live = m.live(p.rig, kit(p));
      const n = GAMES[p.id] && !PAGES[p.id] ? stars.half(p.id) : 0; if (n) { p.star = unfinished(stage, up, n); p.star.o.position.set(-1.62, 3.4, 1.0); }
      if (here || how.from || calm()) p.grow.set(1); else { up.scale.setScalar(0.001); p.grow.to = 1; sound.play("pop", { gain: 0.12, rate: 0.8 + p.i * 0.025 }); }
      if (round.stood && round.still && (p === middle() || p === wish) && !spins) p === middle() ? rest() : point();
    }
    const stars = new Stars(app, world, { winter, night: day.night, pitch: pitch(), glad: () => gus.dance(), look: (boxes, seconds) => fly(boxes ? stage.fit(boxes, { pitch: pitch() * 0.8, edge: 20 }) : overview(), seconds), gifts: (n, from) => { if (from) fly(overview(), 0.6); return gifts.to(n, from); } });
    const zone = (o, tap) => (o.userData.zone = { o, tap }); // What can be touched, and what a tap does.
    const gusUp = new Group(), gus = buildGus(app, gusUp), aside = new Spring(-0.18, 1, 1); /* On a phone on its side he steps aside, so that he never stands before a name. */ stand(gusUp, 14.9, -0.18, { up: 0 }); gusUp.rotation.y = 0; gus.size(0.5); world.still.add(gusUp); // He walks along the water, before everything that stands on the beach.
    zone(gusUp, () => hall("gus", gusUp)); zone(stars.up, () => { stars.onTree(); gus.dance(); }); zone(stars.plateAt, () => stars.onBoard()); zone(stars.giftAt, () => stars.onGift());
    const gifts = new Grown(app, world, round, zone), lives = new Lives(app, world, zone, { winter, night: day.night }), robots = new Robots(app, world, zone, (id, o) => hall(id, o));
    const sky = new Sky(stage, group, day, { from: -34, to: 4, big: 2.3 });

    // ---------- his finger ----------
    const zoneOf = (o) => { for (; o; o = o.parent) if (o.userData.zone) return o.userData.zone; return null; };
    const ground = (at) => places.find((p) => { if (!p.live) return false; world.pads[p.i].worldToLocal(V.copy(at)); return abs(V.y) < 0.4 && hypot(V.x, V.z) < 2.15; }), direct = (x, y) => { const hit = answer.under(x, y); return { z: zoneOf(hit?.object) || (hit && ground(hit.point)?.up.userData.zone), hit }; }, sunny = (e) => { sky.sun.getWorldPosition(V); const [x, y, z] = stage.spot(V); return z < 1 && hypot(e.x - x, e.y - y) < sky.reach + 10; };
    /** What his finger means: the thing exactly under it; a place is its toy, its name and the round ground it stands on. Only where nothing is, what lies at the edge of his finger, 10 points away; never one thing for another. */
    function meant(e, first = direct(e.x, e.y)) {
      if (first.z) return first; if (sunny(e)) return { z: SUN, hit: first.hit };
      for (const [x, y] of [[0, -10], [0, 10], [-10, 0], [10, 0], [-7, -7], [7, -7], [-7, 7], [7, 7]]) { if (!answer.under(e.x + x, e.y + y, zoneOf)) continue; const at = direct(e.x + x, e.y + y); if (at.z) return at; } return first;
    }
    // A pull that begins on a robot turns this robot, and the world stays where it is. Let go, he swings out and comes to stand as he stood.
    const spun = new Map(), robotAt = (z) => (z && (z.o === gusUp || robots.all.some((r) => r.up === z.o)) ? spun.get(z.o) || spun.set(z.o, { o: z.o, as: z.o.quaternion.clone(), by: new Glide({ snap: (x) => Math.round(x / TAU) * TAU, stiff: 0.55 }) }).get(z.o) : null); let whom = null;
    touch.rest = {
      down: (e) => {
        quiet = told = 0; tour = null; gus.touched(); aimed = direct(e.x, e.y); if (aimed.z?.p) aimed.z.p.press.to = 0.94;
        whom = robotAt(aimed.z || meant(e, aimed).z); whom?.by.grab(); touch.rest.move = whom && ((p) => whom?.by.drag((p.dx / min(stage.wide, 620)) * 4.4)); if (whom) sound.play("grab", { gain: 0.25 });
      },
      up: (e) => { if (aimed?.z?.p) aimed.z.p.press.to = 1; aimed = null; if (!whom && e && hypot(e.x - e.from[0], e.y - e.from[1]) > 40) led = true; whom?.by.free(); whom = null; },
      tap: (e) => {
        if (gone) return true; if (stars.show) { stars.skip(); return true; }
        const { z, hit } = meant(e, aimed || undefined); if (!z) { if (hit?.object === world.water) lives.splash(hit.point); return; } // What grows, the ground and the sky answer by themselves.
        z.tap(hit); return true;
      },
    };
    const onSun = () => { sky.laugh(); sound.play("giggle", { gain: 0.7 }); sound.say(sky.day.night ? "Moon" : "Sun"); }, SUN = { tap: onSun };
    // The sun can be pulled down: then night falls, and the moon comes up with its stars. The moon can be pulled down too: a cock crows, and it is day again. The light of the place he came in is fitted to the hour, so the other one is darker or brighter than that.
    const lamps = stage.paint.solid.glow, other = byHour(day.night ? 10 : 21), nightfall = () => { const now = sky.day === day ? other : day, dark = now.night; sky.to(now); stage.tone({ sun: now.light.sun, air: now === day ? day.light.air : dark ? 0.4 : 1.8 }, 1.8); film.play(1.8, (t) => { lamps.value = mix(dark ? 1 : 2.2, dark ? 2.2 : 1, t); }).catch(() => {}); sound.play(dark ? "chime" : "rooster", { gain: 0.6 }); film.wait(0.9).then(() => { if (!gone) sound.say(dark ? "Moon" : "Sun"); }); };
    film.wait(2.2).then(() => { if (!gone) sky.need(other); });
    let sunk = 0; touch.add({ at: () => sky.sun.getWorldPosition(V), reach: () => sky.reach, off: () => gone || !!stars.show, tap: onSun, down: () => { quiet = 0; sunk = 0; }, move: (e) => { const y = clamp(e.y / stage.high, 0.06, 0.6); sunk = y - sky.at[1]; sky.hold(clamp(e.x / stage.wide, 0.06, 0.94), y); }, up: () => { sky.let(); if (sunk > 0.13) nightfall(); else if (sunk) sound.play("boing", { gain: 0.3 }); } });
    async function leave(id, at, more = {}, word) { await stage.iris.shut(at); if (PAGES[id]) { await word; return visit(PAGES[id]); } app.go(id, { from: "home", ...more }).catch(() => { gone = false; stage.iris.open(); fly(overview(), 0.6); round.stood = false; }); } // A game that will not load: he stays here.
    const nodeOf = (o) => { for (; o; o = o.parent) if (o.node) return o.node; return ""; };
    /** Into a place: it turns to him, does its thing, says its name, the camera goes closer, the round gate closes. */
    async function enter(p, hit) {
      if (gone || !p?.live) return; gone = true; stars.skip(); app.guide.clear(); const page = PAGES[p.id], more = p.id === "drive" ? { place: next() } : {}, id = p.id === "rocket" ? "space" : p.id;
      p.loud = 1; p.live.touch(nodeOf(hit?.object)); p.sign.hop(); sound.play("tap", { gain: 0.5 }); const word = Promise.race([sound.say(p.name), new Promise((f) => setTimeout(f, 1100))]); gus.look(p.up.getWorldPosition(new Vector3()).setY(3.4), 1); p.up.add(halo.mesh); halo.show(true);
      note(p.id); if (page) fetched(page); else app.games[id]().then((m) => m.default.ahead?.(more, app)).catch(() => {}); // It loads while the camera flies.
      const k = p.small ? UP.size : 1, r = p.small ? UP.r : RING, rise = p.id === "rocket" ? 3.4 * k : 0, y = high(r) + rise, at = new Vector3(0, y + 2.2 * k, r), away = abs(round.off(p.i)) > 0.05; if (calm()) { round.yaw.set(-p.i * HALF); return leave(id, at, more, word); }
      if (away) { sound.play("whoosh", { gain: 0.35 }); round.to(p.i, 1.5); } fly(stage.fit([[-2.2 * k, y - 0.1, r - 1.8 * k, 2.2 * k, y + 3.7 * k, r + 1.6 * k]], { pitch: pitch() * 0.9, edge: 16 }), 0.6, ease.in);
      await film.wait(away ? 0.27 : 0.12); leave(id, at, more, word);
    }
    /** What he had last, for the day. */
    const note = (id) => { try { localStorage.setItem("aury-last", `${id} ${today}`); } catch (_) {} };
    /** His stars: up to the tree, and back. */
    async function toStars() { if (gone || stars.busy) return; quiet = told = 0; fly(stage.fit([stars.box()], { pitch: pitch() * 0.8, edge: 14 }), 0.8); const run = flying; await film.wait(0.6); if (gone) return; stars.onTree(); gus.dance(); await film.wait(3.6); if (!gone && run === flying && !stars.busy) fly(overview(), 0.8); }
    /** Into the hall, with this robot. */
    async function hall(who, o) {
      if (gone || !app.games.workshop) return; gone = true; app.guide.clear(); note("workshop"); if (who === "gus") { gus.glad(); sound.say("Come and play with Gus!"); } const at = o.getWorldPosition(new Vector3()); bits.spark(at.clone().setY(2.6), 14); app.games.workshop().then((m) => m.default.ahead?.({ who }, app)).catch(() => {});
      if (!calm()) { fly(stage.fit([[at.x - 1.7, 0, at.z - 1, at.x + 1.7, 3.2, at.z + 0.6]], { pitch: pitch() * 0.8, edge: 20 }), 0.75); await film.wait(0.4); } leave("workshop", at.setY(1.8), { who });
    }

    // ---------- left alone ----------
    const small = [() => gus.dance(), () => stars.tree.rustle(), () => stars.gift.peek(), () => gus.greet(), () => sky.laugh()]; let turn = 0;
    /** Alone: every few seconds one of those before him shows without a sound what it can do; when what suits him next is not in sight, the world rolls there after five; then small things too, more and more seldom. */
    function alone(dt) {
      if (gone || stars.busy || tour || round.yaw.held || !round.yaw.still || spins) return void (quiet = 0); quiet += dt; const seen = places.filter((p) => p.close && p.live);
      if (told === 0 && quiet > 5) { told = 1; if (!inSight(wish) && wish.live && !calm()) round.to(wish.i, 0.36); }
      else if (told > 0 && quiet > 5 + told * 3.2) { if (told % 4 === 3 && !calm()) small[turn++ % small.length](); else if (seen.length) { const p = seen[turn++ % seen.length]; p.live.touch(""); p.sign?.hop(); } if (++told > 9) { told = 1; quiet = -8; } if (told > 4 && !led) spin(); }
    }
    /** Every place comes by and says its name. A touch stops it. */
    async function around() { const mine = (tour = {}), from = round.i; app.guide.clear(); for (let k = 0; k < SLOTS && tour === mine && !gone; k++) { const p = places.find((q) => q.i === (from + k) % SLOTS); if (!p) continue; if (!p.sign) showFirst(p); if (k) { await round.to(p.i, 0.5); if (tour !== mine) return; } p.loud = 0.3; p.live.touch(""); p.sign.hop(); await sound.say(p.name); await film.wait(0.3); } if (tour === mine) { tour = null; if (!gone) point(); } }

    // ---------- every picture ----------
    let was = round.yaw.x;
    /** The names of all that are in sight, turned to him; those nearest the middle a little bigger. */
    function names(dt) {
      for (const p of places) {
        const s = p.sign; if (!s) continue; const a = off(p); let big = (p.first || p.grow.x > 0.5) && abs(a) < (p.small ? 1.15 : 1.25) ? (p.small ? 0.7 : 0.9) * (1 + 0.1 * clamp(1 - abs(a) / STEP)) : 0; s.size(big); if (!p.fresh) s.big.set(big);
        if (big || s.group.visible) { s.group.updateWorldMatrix(true, false); W.setFromMatrixPosition(s.group.matrixWorld); s.face(clamp(Math.atan2(stage.camera.position.x - W.x, stage.camera.position.z - W.z) - a, -0.9, 0.9), !p.fresh); p.fresh = true; s.step(dt); }
      }
    }
    /** Gus follows his finger with his eyes. */
    const follow = () => { const h = touch.held?.last; if (!h) return; const c = stage.camera.position; V.set((h[0] / stage.wide) * 2 - 1, 1 - (h[1] / stage.high) * 2, 0.5).unproject(stage.camera).sub(c); gus.look(V.multiplyScalar((18 - c.z) / V.z).add(c), 0.7); };
    function step(dt, time) {
      if (shape !== stage.wide + " " + stage.high) { shape = stage.wide + " " + stage.high; flying++; looks = null; view = overview(); stars.size(treeSize(), low() ? 0.8 : tall() ? 1 : 0.9); aim(); stage.camera.updateMatrixWorld(true); sky.place(tall() ? [0.86, 0.16] : [0.82, 0.2]); }
      round.step(dt, calm()); lead.step(dt); const yaw = round.yaw.x + round.rock + lead.x, spin_ = dt ? (yaw - was) / dt : 0; was = yaw; world.turning.rotation.y = yaw; aim();
      for (const p of places) {
        const a = abs(off(p));
        if (!p.first && p.grow.x < 0.5 && a < 1.72) showFirst(p);
        if (!p.sign) continue;
        const k = p.press.step(dt) * ease.inOut(clamp((1.72 - a) * 5)), growth = p.grow.step(dt);
        p.up.visible = k > 0.01;
        p.up.scale.set(k, k * (1 + (1 - p.press.x) * 0.6), k);
        if (p.first) {
          const left = 1 - clamp(growth);
          p.first.visible = left > 0.01; p.first.scale.setScalar(max(0.001, left));
          if (growth >= 1) { p.first.removeFromParent(); p.first.geometry.dispose(); p.first = null; }
        }
        if (!p.rig) continue;
        const close = (p.close = a < (p.small ? 0.36 : 0.44)); p.near = round.near(p.i); p.loud = max(0, p.loud - dt * 0.28);
        if (!p.up.visible) continue;
        p.detail.scale.setScalar(max(0.001, growth));
        if (p.floats && !calm()) { p.toy.position.y = p.floats + sin(time * 1.1 + p.i) * 0.09; p.toy.rotation.y = sin(time * 0.35 + p.i) * 0.35; }
        if (p.far) { p.rig.group.visible = close; p.far.visible = !close; p.far.castShadow = a < (p.small ? 0.62 : 1.1); } else p.rig.rest(!close); if (close) p.live.step(dt, p.near); p.star?.step(time);
      }
      for (const s of spun.values()) if (!s.by.still) s.o.quaternion.copy(s.as).multiply(Q.setFromAxisAngle(Y, s.by.step(dt)));
      names(dt); follow(); world.face(yaw); halo.step(dt);
      if (spins === 1 && app.guide.run) spins = 2; else if (spins === 2 && !app.guide.run) { spins = turns = lead.to = 0; point(0.8); } if (spins && touch.held) { spins = 0; round.yaw.x += lead.x; lead.x = lead.to = lead.v = 0; round.stood = false; } // He takes the world out of the hand.
      const far = low() ? 14 : 14.9, side = aside.step(dt); aside.to = low() && round.i % 2 ? -0.36 : -0.18; gusUp.position.set(sin(side) * far, max(floor(far, side - yaw), POND.y - 0.14), cos(side) * far); gus.road((spin_ - aside.v) * far); gus.step(dt, time); stars.step(dt, time, spin_); lives.step(dt, time, yaw, spin_); robots.step(dt, time, yaw); gifts.step(dt, yaw); sky.step(dt); alone(dt);
    }

    // ---------- it begins ----------
    const front = places.filter((p) => abs(round.off(p.i)) < 0.3).sort((a, b) => a.small - b.small); await Promise.all(front.map((p) => raise(p, true))); if (gone) return {}; stage.room = { left: 0, right: 0, top: 0, bottom: 0 }; stage.show({ group, light: day.light });
    if (!from && !calm()) { round.yaw.set(-FIRST * HALF - 0.95); round.stood = false; round.yaw.to(-FIRST * HALF, 0.6); was = round.yaw.x; } // It comes rolling in.
    step(0.001, stage.time); aside.set(aside.to); stage.place.step = step; stage.steps.add(step);
    if (!day.night) sound.loop("birds", { gain: 0.06 });
    // Keep building the nearest places first, even when he spins before they all arrive.
    const all = (async () => {
      const others = places.filter((p) => !front.includes(p)); let crew = null;
      for (let k = 0; others.length; k++) {
        if (k === 3) crew = robots.come();
        // Aim a little ahead of a flick so the toys have time to rise into view.
        const yaw = round.yaw, predicted = yaw.goal ?? yaw.x + clamp(yaw.v, -yaw.top, yaw.top) * 0.32;
        others.sort((a, b) => cos(b.i * HALF + predicted) - cos(a.i * HALF + predicted));
        const ready = raise(others.shift()), next = others[0];
        if (next && typeof Worker !== "undefined") model(GLOBE[next.id] || next.id).catch(() => {});
        await ready.catch(() => {}); if (gone) return;
      }
      await (crew || robots.come()).catch(() => {}); if (gone) return;
      await gifts.to(grown(data.hung, stars.old)); stage.simple();
    })();
    const first = !data.stars && !from; if (!from && keep.once("home:spin")) spin();
    gus.ready.then(() => film.wait(0.6)).then(async () => { if (gone) return; gus.greet(); if (first) await sound.say("Hello!"); if (!gone && !from && !spins && !touch.held && !tour) sound.say("Where shall we go?"); }).catch(() => {});
    const counted = data.stars > data.hung ? film.wait(0.9).then(() => stars.arrive(() => (from || middle() || wish).up.getWorldPosition(new Vector3()).add(V.set(0, 2.4, 0.6)))) : Promise.resolve(); if (stars.old || data.stars) stars.app = app;
    counted.catch(() => {});
    const ways = () => [...places.map((p) => ({ label: p.name || p.id, on: () => enter(p), focus: () => { quiet = 0; round.to(p.i, 0.7); } })), ...[{ id: "gus", name: "Gus", up: gusUp }, ...robots.all].map((r) => ({ label: r.name, on: () => hall(r.id, r.up) }))];
    app.ui.title("Aury's Space"); all.then(() => { if (!gone) app.ui.ways(ways()); });
    const keys = (e) => { const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (by) { quiet = 0; round.to((round.i + by + SLOTS) % SLOTS, 0.7); } else if (e.key === "Enter" || e.key === " ") enter(middle()); }; stage.canvas.addEventListener("keydown", keys);
    // Back from a page with the browser's own arrow: this one is as he left it, its gate closed, so it starts over.
    const again = (e) => { if (e.persisted && app.id === "home") app.go("home", { from: by(localStorage.getItem("aury-last")?.split(" ")[0])?.id }); }; addEventListener("pageshow", again);
    app.ui.button({ icon: "star", label: "My stars", place: "left top", on: toStars }).count(data.stars);
    app.ui.button({ icon: "ear", label: "Hear all the names", place: "right bottom", quiet: true, on: () => { if (tour) tour = null; else around(); } });

    return { gus, places, round, stars, sky, lives, gifts, robots, world, wish, meant, heart, point, get tree() { return stars.tree; }, get gift() { return stars.gift; }, enter: (id) => enter(by(id)), all,
      close() { gone = true; tour = null; globalThis.removeEventListener?.("pageshow", again); stage.paint.solid.glow.value = 1; stage.canvas.removeEventListener?.("keydown", keys); round.close(); lives.close(); gifts.close(); robots.close(); stage.steps.delete(step); touch.rest = null; keep.save(); } };
  },
};
