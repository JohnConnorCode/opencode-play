/* One control for driving: for a screen with one vehicle to steer, and only for that (everywhere else he moves exactly what he touches: touch.js). He puts a finger anywhere on the picture and drags, and the vehicle goes the way the finger goes. It need not be touched, and the finger need not cover it.
   There is no arrow, no stick and no button for it over the picture, and the page never scrolls, zooms or goes back meanwhile.

     const pull = Pull.on(canvas, { off, start, stop, tap });     the picture he drags on; the earlier pages and the new games ask for it in the same way
     const f = pull.step(dt);                                     once for each picture:
       f.held          his finger moves it now
       f.dx, f.dy      how far it goes in this picture, in points of the screen: smooth, and all of them together are exactly the way of his finger
       f.dir, f.go     for what drives on open ground: which way ([right, down], one long), and how much, 0 … 1. It goes on that way while the finger rests, and rolls out when it is gone.

     const lane = new Pull.Lane({ lanes: [-3, 0, 3], per: 90 });  a vehicle on a road: per is how many points of the screen are one unit of the road
     x = lane.step(dt, f)                                         where it is across the road: it follows his finger, never leaves the road, and leans to the nearest lane when the finger rests or is gone
       lane.k          the lane it is in or on its way to         lane.to(k)  go there by itself (a tap, a hint)

   What it makes of a child's hand:
   - The finger that moves is the one that counts. A second one, a thumb that holds the phone and a palm (wider than 110 points) do nothing, whichever came first.
   - A trembling finger moves nothing (3 points of slack), a slow one is made smooth, a quick one is followed at once (a "one euro" filter).
   - Lifting it, or the phone taking the touch away, ends the way where it is. Nothing jumps, nothing is thrown.
   - Less than 14 points of way, and gone again within a second, is a tap: a thumb that has held the phone and lifts is none. A tap always does the same as the drag that the hand shows: that is up to the game (tap).
   No import and no export, because the earlier pages load it as it is: everything hangs on the global Pull. Tested in tests/pull.cjs. */
globalThis.Pull = (() => {
  const SLACK = 3, TAP = 14, LONG = 1, MOVES = 8, PALM = 110, TRAIL = 26, { hypot, min, max, abs, PI } = Math, clamp = (x, a = 0, b = 1) => min(b, max(a, x));

  /** The way of his finger, without a page: down, to and up as the touches come, step(dt) once for each picture. */
  class Finger {
    constructor() { this.on = new Map(); this.id = null; this.x = this.y = this.sx = this.sy = this.v = 0; this.anchor = [0, 0]; this.dir = [0, -1]; this.go = 0; this.way = [0, 0]; }
    get held() { return this.id !== null; }
    down(id, x, y, wide = 0) { if (wide > PALM) return false; this.on.set(id, { x, y, from: [x, y], went: 0, t: 0 }); return true; }
    /** True from the moment on that this finger moves the thing. */
    to(id, x, y) {
      const f = this.on.get(id); if (!f) return false; f.x = x; f.y = y; f.went = max(f.went, hypot(x - f.from[0], y - f.from[1]));
      if (this.id === null && f.went >= MOVES) { this.id = id; [this.x, this.y] = f.from; [this.sx, this.sy] = f.from; this.anchor = [...f.from]; this.v = 0; this.way = [0, 0]; } // The first points count as well.
      if (this.id !== id) return false;
      const dx = x - this.x, dy = y - this.y, d = hypot(dx, dy); if (d > SLACK) { this.x += dx * (1 - SLACK / d); this.y += dy * (1 - SLACK / d); }
      return true;
    }
    /** What it was: "tap", "drag" or null (it never counted). lost: the phone took it away, which is never a tap. */
    up(id, lost) {
      const f = this.on.get(id); if (!f) return null; this.on.delete(id);
      if (this.id === id) { this.id = null; return "drag"; }
      return !lost && this.id === null && f.went < TAP && f.t < LONG ? "tap" : null;
    }
    clear() { this.on.clear(); this.id = null; this.x = this.sx; this.y = this.sy; this.go = 0; }
    step(dt) {
      const out = { held: this.held, dx: 0, dy: 0, dir: this.dir, go: 0 }; if (!(dt > 0)) return Object.assign(out, { go: this.go });
      for (const f of this.on.values()) f.t += dt; dt = min(dt, 0.1); const ex = this.x - this.sx, ey = this.y - this.sy, fast = hypot(ex, ey) / dt; this.v += (fast - this.v) * clamp(dt * 20);
      const k = 1 - Math.exp(-2 * PI * (3.2 + this.v * 0.012) * dt); out.dx = ex * k; out.dy = ey * k; if (hypot(ex, ey) < 0.05) { out.dx = ex; out.dy = ey; } this.sx += out.dx; this.sy += out.dy;
      if (this.held) { this.way[0] += out.dx; this.way[1] += out.dy; }
      // The way he pulls: from a point that trails behind the finger. So a turn is felt after a finger's width, wherever he began.
      const ax = this.sx - this.anchor[0], ay = this.sy - this.anchor[1], d = hypot(ax, ay); if (d > TRAIL) { this.anchor[0] += ax * (1 - TRAIL / d); this.anchor[1] += ay * (1 - TRAIL / d); }
      if (this.held && d > MOVES) this.dir = [ax / d, ay / d];
      const want = this.held && (d > MOVES || this.go > 0.2) ? 1 : 0; this.go += (want - this.go) * (1 - Math.exp(-dt * (want ? 9 : 2.6))); if (this.go < 0.01 && !want) this.go = 0;
      out.dir = this.dir; out.go = this.go; return out;
    }
  }

  /** Across a road with lanes. The vehicle rolls forward by itself; this is only where it is from side to side. */
  class Lane {
    constructor({ lanes, per = 90, x = 0 }) { Object.assign(this, { lanes, per, x, aim: x, v: 0, still: 9, bound: null }); }
    get k() { const x = this.bound === null ? this.aim : this.lanes[this.bound]; return this.lanes.reduce((best, l, i) => (abs(l - x) < abs(this.lanes[best] - x) ? i : best), 0); }
    to(k) { this.bound = k; }
    step(dt, f) {
      if (!(dt > 0)) return this.x; dt = min(dt, 0.1); const { lanes } = this, edge = 0.35 * abs((lanes[1] ?? lanes[0] + 1) - lanes[0]), low = min(...lanes) - edge, high = max(...lanes) + edge, moved = f?.dx || 0;
      if (abs(moved) > 0.05) { this.bound = null; this.aim = clamp(this.aim + moved / this.per, low, high); } this.still = f?.held && abs(moved) > 0.15 ? 0 : this.still + dt;
      if (this.bound !== null) this.aim += (lanes[this.bound] - this.aim) * (1 - Math.exp(-dt * 7));
      else if (this.still > (f?.held ? 0.3 : 0.45)) this.aim += (lanes[this.k] - this.aim) * (1 - Math.exp(-dt * 5)); // He rests: into the middle of the lane, softly. A finger that has just left gets a moment: short strokes add up.
      // Follows without overshooting (a spring that is exactly calm).
      const w = 13, e = this.x - this.aim, t = (this.v + w * e) * dt, q = Math.exp(-w * dt); this.v = (this.v - w * t) * q; this.x = this.aim + (e + t) * q; return this.x;
    }
  }

  /** The page keeps still under his hands: it does not scroll, zoom, select, bounce or go back. What is made to be scrolled (a long list, the grown-ups' page) still scrolls. */
  let quieted = false;
  function quiet(doc = globalThis.document) {
    if (quieted || !doc?.addEventListener) return; quieted = true;
    const rolls = (o) => { for (; o && o.nodeType === 1 && o !== doc.body && o !== doc.documentElement; o = o.parentElement) { if (/^(input|textarea|select)$/i.test(o.tagName)) return true; const s = getComputedStyle(o); if ((/(auto|scroll)/.test(s.overflowY) && o.scrollHeight > o.clientHeight + 2) || (/(auto|scroll)/.test(s.overflowX) && o.scrollWidth > o.clientWidth + 2)) return true; } return false; };
    doc.addEventListener("touchmove", (e) => { if (e.cancelable && (e.touches.length > 1 || !rolls(e.target))) e.preventDefault(); }, { passive: false });
    doc.addEventListener("touchstart", (e) => { const x = e.touches[0]?.clientX; if (e.cancelable && (x < 26 || x > innerWidth - 26) && !e.target.closest?.("a, button, input, label, summary, [role]") && !rolls(e.target)) e.preventDefault(); }, { passive: false }); // The edge of the screen: there Safari would leaf back.
    for (const t of ["gesturestart", "gesturechange", "dblclick", "selectstart", "dragstart"]) doc.addEventListener(t, (e) => { if (!/^(input|textarea)$/i.test(e.target?.tagName || "")) e.preventDefault(); }, { passive: false });
    const s = doc.documentElement?.style; if (s) { s.overscrollBehavior = "none"; s.webkitTouchCallout = "none"; s.webkitTapHighlightColor = "transparent"; }
  }

  /** On a page: el is what his finger lies on (the picture, or the whole document). */
  function on(el, { off, start, stop, tap } = {}) {
    quiet(); const f = new Finger(), drops = [], hear = (t, fn) => { el.addEventListener(t, fn); drops.push(() => el.removeEventListener(t, fn)); }, own = (e) => e.target?.closest?.("a, button, input, dialog"); let was = false;
    if (el.style) el.style.touchAction = "none";
    hear("pointerdown", (e) => { if (off?.() || own(e) || (e.pointerType === "mouse" && e.button)) return; if (f.down(e.pointerId, e.clientX, e.clientY, max(e.width || 0, e.height || 0))) try { el.setPointerCapture?.(e.pointerId); } catch (_) { /* Gone already. */ } });
    hear("pointermove", (e) => { if (off?.()) { if (was) { was = false; stop?.(); } return f.clear(); } if (f.to(e.pointerId, e.clientX, e.clientY) && !was) { was = true; start?.({ x: e.clientX, y: e.clientY }); } });
    const end = (lost) => (e) => { const what = f.up(e.pointerId, lost); if (what === "drag") { was = false; stop?.({ x: e.clientX, y: e.clientY }); } else if (what === "tap" && !off?.()) tap?.({ x: e.clientX, y: e.clientY }); };
    hear("pointerup", end(false)); hear("pointercancel", end(true)); hear("contextmenu", (e) => e.preventDefault());
    return { finger: f, get held() { return f.held; }, step: (dt) => f.step(dt), close() { drops.forEach((d) => d()); f.clear(); } };
  }
  return { on, quiet, Finger, Lane, SLACK, TAP, PALM };
})();
