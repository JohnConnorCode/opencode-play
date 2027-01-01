/* Bolt the robot, for the lesson (lesson.js). He moves like the pup in lesson-scene.js: do(word), snap(word), step(dt).
   For every word that was read, one more part is bolted on (parts). Drawn without a browser by scripts/preview-pup.cjs. */
(function (root) {
  "use strict";
  const S = root.LessonScene || require("./lesson-scene.js"), { T, mesh, clay, melt, limb, ball, soft, mix, clamp, col } = S;
  const BLUE = "#6fa8cb", DARK = "#3d4c57", AMBER = "#f0a32f", RED = "#d9432f", SCREEN = "#1d2b36", LIGHT = "#bff4ff", CREAM = "#fff0d6";
  // A box with round edges.
  const box = (x, y, z, r) => (p) => { const q = [Math.abs(p[0]) - x + r, Math.abs(p[1]) - y + r, Math.abs(p[2]) - z + r]; return Math.hypot(...q.map((v) => Math.max(v, 0))) + Math.min(0, Math.max(...q)) - r; };
  // all: x, y, z of his feet, leaning forward, leaning to a side. body: how far down, bent forward. arms: up, out, elbow. legs: up, knee.
  const POSES = {
    stand: { all: [0, 0, 0, 0, 0], body: [0, 0], head: [0, 0, 0], left: [0.05, 0.16, -0.25], right: [0.05, 0.16, -0.25], legs: [0, 0, 0, 0], eyes: 1 },
    sit: { all: [0, 0, -0.25, 0, 0], body: [0.4, -0.06], head: [0, 0, 0], left: [-0.5, 0.2, -0.3], right: [-0.5, 0.2, -0.3], legs: [-1.5, 0.05, -1.5, 0.05], eyes: 1 },
    nap: { all: [0.92, 0.42, 0.1, 0, 1.5], body: [0, 0.12], head: [0.12, 0, 0.12], left: [-1.5, -0.1, -0.5], right: [-0.5, 0.05, -0.7], legs: [-0.35, 0.7, -0.6, 0.9], eyes: 0 },
    tip: { all: [-0.2, 0.02, 0, 0, -0.44], body: [0, 0], head: [0, 0, 0.3], left: [0, 1.25, -0.1], right: [0, 1.5, -0.1], legs: [0, 0, -0.75, 0.9], eyes: 1 },
    tap: { all: [0.16, 0, -0.1, 0, 0], body: [0, 0.08], head: [0.16, 0.22, 0], left: [0.1, 0.2, -0.3], right: [-0.95, 0.02, -0.5], legs: [0, 0, 0, 0], eyes: 1 },
    pop: { all: [0.1, 0, -0.1, 0, 0], body: [0, -0.06], head: [-0.16, -0.3, 0.06], left: [-0.5, 0.75, -0.5], right: [-2.1, 0.42, -0.3], legs: [0, 0, 0, 0], eyes: 1 },
    kick: { all: [0.1, 0, -0.2, 0, 0.12], body: [0, -0.16], head: [0.1, -0.1, 0], left: [0.6, 0.6, -0.4], right: [0.75, 0.5, -0.4], legs: [0.16, 0, -1.15, 0.12], eyes: 1 },
    pick: { all: [0.3, 0, -0.05, 0, 0], body: [0, -0.04], head: [-0.2, -0.4, 0], left: [0.05, 0.2, -0.3], right: [-1.95, 0.32, -0.2], legs: [0, 0, 0, 0], eyes: 1 },
    pack: { all: [0, 0, -0.35, 0, 0], body: [0, 0.3], head: [0.24, 0, 0], left: [-0.85, -0.02, -0.35], right: [-1.0, -0.02, -0.4], legs: [0, 0, 0, 0], eyes: 1 },
    dig: { all: [0.12, 0, -0.2, 0, 0], body: [0, 0.26], head: [0.2, 0, 0], left: [-0.75, -0.3, -0.9], right: [-1.15, -0.12, -0.5], legs: [0, 0, 0, 0], eyes: 1 },
    nod: { all: [0, 0, 0, 0, 0], body: [0, 0], head: [0, 0, 0], left: [0.05, 0.16, -0.25], right: [0.05, 0.16, -0.25], legs: [0, 0, 0, 0], eyes: 1 },
    cog: { all: [0, 0, -0.15, 0, 0], body: [0, -0.04], head: [0.06, 0, 0], left: [-1.1, 0.12, -0.4], right: [-1.1, 0.12, -0.4], legs: [0, 0, 0, 0], eyes: 1 },
    tin: { all: [0, 0, -0.1, 0, 0], body: [0, -0.04], head: [0.12, 0, 0], left: [-1.05, -0.22, -0.4], right: [-1.05, -0.22, -0.4], legs: [0, 0, 0, 0], eyes: 1 },
    hop: { all: [0, 0, 0, 0, 0], body: [0, -0.04], head: [-0.12, 0, 0], left: [-0.5, 0.95, -0.5], right: [-0.5, 0.95, -0.5], legs: [-0.95, 1.5, -0.95, 1.5], eyes: 1 },
    run: { all: [0, 0, 0, 0.16, 0], body: [0, 0.08], head: [-0.14, 0, 0], left: [0.95, 0.12, -1.35], right: [-0.95, 0.12, -1.35], legs: [-1.0, 0.45, 0.75, 0.95], eyes: 1 },
    hug: { all: [0, 0, -0.15, 0, 0], body: [0, 0.03], head: [0.14, 0, 0.18], left: [-1.0, -0.36, -0.85], right: [-1.0, -0.36, -0.85], legs: [0, 0, 0, 0], eyes: 0 },
    red: { all: [0, 0, 0, 0, 0], body: [0, -0.04], head: [-0.05, 0, 0], left: [-0.35, 0.95, -0.35], right: [-0.35, 0.95, -0.35], legs: [0, 0, 0, 0], eyes: 1 },
    bell: { all: [0.1, 0, -0.05, 0, 0], body: [0, -0.03], head: [-0.06, -0.24, 0], left: [0.05, 0.2, -0.3], right: [-2.0, 0.5, -0.35], legs: [0, 0, 0, 0], eyes: 1 },
  };
  function robot(TIN = BLUE) { // Any colour: Tock in the book is another one than Bolt.
    const g = new T.Group(), all = new T.Group(), add = (to, m, x = 0, y = 0, z = 0) => (m.position.set(x, y, z), to.add(m), m);
    const steel = (geometry, color, rough = 0.32) => { const m = mesh(geometry, color, rough); m.material.metalness = 0.12; return m; };
    const lamp = (r, color) => { const m = mesh(new T.SphereGeometry(r, 20, 14), color, 0.25); m.material.emissive = col(color); m.material.emissiveIntensity = 0.5; return m; };
    g.add(all);
    const body = add(all, new T.Group(), 0, 0.86, 0), head = add(body, new T.Group(), 0, 0.46, 0);
    const tins = [], tinned = (m) => (tins.push(m), m); // What turns red for "red".
    add(body, tinned(steel(clay(box(0.36, 0.34, 0.27, 0.14), [-0.46, -0.44, -0.38, 0.46, 0.44, 0.38], 0.034, () => col(TIN)), "", 0.32)));
    add(body, steel(clay(box(0.24, 0.2, 0.05, 0.05), [-0.32, -0.28, -0.12, 0.32, 0.28, 0.12], 0.026, () => col(CREAM)), "", 0.5), 0, 0, 0.25);
    add(body, steel(new T.CylinderGeometry(0.13, 0.15, 0.16, 28), DARK, 0.5), 0, 0.38, 0);
    add(body, steel(new T.CylinderGeometry(0.24, 0.2, 0.12, 28), DARK, 0.5), 0, -0.37, 0);
    // Head: a round tin with a dark screen; the eyes are lights on it.
    add(head, tinned(steel(clay(box(0.42, 0.31, 0.32, 0.17), [-0.52, -0.42, -0.42, 0.52, 0.42, 0.42], 0.036, () => col(TIN)), "", 0.32)), 0, 0.28, 0);
    add(head, steel(clay(box(0.33, 0.215, 0.06, 0.055), [-0.42, -0.32, -0.12, 0.42, 0.32, 0.12], 0.026, () => col(SCREEN)), "", 0.16), 0, 0.27, 0.285);
    const glow = (geometry) => new T.Mesh(geometry, new T.MeshBasicMaterial({ color: LIGHT }));
    const eyes = [1, -1].map((s) => {
      const e = add(head, new T.Group(), 0.145 * s, 0.31, 0.348), open = add(e, new T.Group());
      add(open, glow(new T.SphereGeometry(0.072, 22, 16))).scale.set(0.92, 1.12, 0.2);
      add(open, new T.Mesh(new T.SphereGeometry(0.034, 16, 12), new T.MeshBasicMaterial({ color: SCREEN })), 0, -0.004, 0.012).scale.set(1, 1.15, 0.2);
      const shut = add(e, glow(new T.TorusGeometry(0.064, 0.013, 8, 16, Math.PI)), 0, 0.012, 0.002);
      shut.rotation.z = Math.PI;
      return { open, shut };
    });
    const smile = add(head, glow(new T.TorusGeometry(0.075, 0.012, 8, 20, Math.PI * 0.8)), 0, 0.215, 0.35);
    smile.rotation.z = Math.PI * 1.1;
    // Arms and legs: dark tubes, amber hands and feet.
    const tube = (long, r) => mesh(clay(limb([0, 0, 0], [0, -long, 0], r), [-r - 0.05, -long - r - 0.05, -r - 0.05, r + 0.05, r + 0.05, r + 0.05], 0.028, () => col(DARK)), "", 0.55);
    const hand = () => steel(clay(melt(0.03, ball(0, 0, 0, 0.1), limb([0.055, -0.05, 0.02], [0.07, -0.17, 0.03], 0.04), limb([-0.055, -0.05, 0.02], [-0.07, -0.17, 0.03], 0.04)), [-0.18, -0.26, -0.16, 0.18, 0.16, 0.16], 0.024, () => col(AMBER)), "", 0.4);
    const arms = [1, -1].map((s) => {
      const top = add(body, new T.Group(), 0.42 * s, 0.2, 0);
      add(top, tinned(steel(new T.SphereGeometry(0.115, 22, 16), TIN)));
      add(top, tube(0.25, 0.066), 0.02 * s);
      const low = add(top, new T.Group(), 0.02 * s, -0.27, 0);
      add(low, tube(0.18, 0.06));
      add(low, hand(), 0, -0.25, 0);
      return { top, low, s };
    });
    const legs = [1, -1].map((s) => {
      const top = add(all, new T.Group(), 0.19 * s, 0.5, 0);
      add(top, tube(0.19, 0.08));
      const low = add(top, new T.Group(), 0, -0.2, 0);
      add(low, tube(0.12, 0.074));
      add(low, steel(clay(box(0.15, 0.085, 0.2, 0.075), [-0.22, -0.16, -0.28, 0.22, 0.16, 0.28], 0.028, () => col(AMBER)), "", 0.4), 0, -0.21, 0.05);
      return { top, low };
    });
    // The parts, in the order he earns them.
    const parts = [new T.Group(), new T.Group(), new T.Group(), new T.Group(), new T.Group()], [bolts, lights, caps, mast, blades] = parts;
    for (const s of [1, -1]) {
      add(bolts, steel(new T.CylinderGeometry(0.12, 0.12, 0.09, 28), AMBER, 0.35), 0.44 * s, 0.28, 0).rotation.z = Math.PI / 2;
      add(bolts, steel(new T.CylinderGeometry(0.055, 0.055, 0.07, 6), RED, 0.4), 0.5 * s, 0.28, 0).rotation.z = Math.PI / 2;
    }
    const dots = [RED, S.INK.glow, "#3a9d6a"].map((c, i) => add(lights, lamp(0.048, c), -0.13 + i * 0.13, 0.07, 0.305));
    add(lights, steel(new T.CylinderGeometry(0.075, 0.075, 0.03, 28), DARK, 0.4), 0, -0.09, 0.305).rotation.x = Math.PI / 2;
    const needle = add(lights, mesh(new T.BoxGeometry(0.014, 0.08, 0.012), RED, 0.4), 0, -0.09, 0.327);
    for (const s of [1, -1]) { const c = add(caps, steel(new T.SphereGeometry(0.17, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.46), RED, 0.34), 0.43 * s, 0.2, 0); c.rotation.z = -0.75 * s; c.material.side = T.DoubleSide; }
    add(mast, steel(new T.CylinderGeometry(0.022, 0.03, 0.2, 14), DARK, 0.4), 0, 0.66, 0);
    const bulb = add(mast, lamp(0.062, S.INK.glow), 0, 0.77, 0);
    for (const s of [0, 1, 2]) { const b = add(blades, new T.Group(), 0, 0.85, 0); b.rotation.y = (s * Math.PI * 2) / 3; const f = add(b, steel(clay(box(0.15, 0.018, 0.055, 0.018), [-0.2, -0.06, -0.1, 0.2, 0.06, 0.1], 0.02, () => col(RED)), "", 0.4), 0.17, 0, 0); f.rotation.x = 0.35; }
    add(blades, steel(new T.SphereGeometry(0.04, 16, 12), AMBER, 0.35), 0, 0.855, 0);
    head.add(bolts, mast, blades);
    body.add(lights, caps);
    // What a word needs.
    const post = add(g, new T.Group(), -0.34, 0, 0.62), can = add(g, new T.Group()), pillow = add(g, mesh(clay(ball(0, 0, 0, 0.36, 0.13, 0.3), [-0.44, -0.2, -0.38, 0.44, 0.2, 0.38], 0.036, () => col(CREAM)), "", 0.85), -0.62, 0.1, 0.12);
    add(post, steel(new T.CylinderGeometry(0.24, 0.27, 0.07, 32), DARK, 0.5), 0, 0.035, 0);
    add(post, steel(new T.CylinderGeometry(0.07, 0.08, 0.5, 20), TIN), 0, 0.3, 0);
    add(post, steel(new T.CylinderGeometry(0.2, 0.17, 0.1, 32), DARK, 0.5), 0, 0.58, 0);
    const knob = add(post, lamp(0.155, RED), 0, 0.63, 0);
    knob.scale.y = 0.62;
    const metal = "#d6dfe3";
    add(can, steel(new T.CylinderGeometry(0.23, 0.23, 0.46, 40), metal, 0.2));
    add(can, steel(new T.CylinderGeometry(0.234, 0.234, 0.25, 40), "#3a9d6a", 0.55));
    for (const y of [-0.23, -0.165, 0.165, 0.23]) add(can, steel(new T.TorusGeometry(0.23, 0.014, 8, 40), metal, 0.2), 0, y, 0).rotation.x = Math.PI / 2;
    // Later words. A balloon and what is left of it; a ball; a tree with one apple within reach; a bag; a spade in sand; a cog.
    const { air, bang } = { air: add(g, new T.Group()), bang: add(g, new T.Group()) }, foot = add(g, new T.Group()), tree = add(g, new T.Group(), -0.95, 0, 0.1), bag = add(g, new T.Group(), 0, 0, 0.62), bed = add(g, new T.Group(), -0.24, 0, 0.5), wheel = add(g, new T.Group()), hold = new T.Vector3();
    const skin = add(air, mesh(clay(melt(0.05, ball(0, 0, 0, 0.32, 0.37, 0.32), ball(0, -0.38, 0, 0.045)), [-0.4, -0.5, -0.4, 0.4, 0.46, 0.4], 0.034, () => col(RED)), "", 0.22));
    add(air, mesh(new T.CylinderGeometry(0.008, 0.008, 0.36, 6), CREAM, 0.8), 0, -0.58, 0);
    const star = new T.Shape();
    for (let i = 0; i < 22; i++) { const a = (i / 22) * Math.PI * 2, d = i % 2 ? 0.27 : i % 4 ? 0.44 : 0.52, q = [Math.cos(a) * d, Math.sin(a) * d]; i ? star.lineTo(...q) : star.moveTo(...q); }
    star.closePath();
    const flash = add(bang, new T.Mesh(new T.ExtrudeGeometry(star, { depth: 0.03, bevelEnabled: false }), new T.MeshBasicMaterial({ color: col(S.INK.glow) }))), core = add(bang, new T.Mesh(new T.ExtrudeGeometry(star, { depth: 0.03, bevelEnabled: false }), new T.MeshBasicMaterial({ color: "#ffffff" })), 0, 0, 0.03);
    core.scale.setScalar(0.55);
    const bits = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const b = add(bang, mesh(clay(ball(0, 0, 0, 0.1, 0.055, 0.03), [-0.14, -0.1, -0.07, 0.14, 0.1, 0.07], 0.024, () => col(RED)), "", 0.3)); b.rotation.z = i * 0.8; return b; });
    const kicked = add(foot, mesh(new T.SphereGeometry(0.2, 28, 20), CREAM, 0.4));
    for (const [x, y, z] of [[0, 0, 1], [0.9, 0.2, 0.3], [-0.9, 0.2, 0.3], [0, 0.95, 0.2], [0, -0.9, 0.4], [0.5, 0.5, -0.7], [-0.5, -0.4, -0.75]]) { const d = Math.hypot(x, y, z), p = add(kicked, mesh(new T.SphereGeometry(0.07, 14, 10), DARK, 0.4), (x / d) * 0.155, (y / d) * 0.155, (z / d) * 0.155); p.castShadow = false; }
    add(tree, mesh(clay(limb([0, 0, 0], [0, 1.2, 0], 0.09, 0.07), [-0.16, -0.02, -0.16, 0.16, 1.32, 0.16], 0.04, () => col("#8a5a34")), "", 0.9));
    add(tree, mesh(clay(melt(0.1, ball(0, 1.62, 0, 0.44, 0.4, 0.4), ball(0.26, 1.4, 0.05, 0.3), ball(-0.26, 1.42, 0, 0.3), ball(0, 1.9, -0.02, 0.26)), [-0.66, 1, -0.5, 0.66, 2.24, 0.5], 0.046, () => col("#4f9a57")), "", 0.9));
    const fruit = () => { const a = new T.Group(); add(a, mesh(new T.SphereGeometry(0.1, 20, 14), RED, 0.3)); add(a, mesh(new T.CylinderGeometry(0.012, 0.012, 0.08, 6), "#6b4226", 0.8), 0, 0.12, 0); return a; };
    for (const [x, y, z] of [[-0.2, 1.72, 0.37], [0.12, 1.88, 0.27], [-0.38, 1.4, 0.24]]) add(tree, fruit(), x, y, z);
    const apple = add(g, fruit());
    // The bag stands open; three things go in, one after the other.
    add(bag, steel(clay((p) => Math.max(box(0.46, 0.22, 0.26, 0.08)(p), -box(0.4, 0.3, 0.2, 0.05)([p[0], p[1] - 0.16, p[2]])), [-0.56, -0.3, -0.36, 0.56, 0.32, 0.36], 0.03, () => col(AMBER)), "", 0.7), 0, 0.23, 0);
    for (const s of [1, -1]) { const h = add(bag, mesh(new T.TorusGeometry(0.16, 0.026, 10, 24, Math.PI), "#8a5a34", 0.7), 0, 0.43, 0.24 * s); h.rotation.x = 0.35 * s; }
    const goods = [mesh(new T.SphereGeometry(0.13, 22, 16), RED, 0.4), mesh(clay(box(0.12, 0.12, 0.12, 0.03), [-0.18, -0.18, -0.18, 0.18, 0.18, 0.18], 0.026, () => col("#3a9d6a")), "", 0.5), mesh(new T.CylinderGeometry(0.09, 0.09, 0.26, 24), "#2a6fbd", 0.4)];
    goods.forEach((x) => bag.add(x));
    add(bed, mesh(clay(melt(0.1, ball(0, 0, 0.05, 0.42, 0.17, 0.32), ball(0.44, 0, -0.05, 0.28, 0.3, 0.26)), [-0.56, -0.02, -0.4, 0.84, 0.42, 0.5], 0.036, () => col("#e8c078")), "", 0.95));
    const spade = add(g, new T.Group()), lump = add(spade, mesh(new T.SphereGeometry(0.12, 18, 12), "#e8c078", 0.95), 0, -0.56, 0.05);
    lump.scale.set(1, 0.8, 0.6);
    add(spade, mesh(new T.CylinderGeometry(0.03, 0.03, 0.86, 14), S.INK.wood, 0.7));
    add(spade, mesh(clay(limb([-0.11, 0, 0], [0.11, 0, 0], 0.035), [-0.18, -0.06, -0.06, 0.18, 0.06, 0.06], 0.02, () => col(RED)), "", 0.5), 0, 0.44, 0);
    add(spade, steel(clay(box(0.15, 0.2, 0.025, 0.025), [-0.2, -0.26, -0.08, 0.2, 0.26, 0.08], 0.022, () => col(RED)), "", 0.35), 0, -0.56, 0);
    const teeth = new T.Shape(), hole = new T.Path();
    for (let i = 0; i < 40; i++) { const a = ((i + 0.5) / 40) * Math.PI * 2, d = i % 4 < 2 ? 0.41 : 0.31, q = [Math.cos(a) * d, Math.sin(a) * d]; i ? teeth.lineTo(...q) : teeth.moveTo(...q); }
    teeth.closePath();
    hole.absarc(0, 0, 0.11, 0, Math.PI * 2, true);
    teeth.holes.push(hole);
    add(wheel, steel(new T.ExtrudeGeometry(teeth, { depth: 0.11, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.018, bevelSegments: 3, curveSegments: 28 }), AMBER, 0.35), 0, 0, -0.055);
    add(wheel, steel(new T.TorusGeometry(0.2, 0.022, 10, 40), "#c9781c", 0.4), 0, 0, 0.075);
    // A box to hop over, a bear, a bell for his hand, clouds behind him.
    const crate = add(g, steel(clay(box(0.42, 0.1, 0.2, 0.05), [-0.5, -0.18, -0.28, 0.5, 0.18, 0.28], 0.03, () => col(AMBER)), "", 0.6), 0, 0.1, 0.04), bear = add(g, new T.Group(), 0, 0.98, 0.5), ring = add(g, new T.Group()), cloud = S.dust();
    g.add(cloud.group);
    add(ring, steel(new T.LatheGeometry([[0, -0.4], [0.17, -0.42], [0.25, -0.44], [0.27, -0.42], [0.2, -0.32], [0.155, -0.16], [0.11, -0.07], [0, -0.05]].map(([a, b]) => new T.Vector2(a, b)), 36), S.INK.glow, 0.25));
    add(ring, steel(new T.CylinderGeometry(0.032, 0.032, 0.16, 12), "#8a5a34", 0.6), 0, 0.0, 0);
    const clapper = add(ring, steel(new T.SphereGeometry(0.055, 14, 10), DARK, 0.4), 0, -0.46, 0);
    let painted = false;
    const PROPS = [[crate, "hop"], [bear, "hug"], [ring, "bell"], [cloud.group, "run"], [post, "tap"], [can, "tin"], [pillow, "nap"], [air, "pop"], [bang, "pop"], [foot, "kick"], [tree, "pick"], [apple, "pick"], [bag, "pack"], [bed, "dig"], [spade, "dig"], [wheel, "cog"]];

    const flat = (p) => [...p.all, ...p.body, ...p.head, ...p.left, ...p.right, ...p.legs, p.eyes], now = flat(POSES.stand), speed = now.map(() => 0);
    const me = { group: g, head, parts: 0, pose: "stand", t: 0, look: 0, lookNow: 0, hop: 0, blink: 2, joy: 0, cheer: 0, clock: 0, onbeat: null, prop: Object.fromEntries(PROPS.map(([, n]) => [n, 0])), still: null, fixed: parts.map(() => 0) };
    me.do = (pose) => { if (pose === "hug" && !bear.children.length) bear.add(S.teddy()); me.pose = pose; me.t = 0; me.beat = 0; };
    me.snap = (pose) => { me.do(pose); flat(POSES[pose]).forEach((v, i) => ((now[i] = v), (speed[i] = 0))); for (const k in me.prop) me.prop[k] = +(k === pose); me.t = { pop: 0.5, kick: 0.05, pick: 0.1, pack: 0.1, hop: 0.43 }[pose] || 0; };
    me.step = (dt, calm) => {
      me.t += dt;
      me.clock += dt;
      // Stiffer than the pup: he stops with a small jolt, like a machine.
      const to = flat(POSES[me.pose]), k = calm ? 0.3 : 1;
      for (let s = 0, n = Math.ceil(dt / 0.012); s < n; s++) { const h = dt / n; now.forEach((v, i) => { speed[i] += ((to[i] - v) * 150 - speed[i] * 16) * h; now[i] += speed[i] * h; }); }
      const [x, y, z, lean, roll, down, bend, hp, hy, hr, la, lo, le, ra, ro, re, l1, k1, l2, k2, eye] = now;
      me.lookNow += (me.look - me.lookNow) * Math.min(1, dt * 6);
      me.hop = Math.max(0, me.hop - dt / 0.5);
      me.joy = Math.max(0, me.joy - dt);
      const wave = me.pose === "tap" && me.t > 0.45 ? (me.t - 0.45) * 2 : 0, turn = wave % 1, up = wave ? (turn < 0.62 ? soft(0, 0.5, turn) : 1 - soft(0.62, 0.8, turn)) : 0, beats = Math.floor(wave + 0.2);
      if (wave && beats > me.beat) { me.beat = beats; me.hit = 1; me.onbeat?.(); }
      me.hit = Math.max(0, (me.hit || 0) - dt * 4);
      const sway = me.pose === "tip" ? Math.sin(Math.max(0, me.t - 0.35) * 3.2) * 0.13 * k : 0, lift = me.pose === "tin" ? Math.max(0, Math.sin(Math.max(0, me.t - 0.4) * 4.2)) * 0.13 * k : 0, breath = Math.sin(me.clock * (eye > 0.5 ? 2.4 : 1.3)) * 0.008;
      // Once more and again: how far each thing is in its turn, 0 to 1.
      const round = (long, wait = 0.35) => (me.t > wait ? ((me.t - wait) % long) / long : 0), is = (n) => me.pose === n;
      const nod = !is("nod") ? 0 : me.still !== null ? me.still : me.t > 0.35 && (me.t - 0.35) % 2.6 < 1.65 ? 0.5 - 0.5 * Math.cos(((me.t - 0.35) % 2.6) * ((Math.PI * 6) / 1.65)) : 0;
      const kick = is("kick") ? round(1.9, 0.1) : 0, foul = kick ? (kick < 0.14 ? -soft(0, 0.14, kick) : kick < 0.26 ? mix(-1, 1, soft(0.14, 0.24, kick)) : 1 - soft(0.45, 0.8, kick)) : 0;
      const dig = is("dig") ? round(1.5) : 0, scoop = dig ? Math.sin(Math.PI * 2 * dig) : 0, pick = is("pick") ? soft(0.55, 1.15, me.t) : 0, drop = is("pack") ? me.t : 0, puff = is("pop") ? me.t : 0;
      const tick = is("kick") ? Math.floor((me.t - 0.1) / 1.9 + 0.8) : is("dig") ? Math.floor((me.t - 0.35) / 1.5 + 0.4) : is("pack") ? Math.min(3, Math.floor((me.t - 0.15) / 0.55)) : is("pop") ? +(me.t > 1.05) : is("pick") ? +(me.t > 0.6) : is("hop") ? Math.floor(me.t / 0.8) : is("run") ? Math.floor(me.t * 3) : is("bell") ? Math.floor((me.t - 0.2) / 0.42) : is("hug") || is("red") ? +(me.t > 0.45) : 0;
      const leap = is("hop") ? Math.max(0, Math.sin(Math.PI * ((me.t % 0.8) / 0.8) * 1.25)) * (calm ? 0.8 : 1) : 0, stride = is("run") ? Math.cos((me.t - 0.767) * 9.5) : is("hop") ? leap : 1, ding = is("bell") ? Math.sin(me.t * 15) * 0.3 * k : 0;
      if (painted !== (is("red") && me.t > 0.45)) { painted = !painted; for (const m of tins) { const a = m.geometry.attributes.color; if (!a) { m.material.color.copy(col(painted ? RED : TIN)); continue; } m.userData.own ||= a.array.slice(); if (painted) { const r = col(RED); for (let i = 0; i < a.count; i++) a.setXYZ(i, r.r, r.g, r.b); } else a.array.set(m.userData.own); a.needsUpdate = true; } }
      if (tick > me.beat) { me.beat = tick; me.onbeat?.(); }
      g.position.y = Math.sin(Math.PI * me.hop) * 0.36 * k;
      all.position.set(x, y + leap * 0.28 + (is("run") ? Math.abs(stride) * 0.06 * k : 0), z);
      all.rotation.set(lean, 0, roll + sway);
      body.position.y = 0.86 - down + breath;
      body.rotation.x = bend - scoop * 0.12;
      head.position.y = 0.46 + breath;
      head.rotation.set(hp + nod * 0.62 - (me.still === 0 ? 0.24 : 0), hy + (me.pose === "stand" ? me.lookNow : 0), hr - sway + (me.joy ? Math.sin(me.clock * 9) * 0.07 * k : 0));
      legs.forEach((l, i) => { l.top.position.y = 0.5 - down; l.top.rotation.x = i ? (is("kick") ? l2 * foul : l2 * stride) : l1 * stride; l.low.rotation.x = (i ? k2 : k1) * (is("hop") ? leap : 1); });
      me.cheer += ((me.joy && me.pose === "stand" ? 1 : 0) - me.cheer) * Math.min(1, dt * 10);
      arms.forEach(({ top, low, s }) => {
        const right = s < 0, beat = right && me.pose === "tap" ? up * 0.5 : 0, { cheer } = me;
        top.rotation.set((right ? ra : la) * (is("run") ? stride : 1) + (right ? ding * 0.5 : 0) - beat - lift * 1.6 - cheer * 2.5 - scoop * (right ? 0.34 : 0.2) + (right ? pick * 0.85 : 0) - (is("pack") && drop < 1.9 ? Math.max(0, Math.sin(drop * 11.4)) * 0.4 : 0), 0, s * ((right ? ro : lo) + Math.abs(sway) * 1.5 + cheer * 0.25));
        low.rotation.x = (right ? re : le) - beat * 0.5;
      });
      me.blink -= dt;
      if (me.blink < -0.13) me.blink = 2.2 + Math.random() * 2.6;
      const wide = clamp(eye, 0, 1) * (me.blink < 0 ? 0.08 : 1);
      eyes.forEach((e) => { e.open.visible = wide > 0.2; e.open.scale.y = Math.max(0.2, wide); e.shut.visible = !e.open.visible; });
      // A part drops on, a little too big, and sits.
      parts.forEach((p, i) => {
        me.fixed[i] = clamp(me.fixed[i] + (i < me.parts ? dt / 0.45 : -1), 0, 1);
        const f = me.fixed[i], big = f && (f < 1 ? soft(0, 0.55, f) * (1 + 0.35 * Math.sin(Math.PI * f)) : 1);
        p.visible = big > 0.01;
        p.scale.setScalar(Math.max(0.01, big));
      });
      dots.forEach((d, i) => (d.material.emissiveIntensity = eye < 0.5 ? 0.06 : Math.floor(me.clock * (me.joy ? 7 : 1.6)) % 3 === i ? 1 : 0.15));
      bulb.material.emissiveIntensity = eye < 0.5 ? 0.1 + 0.1 * Math.sin(me.clock * 1.3) : 0.55;
      needle.rotation.z = Math.sin(me.clock * 1.1) * 0.5 - (me.joy ? 0.6 : 0);
      blades.rotation.y += dt * (eye < 0.5 ? 0.4 : me.joy ? 16 : 3) * k;
      for (const n in me.prop) me.prop[n] += ((me.pose === n) - me.prop[n]) * Math.min(1, dt * 9);
      PROPS.forEach(([p, n]) => { p.visible = me.prop[n] > 0.02; p.scale.setScalar(Math.max(0.001, me.prop[n])); });
      knob.position.y = 0.63 - me.hit * 0.035;
      knob.material.emissiveIntensity = 0.12 + me.hit * 1.1;
      // The balloon grows until it bursts.
      const burst = is("pop") && me.still !== 0 ? me.t - 1.05 : -1, big = 0.55 + 0.5 * soft(0.05, 1.0, puff);
      air.visible &&= burst < 0;
      bang.visible = burst > 0 && burst < 1.5 && is("pop");
      air.position.set(-0.62, 1.86 + big * 0.1, 0.35);
      skin.scale.set(big, big * (1 + Math.sin(me.clock * 5) * 0.02), big);
      bang.position.set(-0.62, 1.86, 0.38);
      bang.scale.setScalar(1);
      flash.visible = core.visible = burst < 0.5;
      flash.scale.setScalar(0.5 + 0.5 * soft(0, 0.12, burst));
      bits.forEach((b, i) => { const a = i * 0.785 + 0.2, f = soft(0, 0.25, burst) * 0.55; b.position.set(Math.cos(a) * f, Math.sin(a) * f - Math.max(0, burst - 0.35) ** 2 * 3, 0.06); });
      // It lies at his foot, flies off, and rolls back.
      const far = kick < 0.2 ? 0 : kick < 0.6 ? soft(0.2, 0.55, kick) : 1 - soft(0.62, 0.98, kick);
      kicked.position.set(-0.24 - far * 0.42, 0.2 + (kick > 0.2 && kick < 0.6 ? Math.sin((Math.PI * (kick - 0.2)) / 0.4) * 0.42 : 0), 0.46 + far * 0.62);
      kicked.rotation.set(far * 7, 0, far * 4);
      // The apple hangs at the edge of the tree, and then it is in his hand.
      hold.set(0, -0.36, 0.02);
      arms[1].low.updateWorldMatrix(true, false);
      g.worldToLocal(arms[1].low.localToWorld(hold));
      pick ? apple.position.set(hold.x - 0.03, hold.y - 0.03, hold.z + 0.05) : apple.position.set(-0.38, 1.34, 0.48);
      goods.forEach((x, i) => { const f = clamp((drop - 0.15 - i * 0.55) / 0.5, 0, 1); x.position.set((i - 1) * 0.24, mix(0.95, 0.4, f * f), 0); x.scale.setScalar(soft(0, 0.2, f) || 0.001); });
      spade.scale.setScalar(0.82 * Math.max(0.001, me.prop.dig));
      spade.position.set(hold.x, hold.y - 0.32, hold.z + 0.06);
      spade.rotation.set(-0.1 - scoop * 0.12, 0, 0);
      lump.visible = dig > 0.05 && dig < 0.5;
      wheel.position.set(0, 0.95 + breath, 0.62);
      wheel.rotation.set(-0.1, 0, me.clock * 1.1 * k);
      ring.position.set(hold.x, hold.y + 0.02, hold.z + 0.06);
      ring.rotation.set(0, 0, ding * 1.6 + 0.1);
      clapper.position.x = -ding * 0.35;
      bear.position.y = 0.98 + breath;
      bear.rotation.z = is("hug") ? Math.sin(me.t * 2.6) * 0.06 * k : 0;
      cloud.step(me.t);
      can.position.set(0, 0.93 + lift * 1.1 + breath, 0.62);
      can.rotation.set(0.06, Math.sin(me.clock * 0.9) * 0.5, 0);
    };
    me.step(0);
    return me;
  }
  // His workshop: cogs behind the stage. They stand still while he reads, and turn when a word was read.
  function workshop() {
    const g = new T.Group(), cogs = [];
    function cog(x, y, z, r, teeth, color, way, at = 0) {
      const s = new T.Shape(), n = teeth * 4, hole = new T.Path();
      for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * Math.PI * 2, d = i % 4 < 2 ? r + 0.075 : r - 0.075, q = [Math.cos(a) * d, Math.sin(a) * d]; i ? s.lineTo(...q) : s.moveTo(...q); }
      s.closePath();
      hole.absarc(0, 0, r * 0.52, 0, Math.PI * 2, true);
      s.holes.push(hole);
      const wheel = new T.Group(), rim = mesh(new T.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.025, bevelSegments: 3, curveSegments: 40 }), color, 0.5);
      wheel.add(rim);
      for (let i = 0; i < 3; i++) { const spoke = mesh(new T.BoxGeometry(r * 1.2, r * 0.17, 0.1), color, 0.5); spoke.position.z = 0.08; spoke.rotation.z = (i * Math.PI) / 3; wheel.add(spoke); }
      const hub = mesh(new T.CylinderGeometry(r * 0.2, r * 0.2, 0.3, 28), DARK, 0.45), post = mesh(new T.CylinderGeometry(0.07, 0.09, y, 16), S.INK.wood, 0.75);
      hub.rotation.x = Math.PI / 2;
      hub.position.z = 0.08;
      wheel.add(hub);
      wheel.position.set(x, y, z);
      wheel.rotation.z = at;
      post.position.set(x, y / 2, z - 0.12);
      g.add(post, wheel);
      cogs.push({ wheel, turn: way / teeth });
    }
    // Two that touch turn against each other, tooth into gap.
    cog(-2.05, 2.95, -3, 0.84, 14, "#e2a565", 1);
    cog(-2.62, 1.72, -3, 0.52, 9, "#7fa3a6", -1, 0.13);
    cog(2.2, 2.7, -3, 0.94, 15, "#7fa3a6", -1);
    let speed = 0;
    return { group: g, step(dt, run) { speed += ((run ? 9 : 0) - speed) * Math.min(1, dt * 2.5); if (speed > 0.01) for (const c of cogs) c.wheel.rotation.z += c.turn * speed * dt; } };
  }
  S.robot = robot;
  S.workshop = workshop;
  S.robot.POSES = POSES;
  if (typeof module === "object") module.exports = S;
})(typeof window === "object" ? window : globalThis);
