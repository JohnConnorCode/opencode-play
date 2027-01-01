/* The board that hangs into the picture while he drives: one printed word, and beside it the star he works for. It hangs in front of the camera, so it is whole and equally big on every screen, wherever he goes: in the middle of the strip at the top, or at its left or right end, where it is clear of the gate.
     const board = new Board(app, bits, "gus");   await board.show("net")   board.sweep()   board.goal   board.where()   board.side = "right"   board.rect(side) on the screen   board.middle() board.half() for the finger   board.leave()   board.close() */
import { C, like } from "../engine/colors.js";
import { Group, Mesh, Vector3 } from "../engine/three.js";
import { Part, box, can, plate, rect, ring } from "../engine/shape.js";
import { Spring, ease } from "../engine/move.js";
import { Goal } from "../engine/goal.js";
import { fit, ink, wide } from "../engine/print.js";
import { sounds } from "../engine/words.js";
import { mark } from "./workshop-parts.js";

const FAR = 8, EM = 0.9, WOOD = { ...like(C.wood, "#cf9150"), r: 0.6 }, PALE = { ...like(C.cream, "#fff0d4"), r: 0.7 }, INK = { ...like(C.navy, "#22304e"), r: 0.5 }, STEEL = { ...like(C.steel, "#c3cad4"), r: 0.28, m: 0.95 };
export class Board {
  constructor(app, bits, who) {
    const { stage } = app, S = stage.paint.solid; Object.assign(this, { app, S, text: "", run: null });
    this.group = new Group(); this.hang = new Group(); this.hang.position.y = 3; this.group.add(this.hang); stage.camera.add(this.group);
    this.body = new Group(); this.body.position.y = -3; this.hang.add(this.body);
    const p = new Part("Sign").add(box(2.62, 1.16, 0.12, 0.05), WOOD).add(plate(rect(2.44, 0.98, 0.1), 0.04, 0.012, { back: false }), PALE, [0, 0, 0.07]); for (const s of [-1, 1]) p.add(can(0.025, 3, 0), INK, [s * 0.95, 2.03, 0]).add(ring(0.075, 0.045, 0.05, 0.012), STEEL, [s * 0.95, 0.57, 0], [90, 0, 0]);
    this.board = new Mesh(p.build(), S); this.board.userData.name = "Sign"; this.body.add(this.board); this.light = new Mesh(mark().build(), S); this.light.userData.deaf = true; this.light.position.set(0, 0, 0.1); this.light.visible = false; this.body.add(this.light);
    this.swing = new Spring(0, 0.8, 0.14); this.y = new Spring(3, 1.1, 0.7); this.y.to = 0; this.mx = new Spring(0, 4, 0.8); this.mw = new Spring(0, 5, 0.8); this.side = "mid"; this.x = new Spring(this.left("mid"), 1.6, 1);
    this.goal = new Goal(app, { up: this.group, at: [2.02, -0.02, 0], size: 0.92, bits, of: [who, "fetch"] });
    this.group.traverse((o) => { o.castShadow = o.receiveShadow = false; }); this.tick = (dt) => this.step(dt); stage.steps.add(this.tick); this.step(0);
  }
  /** How many points on the screen one unit is: the board is a little over one high, board and star together nearly four wide. */
  get unit() { const { wide: w, high: h } = this.app.stage; return Math.min((w - 112) / 3.95, h * (w > h ? 0.155 : 0.108), 128); }
  // Where the board's middle is, on the screen: beside the button at the top left, in the middle, or with the star at the right edge.
  left(side) { const w = this.app.stage.wide, u = this.unit, mid = Math.max(104, w / 2 - 1.95 * u) + 1.32 * u; return side === "left" ? 104 + 1.32 * u : side === "right" ? w - 8 - 2.6 * u : mid; }
  /** So much of the screen it covers there, star and ropes and all: [left, top, right, bottom]. */
  rect(side = this.side) { const u = this.unit, x = this.left(side); return [x - 1.33 * u, 0, x + 2.6 * u, 12 + 1.18 * u]; }
  /** For the finger: the middle of all of it (in the world), and half its size on the screen. */
  middle() { return this.group.localToWorld(new Vector3(0.635, 6 / this.unit - 0.01, 0)); }
  half() { const [l, t, r, b] = this.rect(); return [(r - l) / 2, (b - t) / 2]; }
  /** So much of the screen is taken at the top. */
  get high() { return this.unit * 1.16 + 16; }
  step(dt) {
    const { stage } = this.app, { wide: w, high: h, camera: c, room } = stage, u = this.unit, px = (2 * Math.tan((c.fov * Math.PI) / 360) * FAR) / h;
    this.x.to = this.left(this.side); const x = this.x.step(dt), down = (room.top - room.bottom) / 2; // The picture itself sits lower by half of what is taken at the top: the board must not go down with it.
    this.group.position.set((x - w / 2) * px, (h / 2 - 12 - 0.58 * u + down + this.y.step(dt) * u) * px, -FAR); this.group.scale.setScalar(u * px); this.hang.rotation.z = this.swing.step(dt) * 0.12;
    this.light.position.x = this.mx.step(dt); const k = this.mw.step(dt); this.light.scale.set(Math.max(0.01, k), 1.4, 1); this.light.visible = k > 0.03;
  }
  where() { return this.board.getWorldPosition(new Vector3()); }
  /** It turns over, and there is the new word. */
  async show(text) {
    const [l, r, low, top] = ink(text), em = Math.min(EM, (EM * 2.15) / wide(text, EM), 2.2 / (r - l), 0.84 / (top - low)); this.em = em; this.dx = (-(l + r) / 2) * em; this.text = text; this.run = {}; this.mw.to = 0; let on = false; this.app.sound.play("wood");
    await this.app.film.play(0.5, (t) => { if (t >= 0.5 && !on) { on = true; if (this.word) { this.word.geometry.dispose(); this.word.removeFromParent(); } this.word = new Mesh(fit(text, 2.2, 0.84, { high: em, paint: { ...like(C.ink, "#141b2c"), r: 0.6 } }).build([0, 0, 0], 0), this.S); this.word.userData.deaf = true; this.word.position.set(0, 0, 0.115); this.body.add(this.word); } this.body.rotation.x = (t < 0.5 ? t : t - 1) * Math.PI; }, ease.inOut);
    this.body.rotation.x = 0; this.swing.kick(1.2);
  }
  /** From the first letter to the last, with its sound where one is recorded: the word stays his to put together. */
  async sweep() {
    const run = (this.run = {}), { sound, film } = this.app; let x = -wide(this.text, this.em) / 2 + this.dx; // The word stands by its ink (fit), not by its advance.
    for (const s of sounds(this.text)) { const l = wide(s, this.em); if (s === " ") { x += l; this.mw.to = 0; await film.wait(0.3); if (this.run !== run) return; continue; } this.mx.to = x + l / 2; if (this.mw.x < 0.03) this.mx.set(this.mx.to); this.mw.to = l + 0.04; sound.letter(s); x += l; await film.wait(sound.has(s) ? 0.6 : 0.42); if (this.run !== run) return; }
    this.mw.to = 0;
  }
  leave() { this.gone = true; this.y.to = 3; this.goal.leave(); }
  close() { this.app.stage.steps.delete(this.tick); this.goal.close(); this.group.removeFromParent(); this.group.traverse((o) => o.geometry?.dispose()); }
}
