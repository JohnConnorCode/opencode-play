/* The dinosaur, for the lesson (lesson.js): moves like the pup in lesson-scene.js. A pool to sip from, an egg to tap, an ant on its nose.
   Drawn without a browser by scripts/preview-pup.cjs. */
(function (root) {
  "use strict";
  const S = root.LessonScene || require("./lesson-gift.js"), { T, mesh, clay, melt, ball, limb, soft, mix, clamp, col } = S;
  const SKIN = "#5fae6b", DARK = "#3b8451", BELLY = "#f7e6b4", SPIKE = "#f0913a", CLAW = "#fff3da", INK = "#2b1c16", SHELL = "#fbeed3";
  const add = (to, m, x = 0, y = 0, z = 0) => (m.position.set(x, y, z), to.add(m), m);
  // all: x, y, z, leaning to a side. body: bent forward. head: up, forward, nod, tilt. arms: left, right. legs: forward, apart. tail: up. eyes.
  const POSES = {
    stand: { all: [0, 0, 0, 0], body: 0, head: [0, 0, 0, 0], arms: [-0.7, -0.7], legs: [0, 0], tail: 0, eyes: 1 },
    sit: { all: [0, -0.34, -0.1, 0], body: -0.2, head: [0, 0, 0.18, 0], arms: [-0.5, -0.5], legs: [-1.45, 0.28], tail: 0.34, eyes: 1 },
    nap: { all: [0, -0.4, -0.35, 0], body: 1.12, head: [-0.02, 0.1, -0.98, 0.12], arms: [-0.2, -0.2], legs: [-1.2, 0.34], tail: -1.0, eyes: 0 },
    sip: { all: [0, -0.02, -0.42, 0], body: 1.33, head: [0, 0.02, -0.45, 0], arms: [-0.2, -0.2], legs: [0, 0.06], tail: -0.5, eyes: 0.8 },
    tap: { all: [0.12, -0.02, -0.3, 0], body: 0.75, head: [0, 0, -0.4, 0.08], arms: [-0.6, -2.1], legs: [0, 0.04], tail: -0.2, eyes: 1 },
    ant: { all: [0, 0, 0, 0], body: -0.06, head: [0, 0, -0.06, 0.05], arms: [-1.1, -1.1], legs: [0, 0], tail: 0.06, eyes: 1 },
  };
  function dino() {
    const g = new T.Group(), all = add(g, new T.Group()), body = add(all, new T.Group(), 0, 0.58, 0), c = Object.fromEntries(Object.entries({ SKIN, DARK, BELLY }).map(([k, v]) => [k, col(v)]));
    const blend = (a, b, t) => a.clone().lerp(b, clamp(t, 0, 1)), spots = [[0.3, 0.42, -0.2, 0.09], [-0.32, 0.36, -0.12, 0.1], [0.34, 0.12, -0.26, 0.11], [-0.33, 0.06, -0.28, 0.09], [0.2, 0.0, -0.62, 0.08], [-0.18, 0.02, -0.66, 0.08], [0.24, 0.66, -0.06, 0.07], [-0.26, 0.68, -0.02, 0.07]];
    const hide = (p, off = [0, 0, 0]) => Math.max(...spots.map(([x, y, z, r]) => soft(r + 0.02, r - 0.02, Math.hypot(p[0] + off[0] - x, p[1] + off[1] - y, p[2] + off[2] - z))));
    // Body, neck and tail in one piece, with a pale belly.
    const trunk = melt(0.16, ball(0, 0.1, 0, 0.4, 0.44, 0.38), limb([0, 0.34, 0.02], [0, 0.72, 0.12], 0.27, 0.2), limb([0, 0.0, -0.22], [0, -0.16, -0.62], 0.26, 0.17), limb([0, -0.16, -0.62], [0, -0.1, -1.02], 0.17, 0.075));
    add(body, mesh(clay(trunk, [-0.54, -0.5, -1.22, 0.54, 1.02, 0.54], 0.038, (p) => blend(blend(c.SKIN, c.DARK, hide(p)), c.BELLY, soft(0.15, 0.24, p[2] - 0.55 * Math.abs(p[0]) - 0.08 * p[1]) * soft(0.95, 0.75, p[1]))), "", 0.62));
    for (const [y, z, r] of [[0.92, -0.08, 0.085], [0.7, -0.19, 0.1], [0.46, -0.34, 0.115], [0.2, -0.45, 0.11], [0.06, -0.66, 0.09], [0.04, -0.85, 0.07]]) { const k = add(body, mesh(new T.ConeGeometry(r, r * 1.9, 4), SPIKE, 0.55), 0, y, z); k.rotation.set(-0.55 - (0.92 - y) * 0.5, Math.PI / 4, 0); k.scale.x = 0.55; k.rotation.order = "XYZ"; }
    // Head: round at the back, a broad snout, the mouth a line around it.
    const head = add(body, new T.Group(), 0, 0.98, 0.14);
    add(head, mesh(clay(melt(0.12, ball(0, 0.06, -0.02, 0.33, 0.31, 0.32), ball(0, -0.05, 0.32, 0.27, 0.2, 0.28), ball(0.17, 0.25, 0.06, 0.13), ball(-0.17, 0.25, 0.06, 0.13)), [-0.48, -0.38, -0.46, 0.48, 0.5, 0.72], 0.034, (p) => blend(c.SKIN, c.BELLY, soft(-0.07, -0.13, p[1] - 0.02 * p[2]) * soft(-0.05, 0.1, p[2]))), "", 0.62));
    for (const [y, z] of [[0.36, -0.12], [0.2, -0.32]]) { const k = add(head, mesh(new T.ConeGeometry(0.075, 0.15, 4), SPIKE, 0.55), 0, y + 0.03, z); k.rotation.set(-0.7 - (0.36 - y) * 3, Math.PI / 4, 0); k.scale.x = 0.55; }
    for (const s of [1, -1]) add(head, mesh(new T.SphereGeometry(0.022, 12, 8), INK, 0.4), 0.08 * s, 0.05, 0.575);
    const mouth = new T.CatmullRomCurve3([-1.35, -0.9, -0.45, 0, 0.45, 0.9, 1.35].map((a) => new T.Vector3(Math.sin(a) * 0.272, -0.095 + (1 - Math.cos(a)) * 0.045, 0.31 + Math.cos(a) * 0.268)));
    add(head, mesh(new T.TubeGeometry(mouth, 40, 0.0115, 8), INK, 0.6));
    for (const s of [1, -1]) { const t = add(head, mesh(new T.ConeGeometry(0.028, 0.06, 12), "#ffffff", 0.3), 0.13 * s, -0.115, 0.53); t.rotation.x = Math.PI; }
    const tongue = add(head, mesh(new T.SphereGeometry(0.075, 16, 12), S.INK.tongue, 0.5), 0, -0.14, 0.52);
    tongue.scale.set(0.8, 0.3, 1.4);
    const eyes = [1, -1].map((s) => {
      const e = add(head, new T.Group(), 0.175 * s, 0.275, 0.15), open = add(e, new T.Group());
      add(open, mesh(new T.SphereGeometry(0.092, 22, 16), "#ffffff", 0.25)).scale.set(1, 1.08, 0.6);
      const pupil = add(open, new T.Group(), 0, 0, 0.045);
      add(pupil, mesh(new T.SphereGeometry(0.05, 18, 12), INK, 0.12)).scale.set(1, 1.15, 0.5);
      add(pupil, new T.Mesh(new T.SphereGeometry(0.016, 8, 6), new T.MeshBasicMaterial({ color: "#ffffff" })), 0.018, 0.024, 0.022);
      const shut = add(e, mesh(new T.TorusGeometry(0.075, 0.014, 8, 16, Math.PI), INK, 0.5), 0, -0.01, 0.1);
      shut.rotation.z = Math.PI;
      return { open, shut, pupil, s };
    });
    const arms = [1, -1].map((s) => {
      const a = add(body, new T.Group(), 0.3 * s, 0.34, 0.2);
      add(a, mesh(clay(melt(0.05, limb([0, 0, 0], [0.02 * s, -0.2, 0], 0.08, 0.06), limb([0.02 * s, -0.2, 0], [0, -0.28, 0.09], 0.06, 0.055)), [-0.16, -0.4, -0.14, 0.16, 0.12, 0.22], 0.026, () => c.SKIN), "", 0.62));
      for (const x of [-0.03, 0.03]) add(a, mesh(new T.ConeGeometry(0.022, 0.06, 10), CLAW, 0.4), x, -0.3, 0.14).rotation.x = Math.PI * 0.62;
      return a;
    });
    const legs = [1, -1].map((s) => {
      const l = add(all, new T.Group(), 0.27 * s, 0.52, -0.04);
      add(l, mesh(clay(melt(0.09, ball(0, -0.02, 0, 0.2, 0.25, 0.23), limb([0, -0.15, 0], [0, -0.38, 0.02], 0.14, 0.12), ball(0, -0.44, 0.1, 0.16, 0.085, 0.22)), [-0.3, -0.58, -0.32, 0.3, 0.32, 0.42], 0.034, () => c.SKIN), "", 0.62));
      for (const x of [-0.09, 0, 0.09]) add(l, mesh(new T.SphereGeometry(0.036, 12, 8), CLAW, 0.4), x, -0.47, 0.3 - Math.abs(x) * 0.3).scale.z = 1.4;
      return { l, s };
    });
    // What a word needs: a pool, an egg in a nest with someone in it, an ant.
    const pool = add(g, new T.Group(), 0, 0, 0.98), nest = add(g, new T.Group(), -0.2, 0, 0.55), ant = add(head, S.thing("ant"), 0, 0.22, 0.42);
    add(pool, mesh(clay((p) => Math.max(ball(0, 0, 0, 0.64, 0.12, 0.44)(p), -p[1], -ball(0, 0.13, 0, 0.52, 0.11, 0.33)(p)), [-0.7, -0.03, -0.5, 0.7, 0.14, 0.5], 0.036, () => col("#cdb48a")), "", 0.95));
    const water = add(pool, mesh(new T.CircleGeometry(0.53, 40), S.INK.water, 0.08), 0, 0.085, 0);
    water.rotation.x = -Math.PI / 2;
    water.scale.y = 0.64;
    for (const [x, z, h] of [[0.56, -0.1, 0.36], [0.62, 0.02, 0.28], [-0.58, 0.04, 0.32]]) add(pool, mesh(clay(limb([0, 0, 0], [x * 0.12, h, 0], 0.03, 0.012), [-0.12, -0.04, -0.08, 0.16, h + 0.06, 0.08], 0.02, () => col("#4f9a57")), "", 0.8), x, 0, z);
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; add(nest, mesh(clay(limb([-0.17, 0, 0], [0.17, 0.02, 0], 0.045), [-0.25, -0.08, -0.08, 0.25, 0.1, 0.08], 0.028, () => col(i % 2 ? "#b98350" : "#d0a263")), "", 0.95), Math.cos(a) * 0.27, 0.06, Math.sin(a) * 0.27).rotation.set(0, -a + Math.PI / 2, 0.12); }
    const egg = (top) => mesh(new T.SphereGeometry(0.24, 36, 14, 0, Math.PI * 2, top ? 0 : Math.PI * 0.42, top ? Math.PI * 0.42 : Math.PI * 0.58), SHELL, 0.5), low = add(nest, egg(false), 0, 0.27, 0), lid = add(nest, egg(true), 0, 0.27, 0);
    for (const m of [low, lid]) { m.scale.y = 1.25; m.material.side = T.DoubleSide; }
    for (const [x, y, z] of [[0.1, -0.09, 0.2], [-0.13, -0.05, 0.19], [0.0, -0.17, 0.145], [0.2, -0.02, 0.1]]) add(low, mesh(new T.SphereGeometry(0.03, 12, 8), "#7fc08a", 0.6), x, y, z).scale.z = 0.4;
    const crack = new T.CatmullRomCurve3([-0.9, -0.65, -0.4, -0.15, 0.1, 0.35, 0.6, 0.85].map((a, i) => new T.Vector3(Math.sin(a) * 0.243, 0.05 + (i % 2 ? 0.03 : -0.02), Math.cos(a) * 0.243)), false, "catmullrom", 0);
    const line = add(nest, mesh(new T.TubeGeometry(crack, 40, 0.009, 6), "#8a6a48", 0.8), 0, 0.27, 0), child = add(nest, new T.Group(), 0, 0.27, 0);
    add(child, mesh(new T.SphereGeometry(0.17, 24, 18), "#8fd09a", 0.6));
    for (const s of [1, -1]) { add(child, mesh(new T.SphereGeometry(0.05, 14, 10), "#ffffff", 0.3), 0.065 * s, 0.07, 0.14); add(child, mesh(new T.SphereGeometry(0.028, 12, 8), INK, 0.2), 0.065 * s, 0.075, 0.182); }
    ant.scale.setScalar(0.42);

    const flat = (p) => [...p.all, p.body, ...p.head, ...p.arms, ...p.legs, p.tail, p.eyes], now = flat(POSES.stand), speed = now.map(() => 0);
    const me = { group: g, head, pose: "stand", t: 0, look: 0, lookNow: 0, hop: 0, blink: 2, joy: 0, clock: 0, onbeat: null, still: null, prop: { sip: 0, tap: 0, ant: 0 } };
    me.do = (pose) => { me.pose = pose; me.t = 0; me.beat = 0; };
    me.snap = (pose) => { me.do(pose); flat(POSES[pose]).forEach((v, i) => ((now[i] = v), (speed[i] = 0))); for (const k in me.prop) me.prop[k] = +(k === pose); me.t = pose === "tap" ? 0.81 : 0; /* The picture shows the third tap. */ };
    me.step = (dt, calm) => {
      me.t += dt;
      me.clock += dt;
      const to = flat(POSES[me.pose]), k = calm ? 0.3 : 1;
      // Heavy and soft.
      for (let s = 0, n = Math.ceil(dt / 0.012); s < n; s++) { const h = dt / n; now.forEach((v, i) => { speed[i] += ((to[i] - v) * 85 - speed[i] * 14) * h; now[i] += speed[i] * h; }); }
      const [x, y, z, roll, bend, up, on, nod, tilt, la, ra, leg, wide, tail, eye] = now, breath = Math.sin(me.clock * (eye > 0.4 ? 2.2 : 1.2)) * 0.012;
      me.lookNow += (me.look - me.lookNow) * Math.min(1, dt * 6);
      me.hop = Math.max(0, me.hop - dt / 0.5);
      me.joy = Math.max(0, me.joy - dt);
      me.blink -= dt;
      if (me.blink < -0.13) me.blink = 2.4 + Math.random() * 2.6;
      const lap = me.pose === "sip" && me.t > 0.5 ? Math.max(0, Math.sin((me.t - 0.5) * 9)) : 0;
      // Three taps, then the egg opens. And again from the start.
      const turn = me.pose === "tap" ? Math.max(0, me.t - 0.45) % 6 : 0, knock = turn && turn < 1.5 ? Math.max(0, Math.sin((turn * Math.PI * 2) / 0.5)) : 0, hits = turn ? Math.min(3, Math.floor(turn / 0.5 + 0.5)) : 0, hatch = turn ? soft(1.6, 2.0, turn) * (1 - soft(5.5, 5.95, turn)) : 0;
      const beats = me.pose === "tap" ? hits + 3 * Math.floor(Math.max(0, me.t - 0.45) / 6) : lap ? Math.floor(((me.t - 0.5) * 9) / (Math.PI * 2)) + 1 : me.pose === "sit" ? +(me.t > 0.3) : 0;
      if (beats > me.beat) { me.beat = beats; me.onbeat?.(); }
      g.position.y = Math.sin(Math.PI * me.hop) * 0.3 * k;
      all.position.set(x, y, z);
      all.rotation.z = roll + (me.joy ? Math.sin(me.clock * 8) * 0.04 * k : 0);
      body.rotation.x = bend + breath * 0.6;
      body.scale.setScalar(1 + breath);
      const cross = me.pose === "ant" ? soft(0.2, 0.5, me.t) : 0;
      head.position.set(0, 0.98 + up, 0.14 + on);
      head.rotation.set(nod + lap * 0.07, me.pose === "stand" ? me.lookNow : 0, tilt + (me.joy ? Math.sin(me.clock * 9) * 0.06 * k : 0));
      arms.forEach((a, i) => (a.rotation.x = i ? ra + knock * 0.5 : la - (me.joy ? Math.abs(Math.sin(me.clock * 9)) * 0.5 * k : 0)));
      legs.forEach(({ l, s }) => l.rotation.set(leg, wide * s * (leg < -0.5 ? 1 : 0), leg < -0.5 ? 0 : wide * s));
      const open = clamp(eye, 0, 1) * (me.blink < 0 ? 0.08 : 1);
      eyes.forEach((e) => { e.open.visible = open > 0.2; e.open.scale.y = Math.max(0.2, open); e.shut.visible = !e.open.visible; e.pupil.position.set(-e.s * 0.03 * cross + me.lookNow * 0.05, -0.028 * cross - (bend > 0.2 ? 0.02 : 0), 0.045); });
      tongue.visible = me.pose === "sip" || me.joy > 0;
      tongue.position.set(0, -0.13 - lap * 0.05, 0.52 + lap * 0.06);
      for (const n in me.prop) me.prop[n] += ((me.pose === n) - me.prop[n]) * Math.min(1, dt * 9);
      [[pool, "sip", 1], [nest, "tap", 1], [ant, "ant", 0.42]].forEach(([p, n, big]) => { p.visible = me.prop[n] > 0.02; p.scale.setScalar(Math.max(0.001, me.prop[n] * big)); });
      ant.position.y = 0.23 + Math.abs(Math.sin(me.clock * 5)) * 0.025 * k;
      ant.rotation.y = 0.5 + Math.sin(me.clock * 1.6) * 0.7 * k;
      line.visible = hits > 1 && hatch < 0.5;
      lid.position.set(-0.05 * hatch, 0.27 + hatch * 0.2, 0);
      lid.rotation.z = hatch * 0.5;
      child.position.y = 0.2 + hatch * 0.18;
      child.rotation.y = Math.sin(me.clock * 2.2) * 0.4 * hatch;
      nest.rotation.z = knock > 0.8 ? 0.03 : 0;
      water.position.y = 0.085 + lap * 0.004;
      void tail;
    };
    me.step(0);
    return me;
  }
  // His valley: a mountain that glows, and puffs when a word was read; ferns.
  function valley() {
    const g = new T.Group(), hill = add(g, new T.Group(), 2.1, 0, -3.4);
    add(hill, mesh(clay((p) => Math.max(limb([0, 0, 0], [0, 2.5, 0], 1.25, 0.36)(p) + 0.05 * Math.sin(p[0] * 7) * Math.sin(p[2] * 6), p[1] - 2.62, -p[1]), [-1.5, -0.05, -1.5, 1.5, 2.75, 1.5], 0.08, (p) => (p[1] > 2.2 + 0.18 * Math.sin(p[0] * 9) ? col("#e2703a") : col("#a87f6a").lerp(col("#c39a7c"), clamp(p[1] / 2.4, 0, 1)))), "", 0.95));
    const glow = add(hill, new T.Mesh(new T.CircleGeometry(0.33, 28), new T.MeshBasicMaterial({ color: col("#ffb23e") })), 0, 2.63, 0), puffs = [0, 1, 2].map(() => add(hill, mesh(new T.SphereGeometry(0.24, 18, 14), "#fff6e6", 1))), ferns = [];
    glow.rotation.x = -Math.PI / 2;
    for (const [x, z, s] of [[-2.35, -2.7, 1.25], [-1.55, -3.2, 0.95], [1.15, -2.9, 0.75]]) {
      const f = add(g, new T.Group(), x, 0, z);
      add(f, mesh(clay(limb([0, 0, 0], [0.06, 1.15, 0], 0.13, 0.09), [-0.2, -0.05, -0.2, 0.3, 1.32, 0.2], 0.05, () => col("#9a6b43")), "", 0.95));
      for (let i = 0; i < 7; i++) { const a = add(f, new T.Group(), 0.06, 1.2, 0), leaf = add(a, mesh(clay(ball(0, 0, 0, 0.5, 0.045, 0.13), [-0.56, -0.1, -0.2, 0.56, 0.1, 0.2], 0.04, () => col(i % 2 ? "#5d9f5f" : "#74b26d")), "", 0.85), 0.44, 0.02, 0); a.rotation.y = (i / 7) * Math.PI * 2; leaf.rotation.z = -0.38; }
      f.scale.setScalar(s);
      ferns.push(f);
    }
    let hot = 0, clock = 0;
    return { group: g, step(dt, run) {
      hot += ((run ? 1 : 0) - hot) * Math.min(1, dt * 2.5);
      clock += dt * hot;
      puffs.forEach((p, i) => { const f = (clock * 0.45 + i / 3) % 1; p.visible = hot > 0.05; p.position.set(Math.sin(f * 5 + i) * 0.14, 2.7 + f * 1.3, 0); p.scale.setScalar(Math.max(0.001, Math.sin(Math.PI * f) * hot * (0.7 + f * 0.7))); });
      ferns.forEach((f, i) => (f.rotation.z = Math.sin(clock * 2 + i) * 0.03 * hot));
    } };
  }
  S.dino = dino;
  S.valley = valley;
  S.dino.POSES = POSES;
  if (typeof module === "object") module.exports = S;
})(typeof window === "object" ? window : globalThis);
