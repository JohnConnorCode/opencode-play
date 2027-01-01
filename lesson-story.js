/* The live picture behind a page of the first book (book.js): someone sat in or at something. Every pair can be put together.
   Drawn without a browser by scripts/preview-pup.cjs. */
(function (root) {
  "use strict";
  const S = root.LessonScene || require("./lesson-dino.js"), { T, mesh, soft } = S;
  const add = (to, m, x = 0, y = 0, z = 0) => (m.position.set(x, y, z), to.add(m), m);
  // Where he sits: how high the floor is, how big he is there, and what a tap leaves free beside it.
  const SPOT = { pan: { x: 0.12, y: 0.12, z: 0 }, tin: { x: 0, y: 0.34, z: 0 }, tap: { x: 0.72, y: 0, z: 0.1 }, mat: { x: 0, y: 0.05, z: 0 }, cap: { x: 0, y: 0, z: 0 }, pit: { x: 0, y: -0.34, z: 0 } };
  // The three of the next lines: what they do at each place, how far they are turned, and where a cap fits on the head.
  const DOES = { mat: "nap", cap: "stand", pit: "sit" }, TURN = { tock: -0.35, tim: -0.62, dot: -0.55 }, CAP = { tock: [0, 0.57, 0, 1.12], tim: [0, 1.2, 0.02, 1.05], dot: [0, 0.4, -0.05, 0.76] };
  // Everyone and everything there is.
  function cast() {
    const g = new T.Group(), places = {}, who = {}, steel = (m) => ((m.material.metalness = 0.35), m);
    const pan = add(g, new T.Group()), p = add(pan, S.thing("pan"), 0, 0.27, 0);
    p.scale.set(2.5, 2.7, 2.5);
    p.rotation.set(0, -0.55, 0);
    p.position.x = -0.22;
    const tin = add(g, new T.Group()), turned = (l, c, r) => mesh(new T.LatheGeometry(l.map(([x, y]) => new T.Vector2(x, y)), 56), c, r);
    add(tin, steel(turned([[0, 0], [0.78, 0], [0.8, 0.03], [0.8, 0.86], [0.83, 0.9], [0.79, 0.92], [0.75, 0.88], [0.75, 0.06], [0, 0.06]], "#c9d4da", 0.28)));
    add(tin, mesh(new T.CylinderGeometry(0.808, 0.808, 0.56, 56, 1, true), "#3a9d6a", 0.55), 0, 0.44, 0);
    const tap = add(g, new T.Group(), -0.72, 0, -0.2), t = add(tap, S.thing("tap"), 0, 1.08, 0), drop = t.userData.drop;
    t.scale.setScalar(2.35);
    t.rotation.set(0, 0.2, 0);
    const pool = add(tap, mesh(new T.CylinderGeometry(0.34, 0.36, 0.03, 40), "#8fd0ee", 0.1), 0.83, 0.02, -0.16);
    Object.assign(places, { pan, tin, tap });
    const pip = S.pup(), ant = S.thing("ant"), pin = S.thing("pin");
    who.pip = add(g, new T.Group());
    who.pip.add(pip.group);
    who.ant = add(g, new T.Group());
    add(who.ant, ant, 0, 0.62, 0);
    ant.rotation.set(-0.12, 0, 0);
    who.pin = add(g, new T.Group());
    add(who.pin, pin, 0.12, 0.98, 0).scale.setScalar(1.75);
    pin.rotation.set(0.12, 0, -0.42);
    // Small life of its own: the ant looks about, the tap drips.
    const live = (clock, calm) => {
      ant.position.y = ant.scale.x * 0.36 + (ant.userData.up || 0) + Math.sin(clock * 3) * 0.02;
      ant.rotation.y = 0.18 + Math.sin(clock * 1.4) * (calm ? 0.05 : 0.16);
      const f = (clock * 0.8) % 1;
      drop.position.y = -0.09 - f * f * 0.33;
      drop.scale.setScalar(soft(0, 0.2, f));
      pool.scale.x = pool.scale.z = 1 + (calm ? 0 : Math.max(0, 0.12 - f) * 0.8);
    };
    const fits = (where) => { ant.scale.setScalar({ pan: 1.3, tin: 1.25 }[where] || 1.75); ant.userData.up = where === "tin" ? 0.28 : 0; }; // The ant is as big as the place allows.
    return { g, places, who, pip, live, fits };
  }
  function next({ g, places, who }) {
    if (!S.robot || !S.truck) (require("./lesson-robot.js"), require("./lesson-truck.js"));
    const heroes = { tock: S.robot("#57b39a"), tim: S.truck(), dot: S.dino() }, caps = {}, mat = (places.mat = add(g, new T.Group())), pit = (places.pit = add(g, new T.Group()));
    for (let i = 0; i < 7; i++) add(mat, mesh(new T.BoxGeometry(0.34, 0.06, 2.0), i % 2 ? "#fff0d6" : "#d9432f", 0.95), (i - 3) * 0.34, 0.03, 0);
    for (const s of [1, -1]) for (let i = 0; i < 16; i++) add(mat, mesh(new T.BoxGeometry(0.06, 0.03, 0.12), "#ffc93c", 0.95), (i - 7.5) * 0.153, 0.03, 1.05 * s);
    const rim = add(pit, mesh(new T.TorusGeometry(1.12, 0.15, 16, 60), "#8a5a34", 0.95), 0, 0.03, 0);
    rim.rotation.x = Math.PI / 2;
    add(pit, mesh(new T.CircleGeometry(1.12, 48), "#4a2f1c", 1), 0, 0.02, 0).rotation.x = -Math.PI / 2;
    for (const [x, z, r] of [[1.2, 0.35, 0.13], [-1.15, 0.45, 0.16], [-0.85, -0.9, 0.12], [0.5, 1.12, 0.1]]) add(pit, mesh(new T.SphereGeometry(r, 16, 12), "#8a5a34", 0.95), x, 0.06, z);
    places.cap = new T.Group();
    for (const k in heroes) {
      add((who[k] = add(g, new T.Group())), heroes[k].group);
      const [x, y, z, size] = CAP[k];
      caps[k] = add(heroes[k].head, new T.Group(), x, y, z);
      add(caps[k], S.thing("cap"), 0, 0.12, 0).rotation.set(0, 0, 0);
      caps[k].scale.setScalar(size);
      caps[k].userData.y = y;
    }
    return { heroes, caps };
  }
  // more: also Tock, Tim and Dot.
  function story(more) {
    const all = cast(), { g, places, who, pip, live, fits } = all, { heroes, caps } = more ? next(all) : { heroes: {}, caps: {} };
    const me = { group: g, pip, who: "", where: "", t: 9, clock: 0, onland: null };
    // Someone, somewhere. fresh: he still has to come down to it.
    me.set = (name, where, fresh) => {
      Object.assign(me, { who: name, where, t: fresh ? 0 : 9, down: !fresh });
      for (const k in places) places[k].visible = k === where;
      for (const k in who) who[k].visible = k === name;
      fits(where);
      pip.snap("sit");
      for (const k in heroes) { heroes[k].snap((name === k && (k !== "tim" || where === "mat") && DOES[where]) || "stand"); caps[k].visible = where === "cap"; }
      g.rotation.y = 0;
    };
    me.step = (dt, calm) => {
      me.t += dt;
      me.clock += dt;
      const hero = heroes[me.who], capped = me.where === "cap", at = SPOT[me.where] || (hero ? SPOT.cap : SPOT.tin), h = who[me.who];
      if (!h) return;
      h.visible = capped || me.t >= 0; // Before that he is still on his way.
      const fall = calm ? 0 : 1 - Math.min(1, Math.max(0, me.t) / 0.5), land = me.t - 0.5, squash = !calm && land > 0 && land < 0.7 ? Math.sin(land * 18) * Math.exp(-land * 6) * 0.16 : 0;
      if (!me.down && me.t >= 0.5) { me.down = true; if (me.where !== "mat") (hero || pip).joy = 2; me.onland?.(); }
      const high = (1 - (1 - fall) ** 2) * 3.4;
      h.position.set(at.x, at.y + (capped ? 0 : high), at.z);
      if (capped) caps[me.who].position.y = caps[me.who].userData.y + high; // He stands there, and the cap comes down.
      h.scale.set(1 + squash * 0.6, 1 - squash, 1 + squash * 0.6);
      h.rotation.y = hero ? TURN[me.who] : me.where === "tap" ? -0.5 : -0.16;
      if (me.where) places[me.where].rotation.z = me.where === "tap" ? 0 : squash * 0.12;
      if (me.who === "pip") pip.step(dt, calm);
      if (hero) { hero.step(dt, calm); for (const k in hero.places) hero.places[k].visible = false; } // The truck brings no garage and no pit of its own.
      live(me.clock, calm);
    };
    return me;
  }
  // The same ones to play with (book.html?do): three in front, two places behind. He carries one to a place.
  const HOME = { pip: -1.3, ant: 0, pin: 1.25 }, SLOT = 1.12, SMALL = 0.72;
  function yard() {
    const { g, places, who, pip, live, fits } = cast(), at = {};
    for (const k in who) at[k] = { x: HOME[k], y: 0, z: 1.95, size: 0.56, t: 9 };
    for (const k in places) { const h = add(g, new T.Group()); h.add(places[k]); h.scale.setScalar(SMALL); places[k] = h; } // A tap stands beside its own middle.
    const me = { group: g, pip, clock: 0, slots: [], held: null, inside: null, only: null, onland: null, at };
    me.home = (k) => Object.assign(at[k], { x: HOME[k], y: 0, z: 1.95, size: 0.56 });
    me.set = (two) => {
      me.slots = two;
      me.held = me.inside = me.only = null;
      for (const k in places) { places[k].visible = two.includes(k); places[k].position.set(two[0] === k ? -SLOT : SLOT, 0, -1); }
      fits("");
      pip.do("stand");
      for (const k in who) me.home(k);
    };
    const spot = (k) => places[k].position;
    me.spot = spot;
    me.carry = (k, x, y) => { me.held = k; Object.assign(at[k], { x, y: Math.max(0, y - 0.5), z: 1.3, size: 0.64 }); };
    me.land = (k, where) => {
      const s = SPOT[where], p = spot(where);
      me.held = null;
      me.inside = where;
      fits(k === "ant" ? where : "");
      if (k === "pip") pip.do("sit");
      Object.assign(at[k], { x: p.x + s.x * SMALL, y: s.y * SMALL, z: p.z + s.z * SMALL, size: SMALL, t: 0 });
    };
    me.step = (dt, calm) => {
      me.clock += dt;
      for (const k in who) {
        const h = who[k], a = at[k], quick = Math.min(1, dt * (me.held === k ? 24 : 9)), hop = me.only?.[0] === k && !me.held && !me.inside && !calm ? Math.max(0, Math.sin(me.clock * 4)) * 0.18 : 0;
        a.t += dt;
        h.visible = !me.only || me.only[0] === k;
        h.position.x += (a.x - h.position.x) * quick;
        h.position.z += (a.z - h.position.z) * quick;
        h.userData.y = (h.userData.y || 0) + (a.y - (h.userData.y || 0)) * quick;
        const bow = me.inside && a.t < 0.45 && !calm ? Math.sin((Math.PI * a.t) / 0.45) * 0.9 : 0, land = a.t - 0.45, squash = me.inside && !calm && land > 0 && land < 0.7 ? Math.sin(land * 18) * Math.exp(-land * 6) * 0.16 : 0;
        if (me.inside && a.t - dt < 0.45 && a.t >= 0.45) { pip.joy = 2; me.onland?.(me.inside); }
        h.position.y = h.userData.y + bow + hop;
        const size = (h.userData.size = (h.userData.size || a.size) + (a.size - (h.userData.size || a.size)) * quick);
        h.scale.set(size * (1 + squash * 0.6), size * (1 - squash), size * (1 + squash * 0.6));
        h.rotation.y += ((a.x > 0.2 ? -0.35 : a.x < -0.2 ? 0.3 : 0) - h.rotation.y) * quick;
      }
      for (const k of me.slots) { places[k].visible = !me.only || me.only[1] === k; const s = SMALL * (me.only && !me.inside && !calm ? 1 + Math.max(0, Math.sin(me.clock * 4)) * 0.05 : 1); places[k].scale.setScalar(s); }
      pip.step(dt, calm);
      live(me.clock, calm);
    };
    return me;
  }
  S.yard = yard;
  S.story = story;
  if (typeof module === "object") module.exports = S;
})(typeof window === "object" ? window : globalThis);
