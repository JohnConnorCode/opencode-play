/* The round gate closes over the whole picture and opens again somewhere else. While it is shut the next place is built, and nobody sees the picture stand still.
   It hangs right before the camera, so it stays while the places change. It looks like the gate: a cream edge, an orange ring with lamps, and around it the colour of the page.
   Should it take longer than a moment, the page shows the same gate with a turning cog in it (index.html, app.css), and it opens from there. The very first picture of all begins like that.
   await iris.shut(point)     iris.open(point)     point: where in the world its middle is; without one the middle of the screen */
import { BufferAttribute, BufferGeometry, Color, Mesh, Vector3 } from "./three.js";
import { clamp, ease, mix } from "./move.js";
import { unlit } from "./paint.js";

const BANDS = [[1, 1.05, "#fff0d4"], [1.05, 1.32, "#ff9b1f"], [1.32, 0, "#f6c98f"]], ROUND = 80, LAMPS = 14, FAR = 60, V = new Vector3();
export class Iris {
  constructor(stage) {
    this.stage = stage; this.run = null; this.gate = document.getElementById?.("gate"); this.since = -9999;
    const at = [], color = [], index = [], c = new Color(), dot = (x, y, far) => { at.push(x, y, far); c.toArray(color, color.length); return at.length / 3 - 1; };
    for (const [a, b, paint] of BANDS) { c.set(paint); for (let i = 0; i <= ROUND; i++) { const x = Math.cos((i / ROUND) * Math.PI * 2), y = Math.sin((i / ROUND) * Math.PI * 2); dot(x * a, y * a, 0); const k = b ? dot(x * b, y * b, 0) : dot(x, y, 1); if (i) index.push(k - 3, k - 2, k - 1, k - 1, k - 2, k); } }
    c.set("#ffe27a"); for (let l = 0; l < LAMPS; l++) { const a = (l / LAMPS) * Math.PI * 2, x = Math.cos(a) * 1.185, y = Math.sin(a) * 1.185, m = dot(x, y, 0); for (let i = 0; i <= 12; i++) { const k = dot(x + Math.cos((i / 12) * Math.PI * 2) * 0.062, y + Math.sin((i / 12) * Math.PI * 2) * 0.062, 0); if (i) index.push(m, k - 1, k); } }
    // The normals are only there because every other thing has them: without, it would need a program of its own.
    this.at = at; const g = new BufferGeometry(); g.setAttribute("position", new BufferAttribute(new Float32Array(at.length), 3)); for (const [n, a] of [["color", color], ["normal", at.length]]) g.setAttribute(n, new BufferAttribute(new Float32Array(a), 3)); g.setIndex(index);
    this.mesh = Object.assign(new Mesh(g, unlit({ transparent: true, depthTest: false, depthWrite: false })), { visible: false, frustumCulled: false, renderOrder: 1000 }); this.mesh.position.z = -1;
    stage.camera.add(this.mesh); if (this.gate) { this.mesh.visible = true; this.aim(); this.size(this.small()); }
  }
  size(r) { const p = this.mesh.geometry.attributes.position, a = this.at; for (let i = 0; i < a.length; i += 3) { const k = a[i + 2] ? FAR : r; p.array[i] = a[i] * k; p.array[i + 1] = a[i + 1] * k; } p.needsUpdate = true; }
  /** Its middle, and how big it is when it is just out of the picture. */
  aim(point) {
    const c = this.stage.camera, m = this.mesh.position; c.updateMatrixWorld(); if (point && (V.copy(point).applyMatrix4(c.matrixWorldInverse), V.z < -0.5)) m.set(V.x / -V.z, V.y / -V.z, -1); else { V.set(0, 0, 0.5).applyMatrix4(c.projectionMatrixInverse); m.set(V.x / -V.z, V.y / -V.z, -1); }
    let far = 0; for (const x of [-1, 1]) for (const y of [-1, 1]) { V.set(x, y, 0.5).applyMatrix4(c.projectionMatrixInverse); far = Math.max(far, Math.hypot(V.x / -V.z - m.x, V.y / -V.z - m.y)); } return far * 1.02;
  }
  go(point, seconds, show) { this.run?.done(false); const r = this.aim(point); this.mesh.visible = true; this.size(r * show(0, r)); return new Promise((done) => (this.run = { at: 0, seconds, r, show, done })); }
  // As big as the gate on the page: 60 of 100 parts of the shorter side.
  small() { const { wide, high, camera } = this.stage; return ((0.6 / 1.32) * Math.min(wide, high) * Math.tan((camera.fov * Math.PI) / 360)) / high; }
  shut(point) { this.since = performance.now(); if (this.gate) this.gate.className = "soon"; return this.go(point, 0.4, (t) => 1 - ease.inOut(t)); }
  /** Nothing happens when it is not shut. */
  async open(point) {
    if (!this.mesh.visible) return; const seen = this.gate && performance.now() - this.since > 1000, wide = (t) => ease.in(t) * 0.6 + ease.inOut(t) * 0.4; if (this.gate) this.gate.className = "gone";
    if (await (seen ? this.go(null, 0.8, (t, r) => mix(this.small() / r, 1, wide(clamp(t * 1.35 - 0.35)))) : this.go(point, 0.55, wide))) this.mesh.visible = false;
  }
  step(dt) { const r = this.run; if (!r) return; r.at = clamp(r.at + dt / r.seconds); this.size(r.r * r.show(r.at, r.r)); if (r.at >= 1) { this.run = null; r.done(true); } }
}
