/* The digger, for the lesson (lesson.js): moves like the truck in lesson-truck.js and pushes letters the same way.
   It tips its bucket, sits in a pit, taps a post, naps; later it digs, stands on top of a hill and builds a dam. Drawn without a browser by scripts/preview-pup.cjs. */
(function (root) {
  "use strict";
  const S = root.LessonScene || require("./lesson-truck.js"), { T, mesh, clay, melt, ball, limb, soft, mix, clamp, col } = S;
  const YELLOW = "#f2b01e", DEEP = "#cf8a12", DARK = "#33404a", GLASS = "#1d2b36", STEEL = "#7d8c96", SAND = "#e8c078", CREAM = "#fff0d6", RED = "#d9432f";
  const box = (x, y, z, r) => (p) => { const q = [Math.abs(p[0]) - x + r, Math.abs(p[1]) - y + r, Math.abs(p[2]) - z + r]; return Math.hypot(...q.map((v) => Math.max(v, 0))) + Math.min(0, Math.max(...q)) - r; };
  const add = (to, m, x = 0, y = 0, z = 0) => (m.position.set(x, y, z), to.add(m), m);
  const block = (x, y, z, r, color, rough = 0.42) => mesh(clay(box(x, y, z, r), [-x - 0.09, -y - 0.09, -z - 0.09, x + 0.09, y + 0.09, z + 0.09], Math.max(0.024, Math.min(x, y, z) / 5), () => col(color)), "", rough);
  // all: x, y, z, nose down, leaning. arm: where each of its three parts points, from straight up (0) over ahead to down (3.14). eyes.
  const POSES = {
    stand: { all: [0, 0, 0, 0, 0], arm: [-0.12, 2.65, 4.3], eyes: 1 },
    tip: { all: [-0.2, 0, -0.35, 0, 0], arm: [0.42, 1.75, 2.55], eyes: 1 },
    pit: { all: [0, -0.05, 0.1, 0.34, 0.1], arm: [0.1, 2.3, 4.1], eyes: 1 },
    tap: { all: [-0.2, 0, -0.35, 0, 0], arm: [0.75, 2.3, 3.14], eyes: 1 },
    nap: { all: [0, -0.04, -0.1, 0, 0], arm: [1.05, 2.75, 4.2], eyes: 0 },
    dig: { all: [-0.2, 0, -0.35, 0.03, 0], arm: [1.2, 2.75, 3.3], eyes: 1 },
    top: { all: [0, 0.68, 0, 0, 0], arm: [0.1, 1.1, 3.9], eyes: 1 },
    dam: { all: [-0.2, 0, -0.45, 0, 0], arm: [0.82, 2.5, 3.14], eyes: 1 },
    rock: { all: [-0.2, 0, -0.45, 0, 0], arm: [0.55, 2.35, 3.3], eyes: 1 },
    log: { all: [-0.2, 0, -0.45, 0, 0], arm: [0.8, 2.5, 3.2], eyes: 1 },
    hut: { all: [0.56, 0, -0.1, 0, 0], arm: [-0.05, 2.5, 4.2], eyes: 1 },
    mud: { all: [0, -0.07, 0, 0.05, -0.05], arm: [-0.05, 2.5, 4.2], eyes: 1 },
  };
  function place(word) {
    if (["pit", "nap", "top", "hut", "mud"].includes(word)) return S.truck.place(word);
    const g = new T.Group();
    g.userData = { x: 0.16, z: 0.84 };
    if (word === "tip") {
      add(g, mesh(clay(melt(0.12, ball(0, 0, 0, 0.42, 0.3, 0.36), ball(0.26, -0.05, 0.08, 0.26, 0.18, 0.24), ball(-0.26, -0.06, 0.05, 0.25, 0.17, 0.24)), [-0.66, -0.02, -0.5, 0.66, 0.44, 0.5], 0.04, () => col(SAND)), "", 0.95));
    } else if (word === "tap") {
      const post = (g.userData.post = add(g, new T.Group()));
      add(post, mesh(new T.CylinderGeometry(0.13, 0.13, 0.9, 24), S.INK.wood, 0.85), 0, 0, 0);
      add(post, mesh(new T.CylinderGeometry(0.15, 0.15, 0.09, 24), RED, 0.5), 0, 0.42, 0);
      for (let i = 0; i < 6; i++) add(g, mesh(new T.SphereGeometry(0.07, 12, 8), SAND, 0.95), Math.cos(i * 1.05) * 0.2, 0.03, Math.sin(i * 1.05) * 0.2);
    } else if (word === "dig") {
      add(g, mesh(clay(melt(0.1, ball(0, 0, 0, 0.62, 0.16, 0.44), ball(0.46, 0, -0.1, 0.24, 0.26, 0.24), ball(-0.5, 0, -0.05, 0.22, 0.2, 0.22)), [-0.85, -0.02, -0.56, 0.85, 0.36, 0.56], 0.04, () => col(SAND)), "", 0.95));
      add(g, mesh(new T.CircleGeometry(0.24, 32), "#a8763c", 1), 0, 0.165, 0.06).rotation.x = -Math.PI / 2;
    } else if (word === "rock") {
      // Almost as big as he is.
      g.userData.rock = add(g, mesh(clay((p) => Math.max(melt(0.05, ball(0, 0.3, 0, 0.5, 0.4, 0.42), ball(0.24, 0.2, 0.08, 0.34, 0.28, 0.34), ball(-0.26, 0.18, 0.02, 0.32, 0.27, 0.36))(p), ...[[0.5, 0.7, 0.5, 0.52], [-0.6, 0.6, 0.5, 0.5], [0.1, 0.95, -0.3, 0.6], [0.75, 0.1, 0.65, 0.42], [-0.7, 0.05, 0.7, 0.42]].map(([a, b, c, d]) => p[0] * a + p[1] * b + p[2] * c - d)), [-0.72, -0.12, -0.56, 0.72, 0.8, 0.56], 0.036, (p) => col("#8d979e").lerp(col("#6d777e"), clamp(0.5 - p[1], 0, 1))), "", 0.95));
      for (const [x, z, r] of [[0.62, 0.3, 0.09], [-0.66, 0.26, 0.07], [0.5, 0.46, 0.05]]) add(g, mesh(new T.DodecahedronGeometry(r), "#8d979e", 0.95), x, r * 0.7, z);
    } else if (word === "log") {
      const l = (g.userData.log = add(g, S.truck.trunk(0.68, 0.22), 0, 0.22, 0.02));
      l.rotation.y = Math.PI / 2;
    } else {
      // A stream; the heap holds the water back on one side, and on the other the bed is dry.
      g.userData.z = 0.72;
      add(g, block(1.12, 0.05, 0.4, 0.04, "#c9a56a", 0.95), 0, 0.03, 0);
      add(g, block(0.5, 0.15, 0.3, 0.05, "#3f9fd6", 0.12), -0.58, 0.17, 0);
      for (const [x, z, r] of [[0.62, 0.12, 0.06], [0.86, -0.1, 0.08], [0.98, 0.16, 0.05]]) add(g, mesh(new T.SphereGeometry(r, 14, 10), "#9aa3a8", 0.9), x, 0.08, z).scale.y = 0.6;
      add(g, mesh(clay(melt(0.1, ball(0, 0.05, 0, 0.27, 0.36, 0.42), ball(0.1, 0.02, 0.2, 0.2, 0.2, 0.2)), [-0.4, 0, -0.54, 0.44, 0.52, 0.54], 0.036, () => col("#a8763c")), "", 0.95));
      for (const [y, z] of [[0.2, 0.36], [0.33, 0.24]]) add(g, mesh(new T.CylinderGeometry(0.045, 0.045, 0.5, 12), S.INK.wood, 0.85), 0.03, y, z).rotation.z = Math.PI / 2 - 0.12;
    }
    return g;
  }
  function digger() {
    const g = new T.Group(), all = add(g, new T.Group()), glow = (geometry, color) => new T.Mesh(geometry, new T.MeshBasicMaterial({ color })), LONG = [0.68, 0.5];
    // Two tracks with their wheels, and the blade that pushes the letters.
    const wheels = [];
    for (const s of [1, -1]) {
      add(all, block(0.13, 0.19, 0.62, 0.17, "#2a2a2e", 0.85), 0.37 * s, 0.2, 0);
      for (const z of [-0.4, 0, 0.4]) { const w = add(all, mesh(new T.CylinderGeometry(0.1, 0.1, 0.06, 6), CREAM, 0.4), 0.49 * s, 0.2, z); w.rotation.order = "ZXY"; w.rotation.z = Math.PI / 2; wheels.push(w); }
    }
    add(all, block(0.28, 0.1, 0.42, 0.06, DARK, 0.6), 0, 0.3, 0);
    add(all, block(0.46, 0.15, 0.05, 0.04, STEEL, 0.35), 0, 0.2, 0.8);
    for (const s of [1, -1]) add(all, block(0.05, 0.05, 0.14, 0.03, DARK, 0.6), 0.22 * s, 0.2, 0.68);
    // The house on top: the engine behind, the cab in front with eyes in its window.
    const cab = add(all, new T.Group(), -0.08, 0.42, 0);
    add(cab, block(0.42, 0.22, 0.32, 0.1, YELLOW), 0.06, 0.2, -0.28);
    add(cab, block(0.36, 0.42, 0.33, 0.13, YELLOW), -0.04, 0.42, 0.14);
    add(cab, block(0.29, 0.2, 0.05, 0.05, GLASS, 0.15), -0.04, 0.55, 0.45);
    add(cab, mesh(new T.CylinderGeometry(0.045, 0.045, 0.34, 14), DARK, 0.5), 0.32, 0.5, -0.38);
    const lamp = add(cab, mesh(new T.SphereGeometry(0.075, 18, 12), RED, 0.3), -0.04, 0.86, 0.08);
    lamp.material.emissive = col(RED);
    const eyes = [1, -1].map((s) => {
      const e = add(cab, new T.Group(), -0.04 + 0.13 * s, 0.55, 0.503), open = add(e, new T.Group());
      add(open, glow(new T.SphereGeometry(0.095, 22, 16), "#ffffff")).scale.set(1, 1.15, 0.18);
      const pupil = add(open, glow(new T.SphereGeometry(0.048, 16, 12), "#2b1c16"), 0, -0.01, 0.014);
      pupil.scale.set(1, 1.15, 0.18);
      add(open, glow(new T.SphereGeometry(0.015, 8, 6), "#ffffff"), 0.014, 0.025, 0.026);
      const shut = add(e, glow(new T.TorusGeometry(0.08, 0.014, 8, 18, Math.PI), "#ffffff"), 0, 0.02, 0.004);
      shut.rotation.z = Math.PI;
      return { open, shut, pupil };
    });
    add(cab, mesh(new T.TorusGeometry(0.11, 0.019, 10, 24, Math.PI * 0.8), "#6b3d06", 0.6), -0.04, 0.27, 0.465).rotation.z = Math.PI * 1.1;
    // The arm: each part hangs on the end of the one before.
    const arm = [add(all, new T.Group(), 0.42, 0.6, 0.24)];
    arm.push(add(arm[0], new T.Group(), 0, LONG[0], 0));
    arm.push(add(arm[1], new T.Group(), 0, LONG[1], 0));
    LONG.forEach((l, i) => {
      add(arm[i], mesh(clay(limb([0, 0, 0], [0, l, 0], i ? 0.085 : 0.11, i ? 0.07 : 0.085), [-0.15, -0.15, -0.15, 0.15, l + 0.13, 0.15], 0.03, () => col(i ? DEEP : YELLOW)), "", 0.42));
      const pin = add(arm[i], mesh(new T.CylinderGeometry(0.06, 0.06, 0.25, 18), DARK, 0.4), 0, i ? l : 0, 0);
      pin.rotation.z = Math.PI / 2;
    });
    add(arm[1], mesh(new T.CylinderGeometry(0.06, 0.06, 0.25, 18), DARK, 0.4)).rotation.z = Math.PI / 2;
    // The bucket is open on one side, with four teeth on its lip.
    const bucket = arm[2];
    add(bucket, mesh(clay((p) => Math.max(box(0.2, 0.16, 0.16, 0.06)([p[0], p[1] - 0.17, p[2]]), -box(0.155, 0.115, 0.2, 0.05)([p[0], p[1] - 0.17, p[2] - 0.1])), [-0.27, -0.05, -0.23, 0.27, 0.4, 0.24], 0.022, () => col(STEEL)), "", 0.4));
    for (const x of [-0.14, -0.047, 0.047, 0.14]) add(bucket, mesh(new T.ConeGeometry(0.032, 0.1, 10), CREAM, 0.4), x, 0.33, 0.17).rotation.x = 0.7;
    const load = add(bucket, mesh(clay(melt(0.05, ball(0, 0.17, 0.12, 0.15, 0.12, 0.1), ball(0.05, 0.2, 0.17, 0.08)), [-0.22, 0, -0.04, 0.22, 0.36, 0.32], 0.026, () => col(SAND)), "", 0.95));
    const crumbs = Array.from({ length: 9 }, (_, i) => add(g, mesh(new T.SphereGeometry(0.05 + (i % 3) * 0.014, 12, 8), SAND, 0.95)));
    const spots = add(all, S.truck.dirt([[0.2, 0.62, 0.45, 0.09], [-0.36, 0.7, 0.42, 0.08], [0.36, 0.7, -0.2, 0.1], [-0.42, 0.8, 0.1, 0.09], [0.5, 0.3, 0.3, 0.1], [-0.5, 0.32, -0.2, 0.1]]));
    const places = {}, at = new T.Vector3();
    const flat = (p) => [...p.all, ...p.arm, p.eyes], now = flat(POSES.stand), speed = now.map(() => 0);
    const me = { group: g, head: cab, pose: "stand", t: 0, look: 0, lookNow: 0, hop: 0, blink: 2, joy: 0, clock: 0, roll: 0, onbeat: null, prop: {}, places };
    // Each place is made when it is first needed.
    me.do = (pose) => { if (pose !== "stand" && !places[pose]) { const p = (places[pose] = place(pose)); add(g, p, p.userData.x, 0, p.userData.z); me.prop[pose] = 0; } me.pose = pose; me.t = 0; me.beat = 0; };
    me.snap = (pose) => { me.do(pose); flat(POSES[pose]).forEach((v, i) => ((now[i] = v), (speed[i] = 0))); for (const k in me.prop) me.prop[k] = +(k === pose); me.t = { tip: 0.35, tap: 0.6, dig: 2.2 }[pose] || 1.2; };
    me.step = (dt, calm) => {
      me.t += dt;
      me.clock += dt;
      const to = flat(POSES[me.pose]), k = calm ? 0.3 : 1;
      for (let s = 0, n = Math.ceil(dt / 0.012); s < n; s++) { const h = dt / n; now.forEach((v, i) => { speed[i] += ((to[i] - v) * 70 - speed[i] * 12) * h; now[i] += speed[i] * h; }); }
      const [x, y, z, nose, lean, a, b, c, eye] = now, hum = Math.sin(me.clock * (eye > 0.3 ? 5 : 1.4)) * (eye > 0.3 ? 0.004 : 0.012), run = Math.max(0, me.t - 0.45);
      me.hop = Math.max(0, me.hop - dt / 0.5);
      me.joy = Math.max(0, me.joy - dt);
      me.lookNow += (me.look - me.lookNow) * Math.min(1, dt * 6);
      // Digging: down, scoop, up, and once more. Tapping: the post goes in a little with each tap. The dam is patted firm.
      const lift = me.pose === "dig" && run ? 0.5 - 0.5 * Math.cos(run * 2.6) : 0, scoop = me.pose === "dig" && run ? soft(0.02, 0.5, lift) : 0;
      const hits = me.pose === "tap" && run ? Math.floor(run / 0.6 + 0.5) % 7 : 0, swing = me.pose === "tap" && run ? 0.5 - 0.5 * Math.cos((run / 0.6) * Math.PI * 2 + Math.PI) : ["dam", "rock", "log"].includes(me.pose) && run ? 0.5 - 0.5 * Math.cos(run * 5) : 0;
      const beats = me.pose === "tap" ? Math.floor(run / 0.6 + 0.5) : me.pose === "dig" ? Math.floor((run * 2.6) / (Math.PI * 2) + 0.75) : ["dam", "rock", "log"].includes(me.pose) ? Math.floor((run * 5) / (Math.PI * 2)) : me.pose === "mud" ? Math.floor(me.t / 0.7) : me.pose === "tip" ? +(me.t > 0.75) : ["pit", "top", "hut"].includes(me.pose) ? +(me.t > 0.35) : 0;
      if (beats > me.beat) { me.beat = beats; me.onbeat?.(); }
      const parts = [a - lift * 0.5 - swing * (me.pose === "tap" ? 0.2 : 0.12), b - lift * 0.35, c + scoop * 1.25];
      g.position.y = Math.sin(Math.PI * me.hop) * 0.26 * k;
      all.position.set(x, y + hum, z);
      all.rotation.set(nose, 0, lean + (me.joy ? Math.sin(me.clock * 13) * 0.03 * k : 0));
      cab.rotation.y = me.lookNow * 0.3;
      arm[0].rotation.x = parts[0];
      arm[1].rotation.x = parts[1] - parts[0];
      arm[2].rotation.x = parts[2] - parts[1];
      const poured = me.pose === "tip" ? clamp((me.t - 0.45) / 1.1, 0, 1) : 0;
      load.visible = scoop > 0.35 || (me.pose === "tip" && poured < 0.75);
      load.scale.setScalar(me.pose === "tip" ? 1 - poured * 0.7 : 1);
      // What falls out of the bucket, crumb after crumb.
      g.updateMatrixWorld(true);
      g.worldToLocal(bucket.localToWorld(at.set(0, 0.2, 0.16)));
      crumbs.forEach((m, i) => {
        const f = me.pose === "tip" && me.t > 0.4 ? ((me.t - 0.4) / 0.6 - i / 9) : -1, drop = f % 1;
        m.visible = f > 0 && me.t < 3.2;
        m.position.set(at.x + ((i * 7) % 5 - 2) * 0.045, mix(at.y, 0.3, drop * drop), at.z + ((i * 3) % 4 - 1.5) * 0.04);
      });
      me.blink -= dt;
      if (me.blink < -0.13) me.blink = 2.4 + Math.random() * 2.6;
      const wide = clamp(eye, 0, 1) * (me.blink < 0 ? 0.08 : 1);
      eyes.forEach((e) => { e.open.visible = wide > 0.2; e.open.scale.y = Math.max(0.2, wide); e.shut.visible = !e.open.visible; e.pupil.position.x = me.lookNow * 0.07; });
      lamp.material.emissiveIntensity = eye < 0.3 ? 0 : 0.25 + (me.joy ? 0.6 * Math.max(0, Math.sin(me.clock * 10)) : 0);
      wheels.forEach((w) => (w.rotation.x = me.roll + (me.pose === "mud" ? me.clock * 14 * k : 0)));
      spots.visible = me.pose === "mud";
      if (places.mud) S.truck.splash(places.mud.userData.drops, me.pose === "mud" ? me.t : -1);
      for (const n in me.prop) {
        me.prop[n] += ((me.pose === n) - me.prop[n]) * Math.min(1, dt * 8);
        places[n].visible = me.prop[n] > 0.02;
        places[n].scale.setScalar(Math.max(0.001, me.prop[n]) * (places[n].userData.size || 1));
      }
      if (places.tap) places.tap.userData.post.position.y = 0.14 - hits * 0.025;
      // He pushes: the rock gives a little, the log rolls to and fro.
      if (places.rock) places.rock.userData.rock.rotation.x = swing * 0.07;
      if (places.log) { const l = places.log.userData.log; l.rotation.set(0, Math.PI / 2, 0); l.rotateZ(swing * -0.5); l.position.z = 0.02 + swing * 0.1; }
      if (places.top) places.top.userData.flag.rotation.y = Math.sin(me.clock * 3) * 0.25;
    };
    me.step(0);
    return me;
  }
  // The building site behind it: a crane that turns when a word was read, a wall going up, two cones.
  function site() {
    const g = new T.Group(), crane = add(g, new T.Group(), 2.2, 0, -3.2), arm = add(crane, new T.Group(), 0, 3.0, 0);
    add(crane, block(0.3, 0.12, 0.3, 0.05, "#9aa3a8", 0.9), 0, 0.12, 0);
    add(crane, block(0.09, 1.45, 0.09, 0.03, RED, 0.5), 0, 1.5, 0);
    for (let i = 0; i < 5; i++) add(crane, block(0.115, 0.035, 0.115, 0.02, CREAM, 0.6), 0, 0.55 + i * 0.5, 0);
    add(arm, block(1.0, 0.06, 0.06, 0.03, RED, 0.5), -0.62, 0, 0);
    add(arm, block(0.17, 0.13, 0.13, 0.04, DARK, 0.6), 0.42, -0.02, 0);
    add(arm, block(0.13, 0.15, 0.13, 0.05, CREAM, 0.5), 0, -0.02, 0.05);
    add(arm, mesh(new T.CylinderGeometry(0.012, 0.012, 0.8, 8), DARK, 0.6), -1.4, -0.44, 0);
    const box2 = add(arm, block(0.17, 0.12, 0.12, 0.03, "#5d79b4", 0.6), -1.4, -0.92, 0);
    for (let y = 0; y < 4; y++) for (let i = 0; i < 4 - (y > 1) - (y > 2); i++) add(g, block(0.215, 0.13, 0.16, 0.035, (i + y) % 2 ? "#c96f4a" : "#b85f3f", 0.9), -2.75 + i * 0.45 + (y % 2) * 0.2, 0.14 + y * 0.275, -3.0);
    for (const [x, z] of [[-1.15, -2.3], [1.45, -2.45]]) { add(g, mesh(new T.ConeGeometry(0.17, 0.5, 24), "#ef6c2f", 0.5), x, 0.29, z); add(g, mesh(new T.CylinderGeometry(0.085, 0.115, 0.09, 24), CREAM, 0.6), x, 0.31, z); add(g, block(0.2, 0.025, 0.2, 0.02, "#ef6c2f", 0.6), x, 0.03, z); }
    let on = 0, clock = 0;
    return { group: g, step(dt, run) { on += ((run ? 1 : 0) - on) * Math.min(1, dt * 2); clock += dt * on; arm.rotation.y = 0.25 + Math.sin(clock * 0.7) * 0.5; box2.rotation.y = -arm.rotation.y; } };
  }
  S.digger = digger;
  S.site = site;
  S.digger.POSES = POSES;
  if (typeof module === "object") module.exports = S;
})(typeof window === "object" ? window : globalThis);
