/* The country the road goes through: a village with shops, a wood with a railway, a lake with a lighthouse, mountains with a cable car, a town by night.
   Five countries, each LONG long, one after the other for ever; their shapes are in read-way-land.js. Here they roll by, somebody lives in each, something travels round in each for ever, and the sky goes from day to night.
   Only what can be seen is drawn: at a stop that is mostly one country (read-way-land.js says why). */
import { Group, Matrix4, Mesh, Vector3 } from "../engine/three.js";
import { clamp, ease, mix } from "../engine/move.js";
import { C } from "../engine/colors.js";
import { bake, prebake } from "../engine/forge.js";
import { Loop, stand } from "../engine/scenery.js";
import { Drift, Sky, byHour } from "../engine/sky.js";
import { Many, Wheels } from "../engine/many.js";
import { Rest } from "../engine/weld.js";
import { Part, ball } from "../engine/shape.js";
import { cloud } from "../engine/life.js";
import { make } from "../engine/thing.js";
import { CABLE, FORD, LAKE, LONG, P, ROUTE, country } from "./read-way-land.js";
export { FORD, LONG };
export const AT = 3; // How far ahead of where he stops the obstacle is.

const MORNING = byHour(8), NOON = byHour(13), EVENING = byHour(22), LANDS = new URL("./read-way-land.js", import.meta.url).href, V = new Vector3(), M = new Matrix4(), OUT = [0, 0, 0];
/** The sky and the light over each. Night is blue, not black: a child sees everything at once. */
export const AIR = {
  village: MORNING, river: NOON,
  wood: { ...NOON, sky: ["#2f93d2", "#7ccbe4", "#cdeee2", "#f4fbe4"], light: { ...NOON.light, sun: ["#fff1c8", 2.8, [0.3, 0.95, 0.6]] } },
  mountains: { ...NOON, sky: ["#2a78d4", "#74b2f2", "#cbe0fb", "#fdf3ea"], light: { ...NOON.light, sun: ["#fff8ec", 3.2, [-0.3, 0.9, 0.6]] } },
  // The dome stays deep blue; what lights the things is a bright moon and its sky, so that what stands in the road is as plain as by day (tests/plays/way-night.mjs).
  night: { ...EVENING, light: { ...EVENING.light, sky: ["#5672c4", "#b4c6f4"], ground: "#7c8ab0", sun: ["#e0e8ff", 3.5, [-0.3, 0.9, 0.6]], lamps: [[[3, 4, 5], 3, 2.2], [[-6, 3, 2], 3, 1.3]], air: 1.3 } },
};
// Who lives there, where, how big, and what he says.
const WHO = { village: ["cat", [-3.4, 0, -2.5], 1.3, "yip"], wood: ["fox", [-3.8, 0, -2.4], 1.4, "yip"], river: ["duck", [P(2.2, -6.4)[0], LAKE + 0.04, -6.4], 1.3, "quack"], mountains: ["goat", [-3.6, 0, -2.6], 1.45, "sheep"], night: ["bat", [-1.6, 3.4, -4.2], 1.3, "flap"] };
// What travels there: its name, its sound, how fast, how big.
const GOER = { village: ["van", "toot", 1.5, 1], wood: ["train", "chuff", 1.5, 1], river: ["boat", "horn", 0.6, 1.15], mountains: ["Cable car", "creak", 1, 1.1], night: ["bus", "toot", 1.2, 1] };

/** What travels: goer.go(d) puts it where it is after so far. */
function traveller(stage, name, s) {
  const S = stage.paint.solid, group = new Group(), solid = (g, up = group) => { const m = new Mesh(g, S); m.castShadow = m.receiveShadow = true; up.add(m); return m; }, way = ROUTE[name] && new Loop(ROUTE[name]);
  if (name === "mountains") {
    const cabin = solid(s.goer), { from, to } = CABLE, line = 26; // It waits a little at both ends.
    return { group, long: line, go(d, time) { const t = (((d / line) % 1) + 1) % 1, k = ease.inOut(clamp((t < 0.5 ? t * 2 : 2 - t * 2) * 1.24 - 0.12)); group.position.set(mix(from[0], to[0], k), mix(from[2], to[2], k) - 0.12 * Math.sin(Math.PI * k) - 0.05, mix(from[1], to[1], k)); cabin.rotation.x = Math.sin(time * 1.7) * 0.045; group.rotation.y = 0.3; } };
  }
  if (name === "river") { solid(s.goer); return { group, long: way.long, go(d, time) { const [x, z, turn] = way.at(d, OUT); group.position.set(x, LAKE + 0.02 + Math.sin(time * 1.7) * 0.03, z); group.rotation.set(Math.sin(time * 1.3) * 0.04, turn + Math.PI / 2, Math.sin(time * 0.9) * 0.05); } }; }
  if (name === "wood") {
    // The engine and two wagons, each on its own piece of the track.
    const cars = [[s.goer, s.wheels, 0], [s.car0, s.wheels0, 2.0], [s.car1, s.wheels1, 3.75]].map(([g, list, back]) => { const up = new Group(); group.add(up); solid(g, up); return { up, list, back }; }), rod = solid(s.rod, cars[0].up);
    const wheels = new Wheels(s.wheel, S, cars.flatMap((c) => c.list)); wheels.frustumCulled = false; group.add(wheels);
    const go = (d) => {
      let i = 0;
      for (const c of cars) {
        const [x, z, turn] = way.at(d - c.back, OUT); c.up.position.set(x, 0.02, z); c.up.rotation.y = turn; c.up.updateMatrix();
        for (const [wx, wy, wz, r] of c.list) wheels.setMatrixAt(i++, M.makeRotationZ(-(d - c.back) / r).scale(V.setScalar(r)).setPosition(wx, wy, wz).premultiply(c.up.matrix));
      }
      wheels.instanceMatrix.needsUpdate = true;
      const a = -d / s.wheels[0][3]; rod.position.set((s.crank || 0.15) * Math.cos(a), (s.crank || 0.15) * Math.sin(a), 0);
    };
    go(0);
    return { group, long: way.long, lead: cars[0].up, go };
  }
  solid(s.goer); const wheels = new Wheels(s.wheel, S, s.wheels); group.add(wheels);
  return { group, long: way.long, go(d, time) { const [x, z, turn] = way.at(d, OUT); group.position.set(x, 0.03 + Math.abs(Math.sin(time * 9)) * 0.012, z); group.rotation.y = turn; wheels.roll(d); } };
}

/** The country he begins in, made while he is still at home. */
export const ahead = (order, n) => prebake(LANDS, "country", order[((n % 5) + 5) % 5], ((n % 5) + 5) % 5);
/** order: the five countries as they come. bits: the smoke of the train. */
export async function land(stage, order, bits) {
  const S = stage.paint.solid, group = new Group(), stretches = order.map((name) => ({ name, own: new Group(), pal: new Group(), goer: new Group(), at: WHO[name][1], says: WHO[name][3], poked: 0, hop: 0, busy: 0, d: 0 })), of = (k) => stretches[((k % 5) + 5) % 5];
  let gone = false; // He has left: what is not raised yet stays down.
  async function raise(s) {
    if (gone) return; const [word, at, size] = WHO[s.name], [shapes, who] = await Promise.all([bake(LANDS, "country", s.name, order.indexOf(s.name)), make(word, S)]);
    if (gone) { for (const g of Object.values(shapes)) g?.dispose?.(); return who.free(); }
    stand(stage, shapes, s.own); s.who = who; s.pal = who.group; s.pal.position.set(...at); s.pal.scale.setScalar(size); s.pal.rotation.y = 0.35; s.own.add(s.pal);
    s.still = new Rest(s.pal, S); s.still.rest(true); // Standing, who lives there is one piece: draws to spare. Poked, he moves his own parts again.
    if (shapes.ford) { s.ford = new Mesh(shapes.ford, S); s.ford.receiveShadow = true; s.own.add(s.ford); }
    s.go = traveller(stage, s.name, shapes); s.goer = s.go.group; s.goer.scale.setScalar(s.go.lead ? 1 : GOER[s.name][3]); s.own.add(s.goer);
    if (shapes.sails) { const mill = new Group(), sails = (s.sails = new Mesh(shapes.sails, S)); sails.castShadow = true; sails.position.set(...shapes.hub); mill.add(sails); mill.position.set(...shapes.millAt); mill.rotation.y = 0.35; s.own.add(mill); }
    if (s.name === "night") { s.flies = new Many(new Part().add(ball(0.05, 8), C.warm).build([0, 0, 0], 0), S, 16); s.flies.frustumCulled = false; s.flies.userData.extra = s.flies.userData.deaf = true; s.own.add(s.flies); }
    if (s.name === "mountains") s.snow = new Drift(stage, s.own, "snow", { x: [-10, 7], y: [0, 9], z: [-15, 4], n: 90 });
    s.own.visible = false; group.add(s.own); s.ready = true;
  }
  // The one he is in and its neighbours first; the other two while he plays.
  const first = [of(0), of(1), of(-1)]; const start = (n) => { first.splice(0, 3, of(n), of(n + 1), of(n - 1)); };
  // Three clouds of one shape in one draw, each its own size.
  const clouds = new Many(cloud({ seed: 2, wide: 3.4 }).build([0, 0, 0], 0.4), S, 3), spots = [0, 1, 2].map((i) => [-13 + i * 11, 7.6 + ((i * 0.618) % 1) * 2.6, -15 - (i % 2) * 5]); clouds.frustumCulled = false; clouds.userData.extra = true; clouds.userData.name = "Cloud"; group.add(clouds);
  const sky = new Sky(stage, group, AIR[order[0]], { from: -13, to: 14, sun: [0.8, 0.12], both: true });
  let where = order[0];
  const EDGE = [-14, -7, 0, 6], seen = (x0, side) => EDGE.some((z) => { const [px] = stage.spot(V.set(x0 + P((side * LONG) / 2, z)[0], 0, z)); return px > -30 && px < stage.wide + 30; });
  return {
    group, of, sky, round: { at: [1.2, -1], flat: 8, r: 40 }, light: { ...AIR[order[0]].light, shade: 9 },
    /** Everything needed to begin at stop n; the rest comes by itself. */
    async begin(n) { start(n); await Promise.all(first.slice(0, 1).map(raise)); const rest = [...first.slice(1), of(n + 2), of(n + 3)]; this.all = rest.reduce((p, s) => p.then(() => raise(s)), new Promise((f) => setTimeout(f, 100))).catch(() => {}); /* After the first picture, before the gate is wide open. */ this.air(of(n).name, true); },
    /** The light and the sky of this country, softly; now: at once. */
    air(name, now) { if (name === where && !now) return; where = name; const a = AIR[name]; if (now) { sky.day = a; sky.colors(a, sky.dome.geometry.attributes.color.array); sky.dome.geometry.attributes.color.needsUpdate = true; sky.late = a.night ? 1 : 0; sky.stars.count = a.night ? 90 : 0; Object.assign(this.light, a.light); } else { sky.to(a); stage.tone(a.light); } },
    get where() { return where; },
    close() { gone = true; for (const s of stretches) s.still?.one?.geometry.dispose(); },
    /** The road has run this far, and he is at stop n. */
    roll(n, road, time, dt) {
      for (const s of stretches) s.own.visible = false;
      for (const k of [n - 1, n, n + 1]) {
        const s = of(k), x0 = AT + k * LONG - road; s.own.position.x = x0; if (!s.ready) continue;
        // A neighbour only while some of it can be seen.
        s.own.visible = k === n || seen(x0, k < n ? 1 : -1); if (!s.own.visible) continue;
        s.d += dt * GOER[s.name][2]; s.go.go(s.d + s.poked, time);
        s.goer.visible = k === n || Math.abs(x0 + (s.go.lead || s.goer).position.x) < 11; // Next door's traveller only when he comes near: draws to spare.
        s.snow?.step(dt); if (s.sails) s.sails.rotation.z -= dt * 0.55;
        s.hop = Math.max(0, s.hop - dt); s.busy -= dt; s.pal.visible = Math.abs(x0 + s.at[0]) < 12; s.pal.position.set(s.at[0] + (s.name === "river" ? Math.sin(time * 0.5) * 0.7 : 0), s.at[1] + Math.sin(Math.min(1, s.hop) * Math.PI) * 0.6 + (s.name === "night" ? Math.sin(time * 3) * 0.25 : 0), s.at[2]);
        if (s.go.lead && bits && k === n && (s.puff = (s.puff || 0) + dt) > 0.4) { s.puff = 0; const p = s.go.lead.localToWorld(V.set(0.72, 1.55, 0)); if (p.z > -11) bits.puff(p.clone(), 1, { size: 0.3, wide: 0.3, color: "#f4f4f8" }); }
        if (s.flies) { for (let i = 0; i < 16; i++) { const a = i * 2.4 + time * (0.3 + (i % 3) * 0.12), [x, z] = P(-6 + ((i * 0.618) % 1) * 12, -5.5 + ((i * 0.377) % 1) * 7); M.makeTranslation(x + Math.sin(a) * 0.7, 0.7 + ((i * 0.27) % 1) * 1.6 + Math.sin(a * 1.7) * 0.3, z + Math.cos(a) * 0.5); s.flies.setMatrixAt(i, M); } s.flies.instanceMatrix.needsUpdate = true; }
      }
      const up = 1 - sky.late, size = Math.max(0.01, up); clouds.visible = up > 0.02;
      spots.forEach(([x, y, z], i) => clouds.setMatrixAt(i, M.makeScale(size * (i === 1 ? 1.2 : 1 - i * 0.08), size, size).setPosition(((((x + time * (0.12 + i * 0.03) - road * 0.12 + 17) % 34) + 34) % 34) - 17, y, z))); clouds.instanceMatrix.needsUpdate = true;
    },
    /** A touch on who lives here, or on what travels by. quiet: its name would give the plates away. */
    poke(k, what, film, sound, quiet) {
      const s = of(k); if (!s.ready) return;
      if (what === "goer") { const [name, noise] = GOER[s.name]; sound.play(noise, { gain: 0.6 }); if (!quiet?.(name)) film.wait(0.35).then(() => sound.say(name)).catch(() => {}); return void film.play(1.2, (t) => (s.poked += t < 1 ? 0.05 * (1 - t) : 0), (t) => t).catch(() => {}); }
      s.hop = 1; sound.play(s.says, { gain: 0.7 }); if (!quiet?.(WHO[s.name][0])) film.wait(0.35).then(() => sound.say(WHO[s.name][0])).catch(() => {}); if (s.busy <= 0) { s.busy = s.who.spec.long || 2.4; s.still.rest(false); s.who.act(film).then(() => s.still.rest(true), () => {}); }
    },
  };
}
