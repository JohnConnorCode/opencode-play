/* The truck, for the lesson (lesson.js): moves like the pup in lesson-scene.js. One place belongs to each word:
   a heap to tip on, a pit, a pump to sip from, a garage to nap in, a gap to jump, a hill, a tool kit, a sack, a dock. Drawn without a browser by scripts/preview-pup.cjs. */
(function (root) {
  "use strict";
  const S = root.LessonScene || require("./lesson-scene.js"), { T, mesh, clay, melt, ball, limb, soft, mix, clamp, col } = S;
  const RED = "#d9432f", DARK = "#33404a", AMBER = "#f0a32f", GLASS = "#1d2b36", CREAM = "#fff0d6", STEEL = "#8ea6b0", SAND = "#e8c078", MUD = "#8a5a34", GREEN = "#3a9d6a";
  const box = (x, y, z, r) => (p) => { const q = [Math.abs(p[0]) - x + r, Math.abs(p[1]) - y + r, Math.abs(p[2]) - z + r]; return Math.hypot(...q.map((v) => Math.max(v, 0))) + Math.min(0, Math.max(...q)) - r; };
  const add = (to, m, x = 0, y = 0, z = 0) => (m.position.set(x, y, z), to.add(m), m);
  const block = (x, y, z, r, color, rough = 0.4) => mesh(clay(box(x, y, z, r), [-x - 0.09, -y - 0.09, -z - 0.09, x + 0.09, y + 0.09, z + 0.09], Math.max(0.024, Math.min(x, y, z) / 5), () => col(color)), "", rough);
  // all: x, y, z, nose down, leaning. bed: how far up. eyes.
  const POSES = {
    stand: { all: [0, 0, 0, 0, 0], bed: 0, eyes: 1 },
    tip: { all: [0, 0, 0.15, -0.04, 0], bed: -0.95, eyes: 1 },
    pit: { all: [0, -0.05, 0.1, 0.34, 0.1], bed: 0, eyes: 1 },
    sip: { all: [0.12, 0, 0, 0, 0], bed: 0, eyes: 0.7 },
    nap: { all: [0, -0.05, -0.1, 0, 0], bed: 0, eyes: 0 },
    gap: { all: [0, 0.42, -0.62, 0, 0], bed: 0, eyes: 1 },
    top: { all: [0, 0.68, 0, 0, 0], bed: 0, eyes: 1 },
    kit: { all: [0.4, 0, -0.1, 0, 0], bed: 0, eyes: 1 },
    sack: { all: [0, -0.02, 0, -0.05, 0], bed: 0, eyes: 1 },
    dock: { all: [-0.1, 0.3, -0.1, 0, 0], bed: 0, eyes: 1 },
    bus: { all: [0.56, 0, -0.15, 0, 0], bed: 0, eyes: 1 },
    log: { all: [0, -0.02, 0, -0.05, 0], bed: 0, eyes: 1 },
    hut: { all: [0.62, 0, 0, 0, 0], bed: 0, eyes: 1 },
    mud: { all: [0, -0.07, 0, 0.05, -0.05], bed: 0, eyes: 1 },
  };
  // A log with its rings, lying along z.
  function trunk(long = 0.62, r = 0.24) {
    const g = new T.Group();
    add(g, mesh(clay((p) => Math.max(Math.hypot(p[0], p[1]) - r - 0.012 * Math.sin(Math.atan2(p[1], p[0]) * 9 + Math.sin(p[2] * 5)), Math.abs(p[2]) - long), [-r - 0.08, -r - 0.08, -long - 0.08, r + 0.08, r + 0.08, long + 0.08], 0.034, () => col("#8a5a34")), "", 0.95));
    for (const s of [1, -1]) { add(g, mesh(new T.CylinderGeometry(r * 0.9, r * 0.9, 0.02, 32), "#e8c794", 0.85), 0, 0, long * s).rotation.x = Math.PI / 2; for (const q of [0.62, 0.32]) add(g, mesh(new T.TorusGeometry(r * q, 0.011, 6, 28), "#b98350", 0.9), 0, 0, (long + 0.01) * s); }
    add(g, mesh(clay(limb([0, 0, 0], [0.12, 0.3, 0], 0.07, 0.055), [-0.12, -0.12, -0.12, 0.24, 0.42, 0.12], 0.028, () => col("#8a5a34")), "", 0.95), 0.06, r * 0.7, 0.2);
    add(g, mesh(new T.CylinderGeometry(0.045, 0.045, 0.02, 20), "#e8c794", 0.85), 0.185, r * 0.7 + 0.35, 0.2).rotation.z = -0.38;
    return g;
  }
  // Mud that sticks to whoever drove through it: [x, y, z, how big].
  function dirt(spots) {
    const g = new T.Group();
    for (const [x, y, z, r] of spots) { const m = add(g, mesh(new T.SphereGeometry(r, 16, 12), MUD, 0.95), x, y, z); m.scale.set(1, 0.82, 1); for (const a of [0.8, 2.6, 4.4]) add(g, mesh(new T.SphereGeometry(r * 0.42, 10, 8), MUD, 0.95), x, y + Math.sin(a) * r * 1.25, z + Math.cos(a) * r * 1.25); }
    g.visible = false;
    return g;
  }
  // Mud flies up on both sides and falls again.
  const splash = (drops, t) => drops.forEach((m, i) => { const f = (t * 1.15 + i / drops.length) % 1, s = i % 2 ? 1 : -1; m.visible = t > 0; m.position.set(s * (0.5 + f * (0.35 + (i % 4) * 0.08)), 0.1 + Math.sin(Math.PI * f) * (0.35 + (i % 3) * 0.16), -0.75 + ((i * 5) % 12) * 0.12); });
  const LAID = ["sack", "log"]; // What comes down onto its bed.
  // One place: what stands beside, under or over the truck when the word comes true.
  function place(word) {
    const g = new T.Group();
    if (word === "tip") {
      add(g, mesh(clay(melt(0.12, ball(0, 0, 0, 0.46, 0.34, 0.4), ball(0.3, -0.05, 0.1, 0.28, 0.2, 0.26), ball(-0.3, -0.06, 0.05, 0.27, 0.18, 0.26)), [-0.72, -0.02, -0.56, 0.72, 0.5, 0.56], 0.04, () => col(SAND)), "", 0.95));
      g.userData = { x: 0.84, z: -0.62 };
    } else if (word === "pit") {
      const rim = add(g, mesh(new T.TorusGeometry(0.62, 0.11, 14, 44), MUD, 0.95), 0, 0.03, 0);
      rim.rotation.x = Math.PI / 2;
      rim.scale.z = 0.8;
      add(g, mesh(new T.CircleGeometry(0.62, 40), "#4a2f1c", 1), 0, 0.045, 0).rotation.x = -Math.PI / 2;
      for (const [x, z, r] of [[0.7, 0.24, 0.1], [-0.68, 0.3, 0.12], [-0.5, -0.55, 0.09]]) add(g, mesh(new T.SphereGeometry(r, 14, 10), MUD, 0.95), x, 0.06, z);
      g.userData = { x: 0, z: 0.5 };
    } else if (word === "sip") {
      add(g, block(0.21, 0.42, 0.17, 0.08, GREEN), 0, 0.46, 0);
      add(g, block(0.15, 0.1, 0.03, 0.03, CREAM, 0.5), 0, 0.66, 0.16);
      add(g, block(0.27, 0.05, 0.22, 0.04, DARK, 0.6), 0, 0.045, 0);
      const drop = add(g, mesh(clay(melt(0.05, ball(0, 0, 0, 0.1), ball(0, 0.11, 0, 0.045)), [-0.16, -0.16, -0.16, 0.16, 0.22, 0.16], 0.024, () => col("#7cc7e8")), "", 0.2), 0, 0.98, 0);
      const line = new T.CatmullRomCurve3([[0.2, 0.5, 0.05], [0.34, 0.2, 0.2], [0.52, 0.22, 0.24], [0.6, 0.42, 0.14]].map((p) => new T.Vector3(...p)));
      add(g, mesh(new T.TubeGeometry(line, 28, 0.035, 10), DARK, 0.6));
      g.userData = { x: -0.98, z: 0.1, drop };
    } else if (word === "gap") {
      // Two bits of road, and nothing between them.
      for (const s of [1, -1]) {
        add(g, block(0.62, 0.2, 0.42, 0.06, "#7b8794", 0.8), 0, 0.2, 0.98 * s);
        for (const z of [-0.2, 0.2]) add(g, block(0.045, 0.02, 0.11, 0.018, CREAM, 0.7), 0, 0.41, 0.98 * s + z);
        for (const x of [1, -1]) add(g, block(0.05, 0.05, 0.42, 0.03, x > 0 ? RED : AMBER, 0.5), 0.6 * x, 0.43, 0.98 * s);
      }
      const w = add(g, mesh(new T.PlaneGeometry(1.24, 1.14), "#5cb8e6", 0.2), 0, 0.02, 0);
      w.rotation.x = -Math.PI / 2;
      g.userData = { x: 0, z: 0 };
    } else if (word === "top") {
      add(g, mesh(clay((p) => Math.max(melt(0.16, ball(0, -0.1, 0, 1.24, 0.8, 1.2), ball(0.7, -0.05, 0.5, 0.6, 0.45, 0.5), ball(-0.75, -0.05, -0.3, 0.55, 0.42, 0.55))(p), p[1] - 0.69, -p[1]), [-1.4, -0.05, -1.36, 1.4, 0.84, 1.36], 0.06, () => col("#6fae62")), "", 0.95));
      for (const [x, y, z] of [[0.55, 0.52, 0.85], [-0.35, 0.42, 1.02], [0.98, 0.35, 0.55]]) for (let i = 0; i < 5; i++) add(g, mesh(new T.SphereGeometry(0.05, 10, 8), i ? CREAM : S.INK.glow, 0.6), x + (i ? Math.cos(i * 1.57) * 0.065 : 0), y + (i ? Math.sin(i * 1.57) * 0.065 : 0), z + (i ? 0 : 0.03));
      add(g, mesh(new T.CylinderGeometry(0.022, 0.022, 0.9, 10), CREAM, 0.6), 0.98, 0.75, 0.05);
      const f = new T.Shape();
      f.moveTo(0, 0.18); f.lineTo(0.42, 0); f.lineTo(0, -0.18); f.closePath();
      g.userData = { x: 0, z: 0, flag: add(g, mesh(new T.ExtrudeGeometry(f, { depth: 0.03, bevelEnabled: false }), RED, 0.6), 0.98, 1.02, 0.03) };
    } else if (word === "kit") {
      // An open box, and the tools stand in it.
      add(g, mesh(clay((p) => Math.max(box(0.5, 0.2, 0.27, 0.05)(p), -box(0.44, 0.3, 0.21, 0.03)([p[0], p[1] - 0.16, p[2]])), [-0.6, -0.28, -0.36, 0.6, 0.3, 0.36], 0.03, () => col("#2a6fbd")), "", 0.45), 0, 0.22, 0);
      const lid = add(g, block(0.5, 0.2, 0.03, 0.03, "#3b82d0", 0.45), 0, 0.56, -0.34);
      lid.rotation.x = -0.35;
      add(g, block(0.1, 0.05, 0.03, 0.025, S.INK.glow, 0.4), 0, 0.3, 0.29);
      const hammer = add(g, new T.Group(), -0.28, 0.5, 0), wrench = add(g, new T.Group(), 0.03, 0.5, 0.02), driver = add(g, new T.Group(), 0.3, 0.48, 0);
      add(hammer, mesh(new T.CylinderGeometry(0.035, 0.035, 0.6, 14), S.INK.wood, 0.7));
      add(hammer, block(0.15, 0.065, 0.065, 0.03, DARK, 0.4), 0, 0.32, 0);
      add(wrench, block(0.04, 0.26, 0.03, 0.025, STEEL, 0.3));
      add(wrench, mesh(new T.TorusGeometry(0.085, 0.04, 12, 24, Math.PI * 1.5), STEEL, 0.3), 0, 0.33, 0).rotation.z = Math.PI * 0.75;
      add(driver, mesh(new T.CylinderGeometry(0.02, 0.02, 0.4, 10), STEEL, 0.3));
      add(driver, mesh(clay(limb([0, 0.2, 0], [0, 0.38, 0], 0.062, 0.05), [-0.12, 0.08, -0.12, 0.12, 0.5, 0.12], 0.024, () => col(RED)), "", 0.4));
      hammer.rotation.z = 0.14;
      driver.rotation.z = -0.16;
      g.userData = { x: -0.98, z: 0.42, tools: [hammer, wrench, driver] };
    } else if (word === "sack") {
      add(g, mesh(clay(melt(0.09, ball(0, 0.42, 0, 0.44, 0.42, 0.42), ball(0.2, 0.2, 0.06, 0.26, 0.2, 0.3), ball(-0.2, 0.2, 0.04, 0.26, 0.2, 0.3), limb([0, 0.8, 0], [0, 0.9, 0], 0.12, 0.1), ball(0.05, 1.03, 0, 0.19, 0.1, 0.17)), [-0.56, -0.06, -0.52, 0.56, 1.22, 0.52], 0.042, () => col("#c79a62")), "", 0.95));
      add(g, mesh(new T.TorusGeometry(0.125, 0.032, 10, 28), RED, 0.6), 0, 0.9, 0).rotation.x = Math.PI / 2;
      const p = add(g, block(0.15, 0.13, 0.025, 0.02, "#7fae8f", 0.9), 0.14, 0.42, 0.42);
      p.rotation.set(-0.1, 0.32, 0.12);
      g.userData = { x: 0, z: -0.3, sack: true };
    } else if (word === "dock") {
      const water = add(g, mesh(new T.CylinderGeometry(1.6, 1.6, 0.03, 64), "#4aa8d8", 0.15), 0.1, 0.02, 0.1);
      for (let i = 0; i < 7; i++) add(g, block(0.62, 0.045, 0.13, 0.03, i % 2 ? "#b98350" : "#c99461", 0.85), 0, 0.25, (i - 3) * 0.285);
      for (const x of [1, -1]) for (const z of [-0.8, 0, 0.8]) { add(g, mesh(new T.CylinderGeometry(0.075, 0.075, 0.56, 16), "#8a5a34", 0.9), 0.62 * x, 0.24, z); add(g, mesh(new T.SphereGeometry(0.08, 16, 10), CREAM, 0.7), 0.62 * x, 0.52, z).scale.y = 0.5; }
      // The boat lies beside it and rocks.
      const boat = add(g, new T.Group(), -1.12, 0.12, 0.42);
      add(boat, mesh(clay((p) => Math.max(ball(0, 0.16, 0, 0.32, 0.32, 0.6)(p), p[1] - 0.17, -ball(0, 0.26, 0, 0.25, 0.24, 0.5)(p)), [-0.4, -0.24, -0.7, 0.4, 0.26, 0.7], 0.034, () => col(CREAM)), "", 0.5));
      add(boat, mesh(new T.CylinderGeometry(0.022, 0.022, 1.0, 10), S.INK.wood, 0.7), 0, 0.55, 0);
      const s = new T.Shape();
      s.moveTo(0.04, 0); s.lineTo(0.5, 0); s.lineTo(0.04, 0.72); s.closePath();
      add(boat, mesh(new T.ExtrudeGeometry(s, { depth: 0.025, bevelEnabled: false }), AMBER, 0.7), 0, 0.3, 0).rotation.y = Math.PI / 2 - 0.3;
      water.castShadow = false;
      g.userData = { x: 0.1, z: -0.1, boat };
    } else if (word === "bus") {
      add(g, block(0.4, 0.5, 0.86, 0.12, AMBER, 0.4), 0, 0.72, 0);
      add(g, block(0.41, 0.045, 0.87, 0.03, DARK, 0.6), 0, 0.52, 0);
      for (const s of [1, -1]) for (let i = 0; i < 4; i++) add(g, block(0.02, 0.15, 0.155, 0.03, GLASS, 0.15), 0.4 * s, 0.86, -0.6 + i * 0.4);
      add(g, block(0.31, 0.19, 0.03, 0.04, GLASS, 0.15), 0, 0.86, 0.85);
      add(g, block(0.24, 0.06, 0.03, 0.03, CREAM, 0.5), 0, 1.13, 0.84);
      add(g, block(0.42, 0.06, 0.05, 0.04, STEEL, 0.35), 0, 0.3, 0.86);
      for (const s of [1, -1]) add(g, mesh(new T.SphereGeometry(0.07, 18, 12), CREAM, 0.3), 0.26 * s, 0.44, 0.85).scale.z = 0.5;
      const wheels = [0.5, -0.5].flatMap((z) => [1, -1].map((s) => { const w = add(g, new T.Group(), 0.36 * s, 0.22, z); add(w, mesh(new T.TorusGeometry(0.15, 0.08, 14, 30), "#2a2a2e", 0.85)).rotation.y = Math.PI / 2; add(w, mesh(new T.CylinderGeometry(0.1, 0.1, 0.12, 6), CREAM, 0.4)).rotation.z = Math.PI / 2; return w; }));
      g.userData = { x: -0.62, z: -0.1, wheels };
    } else if (word === "log") {
      add(g, trunk(0.86, 0.26), 0, 0.6, 0).rotation.y = Math.PI / 2; // Across, so that both ends look out.
      g.userData = { x: 0, z: -0.34 };
    } else if (word === "hut") {
      add(g, mesh(new T.CylinderGeometry(0.5, 0.52, 0.74, 40), "#d9b483", 0.95), 0, 0.37, 0);
      add(g, block(0.17, 0.29, 0.05, 0.05, "#5a3a22", 0.9), 0.12, 0.29, 0.48).rotation.y = 0.24;
      // Straw, in three rings one over the other.
      for (const [r, y] of [[0.74, 0.86], [0.56, 1.08], [0.36, 1.3]]) { const c = add(g, mesh(new T.ConeGeometry(r, 0.44, 40), "#e3b754", 0.98), 0, y, 0); c.scale.y = 1; add(g, mesh(new T.TorusGeometry(r * 0.94, 0.035, 8, 40), "#c99a3a", 0.98), 0, y - 0.2, 0).rotation.x = Math.PI / 2; }
      add(g, mesh(new T.SphereGeometry(0.07, 16, 12), "#c99a3a", 0.9), 0, 1.53, 0);
      g.userData = { x: -0.84, z: 0.1, size: 0.86 };
    } else if (word === "mud") {
      add(g, mesh(clay(melt(0.16, ball(0, 0, 0, 0.98, 0.1, 0.86), ball(0.75, 0, 0.55, 0.4, 0.08, 0.34), ball(-0.7, 0, 0.6, 0.46, 0.09, 0.3), ball(-0.75, 0, -0.5, 0.36, 0.08, 0.3)), [-1.35, -0.02, -1.1, 1.35, 0.24, 1.15], 0.05, () => col(MUD)), "", 0.35));
      g.userData = { x: 0, z: 0.1, drops: Array.from({ length: 12 }, (_, i) => add(g, mesh(new T.SphereGeometry(0.05 + (i % 3) * 0.018, 10, 8), MUD, 0.5))) };
    } else {
      // A garage with a round roof, open in front, and a moon on it.
      const s = new T.Shape(), hole = new T.Path();
      s.moveTo(-0.88, 0); s.lineTo(-0.88, 0.95); s.absarc(0, 0.95, 0.88, Math.PI, 0, true); s.lineTo(0.88, 0); s.closePath();
      hole.moveTo(-0.7, 0); hole.lineTo(0.7, 0); hole.lineTo(0.7, 0.93); hole.absarc(0, 0.93, 0.7, 0, Math.PI, false); hole.closePath();
      s.holes.push(hole);
      add(g, mesh(new T.ExtrudeGeometry(s, { depth: 1.0, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3, curveSegments: 28 }), "#5d79b4", 0.6), 0, 0, -0.9);
      const m = new T.Shape();
      m.absarc(0, 0, 0.13, 0.9, 5.4, false); m.absarc(0.07, 0, 0.1, 5.0, 1.3, true);
      add(g, mesh(new T.ExtrudeGeometry(m, { depth: 0.03, bevelEnabled: false, curveSegments: 20 }), S.INK.glow, 0.4), 0, 1.72, 0.14);
      g.userData = { x: 0, z: -0.15 };
    }
    return g;
  }
  function truck() {
    const g = new T.Group(), all = add(g, new T.Group()), glow = (geometry, color) => new T.Mesh(geometry, new T.MeshBasicMaterial({ color }));
    add(all, block(0.36, 0.09, 0.74, 0.06, DARK, 0.6), 0, 0.29, -0.02);
    // The cab, with eyes in the window and a smile under it.
    const cab = add(all, new T.Group(), 0, 0, 0.44);
    add(cab, block(0.44, 0.4, 0.33, 0.14, RED, 0.34), 0, 0.72, 0);
    add(cab, block(0.45, 0.17, 0.2, 0.09, RED, 0.34), 0, 0.44, 0.24);
    add(cab, block(0.36, 0.19, 0.05, 0.05, GLASS, 0.15), 0, 0.84, 0.3);
    const eyes = [1, -1].map((s) => {
      const e = add(cab, new T.Group(), 0.155 * s, 0.84, 0.352), open = add(e, new T.Group());
      add(open, glow(new T.SphereGeometry(0.1, 22, 16), "#ffffff")).scale.set(1, 1.15, 0.18);
      const pupil = add(open, glow(new T.SphereGeometry(0.05, 16, 12), "#2b1c16"), -0.012 * s, -0.01, 0.014);
      pupil.scale.set(1, 1.15, 0.18);
      add(open, glow(new T.SphereGeometry(0.016, 8, 6), "#ffffff"), 0.012 - 0.012 * s, 0.025, 0.026);
      const shut = add(e, glow(new T.TorusGeometry(0.085, 0.014, 8, 18, Math.PI), "#ffffff"), 0, 0.02, 0.004);
      shut.rotation.z = Math.PI;
      return { open, shut, pupil };
    });
    const lights = [1, -1].map((s) => { const l = add(cab, mesh(new T.SphereGeometry(0.075, 18, 12), S.INK.glow, 0.3), 0.32 * s, 0.47, 0.42); l.scale.z = 0.5; l.material.emissive = col(S.INK.glow); return l; });
    const smile = add(cab, mesh(new T.TorusGeometry(0.13, 0.02, 10, 24, Math.PI * 0.8), "#4a1610", 0.6), 0, 0.52, 0.435);
    smile.rotation.z = Math.PI * 1.1;
    add(cab, block(0.47, 0.055, 0.06, 0.045, STEEL, 0.35), 0, 0.29, 0.44);
    for (const s of [1, -1]) add(cab, mesh(new T.SphereGeometry(0.04, 14, 10), AMBER, 0.4), 0.2 * s, 1.14, 0.1);
    // The bed turns on its back edge; what it carries slides out when it tips.
    const bed = add(all, new T.Group(), 0, 0.42, -0.74);
    add(bed, block(0.46, 0.045, 0.42, 0.035, AMBER, 0.42), 0, 0.03, 0.42);
    for (const s of [1, -1]) add(bed, block(0.04, 0.2, 0.42, 0.035, AMBER, 0.42), 0.43 * s, 0.22, 0.42);
    add(bed, block(0.46, 0.27, 0.04, 0.035, AMBER, 0.42), 0, 0.28, 0.82);
    const load = [[-0.2, 0.2], [0.18, 0.18], [0, 0.44], [-0.2, 0.62], [0.2, 0.62]].map(([x, z], i) => add(bed, mesh(new T.SphereGeometry(0.16, 22, 16), ["#2a6fbd", GREEN, S.INK.glow, RED, "#2a6fbd"][i], 0.45), x, 0.2, z));
    const wheels = [];
    for (const z of [0.5, -0.46]) for (const s of [1, -1]) {
      const w = add(all, new T.Group(), 0.42 * s, 0.22, z), tire = add(w, mesh(new T.TorusGeometry(0.15, 0.08, 14, 30), "#2a2a2e", 0.85)), hub = add(w, mesh(new T.CylinderGeometry(0.1, 0.1, 0.12, 6), CREAM, 0.4));
      tire.rotation.y = Math.PI / 2;
      hub.rotation.z = Math.PI / 2;
      wheels.push(w);
    }
    const spots = add(all, dirt([[0.3, 0.52, 0.7, 0.1], [-0.28, 0.62, 0.78, 0.08], [0.45, 0.78, 0.4, 0.09], [-0.45, 0.6, 0.35, 0.1], [0.46, 0.62, -0.3, 0.1], [-0.46, 0.66, -0.45, 0.09], [0.05, 0.42, 0.9, 0.09]]));
    const places = {};
    const flat = (p) => [...p.all, p.bed, p.eyes], now = flat(POSES.stand), speed = now.map(() => 0);
    const me = { group: g, head: cab, pose: "stand", t: 0, look: 0, lookNow: 0, hop: 0, blink: 2, joy: 0, clock: 0, roll: 0, onbeat: null, prop: {}, places };
    // Each place is made when it is first needed.
    me.do = (pose) => { if (pose !== "stand" && !places[pose]) { const p = (places[pose] = place(pose)); add(g, p, p.userData.x, 0, p.userData.z); me.prop[pose] = 0; } me.pose = pose; me.t = 0; me.beat = 0; };
    me.snap = (pose) => { me.do(pose); flat(POSES[pose]).forEach((v, i) => ((now[i] = v), (speed[i] = 0))); for (const k in me.prop) me.prop[k] = +(k === pose); me.t = pose === "gap" ? 0.3 : 1.2; };
    me.step = (dt, calm) => {
      me.t += dt;
      me.clock += dt;
      const to = flat(POSES[me.pose]), k = calm ? 0.3 : 1;
      // Heavy: the springs of a truck.
      for (let s = 0, n = Math.ceil(dt / 0.012); s < n; s++) { const h = dt / n; now.forEach((v, i) => { speed[i] += ((to[i] - v) * 70 - speed[i] * 10) * h; now[i] += speed[i] * h; }); }
      const [x, y, z, nose, lean, up, eye] = now, sip = me.pose === "sip" && me.t > 0.5 ? Math.max(0, Math.sin((me.t - 0.5) * 9)) : 0, slow = Math.sin(me.clock * (eye > 0.3 ? 5 : 1.4)) * (eye > 0.3 ? 0.004 : 0.012);
      me.hop = Math.max(0, me.hop - dt / 0.5);
      me.joy = Math.max(0, me.joy - dt);
      me.lookNow += (me.look - me.lookNow) * Math.min(1, dt * 6);
      if (me.pose === "tip" && me.t > 0.55 && !me.beat) { me.beat = 1; me.onbeat?.(); }
      if (me.pose === "pit" && me.t > 0.3 && !me.beat) { me.beat = 1; me.onbeat?.(); }
      if (sip && Math.floor((me.t - 0.5) * 9 / (Math.PI * 2)) >= me.beat) { me.beat++; me.onbeat?.(); }
      // Over the gap he goes: he runs up, flies, lands, and is back for another go.
      const go = me.pose === "gap" && me.t > 0.5 ? ((me.t - 0.5) % 3) / 3 : 0, fly = soft(0.02, 0.34, go) - soft(0.62, 0.95, go), air = go < 0.34 ? Math.sin(Math.PI * clamp((go - 0.02) / 0.32, 0, 1)) : go > 0.62 ? Math.sin(Math.PI * clamp((go - 0.62) / 0.33, 0, 1)) : 0;
      const tick = me.pose === "gap" ? +(go > 0.33) : LAID.includes(me.pose) ? +(me.t > 0.62) : ["top", "dock", "bus", "hut"].includes(me.pose) ? +(me.t > 0.4) : me.pose === "mud" ? Math.floor(me.t / 0.7) : me.pose === "kit" ? Math.min(3, Math.floor(me.t / 0.4)) : 0;
      if (tick > me.beat && !["tip", "pit", "sip"].includes(me.pose)) { me.beat = tick; me.onbeat?.(); }
      const laid = LAID.includes(me.pose) ? soft(0.25, 0.62, me.t) : 0;
      g.position.y = Math.sin(Math.PI * me.hop) * 0.26 * k;
      all.position.set(x, y + slow + air * 0.5 - (laid > 0.98 ? Math.exp(-(me.t - 0.62) * 5) * 0.06 : 0), z + fly * 1.2);
      all.rotation.set(nose - (air ? Math.cos(Math.PI * clamp((go - 0.02) / 0.32, 0, 1)) * 0.22 * (go < 0.34 ? 1 : 0) : 0), 0, lean + (me.joy ? Math.sin(me.clock * 13) * 0.035 * k : 0));
      cab.rotation.set(0, me.lookNow * 0.4, 0);
      cab.scale.set(1 + sip * 0.03, 1 + sip * 0.02 + slow, 1);
      bed.rotation.x = up;
      // Out they roll, one after the other, and lie on the heap.
      load.forEach((b, i) => {
        const f = me.pose === "tip" ? clamp((me.t - 0.45 - i * 0.13) / 0.55, 0, 1) : 0, q = [[-0.2, 0.2], [0.18, 0.18], [0, 0.44], [-0.2, 0.62], [0.2, 0.62]][i];
        b.position.set(q[0], 0.2 - f * f * 0.1, mix(q[1], -0.34 - i * 0.05, f));
        b.visible = f < 0.98 && !LAID.includes(me.pose);
      });
      me.blink -= dt;
      if (me.blink < -0.13) me.blink = 2.4 + Math.random() * 2.6;
      const wide = clamp(eye, 0, 1) * (me.blink < 0 ? 0.08 : 1);
      eyes.forEach((e) => { e.open.visible = wide > 0.2; e.open.scale.y = Math.max(0.2, wide); e.shut.visible = !e.open.visible; e.pupil.position.x = me.lookNow * 0.08; });
      lights.forEach((l) => (l.material.emissiveIntensity = eye < 0.3 ? 0 : 0.5 + (me.joy ? 0.4 * Math.sin(me.clock * 12) : 0)));
      const spin = me.pose === "mud" && !me.still ? me.clock * 14 * k : 0;
      wheels.forEach((w) => (w.rotation.x = me.roll + spin));
      spots.visible = me.pose === "mud";
      if (places.mud) splash(places.mud.userData.drops, me.pose === "mud" ? me.t : -1);
      for (const n in me.prop) {
        me.prop[n] += ((me.pose === n) - me.prop[n]) * Math.min(1, dt * 8);
        places[n].visible = me.prop[n] > 0.02;
        places[n].scale.setScalar(Math.max(0.001, me.prop[n]) * (places[n].userData.size || 1));
      }
      for (const n of LAID) if (places[n]) places[n].position.y = me.pose === n ? 0.5 + (1 - laid) * 1.1 : 0.5; // It comes down onto the bed.
      const { bus, top, dock, kit } = places;
      if (bus) { bus.position.z = -0.1 - (1 - soft(0, 0.7, me.t)) * 1.4; bus.userData.wheels.forEach((w) => (w.rotation.x = bus.position.z * 5)); } // It drives up beside him.
      if (top) top.userData.flag.rotation.y = Math.sin(me.clock * 3) * 0.25;
      if (dock) { dock.userData.boat.rotation.z = Math.sin(me.clock * 1.7) * 0.07; dock.userData.boat.position.y = 0.12 + Math.sin(me.clock * 1.3) * 0.02; }
      kit?.userData.tools.forEach((o, i) => { o.position.y = 0.48 + (me.pose === "kit" ? Math.sin(Math.PI * clamp((me.t - 0.3 - i * 0.35) / 0.4, 0, 1)) * 0.3 : 0); });
      if (places.sip) places.sip.userData.drop.position.y = 0.98 + sip * 0.05;
    };
    me.step(0);
    return me;
  }
  // The small town behind him. Its windows light up when a word was read.
  function town() {
    const g = new T.Group(), panes = [];
    const house = (x, w, h, wall, roof) => {
      const b = add(g, new T.Group(), x, 0, -3.1), r = new T.Shape();
      add(b, block(w / 2, h / 2, 0.35, 0.05, wall, 0.8), 0, h / 2, 0);
      r.moveTo(-w / 2 - 0.12, 0); r.lineTo(0, w * 0.52); r.lineTo(w / 2 + 0.12, 0); r.closePath();
      add(b, mesh(new T.ExtrudeGeometry(r, { depth: 0.8, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 }), roof, 0.8), 0, h, -0.4);
      for (let y = h - 0.42; y > 1.1; y -= 0.62) for (const s of [-1, 1]) { const p = add(b, block(w * 0.13, 0.15, 0.02, 0.02, "#6f7f8c", 0.4), s * w * 0.23, y, 0.36); p.material.emissive = col(S.INK.glow); p.material.emissiveIntensity = 0; panes.push(p); }
    };
    house(-2.45, 1.15, 2.5, "#dfa983", "#b5654a");
    house(-1.35, 0.85, 1.9, "#a9bdb4", "#6f8f8c");
    house(2.3, 1.25, 2.2, "#e3bf86", "#7d8fae");
    for (const [x, h, r] of [[1.28, 1.75, 0.4], [3.2, 1.6, 0.45]]) {
      add(g, mesh(new T.CylinderGeometry(0.06, 0.08, h, 14), S.INK.wood, 0.8), x, h / 2, -2.9);
      add(g, mesh(clay(melt(0.1, ball(0, 0, 0, r), ball(r * 0.6, -r * 0.35, 0, r * 0.65), ball(-r * 0.6, -r * 0.3, 0.05, r * 0.68)), [-r * 1.5, -r * 1.3, -r * 1.2, r * 1.5, r * 1.2, r * 1.2], 0.05, () => col("#8fae7a")), "", 0.9), x, h, -2.9);
    }
    let lit = 0;
    return { group: g, step(dt, run) { lit += ((run ? 1 : 0) - lit) * Math.min(1, dt * 3); panes.forEach((p, i) => (p.material.emissiveIntensity = 1.1 * clamp(lit * 1.6 - i * 0.05, 0, 1))); } };
  }
  S.truck = truck;
  S.town = town;
  S.truck.POSES = POSES;
  Object.assign(S.truck, { place, trunk, dirt, splash });
  if (typeof module === "object") module.exports = S;
})(typeof window === "object" ? window : globalThis);
