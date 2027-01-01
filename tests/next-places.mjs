/* The places outside, without a screen: what the game asks of each is there, the limits hold, every touch runs, and the middle empties while he reads. */
import assert from "node:assert/strict";
import { statSync } from "node:fs";
import { test } from "node:test";
import { solid } from "../next/engine/paint.js";
import { Vector3 } from "../next/engine/three.js";
import { guest } from "../next/places/guests.js";

const stage = { paint: { solid: solid() }, jolt() {} };
// Where he drives to (or to whom), and what is heard there.
const FRONT = {
  beach: [[1.4, 4.2, "splosh"], [-2.6, 4.1, "scurry"], [-4.2, 3.6, "splash"]],
  ice: [[1.2, 3.5, "puff"], [0, 4, "crack"], [-0.9, 4.45, "chime"], [0.9, 5.4, "slide"]],
  jungle: [[-0.7, 5.1, "splash"], [-2.9, 4.9, "pop"], [2.3, 6, "hiss"]],
  moon: [[-5.6, 6.4, "puff"], [-5.4, 1.4, "flap"], ["rover", 0, "beep"]],
};
const PLACES = ["beach", "ice", "jungle", "moon"], middle = (p) => Math.hypot(p.x, p.z - 0.5);
const steps = (place, seconds, from = 0) => { for (let i = 1; i <= seconds * 60; i++) place.step(1 / 60, from + i / 60); return from + seconds; };
/** Every number that goes to the screen is a number. */
function sound(place) {
  place.group.updateMatrixWorld(true);
  place.group.traverse((o) => {
    assert.ok(o.matrixWorld.elements.every(Number.isFinite), "a thing has a broken place");
    if (o.isInstancedMesh) assert.ok(o.instanceMatrix.array.every(Number.isFinite), "one of many has a broken place");
    if (o.isMesh) assert.ok(o.geometry.attributes.position.array.every(Number.isFinite), "a broken point");
  });
  for (const t of place.toys) assert.ok([t.at.x, t.at.y, t.at.z, t.r].every(Number.isFinite), `${t.name} is nowhere`);
}

for (const name of PLACES) {
  const make = (await import(`../next/places/${name}.js`)).default;

  test(`${name}: what the game asks for`, () => {
    const place = make(stage);
    for (const key of ["group", "step", "light", "floor", "toys", "solid"]) assert.ok(place[key], key);
    assert.ok(place.floor.size && Number.isFinite(place.floor.high(0, 0)));
    assert.equal(place.gravity, name === "moon" ? 0.3 : 1);
    assert.equal(place.clear, false);
    // Free to drive and stand in the middle: 9 wide, 6 deep.
    for (const s of place.solid) assert.ok(Math.hypot(s.x - Math.max(-4.5, Math.min(4.5, s.x)), s.z - Math.max(-2.5, Math.min(3.5, s.z))) >= s.r - 0.01, `something solid in the middle at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`);
    assert.ok(place.toys.length >= 4);
    for (const t of place.toys) assert.ok(t.at && t.r > 0 && t.tap && t.push, t.name);
    for (const s of place.solid) assert.ok([s.x, s.z, s.r].every(Number.isFinite) && s.r > 0);
    // The round gate has its room: 2.4 to each side and nothing in front of it for 5.
    const [gx, gz] = place.gate, inside = (x, z, r) => Math.hypot(x - Math.max(gx - 2.4, Math.min(gx + 2.4, x)), z - Math.max(gz, Math.min(gz + 5, z))) < r;
    for (const s of place.solid) assert.ok(!inside(s.x, s.z, s.r), `something solid before the gate at ${s.x.toFixed(1)}, ${s.z.toFixed(1)}`);
    for (const t of place.toys) assert.ok(!inside(t.at.x, t.at.z, 0.01) || t.at.y > 3, `${t.name} stands before the gate`);
  });

  test(`${name}: the limits`, () => {
    let best = Infinity, place;
    for (let i = 0; i < 3; i++) { const t = performance.now(); place = make(stage); best = Math.min(best, performance.now() - t); }
    let triangles = 0, draws = 0;
    place.group.traverse((o) => { if (o.isMesh) { draws++; triangles += (o.geometry.index.count / 3) * (o.isInstancedMesh ? o.count : 1); } });
    assert.ok(triangles <= 220000, `${triangles} triangles`); // Of the 300,000 a game may draw (STANDARD.md 4.6); the rest is for the robot and what he looks for.
    assert.ok(draws <= 30, `${draws} draws`);
    assert.ok(best < 150, `${best.toFixed(0)} ms to build`);
    const times = [];
    for (let i = 0; i < 600; i++) { const t = performance.now(); place.step(1 / 60, i / 60); times.push(performance.now() - t); }
    times.sort((a, b) => a - b);
    assert.ok(times[300] < 2, `${times[300]} ms a step`);
    assert.ok(statSync(new URL(`../next/places/${name}.js`, import.meta.url)).size < 81920, "a game's own code: up to 80 KB");
  });

  test(`${name}: every touch and every push`, () => {
    const place = make(stage), he = new Vector3(), heard = new Set();
    let flung = 0, time = 0;
    place.he = he; place.fling = () => flung++; place.sing = (n) => heard.add(n);
    for (const t of place.toys) {
      t.tap(); time = steps(place, 0.3, time);
      t.push(new Vector3(1, 0, 0), 4); time = steps(place, 1.3, time);
      t.tap(); t.push(new Vector3(0, 0, -1), 6); time = steps(place, 0.3, time);
    }
    // He drives all round the field, close to everything.
    for (let i = 0; i < 1800; i++) { const a = i / 140, r = 3 + 5 * Math.abs(Math.sin(i / 310)); he.set(Math.cos(a) * r, 0, Math.sin(a) * r); place.step(1 / 60, (time += 1 / 60)); }
    for (const t of place.toys) { he.copy(t.at).setY(0); time = steps(place, 0.4, time); he.x += 0.3; time = steps(place, 0.2, time); }
    steps(place, 20, time);
    sound(place);
    assert.ok(heard.size >= 4, [...heard].join(" "));
    if (name === "moon") assert.ok(flung > 0, "the springboard never threw him");
  });

  test(`${name}: what answers him when he drives there, each with a sound of its own`, () => {
    const drive = (reading) => {
      const place = make(stage), he = new Vector3(0, 0, 40), heard = [];
      let time = steps(place, 1);
      place.he = he; place.clear = reading; time = steps(place, 3, time);
      return FRONT[name].map(([x, z]) => {
        const who = typeof x === "string" && place.toys.find((t) => t.name === x);
        heard.length = 0;
        place.sing = (n) => heard.push(n);
        if (who) he.set(who.at.x, 0, who.at.z); else he.set(x, 0, z);
        time = steps(place, 0.5, time);
        const got = [...heard];
        he.set(0, 0, 40); time = steps(place, 0.5, time);
        place.sing = undefined; time = steps(place, 4, time);
        return got;
      });
    };
    const got = drive(false);
    got.forEach((g, i) => assert.ok(g.includes(FRONT[name][i][2]), `at ${FRONT[name][i]} was heard: ${g}`));
    // While he reads they are quiet.
    drive(true).forEach((g, i) => assert.ok(!g.includes(FRONT[name][i][2]), `${FRONT[name][i]}: heard while he reads`));
  });

  test(`${name}: something always moves`, () => {
    const place = make(stage), look = () => { const all = []; place.group.traverse((o) => { if (o.isInstancedMesh) all.push(...o.instanceMatrix.array); else if (o.isMesh) all.push(...o.matrix.elements, o.geometry.attributes.position.version, o.geometry.attributes.color?.version); }); return all.join(); };
    let time = steps(place, 2), was = look();
    for (let i = 0; i < 40; i++) { time = steps(place, 0.1, time); const now = look(); assert.notEqual(now, was, `all stood still at ${time.toFixed(1)} s`); was = now; }
  });

  test(`${name}: while he reads, the middle is empty`, () => {
    const place = make(stage), he = new Vector3(0, 0, 1);
    let time = 0;
    place.he = he;
    // First everything is shoved toward the middle.
    const shove = () => { for (const t of place.toys) t.push(new Vector3(-t.at.x, 0, 0.5 - t.at.z).normalize(), 6); };
    shove(); time = steps(place, 1.5, time); shove(); time = steps(place, 1, time);
    place.clear = true;
    time = steps(place, 12, time);
    shove(); steps(place, 8, time);
    for (const t of place.toys) assert.ok(middle(t.at) >= 4.4, `${t.name} is in the middle, ${middle(t.at).toFixed(1)} from it`);
    sound(place);
  });
}

test("who looks out of the box", async () => {
  for (const name of PLACES) {
    const g = await guest(name, stage.paint.solid);
    let triangles = 0, draws = 0;
    g.group.traverse((o) => { if (o.isMesh) { draws++; triangles += o.geometry.index.count / 3; } });
    assert.ok(triangles <= 6000 && draws <= 4, `${name}: ${triangles} triangles, ${draws} draws`);
    assert.ok(g.big > 0 && g.sounds.length === 2 && typeof g.side === "boolean" && typeof g.slide === "boolean");
    for (let k = 0; k <= 1; k += 0.1) g.move(k);
    g.group.updateMatrixWorld(true);
    g.group.traverse((o) => assert.ok(o.matrixWorld.elements.every(Number.isFinite), name));
  }
});
