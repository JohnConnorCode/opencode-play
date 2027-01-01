/* Rex, Dig and Zap on the beach near their hall. Each breathes, looks at him, and waves; touched, he jumps, says his name, and the hall opens with him in it.
     const robots = new Robots(app, world, zone, go)     go(id, group): into the hall with this one     robots.step(dt, time, yaw) */
import { Group, Mesh } from "../engine/three.js";
import { Spring, clamp } from "../engine/move.js";
import { bake } from "../engine/forge.js";
import { STEP, stand } from "./world.js";

const { sin, abs, PI } = Math, TAU = PI * 2, turned = (a) => a - TAU * Math.round(a / TAU), CREW = new URL("./crew.js", import.meta.url).href;
/** Who, his name, where on the beach (in steps from the hall, to his right), how big. Whichever place is in the middle, Gus (0.34 steps left of it) has room beside him. */
export const WHERE = [["dig", "Dig", 0.42, 0.385], ["rex", "Rex", 11.38, 0.365], ["zap", "Zap", 10.42, 0.375]];
export class Robots {
  constructor(app, world, zone, go) { Object.assign(this, { app, world, zone, go, all: [] }); }
  async come() {
    const { app, world, all } = this, S = app.stage.paint.solid;
    for (const [id, name, i, size] of WHERE) {
      const s = await bake(CREW, "little", id).catch(() => null); if (!s || this.gone) continue;
      const up = new Group(), top = new Group(), put = (g, to, cast) => { const m = new Mesh(g, S); m.castShadow = cast; m.receiveShadow = true; to.add(m); return m; }, it = { id, name, up, top, a: i * STEP, wave: 0, jump: new Spring(0, 1.9, 0.3), lift: new Spring(0, 1.8, 0.45), turn: new Spring(0, 0.8, 0.6), wait: 2 + all.length * 3, small: 0 };
      put(s.low, up, true); put(s.top, top, true); it.arm = put(s.arm, top, false); it.arm.position.set(...s.at); up.add(top); stand(up, 14.0, it.a, { up: 0.1 }); it.y = up.position.y; it.size = size; world.turning.add(up); all.push(it);
      this.zone(up, () => { this.hello(it, true); this.go(id, up); }, { reach: [0.95, 1.1], at: 1.0 });
    }
  }
  hello(it, loud) { it.wave = 1.6; it.jump.kick(loud ? 7 : 3); if (!loud) return; const { sound } = this.app; sound.play("servo", { gain: 0.5 }); sound.play("beep", { gain: 0.6, rate: 0.9 }); sound.say(it.name); }
  step(dt, time, yaw) {
    const calm = this.app.stage.calm;
    for (const it of this.all) {
      const off = turned(it.a + yaw); it.up.visible = abs(off) < 1.2; if (!it.up.visible) continue; it.small = Math.min(1, it.small + dt * 3);
      if (!calm && (it.wait -= dt) < 0) { it.wait = 6 + Math.random() * 6; if (Math.random() < 0.6) this.hello(it); it.turn.to = (Math.random() - 0.5) * 0.5; }
      it.wave = Math.max(0, it.wave - dt); it.lift.to = it.wave > 0 ? 1 : 0; const up = it.lift.step(dt), y = abs(it.jump.step(dt)), k = it.size * (0.2 + 0.8 * it.small);
      it.arm.rotation.set(0, 0, up * (2.35 + sin(time * 11) * 0.28)); it.up.position.y = it.y + y * 0.32; it.up.scale.set(k * (1 - clamp(it.jump.x, -1, 1) * 0.05), k * (1 + clamp(it.jump.x, -1, 1) * 0.08), k);
      it.top.rotation.y = it.turn.step(dt) - off * 0.35; it.top.position.y = calm ? 0 : sin(time * 1.9 + it.a) * 0.05; // He breathes.
    }
  }
  close() { this.gone = true; }
}
