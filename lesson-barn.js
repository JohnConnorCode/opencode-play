/* The barn, for the lesson (lesson.html?gift): it stays shut while he reads, like the present in lesson-gift.js.
   When he has read the word its doors swing open, and the animal walks out and moves its own way. Drawn without a browser by scripts/preview-pup.cjs. */
(function (root) {
  "use strict";
  const S = root.LessonScene || require("./lesson-gift.js"), { T, mesh, clay, melt, ball, limb, soft, mix, clamp, col } = S;
  const RED = "#c2412f", CREAM = "#fff0d6", WOOD = "#8a5a34", DARK = "#3a2219", ROOF = "#5b6b78", INK = "#2b1c16";
  const box = (x, y, z, r) => (p) => { const q = [Math.abs(p[0]) - x + r, Math.abs(p[1]) - y + r, Math.abs(p[2]) - z + r]; return Math.hypot(...q.map((v) => Math.max(v, 0))) + Math.min(0, Math.max(...q)) - r; };
  const add = (to, m, x = 0, y = 0, z = 0) => (m.position.set(x, y, z), to.add(m), m);
  const block = (x, y, z, r, color, rough = 0.8) => mesh(clay(box(x, y, z, r), [-x - 0.09, -y - 0.09, -z - 0.09, x + 0.09, y + 0.09, z + 0.09], Math.max(0.024, Math.min(x, y, z) / 5), () => col(color)), "", rough);
  // Four legs, a head and a tail; what makes each one itself is in ears, nose, tail and coat.
  const COATS = {
    cat: { coat: "#8f9aa8", mark: "#5f6b7b", belly: "#f3f0ea", long: 0.5, thick: 0.9 },
    dog: { coat: "#f5eee2", mark: "#7a4a2c", belly: "#f5eee2", long: 0.52, thick: 1 },
    pig: { coat: "#f2a3a8", mark: "#e58a92", belly: "#f8bcc0", long: 0.34, thick: 1.28 },
    ram: { coat: "#5a4a42", mark: "#4a3b34", belly: "#6b584d", long: 0.42, thick: 1.08 },
    horse: { coat: "#b0693a", mark: "#4a2c1c", belly: "#d9a679", long: 0.5, thick: 0.98 },
    rat: { coat: "#a9825f", mark: "#8a6547", belly: "#ead8c2", long: 0.26, thick: 0.84 },
  };
  function beast(kind) {
    const { coat, mark, belly, long, thick } = COATS[kind], g = new T.Group(), body = add(g, new T.Group(), 0, long + 0.24 * thick, 0), head = add(body, new T.Group(), 0, 0.3, 0.46), C = col(coat), M = col(mark), B = col(belly), blend = (a, b, t) => a.clone().lerp(b, clamp(t, 0, 1));
    const paint = kind === "cat" ? (p) => blend(blend(C, M, soft(0.02, 0.06, Math.abs(((p[2] + 2) % 0.2) - 0.1)) * soft(0.02, 0.14, p[1])), B, soft(-0.12, -0.2, p[1])) : kind === "dog" ? (p) => blend(C, M, Math.max(soft(0.3, 0.26, Math.hypot(p[0] - 0.24, p[1] - 0.14, p[2] + 0.1)), soft(0.24, 0.2, Math.hypot(p[0] + 0.22, p[1] - 0.18, p[2] + 0.36)))) : (p) => blend(C, B, soft(-0.12, -0.24, p[1]));
    add(body, mesh(clay(melt(0.16, ball(0, 0, 0.2, 0.27 * thick, 0.27 * thick, 0.28), ball(0, 0, -0.2, 0.28 * thick, 0.27 * thick, 0.3)), [-0.46, -0.46, -0.62, 0.46, 0.46, 0.6], 0.034, paint), "", 0.75));
    // Head.
    const face = kind === "cat" ? (p) => blend(blend(C, M, soft(0.05, 0.02, Math.abs(((Math.abs(p[0]) + 0.05) % 0.11) - 0.055)) * soft(0.14, 0.2, p[1])), B, soft(0.13, 0.08, Math.hypot(p[0] * 0.8, p[1] + 0.12)) * soft(0.12, 0.2, p[2])) : kind === "dog" ? (p) => blend(C, M, soft(0.2, 0.17, Math.hypot(p[0] - 0.15, p[1] - 0.07, p[2] - 0.22))) : (p) => blend(C, B, soft(-0.05, -0.14, p[1]));
    add(head, mesh(clay(melt(0.1, ball(0, 0.04, 0, 0.32, 0.29, 0.29), ball(0.11, -0.09, 0.16, 0.13), ball(-0.11, -0.09, 0.16, 0.13), kind === "dog" ? ball(0, -0.09, 0.28, 0.13, 0.11, 0.15) : kind === "horse" ? ball(0, -0.14, 0.3, 0.16, 0.14, 0.2) : kind === "rat" ? ball(0, -0.09, 0.27, 0.09, 0.08, 0.2) : ball(0, -0.08, 0.2, 0.13, 0.1, 0.1)), [-0.44, -0.36, -0.4, 0.44, 0.44, 0.54], 0.03, face), "", 0.75));
    const ears = [1, -1].map((s) => {
      const e = add(head, new T.Group(), (kind === "cat" ? 0.18 : 0.24) * s, 0.24, 0);
      if (kind === "cat" || kind === "horse") {
        const cat = kind === "cat", o = add(e, mesh(new T.ConeGeometry(0.12, 0.26, 4), cat ? mark : coat, 0.75), 0, 0.09, 0), i = add(e, mesh(new T.ConeGeometry(0.07, 0.17, 4), cat ? "#f0a9a4" : mark, 0.8), 0, 0.07, 0.045);
        for (const m of [o, i]) { m.rotation.y = Math.PI / 4; m.scale.z = 0.55; }
        e.rotation.z = -0.25 * s;
      } else if (kind === "dog") add(e, mesh(clay(melt(0.06, ball(0.03 * s, -0.04, 0, 0.1, 0.1, 0.06), ball(0.09 * s, -0.22, 0.02, 0.11, 0.17, 0.055)), [-0.26, -0.46, -0.13, 0.26, 0.12, 0.14], 0.026, () => M), "", 0.8));
      else if (kind === "rat") { add(e, mesh(new T.SphereGeometry(0.17, 24, 16), mark, 0.75), 0.03 * s, 0.08, 0).scale.z = 0.28; add(e, mesh(new T.SphereGeometry(0.12, 20, 14), "#f0a9a4", 0.8), 0.03 * s, 0.075, 0.03).scale.z = 0.24; }
      else { add(e, mesh(clay(melt(0.05, ball(0, 0, 0, 0.1, 0.09, 0.045), ball(0.02 * s, -0.04, 0.09, 0.075, 0.07, 0.05)), [-0.2, -0.18, -0.12, 0.2, 0.14, 0.2], 0.024, () => M), "", 0.75)); e.rotation.z = -0.35 * s; }
      return e;
    });
    const eyes = [1, -1].map((s) => {
      const e = add(head, new T.Group(), 0.125 * s, 0.07, 0.262);
      if (kind === "cat") { add(e, mesh(new T.SphereGeometry(0.07, 20, 14), "#bfe07a", 0.2)).scale.z = 0.5; add(e, mesh(new T.SphereGeometry(0.052, 16, 12), INK, 0.15), 0, 0, 0.022).scale.set(0.6, 1.1, 0.45); }
      else add(e, mesh(new T.SphereGeometry(0.052, 18, 12), INK, 0.12)).scale.set(0.95, 1.1, 0.6);
      add(e, new T.Mesh(new T.SphereGeometry(0.015, 8, 6), new T.MeshBasicMaterial({ color: "#ffffff" })), 0.016, 0.024, kind === "cat" ? 0.044 : 0.03);
      return e;
    });
    if (kind === "pig") {
      const disc = add(head, mesh(clay(ball(0, 0, 0, 0.145, 0.115, 0.07), [-0.22, -0.19, -0.13, 0.22, 0.19, 0.13], 0.024, () => M), "", 0.7), 0, -0.05, 0.315);
      for (const s of [1, -1]) add(disc, mesh(new T.SphereGeometry(0.026, 12, 8), "#a8505c", 0.8), 0.05 * s, 0.005, 0.066).scale.set(0.8, 1.2, 0.35);
    } else { const [r, y, z, c] = { cat: [0.032, -0.035, 0.325, "#e0787c"], dog: [0.052, -0.035, 0.435, INK], ram: [0.04, -0.05, 0.3, INK], horse: [0.026, -0.1, 0.5, INK], rat: [0.04, -0.075, 0.465, "#e0787c"] }[kind]; add(head, mesh(new T.SphereGeometry(r, 16, 12), c, 0.3), 0, y, z).scale.set(1.2, 0.85, 0.7); }
    for (const s of [1, -1]) {
      const m = add(head, mesh(new T.TorusGeometry(0.036, 0.009, 8, 12, Math.PI * 0.85), INK, 0.6), 0.036 * s, { cat: -0.085, dog: -0.115, pig: -0.175, ram: -0.115, rat: -0.135, horse: -0.2 }[kind], { cat: 0.318, dog: 0.425, pig: 0.27, ram: 0.295, rat: 0.4, horse: 0.47 }[kind]);
      m.rotation.set(0.2, 0.2 * s, Math.PI * 1.08);
      if (["cat", "rat"].includes(kind)) for (const a of [-0.16, 0.05, 0.26]) { const w = add(head, mesh(new T.CylinderGeometry(0.006, 0.004, 0.26, 6), "#ffffff", 0.5), (kind === "cat" ? 0.25 : 0.19) * s, -0.08 + a * 0.12, kind === "cat" ? 0.27 : 0.36); w.rotation.set(0, -0.35 * s, Math.PI / 2 + a * s); }
    }
    const tongue = kind === "dog" ? add(head, mesh(new T.SphereGeometry(0.045, 14, 10), S.INK.tongue, 0.5), 0, -0.165, 0.4) : null;
    if (tongue) tongue.scale.set(0.85, 0.35, 1.4);
    if (kind === "dog") add(body, mesh(new T.TorusGeometry(0.2, 0.034, 10, 30), "#2a6fbd", 0.5), 0, 0.17, 0.36).rotation.x = Math.PI / 2 - 0.65;
    if (kind === "ram") {
      // Wool in curls, and two horns that roll up.
      const curls = Array.from({ length: 34 }, (_, i) => { const y = 1 - ((i + 0.5) / 34) * 1.72, a = i * 2.4, r = Math.sqrt(Math.max(0, 1 - y * y)); return ball(Math.cos(a) * r * 0.35, y * 0.3 + 0.02, Math.sin(a) * r * 0.5 - 0.04, 0.115); });
      add(body, mesh(clay(melt(0.03, ball(0, 0.03, 0.01, 0.37, 0.34, 0.54), ...curls), [-0.56, -0.44, -0.72, 0.56, 0.54, 0.64], 0.032, () => col("#f7eedd")), "", 0.95));
      add(head, mesh(clay(melt(0.03, ball(0, 0.27, -0.06, 0.15), ball(0.13, 0.24, -0.08, 0.12), ball(-0.13, 0.24, -0.08, 0.12), ball(0, 0.27, 0.08, 0.11)), [-0.32, 0.06, -0.3, 0.32, 0.5, 0.26], 0.03, () => col("#f7eedd")), "", 0.95));
      for (const s of [1, -1]) {
        const turn = new T.CatmullRomCurve3(Array.from({ length: 22 }, (_, i) => { const a = 1.9 - i * 0.3, r = 0.23 - i * 0.0072; return new T.Vector3((0.27 + i * 0.0085) * s, 0.13 + Math.sin(a) * r, -0.05 - Math.cos(a) * r); }));
        for (let i = 0; i < 26; i++) { const t = i / 25, b = add(head, mesh(new T.SphereGeometry(mix(0.078, 0.028, t), 14, 10), i % 2 ? "#c39a5c" : "#dcb878", 0.6)); b.position.copy(turn.getPoint(t)); }
      }
    }
    if (kind === "horse") for (const [y, z, r, x = 0] of [[0.2, 0.27, 0.075], [0.29, 0.21, 0.095], [0.36, 0.08, 0.125], [0.36, -0.08, 0.14], [0.29, -0.2, 0.15, 0.05], [0.16, -0.28, 0.16, 0.09], [0.0, -0.3, 0.16, 0.12], [-0.14, -0.28, 0.14, 0.14]]) add(head, mesh(new T.SphereGeometry(r, 16, 12), mark, 0.9), x, y, z);
    const tail = add(body, new T.Group(), 0, 0.1, -0.42 - (thick - 1) * 0.1);
    if (kind === "horse") add(tail, mesh(clay(melt(0.05, limb([0, 0.06, 0], [0, 0.0, -0.16], 0.07, 0.09), limb([0, 0, -0.16], [0, -0.38, -0.22], 0.1, 0.05)), [-0.18, -0.52, -0.38, 0.18, 0.2, 0.12], 0.028, () => M), "", 0.9));
    else if (kind === "cat") add(tail, mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[0, 0, 0], [0, 0.18, -0.16], [0, 0.45, -0.17], [0.03, 0.66, -0.06], [0.05, 0.72, 0.05]].map((p) => new T.Vector3(...p))), 30, 0.05, 12), mark, 0.75)), add(tail, mesh(new T.SphereGeometry(0.05, 14, 10), mark, 0.75), 0.05, 0.72, 0.05);
    else if (kind === "dog") add(tail, mesh(clay(limb([0, 0, 0], [0, 0.32, -0.2], 0.065, 0.04), [-0.12, -0.12, -0.3, 0.12, 0.42, 0.12], 0.026, (p) => blend(C, M, soft(0.18, 0.24, p[1]))), "", 0.75));
    else if (kind === "ram") add(tail, mesh(new T.SphereGeometry(0.1, 16, 12), "#f7eedd", 0.95), 0, 0, -0.2);
    else if (kind === "rat") add(tail, mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[0, -0.08, 0.06], [0, -0.06, -0.2], [0.1, 0.06, -0.42], [0.26, 0.28, -0.44], [0.36, 0.5, -0.3]].map((p) => new T.Vector3(...p))), 34, 0.034, 10), "#e39a92", 0.7));
    else { const l = Array.from({ length: 26 }, (_, i) => new T.Vector3(Math.sin(i * 0.5) * 0.06, 0.02 + Math.cos(i * 0.5) * 0.06, -i * 0.0085)); add(tail, mesh(new T.TubeGeometry(new T.CatmullRomCurve3(l), 60, 0.023, 8), mark, 0.75)); }
    const legs = [[0.16, 0.24], [-0.16, 0.24], [0.16, -0.26], [-0.16, -0.26]].map(([x, z]) => {
      const l = add(g, new T.Group(), x * thick, long + 0.08, z);
      add(l, mesh(clay(melt(0.05, limb([0, 0, 0], [0, -long + 0.02, 0], 0.095 * Math.sqrt(thick), 0.08), ball(0, -long - 0.01, 0.03, 0.095, 0.065, 0.115)), [-0.18, -long - 0.1, -0.18, 0.18, 0.2, 0.2], 0.026, (p) => (p[1] < -long + 0.06 ? ({ pig: col("#a8505c"), ram: col(INK), horse: M }[kind] || B) : C)), "", 0.75));
      return l;
    });
    g.userData = { body, head, ears, eyes, tail, legs, tall: body.position.y };
    return g;
  }
  // Two legs, a beak and wings.
  function bird(kind) {
    const hen = kind === "hen", g = new T.Group(), body = add(g, new T.Group(), 0, 0.5, 0), coat = col(hen ? "#fdf6ea" : "#ffd23e"), dim = col(hen ? "#ecdcc2" : "#f2b32a"), beak = hen ? "#f5b32a" : "#ff8f2e";
    const shape = hen ? melt(0.13, ball(0, 0, 0, 0.34, 0.31, 0.38), ball(0, 0.3, 0.24, 0.17, 0.24, 0.17), ball(0, 0.52, 0.28, 0.2), ball(0, 0.28, -0.38, 0.11, 0.24, 0.15)) : melt(0.1, ball(0, -0.05, -0.02, 0.35, 0.27, 0.43), ball(0, 0.22, 0.24, 0.14, 0.24, 0.14), ball(0, 0.5, 0.28, 0.225), ball(0, 0.14, -0.44, 0.11, 0.1, 0.15));
    add(body, mesh(clay(shape, [-0.52, -0.42, -0.72, 0.52, 0.86, 0.66], 0.034, (p) => coat.clone().lerp(dim, Math.max(soft(-0.05, -0.3, p[1]), hen ? soft(-0.34, -0.5, p[2]) : 0))), "", 0.8));
    const wings = [1, -1].map((s) => { const w = add(body, new T.Group(), 0.31 * s, 0.12, 0.06); add(w, mesh(clay(melt(0.05, ball(0.02 * s, -0.1, -0.06, 0.06, 0.16, 0.24), ball(0.03 * s, -0.12, -0.27, 0.045, 0.09, 0.13)), [-0.16, -0.36, -0.5, 0.16, 0.16, 0.28], 0.026, () => dim), "", 0.8)); return w; });
    if (hen) {
      add(body, mesh(new T.ConeGeometry(0.075, 0.19, 14), beak, 0.5), 0, 0.49, 0.53).rotation.x = Math.PI / 2;
      for (const [y, z, r] of [[0.74, 0.36, 0.062], [0.78, 0.26, 0.075], [0.74, 0.16, 0.062]]) add(body, mesh(new T.SphereGeometry(r, 16, 12), "#dc3b2e", 0.6), 0, y, z).scale.x = 0.55;
      for (const s of [1, -1]) add(body, mesh(new T.SphereGeometry(0.05, 14, 10), "#dc3b2e", 0.6), 0.04 * s, 0.37, 0.47).scale.set(0.7, 1.4, 0.7);
    } else add(body, mesh(clay(melt(0.03, ball(0, 0.46, 0.5, 0.13, 0.035, 0.13), ball(0, 0.49, 0.44, 0.1, 0.06, 0.08)), [-0.2, 0.36, 0.3, 0.2, 0.6, 0.7], 0.022, () => col(beak)), "", 0.5));
    const eyes = [1, -1].map((s) => { const e = add(body, new T.Group(), (hen ? 0.13 : 0.145) * s, hen ? 0.57 : 0.56, hen ? 0.42 : 0.44); add(e, mesh(new T.SphereGeometry(0.042, 16, 12), INK, 0.12)); add(e, new T.Mesh(new T.SphereGeometry(0.013, 8, 6), new T.MeshBasicMaterial({ color: "#ffffff" })), 0.012 * s, 0.018, 0.034); return e; });
    const legs = [1, -1].map((s) => {
      const l = add(g, new T.Group(), 0.14 * s, 0.28, 0);
      add(l, mesh(new T.CylinderGeometry(0.03, 0.03, 0.28, 12), beak, 0.6), 0, -0.12, 0);
      if (hen) for (const a of [-0.5, 0, 0.5]) { const t = add(l, mesh(new T.CylinderGeometry(0.022, 0.018, 0.18, 10), beak, 0.6), Math.sin(a) * 0.08, -0.25, Math.cos(a) * 0.08); t.rotation.set(Math.PI / 2, 0, -a); }
      else add(l, mesh(clay(ball(0, 0, 0, 0.12, 0.03, 0.15), [-0.18, -0.08, -0.2, 0.18, 0.08, 0.2], 0.022, () => col(beak)), "", 0.6), 0, -0.25, 0.07);
      return l;
    });
    g.userData = { bird: body, wings, eyes, legs };
    return g;
  }
  // Red with black dots.
  function bug() {
    const g = new T.Group(), body = add(g, new T.Group(), 0, 0.4, 0), shell = add(body, mesh(new T.SphereGeometry(0.46, 40, 24), "#e03a2c", 0.35));
    shell.scale.set(1, 0.72, 1.06);
    add(body, mesh(new T.SphereGeometry(0.445, 32, 18), INK, 0.6), 0, -0.05, 0).scale.set(1, 0.62, 1.05);
    const seam = add(body, mesh(new T.TorusGeometry(0.46, 0.013, 8, 48, Math.PI), INK, 0.6)); seam.rotation.y = Math.PI / 2; seam.scale.set(1.06, 0.725, 1);
    for (const [a, b, r] of [[0.75, 0.85, 0.085], [0.6, 2.2, 0.085], [1.12, 1.55, 0.075], [1.15, 0.45, 0.06], [1.12, 2.7, 0.06]]) for (const s of [1, -1]) { const x = Math.sin(a) * Math.sin(b), y = Math.cos(a), z = Math.sin(a) * Math.cos(b), d = add(body, mesh(new T.SphereGeometry(r, 18, 12), INK, 0.5), x * 0.455 * s, y * 0.33, z * 0.48); d.scale.z = 0.22; d.lookAt(new T.Vector3(x * 2 * s, y * 2.8, z * 1.9)); }
    const head = add(body, new T.Group(), 0, 0.02, 0.5);
    add(head, mesh(new T.SphereGeometry(0.22, 28, 18), INK, 0.45)).scale.set(1.1, 0.95, 0.85);
    const eyes = [1, -1].map((s) => { const e = add(head, new T.Group(), 0.1 * s, 0.06, 0.13); add(e, mesh(new T.SphereGeometry(0.075, 18, 12), "#ffffff", 0.3)); add(e, mesh(new T.SphereGeometry(0.04, 14, 10), INK, 0.15), 0.005 * s, 0, 0.05); return e; });
    for (const s of [1, -1]) { add(head, mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[0.08 * s, 0.16, 0.02], [0.12 * s, 0.34, 0.06], [0.2 * s, 0.42, 0.16]].map((p) => new T.Vector3(...p))), 16, 0.016, 8), INK, 0.6)); add(head, mesh(new T.SphereGeometry(0.036, 12, 10), INK, 0.6), 0.2 * s, 0.42, 0.16); }
    const legs = [0.26, 0, -0.26].flatMap((z) => [1, -1].map((s) => { const l = add(body, new T.Group(), 0.34 * s, -0.12, z), a = add(l, mesh(new T.CylinderGeometry(0.03, 0.026, 0.34, 10), INK, 0.6), 0.11 * s, -0.1, 0); a.rotation.z = 0.85 * s; return l; }));
    g.userData = { bug: body, head, eyes, legs };
    return g;
  }
  const WORDS = ["ant", "cat", "dog", "pig", "hen", "duck", "ram", "rat", "bug", "horse"], POSES = Object.fromEntries(["stand", ...WORDS].map((k) => [k, {}]));
  function barn() {
    const g = new T.Group(), house = add(g, new T.Group(), 0, 0, -0.42), upper = add(house, new T.Group()), all = {};
    // A front with a round-cornered gable, a dark inside and two doors.
    const wall = new T.Shape(), hole = new T.Path(), roof = [[-0.92, 0.98], [-0.66, 1.42], [0, 1.72], [0.66, 1.42], [0.92, 0.98]];
    wall.moveTo(-0.82, 0); wall.lineTo(-0.82, 1.0); wall.lineTo(-0.62, 1.38); wall.lineTo(0, 1.66); wall.lineTo(0.62, 1.38); wall.lineTo(0.82, 1.0); wall.lineTo(0.82, 0); wall.closePath();
    hole.moveTo(-0.46, 0); hole.lineTo(0.46, 0); hole.lineTo(0.46, 1.0); hole.lineTo(-0.46, 1.0); hole.closePath();
    wall.holes.push(hole);
    add(upper, mesh(new T.ExtrudeGeometry(wall, { depth: 0.7, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 }), RED, 0.8), 0, 0, -0.35);
    add(upper, mesh(new T.PlaneGeometry(1.5, 1.2), DARK, 1), 0, 0.6, -0.3);
    for (let i = 0; i < 4; i++) { const [a, b] = [roof[i], roof[i + 1]], m = add(upper, block(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2 + 0.045, 0.045, 0.46, 0.035, ROOF, 0.7), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 0.03, 0); m.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]); }
    for (const [x, y, w, h] of [[0, 1.06, 0.56, 0.05], [0.51, 0.52, 0.05, 0.52], [-0.51, 0.52, 0.05, 0.52]]) add(upper, block(w, h, 0.03, 0.025, CREAM), x, y, 0.39);
    add(upper, mesh(new T.CylinderGeometry(0.13, 0.13, 0.05, 28), CREAM, 0.7), 0, 1.33, 0.37).rotation.x = Math.PI / 2;
    add(upper, mesh(new T.CylinderGeometry(0.09, 0.09, 0.06, 28), DARK, 0.8), 0, 1.33, 0.375).rotation.x = Math.PI / 2;
    const doors = [1, -1].map((s) => {
      const d = add(house, new T.Group(), 0.46 * s, 0, 0.4);
      add(d, block(0.225, 0.49, 0.03, 0.02, "#d4553f"), -0.23 * s, 0.5, 0);
      for (const [y, a] of [[0.06, 0], [0.94, 0]]) add(d, block(0.225, 0.04, 0.04, 0.02, CREAM), -0.23 * s, y, 0.012).rotation.z = a;
      for (const a of [1.13, -1.13]) add(d, block(0.45, 0.032, 0.036, 0.02, CREAM), -0.23 * s, 0.5, 0.01).rotation.z = a;
      return { d, s };
    });
    // Each animal is made when it is first needed: he does not wait for those he cannot read yet.
    function make(w) {
      all[w] = add(g, new T.Group());
      if (w === "ant") { const a = add(all[w], new T.Group(), 0, 0.36, 0); add(a, S.thing("ant")); all[w].userData = { ant: a }; }
      else { const b = add(all[w], w === "bug" ? bug() : COATS[w] ? beast(w) : bird(w)); all[w].userData = b.userData; }
    }
    const me = { group: g, head: upper, pose: "stand", t: 0, look: 0, hop: 0, joy: 0, blink: 2, clock: 0, wide: 0, speed: 0, alone: false, onbeat: null };
    me.do = (pose) => { if (WORDS.includes(pose) && !all[pose]) make(pose); me.pose = pose; me.t = 0; me.beat = 0; me.alone = false; };
    me.snap = (pose) => { me.do(pose); me.alone = pose !== "stand"; me.wide = me.speed = 0; me.t = 9; };
    me.step = (dt, calm) => {
      me.t += dt;
      me.clock += dt;
      me.hop = Math.max(0, me.hop - dt / 0.5);
      me.joy = Math.max(0, me.joy - dt);
      me.blink -= dt;
      if (me.blink < -0.13) me.blink = 2.4 + Math.random() * 2.6;
      const opens = me.pose !== "stand" && !me.alone, k = calm ? 0.3 : 1;
      if (opens && !me.beat && me.t > 0.02) { me.beat = 1; me.onbeat?.(); }
      for (let s = 0, n = Math.ceil(dt / 0.012); s < n; s++) { const h = dt / n; me.speed += ((opens ? 1 : 0) - me.wide) * 90 * h - me.speed * (calm ? 19 : 10) * h; me.wide += me.speed * h; }
      g.position.y = Math.sin(Math.PI * me.hop) * 0.2 * k;
      house.visible = !me.alone;
      house.rotation.z = me.pose === "stand" && me.joy ? Math.sin(me.clock * 20) * 0.018 * k : 0;
      doors.forEach(({ d, s }) => (d.rotation.y = 2.05 * s * Math.max(0, me.wide)));
      for (const w in all) {
        const a = all[w], u = a.userData, here = w === me.pose, out = here ? (me.alone ? 1 : soft(0.25, 1.15, me.t)) : 0, walk = here && !me.alone && out > 0 && out < 1 ? 1 : 0, c = me.clock;
        a.visible = here && (me.alone || me.t > 0.12);
        if (!a.visible) continue;
        a.scale.setScalar(me.alone ? (w === "horse" ? 1.24 : 1.42) : mix(0.78, 1.12, out));
        a.position.set(0, 0, me.alone ? 0.1 : mix(-0.45, 0.62, out));
        a.rotation.y = me.alone ? 0 : out * 0.12;
        if (u.ant) { u.ant.position.set(Math.sin(c * 1.7) * 0.1 * out * k, 0.36 + Math.abs(Math.sin(c * 9)) * 0.02 * k, 0); u.ant.rotation.y = Math.sin(c * 1.7) * 0.35 * k; continue; }
        const glad = here && !walk ? 1 : 0;
        u.eyes.forEach((e) => (e.scale.y = me.blink < 0 ? 0.12 : 1));
        // The hen pecks, the duck waddles and beats its wings, the bug runs on six legs.
        if (u.bird) {
          const peck = w === "hen" ? soft(0.55, 0.9, Math.sin(c * 2.2)) * (0.5 + 0.12 * Math.sin(c * 16)) * glad * k : 0, sway = Math.sin(c * (walk ? 11 : 3.4)) * (w === "duck" ? 0.1 : 0.03) * k, flap = (w === "duck" ? soft(0.2, 0.7, Math.sin(c * 1.6)) : soft(0.8, 0.95, Math.sin(c * 1.3))) * (0.45 + 0.4 * Math.sin(c * 19)) * glad * k;
          u.bird.rotation.set(peck * 1.5, 0, sway);
          u.bird.position.y = 0.5 - peck * 0.12;
          u.wings.forEach((o, i) => (o.rotation.z = (i ? -1 : 1) * (0.08 + Math.max(0, flap) * 1.5)));
          u.legs.forEach((l, i) => (l.rotation.x = walk * Math.sin(c * 11 + i * Math.PI) * 0.5));
          continue;
        }
        if (u.bug) {
          u.bug.rotation.set(0, Math.sin(c * 1.5) * 0.3 * k, 0);
          u.bug.position.set(Math.sin(c * 1.5) * 0.08 * out * k, 0.4 + Math.abs(Math.sin(c * 10)) * 0.015 * k, 0);
          u.head.rotation.x = Math.sin(c * 2.6) * 0.1 * k;
          u.legs.forEach((l, i) => (l.rotation.y = Math.sin(c * 12 + (i % 2) * Math.PI + i) * 0.3 * k));
          continue;
        }
        // The cat waves its tail and tilts its head, the dog wags and hops, the pig bobs and sniffs, the ram butts, the rat's nose never rests.
        const hop = w === "dog" && !me.alone ? Math.max(0, Math.sin(c * 6)) * 0.1 * glad * k * (me.t < 3.4 ? 1 : 0) : w === "pig" ? Math.abs(Math.sin(c * 4.5)) * 0.035 * k : 0;
        a.position.y = hop;
        u.body.position.y = u.tall + walk * Math.abs(Math.sin(c * 11)) * 0.03;
        u.legs.forEach((l, i) => (l.rotation.x = walk * Math.sin(c * 11 + (i === 1 || i === 2 ? Math.PI : 0)) * 0.5));
        u.head.rotation.set(w === "pig" ? Math.sin(c * 4.5) * 0.1 * k + 0.06 : w === "ram" ? soft(0.4, 0.95, Math.sin(c * 2.4)) * 0.55 * glad * k : w === "rat" ? Math.sin(c * 13) * 0.035 * k : 0, Math.sin(c * 1.1) * 0.16 * k, w === "cat" ? Math.sin(c * 1.4) * 0.16 * k : w === "dog" ? Math.sin(c * 3) * 0.07 * k : 0);
        u.tail.rotation.set(0, w === "dog" ? Math.sin(c * 17) * 0.6 * k : w === "rat" ? Math.sin(c * 2.3) * 0.35 * k : 0, w === "cat" ? Math.sin(c * 1.9) * 0.28 * k : w === "dog" ? Math.sin(c * 17) * 0.5 * k : 0);
        u.ears.forEach((e, i) => (e.rotation.x = Math.max(0, Math.sin(c * 2.3 + i)) * 0.12 * k));
      }
    };
    me.step(0);
    return me;
  }
  // The farm behind it: a windmill that turns when a word was read, a fence, a tree, bales of straw.
  function farm() {
    const g = new T.Group(), mill = add(g, new T.Group(), 2.15, 0, -3.3), wheel = add(mill, new T.Group(), 0, 2.5, 0.34);
    add(mill, mesh(new T.CylinderGeometry(0.3, 0.5, 2.4, 40), CREAM, 0.85), 0, 1.2, 0);
    add(mill, mesh(new T.SphereGeometry(0.33, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), RED, 0.7), 0, 2.38, 0);
    add(mill, block(0.13, 0.24, 0.03, 0.03, WOOD), 0, 0.26, 0.46);
    add(wheel, mesh(new T.SphereGeometry(0.08, 16, 12), WOOD, 0.7));
    for (let i = 0; i < 4; i++) { const a = add(wheel, new T.Group()); a.rotation.z = (i * Math.PI) / 2 + 0.4; add(a, block(0.025, 0.45, 0.02, 0.015, WOOD), 0, 0.45, 0); add(a, block(0.11, 0.33, 0.012, 0.01, "#f6d9a0"), 0.1, 0.55, 0.01); }
    for (let i = 0; i < 6; i++) add(g, block(0.055, 0.42, 0.04, 0.035, CREAM), -3.0 + i * 0.42, 0.42, -2.7);
    for (const y of [0.28, 0.6]) add(g, block(1.2, 0.045, 0.03, 0.025, CREAM), -1.95, y, -2.73);
    add(g, mesh(new T.CylinderGeometry(0.08, 0.11, 1.5, 16), WOOD, 0.9), -2.2, 0.75, -3.4);
    add(g, mesh(clay(melt(0.14, ball(0, 0, 0, 0.62), ball(0.45, -0.2, 0, 0.42), ball(-0.45, -0.18, 0.05, 0.44)), [-1.0, -0.72, -0.7, 1.0, 0.72, 0.7], 0.06, () => col("#79a862")), "", 0.95), -2.2, 1.9, -3.4);
    for (const [x, y, z] of [[1.15, 0.2, -2.5], [1.5, 0.2, -2.3], [1.3, 0.56, -2.4]]) { const b = add(g, mesh(new T.CylinderGeometry(0.2, 0.2, 0.34, 28), "#e6bd5e", 0.95), x, y, z); b.rotation.x = Math.PI / 2; }
    let on = 0;
    return { group: g, step(dt, run) { on += ((run ? 1 : 0) - on) * Math.min(1, dt * 1.8); wheel.rotation.z -= dt * on * 1.3; } };
  }
  S.barn = barn;
  S.farm = farm;
  S.barn.POSES = POSES;
  if (typeof module === "object") module.exports = S;
})(typeof window === "object" ? window : globalThis);
