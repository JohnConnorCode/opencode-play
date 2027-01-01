/* Above the clouds: where the rocket flies. Little moons hang round him in a ring; he turns them with a finger like his own world (round.js), and each is the way to a page of its own (moons.js): his body, the Earth, the planets, the rolling lab and the garage; three are games of this app: the race with the numbers, the garage of the robots, the globe with the animals. Where a new game stands in the place on his world, the earlier one is still up here, and its name says so.
   They are models as the places are (models/moon-….js), about [0, 0, 0] and 1.15 in radius, each with its name below it. On an upright screen the far side of the ring rises, so that he sees all six at once.
   His little rocket circles the one in the middle; touched, it loops. Now and then a star shoots by: whoever catches it hears it ring. */
import { Group, Matrix4, Mesh, Quaternion, Vector3 } from "../engine/three.js";
import { Spring, clamp, ease, mix } from "../engine/move.js";
import { Sky, byHour } from "../engine/sky.js";
import { Sign, play } from "../engine/sign.js";
import { Rig } from "../engine/rig.js";
import { forge } from "../engine/forge.js";
import { cloud } from "../engine/life.js";
import { Many } from "../engine/many.js";
import { C } from "../engine/colors.js";
import { Part } from "../engine/shape.js";
import { Round } from "./round.js";
import { MOONS, visit } from "./moons.js";
import { puffy } from "./tree.js";

const { sin, cos, abs, max, min, PI, hypot, tan } = Math, V = new Vector3(), W = new Vector3(), Y = new Vector3(0, 1, 0);
const KEPT = new Map(), model = (id, here) => KEPT.get(id) || KEPT.set(id, Promise.all([import(`../models/${id}.js`), here ? import(`../models/${id}.js`).then((m) => m.default.spec()) : forge(id)]).then(([m, made]) => ({ ...m.default, made })).catch((e) => { KEPT.delete(id); throw e; })).get(id);

export default {
  id: "space",
  skills: [],
  ahead: () => Promise.all(MOONS.slice(0, 2).map((m) => model(m.id))).catch(() => {}),
  async open(app, how = {}) { // how.from: the world he comes back from; its moon hangs in the middle.
    const first = Math.max(0, MOONS.findIndex((m) => m.to === how.from)), { stage, touch, sound, film, bits, answer } = app, day = { ...byHour(22) }, group = new Group(), n = MOONS.length;
    day.light = { ...day.light, sun: ["#fff0d8", 3.1, [-0.5, 0.75, 0.75]], air: 1.05, shade: 9 };
    let far = 5.4, lift = 0.45, tall = false, free = 0; // How wide the ring is, how high its far side rises, and how many points are free beside the one in the middle.
    let gone = false, quiet = 0, called = null, pressed = null, shape = "", view = null, told = 0, pointed = false;
    const moons = MOONS.map((m, i) => ({ ...m, name: m.old || m.game || m.name, i, up: new Group(), hop: new Spring(0, 1.6, 0.3), press: new Spring(1, 3, 0.45), loud: 0, t: i * 1.7 }));
    const round = new Round(app, { n, start: first, tilt: { min: -0.2, max: 0.35 }, per: () => (stage.high / (2 * tan((stage.camera.fov * PI) / 360) * max(4, stage.camera.position.z - far))) * far, pass, rest }), middle = () => moons[round.i];
    // The big button hangs below the name: a tap on it, or near it, flies to the one in the middle.
    const button = play(stage), go = new Group(), onGo = (e) => { V.copy(go.position); const r = max(40, go.scale.x * 0.55 * stage.per(V)), [x, y] = stage.spot(V); return button.on && hypot(e.x - x, e.y - y) < r ? middle() : null; }; go.add(button.mesh); group.add(go);
    const sky = new Sky(stage, group, day, { from: -60, to: 30, sun: [0.84, 0.12] });
    // A soft floor of clouds, far below, and small stones that drift between the moons.
    const floor = new Many(cloud({ seed: 3, wide: 3.4 }).build([0, 0, 0], 0.4), stage.paint.solid, 26), M = new Matrix4(), Q = new Quaternion(), S = new Vector3(); floor.frustumCulled = false; floor.receiveShadow = true;
    for (let i = 0; i < 26; i++) { const a = i * 2.39996, r = 3 + Math.sqrt(i / 26) * 13; M.compose(V.set(sin(a) * r, -5.4 - (i % 3) * 0.5, cos(a) * r - 3), Q.setFromAxisAngle(S.set(0, 1, 0), a), S.setScalar(1.1 + ((i * 0.618) % 1) * 0.9)); floor.setMatrixAt(i, M); } group.add(floor);

    function pass(i, v) { called = null; sound.play("tick", { gain: 0.3, rate: 1.1 + (i % 2) * 0.06 }); button.show(false); moons[i].sign?.hop(); }
    function rest() { const p = middle(); if (!p.sign || gone) return; button.show(true); quiet = 0; told = 0; if (called !== p) sound.say(p.name); called = p; point(p); }
    /** The hand taps the button once in a visit, and again only when he stays quiet. Then it says the name with it. */
    function point(p) {
      app.guide.do({ key: "fly", say: p.name, at: () => go.position, hop: () => { p.sign.hop(); button.press(); }, after: 2, wait: 6, due: !pointed, off: () => gone || !!round.yaw.held || !round.yaw.still }); pointed = true;
    }
    async function raise(p, here) {
      const m = await model(p.id, here); if (gone) return; p.rig = new Rig(m.made, stage.paint); p.up.add(p.rig.group); group.add(p.up); p.up.userData.zone = p;
      p.live = m.live(p.rig, { calm: stage.calm, play: (name, how = {}) => { if (p.loud > 0.05) sound.play(name, { ...how, gain: (how.gain ?? 1) * p.loud }); }, puff: (at, k, how) => bits.puff(p.rig.group.localToWorld(new Vector3(...at)), k, how), spark: (at, k, how) => bits.spark(p.rig.group.localToWorld(new Vector3(...at)), k, how) });
      p.sign = new Sign(stage, p.name, { post: 0.02, lean: -8 }); p.sign.mesh.receiveShadow = false; /* The rocket flies past in front: its shadow would lie across the name. */ p.sign.group.userData.zone = p; group.add(p.sign.group); if (p === middle() && round.still) rest();
    }
    // ---------- his rocket, and a star that shoots by ----------
    const ship = { up: new Group(), turn: 0, quick: 1, loop: 9 }, comet = new Mesh(new Part("Star").add(puffy(0.2), C.gold).build([0, 0, 0], 0), stage.paint.solid); let shoot = -3; comet.visible = false; group.add(ship.up, comet);
    ship.up.userData.zone = { tap() { if (ship.loop < 1.2) return; ship.loop = 0; sound.play("jet", { gain: 0.5 }); sound.say("Rocket"); } }; comet.userData.zone = { tap() { if (!comet.visible) return; bits.spark(comet.position.clone(), 18, { size: 0.09 }); sound.play("shine", { gain: 0.8 }); sound.say("Star"); shoot = -4; } };
    const boat = model("rocket").then(({ made: { nodes: { feet, hull, fire } } }) => { if (gone) return; const still = (o) => ({ ...o, moves: [] }); ship.rig = new Rig({ pulls: [], nodes: { feet: still(feet), hull: still(hull), fire } }, stage.paint); ship.rig.group.position.y = -2.1; ship.up.add(ship.rig.group); ship.up.scale.setScalar(0.24); }).catch(() => {});
    /** Round and round the one in the middle, before it and behind it; faster when the ring turns, and once over its head when he touches it. */
    function sail(dt, time) {
      if (ship.rig) {
        ship.loop += dt; const wild = ship.loop < 1.2 ? sin((ship.loop / 1.2) * PI) : 0, fast = clamp(abs(round.yaw.v) * 0.5 + wild * 3 + (gone ? 3 : 0), 0, 3.5); ship.quick += (0.62 + fast - ship.quick) * min(1, dt * 5); ship.turn += dt * ship.quick * (stage.calm ? 0.35 : 1);
        const at = (a, out) => out.set(cos(a) * 1.92, 0.42 + sin(a) * -0.5 + sin(a * 2) * 0.12 + wild * 0.9, far + sin(a) * 1.75), a = ship.turn; at(a + 0.02, W).sub(at(a, V)).normalize(); ship.up.position.copy(V); ship.up.quaternion.setFromUnitVectors(Y, W); ship.up.rotateY(time * 0.8 + wild * 6);
        ship.rig.nodes.fire.scale.set(1 + sin(time * 41) * 0.1, (0.55 + ship.quick * 0.5) * (1 + sin(time * 33) * 0.16), 1 + cos(time * 37) * 0.1);
      }
      shoot += dt; const k = shoot / 1.9; comet.visible = shoot > 0 && k < 1; if (k >= 1) shoot = -4 - Math.random() * 5; if (!comet.visible) return;
      const wide = (stage.wide / stage.high) * 9; comet.position.set(mix(-wide, wide, k), 5.4 - k * 2.4 + sin(k * PI) * 0.7, -4); comet.rotation.z = -time * 7; if (Math.random() < dt * 40) bits.spark(comet.position.clone(), 1, { fast: 0.5, size: 0.07 });
    }
    const zoneOf = (o) => { for (; o; o = o.parent) if (o.userData.zone) return o.userData.zone; return null; }, nodeOf = (o) => { for (; o; o = o.parent) if (o.node) return o.node; return ""; };
    const beside = (e) => { let found = null, least = 1; for (const p of moons) { if (!p.rig || abs(round.off(p.i)) > (tall ? 9 : 1.7)) continue; p.up.getWorldPosition(V); const k = stage.high / (2 * tan((stage.camera.fov * PI) / 360) * V.distanceTo(stage.camera.position)), [x, y] = stage.spot(V), d = hypot(e.x - x, e.y - y) / ((tall ? 1.15 : 1.5) * k + 14); if (d < least) { least = d; found = p; } } return found; };
    /** What his finger is on: what is drawn there. Only through a hole in a moon (the basket on its ropes: it is drawn on both sides of the finger) he does not touch the one that hangs far behind it. */
    const under = (e, hit = answer.under(e.x, e.y)) => {
      const z = zoneOf(hit?.object), on = (p, x, y) => [10, 20, 32, 46].some((r) => zoneOf(answer.under(e.x + x * r, e.y + y * r)?.object) === p);
      const covers = (p) => { p.up.getWorldPosition(V); const away = V.distanceTo(stage.camera.position), k = stage.high / (2 * tan((stage.camera.fov * PI) / 360) * away), [x, y] = stage.spot(V); return away < hit.distance && hypot(e.x - x, e.y - y) < 1.1 * k * p.up.scale.x; };
      const front = z && moons.find((p) => p !== z && p.rig && covers(p) && ((on(p, 1, 0) && on(p, -1, 0)) || (on(p, 0, 1) && on(p, 0, -1))));
      return onGo(e) || front || z || beside(e);
    };
    touch.rest = {
      down: (e) => { quiet = 0; told = 0; pressed = under(e); if (pressed?.press) pressed.press.to = 0.93; }, up: () => { if (pressed?.press) pressed.press.to = 1; pressed = null; },
      tap: (e) => { if (gone) return true; const hit = answer.under(e.x, e.y), p = pressed || under(e, hit); if (!p) { sky.sun.getWorldPosition(V); const [x, y] = stage.spot(V); if (hypot(e.x - x, e.y - y) < 58) { sky.laugh(); sound.play("giggle", { gain: 0.7 }); sound.say("Moon"); return true; } return; } if (p.tap) p.tap(); else enter(p, hit); return true; },
    };
    async function enter(p, hit) {
      if (gone) return; gone = true; app.guide.clear(); p.loud = 1; p.live.touch(nodeOf(hit?.object)); p.sign.hop(); p.hop.kick(5); button.press(); sound.play("tap", { gain: 0.5 }); sound.say(p.name); const away = abs(round.off(p.i)) > 0.05; if (away && stage.calm) round.yaw.set(-p.i * ((PI * 2) / n)); else if (away) { sound.play("whoosh", { gain: 0.35 }); round.to(p.i, 1.4); }
      await film.wait(stage.calm ? 0 : away ? 0.4 : 0.15); await stage.iris.shut(new Vector3(0, 0.3, far)); const stay = () => { gone = false; stage.iris.open(); point(p); }; if (p.game) return app.go(p.to, { from: "space" }).catch(stay); visit(p); setTimeout(stay, 4000); // Should the page not come, he is not left in the dark.
    }
    function step(dt, time) {
      const fresh = shape !== stage.wide + " " + stage.high;
      if (fresh) {
        shape = stage.wide + " " + stage.high; tall = stage.wide < stage.high; far = tall ? 3.1 : 5.4; lift = tall ? 1.55 : 0.45;
        const half = tall ? 2.9 : far; view = stage.fit([[-1.75, -3.7, far - 1.2, 1.75, 1.5, far + 1.2], [-half, -1.5, 0, half, tall ? 4.4 : 2.1, 0]], { pitch: 0.12, edge: 10 });
      }
      round.step(dt, stage.calm); const yaw = round.yaw.x + round.rock; stage.look({ ...view, w: 0.1, pitch: view.pitch + round.tilt.x }, true); if (fresh) { stage.camera.updateMatrixWorld(true); const size = max(0.95, 80 / stage.per(V.set(0, -3, far + 0.6))); go.position.set(0, -2.45 - size / 2, far + 0.6); go.scale.setScalar(size); go.rotation.x = -0.1; free = stage.wide / 2 - 1.3 * stage.per(V.set(0, 0.25, far)); sky.place(tall ? [0.5, 0.1] : [0.88, 0.16]); }
      for (const p of moons) {
        if (!p.rig) continue; p.t += dt; p.loud = max(0, p.loud - dt * 0.25); const off = round.off(p.i) + round.rock, near = round.near(p.i), float = stage.calm ? 0 : sin(p.t * 0.9) * 0.13, k = p.press.step(dt) * mix(tall ? 0.86 - 0.06 * abs(off) : 0.86, 1.08, near), c = (1 - cos(off)) / 2, y = 0.25 + 2 * lift * (tall ? c ** 3 * (c * (c * 6 - 15) + 10) : c);
        p.up.position.set(sin(off) * far, y + float + p.hop.step(dt) * 0.12, cos(off) * far); p.up.rotation.set(sin(p.t * 0.7) * 0.05, 0, cos(p.t * 0.6) * 0.05); p.up.scale.setScalar(k); p.live.step(dt, near);
        // Its name below it; whoever stands at the edge has it drawn in, and a long one is no wider than the picture, so that it stays whole.
        const s = p.sign; V.set(sin(off) * far, y - 1.2 * k - mix(tall ? 0.33 : 0.62, 0.9, near) + float * 0.5, cos(off) * (far + 0.3)); const per = stage.per(V), big = min(near > 0.5 ? 1.12 : tall ? min(0.7 - 0.09 * abs(off), abs(off) < 1.6 ? free / per / s.wide : 1) : 0.86 * clamp((2.05 - abs(off)) / 0.4), (stage.wide - 24) / per / s.wide), edge = max(0, stage.wide / 2 / per - (s.wide / 2) * big - 0.08); s.group.position.set(clamp(V.x, -edge, edge), V.y, V.z); s.size(big);
        if (fresh || !p.placed) { s.big.set(big); p.placed = true; }
        s.step(dt);
      }
      sail(dt, time);
      button.step(dt); sky.step(dt); floor.rotation.y = time * 0.01 + yaw * 0.25;
      if (!gone && round.yaw.still) { quiet += dt; const p = middle(); if (!told && quiet > 3) { told = 1; if (p.live) { p.loud = 0.35; p.live.touch(""); p.sign.hop(); } } else if (told && quiet > 16 && !app.guide.run) { quiet = 0; told = 0; round.to((round.i + 1) % n, 0.3); } }
    }
    called = moons[first]; await raise(moons[first], true); stage.room = { left: 0, right: 0, top: 0, bottom: 0 }; stage.show({ group, light: day.light }); step(0.001, stage.time); stage.place.step = step; stage.steps.add(step);
    const all = (async () => { for (const p of moons.filter((m) => m.i !== first)) { await raise(p).catch(() => {}); if (gone) return; } })(); film.wait(0.6).then(() => { if (!gone && moons[first].name) sound.say(moons[first].name); });
    const ways = () => app.ui.ways(moons.map((p) => ({ label: p.name, on: () => p.live && enter(p), focus: () => { quiet = 0; round.to(p.i, 0.7); } }))); ways();
    const keys = (e) => { const by = { ArrowLeft: -1, ArrowRight: 1 }[e.key], p = middle(); if (by) { quiet = 0; round.to((round.i + by + n) % n, 0.7); } else if ((e.key === "Enter" || e.key === " ") && p.live) enter(p); }; stage.canvas.addEventListener("keydown", keys);
    return { moons, round, all, go, under, close() { gone = true; app.guide.clear(); stage.canvas.removeEventListener?.("keydown", keys); round.close(); stage.steps.delete(step); touch.rest = null; } };
  },
};
