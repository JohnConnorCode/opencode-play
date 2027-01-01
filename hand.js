/* The hand that shows him what to touch: it glides there, taps, and stays until it is sent away. How it looks: run.css (#hand).
   Hand.on(where, wait): where is a button, or a function that says the place, [x, y]. Used by run.js and garage.js. */
(function () {
  "use strict";
  const SVG = '<svg viewBox="0 0 60 84"><path d="M19 8a8 8 0 0 1 16 0v26l12 3c6 2 9 6 8 12l-3 18c-1 8-6 13-14 13H26c-6 0-10-3-13-8L4 55c-3-6 4-11 9-6l6 6z" fill="#fff" stroke="#22304e" stroke-width="3.500" stroke-linejoin="round" /></svg>';
  let node = null, where = null, timer = 0, x = 0, y = 0, last = 0;
  function place() {
    if (typeof where === "function") return where();
    if (!where.isConnected) return void off();
    const r = where.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  }
  function off() { clearTimeout(timer); node?.remove(); node = where = null; }
  function follow(now) {
    const p = node && place();
    if (!node) return;
    const f = 1 - Math.exp((-7 * Math.min(60, now - last)) / 1000);
    last = now;
    if (p) { x += (p[0] - x) * f; y += (p[1] - y) * f; }
    node.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    if (p && node.firstChild) node.firstChild.style.rotate = p[1] > innerHeight - 96 ? "180deg" : ""; // So low there is no room below it: then it comes from above.
    requestAnimationFrame(follow);
  }
  function on(to, wait = 0) {
    clearTimeout(timer);
    timer = setTimeout(() => {
      where = to;
      if (node) return;
      node = document.createElement("div");
      node.id = "hand";
      node.setAttribute("aria-hidden", "true");
      node.innerHTML = SVG;
      if (bare) { node.style.cssText = "position:fixed;left:0;top:0;width:0;height:0;z-index:40;pointer-events:none"; node.firstChild.style.cssText = "position:absolute;left:-38px;top:-9px;width:84px;transform-origin:45% 8%;filter:drop-shadow(0 7px 5px #0006)"; } // A page without run.css.
      node.style.opacity = 1; // lesson.css hides the lessons' own #hand until its turn: in the races and the garage nobody ever saw this one.
      (to.closest?.("dialog") || document.body).append(node); // Over an open window it has to be inside it.
      [x, y, last] = [innerWidth * 0.6, innerHeight + 90, performance.now()]; // It comes from below, as his own hand does.
      follow(last);
    }, wait);
  }
  // How long the finger that has just lifted lay on the glass. So long, and it was a hand that rested: no tap (run.js, garage.js).
  const RESTS = 1000, downs = new Map();
  let lay = 0, bare = false;
  addEventListener("pointerdown", (e) => downs.set(e.pointerId, e.timeStamp), true);
  for (const t of ["pointerup", "pointercancel"]) addEventListener(t, (e) => { lay = e.timeStamp - (downs.get(e.pointerId) ?? e.timeStamp); downs.delete(e.pointerId); }, true);
  // A page where nothing is asked (Body, Earth, Planets): once, after five quiet seconds, the hand shows one thing to do. find(): what to tap, or null while there is nothing right to show.
  function once(find, wait = 5000) {
    let timer = 0, shown = false;
    bare = true;
    const later = () => { clearTimeout(timer); if (!shown) timer = setTimeout(go, wait); };
    function go() {
      const to = !document.hidden && find();
      if (!to) return later();
      shown = true;
      on(to);
    }
    addEventListener("pointerdown", () => { off(); later(); }, true);
    addEventListener("keydown", () => { off(); later(); }, true);
    later();
  }
  // What is really there to see and to touch: of these the first that is on the screen.
  const seen = (list) => [...document.querySelectorAll(list)].find((n) => { const r = n.getBoundingClientRect(), s = getComputedStyle(n); return r.width > 0 && r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && s.visibility !== "hidden" && s.opacity !== "0"; }) || null;
  window.Hand = { on, off, once, seen, RESTS, get lay() { return lay; }, at: () => (node ? place() : null), get node() { return node; } };
})();
/* His fingers on a picture that turns and zooms (Stories, Body, Earth, Planets). The finger that moves is the one that counts: a thumb or a palm that only lies there does nothing
   and blocks nothing. Two fingers zoom only when both move, each more than 12 points. Tested in tests/older-fingers.cjs.
   f.down(id, x, y, time, wide); f.move(id, x, y) -> null, { dx, dy } or { pinch: true, zoom, dx, dy }; f.up(id, time, lost) -> { tap, went }; f.ids(): the fingers that count. */
(function () {
  "use strict";
  const SLOP = 12, PALM = 110, { hypot, max } = Math;
  function Fingers() {
    const all = new Map();
    let one = null, pair = null, pinched = false;
    const api = {
      down(id, x, y, t = 0, wide = 0) {
        if (wide > PALM) return false;
        if (!all.size) pinched = false;
        all.set(id, { x, y, fx: x, fy: y, t, went: 0 });
        if (!all.has(one)) one = id;
        return true;
      },
      move(id, x, y) {
        const f = all.get(id);
        if (!f) return null;
        let dx = x - f.x, dy = y - f.y;
        const apart = () => { const [a, b] = pair.map((k) => all.get(k)); return [max(24, hypot(a.x - b.x, a.y - b.y)), (a.x + b.x) / 2, (a.y + b.y) / 2]; };
        const was = pair?.includes(id) ? apart() : null;
        Object.assign(f, { x, y, went: max(f.went, hypot(x - f.fx, y - f.fy)) });
        if (pair) { if (!was) return null; const now = apart(); return { pinch: true, zoom: now[0] / was[0], dx: now[1] - was[1], dy: now[2] - was[2] }; }
        const movers = [...all].filter(([, o]) => o.went > SLOP).map(([k]) => k);
        if (movers.length > 1) { pair = movers.slice(0, 2); one = null; pinched = true; return { pinch: true, zoom: 1, dx: 0, dy: 0 }; }
        if (id !== one) {
          if (f.went <= SLOP || all.get(one)?.went > SLOP) return null;
          one = id; dx = x - f.fx; dy = y - f.fy; // It takes over, and its first points count as well.
        }
        return { dx, dy };
      },
      up(id, t = 0, lost = false) {
        const f = all.get(id);
        if (!f) return { tap: false, went: 0 };
        all.delete(id);
        if (pair?.includes(id)) { one = pair.find((k) => k !== id); pair = null; }
        else if (one === id) one = null;
        return { tap: !lost && !pinched && f.went <= SLOP && t - f.t <= 1000, went: f.went };
      },
      ids: () => pair || (one === null ? [] : [one]),
      get moving() { return !!pair || all.get(one)?.went > SLOP; },
      get size() { return all.size; },
      clear() { all.clear(); one = pair = null; },
    };
    return api;
  }
  // For three.js' OrbitControls, which reads e.touches by itself: it is given only the fingers that count, and a fresh start when another one takes over.
  Fingers.calm = (el) => {
    const f = Fingers();
    let key = "";
    const hear = (e) => {
      if (e.calmed || !el.contains(e.target)) return;
      for (const t of e.changedTouches) {
        if (e.type === "touchstart") f.down(t.identifier, t.clientX, t.clientY, e.timeStamp, 2 * max(t.radiusX || 0, t.radiusY || 0));
        else if (e.type === "touchmove") f.move(t.identifier, t.clientX, t.clientY);
      }
      const counted = f.ids();
      if (e.type === "touchend" || e.type === "touchcancel") {
        const ended = [...e.changedTouches].map((t) => t.identifier), mine = ended.some((id) => counted.includes(id));
        ended.forEach((id) => f.up(id, e.timeStamp));
        key = f.ids().join();
        if (!mine) e.stopImmediatePropagation(); // A resting thumb that lifts ends nothing.
        return;
      }
      const list = [...e.touches].filter((t) => counted.includes(t.identifier)), now = counted.join();
      Object.defineProperty(e, "touches", { configurable: true, value: list });
      if (!list.length) { e.preventDefault(); return e.stopImmediatePropagation(); }
      if (e.type === "touchmove" && now !== key) {
        const start = new Event("touchstart", { bubbles: true, cancelable: true });
        Object.defineProperties(start, { touches: { value: list }, calmed: { value: true } });
        e.target.dispatchEvent(start);
      }
      key = now;
    };
    for (const t of ["touchstart", "touchmove", "touchend", "touchcancel"]) document.addEventListener(t, hear, { capture: true, passive: false });
    return f;
  };
  window.Fingers = Fingers;
})();
/* The real sounds of the new app (next/sounds/) for the races and the garage: one-off noises and an engine that follows the speed.
   Through the page's own sound desk when it is handed out (Learn.desk), quietly under the voice; silent when sound is off or the page is hidden. */
(function () {
  "use strict";
  const buffers = new Map();
  let ctx = null, out = null, motor = null;
  function open() {
    const A = window.AudioContext || window.webkitAudioContext, desk = window.Learn?.desk?.();
    if (ctx || (!desk && !A)) return ctx;
    ctx = desk?.ctx || new A();
    out = ctx.createGain();
    out.gain.value = 0.55;
    out.connect(desk?.fx || ctx.destination);
    return ctx;
  }
  const on = () => window.Learn?.settings?.sound !== false && !document.hidden;
  const load = (name) => {
    if (!buffers.has(name)) buffers.set(name, fetch(`next/sounds/${name}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(name)))).then((b) => ctx.decodeAudioData(b)).catch(() => (buffers.delete(name), null)));
    return buffers.get(name);
  };
  function source(buffer, vol) {
    const node = ctx.createBufferSource(), gain = ctx.createGain();
    node.buffer = buffer;
    gain.gain.value = vol;
    node.connect(gain).connect(out);
    return { node, gain };
  }
  function play(name, vol = 0.6, rate = 1) {
    if (!on() || !open() || ctx.state !== "running") return;
    load(name).then((b) => { if (!b || !on()) return; const { node } = source(b, vol); node.playbackRate.value = rate; node.start(); });
  }
  // speed: how fast he drives, or null: no engine.
  function engine(speed) {
    const want = speed === null || !on() || !open() || ctx.state !== "running" ? 0 : 0.07 + Math.min(1, speed / 17) * 0.17;
    if (!motor) {
      if (!want) return;
      motor = {};
      load("engine").then((b) => { if (!b) return void (motor = null); Object.assign(motor, source(b, 0)); motor.node.loop = true; motor.node.start(); });
      return;
    }
    if (!motor.node || (Math.abs(want - motor.want) < 0.004 && want)) return;
    motor.want = want;
    motor.gain.gain.setTargetAtTime(want, ctx.currentTime, 0.12);
    if (speed !== null) motor.node.playbackRate.setTargetAtTime(0.7 + Math.min(1.4, speed / 17) * 0.85, ctx.currentTime, 0.1);
  }
  for (const e of ["pointerdown", "keydown"]) addEventListener(e, () => window.BigStage && open() && ctx.state !== "running" && ctx.resume().catch(() => {}), { capture: true, passive: true });
  document.addEventListener?.("visibilitychange", () => document.hidden && motor?.gain && ((motor.want = 0), (motor.gain.gain.value = 0)));
  window.Noise = { play, engine };
})();
