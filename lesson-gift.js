/* The present, for the lesson (lesson.html?gift): moves like the pup in lesson-scene.js. It stays shut while he reads.
   When he has read the word it springs open, and what the word says comes out. Drawn without a browser by scripts/preview-pup.cjs. */
(function (root) {
  "use strict";
  const S = root.LessonScene || require("./lesson-scene.js"), { T, mesh, clay, melt, ball, limb, soft, clamp, col } = S;
  const BLUE = "#3b7fc4", RIBBON = "#ffc93c", DARK = "#33404a", STEEL = "#c9d4da", RED = "#d9432f", ANT = "#8c3b22", CREAM = "#fff0d6", GREEN = "#3a9d6a";
  const add = (to, m, x = 0, y = 0, z = 0) => (m.position.set(x, y, z), to.add(m), m);
  const box = (x, y, z, r) => (p) => { const q = [Math.abs(p[0]) - x + r, Math.abs(p[1]) - y + r, Math.abs(p[2]) - z + r]; return Math.hypot(...q.map((v) => Math.max(v, 0))) + Math.min(0, Math.max(...q)) - r; };
  const block = (x, y, z, r, color, rough = 0.45) => mesh(clay(box(x, y, z, r), [-x - 0.09, -y - 0.09, -z - 0.09, x + 0.09, y + 0.09, z + 0.09], Math.max(0.024, Math.min(x, y, z) / 5), () => col(color)), "", rough);
  const shiny = (m) => ((m.material.metalness = 0.35), m), turned = (points, color, rough) => mesh(new T.LatheGeometry(points.map(([x, y]) => new T.Vector2(x, y)), 48), color, rough);
  // Each thing stands around its own middle, about one unit big.
  const THINGS = {
    ant(g) {
      add(g, mesh(clay(melt(0.05, ball(0, 0, -0.34, 0.24, 0.22, 0.27), ball(0, -0.02, 0, 0.15, 0.14, 0.16), ball(0, 0.08, 0.3, 0.21, 0.2, 0.2)), [-0.3, -0.3, -0.7, 0.3, 0.36, 0.58], 0.03, () => col(ANT)), "", 0.4));
      for (const s of [1, -1]) {
        for (const [i, z] of [-0.12, 0, 0.12].entries()) for (const [a, b] of [[[0.1, -0.02, z], [0.36, 0.1, z * 2.6]], [[0.36, 0.1, z * 2.6], [0.5, -0.32, z * 3.6 + (i - 1) * 0.05]]])
          add(g, mesh(clay(limb([a[0] * s, a[1], a[2]], [b[0] * s, b[1], b[2]], 0.034), [Math.min(a[0] * s, b[0] * s) - 0.08, Math.min(a[1], b[1]) - 0.08, Math.min(a[2], b[2]) - 0.08, Math.max(a[0] * s, b[0] * s) + 0.08, Math.max(a[1], b[1]) + 0.08, Math.max(a[2], b[2]) + 0.08], 0.02, () => col("#5e2413")), "", 0.5));
        add(g, mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[0.07 * s, 0.24, 0.36], [0.12 * s, 0.44, 0.42], [0.22 * s, 0.5, 0.56]].map((p) => new T.Vector3(...p))), 16, 0.02, 8), "#5e2413", 0.5));
        add(g, mesh(new T.SphereGeometry(0.032, 12, 10), "#5e2413", 0.5), 0.22 * s, 0.5, 0.56);
        add(g, mesh(new T.SphereGeometry(0.066, 18, 14), "#ffffff", 0.3), 0.09 * s, 0.13, 0.46);
        add(g, mesh(new T.SphereGeometry(0.036, 14, 10), "#2b1c16", 0.2), 0.095 * s, 0.135, 0.505);
      }
      const smile = add(g, mesh(new T.TorusGeometry(0.06, 0.012, 8, 16, Math.PI * 0.8), "#3a130a", 0.6), 0, 0.03, 0.492);
      smile.rotation.set(0.25, 0, Math.PI * 1.1);
      g.rotation.set(0.1, 0.5, 0);
    },
    apple(g) {
      add(g, turned(new T.SplineCurve([[0, -0.3], [0.1, -0.37], [0.22, -0.34], [0.36, -0.14], [0.42, 0.08], [0.36, 0.28], [0.22, 0.35], [0.1, 0.31], [0, 0.22]].map((p) => new T.Vector2(...p))).getPoints(40).map((p) => [Math.max(0, p.x), p.y]), RED, 0.3));
      add(g, mesh(clay(limb([0, 0.22, 0], [0.05, 0.5, 0], 0.028), [-0.07, 0.14, -0.07, 0.13, 0.58, 0.07], 0.02, () => col("#6b4226")), "", 0.7));
      add(g, mesh(clay(ball(0, 0, 0, 0.16, 0.035, 0.08), [-0.2, -0.08, -0.12, 0.2, 0.08, 0.12], 0.02, () => col(GREEN)), "", 0.5), 0.2, 0.44, 0).rotation.z = 0.4;
      g.rotation.set(0.2, 0, -0.06);
    },
    pan(g) {
      const p = add(g, new T.Group(), 0.16, 0, 0);
      add(p, shiny(turned([[0, -0.1], [0.36, -0.1], [0.42, -0.06], [0.46, 0.1], [0.43, 0.1], [0.39, -0.03], [0.35, -0.06], [0, -0.06]], DARK, 0.4)));
      const handle = add(p, block(0.32, 0.04, 0.06, 0.035, RED, 0.45), -0.74, 0.08, 0);
      handle.rotation.z = -0.12;
      add(p, shiny(mesh(new T.CylinderGeometry(0.03, 0.03, 0.14, 12), STEEL, 0.3)), -0.48, 0.05, 0).rotation.z = Math.PI / 2;
      g.rotation.set(0.85, 0.35, 0.08);
    },
    pin(g) {
      add(g, mesh(clay(melt(0.05, ball(0, 0.36, 0, 0.22, 0.09, 0.22), limb([0, 0.3, 0], [0, 0.06, 0], 0.11, 0.1), ball(0, 0, 0, 0.27, 0.08, 0.27)), [-0.34, -0.14, -0.34, 0.34, 0.52, 0.34], 0.03, () => col(RED)), "", 0.3));
      add(g, shiny(mesh(new T.ConeGeometry(0.032, 0.52, 16), STEEL, 0.2)), 0, -0.32, 0).rotation.x = Math.PI;
      g.rotation.set(0.25, 0, -0.5);
    },
    tin(g) {
      add(g, shiny(mesh(new T.CylinderGeometry(0.3, 0.3, 0.68, 44), STEEL, 0.25)));
      add(g, mesh(new T.CylinderGeometry(0.306, 0.306, 0.38, 44), GREEN, 0.55));
      for (const y of [-0.34, -0.25, 0.25, 0.34]) add(g, shiny(mesh(new T.TorusGeometry(0.3, 0.018, 8, 44), STEEL, 0.25)), 0, y, 0).rotation.x = Math.PI / 2;
      add(g, shiny(mesh(new T.TorusGeometry(0.07, 0.016, 8, 24), STEEL, 0.25)), 0, 0.365, 0.1).rotation.x = Math.PI / 2 - 0.15;
      g.rotation.set(0.3, 0, 0.08);
    },
    tap(g) {
      const pipe = new T.CatmullRomCurve3([[-0.12, -0.42, 0], [-0.12, 0.02, 0], [-0.08, 0.24, 0], [0.1, 0.34, 0], [0.3, 0.26, 0], [0.36, 0.04, 0]].map((p) => new T.Vector3(...p)));
      add(g, shiny(mesh(new T.TubeGeometry(pipe, 48, 0.085, 18), STEEL, 0.22)));
      add(g, shiny(mesh(new T.CylinderGeometry(0.11, 0.11, 0.07, 24), STEEL, 0.25)), 0.36, 0.02, 0);
      add(g, shiny(mesh(new T.CylinderGeometry(0.2, 0.23, 0.08, 32), STEEL, 0.25)), -0.12, -0.42, 0);
      add(g, shiny(mesh(new T.CylinderGeometry(0.035, 0.035, 0.18, 12), STEEL, 0.25)), -0.12, 0.3, 0);
      for (const a of [0, Math.PI / 2]) add(g, mesh(clay(limb([-0.17, 0, 0], [0.17, 0, 0], 0.045), [-0.26, -0.08, -0.08, 0.26, 0.08, 0.08], 0.022, () => col(RED)), "", 0.4), -0.12, 0.4, 0).rotation.y = a;
      g.userData.drop = add(g, mesh(clay(melt(0.05, ball(0, 0, 0, 0.075), ball(0, 0.09, 0, 0.03)), [-0.13, -0.13, -0.13, 0.13, 0.17, 0.13], 0.02, () => col("#5cb8e6")), "", 0.15), 0.36, -0.2, 0);
      g.rotation.set(0.12, 0.25, 0);
    },
    mop(g) {
      add(g, mesh(new T.CylinderGeometry(0.036, 0.036, 1.0, 16), S.INK.wood, 0.7), 0, 0.12, 0);
      add(g, mesh(new T.CylinderGeometry(0.05, 0.05, 0.14, 16), RED, 0.5), 0, 0.58, 0);
      add(g, block(0.17, 0.05, 0.07, 0.04, RED, 0.5), 0, -0.36, 0);
      // Thick strands, a little apart at their ends.
      for (let r = 0; r < 2; r++) for (let i = 0; i < 7; i++) {
        const x = (i - 3) * 0.052, out = (i - 3) * 0.052, z = r ? 0.05 : -0.04;
        add(g, mesh(clay(limb([x, -0.38, z], [x + out, -0.68 + Math.abs(i - 3) * 0.02, z * 2.2], 0.036, 0.05), [Math.min(x, x + out) - 0.09, -0.78, Math.min(z, z * 2.2) - 0.09, Math.max(x, x + out) + 0.09, -0.28, Math.max(z, z * 2.2) + 0.09], 0.024, () => col((i + r) % 2 ? CREAM : "#dfe9ee")), "", 0.95));
      }
      g.rotation.set(0.06, 0, -0.3);
    },
    pot(g) {
      const body = turned([[0, -0.3], [0.33, -0.3], [0.38, -0.25], [0.4, 0.14], [0.43, 0.16], [0.4, 0.18], [0.36, 0.14], [0.34, -0.22], [0, -0.24]], "#2f7f79", 0.35);
      body.material.side = T.DoubleSide;
      add(g, body);
      for (const s of [1, -1]) { const h = add(g, mesh(new T.TorusGeometry(0.1, 0.034, 12, 26, Math.PI), DARK, 0.5), 0.4 * s, 0.03, 0); h.rotation.set(Math.PI / 2, 0, -Math.PI / 2 * s); }
      const lid = add(g, new T.Group(), 0.03, 0.24, 0);
      add(lid, turned([[0, 0.12], [0.16, 0.1], [0.34, 0.03], [0.41, 0], [0.4, -0.03], [0, -0.03]], "#3a968f", 0.35));
      add(lid, mesh(new T.SphereGeometry(0.065, 20, 14), DARK, 0.4), 0, 0.16, 0);
      lid.rotation.z = -0.16;
      g.rotation.set(0.35, 0.3, 0);
    },
    mat(g) {
      for (let i = 0; i < 7; i++) add(g, mesh(new T.BoxGeometry(0.172, 0.05, 0.8), i % 2 ? CREAM : RED, 0.95), (i - 3) * 0.17, 0, 0);
      for (const s of [1, -1]) for (let i = 0; i < 8; i++) add(g, mesh(new T.BoxGeometry(0.1, 0.025, 0.04), RIBBON, 0.95), 0.64 * s, 0, (i - 3.5) * 0.1);
      g.rotation.set(0.95, 0, 0.1);
    },
    map(g) {
      // Three folds of paper with land, water, a path and a cross.
      for (let i = 0; i < 3; i++) {
        const p = add(g, new T.Group(), (i - 1) * 0.375, 0, i === 1 ? -0.05 : 0.0), put = (m, x, y, z = 0.014) => ((m.castShadow = false), add(p, m, x, y, z));
        p.rotation.y = (i === 1 ? 0 : i ? -0.3 : 0.3) + (i === 1 ? 0.12 : 0);
        add(p, mesh(new T.BoxGeometry(0.385, 0.8, 0.018), "#f3dfae", 0.9));
        put(mesh(new T.CircleGeometry(0.14, 28), i === 1 ? "#5cb8e6" : "#7fb56b", 0.9), i === 1 ? 0.02 : i ? 0.03 : -0.03, i === 1 ? -0.2 : 0.2);
        if (i !== 1) put(mesh(new T.CircleGeometry(0.1, 28), i ? "#5cb8e6" : "#7fb56b", 0.9), i ? -0.04 : 0.06, i ? -0.26 : -0.24);
        for (let k = 0; k < 3; k++) { const d = put(mesh(new T.BoxGeometry(0.07, 0.028, 0.006), "#8a5a34", 0.8), (k - 1) * 0.12, [-0.02, 0.1, 0.02][i] + (k - 1) * [0.05, 0.03, -0.05][i]); d.rotation.z = [0.4, 0.25, -0.4][i]; }
        if (i === 2) for (const a of [0.8, -0.8]) put(mesh(new T.BoxGeometry(0.2, 0.05, 0.008), RED, 0.7), 0.06, -0.1, 0.02).rotation.z = a;
      }
      g.rotation.set(-0.12, -0.25, 0.05);
    },
    cap(g) {
      add(g, mesh(new T.SphereGeometry(0.42, 36, 16, 0, Math.PI * 2, 0, Math.PI / 2), BLUE, 0.6), 0, -0.14, 0).scale.set(1, 0.86, 1);
      add(g, mesh(clay(ball(0, 0, 0, 0.36, 0.04, 0.32), [-0.46, -0.1, -0.42, 0.46, 0.1, 0.42], 0.032, () => col(RED)), "", 0.6), 0, -0.12, 0.42).rotation.x = 0.12;
      add(g, mesh(new T.SphereGeometry(0.05, 16, 12), RIBBON, 0.5), 0, 0.22, 0);
      add(g, mesh(new T.CylinderGeometry(0.1, 0.1, 0.02, 28), RIBBON, 0.5), 0, 0.05, 0.375).rotation.x = Math.PI / 2 - 0.42;
      g.rotation.set(0.2, 0.55, 0);
    },
    sock(g) {
      const shape = melt(0.08, limb([0, 0.42, 0], [0, -0.12, 0], 0.18, 0.17), limb([0, -0.2, 0], [0.34, -0.3, 0], 0.18, 0.17));
      add(g, mesh(clay((p) => Math.max(shape(p), p[1] - 0.44), [-0.28, -0.56, -0.28, 0.62, 0.52, 0.28], 0.026, (p) => (p[0] > 0.33 || (p[0] < 0.02 && p[1] < -0.2) || p[1] > 0.32 ? col(RIBBON) : Math.floor((p[1] - p[0] * 0.35 + 2) / 0.115) % 2 ? col(RED) : col(CREAM))), "", 0.95));
      add(g, mesh(new T.CircleGeometry(0.15, 28), "#a83a28", 1), 0, 0.445, 0).rotation.x = -Math.PI / 2;
      g.rotation.set(0.25, -0.35, 0.06);
    },
    bed(g) {
      const wood = S.INK.wood;
      add(g, block(0.56, 0.07, 0.34, 0.03, wood, 0.7), 0, -0.14, 0);
      for (const [x, h] of [[-0.56, 0.36], [0.56, 0.22]]) { add(g, block(0.045, h, 0.36, 0.04, wood, 0.7), x, h - 0.38, 0); }
      add(g, block(0.5, 0.1, 0.31, 0.06, CREAM, 0.95), 0, 0.0, 0);
      add(g, block(0.33, 0.115, 0.335, 0.07, BLUE, 0.95), 0.18, 0.02, 0);
      add(g, block(0.045, 0.122, 0.342, 0.04, "#fff8ea", 0.95), -0.12, 0.022, 0);
      add(g, mesh(clay(ball(0, 0, 0, 0.13, 0.075, 0.23), [-0.2, -0.14, -0.3, 0.2, 0.14, 0.3], 0.026, () => col("#ffffff")), "", 0.95), -0.36, 0.13, 0);
      g.rotation.set(0.42, 0.45, 0);
    },
    hat(g) {
      add(g, turned([[0, 0.3], [0.18, 0.3], [0.245, 0.26], [0.265, 0.18], [0.29, -0.14], [0.36, -0.18], [0.55, -0.15], [0.57, -0.17], [0.55, -0.195], [0.3, -0.23], [0, -0.23]].reverse(), "#b07a44", 0.85));
      add(g, turned([[0.27, -0.15], [0.318, -0.14], [0.3, 0.02], [0.262, 0.03]], RED, 0.6));
      add(g, block(0.05, 0.07, 0.03, 0.02, RIBBON, 0.4), 0, -0.06, 0.31);
      g.rotation.set(0.38, 0.3, -0.1);
    },
    bell(g) {
      const b = add(g, new T.Group(), 0, 0.36, 0), gold = "#f0b02c", cup = turned([[0, 0.0], [0.1, -0.01], [0.17, -0.06], [0.21, -0.18], [0.24, -0.38], [0.32, -0.54], [0.39, -0.62], [0.4, -0.66], [0.36, -0.66], [0.28, -0.56], [0, -0.5]].reverse(), gold, 0.22);
      add(b, shiny(cup));
      add(b, shiny(mesh(new T.TorusGeometry(0.09, 0.03, 12, 28), gold, 0.25)), 0, 0.09, 0);
      add(b, shiny(mesh(new T.TorusGeometry(0.33, 0.012, 8, 44), "#c98a16", 0.3)), 0, -0.55, 0).rotation.x = Math.PI / 2;
      add(b, mesh(new T.SphereGeometry(0.09, 20, 14), "#7a5212", 0.4), 0, -0.7, 0);
      g.userData.swing = b;
      g.rotation.set(0.1, 0.2, 0);
    },
    bag(g) {
      add(g, block(0.4, 0.31, 0.17, 0.09, RED, 0.7), 0, -0.12, 0);
      add(g, block(0.41, 0.15, 0.185, 0.07, "#b83626", 0.7), 0, 0.08, 0.006);
      add(g, block(0.055, 0.07, 0.03, 0.02, RIBBON, 0.3), 0, -0.06, 0.19);
      for (const s of [1, -1]) add(g, mesh(new T.TorusGeometry(0.18, 0.03, 12, 34, Math.PI), "#7a2418", 0.6), 0, 0.2, 0.07 * s).scale.y = 1.25;
      g.rotation.set(0.25, 0.4, 0.03);
    },
    cup(g) {
      const c = turned([[0, -0.34], [0.2, -0.34], [0.23, -0.31], [0.35, 0.28], [0.355, 0.31], [0.335, 0.31], [0.31, 0.27], [0.2, -0.26], [0, -0.28]], "#5cb8e6", 0.3);
      c.material.side = T.DoubleSide;
      add(g, c);
      add(g, mesh(new T.TorusGeometry(0.155, 0.04, 14, 34), "#5cb8e6", 0.3), 0.37, 0.02, 0).scale.set(1, 1.15, 1);
      add(g, mesh(new T.CylinderGeometry(0.302, 0.295, 0.03, 40), "#8a5232", 0.35), 0, 0.2, 0);
      for (const [y, r] of [[-0.03, 0.292], [-0.12, 0.274]]) add(g, mesh(new T.TorusGeometry(r, 0.018, 8, 44), "#fff8ea", 0.4), 0, y, 0).rotation.x = Math.PI / 2;
      g.rotation.set(0.5, -0.25, 0.04);
    },
    // Only a picture beside the egg: it begins the same.
    envelope(g) {
      add(g, block(0.52, 0.34, 0.03, 0.03, CREAM, 0.85));
      const f = new T.Shape(), line = "#c9a56a";
      f.moveTo(-0.5, 0.32); f.lineTo(0.5, 0.32); f.lineTo(0, -0.06); f.closePath();
      add(g, mesh(new T.ExtrudeGeometry(f, { depth: 0.012, bevelEnabled: false }), "#f3dfae", 0.85), 0, 0, 0.032);
      for (const s of [1, -1]) add(g, block(0.32, 0.01, 0.008, 0.007, line, 0.8), 0.25 * s, 0.13, 0.048).rotation.z = 0.65 * s;
      add(g, mesh(new T.CylinderGeometry(0.09, 0.09, 0.04, 28), RED, 0.4), 0, -0.05, 0.05).rotation.x = Math.PI / 2;
      g.rotation.set(-0.1, -0.3, 0.1);
    },
    egg(g) {
      const at = (y) => 0.335 * Math.sqrt(Math.max(0, 1 - (y / 0.44) ** 2)) * (1 - y * 0.42);
      add(g, turned(Array.from({ length: 41 }, (_, i) => { const y = -0.44 + (i / 40) * 0.88; return [at(y), y]; }), "#f3d9b4", 0.6));
      for (let i = 0; i < 26; i++) { const y = 0.36 - (i / 25) * 0.72, a = i * 2.4, r = at(y), d = add(g, mesh(new T.SphereGeometry(0.018 + (i % 3) * 0.009, 12, 8), "#b98352", 0.7), Math.cos(a) * r, y, Math.sin(a) * r); d.scale.z = 0.2; d.lookAt(Math.cos(a) * 2, y * 2.4, Math.sin(a) * 2); }
      g.rotation.set(0.2, 0, -0.22);
    },
  };
  const POSES = Object.fromEntries(["stand", ...Object.keys(THINGS)].map((k) => [k, {}]));
  function gift() {
    const g = new T.Group(), crate = add(g, new T.Group()), lid = add(g, new T.Group(), 0, 0.86, -0.46), things = {};
    add(crate, block(0.5, 0.42, 0.46, 0.05, BLUE), 0, 0.43, 0);
    add(crate, block(0.095, 0.425, 0.468, 0.03, RIBBON, 0.4), 0, 0.43, 0);
    const inside = add(crate, mesh(new T.PlaneGeometry(0.86, 0.78), "#24507f", 0.9), 0, 0.857, 0);
    inside.rotation.x = -Math.PI / 2;
    add(lid, block(0.54, 0.09, 0.5, 0.05, "#4a8fd4"), 0, 0.05, 0.46);
    add(lid, block(0.1, 0.095, 0.505, 0.03, RIBBON, 0.4), 0, 0.05, 0.46);
    for (const s of [1, -1]) { const b = add(lid, mesh(new T.TorusGeometry(0.13, 0.045, 12, 28), RIBBON, 0.4), 0.13 * s, 0.24, 0.46); b.scale.set(1.15, 0.75, 1); b.rotation.z = 0.45 * s; }
    add(lid, mesh(new T.SphereGeometry(0.07, 18, 12), RIBBON, 0.4), 0, 0.17, 0.46);
    const me = { group: g, head: lid, pose: "stand", t: 0, look: 0, hop: 0, joy: 0, blink: 0, clock: 0, wide: 0, speed: 0, alone: false, onbeat: null };
    // Each thing is made when it is first needed.
    me.do = (pose) => { if (THINGS[pose] && !things[pose]) { const h = add(g, new T.Group()), t = add(h, new T.Group()); THINGS[pose](t); things[pose] = { h, t }; } me.pose = pose; me.t = 0; me.beat = 0; me.alone = false; };
    // For a picture: the thing by itself.
    me.snap = (pose) => { me.do(pose); me.alone = pose !== "stand"; me.wide = me.speed = 0; me.t = 9; };
    me.step = (dt, calm) => {
      me.t += dt;
      me.clock += dt;
      me.hop = Math.max(0, me.hop - dt / 0.5);
      me.joy = Math.max(0, me.joy - dt);
      const opens = me.pose !== "stand" && !me.alone, k = calm ? 0.3 : 1;
      if (opens && !me.beat && me.t > 0.02) { me.beat = 1; me.onbeat?.(); }
      for (let s = 0, n = Math.ceil(dt / 0.012); s < n; s++) { const h = dt / n; me.speed += ((opens ? 1 : 0) - me.wide) * 130 * h - me.speed * (calm ? 22 : 11) * h; me.wide += me.speed * h; }
      const fidget = me.pose === "stand" && me.joy ? Math.sin(me.clock * 22) * 0.03 * k : 0;
      g.position.y = Math.sin(Math.PI * me.hop) * 0.3 * k;
      crate.visible = lid.visible = !me.alone;
      crate.rotation.z = fidget;
      lid.rotation.set(-1.95 * Math.max(0, me.wide), me.look * 0.1, fidget);
      for (const n in things) {
        const { h, t } = things[n], up = n === me.pose ? (me.alone ? 1 : soft(0.08, 0.5, me.t)) : 0;
        h.visible = up > 0.01;
        if (!h.visible) continue;
        h.position.set(0, me.alone ? 0.86 : 0.7 + up * 0.78 + Math.sin(me.clock * 2.2) * 0.03 * k, me.alone ? 0 : 0.05);
        h.scale.setScalar((me.alone ? 1.55 : 1.12) * up);
        h.rotation.y = me.alone ? 0.5 : 0.5 + Math.sin(me.clock * 1.3) * 0.45 * k;
        if (t.userData.swing) t.userData.swing.rotation.z = me.alone ? 0.22 : Math.sin(me.clock * 7) * 0.42 * k; // It rings.
        if (t.userData.drop) { const f = (me.clock * 0.9) % 1; t.userData.drop.position.y = -0.1 - (me.alone ? 0.12 : f * f * 0.42); t.userData.drop.scale.setScalar(me.alone ? 1 : soft(0, 0.2, f)); }
      }
    };
    me.step(0);
    return me;
  }
  // The room it stands in. The lamp goes on when a word was read.
  function parlor() {
    const g = new T.Group(), w = add(g, new T.Group(), -2.05, 2.55, -3), glass = add(w, block(0.72, 0.84, 0.03, 0.03, "#bfe0ef", 0.25));
    for (const [x, y, a, b] of [[0, 0.86, 0.82, 0.07], [0, -0.86, 0.9, 0.08], [0.76, 0, 0.07, 0.86], [-0.76, 0, 0.07, 0.86], [0, 0, 0.045, 0.84], [0, 0.1, 0.74, 0.045]]) add(w, block(a, b, 0.07, 0.04, CREAM, 0.7), x, y, 0.04);
    for (const s of [1, -1]) add(w, mesh(clay(melt(0.05, ...[0, 1, 2].map((i) => limb([s * (0.62 + i * 0.13), 0.86, 0.12], [s * (0.72 + i * 0.14), -0.82, 0.12], 0.09, 0.11))), [Math.min(s * 0.4, s * 1.2), -1.05, -0.08, Math.max(s * 0.4, s * 1.2), 1.05, 0.32], 0.045, () => col("#d98a6a")), "", 0.9));
    const lamp = add(g, new T.Group(), 2.2, 0, -2.9), shade = add(lamp, mesh(new T.CylinderGeometry(0.34, 0.6, 0.62, 40, 1, true), "#e8b96a", 0.8), 0, 3.0, 0);
    shade.material.side = T.DoubleSide;
    shade.material.emissive = col("#ffb84a");
    shade.material.emissiveIntensity = 0;
    add(lamp, mesh(new T.CylinderGeometry(0.045, 0.045, 2.8, 14), S.INK.wood, 0.7), 0, 1.4, 0);
    add(lamp, mesh(new T.CylinderGeometry(0.36, 0.42, 0.1, 32), S.INK.wood, 0.7), 0, 0.05, 0);
    glass.receiveShadow = false;
    let lit = 0;
    return { group: g, step(dt, run) { lit += ((run ? 1 : 0) - lit) * Math.min(1, dt * 4); shade.material.emissiveIntensity = lit * 0.85; } };
  }
  S.gift = gift;
  S.thing = (k) => { const g = new T.Group(); THINGS[k](g); return g; }; // One of them by itself, for the stories (lesson-story.js).
  S.gift.POSES = POSES;
  S.parlor = parlor;
  if (typeof module === "object") module.exports = S;
})(typeof window === "object" ? window : globalThis);
