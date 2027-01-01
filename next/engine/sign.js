/* A name on an enamel board, low on two short feet, so that it hides nothing of what it names. It turns to him like a head, a little late and a little too far, so he can read it from every side; touched, it hops.
     const s = new Sign(stage, "Train", { of: 6, lit: 3 })     of, lit: a row of small lamps, how far he has come there
     glow: at night the board shines a little by itself
     s.group (its foot)   s.board (carries what hangs on it: the play button)   s.wide   s.face(angle)   s.size(1.2)   s.hop()   s.step(dt)
   play(stage)  the round button that says: here it goes on. */
import { Group, Mesh } from "./three.js";
import { Spring } from "./move.js";
import { C, like } from "./colors.js";
import { Part, ball, can, lathe, plate, rect, ring } from "./shape.js";
import { fit, ink } from "./print.js";

const UP = [90, 0, 0];
export class Sign {
  constructor(stage, text, { high = 0.62, playable = false, of = 0, lit = 0, post = 0.09, paint = C.navy, lean = -17, glow = 0 } = {}) {
    // The letters have the same size on every sign; the board is as wide as they need. Along its lower rim the lamps: what is lit he can already.
    const [left, right] = ink(text), rim = 0.075, low = of ? 0.215 : rim, room = high * 1.08, extra = playable ? high * 0.94 : 0, w = (this.wide = Math.max(1.55, (right - left) * high + high * 0.62 + rim * 2 + extra)), h = room + rim + low, y = post + h / 2, up = (low - rim) / 2, b = new Part();
    b.add(plate(rect(w, h, 0.25), 0.15, 0.055, { rim: 3 }), paint).add(plate(rect(w - rim * 2, room, 0.18), 0.05, 0.02, { back: false }), glow ? like(C.cream, { g: glow }) : C.cream, [0, up, 0.065]);
    if (playable) {
      const x = -w / 2 + extra * 0.72;
      b.add(can(0.27, 0.06, 0.02, 20), C.teal, [x, up, 0.11], UP);
      b.add(plate([[-0.075, -0.15], [0.15, 0], [-0.075, 0.15]], 0.04, 0.012, { back: false }), C.white, [x, up, 0.16]);
    }
    b.join(fit(text, w - extra - rim * 2 - high * 0.4, room - high * 0.1, { high, paint: C.navy, thick: 0.055, round: 0.014 }), [extra / 2, up, 0.088]);
    const step = Math.min(0.235, (w - 0.42) / Math.max(1, of)), at = -h / 2 + low / 2 + 0.004;
    for (let i = 0; i < of; i++) { const x = (i - (of - 1) / 2) * step; b.add(ring(0.077, 0.052, 0.05, 0.016, 16), C.brass, [x, at, 0.08], UP).add(ball(0.058, 12), i < lit ? C.warm : like(C.slate, "#8b96b4"), [x, at, 0.082]); }
    const p = new Part(); for (const s of [-1, 1]) p.add(can(0.075, y, 0.02, 18), C.post, [s * (w / 2 - 0.34), y / 2, -0.1]); p.join(b, [0, y, 0], [lean, 0, 0]);
    this.group = new Group(); this.board = new Group(); this.group.add(this.board);
    this.mesh = new Mesh(p.build([0, 0, 0], 0.7), stage.paint.solid); this.mesh.castShadow = this.mesh.receiveShadow = true; this.board.add(this.mesh);
    this.middle = y; this.yaw = new Spring(0, 1.1, 0.42); this.big = new Spring(1, 1.7, 0.5); this.up = new Spring(0, 2.2, 0.28); this.text = text; this.calm = stage.calm;
  }
  face(a, now) { if (now || this.calm) this.yaw.set(a); else this.yaw.to = a; }
  size(k) { this.big.to = k; }
  hop() { this.up.kick(7); this.yaw.kick(this.calm ? 0 : 5); }
  step(dt) {
    const b = this.board, k = this.big.step(dt), y = this.up.step(dt); b.rotation.y = this.yaw.step(dt);
    b.position.y = Math.abs(y) * 0.5; b.scale.set(k * (1 - y * 0.1), k * (1 + y * 0.16), k * (1 - y * 0.1)); this.group.visible = k > 0.02;
  }
}
/** The button: a fat orange disc with a cream rim and a cream arrow. It breathes; pressed, it gives way. */
export function play(stage) {
  const p = new Part().add(can(0.5, 0.2, 0.07, 40), C.navy, [0, 0, 0], UP).add(ring(0.47, 0.35, 0.16, 0.05, 40), C.cream, [0, 0, 0.07], UP).add(lathe([[0, 0.02], [0.37, 0.02], [0.36, 0.1, 0.05], [0, 0.15]], 36), C.orange, [0, 0, 0.06], UP).add(plate([[-0.12, -0.2, 0.05], [0.22, 0, 0.06], [-0.12, 0.2, 0.05]], 0.08, 0.025), C.white, [0, 0, 0.22]);
  const m = new Mesh(p.build([0, 0, 0], 0.7), stage.paint.solid), size = new Spring(0, 2, 0.36), press = new Spring(0, 3, 0.4); m.castShadow = true; let t = 0;
  return { mesh: m, show: (on) => (size.to = on ? 1 : 0), get on() { return size.to > 0; }, press: () => press.kick(-9), step(dt) { t += dt; const k = Math.max(0.001, size.step(dt)), b = stage.calm ? 0 : Math.max(0, Math.sin(t * 3.2)) ** 3 * 0.09; m.visible = k > 0.02; m.scale.setScalar(k * (1 + b)); m.position.z = 0.16 + press.step(dt) * 0.12; } };
}
