/* Max: a monster truck that jumps up and folds itself into a robot, and back. Used in the garage (garage.js) and in the runs (run.js).
   Every part is really there in both shapes: the bed is his legs, the grille is his chest, the front wheels are his shoulders. */
(function (root) {
  "use strict";
  const S = root.LessonScene || require("./toy-kit.js"), { T, mix, clamp, soft } = S, { box, bend, bar, sheet, paint, light, part, fuse, wheel, eyes, rig, both, robot, WHEELS } = S.kit, Q = Math.PI / 2;
  const JOINTS = {
    all: { car: [0, 0, 0] },
    body: { in: "all", car: [0, 1.12, 0.32], bot: [0, 1.98, 0], when: [0.04, 0.42] },
    nose: { in: "body", car: [0, -0.16, 0.56], bot: [0, -0.04, 0.36], when: [0.34, 0.5] },
    roof: { in: "body", car: [0, 0.43, -0.04], bot: [0, 0.18, -0.5, -Q * 1.06], when: [0.5, 0.72], via: [0, 0.34, -0.1] },
    head: { in: "body", car: [0, 0.08, 0, 0, 0, 0, 0.7], bot: [0, 0.76, 0.03, 0, 0, 0, 1], when: [0.7, 0.9] },
    hips: { in: "body", car: [0, -0.3, -0.2], bot: [0, -0.62, 0], when: [0.05, 0.36] },
    ...both("Leg", { in: "hips", car: [0.27, 0.05, -0.02, Q], bot: [0.3, -0.06, 0, 0, 0, 0.05], when: [0.06, 0.4] }),
    ...both("Shin", { in: "*Leg", car: [0, -0.1, 0], bot: [0, -0.38, 0, 0, 0, -0.05], when: [0.12, 0.42] }),
    ...both("Foot", { in: "*Shin", car: [0, -0.68, 0.12, -Q], bot: [0, -0.74, 0.08], when: [0.3, 0.5] }),
    ...both("Back", { in: "*Shin", car: [0.45, -0.52, 0.42], bot: [0.4, -0.34, -0.1], when: [0.28, 0.54] }), // The back wheels, on his calves.
    ...both("Arm", { in: "body", car: [0.46, 0.02, -0.34, Q], bot: [0.7, 0.22, 0.02, 0, 0, 0.12, 1.1], when: [0.38, 0.66], via: [0.24, 0, 0] }),
    ...both("Fore", { in: "*Arm", car: [0, -0.3, 0], bot: [0, -0.44, 0, -0.22], when: [0.48, 0.74] }),
    ...both("Hand", { in: "*Fore", car: [0, -0.2, 0, 0, 0, 0, 0.7], bot: [0, -0.5, 0, 0, 0, 0, 1], when: [0.62, 0.8] }),
    ...both("Front", { in: "body", car: [0.74, -0.66, 0.5], bot: [0.88, 0.42, -0.14], when: [0.2, 0.6], via: [0.34, 0.1, 0.3] }), // The front wheels, on his shoulders.
  };
  function max(COLOR = "#2467d8") {
    const main = paint(COLOR, 0.26, 0.12), deep = paint("#173f8f", 0.34, 0.1), steel = paint("#c3ccd2", 0.24, 0.55), dark = paint("#2b333c", 0.5, 0.2), tire = paint("#25272b", 0.86, 0), hot = paint("#ff8a1f", 0.32, 0.05), sun = paint("#ffcb2e", 0.34, 0.05), red = paint("#d9332b", 0.34, 0.08), glass = paint("#16222c", 0.1, 0.1), white = light("#ffffff"), lamp = paint("#fff0b8", 0.2, 0, 0.55), tail = paint("#ff3a2c", 0.3, 0, 0.35), glow = light("#8df0ff");
    const r = rig(JOINTS), n = r.node, sides = [["l", 1], ["r", -1]];
    // ---------- cab, and his body ----------
    part(n.body, bend(box(1.06, 0.86, 0.8, 0.13, 4), (x, y, z) => { const t = clamp((y + 0.05) / 0.48, 0, 1); return [x * (1 - 0.1 * t), y, z * (1 - 0.13 * t) - 0.03 * t]; }), main);
    part(n.body, box(0.9, 0.24, 0.62, 0.08), dark, [0, -0.44, 0]);
    part(n.body, bend(box(0.82, 0.34, 0.1, 0.045, 3), (x, y, z) => [x * (1 - 0.12 * clamp(y / 0.17, 0, 1)), y, z - y * 0.13]), glass, [0, 0.19, 0.37]);
    for (const [, s] of sides) {
      part(n.body, bend(box(0.05, 0.28, 0.42, 0.022, 2), (x, y, z) => [x - s * y * 0.1, y, z]), glass, [s * 0.505, 0.2, 0]);
      part(n.body, box(0.05, 0.05, 0.16, 0.02), steel, [s * 0.535, -0.05, -0.08]);
      part(n.body, box(0.1, 0.62, 0.12, 0.04), steel, [s * 0.36, 0.05, -0.42]); // Rails that carry the pipes.
      part(n.body, bar(0.062, 0.62, 0.02), steel, [s * 0.36, 0.42, -0.47]);
      part(n.body, bar(0.076, 0.3, 0.02), dark, [s * 0.36, 0.3, -0.47]);
      part(n.body, bar(0.07, 0.07, 0.02), hot, [s * 0.36, 0.73, -0.47]);
    }
    // ---------- the nose with grille, lamps and flames: his chest ----------
    part(n.nose, bend(box(0.98, 0.5, 0.52, 0.11, 4), (x, y, z) => [x * (1 - 0.05 * clamp(z / 0.26, 0, 1)), y - 0.05 * clamp(z / 0.26, 0, 1) * clamp((y + 0.1) / 0.3, 0, 1), z]), main);
    part(n.nose, box(0.5, 0.3, 0.06, 0.03), dark, [0, 0.0, 0.25]);
    for (let i = 0; i < 4; i++) part(n.nose, box(0.045, 0.27, 0.05, 0.02, 2), steel, [-0.165 + i * 0.11, 0, 0.275]);
    part(n.nose, box(0.56, 0.05, 0.06, 0.022, 2), steel, [0, 0.165, 0.262]);
    part(n.nose, box(0.4, 0.09, 0.2, 0.04), dark, [0, 0.27, 0.0]); // Air for the engine.
    part(n.nose, box(0.32, 0.05, 0.03, 0.012, 2), hot, [0, 0.27, 0.1]);
    for (const [, s] of sides) {
      part(n.nose, turnZ(S.kit.turned([[0.14, -0.03], [0.14, 0.03], [0.13, 0.05], [0, 0.05]], 32)), steel, [s * 0.36, 0.05, 0.25]);
      const b = part(n.nose, new T.SphereGeometry(0.108, 24, 16), lamp, [s * 0.36, 0.05, 0.285], [0, 0, 0], [1, 1, 0.42]);
      b.userData.moves = true;
    }
    part(n.nose, box(1.12, 0.14, 0.16, 0.055), steel, [0, -0.24, 0.24]);
    for (const [, s] of sides) { part(n.nose, box(0.1, 0.1, 0.06, 0.03), sun, [s * 0.47, -0.24, 0.31]); part(n.nose, new T.TorusGeometry(0.06, 0.022, 10, 20), red, [s * 0.2, -0.3, 0.32]); }
    // Flames that lick back over the hood and along the bed.
    const flame = (long, high) => [[0, 0], [long * 0.3, high * 0.1], [long * 0.55, high * 0.02], [long * 0.42, high * 0.24], [long * 0.8, high * 0.3], [long, high * 0.5], [long * 0.72, high * 0.52], [long * 0.55, high * 0.5], [long * 0.62, high * 0.72], [long * 0.86, high * 0.86], [long * 0.5, high * 0.84], [long * 0.25, high * 0.74], [long * 0.12, high], [0, high * 0.8]];
    for (const [, s] of sides) {
      part(n.nose, sheet(flame(0.46, 0.34), 0.012, 0.004), hot, [s * 0.488, -0.17, 0.2], [0, Q, 0]);
      part(n.nose, sheet(flame(0.3, 0.2), 0.012, 0.004), sun, [s * 0.494, -0.11, 0.2], [0, Q, 0]);
    }
    // ---------- roof with a row of lamps; as a robot it folds down over his back ----------
    part(n.roof, bend(box(0.94, 0.12, 0.7, 0.055, 3), (x, y, z) => [x, y - 0.12 * x * x, z]), deep);
    part(n.roof, box(0.78, 0.07, 0.09, 0.03), dark, [0, 0.09, 0.2]);
    for (const x of [-0.27, -0.09, 0.09, 0.27]) { const l = part(n.roof, new T.SphereGeometry(0.066, 18, 12), lamp, [x, 0.12, 0.25], [0, 0, 0], [1, 1, 0.6]); l.userData.moves = true; }
    part(n.roof, sheet([[-0.07, 0.24], [0.1, 0.24], [0.03, 0.05], [0.12, 0.05], [-0.09, -0.24], [-0.02, -0.03], [-0.12, -0.03]], 0.02, 0.006), sun, [0, 0.066, -0.08], [-Q, 0, 0]);
    // ---------- head ----------
    part(n.head, bar(0.13, 0.2), dark, [0, -0.28, 0]);
    part(n.head, bend(box(0.6, 0.5, 0.52, 0.13, 4), (x, y, z) => [x * (1 - 0.08 * clamp(-y / 0.25, 0, 1)), y, z]), main);
    part(n.head, box(0.47, 0.25, 0.08, 0.05), glass, [0, 0.045, 0.245]);
    part(n.head, box(0.34, 0.15, 0.09, 0.045), steel, [0, -0.17, 0.235]);
    part(n.head, new T.TorusGeometry(0.085, 0.014, 8, 24, Math.PI * 0.76), dark, [0, -0.112, 0.279], [0, 0, Math.PI * 1.12]); // He smiles.
    part(n.head, box(0.16, 0.16, 0.46, 0.05), sun, [0, 0.27, 0.03]);
    for (const [, s] of sides) {
      part(n.head, S.kit.turned([[0, s * 0.05], [0.12, s * 0.05], [0.135, s * 0.03], [0.135, -s * 0.03]][s > 0 ? "reverse" : "slice"](), 28), steel, [s * 0.31, 0.02, 0]);
      part(n.head, bend(box(0.05, 0.36, 0.13, 0.022, 2), (x, y, z) => [x + s * 0.12 * clamp(y / 0.18, 0, 1) ** 2, y, z * (1 - 0.5 * clamp(y / 0.18, 0, 1))]), sun, [s * 0.36, 0.17, -0.02]);
    }
    const face = eyes(n.head, glow, { x: 0.115, y: 0.055, z: 0.284, r: 0.076, ink: "#12303c" });
    const look = eyes(n.body, white, { x: 0.17, y: 0.2, z: 0.41, r: 0.118, gap: 0.012 });
    // ---------- hips, legs: the bed ----------
    part(n.hips, box(0.72, 0.24, 0.42, 0.09), dark);
    part(n.hips, box(0.26, 0.26, 0.1, 0.05), hot, [0, 0, 0.2]);
    for (const [k, s] of sides) {
      part(n[k + "Leg"], new T.SphereGeometry(0.15, 22, 16), steel);
      part(n[k + "Leg"], box(0.22, 0.42, 0.26, 0.08), dark, [0, -0.18, 0]);
      const shin = n[k + "Shin"];
      part(shin, new T.SphereGeometry(0.14, 20, 14), steel, [0, -0.02, 0]);
      part(shin, bend(box(0.5, 0.74, 0.5, 0.1, 4), (x, y, z) => [x * (1 - 0.08 * clamp(y / 0.37, 0, 1)), y, z]), main, [0, -0.36, 0]);
      // The floor of the bed lies on his calves; its walls stay low, so that he can bend his knees.
      part(shin, box(0.42, 0.66, 0.05, 0.02, 2), dark, [0, -0.36, -0.25]);
      for (let i = 0; i < 5; i++) part(shin, box(0.4, 0.03, 0.03, 0.01, 1), steel, [0, -0.12 - i * 0.12, -0.272]);
      part(shin, box(0.06, 0.74, 0.16, 0.026, 2), deep, [s * 0.235, -0.36, -0.29]);
      part(shin, box(0.3, 0.26, 0.09, 0.04), steel, [0, -0.1, 0.24]); // Knee.
      part(shin, box(0.2, 0.12, 0.05, 0.022, 2), hot, [0, -0.1, 0.285]);
      part(shin, turnX(sheet(flame(0.5, 0.3), 0.012, 0.004)), hot, [s * 0.246, -0.06, -0.16]);
      part(shin, box(0.13, 0.05, 0.1, 0.02, 2), tail, [s * 0.14, -0.73, -0.12]);
      const foot = n[k + "Foot"];
      part(foot, bend(box(0.48, 0.24, 0.74, 0.09, 4), (x, y, z) => { const t = clamp((z - 0.05) / 0.32, 0, 1); return [x, y - 0.07 * t * clamp((y + 0.12) / 0.24, 0, 1), z]; }), steel, [0, 0, 0.1]);
      part(foot, box(0.5, 0.08, 0.76, 0.03, 2), dark, [0, -0.09, 0.1]);
      part(foot, box(0.3, 0.09, 0.2, 0.035), hot, [0, 0.08, 0.32], [0.18, 0, 0]);
      // Arms.
      const arm = n[k + "Arm"], fore = n[k + "Fore"], hand = n[k + "Hand"];
      part(arm, new T.SphereGeometry(0.155, 22, 16), dark);
      part(arm, box(0.24, 0.42, 0.26, 0.08), dark, [0, -0.2, 0]);
      part(arm, box(0.29, 0.22, 0.31, 0.08), main, [0, -0.08, 0]);
      part(fore, new T.SphereGeometry(0.13, 20, 14), steel);
      part(fore, bend(box(0.34, 0.46, 0.36, 0.09, 4), (x, y, z) => [x * (1 + 0.1 * clamp(-y / 0.23, 0, 1)), y, z * (1 + 0.1 * clamp(-y / 0.23, 0, 1))]), main, [0, -0.24, 0]);
      part(fore, box(0.05, 0.36, 0.2, 0.02, 2), sun, [s * 0.18, -0.24, 0]);
      part(fore, box(0.37, 0.07, 0.39, 0.03, 2), deep, [0, -0.45, 0]);
      part(fore, box(0.2, 0.05, 0.13, 0.02, 2), tail, [s * 0.03, -0.475, 0.06]); // His back lamps.
      part(hand, box(0.26, 0.24, 0.28, 0.09), dark, [0, -0.06, 0]);
      for (let i = 0; i < 3; i++) part(hand, box(0.075, 0.2, 0.12, 0.034, 2), steel, [-0.085 + i * 0.085, -0.11, 0.13]);
      part(hand, box(0.09, 0.17, 0.1, 0.04, 2), steel, [-s * 0.15, -0.06, 0.05], [0.3, 0, s * 0.35]);
    }
    // ---------- wheels, each on its own strong arm ----------
    const wheels = [], P = { tire, rim: steel, ring: hot, dark };
    for (const [k, s] of sides) for (const [name, size] of [["Front", 0.47], ["Back", 0.47]]) {
      const hub = n[k + name], w = wheel(size, 0.4, P);
      if (s < 0) w.rotation.y = Math.PI;
      const spin = new T.Group();
      spin.add(w);
      hub.add(spin);
      wheels.push({ spin, front: name === "Front", s, hub });
      const strut = new T.Group();
      hub.add(strut);
      part(strut, box(0.34, 0.09, 0.1, 0.03, 2), steel, [-s * 0.3, 0.08, 0], [0, 0, -s * 0.45]);
      part(strut, bar(0.045, 0.36, 0.015, 14), red, [-s * 0.27, 0.24, 0.0], [0, 0, s * 0.4]);
      for (let i = 0; i < 5; i++) part(strut, new T.TorusGeometry(0.066, 0.015, 7, 16), sun, [-s * (0.215 + i * 0.026), 0.12 + i * 0.06, 0], [Q, s * 0.4, 0]);
      fuse(strut);
      wheels.at(-1).strut = strut;
    }
    fuse(n.all);
    // ---------- life ----------
    return robot(r, {
      name: "Max", main, tall: [1.75, 2.95], tricks: WHEELS, wheels: true,
      // The wheels stay on the ground while the body sways.
      before(me, { bounce, car }) { for (const q of ["l", "r"]) { r.add(q + "Front", 0, -bounce * car, 0); r.add(q + "Back", 0, 0, bounce * car); } },
      after(me, { dt, m, car, trick }) {
        me.roll += me.speed * dt / 0.47 + (trick?.turn ? dt * 6 : 0);
        for (const w of wheels) { w.spin.rotation.set(me.roll, 0, 0); w.hub.rotation.y += w.front ? me.steer * 0.5 * car : 0; w.strut.scale.setScalar(Math.max(0.001, 1 - soft(0.2, 0.5, m))); w.strut.visible = m < 0.5; }
        look.step(dt, 1 - soft(0.05, 0.2, m) * 2, [me.look[0] + me.steer * 0.8, me.look[1]]);
        look.list.forEach((e) => (e.shut.visible &&= m < 0.05));
        face.step(dt, soft(0.8, 0.92, m), [me.look[0], me.look[1]]);
        face.list.forEach((e) => (e.shut.visible &&= m > 0.86));
        const bright = 0.55 + (me.joy || me.trick?.name === "honk" ? 0.6 + 0.6 * Math.sin(me.clock * 16) : 0);
        lamp.emissiveIntensity = bright;
      },
    });
  }
  // A lathe turned to look forward.
  function turnZ(g) { g.rotateY(-Q); return g; }
  // Laid along his shin: from the knee down.
  function turnX(g) { g.rotateZ(-Q); g.rotateY(Q); return g; }
  S.toys = { ...S.toys, max };
  if (typeof module === "object") module.exports = S;
})(typeof window === "object" ? window : globalThis);
