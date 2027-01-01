/* What came out of the presents (models/gifts.js), one for every three stars, in the same order for ever: each stands at its place on his world, moves, and answers.
     const grown = new Grown(app, world, round, zone)     await grown.to(5)  five stand     await grown.to(6, from)  the sixth flies there from the present; true if there was one */
import { Group, Vector3 } from "../engine/three.js";
import { ease } from "../engine/move.js";
import { Rig } from "../engine/rig.js";
import { STEP, sea, stand } from "./world.js";

const { sin, cos, PI, abs, round: near } = Math, TAU = PI * 2, turned = (a) => a - TAU * near(a / TAU);
// Between the places on the meadow, over the road on the beach, and on the water: in steps of the ring, those near his first place first. The rest of the beach belongs to his friends, the robots and the ducks (lives.js, robots.js, world.js).
const SPOTS = { hill: [0.5, 11.5, 1.5, 10.5, 2.5, 9.5, 3.5, 8.5, 4.5, 7.5].map((i) => [6.95, i]), beach: [0.79, 2.52, 9.52, 3.52, 8.52, 4.52, 7.52, 5.52].map((i) => [13.95, i]), sea: [[16.1, 0.8], [16.1, 11.1]] };
/** Only its biggest piece throws a shadow: small as it stands here, nobody sees the others. */
const one = (rig) => { let big = null; rig.group.traverse((m) => { if (!m.isMesh) return; m.castShadow = false; if (!big || m.geometry.boundingSphere.radius > big.geometry.boundingSphere.radius) big = m; }); if (big) big.castShadow = true; return rig; };
export class Grown {
  constructor(app, world, round, zone) { Object.assign(this, { app, world, round, zone, all: [], work: Promise.resolve() }); }
  to(count, from) { return (this.work = this.work.then(() => this.more(count, from)).catch(() => false)); }
  async more(count, from) {
    const { app, world, all } = this, { stage, sound, film, bits } = app, { default: GIFTS } = await import("../models/gifts.js"), used = {}; let fresh = false;
    for (let n = 0; n < Math.min(count, GIFTS.length) && !this.gone; n++) {
      const g = GIFTS[n], [r, i] = SPOTS[g.where][(used[g.where] = (used[g.where] ?? -1) + 1)]; if (all[n]) continue;
      const up = new Group(), a = i * STEP, rig = one(new Rig(g.spec(), stage.paint)), it = { name: g.name, up, rig, a, age: 0, loud: 0 }; if (g.where === "sea") up.position.set(sin(a) * r, sea(r) + 0.02, cos(a) * r), (up.rotation.y = a); else stand(up, r, a, { up: g.where === "beach" ? 0.12 : 0.55 });
      const k = { calm: stage.calm, play: (s, h = {}) => { if (it.loud > 0.05) sound.play(s, { ...h, gain: (h.gain ?? 1) * it.loud }); }, puff: (at, m, h) => bits.puff(up.localToWorld(new Vector3(...at)), m, h), spark: (at, m, h) => bits.spark(up.localToWorld(new Vector3(...at)), m, h) };
      up.add(rig.group); world.turning.add(up); it.live = g.live(rig, k); this.zone(up, () => { it.loud = 1; it.live.touch(); sound.say(g.name); }); all[n] = it;
      if (n === count - 1 && from) { // The world turns so that he sees where it goes.
        fresh = true; up.visible = false; await this.round.to(((near(i) % 12) + 12) % 12, 0.5); const to = up.position.clone(), start = world.turning.worldToLocal(from.clone()); up.visible = true; sound.play("grow");
        await film.play(1.15, (t) => { const h = ease.inOut(t); up.position.lerpVectors(start, to, h); up.position.y += sin(PI * h) * 3.2; up.scale.setScalar(0.15 + 0.85 * ease.in(t)); up.rotateY(0.24 * (1 - h)); }, (t) => t);
        stand(up, r, a, { up: g.where === "beach" ? 0.12 : 0.55 }); if (g.where === "sea") up.position.copy(to), up.rotation.set(0, a, 0); up.scale.setScalar(1); bits.paper(up.getWorldPosition(new Vector3()).add(new Vector3(0, 1, 0)), 22); sound.play("tada", { gain: 0.6 }); it.loud = 0.8; it.live.touch(); await sound.say(g.name); await film.wait(0.5);
      } else await new Promise((f) => setTimeout(f)); // One at a time, so that the picture never stands still.
    }
    return fresh;
  }
  /** Those near the middle live; the others stand still and are drawn as one piece each. */
  step(dt, yaw) { for (const it of this.all) { const off = abs(turned(it.a + yaw)); it.up.visible = off < 1.7 && !it.wait; it.loud = Math.max(0, it.loud - dt * 0.4); if (!it.up.visible) continue; const far = off > 0.62 && it.loud === 0; it.rig.rest(far); if (!far) it.live.step(dt, 1); } }
  close() { this.gone = true; }
}
