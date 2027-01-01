/* What the reading lesson looks like: a pup, a wooden rail and solid letters, all modelled here, no pictures.
   lesson.js decides what happens; this file builds, lights and moves. The poses can be drawn without a browser (scripts/preview-pup.cjs). */
(function (root) {
  "use strict";
  const T = root.THREE || require("./vendor/three-r128.min.js"), Shapes = () => root.LetterShapes;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, soft = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const col = (c) => new T.Color(c).convertSRGBToLinear();
  const INK = { gold: "#e9a13b", cream: "#fff0d6", ear: "#a8601f", nose: "#33221c", rug: "#2f7f79", rugEdge: "#f4cf7a", floor: "#fbdfb4", wall: "#f3d5a4", wood: "#e2b271", red: "#d9432f", blue: "#2a6fbd", collar: "#2a6fbd", tongue: "#ee7f86", drum: "#d9432f", water: "#7cc7e8", glow: "#ffc93c" };

  // ---------- clay: round shapes that flow into each other, turned into one smooth skin ----------
  const ball = (x, y, z, rx, ry = rx, rz = rx) => (p) => { const a = (p[0] - x) / rx, b = (p[1] - y) / ry, c = (p[2] - z) / rz, k = Math.hypot(a, b, c), g = Math.hypot(a / rx, b / ry, c / rz); return g < 1e-6 ? -Math.min(rx, ry, rz) : (k * (k - 1)) / g; };
  const limb = (a, b, r1, r2 = r1) => (p) => {
    const d = [0, 1, 2].map((i) => b[i] - a[i]), t = clamp([0, 1, 2].reduce((s, i) => s + (p[i] - a[i]) * d[i], 0) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2), 0, 1);
    return Math.hypot(...[0, 1, 2].map((i) => p[i] - a[i] - d[i] * t)) - mix(r1, r2, t);
  };
  const melt = (k, ...parts) => (p) => parts.map((f) => f(p)).reduce((a, b) => { const h = clamp(0.5 + (0.5 * (b - a)) / k, 0, 1); return mix(b, a, h) - k * h * (1 - h); });
  // Surface nets: one point in every cell that the skin passes through.
  function clay(f, box, cell, paint) {
    const n = [0, 1, 2].map((i) => Math.ceil((box[i + 3] - box[i]) / cell) + 1), [nx, ny, nz] = n, v = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
    for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[id(i, j, k)] = f([box[0] + i * cell, box[1] + j * cell, box[2] + k * cell]);
    const pos = [], at = new Int32Array(v.length).fill(-1), tri = [], step = [1, nx, nx * ny];
    for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      let m = 0, x = 0, y = 0, z = 0;
      for (let e = 0; e < 12; e++) {
        const axis = e >> 2, b1 = e & 1, b2 = (e >> 1) & 1, o = [0, 0, 0];
        o[(axis + 1) % 3] = b1;
        o[(axis + 2) % 3] = b2;
        const a = v[id(i + o[0], j + o[1], k + o[2])], b = v[id(i + o[0], j + o[1], k + o[2]) + step[axis]];
        if (a < 0 === b < 0) continue;
        o[axis] = a / (a - b);
        x += o[0]; y += o[1]; z += o[2]; m++;
      }
      if (!m) continue;
      at[id(i, j, k)] = pos.length / 3;
      pos.push(box[0] + (i + x / m) * cell, box[1] + (j + y / m) * cell, box[2] + (k + z / m) * cell);
    }
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) for (let axis = 0; axis < 3; axis++) {
      const c = id(i, j, k), a = v[c] < 0;
      if (a === v[c + step[axis]] < 0) continue;
      const u = step[(axis + 1) % 3], w = step[(axis + 2) % 3], q = [at[c], at[c - u], at[c - u - w], at[c - w]];
      if (q.includes(-1)) continue;
      a ? tri.push(q[0], q[1], q[2], q[0], q[2], q[3]) : tri.push(q[0], q[2], q[1], q[0], q[3], q[2]);
    }
    const nor = [], tint = [], e = cell * 0.5;
    for (let i = 0; i < pos.length; i += 3) {
      const p = [pos[i], pos[i + 1], pos[i + 2]], g = [0, 1, 2].map((a) => { const u = [...p], w = [...p]; u[a] += e; w[a] -= e; return f(u) - f(w); }), l = Math.hypot(...g) || 1, c = paint(p);
      nor.push(g[0] / l, g[1] / l, g[2] / l);
      tint.push(c.r, c.g, c.b);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("normal", new T.Float32BufferAttribute(nor, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(tint, 3));
    g.setIndex(tri);
    return g;
  }
  const mesh = (geometry, color, rough = 0.62) => {
    const m = new T.Mesh(geometry, new T.MeshStandardMaterial(color ? { color: col(color), roughness: rough } : { vertexColors: true, roughness: rough }));
    m.castShadow = m.receiveShadow = true;
    return m;
  };

  // ---------- what more than one of them holds ----------
  function teddy() {
    const g = new T.Group(), fur = col("#a9714a"), cream = col("#f0d3ac"), add = (m, x = 0, y = 0, z = 0) => (m.position.set(x, y, z), g.add(m), m);
    add(mesh(clay(melt(0.04, ball(0, 0, 0, 0.2, 0.22, 0.17), ball(0, 0.34, 0.02, 0.18, 0.165, 0.16), ball(0.14, 0.48, 0, 0.068), ball(-0.14, 0.48, 0, 0.068), ...[1, -1].flatMap((s) => [limb([0.16 * s, 0.1, 0.05], [0.28 * s, -0.04, 0.12], 0.06), limb([0.1 * s, -0.16, 0.05], [0.16 * s, -0.22, 0.2], 0.075)])), [-0.42, -0.36, -0.26, 0.42, 0.62, 0.36], 0.026, (p) => (p[2] > 0.1 && Math.hypot(p[0], p[1] * 0.9) < 0.12 ? cream : fur)), "", 0.9));
    add(mesh(new T.SphereGeometry(0.075, 16, 12), "#f0d3ac", 0.9), 0, 0.29, 0.155).scale.set(1.1, 0.85, 0.7);
    for (const [x, y, z, r] of [[0, 0.315, 0.205, 0.024], [0.07, 0.385, 0.155, 0.02], [-0.07, 0.385, 0.155, 0.02]]) add(mesh(new T.SphereGeometry(r, 12, 8), INK.nose, 0.3), x, y, z);
    return g;
  }
  // Small clouds behind who runs.
  function dust() {
    const g = new T.Group(), puffs = [0, 1, 2, 3, 4, 5].map(() => { const m = mesh(new T.SphereGeometry(0.15, 14, 10), "#e6d2ae", 0.95); m.castShadow = false; g.add(m); return m; });
    return { group: g, step: (t) => puffs.forEach((m, i) => { const f = (t * 1.5 + i / 6) % 1; m.position.set((i % 2 ? 0.2 : -0.2) * (1 + f * 0.6), 0.1 + f * 0.2, -0.55 - f * 0.75); m.scale.setScalar(Math.max(0.001, Math.sin(Math.PI * Math.min(1, f + 0.12)) * (0.7 + f * 0.5))); }) };
  }
  // ---------- the pup ----------
  // Every number of a pose is where a part is, seen from his feet: x to his left, y up, z forward.
  const POSES = {
    stand: { body: [0, 0.74, 0, 0], head: [0, 1.34, 0.56, 0, 0, 0], front: [0, 0.62, 0.34, 0], back: [0, 0.62, -0.36, 0], tail: [0.88, -0.62, -0.5], eyes: 1, bob: 1 },
    sit: { body: [0, 0.68, -0.1, -0.82], head: [0, 1.5, 0.28, 0, 0, 0], front: [0, 0.66, 0.26, -0.06], back: [0, 0.2, -0.16, -1.42], tail: [0.2, -0.6, -1.3], eyes: 1, bob: 1 },
    nap: { body: [0, 0.4, -0.12, 0.02], head: [0.04, 0.44, 0.66, 0.1, 0.16, 0.2], front: [0.05, 0.2, 0.42, -1.5], back: [0.07, 0.2, -0.36, -1.42], tail: [0.4, -0.66, -1.35], eyes: 0, bob: 2.2 },
    sip: { body: [0, 0.68, -0.08, 0.3], head: [0, 0.68, 0.78, 0.55, 0, 0], front: [0, 0.46, 0.24, 0.12], back: [0, 0.66, -0.4, 0], tail: [1.0, -0.56, -0.3], eyes: 0.75, bob: 1 },
    tap: { body: [0, 0.68, -0.1, -0.82], head: [0, 1.46, 0.32, 0.2, 0, 0], front: [0, 0.66, 0.26, -0.06], back: [0, 0.2, -0.16, -1.42], tail: [0.2, -0.6, -1.3], eyes: 1, bob: 1 },
    mat: { body: [0, 0.8, 0, 0], head: [0, 1.36, 0.56, 0.16, 0, 0], front: [0, 0.68, 0.34, 0], back: [0, 0.68, -0.36, 0], tail: [0.94, -0.62, -0.5], eyes: 1, bob: 1 },
    cap: { body: [0, 0.68, -0.1, -0.82], head: [0, 1.5, 0.28, -0.06, 0, 0.08], front: [0, 0.66, 0.26, -0.06], back: [0, 0.2, -0.16, -1.42], tail: [0.2, -0.6, -1.3], eyes: 1, bob: 1 },
    dig: { body: [0, 0.6, -0.12, 0.42], head: [0, 0.72, 0.62, 0.42, 0, 0], front: [0, 0.44, 0.24, -0.5], back: [0, 0.64, -0.46, 0], tail: [0.98, -0.62, -0.2], eyes: 1, bob: 1 },
    nod: { body: [0, 0.74, 0, 0], head: [0, 1.34, 0.56, 0, 0, 0], front: [0, 0.62, 0.34, 0], back: [0, 0.62, -0.36, 0], tail: [0.88, -0.62, -0.5], eyes: 1, bob: 1 },
    hop: { body: [0, 0.76, 0, -0.1], head: [0, 1.38, 0.52, -0.1, 0, 0], front: [0, 0.66, 0.34, -0.85], back: [0, 0.62, -0.32, -0.7], tail: [0.92, -0.6, 0.1], eyes: 1, bob: 1 },
    run: { body: [0, 0.76, 0, 0.04], head: [0, 1.26, 0.68, 0.02, 0, 0], front: [0, 0.68, 0.42, -1.0], back: [0, 0.66, -0.44, 0.95], tail: [0.92, -0.66, -0.95], eyes: 1, bob: 1 },
    hug: { body: [0, 0.68, -0.1, -0.82], head: [0, 1.46, 0.3, 0.12, 0, 0.24], front: [0.06, 0.86, 0.3, -1.2], back: [0.04, 0.2, -0.16, -1.42], tail: [0.2, -0.6, -1.3], eyes: 0, bob: 1.6 },
    bug: { body: [0, 0.68, -0.1, -0.82], head: [0, 1.5, 0.28, -0.12, 0, 0.1], front: [0, 0.66, 0.26, -0.06], back: [0, 0.2, -0.16, -1.42], tail: [0.2, -0.6, -1.3], eyes: 1, bob: 1 },
  };
  function pup() {
    const g = new T.Group(), c = Object.fromEntries(Object.entries(INK).map(([k, v]) => [k, col(v)])), blend = (a, b, t) => a.clone().lerp(b, clamp(t, 0, 1));
    const add = (to, m, x = 0, y = 0, z = 0) => (m.position.set(x, y, z), to.add(m), m);
    // Head: skull, cheeks and muzzle in one piece; a cream blaze and muzzle.
    const head = add(g, new T.Group());
    const skull = melt(0.13, ball(0, 0.04, 0, 0.45, 0.42, 0.42), ball(0.19, -0.13, 0.19, 0.2), ball(-0.19, -0.13, 0.19, 0.2), ball(0, -0.12, 0.37, 0.2, 0.15, 0.2));
    add(head, mesh(clay(skull, [-0.62, -0.5, -0.56, 0.62, 0.62, 0.7], 0.034, (p) => blend(c.gold, c.cream, Math.max(soft(0.3, 0.38, p[2] - 0.32 * Math.abs(p[0]) - 0.45 * Math.max(0, p[1] + 0.02)), soft(0.1, 0.05, Math.abs(p[0]) + 0.1 * p[1]) * soft(0.05, 0.12, p[2])))), "", 0.7));
    const ears = [1, -1].map((s) => {
      const e = add(head, new T.Group(), 0.33 * s, 0.3, -0.02);
      add(e, mesh(clay(melt(0.08, ball(0.05 * s, -0.08, 0, 0.13, 0.14, 0.08), ball(0.12 * s, -0.3, 0.02, 0.15, 0.22, 0.07)), [-0.34, -0.6, -0.16, 0.34, 0.14, 0.18], 0.03, () => c.ear), "", 0.75));
      return e;
    });
    const eyes = [1, -1].map((s) => {
      const e = add(head, new T.Group(), 0.175 * s, 0.07, 0.385);
      const open = add(e, new T.Group());
      add(open, mesh(new T.SphereGeometry(0.066, 20, 16), INK.nose, 0.12)).scale.set(0.9, 1.1, 0.6);
      add(open, new T.Mesh(new T.SphereGeometry(0.02, 10, 8), new T.MeshBasicMaterial({ color: "#ffffff" })), 0.02, 0.03, 0.034);
      const shut = add(e, mesh(new T.TorusGeometry(0.066, 0.013, 8, 16, Math.PI), INK.nose, 0.5), 0.012 * s, 0, 0.05);
      shut.rotation.set(0, 0.4 * s, Math.PI); // Turned with the cheek, or its ends sink into the face.
      return { open, shut };
    });
    add(head, mesh(new T.SphereGeometry(0.072, 20, 14), INK.nose, 0.25), 0, -0.05, 0.56).scale.set(1.15, 0.8, 0.75);
    const smile = [1, -1].map((s) => { const m = add(head, mesh(new T.TorusGeometry(0.05, 0.0105, 8, 12, Math.PI * 0.8), INK.nose, 0.6), 0.05 * s, -0.145, 0.552); m.rotation.set(0.25, 0.25 * s, Math.PI * (s > 0 ? 1.1 : 1.1)); return m; });
    const tongue = add(head, mesh(new T.SphereGeometry(0.06, 16, 12), INK.tongue, 0.5), 0, -0.21, 0.5);
    tongue.scale.set(0.85, 0.32, 1.35);
    // Body with a cream chest, and a collar with a tag.
    const body = add(g, new T.Group());
    add(body, mesh(clay(melt(0.2, ball(0, 0.02, 0.26, 0.36, 0.36, 0.34), ball(0, -0.02, -0.26, 0.37, 0.35, 0.36), ball(0, 0.2, 0.4, 0.2, 0.24, 0.2)), [-0.52, -0.52, -0.76, 0.52, 0.6, 0.76], 0.036, (p) => blend(c.gold, c.cream, Math.max(soft(0.34, 0.46, p[2] - 0.35 * Math.abs(p[0]) - 0.2 * p[1]), soft(-0.2, -0.3, p[1])))), "", 0.7));
    const neck = add(g, new T.Group());
    add(neck, mesh(new T.TorusGeometry(0.265, 0.045, 12, 36), INK.collar, 0.45)).rotation.x = Math.PI / 2;
    const tag = add(neck, mesh(new T.CylinderGeometry(0.066, 0.066, 0.026, 24), INK.glow, 0.3), 0, -0.09, 0.3);
    tag.rotation.x = Math.PI / 2;
    // Legs hang from their hips; the paw is cream.
    const leg = (long) => mesh(clay(melt(0.07, limb([0, 0, 0], [0, -long + 0.12, 0], 0.15, 0.115), ball(0, -long + 0.095, 0.05, 0.135, 0.095, 0.165)), [-0.24, -long - 0.06, -0.22, 0.24, 0.24, 0.28], 0.032, (p) => blend(c.gold, c.cream, soft(-long + 0.27, -long + 0.2, p[1]))), "", 0.7);
    const front = [1, -1].map((s) => { const l = add(g, leg(0.62)); l.userData.side = s; return l; }), back = [1, -1].map((s) => { const l = add(g, leg(0.62)); l.userData.side = s; return l; });
    const tail = add(g, new T.Group());
    add(tail, mesh(clay(melt(0.06, limb([0, 0, 0], [0, 0.24, -0.1], 0.085, 0.075), limb([0, 0.24, -0.1], [0, 0.44, -0.06], 0.075, 0.05)), [-0.16, -0.14, -0.26, 0.16, 0.56, 0.14], 0.028, (p) => blend(c.gold, c.cream, soft(0.3, 0.38, p[1]))), "", 0.7));
    // What a word needs: a bowl to sip from, a drum to tap.
    const bowl = add(g, new T.Group(), 0, 0, 1.18), drum = add(g, new T.Group(), -0.2, 0, 0.86);
    add(bowl, mesh(new T.LatheGeometry([[0, 0], [0.3, 0], [0.36, 0.05], [0.33, 0.22], [0.29, 0.24], [0.26, 0.2], [0.26, 0.12], [0, 0.12]].map(([x, y]) => new T.Vector2(x, y)), 36), INK.blue, 0.35));
    const water = add(bowl, mesh(new T.CircleGeometry(0.265, 32), INK.water, 0.08), 0, 0.185, 0);
    water.rotation.x = -Math.PI / 2;
    add(drum, mesh(new T.CylinderGeometry(0.3, 0.27, 0.3, 36), INK.drum, 0.45), 0, 0.15, 0);
    const skin = add(drum, mesh(new T.CylinderGeometry(0.285, 0.285, 0.03, 36), INK.cream, 0.6), 0, 0.315, 0);
    for (const y of [0.03, 0.29]) add(drum, mesh(new T.TorusGeometry(y > 0.1 ? 0.3 : 0.276, 0.024, 8, 36), INK.glow, 0.4), 0, y, 0).rotation.x = Math.PI / 2;
    // Later words: a striped mat, a cap, and sand to dig in.
    const mat = add(g, new T.Group(), 0, 0, 0.05), cap = add(head, new T.Group(), 0, 0.34, 0.02), sand = add(g, new T.Group(), 0, 0, 0.98);
    for (let i = 0; i < 7; i++) add(mat, mesh(new T.BoxGeometry(0.262, 0.06, 1.7), i % 2 ? INK.cream : INK.red, 0.95), (i - 3) * 0.26, 0.03, 0);
    for (const s of [1, -1]) for (let i = 0; i < 13; i++) add(mat, mesh(new T.BoxGeometry(0.05, 0.03, 0.12), INK.glow, 0.95), (i - 6) * 0.145, 0.03, 0.9 * s);
    add(cap, mesh(new T.SphereGeometry(0.4, 32, 14, 0, Math.PI * 2, 0, Math.PI / 2), INK.blue, 0.6)).scale.set(1, 0.72, 1);
    add(cap, mesh(clay(ball(0, 0, 0, 0.3, 0.035, 0.26), [-0.4, -0.1, -0.36, 0.4, 0.1, 0.36], 0.03, () => c.red), "", 0.6), 0, 0.03, 0.42).rotation.x = 0.14;
    add(cap, mesh(new T.SphereGeometry(0.05, 14, 10), INK.glow, 0.5), 0, 0.29, 0);
    add(sand, mesh(clay(melt(0.1, ball(0.42, 0, 0, 0.3, 0.26, 0.3), ball(-0.42, 0, 0, 0.3, 0.24, 0.3), ball(0, 0, 0.3, 0.4, 0.16, 0.2)), [-0.84, -0.02, -0.42, 0.84, 0.36, 0.6], 0.036, () => col("#d9a862")), "", 0.95));
    const pit = add(sand, new T.Mesh(new T.CircleGeometry(0.27, 28), new T.MeshStandardMaterial({ color: col("#6b4426"), roughness: 1 })), 0, 0.012, 0);
    pit.rotation.x = -Math.PI / 2;
    const clods = [0, 1, 2, 3, 4, 5].map((i) => add(sand, mesh(new T.SphereGeometry(0.05 + (i % 3) * 0.014, 12, 8), "#d9a862", 0.95)));
    // A stick to hop over, a bear to hug, a bug on his nose.
    const bar = add(g, new T.Group(), 0, 0, 0.05), bear = add(g, new T.Group(), 0, 0.62, 0.66), bug = add(head, new T.Group(), 0, 0.02, 0.6), cloud = dust();
    for (const s of [1, -1]) { add(bar, mesh(new T.CylinderGeometry(0.05, 0.06, 0.44, 14), INK.red, 0.5), 0.62 * s, 0.22, 0); add(bar, mesh(new T.SphereGeometry(0.07, 14, 10), INK.glow, 0.4), 0.62 * s, 0.46, 0); }
    add(bar, mesh(new T.CylinderGeometry(0.035, 0.035, 1.24, 14), INK.cream, 0.6), 0, 0.34, 0).rotation.z = Math.PI / 2;
    add(bug, mesh(new T.SphereGeometry(0.1, 24, 16), "#e03a2c", 0.35), 0, 0.03, 0).scale.set(1, 0.75, 1.15);
    add(bug, mesh(new T.SphereGeometry(0.055, 16, 12), INK.nose, 0.4), 0, 0.03, 0.11);
    for (const s of [1, -1]) { for (const [x, y, z] of [[0.05, 0.085, 0.03], [0.055, 0.075, -0.05]]) add(bug, mesh(new T.SphereGeometry(0.02, 10, 8), INK.nose, 0.4), x * s, y, z); add(bug, mesh(new T.CylinderGeometry(0.008, 0.008, 0.09, 6), INK.nose, 0.5), 0.035 * s, 0.105, 0.16).rotation.set(0.5, 0, -0.4 * s); }
    g.add(cloud.group);
    const flat = (p) => [...p.body, ...p.head, ...p.front, ...p.back, ...p.tail, p.eyes, p.bob], now = flat(POSES.stand), speed = now.map(() => 0);
    const me = { group: g, head, pose: "stand", t: 0, look: 0, lookNow: 0, hop: 0, wag: 0, blink: 2, joy: 0, bowl: 0, drum: 0, prop: { mat: 0, cap: 0, dig: 0, hop: 0, hug: 0, bug: 0, run: 0 }, still: null, onbeat: null, water, skin };
    me.do = (pose) => { if (pose === "hug" && !bear.children.length) bear.add(teddy()); me.pose = pose; me.t = 0; me.beat = 0; };
    me.snap = (pose) => { me.do(pose); flat(POSES[pose]).forEach((v, i) => ((now[i] = v), (speed[i] = 0))); me.bowl = +(pose === "sip"); me.drum = +(pose === "tap"); if (pose === "hop") me.t = 0.43; for (const k in me.prop) me.prop[k] = +(k === pose); };
    me.step = (dt, calm) => {
      me.t += dt;
      const to = flat(POSES[me.pose]);
      // A soft spring: quick, a little past, and still.
      for (let s = 0, n = Math.ceil(dt / 0.012); s < n; s++) { const h = dt / n; now.forEach((v, i) => { speed[i] += ((to[i] - v) * 120 - speed[i] * 17) * h; now[i] += speed[i] * h; }); }
      const [bx, by, bz, bp, hx, hy, hz, hp, hyaw, hr, fx, fy, fz, fa, kx, ky, kz, ka, ty, tz, ta, eye, bob] = now, k = calm ? 0.3 : 1;
      me.clock = (me.clock || 0) + dt;
      const breath = Math.sin((me.clock * 2.4) / Math.max(0.6, bob)) * 0.012 * bob;
      me.lookNow += (me.look - me.lookNow) * Math.min(1, dt * 6);
      me.hop = Math.max(0, me.hop - dt / 0.5);
      me.joy = Math.max(0, me.joy - dt);
      const lap = me.pose === "sip" && me.t > 0.5 ? Math.max(0, Math.sin((me.t - 0.5) * 11)) : 0;
      // The paw comes down on the drum twice a second.
      const wave = me.pose === "tap" && me.t > 0.45 ? (me.t - 0.45) * 2 : 0, turn = wave % 1, up = wave ? (turn < 0.62 ? soft(0, 0.5, turn) : 1 - soft(0.62, 0.8, turn)) : 0, beats = Math.floor(wave + 0.2);
      if (wave && beats > me.beat) { me.beat = beats; me.hit = 1; me.onbeat?.(); }
      me.hit = Math.max(0, (me.hit || 0) - dt * 5);
      // Paws that scrape: on the mat slowly, in the sand quickly. And a nod, three times, then a rest.
      const rub = me.pose === "mat" && me.t > 0.4 ? Math.sin((me.t - 0.4) * 8) : me.pose === "dig" && me.t > 0.3 ? Math.sin((me.t - 0.3) * 15) : 0, scrapes = Math.floor(((me.t - 0.35) * (me.pose === "dig" ? 15 : 8)) / Math.PI);
      if (rub && scrapes > me.beat) { me.beat = scrapes; if (scrapes % 2) me.onbeat?.(); }
      const nod = me.pose !== "nod" ? 0 : me.still !== null ? me.still : me.t > 0.35 && (me.t - 0.35) % 2.6 < 1.65 ? 0.5 - 0.5 * Math.cos(((me.t - 0.35) % 2.6) * ((Math.PI * 6) / 1.65)) : 0;
      // Up and over, again and again; running, his legs reach out and gather.
      const air = me.pose === "hop" ? Math.max(0, Math.sin(Math.PI * ((me.t % 0.8) / 0.8) * 1.25)) * (calm ? 0.8 : 1) : 0, run = me.pose === "run", stride = run ? Math.cos((me.t - 0.767) * 11) : me.pose === "hop" ? 0.25 + air * 0.75 : 1;
      const step = me.pose === "hop" ? Math.floor(me.t / 0.8) : run ? Math.floor(me.t * 3.5) : ["hug", "bug"].includes(me.pose) ? +(me.t > 0.45) : 0;
      if (step > me.beat) { me.beat = step; me.onbeat?.(); }
      g.position.y = Math.sin(Math.PI * me.hop) * 0.42 * k;
      const high = air * 0.3 + (run ? Math.max(0, stride) * 0.09 * k : 0);
      body.position.set(bx, by + breath + high, bz);
      body.rotation.x = bp;
      body.scale.set(1 + breath, 1 + breath * 1.4, 1);
      head.position.set(hx, hy + breath * 1.4 - lap * 0.035 - nod * 0.13 + high, hz + nod * 0.05);
      head.rotation.set(hp + lap * 0.06 + nod * 0.72 - (me.still === 0 ? 0.22 : 0), hyaw + (["nap", "sip", "dig"].includes(me.pose) ? 0 : me.lookNow), hr + (me.joy ? Math.sin(me.clock * 9) * 0.07 * k : 0));
      neck.position.set(mix(bx, hx, 0.62), mix(by, hy, 0.58) + breath + high, mix(bz, hz, 0.62) - 0.02);
      neck.rotation.x = me.pose === "nap" ? 1.1 : 0.25 + hp * 0.5 + bp * 0.2;
      ears.forEach((e, i) => { const s = i ? -1 : 1; e.rotation.set(-hp * 0.55, 0, s * (0.12 + Math.sin(Math.PI * me.hop) * 0.55 * k + (me.joy ? 0.1 : 0) + air * 0.5 + (run ? 0.35 + stride * 0.15 : 0) + Math.sin(me.clock * 1.7 + i) * 0.015)); });
      me.blink -= dt;
      if (me.blink < -0.13) me.blink = 2.2 + Math.random() * 2.6;
      const wide = clamp(eye, 0, 1) * (me.blink < 0 ? 0.08 : 1);
      eyes.forEach((e) => { e.open.visible = wide > 0.2; e.open.scale.y = Math.max(0.2, wide); e.shut.visible = !e.open.visible; });
      tongue.position.set(0, -0.2 - lap * 0.05, 0.47 + lap * 0.07);
      tongue.visible = me.pose === "sip" || run || me.joy > 0;
      smile.forEach((m) => (m.visible = me.pose !== "sip"));
      front.forEach((l) => { const s = l.userData.side; l.position.set(0.2 * s + fx * s, fy + breath * 0.5 + high, fz); l.rotation.set(fa * stride, 0, me.pose === "hug" ? -0.34 * s : 0); if (s < 0 && me.pose === "tap") { l.rotation.x = mix(fa, -1.12 - up * 0.62, soft(0.05, 0.4, me.t)); l.position.y += 0.05; } if (rub) { l.rotation.x += rub * s * (me.pose === "dig" ? 0.55 : 0.3); l.position.y += Math.max(0, rub * s) * 0.05; } });
      back.forEach((l) => { const s = l.userData.side; l.position.set(0.23 * s + kx * s, ky + high, kz); l.rotation.set(ka * stride, ka < -0.5 && !air && me.pose !== "hop" ? 0.42 * s : 0, 0); });
      tail.position.set(0, ty + high, tz);
      tail.rotation.set(ta, 0, Math.sin(me.clock * (me.joy ? 17 : 6)) * (me.pose === "nap" ? 0.04 : me.joy ? 0.6 : 0.26) * k);
      me.bowl += ((me.pose === "sip") - me.bowl) * Math.min(1, dt * 9);
      me.drum += ((me.pose === "tap") - me.drum) * Math.min(1, dt * 9);
      bowl.scale.setScalar(Math.max(0.001, me.bowl));
      drum.scale.setScalar(Math.max(0.001, me.drum));
      bowl.visible = me.bowl > 0.02;
      drum.visible = me.drum > 0.02;
      for (const n in me.prop) me.prop[n] += ((me.pose === n) - me.prop[n]) * Math.min(1, dt * 9);
      cloud.step(me.t);
      bug.rotation.y = Math.sin(me.clock * 1.6) * 0.5 * k;
      bug.position.y = 0.02 + Math.abs(Math.sin(me.clock * 9)) * 0.006;
      [[mat, "mat"], [cap, "cap"], [sand, "dig"], [bar, "hop"], [bear, "hug"], [bug, "bug"], [cloud.group, "run"]].forEach(([p, n]) => { p.visible = me.prop[n] > 0.02; p.scale.setScalar(Math.max(0.001, me.prop[n])); });
      cap.position.y = 0.3 + (1 - me.prop.cap) * 0.7; // It drops onto his head.
      clods.forEach((b, i) => { const f = (me.t * 1.5 + i / 6) % 1, s = i % 2 ? 1 : -1; b.visible = me.pose === "dig" && me.t > 0.4; b.position.set(s * (0.1 + f * (0.5 + (i % 3) * 0.14)), 0.05 + Math.sin(Math.PI * f) * (0.62 + (i % 3) * 0.16), 0.05 + f * 0.25 * ((i % 3) - 1)); });
      water.position.y = 0.185 + lap * 0.008;
      skin.position.y = 0.315 - me.hit * 0.02;
    };
    return me;
  }

  // ---------- the letters ----------
  const SIZE = 0.00152, DEEP = 0.2;
  // The outline of letters or digits, side by side, and how wide they are.
  function outline(text) {
    const path = new T.ShapePath();
    let w = 0;
    for (const c of text) {
      const [wide, d] = Shapes()[c], n = d.split(" "), x = w;
      for (let i = 0; i < n.length;) {
        const op = n[i++], take = (k) => n.slice(i, (i += k)).map((v, q) => (q % 2 ? +v : x + +v));
        if (op === "M") path.moveTo(...take(2));
        else if (op === "L") path.lineTo(...take(2));
        else if (op === "Q") path.quadraticCurveTo(...take(4));
        else if (op === "C") path.bezierCurveTo(...take(6));
      }
      w += wide;
    }
    return { shapes: path.toShapes(), w };
  }
  // Two letters that make one sound are one piece: ck.
  function letter(ch) {
    const { shapes, w } = outline(ch), g = new T.ExtrudeGeometry(shapes, { depth: DEEP / SIZE, bevelEnabled: true, bevelThickness: 34, bevelSize: 20, bevelOffset: -6, bevelSegments: 5, curveSegments: 10 });
    g.translate(-w / 2, 0, -DEEP / SIZE / 2);
    g.scale(SIZE, SIZE, SIZE);
    const vowel = "aeiou".includes(ch), m = mesh(g, vowel ? INK.blue : INK.red, 0.34);
    m.material.emissive = col(vowel ? "#5aa6ff" : "#ff8a5c");
    m.material.emissiveIntensity = 0;
    const holder = new T.Group();
    holder.add(m);
    return { ch, group: holder, mesh: m, wide: w * SIZE, x: 0, y: 0, lift: 0, glow: 0, hop: 0, tilt: 0 };
  }

  // ---------- the room ----------
  function room() {
    const g = new T.Group(), floor = new T.Mesh(new T.PlaneGeometry(80, 80), new T.MeshStandardMaterial({ color: col(INK.floor), roughness: 0.95 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    const rug = mesh(new T.CylinderGeometry(1.75, 1.8, 0.07, 72), INK.rug, 0.95), edge = mesh(new T.TorusGeometry(1.76, 0.05, 10, 90), INK.rugEdge, 0.9);
    rug.position.set(0, 0.035, 0);
    edge.position.y = 0.05;
    edge.rotation.x = Math.PI / 2;
    const seat = new T.Group();
    seat.add(rug, edge);
    // The rail: a rounded plank. The letters stand in front of it, so that the tail of a p hangs free.
    const s = new T.Shape(), W = 2.62, H = 0.17, R = 0.17;
    s.moveTo(-W + R, -H); s.lineTo(W - R, -H); s.absarc(W - R, 0, R, -Math.PI / 2, Math.PI / 2, false); s.lineTo(-W + R, H); s.absarc(-W + R, 0, R, Math.PI / 2, Math.PI * 1.5, false);
    const rail = mesh(new T.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 4, curveSegments: 12 }), INK.wood, 0.7), feet = [-1.9, 1.9].map((x) => { const f = mesh(new T.CylinderGeometry(0.1, 0.13, 0.5, 20), INK.wood, 0.75); f.position.set(x, 0.24, -0.02); return f; });
    rail.position.set(0, 0.52, -0.16);
    const desk = new T.Group();
    desk.add(rail, ...feet);
    // In front, where a phone held upright shows the floor: a rug, and what somebody has left lying there.
    const front = new T.Group(), mat = mesh(new T.CylinderGeometry(1.95, 1.98, 0.05, 72), INK.blue, 0.95), rim = mesh(new T.TorusGeometry(1.9, 0.06, 10, 90), INK.cream, 0.9);
    mat.position.y = 0.025; rim.position.y = 0.05; rim.rotation.x = Math.PI / 2;
    const blocks = new T.Group(), balls = new T.Group();
    front.add(mat, rim, blocks, balls);
    for (const [x, z, y, turn, color] of [[-1.45, 0.1, 0, 0.4, INK.red], [-0.98, -0.28, 0, -0.2, INK.gold], [-1.24, -0.06, 0.42, 0.7, INK.rug]]) { const b = mesh(new T.BoxGeometry(0.42, 0.42, 0.42), color, 0.6); b.position.set(x, 0.26 + y, z); b.rotation.y = turn; blocks.add(b); }
    const toy = mesh(new T.SphereGeometry(0.34, 28, 20), INK.gold, 0.45), band = mesh(new T.TorusGeometry(0.335, 0.045, 10, 48), INK.red, 0.5);
    toy.position.set(1.3, 0.38, -0.05); band.position.copy(toy.position); band.rotation.set(0.5, 0.4, 0);
    balls.add(toy, band);
    // The page shows it where there is room: upright before the stage; on its side the blocks lie left of the stage and the ball right of it, without the rug.
    front.lay = (side) => { mat.visible = rim.visible = !side; blocks.position.set(side ? -2 : 0, 0, side ? -4.6 : 0); balls.position.set(side ? 1.95 : 0, 0, side ? -4.6 : 0); };
    front.position.z = 4.55; front.visible = false;
    // Over the stage paper clouds and stars hang on strings and swing softly: a phone held upright shows a lot of wall there.
    const sky = new T.Group(), star = new T.Shape(), white = col("#fffdf6"), puff = clay(melt(0.16, ball(-0.42, 0, 0, 0.34, 0.26, 0.22), ball(0, 0.12, 0, 0.42, 0.38, 0.26), ball(0.44, 0.01, 0, 0.32, 0.25, 0.21)), [-0.95, -0.45, -0.45, 0.95, 0.68, 0.45], 0.06, () => white);
    for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5, r = i % 2 ? 0.15 : 0.31; star[i ? "lineTo" : "moveTo"](Math.sin(a) * r, Math.cos(a) * r); }
    const spark = new T.ExtrudeGeometry(star, { depth: 0.07, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 }), string = new T.CylinderGeometry(0.011, 0.011, 7, 5), TOP = 10;
    for (const [x, y, s, color] of [[-1.3, 4.35, 1], [1.38, 4.95, 0.9], [0.1, 6.05, 0.85], [0.3, 4.7, 0.95, INK.gold], [-0.5, 5.4, 0.8, INK.red], [1.85, 4.1, 0.75, INK.blue], [-1.9, 5.5, 0.8, INK.gold], [1.05, 5.95, 0.7, INK.rug], [-3.35, 3.05, 0.95], [3.45, 2.75, 1], [-2.9, 2.45, 0.8, INK.gold], [2.85, 3.35, 0.8, INK.red], [-4.1, 2.1, 0.75, INK.blue], [4.2, 3.55, 0.75, INK.gold]]) { // The last six hang beside the stage: a phone on its side shows those.
      const it = new T.Group(), body = mesh(color ? spark : puff, color, 0.85), line = mesh(string, INK.wood, 0.9);
      body.scale.setScalar(s);
      body.position.y = y - TOP;
      line.position.y = y - TOP + 3.5 + 0.2 * s;
      for (const m of [body, line]) m.castShadow = m.receiveShadow = false;
      it.add(line, body);
      it.position.set(x, TOP, -1.15);
      sky.add(it);
    }
    sky.visible = false; // Like the rug: the page shows it.
    g.add(floor, seat, desk, front, sky);
    return { group: g, seat, desk, rail, front, sky };
  }

  const api = { T, INK, POSES, pup, teddy, dust, letter, outline, room, mesh, clay, ball, limb, melt, col, clamp, mix, soft };
  if (typeof module === "object") module.exports = api;
  else root.LessonScene = api;
})(typeof window === "object" ? window : globalThis);
