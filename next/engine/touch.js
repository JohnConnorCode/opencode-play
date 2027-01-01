/* He moves exactly what he touches. A thing is as big for his finger as it is in the picture, with 10 points around it, and it never covers its neighbour: what lies under the finger wins, and only where nothing does the nearest edge. The hole of an o belongs to the o.
   A hand that rests on the glass does nothing, whichever came first: the finger that moves is the one that counts, a new one takes over from one that only lies there, and a very wide touch is a palm. What he is moving stays his, whatever else touches the glass.
   Two fingers do something only where the game has something for them (spread), and only when both move.
   things: { at: () => Vector3 (world), its size: reach: points on the screen, or box: [half as wide, half as high]; shape: () => the object itself, then only what is drawn counts; small: a little button he would miss, it counts from 36 points around (never over a neighbour); whole: all of its box is it, where nothing else is; first: it stands in front of others, says: its name, spoken when he taps it, down(p), move(p), up(p), tap(p) }. p: { x, y, dx, dy, from: [x, y], ground(y), across(point) }
   Only a pull at the empty background moves the camera (stage.sway): it glides, and finds its way back. A thing that cannot be pulled stays where it is, and so does the room. A place that turns as a whole, such as his round world, hangs its own turning into touch.turns: then every pull turns it. Where nothing is, the scenery itself answers a tap (answer.js).
   For driving, and only there, his finger may lie anywhere: engine/pull.js. */
import { Plane, Raycaster, Vector2, Vector3 } from "./three.js";

const MARGIN = 10, SMALL = 36, HOLE = 28 /* No wider than his finger: nobody means what shows through it. */, ROUND = Array.from({ length: 8 }, (_, i) => [Math.cos(i * Math.PI / 4) * MARGIN, Math.sin(i * Math.PI / 4) * MARGIN]);
const RAY = new Raycaster(), AT = new Vector2(), WENT = 9 /* So many points, and he pulls. */, LIES = 3 /* Seconds, and nobody waits for this finger any more. */, far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export class Touch {
  constructor(stage) {
    this.stage = stage;
    this.things = new Set();
    this.rest = null; // What happens where nothing is: turn the robot, drive there.
    this.turns = null; // What his finger turns when it pulls at nothing that can be pulled; without it the view (stage.sway).
    this.spread = null; // Two fingers that both move: { move(k, x, y), end() }; k: how many times as far apart as at first, x, y: the point between them.
    this.one = null; // The finger that counts.
    this.on = new Map(); // Every finger on the glass: { from, at }.
    this.pair = null; // Two of them, while they spread or pinch.
    this.last = 0; // When he last touched anything, on the stage's clock.
    this.spots = []; // His last few touches: when and where.
    const c = stage.canvas, ray = new Raycaster(), n = new Vector2(), floor = new Plane(), out = new Vector3();
    const cast = (x, y) => { ray.setFromCamera(n.set((x / stage.wide) * 2 - 1, 1 - (y / stage.high) * 2), stage.camera); return ray.ray; };
    const point = (e) => ({
      x: e.clientX, y: e.clientY,
      /** Where the finger points on level ground, or null above the horizon. */
      ground: (y = 0) => { const line = cast(e.clientX, e.clientY); let q = null, by = 0; for (let k = 0; k < 5; k++) { q = line.intersectPlane(floor.set(new Vector3(0, 1, 0), by - y), out); if (!q) return null; const d = stage.drop(q); if (Math.abs(d - by) < 0.02) break; by = d; } return q.clone().setY(y); }, // Round land: where it is drawn, not where it counts.
      /** Where the finger points on any plane: through q, facing n. */
      on: (q, n) => cast(e.clientX, e.clientY).intersectPlane(floor.setFromNormalAndCoplanarPoint(n, q), out)?.clone() || null,
      /** The place under the finger as deep in the picture as this point: for holding and carrying. */
      across: (p) => { const d = stage.camera.getWorldDirection(new Vector3()); return cast(e.clientX, e.clientY).intersectPlane(floor.setFromNormalAndCoplanarPoint(d, p), out)?.clone() || p.clone(); },
    });
    c.style.touchAction = "none";
    const here = () => { for (const f of this.on.values()) f.from = f.at; }; // From now on it counts how far each of them goes.
    // This finger counts no more: what it holds is let go of, as when the phone takes a touch away.
    const lose = () => { const h = this.one; here(); if (!h) return; this.one = null; h.turns?.free(); if (!h.stop) h.thing.up?.(Object.assign(point({ clientX: h.last[0], clientY: h.last[1] }), { dx: 0, dy: 0, from: h.from }), false); };
    const begin = (at, id) => {
      this.last = stage.time; this.spots = [...this.spots.slice(-7), [stage.time, ...at]];
      const p = point({ clientX: at[0], clientY: at[1] }), found = this.find(...at), thing = found || this.rest || {};
      try { c.setPointerCapture(id); } catch (_) {}
      const h = (this.one = { thing, found: !!found, id, from: at, last: at, mark: at, since: stage.time, went: 0, turns: this.turns || (found ? null : stage.sway) });
      h.stop = !!h.turns?.fast; h.turns?.grab(); if (h.stop) return; // It was rolling fast: this touch only holds it.
      thing.down?.(Object.assign(p, { dx: 0, dy: 0, from: at }));
    };
    c.addEventListener("pointerdown", (e) => {
      if ((e.pointerType === "touch" && Math.max(e.width, e.height) > 110) || (e.button && e.pointerType === "mouse")) return;
      const at = [e.clientX, e.clientY]; if (e.isPrimary) this.on.clear(); here(); this.on.set(e.pointerId, { from: at, at });
      if (this.pair || (this.one && !this.rests(0.3))) return;
      lose(); begin(at, e.pointerId);
    });
    const go = (e, end) => {
      const f = this.on.get(e.pointerId); if (!f) return; f.at = [e.clientX, e.clientY]; if (end) this.on.delete(e.pointerId);
      if (this.spread && !this.pair && this.on.size === 2) { const [a, b] = this.on.values(); if (far(a.from, a.at) > 12 && far(b.from, b.at) > 12) { this.pair = [a, b, Math.max(30, far(a.from, b.from))]; lose(); } }
      if (this.pair) { const [a, b, d] = this.pair; if (this.on.size === 2) return void this.spread?.move(Math.max(30, far(a.at, b.at)) / d, (a.at[0] + b.at[0]) / 2, (a.at[1] + b.at[1]) / 2); this.pair = null; here(); return void this.spread?.end(); }
      if (!end && this.one?.id !== e.pointerId && (!this.one || this.rests()) && far(f.from, f.at) >= WENT) { const at = f.from; lose(); begin(at, e.pointerId); }
      const h = this.one;
      if (!h || h.id !== e.pointerId) return;
      if (end || far(f.at, h.mark) >= WENT) { h.mark = f.at; h.since = this.last = stage.time; } // A finger that only trembles does nothing.
      const p = Object.assign(point(e), { dx: e.clientX - h.last[0], dy: e.clientY - h.last[1], from: h.from });
      h.went = Math.max(h.went, Math.hypot(e.clientX - h.from[0], e.clientY - h.from[1]));
      h.last = [e.clientX, e.clientY];
      if (h.turns && (!h.thing.move || h.stop)) { if (h.view) h.turns.drag(p.dx, p.dy, stage); else h.view = h.went >= WENT; } // The view follows once he has pulled a little, so that a tap stays a tap.
      if (!end) return h.stop ? undefined : h.thing.move?.(p);
      this.one = null; here(); h.turns?.free(); if (h.stop) return;
      if (h.went > 40) this.spots = []; // Pulled there: that is meant. Only taps can be wild, and what he tapped before is over.
      if (h.went < 14 && end === "up") { const took = h.thing.tap?.(p); if (h.thing.says) this.app?.sound.say(h.thing.says); if (took !== true && !h.thing.at) this.app?.answer?.tap(p); } // rest.tap says true when it was meant for something.
      h.thing.up?.(p, end === "up");
    };
    c.addEventListener("pointermove", (e) => go(e));
    c.addEventListener("pointerup", (e) => go(e, "up"));
    c.addEventListener("pointercancel", (e) => go(e, "lost"));
    c.addEventListener("contextmenu", (e) => e.preventDefault());
  }
  /** He taps here and there without looking: three places within two and a half seconds, up to his last touch. */
  get wild() { const end = this.spots.at(-1)?.[0], far = []; for (const a of this.spots) if (end - a[0] < 2.5 && far.every((b) => Math.hypot(a[1] - b[1], a[2] - b[2]) > 60)) far.push(a); return far.length > 2; }
  /** The finger that counts, or null: also when one has only lain there for a while. Whatever waits for his hand to be gone (help, him turning back) waits no longer. */
  get held() { return this.one && !this.rests(LIES) ? this.one : null; }
  /** The finger that counts only lies there, for so many seconds at least: a thumb that holds the phone. What he has pulled somewhere is his as long as he likes. */
  rests(long = 0) { const h = this.one, t = h ? this.stage.time - h.since : 0; return !!h && (h.went < WENT ? t >= long : !h.found && t > Math.max(1, long)); }
  add(thing) { this.things.add(thing); return () => this.drop(thing); }
  drop(thing) { this.things.delete(thing); if (this.one?.thing === thing) { this.on.delete(this.one.id); this.one.turns?.free(); this.one = null; } }
  clear() { this.things.clear(); this.on.clear(); this.rest = this.spread = this.pair = null; this.one?.turns?.free(); this.one = null; this.turns = null; } // A finger that still lies there belongs to what was before.
  /** How far from the eye this point of the screen meets what is drawn of an object, or null. */
  meets(o, x, y) { const s = this.stage, drawn = (m) => { for (; m; m = m.parent) if (!m.visible) return false; return true; }; RAY.setFromCamera(AT.set((x / s.wide) * 2 - 1, 1 - (y / s.high) * 2), s.camera); return RAY.intersectObject(o, true).find((h) => drawn(h.object))?.distance ?? null; }
  /** Drawn on both sides of his finger, at most so far away: he is in the middle of an o, or of a loop such as a belt, and means it. How far from the eye it is, or null. */
  rings(o, x, y, most = 56) { for (const [a, c] of [[1, 0], [0, 1]]) for (const d of [16, 28, 40, 56]) { if (d > most) break; const p = this.meets(o, x + a * d, y + c * d), q = p === null ? p : this.meets(o, x - a * d, y - c * d); if (q !== null) return Math.max(p, q); } return null; }
  find(x, y) {
    // on: what is really drawn under his finger. by: a round or square place he is in. edge: neither, but this one's edge is nearest.
    let on = null, deep = Infinity, by = null, near = Infinity, far = 0, edge = null, least = Infinity;
    for (const t of this.things) {
      if (t.off?.()) continue;
      const p = t.at(); if (!p) continue;
      const eye = p.distanceTo(this.stage.camera.position), s = this.stage.spot(p); if (s[2] > 1) continue;
      const b = t.box?.(), r = t.reach?.() ?? 0, dx = Math.abs(s[0] - x), dy = Math.abs(s[1] - y), size = b ? Math.min(...b) : r, slack = Math.max(MARGIN, t.small || !size ? SMALL - size : 0), out = b ? Math.max(dx - b[0], dy - b[1]) : Math.hypot(dx, dy) - r;
      if (out > slack) continue;
      const o = t.shape?.(); if (o) { const d = this.meets(o, x, y) ?? (out <= 0 ? this.rings(o, x, y, HOLE) : null); if (d !== null) { const k = d - (t.first ? 1e3 : 0); if (k < deep) { deep = k; on = t; } continue; } if (!t.small && !(t.whole && out <= 0) && !ROUND.some(([a, c]) => this.meets(o, x + a, y + c) !== null) && !(out <= 0 && this.rings(o, x, y) !== null)) continue; }
      else if (out <= 0) { const k = (b ? Math.max(dx / b[0], dy / b[1]) : Math.hypot(dx, dy) / r) - (t.first ? 9 : 0); if (k < near) { near = k; by = t; far = eye; } continue; }
      if (out / slack < least) { least = out / slack; edge = t; }
    }
    return on && by ? (by.first || (!on.first && far + 0.2 < deep) ? by : on) : on || by || edge;
  }
}
